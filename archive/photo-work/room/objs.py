from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageFont,ImageEnhance
F='C:/Windows/Fonts/'
def key(im,thresh,seeds=None):
    """see-through wherever the plain background touches the border"""
    w,h=im.size; p=Image.new('RGB',(w+20,h+20),im.getpixel((2,2))); p.paste(im,(10,10))
    MARK=(255,0,255)
    for s in seeds or [(0,0)]: ImageDraw.floodfill(p,s,MARK,thresh=thresh)
    m=Image.new('L',p.size,255); m.putdata([0 if c==MARK else 255 for c in p.getdata()])
    m=m.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.9))
    o=im.copy(); o.putalpha(m.crop((10,10,w+10,h+10))); return o
def poly(im,pts,S=3):
    m=Image.new('L',(im.size[0]*S,im.size[1]*S),0); ImageDraw.Draw(m).polygon([(x*S,y*S) for x,y in pts],fill=255)
    o=im.copy(); o.putalpha(m.resize(im.size,Image.LANCZOS)); return o
def solve(A,b):
    n=len(b); M=[r[:]+[v] for r,v in zip(A,b)]
    for i in range(n):
        p=max(range(i,n),key=lambda r:abs(M[r][i])); M[i],M[p]=M[p],M[i]
        for r in range(n):
            if r!=i:
                f=M[r][i]/M[i][i]; M[r]=[a-f*c for a,c in zip(M[r],M[i])]
    return [M[i][n]/M[i][i] for i in range(n)]
def lay(im,angle,squash=.66,far=.9):
    """rotate, then tilt back so it lies on the desk"""
    im=im.rotate(angle,Image.BICUBIC,expand=True); w,h=im.size; H=int(h*squash); i=w*(1-far)/2
    A,b=[],[]
    for (x,y),(u,v) in zip([(i,0),(w-i,0),(w,H),(0,H)],[(0,0),(w,0),(w,h),(0,h)]):
        A+= [[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]; b+=[u,v]
    return im.transform((w,H),Image.PERSPECTIVE,solve(A,b),Image.BICUBIC)
def tint(im,rgb):
    s=Image.new('RGBA',im.size,rgb+(0,)); s.putalpha(im.getchannel('A')); return s
def thick(im,n,side):
    w,h=im.size; o=Image.new('RGBA',(w,h+n)); 
    for d in range(n,0,-1): o.alpha_composite(tint(im,side(d,n)),(0,d))
    o.alpha_composite(im); return o
def save(im,name,width):
    im=im.crop(im.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox()); im=im.resize((width,round(im.size[1]*width/im.size[0])),Image.LANCZOS)
    im.save(f'out/{name}.webp',quality=86,method=6); print(name,im.size); return im
R=lambda n:Image.open(f'obj/{n}.jpg').convert('RGB')
# polaroid: small pixel smile where the picture goes
p=R(21); w,h=p.size; d=ImageDraw.Draw(p); c=30; ox,oy=w//2-c*4-4,250
for x,y in [(1,0),(1,1),(6,0),(6,1),(0,4),(1,5),(2,6),(3,6),(4,6),(5,6),(6,5),(7,4)]: d.rectangle((ox+x*c,oy+y*c,ox+x*c+c-1,oy+y*c+c-1),fill=(243,214,152))
m=Image.new('L',p.size,0); ImageDraw.Draw(m).rounded_rectangle((3,3,w-4,h-4),14,fill=255); p.putalpha(m); about=save(p,'about_me',620)
# green book
b=key(R(109),34); b=lay(b,9,.62)
exp=save(thick(b,44,lambda d,n:(92,92,52) if d>n-9 or d<4 else ((226,208,168) if d%5 else (196,176,136))),'experience',900)
# sketch pad
s=R(114); sk=key(s,26,[(0,0),(0,500),(0,1040),(690,1040),(690,2)]); c=poly(s,[(0,70),(34,34),(60,26),(640,23),(655,31),(669,60),(671,940),(664,952),(38,952),(29,935),(0,925)]); sk.putalpha(ImageChops.multiply(sk.getchannel('A'),c.getchannel('A'))); sketch=save(sk,'sketchbook',640)
# floppies: one photo, new labels, three copies
f=R(5); d=ImageDraw.Draw(f); d.rounded_rectangle((250,42,736,226),12,fill=(247,241,228)); 
def disk(name,col=None):
    g=f.copy(); 
    if col:
        t=Image.merge('RGB',[ImageChops.screen(g.convert('L'),Image.new('L',g.size,v)) for v in col]); keep=Image.new('L',g.size,255); ImageDraw.Draw(keep).rounded_rectangle((250,42,736,226),12,fill=0); g.paste(t,(0,0),keep)
    ImageDraw.Draw(g).text((276,92),name,font=ImageFont.truetype(F+'courbd.ttf',66),fill=(42,36,64))
    g.putalpha(key(f,150).getchannel('A').filter(ImageFilter.MinFilter(5)))
    hole=Image.new('L',g.size,0); ImageDraw.Draw(hole).ellipse((420,418,624,622),fill=255); g.putalpha(ImageChops.subtract(g.getchannel('A'),hole.filter(ImageFilter.GaussianBlur(1)))); return g
o=Image.new('RGBA',(1900,1500))
for g,a,x,y in [(disk('oss-scout',(58,60,112)),-14,330,0),(disk('NVDA'),9,120,60),(disk('MinimEyes',(170,52,44)),-3,240,190)]:
    t=thick(lay(g,a,.64),9,lambda d,n:(30,26,34)); sh=tint(t,(20,14,30)); sh.putalpha(sh.getchannel('A').point(lambda v:v*.35)); o.alpha_composite(sh,(x+12,y+16)); o.alpha_composite(t,(x,y))
proj=save(o,'projects',820)
# resume page
r=R(112); r=poly(r,[(40,18),(588,14),(598,28),(622,996),(612,1002),(72,1004),(62,994),(46,400)])
d=ImageDraw.Draw(r); T=lambda x,y,t,z,bold=0:d.text((x,y),t,font=ImageFont.truetype(F+('courbd.ttf' if bold else 'cour.ttf'),z),fill=(52,42,58))
T(110,90,'Belinda Guan',56,1)
y=190
for t in ['EDUCATION','McGill University','BCom, Information Technology','Minor in Computer Science','','EXPERIENCE','McGill Ventures','Bright Labz','Marianopolis Model UN','','PROJECTS','MinimEyes','Events Associate','NVDA screen reader']:
    T(110,y,t,28,t.isupper()); y+=50 if t else 24
res=save(lay(r,-7,.62),'resume',760)
sheet=Image.new('RGB',(1500,1500),(223,163,155)); 
for im,x,y in [(about,20,20),(sketch,420,20),(exp,860,20),(proj,20,800),(res,800,800)]:
    q=im.copy(); q.thumbnail((640,680)); sheet.paste(q,(x,y),q)
sheet.save('work/objcheck.jpg')
