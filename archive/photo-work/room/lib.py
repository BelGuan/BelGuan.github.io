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
