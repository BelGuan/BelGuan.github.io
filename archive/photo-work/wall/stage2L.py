import json,math,random
exec(open('lib.py').read())
from PIL import ImageOps
random.seed(7)
B=Image.open('work/B1.png').convert('RGB'); W,H=B.size; ART=json.load(open('art/have.json')); GB=ImageFilter.GaussianBlur
SITE='C:/Users/guanb/dev/personal-site/public/'
def pm(size,ps,blur=1.5,S=1):
    m=Image.new('L',size,0); d=ImageDraw.Draw(m)
    for p in ps: d.polygon(p,fill=255)
    return m.filter(GB(blur)) if blur else m
# ---- widen: mirror both edges
E=420; N=0; X=Image.new('RGB',(W+E+N,H)); X.paste(B,(E,0)); X.paste(ImageOps.mirror(B.crop((0,0,360,H))).resize((E,H)),(0,0)); XW=X.width
# ---- which pixels are bare wall, and how bright the wall is there
K=20; sm=X.resize((XW//K,H//K),Image.BOX); w,h=sm.size; hsv=sm.convert('HSV'); p=sm.load(); q=hsv.load()
ok=Image.new('L',(w,h)); o=ok.load()
for y in range(h):
    for x in range(w):
        R,G,Bb=p[x,y]; o[x,y]=255 if q[x,y][1]<70 and 78<R<235 and R>=G-1 and G-R<2 and y*K<4120 and not(2020<y*K<2540 and x*K-E>380 or 1000<y*K<1860 and 380<x*K-E<3620) else 0
ok=ok.filter(ImageFilter.MinFilter(3)); acc=None
layers=[]
for rad in (3,9,26,70):
    m=ok.filter(GB(rad)); c=Image.composite(sm,Image.new('RGB',(w,h)),ok).filter(GB(rad)); layers.append((m.load(),c.load()))
wm=Image.new('RGB',(w,h)); wp=wm.load()
for y in range(h):
    for x in range(w):
        for m,c in layers:
            if m[x,y]>40: wp[x,y]=tuple(min(255,round(v*255/m[x,y])) for v in c[x,y]); break
        else: wp[x,y]=(150,140,130)
wm=wm.filter(GB(2)); WM=wm.resize(X.size,Image.BICUBIC)
df=ImageChops.difference(X.filter(GB(1.5)),WM).split(); df=ImageChops.lighter(ImageChops.lighter(df[0],df[1]),df[2])
r,g,b=X.split(); green=ImageChops.subtract(g,r).filter(GB(2)).point(lambda v:255 if v>=3 else 0)
bare=ImageChops.subtract(df.point(lambda v:255 if v<34 else 0),green).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MaxFilter(5)).filter(GB(1.6))
lumi=X.convert('L').filter(GB(2)); sure=ImageChops.subtract(lumi.point(lambda v:255 if v>66 else 0),green).filter(ImageFilter.MedianFilter(7)).filter(GB(1.6))
for bx in [(1195,2560,2790,3780),(430,2560,800,3330),(925,2560,1200,2760),(0,2560,440,3300)]: bx=(bx[0]+E,bx[1],bx[2]+E,bx[3]); bare.paste(sure.crop(bx),bx)
bare.paste(0,(385+E,2020,3700+E,2542)); bare.paste(0,(3520,4080,XW,H))
# the repainted patches behind the computer and at the left are certainly wall unless green
shade=ImageOps.grayscale(wm).point(lambda v:min(255,round(v*255/196))).resize(X.size,Image.BICUBIC)
t=ImageOps.grayscale(B.crop((1300,40,2700,760))); t=ImageChops.subtract(t,t.filter(GB(12)),1,128); T=Image.new('L',X.size,128)
for i in range(0,XW,1400):
    for j in range(0,H,720): T.paste(ImageOps.mirror(t) if (i//1400)%2 else t,(i,j))
clean=ImageChops.add(WM,Image.merge('RGB',[T]*3),1,-128); cm=Image.new('L',X.size,0); d=ImageDraw.Draw(cm); d.rectangle((0,0,XW,1812),fill=255); d.rectangle((0,1700,3640+E,1888),fill=255)
for bx in [(770,1700,955,2036),(2960,1700,3330,2052)]: d.rectangle((bx[0]+E,bx[1],bx[2]+E,bx[3]),fill=255)
keepg=green.copy(); keepg.paste(0,(0,0,XW,1812)); keepg.paste(0,(0,1700,3330+E,2052)); cm=ImageChops.subtract(cm.filter(GB(10)),keepg.filter(GB(2))); X=Image.composite(clean,X,cm); bare.paste(255,(0,0,XW,1812)); bare=ImageChops.lighter(bare,cm)
# ---- hang flat things on the wall
G=X.copy(); PM=Image.new('L',X.size,0)
def paper(im,w,edge=.012,sat=.9,warm=(246,238,224)):
    im=im.convert('RGB'); e=int(min(im.size)*edge); im=im.crop((e,e,im.width-e,im.height-e)); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im=ImageEnhance.Color(im).enhance(sat); im=ImageChops.multiply(im,Image.new('RGB',im.size,warm)); im=im.point(lambda v:round(14+v*.93))
    # a sheet is never perfectly flat: soft light across it, brighter where a corner lifts
    n=Image.new('L',(5,6)); n.putdata([random.randint(108,146) for _ in range(30)]); n=n.resize(im.size,Image.BICUBIC); return ImageChops.add(im,Image.merge('RGB',[n]*3),1,-128)
def art(i,w,edge=.02,**k): return paper(Image.open(f"art/t/{ART[i]['id']}.jpg"),w,edge,**k)
def framed(im,mat=46,fr=22,col=(58,40,28)):
    o=Image.new('RGB',(im.width+2*(mat+fr),im.height+2*(mat+fr)),col); d=ImageDraw.Draw(o); W_,H_=o.size
    for i in range(fr): k=.75+.6*math.sin(math.pi*i/fr); d.rectangle((i,i,W_-1-i,H_-1-i),outline=tuple(min(255,int(c*k)) for c in col))
    d.rectangle((fr,fr,W_-fr-1,H_-fr-1),fill=(226,218,202)); 
    for i in range(8): d.line((fr,fr+i,W_-fr,fr+i),fill=tuple(int(c*(.62+.045*i)) for c in (226,218,202))); d.line((fr+i,fr,fr+i,H_-fr),fill=tuple(int(c*(.72+.034*i)) for c in (226,218,202)))
    o.paste(im,(mat+fr,mat+fr)); d.rectangle((mat+fr-2,mat+fr-2,mat+fr+im.width+1,mat+fr+im.height+1),outline=(188,178,160),width=2); return o
def shadow(al,pos,off,blur,k):
    s=Image.new('L',X.size,0); s.paste(al,(pos[0]+off[0],pos[1]+off[1])); bb=(max(0,pos[0]-90),max(0,pos[1]-90),min(XW,pos[0]+al.width+110),min(H,pos[1]+al.height+110)); bb=bb if bb[2]>bb[0] and bb[3]>bb[1] else (0,0,1,1); c=s.crop(bb).filter(GB(blur)).point(lambda v:round(v*k)); G.paste((26,18,16),bb,c)
def hang(im,cx,cy,ang=0,fix=None,lift=1.0,quad=None,on=None):
    im=im.convert('RGBA'); 
    if quad: # onto the side wall: the edge nearer to us is taller
        W_,H_=im.size; g=quad; A,b=[],[]
        for (x,y),(u,v) in zip([(0,0),(W_,g),(W_,H_-g),(0,H_)],[(0,0),(W_,0),(W_,H_),(0,H_)]): A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]; b+=[u,v]
        im=im.transform((W_,H_),Image.PERSPECTIVE,solve(A,b),Image.BICUBIC)
    im=im.rotate(ang,Image.BICUBIC,expand=True); al=im.getchannel('A').filter(GB(.8)); x0,y0=cx+E-im.width//2,cy-im.height//2
    shadow(al,(x0,y0),(int(16*lift),int(20*lift)),16*lift,.42); shadow(al,(x0,y0),(4,5),4,.5)
    G.paste(im.convert('RGB'),(x0,y0),al); PM.paste(255,(x0,y0),al)
    r=math.radians(ang)
    def at(u,v): dx,dy=(u-.5)*iw,(v-.5)*ih; return cx+E+dx*math.cos(r)+dy*math.sin(r),cy-dx*math.sin(r)+dy*math.cos(r)
    iw=abs(im.width*math.cos(r))-abs(im.height*math.sin(r)); iw/=math.cos(2*r); ih=(im.height*abs(math.cos(r))-im.width*abs(math.sin(r)))/math.cos(2*r)
    for f in fix or []:
        if f[0]=='pin': pin(*at(f[1],f[2]),f[3])
        else: tape(*at(f[1],f[2]),f[3],f[4],ang)
def tape(x,y,col,a,base,L=118,Hh=40):
    t=Image.new('RGBA',(L,Hh),col+(205,)); d=ImageDraw.Draw(t)
    for i in range(0,L,9): d.line((i,0,i,Hh),fill=tuple(min(255,c+10) for c in col)+(214,),width=3)
    for i in range(0,Hh,8):
        d.polygon([(0,i),(5,i+4),(0,i+8)],fill=(0,0,0,0)); d.polygon([(L,i),(L-5,i+4),(L,i+8)],fill=(0,0,0,0))
    t=t.rotate(a+base,Image.BICUBIC,expand=True); P=(int(x-t.width/2),int(y-t.height/2)); shadow(t.getchannel('A'),P,(2,3),3,.35); G.paste(t.convert('RGB'),P,t.getchannel('A'))
def pin(x,y,col):
    x,y=int(x),int(y); n=15; big=Image.new('RGBA',(n*8,n*8)); d=ImageDraw.Draw(big)
    for i in range(24): k=.62+.02*i; rr=n*3*(1-i/30); cx=n*4-i*.8; d.ellipse((cx-rr,cx-rr,cx+rr,cx+rr),fill=tuple(min(255,int(c*k)) for c in col)+(255,))
    d.ellipse((n*2.6,n*2.4,n*3.5,n*3.2),fill=(255,250,240,200)); t=big.resize((n*2+8,n*2+8),Image.LANCZOS); P=(x-t.width//2,y-t.height//2); shadow(t.getchannel('A'),P,(12,15),6,.55); G.paste(t.convert('RGB'),P,t.getchannel('A'))
def pola(src,q,w):
    im=Image.open(f'new/{src}.jpg').convert('RGB'); ww=round(math.dist(q[0],q[3])); hh=round(math.dist(q[0],q[1])); im=im.transform((ww,hh),Image.QUAD,sum(map(tuple,q),()),Image.BICUBIC); return paper(im,w,.004)
P={'sea':('p3',[(48,562),(92,1408),(796,1370),(748,518)]),'rock':('p3',[(852,302),(844,1158),(1546,1162),(1556,312)]),'sand':('p3',[(1648,496),(1612,1350),(2314,1376),(2348,526)]),
 'dome':('pdome',[(54,82),(54,1050),(854,1050),(854,82)]),'lake':('plake',[(4,4),(4,1090),(896,1090),(896,4)]),'plane':('pplane',[(32,44),(28,1156),(872,1156),(876,40)]),'shop':('pshop',[(4,4),(4,1095),(896,1095),(896,4)]),'tree':('ptree',[(46,50),(46,1300),(772+90,1300),(862,50)])}
def pl(n,w=282): return pola(*P[n],w)
def note(txt,w,col,size,font='Inkfree.ttf'):
    im=Image.new('RGB',(w,w),col); d=ImageDraw.Draw(im); d.multiline_text((w*.12,w*.14),txt,fill=(48,40,62),font=ImageFont.truetype(F+font,size),spacing=6); return paper(im,w,0,1)
RED,BLU,YEL,GRN,PNK=(196,62,50),(70,98,150),(226,176,70),(92,128,92),(222,160,158); WHT=(236,230,216)
two=lambda c,a=38:[('tape',.04,.02,c,a),('tape',.96,.02,c,-a)]
top=lambda c,a=3:[('tape',.5,.0,c,a)]
# top wall
hang(framed(art(53,520)),2700,1350); hang(art(18,640),690,1330,-1.2,two(WHT)); hang(art(41,520),1310,1330,1.5,two(PNK)); hang(art(9,780),1985,1130,-.8,two(YEL))
hang(art(47,430),3290,1240,1.2,two(WHT)); hang(art(88,300),1790,1600,4,top(BLU)); hang(pl('plane',270),2160,1620,-5,top(PNK)); hang(art(4,430),190,1330,.8,two(BLU)); hang(pl('shop',270),3090,1640,-4,top(YEL)); hang(art(37,480),3740,1330,-1,two(GRN))
hang(art(33,400),-215,1500,0,quad=46)
# left of the shelf, under and behind the lamp
hang(art(22,300),190,1935,-1.4,two(WHT)); hang(art(132,590),330,2990,1.0,two(PNK)); hang(pl('lake',262),690,2700,-5,top(YEL)); hang(art(71,330),-222,2620,0,quad=44); hang(art(144,300),-215,3270,0,quad=36); hang(pl('sand',262),700,3080,4,top(GRN))
# the pin board behind the computer
ck=Image.open('new/cork.jpg').convert('RGB').resize((1560,1041),Image.LANCZOS); ck=ImageEnhance.Color(ck).enhance(.72); ck=ImageEnhance.Brightness(ck).enhance(.98)
bw,bh,fr=1490,1080,34; bd=Image.new('RGB',(bw,bh)); wood=B.crop((700,2445,2300,2500)).resize((bw,fr)); wv=wood.rotate(90,expand=True).resize((fr,bh)); bd.paste(ck.resize((bw,bh)),(0,0)); wood=ImageEnhance.Brightness(wood).enhance(1.25); wv=ImageEnhance.Brightness(wv).enhance(1.1)
ins=Image.new('L',(bw,bh),0); ImageDraw.Draw(ins).rectangle((fr-6,fr-6,bw-fr+4,bh-fr+4),fill=255); ii=ins.filter(GB(14)); bd=Image.composite(bd,ImageEnhance.Brightness(bd).enhance(.45),ii.point(lambda v:max(0,min(255,int((v-110)*2.4)))))
bd.paste(wv,(0,0)); bd.paste(ImageOps.mirror(wv),(bw-fr,0)); bd.paste(wood,(0,0)); bd.paste(ImageOps.flip(wood),(0,bh-fr)); hang(bd,2015,3130,0,lift=1.5)
pc=lambda c:[('pin',.5,.05,c)]
hang(art(136,430),2020,2840,1.6,pc(RED)); hang(art(94,330),1500,3560,-3,pc(YEL)); hang(art(145,330),1500,2860,-2.5,pc(BLU)); hang(pl('rock'),1450,3260,4,pc(WHT)); hang(pl('dome'),1735,2800,3,pc(RED)); hang(pl('sea'),2330,2800,-4,pc(GRN)); hang(art(2,330),2580,2900,2,pc(YEL)); hang(note('water\nthe\nplants!',190,(244,216,120),44),2500,3010,5,pc(RED)); hang(art(88,290),2600,3260,-3,pc(PNK)); hang(pl('tree',172),2480,3300,5,pc(BLU)); hang(art(114,200),1800,3060,-4,pc(GRN)); hang(note(':)',150,(232,170,166),76),1330+40,3060,-6,pc(YEL))
# the wall's own light and shadow falls on the paper too
lit=ImageChops.multiply(G,Image.merge('RGB',[shade]*3)); X=Image.composite(Image.composite(lit,G,PM),X,bare)
# a card on the shelf, and a canvas leaning in the corner behind the books
G=X.copy(); cd_=art(142,166,.05).crop((0,0,166,262)); G.paste(ImageEnhance.Brightness(cd_).enhance(.86),(484+E,2094))
cv=art(63,850,.02); cv2=Image.new('RGB',(cv.width+14,cv.height),(196,186,168)); cv2.paste(cv,(0,0)); y0=3560; keep=X.copy(); hang(ImageEnhance.Brightness(framed(cv2,2,20,(150,112,74))).enhance(.72),-10,3715,-1.2,lift=2)
lf=green.copy(); lf.paste(0,(0,0,E+205,H)); pot=pm(X.size,[[(E+355,3985),(E+1000,3985),(E+960,4370),(E+400,4370)]],2); X=Image.composite(keep,G,ImageChops.lighter(lf.filter(GB(1.5)),pot))
X.save('work/XL.png',compress_level=1); bare.save('work/bareL.png'); q=X.copy(); q.thumbnail((1700,1700)); q.save('work/xl.jpg',quality=88); 
