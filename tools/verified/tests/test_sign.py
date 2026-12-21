"""Ephemeral unit tests only. Keys are generated outside the project, never shipped."""
import base64
import codecs
import json
from pathlib import Path
import secrets
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import sign


class SigningTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.key = self.root/"private.pem"
        self.source = self.root/"source.json"
        self.packet = self.root/"signed.json"
        password = patch.object(sign, "secret", return_value=secrets.token_bytes(40).hex().encode())
        password.start()
        self.addCleanup(password.stop)
        self.payload = json.dumps(dict(schema=1, version="unit-only", authorized=True,
                                      revoked=False, withdrawn=[], nodes=["测试占位"], edges=[{}]),
                                  ensure_ascii=False, indent=2).replace("\n","\r\n").encode()
        self.source.write_bytes(codecs.BOM_UTF8+self.payload)

    def issue(self):
        fp = sign.init(self.key)
        self.assertEqual(fp, sign.sign(self.key, self.source, self.packet))
        return fp

    def test_roundtrip_and_cli(self):
        fp = self.issue()
        self.assertRegex(fp, "^[a-f0-9]{64}$")
        self.assertIn(b"BEGIN ENCRYPTED PRIVATE KEY", self.key.read_bytes())
        packet = json.loads(self.packet.read_bytes())
        self.assertEqual(set(packet), {"format","payload","publicKey","signature"})
        self.assertEqual(base64.b64decode(packet["payload"]), self.payload)
        self.assertEqual(len(base64.b64decode(packet["signature"])), 64)
        result = subprocess.run([sys.executable, sign.__file__, "verify", str(self.packet),
                                 "--fingerprint", fp], capture_output=True, check=True)
        self.assertEqual(result.stdout.strip().decode(), fp)
        with self.assertRaises(sign.Refused):
            sign.init(self.key)
        with self.assertRaises(sign.Refused):
            sign.sign(self.key, self.source, self.packet)

    def test_reject_edits_and_untrusted_key(self):
        fp = self.issue()
        original = self.packet.read_bytes()
        packet = json.loads(original)
        with self.assertRaises(sign.Refused):
            sign.verify(original, "0"*64)
        with self.assertRaises(sign.Refused):
            sign.verify(original.replace(b'{"format"', b'{"payload":"duplicate","format"'), fp)
        for changes in [dict(payload=sign.b64(self.payload+b" ")), dict(signature=sign.b64(bytes(64))),
                        dict(signature=sign.b64(bytes(63))), dict(format="other"), dict(extra="no"),
                        dict(publicKey="%%%")]:
            with self.assertRaises((sign.Refused, ValueError, sign.InvalidSignature)):
                sign.verify(json.dumps(packet | changes).encode(), fp)

    def test_no_project_or_git_keys(self):
        with self.assertRaises(sign.Refused):
            sign.key_path(sign.ROOT/"blocked.pem", True)
        repo = self.root/"other"
        subprocess.run(["git","init","-q",str(repo)],check=True)
        subdir = repo/"sub"
        subdir.mkdir()
        with self.assertRaises(sign.Refused):
            sign.init(subdir/"blocked.pem")
        self.assertFalse((subdir/"blocked.pem").exists())
        with self.assertRaises(sign.Refused):
            sign.key_path(repo/".git"/"blocked.pem", True)

    def test_wrong_password_and_revocation(self):
        sign.init(self.key)
        with patch.object(sign,"secret",return_value=b"wrong"):
            with self.assertRaises(ValueError):
                sign.sign(self.key,self.source,self.packet)
        self.source.write_bytes(self.payload.replace(b'"revoked": false', b'"revoked": true'))
        with self.assertRaises(sign.Refused):
            sign.sign(self.key,self.source,self.packet)
        self.assertFalse(self.packet.exists())

    @unittest.skipUnless(shutil.which("node"), "Node.js optional")
    def test_webcrypto(self):
        self.issue()
        script = """
        const p = JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));
        const subtle = require('node:crypto').webcrypto.subtle;
        const bytes = s => Buffer.from(s,'base64');
        (async () => {
          const key=await subtle.importKey('spki',bytes(p.publicKey),
            {name:'ECDSA',namedCurve:'P-256'},false,['verify']);
          if(!await subtle.verify({name:'ECDSA',hash:'SHA-256'},key,
               bytes(p.signature),bytes(p.payload))) process.exitCode=1;
        })().catch(()=>process.exitCode=1);
        """
        subprocess.run(["node","-e",script,str(self.packet)],check=True)
