from prepare import *
canvas=Image.new('RGB',(6*235,314*3),'#f1eeea')
for i in range(6):
 for j,n in enumerate([1,148,82] if not i else [1,24,39]):
  p=out/f'{i}/{n}.webp'
  if not p.exists():continue
  im=Image.open(p).resize((235,314))
  canvas.paste(im,(235*i,j*314),im)
canvas.save('review.jpg',quality=93)
