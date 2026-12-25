import math,random
from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageEnhance
random.seed(5);GB=ImageFilter.GaussianBlur
X=Image.open('work/X2.png').convert('RGB');OX,OY=770,1150
R=lambda x:round(x*2)
# ---- empty the shelves: wall from the clean strip above, stretched down, with its own grain
def clear(x0,x1,yt,yb,s0,s1,dark,keep=None,fl=6,fr=12,string=None):
    """replace a stretch of shelf with wall. s0..s1: clean rows to grow it from; fl, fr: how softly it meets each side"""
    a,b,t,u=OX+R(x0),OX+R(x1),OY+R(yt),OY+R(yb);w,h=b-a,u-t
    st=X.crop((a,OY+R(s0),b,OY+R(s1)))
    if string: q=OX+R(string)-a; st.paste(st.crop((q-70,0,q-30,st.height)),(q-20,0))
    lo=st.resize((max(2,w//50),1),Image.BOX).resize((w,h),Image.BICUBIC)
    ch=[]
    for c,p_ in zip(lo.split(),(1,1.08,1.3)): # shadows on this wall go brown, not grey
        g=Image.new('L',(1,h));g.putdata([round(255*(1-dark*(y/h)**1.6)**p_) for y in range(h)]);ch.append(ImageChops.multiply(c,g.resize((w,h))))
    lo=Image.merge('RGB',ch);hi=ImageChops.subtract(st,st.filter(GB(9)),1,128);g=Image.new('RGB',(w,h));y=0;f=False
    while y<h: g.paste(hi.transpose(Image.FLIP_TOP_BOTTOM) if f else hi,(0,y));y+=hi.height;f=not f
    p=ImageChops.add(lo,g,1,-128);L_,R_,T_=R(fl),R(fr),R(16)
    mx=Image.new('L',(w,1));mx.putdata([round(255*min(1,x/L_,(w-1-x)/R_)) for x in range(w)]);my=Image.new('L',(1,h));my.putdata([round(255*min(1,y/T_)) for y in range(h)])
    m=ImageChops.multiply(mx.resize((w,h)),my.resize((w,h)))
    if keep: m=ImageChops.subtract(m,keep.crop((a,t,b,u)))
    X.paste(p,(a,t),m)
grn=None
rr,gg,bb=X.split();leaf=ImageChops.subtract(gg,rr).filter(GB(2)).point(lambda v:255 if v>=3 else 0).filter(ImageFilter.MaxFilter(5)).filter(GB(1))
lk=Image.new('L',X.size,0);ImageDraw.Draw(lk).polygon([(OX+R(x),OY+R(y)) for x,y in [(1345,524),(1300,524),(1286,526),(1283,540),(1283,581),(1276,583),(1275,630),(1345,630)]],fill=255)
br=X.crop((OX+R(222),OY+R(362),OX+R(290),OY+R(436)))
clear(186,849,424,628.5,384,424,.2)
b2=br.resize((br.width,R(195)),Image.BICUBIC);X.paste(b2,(OX+R(222),OY+R(434)),Image.eval(b2.convert('L').filter(GB(3)),lambda v:255 if v<95 else 0).filter(GB(1.5)))
clear(1042,1330,472,625.5,440,472,.22,lk,6,42,1236)
d=ImageDraw.Draw(X);pts=[(1237.5,470),(1242.5,503),(1249,580),(1252,626)]
clear(390,952,2,267,-28,2,.2,None,8,24)
# ---- books, cut spine by spine
S=Image.open('clock/b13.jpg').convert('RGB');k=S.width/1500
SP=[(3,99,46,966),(102,180,62,970),(181,262,62,968),(266,343,60,962),(346,433,67,964),(439,515,58,960),(521,598,62,960),(600,679,60,960),(683,768,68,960),(772,854,58,958),(860,938,60,956),(942,1025,56,956),(1031,1104,58,950),(1281,1357,60,944)]
def spine(i,h):
    q=S.crop([round(v*k) for v in (SP[i][0],SP[i][2],SP[i][1],SP[i][3])]);q=q.resize((round(q.width*h/q.height),h),Image.LANCZOS)
    q=ImageEnhance.Color(q).enhance(.58);q=Image.merge('RGB',[c.point(lambda v,f=f:min(255,round(9+v*f))) for c,f in zip(q.split(),(.72,.68,.61))]);q=q.filter(GB(1.1));m=Image.new('L',q.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0,q.width-1,q.height+9),5,fill=255);q.putalpha(m.filter(GB(.7)));return q
def shade(al,x,y,a=.5,blur=22,dx=16,dy=8):
    s=Image.new('L',X.size,0);s.paste(al,(x+dx,y+dy));s=s.filter(GB(blur)).point(lambda v:round(v*a));s.paste(0,(0,round(base+3),X.width,X.height));X.paste((26,19,16),(0,0),s)
def put(im,x,b,a=.5):
    y=round(b-im.height);shade(im.getchannel('A'),x,y,a);X.paste(im.convert('RGB'),(x,y),im.getchannel('A'))
def contact(x0,x1,b):
    s=Image.new('L',X.size,0);ImageDraw.Draw(s).rectangle((x0,b-3,x1,b+7),fill=230);X.paste((20,13,11),(0,0),s.filter(GB(5)))
def row(x,b,ids,lean=None):
    x0=x;ims=[spine(i,h) for i,h in ids];W=sum(i.width for i in ims);Hh=max(i.height for i in ims);g=Image.new('RGBA',(W,Hh));c=0
    for i in ims: g.paste(i,(c,Hh-i.height));c+=i.width
    contact(x+4,x+W-4,b);put(g,x,b);x+=W
    if lean:
        i=spine(*lean[:2]);r=i.rotate(lean[2],Image.BICUBIC,expand=True);bb_=r.getchannel('A').point(lambda v:255*(v>40)).getbbox();r=r.crop(bb_);contact(x+r.width-i.width,x+r.width-6,b);put(r,x-2,b);x+=r.width
    return x
up=lambda x:OY+R(267.5-(x-400)*.0035);base=up(500)
e=row(OX+R(402),up(500),[(8,505),(3,482),(9,528),(12,486),(0,548),(6,500),(2,518)],(7,492,9));print('upper books end',(e-OX)/2)
# an old cloth book standing against the wall
g=Image.open('obj/109.jpg').convert('RGB').crop((22,14,716,1010));g=g.resize((285,409),Image.LANCZOS);g=ImageEnhance.Color(g).enhance(.8);g=Image.merge('RGB',[c.point(lambda v,f=f:round(8+v*f)) for c,f in zip(g.split(),(.78,.74,.66))]).convert('RGBA');base=up(700);contact(OX+R(712)+4,OX+R(712)+280,base);put(g,OX+R(712),base,.6)
base=OY+R(626.5);e=row(OX+R(1060),base,[(4,455),(10,430),(11,470),(13,440),(5,425)],(6,430,7));print('lower books end',(e-OX)/2)
# redraw the hanging string in front of the books
d=ImageDraw.Draw(X);d.line([(OX+R(x),OY+R(y)) for x,y in pts],fill=(88,80,62),width=3)
X.save('work/X3.png',compress_level=1);O=Image.open('work/X2.png');W=Image.new('RGB',(960,640));W.paste(O.crop((OX+2400,OY+880,OX+2720,OY+1300)).resize((480,630)),(0,0));W.paste(X.crop((OX+2400,OY+880,OX+2720,OY+1300)).resize((480,630)),(480,0));W.save('clock/edge.png');X.crop((OX,OY,OX+3350,OY+1500)).resize((1675,750)).save('clock/x3.png')
# ---- the clock, hands taken off
C=Image.open('clock/c6z.png').convert('RGB');cx,cy=487,906;P=lambda r,a:(cx+r*math.sin(math.radians(a)),cy-r*math.cos(math.radians(a)))
src=C.copy()
def wipe(turn,shapes):
    m=Image.new('L',C.size,0);q=ImageDraw.Draw(m)
    for (a0,r0),(a1,r1),w in shapes: q.line([P(r0,a0),P(r1,a1)],fill=255,width=w)
    C.paste(src.rotate(turn,Image.BICUBIC,center=(cx,cy)),(0,0),m.filter(GB(1.5)))
# rotate(+t) turns anticlockwise: a spot at angle a is filled from angle a+t
wipe(-30,[((305,25),(305,205),16),((305,100),(305,190),44)])
wipe(30,[((326,20),(326,100),34)])
wipe(30,[((64,25),(64,222),18),((64,125),(64,208),46)])
wipe(30,[((138,25),(138,320),14)])
wipe(-30,[((214,25),(214,214),16)])
q=ImageDraw.Draw(C);q.ellipse((cx-46,cy-46,cx+46,cy+46),fill=src.getpixel((487,800)))
m=Image.new('L',(975*2,1440*2),0);q=ImageDraw.Draw(m);D=lambda *p:[v*2 for v in p]
q.ellipse(D(366,43,613,277),fill=255);q.ellipse(D(384,64,595,262),fill=0)
q.polygon([v*2 for p in [(440,262),(462,222),(508,222),(528,262),(526,310),(560,318),(610,345),(655,395),(684,450),(692,488),(680,505),(650,514),(330,514),(296,506),(281,490),(290,450),(318,395),(365,345),(410,318),(450,310)] for v in p],fill=255)
q.ellipse(D(55,476,924,1338),fill=255)
for s in(1,-1):
    f=lambda x:x if s==1 else 968-x
    q.polygon([v*2 for p in [(f(222),1246),(f(300),1290),(f(252),1326),(f(222),1352),(f(180),1330),(f(196),1296)] for v in p],fill=255);q.ellipse([v*2 for v in((min(f(159),f(226))),1323,(max(f(159),f(226))),1391)],fill=255)
m=m.resize(C.size,Image.LANCZOS).filter(ImageFilter.MinFilter(3)).filter(GB(.8));C.putalpha(m);C=C.crop((52,40,928,1394));C.save('clock/clock.png');print('clock',C.size,'centre %',100*(cx-52)/876,100*(cy-40)/1354)
z=Image.new('RGB',(876,1354),(150,130,120));z.paste(C.convert('RGB'),(0,0),C.getchannel('A'));z.resize((438,677)).save('clock/clockz.png')
