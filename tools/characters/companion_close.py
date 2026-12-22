"""Close-up finish for the five original textured meshes, before perform.build bakes.

Masks are attached to vertices in rest space, so they follow the shape keys.
The painted diffuse texture, UV layout, custom normals and camera are preserved.
"""
import numpy as np

# Rest view landmarks in 384x512 review space. Eye centres, mouth, hand(s),
# colour of reflected light in hair and cloth, sheen, smile amplitude.
_STYLE = {
    1: ((164,164,213,164),(189,184),((109,246),(284,287)),(.93,1,.79),.25,1.65),
    2: ((174,169,218,168),(195,190),((155,274),(271,290)),(1,.76,.52),.29,1.45),
    3: ((161,163,206,158),(184,179),((167,210),(286,293)),(.68,.84,1),.34,1.05),
    4: ((173,176,224,173),(201,193),((182,255),(214,255)),(.78,.94,.99),.31,.95),
    5: ((174,168,223,165),(201,187),((185,253),(222,249)),(.77,.68,1),.27,1.20),
}


def refine(scene,i):
    eyes,mouth,hands,tint,gloss,amplitude=_STYLE[i]
    o=max((obj for obj in scene.objects if obj.type=='MESH'),key=lambda obj:len(obj.data.vertices))
    mesh=o.data
    if mesh.attributes.get('jcGlaze') is not None:
        return
    c=scene.camera
    A=np.array(c.matrix_world.inverted() @ o.matrix_world)
    k=c.data.ortho_scale*1.105/512
    v=np.empty((len(mesh.vertices),3),np.float32)
    mesh.vertices.foreach_get('co',v.ravel())
    p=(v@A[:3,:3].T+A[:3,3])/k
    x,y,z=192+p[:,0],256-p[:,1],p[:,2]+np.linalg.norm(np.array(c.location))/k

    def ramp(a,b,w):
        t=np.clip((w-a)/(b-a),0,1)
        return t*t*(3-2*t)
    def spot(cx,cy,rx,ry):
        return np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)

    l,u,r,t=eyes
    mx,my=mouth
    front=ramp(27,58,z)
    face=ramp(1.24,.69,((x-mx)/56)**2+((y-my+23)/35)**2)*front
    eye=front*(spot(l,u,11,5)+spot(r,t,11,5))
    cheek=front*(spot(l-4,u+10,13,6)+spot(r+4,t+10,13,6))
    hair=np.maximum(ramp(195,129,y),ramp(82,122,abs(x-mx))*ramp(290 if i<4 else 440,170,y)*ramp(50,-5,z))
    hair*=1-face
    hand=np.maximum.reduce([spot(hx,hy,21,21) for hx,hy in hands])*ramp(-16,12,z)
    leg=ramp(330,363,y)*ramp(460,426,y)*ramp(58,35,abs(x-mx)) if i<4 else 0.
    silk=ramp(182,222,y)*ramp(378 if i<4 else 478,315 if i<4 else 411,y)*(1-hand)*(1-leg)*(1-hair)
    boots=ramp(425,460,y)*ramp(79,49,abs(x-mx))
    mat=mesh.materials[0]
    tree=mat.node_tree
    bsdf=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    def attr(name,value):
        field=mesh.attributes.new(name,'FLOAT','POINT')
        field.data.foreach_set('value',np.clip(value,0,1).astype(np.float32))
        node=tree.nodes.new('ShaderNodeAttribute')
        node.attribute_name=name
        return node.outputs['Fac']
    def field(name,default):
        data=mesh.attributes.get(name)
        a=np.full(len(x),default,np.float32)
        if data is not None:
            data.data.foreach_get('value',a)
        return a

    rough=field('petalFinish',.53)
    sheen=field('衣面柔光',0)
    rough=rough*(1-.17*hair-.08*silk-.13*boots)+.045*(leg+hand)
    tree.links.new(attr('jcPolish',np.maximum(.28,rough-.13*eye)),bsdf.inputs['Roughness'])
    tree.links.new(attr('jcSatin',.48*sheen+gloss*silk+.14*hair),bsdf.inputs['Sheen Weight'])
    tree.links.new(attr('jcGlaze',.53*eye+.125*hair+.12*boots),bsdf.inputs['Coat Weight'])
    bsdf.inputs['Sheen Tint'].default_value=(*tint,1)
    bsdf.inputs['Sheen Roughness'].default_value=.42
    bsdf.inputs['Coat Roughness'].default_value=.22
    base=bsdf.inputs['Base Color']
    source=base.links[0].from_socket
    for mask,colour in [(attr('jcFlush',cheek+.12*hand+.06*leg),(1,.77,.78)),
                        (attr('jcDepth',hair*.47+silk*.35),tuple(.73+.24*f for f in tint))]:
        mix=tree.nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[2].default_value=(*colour,1)
        tree.links.new(mask,mix.inputs[0])
        tree.links.new(source,mix.inputs[1])
        source=mix.outputs[0]
    tree.links.new(source,base)
    for other in set(slot.material for obj in scene.objects for slot in obj.material_slots):
        if not other or not other.use_nodes:continue
        shader=next((n for n in other.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if shader and other.name.startswith(('金缕','月珠','釉彩')):
            shader.inputs['Coat Weight'].default_value=.31 if other.name.startswith('月珠') else .18
            shader.inputs['Coat Roughness'].default_value=.16

    # Raise mouth corners and cheek pads without translating the painted eyes.
    corners=spot(mx-8,my,6,4.6)+spot(mx+8,my-.6,6,4.6)
    dy=amplitude*(front*corners+.34*cheek)*ramp(my-11,my-5,y)
    if mesh.shape_keys is None:o.shape_key_add(name='Basis')
    key=o.shape_key_add(name='含笑',from_mix=False)
    local=v+dy[:,None]*k*np.linalg.inv(A[:3,:3])[:,1]
    key.data.foreach_set('co',local.astype(np.float32).ravel())
    for frame,weight in [(1,.12),(8,.40),(16,.12),(17,.12),(23,.53),(28,.44),(32,.12),
                         (33,.12),(38,1),(40,.91),(45,.12),(46,.12),(52,.48),(56,.12)]:
        key.value=weight
        key.keyframe_insert(data_path='value',frame=frame)
    mesh.update()
