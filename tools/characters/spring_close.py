"""Non-destructive close-up pass for the loaded Spring 4.7 scene, Blender 4.5.

Call refine(scene) after opening the source and before baking any poses.
No textures, frame handlers, changes to camera or clip length are required.
"""
import bpy
from mathutils import Vector


def _surface(mat, **settings):
    if not mat.use_nodes:
        return
    node = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if node is None:
        return
    for key, value in settings.items():
        socket = node.inputs.get(key.replace('_', ' '))
        if socket is not None and not socket.is_linked:
            socket.default_value = value


def _strand(scene, obj, offset, dye):
    # Retain the binding and animated parent of the painted lock. A second,
    # much narrower line beside the glint reads as a crease in backlight.
    strand = obj.copy()
    strand.data = obj.data.copy()
    strand.name = '发丝细影'
    strand.data.materials.clear()
    strand.data.materials.append(dye)
    strand.data.bevel_depth *= .54
    for spline in strand.data.splines:
        spline.material_index = 0
    strand.delta_location = obj.delta_location + Vector(offset)
    scene.collection.objects.link(strand)


def _expression(keys):
    anim = keys.animation_data if keys else None
    if not anim or not anim.action:
        return
    # Affine transforms of values AND both Bezier handles preserve tangents
    # and shared pose endpoints. Keep gaze and eyelid occlusion intact.
    for curve in anim.action.fcurves:
        for label, gain, bias in [('含笑', .94, .06), ('扬眉', .94, .047),
                                  ('凝思', .91, 0.)]:
            if label not in curve.data_path:
                continue
            for k in curve.keyframe_points:
                for v in (k.handle_left, k.handle_right, k.co):
                    v.y = v.y * gain + bias
            curve.update()


def refine(scene):
    if scene.get('spring_close_v1'):
        return
    body = scene.objects.get('spring_zhiyi')
    if not body or not scene.objects.get('SpringRig'):
        raise ValueError('Spring 4.7 rig required')
    _expression(body.data.shape_keys)
    for mat in bpy.data.materials:
        name = mat.name.split('.')[0]
        if name in ('樱缎', '蔷薇绸', '绢光'):
            _surface(mat, Roughness=.39, Sheen_Weight=.24,
                     Sheen_Roughness=.39, Anisotropic=.18)
        elif name in ('月白绫', '素缎'):
            _surface(mat, Roughness=.54, Sheen_Weight=.16, Sheen_Roughness=.55)
        elif name in ('桃粉发梢', '桃粉 · 明部', '樱茶 · 阴影'):
            _surface(mat, Roughness=.43, Anisotropic=.27, Coat_Weight=.09,
                     Coat_Roughness=.31, Sheen_Weight=.12)
        elif name == '琥珀 · 蜜色渐层':
            _surface(mat, Coat_Weight=.57, Coat_Roughness=.12, Roughness=.29)
        elif name == '绛褐 · 睫羽':
            _surface(mat, Roughness=.66, Base_Color=(.072, .024, .033, 1.))
        elif name == '手部 · 暖瓷':
            _surface(mat, Roughness=.55, Specular_IOR_Level=.29,
                     Base_Color=(.96, .733, .678, 1.))
        elif name == '栗棕皮革':
            _surface(mat, Roughness=.57, Coat_Weight=.06)
        elif name in ('浅香槟金', '晨光 · 拉丝金'):
            _surface(mat, Metallic=.73, Roughness=.32, Anisotropic=.22)
    dye = bpy.data.materials.new('发丝 · 玫瑰细影')
    dye.use_nodes = True
    _surface(dye, Base_Color=(.58, .196, .16, 1.), Roughness=.51)
    count = 0
    for obj in list(scene.objects):
        name = obj.name.split('.')[0]
        if name == '发绺高光' and obj.type == 'CURVE':
            side = 1 if obj.parent_bone.endswith('L') else -1
            _strand(scene, obj, (.0034 * side, -.00035, -.0016), dye)
            count += 1
        elif name in ('绸带', '鞋口金缕', '踝缘', '花瓣滚边') and obj.type == 'CURVE':
            if obj.data.users > 1:
                obj.data = obj.data.copy()
            obj.data.bevel_resolution = max(2, obj.data.bevel_resolution)
            obj.data.bevel_depth *= 1.09
        elif name == '水光':
            # Leave the blink scale animation alone.
            obj.delta_scale *= 1.065
    scene['spring_close_v1'] = True
    scene.frame_set(scene.frame_current)
    print('Spring close-up: refined', count, 'bound hair accents', flush=True)
