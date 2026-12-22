// Optional local visual cue only. Never use this as evidence of a visit.
// Calibrate with the dome and its portico centered in the short side of the frame.
;(() => {
  'use strict'
  const keys=new Map([[17,'jincheng.library.edges.1'],[27,'jincheng.gym.edges.1'],[18,'jincheng.farm.edges.1']])
  const references=new Map(),side=96, cells=10, dims=cells*cells*4
  let ctx
  for(const [id,key] of keys)try {
    const saved=JSON.parse(localStorage.getItem(key))
    if(Array.isArray(saved)&&saved.length===dims&&saved.every(v=>Number.isInteger(v)&&v>=0&&v<=255))
      references.set(id,saved)
  } catch {}

  function sample(source) {
    const w=source?.videoWidth??source?.naturalWidth??source?.width
    const h=source?.videoHeight??source?.naturalHeight??source?.height
    if(!(w>=side&&h>=side)||source.readyState<2)return null
    if(!ctx){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=side
      ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
    }
    const s=Math.min(w,h)
    ctx.drawImage(source,(w-s)/2,(h-s)/2,s,s,0,0,side,side)
    const pixels=ctx.getImageData(0,0,side,side).data
    ctx.clearRect(0,0,side,side)
    const gray=new Float32Array(side*side),blue=new Uint8Array(gray.length)
    for(let i=0;i<gray.length;i++){
      const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2]
      gray[i]=.299*r+.587*g+.114*b
      blue[i]=b>r+22&&b>g+6&&g>r+5&&gray[i]<184?1:0
    }
    return {gray,blue}
  }

  // Pool signed edge strengths over cells. Discard pixels, color and absolute
  // luminance. Spatial coverage rejects blank walls and single strong edges.
  function describe({gray},width,dx,dy){
    const grid=new Float32Array(dims)
    const x0=(side-width)/2+dx,y0=(side-width)/2+dy
    for(let y=0;y<width;y++)for(let x=0;x<width;x++){
      const i=(y+y0)*side+x+x0
      const gx=gray[i+1]-gray[i-1],gy=gray[i+side]-gray[i-side]
      const j=4*(Math.floor(y*cells/width)*cells+Math.floor(x*cells/width))
      grid[j+(gx>0?1:0)]+=Math.min(75,Math.abs(gx))
      grid[j+(gy>0?3:2)]+=Math.min(75,Math.abs(gy))
    }
    let active=0
    for(let i=0;i<dims;i+=4){
      const norm=Math.hypot(grid[i],grid[i+1],grid[i+2],grid[i+3])
      if(norm>width*width*.075)active++
      for(let k=0;k<4;k++)grid[i+k]=Math.round(255*grid[i+k]/(norm+width*width*.09))
    }
    return active>=22?Array.from(grid):null
  }
  function correlation(a,b){
    let ab=0,aa=0,bb=0,sa=0,sb=0
    for(let i=0;i<dims;i++){
      ab+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];sa+=a[i];sb+=b[i]
    }
    return (ab-sa*sb/dims)/Math.sqrt((aa-sa*sa/dims)*(bb-sb*sb/dims))
  }
  // A deliberately conservative silhouette heuristic for uncalibrated devices.
  // Match a blue cap on a lighter base, then look for repeated column edges below.
  function dome({gray,blue}){
    for(const r of [7,10,14,18,22])for(let y=r+2;y<side-2*r;y+=2){
      for(let x=Math.max(24,r+2);x<Math.min(73,side-r-2);x+=2){
        const i=y*side+x
        if(!blue[i-2*side])continue
        let roof=0,above=0,base=0,light=0
        for(let k=-r;k<=r;k++){
          const h=Math.max(1,Math.round(Math.sqrt(r*r-k*k)*.7))
          roof+=blue[i+k-Math.ceil(h*.5)*side]
          above+=blue[i+k-(h+2)*side]
          base+=blue[i+k+2*side]
          light+=gray[i+k+2*side]-gray[i+k-Math.ceil(h*.5)*side]
        }
        if(roof<1.45*r||above>.4*r||base>.45*r||light<42*r)continue
        let edges=0
        for(let k=-r;k<r;k++){
          let contrast=0
          for(let j=r;j<2*r;j++){
            const p=i+side*j+k
            contrast+=gray[p+1]-gray[p-1]
          }
          if(Math.abs(contrast)>26*r)edges++
        }
        if(edges>=Math.max(5,r*.48))return true
      }
    }
    return false
  }
  window.hasLandmarkTemplate=id=>references.has(id)
  window.clearLandmarkTemplate=id=>{
    if(!keys.has(id))return false
    try{localStorage.removeItem(keys.get(id));references.delete(id);return true}catch{return false}
  }
  window.setLandmarkTemplate=(id,video)=>{
    if(!keys.has(id))return false
    try{
      const image=sample(video),features=image&&describe(image,72,0,0)
      if(!features)return false
      localStorage.setItem(keys.get(id),JSON.stringify(features))
      references.set(id,features)
      return true
    }catch{ctx=null;return false}
  }
  window.matchLandmark=(id,video)=>{
    const reference=references.get(id)
    if(!reference&&id!==17)return false
    try{
      const image=sample(video)
      if(!image)return false
      if(!reference)return dome(image)
      for(const width of [72,82,62])for(const dx of [0,-5,5])for(const dy of [0,-5,5]){
        const features=describe(image,width,dx,dy)
        if(features&&correlation(reference,features)>.78)return true
      }
    }catch{ctx=null}
    return false
  }
  window.hasLibraryTemplate=()=>window.hasLandmarkTemplate(17)
  window.clearLibraryTemplate=()=>window.clearLandmarkTemplate(17)
  window.setLibraryTemplate=video=>window.setLandmarkTemplate(17,video)
  window.matchLibrary=video=>window.matchLandmark(17,video)
})()
