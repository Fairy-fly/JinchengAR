"""Offline P-256 signing for the Jincheng road package. Python 3.10+."""
import argparse
import base64
import codecs
import getpass
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import warnings

from cryptography.exceptions import InvalidSignature, UnsupportedAlgorithm
from cryptography.hazmat.primitives import hashes, serialization as ser
from cryptography.hazmat.primitives.asymmetric import ec, utils

FORMAT = "jincheng-road-signed-v1"
ROOT = Path(__file__).resolve().parents[2]
ALGORITHM = ec.ECDSA(hashes.SHA256())


class Refused(Exception):
    """Messages displayed to the operator. Never include secrets or input content."""


def check(ok, message):
    if not ok:
        raise Refused(message)


def outside_tree(folder):
    check(folder.is_dir(), "请先创建具有私有访问权限的密钥目录")
    check(not folder.is_relative_to(ROOT), "密钥不得放在项目内")
    for parent in (folder, *folder.parents):
        check(not os.path.lexists(parent / ".git"), "密钥不得放在 Git 工作树内")
    env = {k:v for k,v in os.environ.items() if not k.upper().startswith("GIT_")}
    env["GIT_DISCOVERY_ACROSS_FILESYSTEM"] = "1"
    env["LC_ALL"] = "C"
    probe = subprocess.run(["git", "-C", str(folder), "rev-parse", "--git-dir"],
                           capture_output=True, env=env, timeout=10)
    check(probe.returncode == 128 and b"not a git repository" in probe.stderr,
          "无法确认目录位于 Git 仓库外，请检查 Git 与目录权限")


def key_path(path, create=False):
    p = Path(path).expanduser().absolute()
    check(not p.is_symlink(), "私钥文件不允许使用符号链接")
    check(not p.is_relative_to(ROOT), "密钥不得放在项目内")
    # Guard both the user-visible path and the actual junction/symlink target.
    for parent in (p.parent, *p.parent.parents):
        check(not os.path.lexists(parent / ".git"), "密钥不得放在 Git 工作树内")
    folder = p.parent.resolve(strict=True)
    outside_tree(folder)
    target = folder / p.name
    if os.name == "nt":
        check(not target.is_reserved() and ":" not in target.name and not str(target).startswith("\\\\"),
              "私钥必须使用本地普通文件")
    if create:
        check(not os.path.lexists(target), "私钥文件已存在，拒绝覆盖")
    else:
        check(target.is_file() and target.resolve(strict=True) == target and target.stat().st_nlink == 1,
              "需要独立的常规私钥文件")
        if os.name == "posix":
            check(not target.stat().st_mode & 0o077, "私钥权限过宽，请限制为仅本人可读写")
    return target


def secret(confirm):
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        value = getpass.getpass("私钥口令：")
        if confirm:
            check(len(value.strip()) >= 12, "请使用至少 12 个字符的独立口令")
            check(value == getpass.getpass("再次输入口令："), "两次口令不一致")
    return value.encode("utf8")


def public_bytes(key):
    return key.public_bytes(ser.Encoding.DER, ser.PublicFormat.SubjectPublicKeyInfo)


def fingerprint(raw):
    return hashlib.sha256(raw).hexdigest()


def init(path):
    target = key_path(path, create=True)
    password = secret(True)
    key = ec.generate_private_key(ec.SECP256R1())
    pem = key.private_bytes(ser.Encoding.PEM, ser.PrivateFormat.PKCS8,
                            ser.BestAvailableEncryption(password))
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_BINARY", 0)
    with os.fdopen(os.open(target, flags, 0o600), "wb") as f:
        f.write(pem)
        f.flush()
        os.fsync(f.fileno())
    return fingerprint(public_bytes(key.public_key()))


def unique_fields(entries):
    obj = dict(entries)
    check(len(obj) == len(entries), "JSON 存在重复字段")
    return obj


def invalid(_):
    raise Refused("非法 JSON 数值")


def parse(raw):
    obj = json.loads(raw.decode("utf8"), object_pairs_hook=unique_fields, parse_constant=invalid)
    check(type(obj) is dict, "JSON 顶层必须为对象")
    return obj


def road(raw):
    check(len(raw) <= 1500000, '原始路网超过客户端 1.5 MB 限制')
    obj = parse(raw)
    check(type(obj.get("schema")) is int and obj["schema"] == 1
          and isinstance(obj.get("version"), str) and obj["version"].strip()
          and isinstance(obj.get("nodes"), list) and obj["nodes"]
          and isinstance(obj.get("edges"), list) and obj["edges"]
          and isinstance(obj.get("withdrawn"), list)
          and obj.get("authorized") is True and obj.get("revoked") is False,
          "需要已授权且未撤销的第一版路网结构")


def b64(raw):
    return base64.b64encode(raw).decode("ascii")


def decode(s):
    check(type(s) is str, "封装字段必须是字符串")
    raw = base64.b64decode(s, validate=True)
    check(b64(raw) == s, "非规范 Base64")
    return raw


def verify(raw, expected):
    check(re.fullmatch("[0-9a-f]{64}", expected), "请提供 64 位小写十六进制公钥指纹")
    packet = parse(raw)
    check(set(packet) == {"format","publicKey","payload","signature"} and packet["format"] == FORMAT,
          "签名包字段或格式无效")
    spki = decode(packet["publicKey"])
    actual = fingerprint(spki)
    check(hmac.compare_digest(expected, actual), "公钥指纹不匹配")
    key = ser.load_der_public_key(spki)
    check(isinstance(key, ec.EllipticCurvePublicKey) and isinstance(key.curve, ec.SECP256R1)
          and public_bytes(key) == spki, "需要 P-256 DER SPKI 公钥")
    sig = decode(packet["signature"])
    check(len(sig) == 64, "签名必须为 64 字节")
    der = utils.encode_dss_signature(int.from_bytes(sig[:32],"big"), int.from_bytes(sig[32:],"big"))
    payload = decode(packet["payload"])
    key.verify(der, payload, ALGORITHM)
    road(payload)
    return actual


def sign(path, source, output):
    target = key_path(path)
    check(not os.path.lexists(output), "输出文件已存在，拒绝覆盖")
    payload = Path(source).read_bytes().removeprefix(codecs.BOM_UTF8)
    road(payload)
    pem = target.read_bytes()
    check(pem.startswith(b"-----BEGIN ENCRYPTED PRIVATE KEY-----"), "仅支持加密 PKCS#8 私钥")
    key = ser.load_pem_private_key(pem, password=secret(False))
    check(isinstance(key, ec.EllipticCurvePrivateKey) and isinstance(key.curve, ec.SECP256R1),
          "私钥必须使用 P-256")
    spki = public_bytes(key.public_key())
    r, s = utils.decode_dss_signature(key.sign(payload, ALGORITHM))
    signature = r.to_bytes(32,"big") + s.to_bytes(32,"big")
    packet = dict(format=FORMAT, payload=b64(payload), publicKey=b64(spki), signature=b64(signature))
    raw = json.dumps(packet, separators=(",",":")).encode("utf8")
    result = verify(raw, fingerprint(spki))
    with Path(output).open("xb") as out:
        out.write(raw)
    return result


def main():
    parser = argparse.ArgumentParser(description="锦城引路 · 离线路网签名")
    commands = parser.add_subparsers(dest="action", required=True)
    create = commands.add_parser("init")
    create.add_argument("--key", required=True)
    issue = commands.add_parser("sign")
    issue.add_argument("source", type=Path)
    issue.add_argument("--key", required=True)
    issue.add_argument("-o","--output", required=True, type=Path)
    test = commands.add_parser("verify")
    test.add_argument("packet", type=Path)
    test.add_argument("--fingerprint", required=True)
    args = parser.parse_args()
    try:
        if args.action == "init":
            value = init(args.key)
        elif args.action == "sign":
            value = sign(args.key, args.source, args.output)
        else:
            value = verify(args.packet.read_bytes(), args.fingerprint)
        print(value)
        return 0
    except Refused as e:
        message = str(e)
    except InvalidSignature:
        message = "签名无效"
    except (UnicodeError, TypeError, ValueError, UnsupportedAlgorithm, OverflowError, RecursionError):
        message = "数据格式、密钥类型或口令错误"
    except (OSError, EOFError, getpass.GetPassWarning, subprocess.SubprocessError):
        message = "请检查本地文件、权限、Git 和交互终端"
    print(message, file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
