import json,math,sys
exec(open('lib.py').read())
from PIL import ImageOps
B=Image.open('room/B.jpg').convert('RGB'); W,H=B.size
SITE='C:/Users/guanb/dev/personal-site/public/'
def poly_mask(size,ps,blur=1.5):
    m=Image.new('L',size,0); d=ImageDraw.Draw(m)
    for p in ps: d.polygon(p,fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m
def ell(cx,cy,rx,ry): return [(cx+rx*math.cos(t*math.pi/60),cy+ry*math.sin(t*math.pi/60)) for t in range(120)]
r,g,b=B.split()
grn=ImageChops.darker(ImageChops.subtract(g,r),ImageChops.subtract(g,b)).filter(ImageFilter.GaussianBlur(2)).point(lambda v:255 if v>=3 else 0)
dark=B.convert('L').filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15)).point(lambda v:255 if v<62 else 0)
leaf=ImageChops.lighter(grn,dark).filter(ImageFilter.MedianFilter(5))
# what goes: the iMac and the fan
imac=poly_mask(B.size,[[(1180,2606),(2846,2606),(2846,3790),(1180,3790)],[(1700,3700),(2320,3700),(2320,3860),(1700,3860)],[(1186,3050),(1172,3100),(1184,3165),(1172,3240),(1140,3292),(1200,3300)]],0)
front=[[(1180,2785),(1200,2815),(1225,2838),(1250,2862),(1268,2895),(1281,2940),(1262,2975),(1240,3000),(1228,3030),(1210,3048),(1195,3035),(1180,3025)],
 [(1180,3570),(1200,3598),(1222,3632),(1245,3680),(1258,3730),(1264,3780),(1180,3780)],
 [(2632,3290),(2640,3268),(2665,3261),(2700,3272),(2745,3278),(2770,3300),(2800,3330),(2840,3362),(2815,3362),(2770,3350),(2720,3345),(2680,3328),(2650,3325),(2636,3312)],
 [(2786,3385),(2792,3373),(2812,3360),(2840,3355),(2840,3452),(2815,3425),(2798,3402)],[(2765,3490),(2775,3450),(2800,3438),(2840,3440),(2840,3512),(2800,3511),(2775,3502)],
 [(2675,3588),(2680,3545),(2700,3530),(2760,3518),(2840,3510),(2840,3546),(2800,3549),(2740,3566),(2715,3589),(2690,3592)],[(2782,3655),(2788,3610),(2810,3595),(2840,3590),(2840,3712),(2815,3697),(2800,3672)]]
imac=ImageChops.subtract(imac,poly_mask(B.size,front,0))
fan=poly_mask(B.size,[ell(228,2955,446,500),[(30,2440),(320,2440),(320,2530),(30,2530)],[(0,2700),(60,2700),(60,3440),(0,3440)]],0); fan.paste(255,(0,3330,470,3860)); fan.paste(255,(0,3850,350,4125)); fan.paste(0,(400,2420,720,2545)); edge=fan.crop((0,2700,425,3130)); edge2=fan.crop((0,3100,215,3400)); fan=ImageChops.subtract(fan,leaf); fan.paste(edge,(0,2700)); fan.paste(edge2,(0,3100)); fan=fan.filter(ImageFilter.MaxFilter(3))
edge_=B.convert('HSV').split()[1].point(lambda v:255 if v>118 else 0).filter(ImageFilter.MedianFilter(7)); edge_.paste(0,(1187,2612,2838,3780)); imac=ImageChops.subtract(imac,edge_); patch=ImageChops.lighter(imac,fan)
# rebuild the wall behind them from the wall around them
K=24; sm=B.resize((W//K,H//K),Image.BOX); w,h=sm.size; pm=patch.resize((w,h),Image.BOX); px=sm.load(); mk=pm.load(); hs=sm.convert('HSV').load(); lf=leaf.resize((w,h),Image.BOX).load()
def wall(x,y): R,G,Bb=px[x,y]; return mk[x,y]==0 and lf[x,y]<20 and hs[x,y][1]<112 and 62<R<225 and R>=G-1 and G-R<2
val={}; state=[[0]*w for _ in range(h)]
for y in range(2380//K,4140//K):
    for x in range(w):
        if mk[x,y]>0: state[y][x]=1; val[x,y]=[172.,160.,148.]
        elif wall(x,y): state[y][x]=2; val[x,y]=[float(c) for c in px[x,y]]
un=[(x,y) for (x,y) in val if state[y][x]==1]; nb={p:[q for q in ((p[0]-1,p[1]),(p[0]+1,p[1]),(p[0],p[1]-1),(p[0],p[1]+1)) if q in val] for p in un}
for it in range(260):
    for p in un:
        n=nb[p]
        if n:
            v=val[p]
            for c in range(3): v[c]+=1.8*(sum(val[q][c] for q in n)/len(n)-v[c])
f=sm.copy(); fp=f.load()
for p in un: fp[p]=tuple(max(0,min(255,round(c))) for c in val[p])
# spread the fill one ring outward so the upscale does not bleed leaf colour in
for y in range(1,h-1):
    for x in range(1,w-1):
        if state[y][x]!=1 and (state[y][x]!=2):
            n=[fp[q] for q in ((x-1,y),(x+1,y),(x,y-1),(x,y+1),(x-1,y-1),(x+1,y+1)) if state[q[1]][q[0]]==1]
            if n: fp[x,y]=tuple(sum(c[i] for c in n)//len(n) for i in range(3))
f=f.resize((W,H),Image.BICUBIC)
t=ImageOps.grayscale(B.crop((1300,40,2700,760))); t=ImageChops.subtract(t,t.filter(ImageFilter.GaussianBlur(12)),1,128); T=Image.new('L',(W,H),128)
for i in range(0,W,1400):
    for j in range(0,H,720): T.paste(ImageOps.mirror(t) if (i//1400)%2 else t,(i,j))
T=Image.merge('RGB',[T]*3); f=ImageChops.add(f,T,1,-128)
B.paste(f,(0,0),ImageChops.lighter(patch.filter(ImageFilter.GaussianBlur(2)),ImageChops.subtract(patch.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(9)),leaf)))
# the earphone case on the riser becomes wood
cs=poly_mask(B.size,[[(1545,3868),(1775,3868),(1775,3962),(1545,3962)]],8); q=B.copy(); q.paste(ImageOps.mirror(B.crop((1310,3860,1545,3970))),(1545,3860)); B.paste(q,(0,0),cs)
# the trackpad becomes desk
td=poly_mask(B.size,[[(2415,4285),(2735,4285),(2735,4425),(2415,4425)]],7); q=B.copy(); q.paste(ImageOps.mirror(B.crop((770,4270,1110,4440))),(2405,4270)); B.paste(q,(0,0),td)
# someone else's bookmark becomes plain pot
bm=poly_mask(B.size,[[(3018,3908),(3172,3908),(3170,4350),(3018,4350)]],0); bm=ImageChops.subtract(bm,grn).filter(ImageFilter.GaussianBlur(3)); sL,sR=[B.crop((a,3960,a+22,4120)).resize((1,1),Image.BOX).getpixel((0,0)) for a in (2990,3178)]; pot=Image.new('RGB',(2,1)); pot.putpixel((0,0),sL); pot.putpixel((1,0),sR); pot=pot.resize((160,450),Image.BILINEAR); pot=ImageChops.add(pot,T.crop((0,0,160,450)),1,-128); q=B.copy(); q.paste(pot,(3015,3905)); B.paste(q,(0,0),bm)
# someone else's print becomes a small pixel sunset
c=Image.new('RGB',(28,44)); C=c.load(); bay=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
for y in range(44):
    for x in range(28):
        sun=(x-18)**2+(y-17)**2<36; hill=y>27-6*math.exp(-((x-7)/6)**2)-3*math.exp(-((x-22)/5)**2); v=1 if sun else .12 if hill and y<36 else .75-.012*y
        C[x,y]=(238,212,160) if v>(bay[y%4][x%4]+.5)/16 else (62,52,88)
B.paste(ImageEnhance.Brightness(c.resize((166,262),Image.NEAREST)).enhance(.86).filter(ImageFilter.GaussianBlur(1.2)),(484,2094))
# widen the photo a little on both sides
E=420; X=Image.new('RGB',(W+2*E,H)); X.paste(B,(E,0)); X.paste(ImageOps.mirror(B.crop((0,0,350,H))).resize((E,H),Image.LANCZOS),(0,0))
X.paste(ImageOps.mirror(B.crop((W-160,0,W,1800))).resize((E,1800),Image.LANCZOS),(E+W,0)); X.paste(B.crop((W-40,1700,W,H)).resize((E,H-1700)),(E+W,1700))
fe=Image.new('L',(520,H-1900),255); fd=ImageDraw.Draw(fe)
for i in range(150): fd.line((i,0,i,H),fill=round(255*i/150))
fv=Image.new('L',fe.size,255); vd=ImageDraw.Draw(fv)
for i in range(200): vd.line((0,i,520,i),fill=round(255*i/200))
X.paste(ImageEnhance.Brightness(B.crop((3330,1900,3850,H))).enhance(.8),(W+2*E-520,1900),ImageChops.multiply(fe,fv))
# a big soft leaf close to the camera hides the repeat and adds depth
lc=B.crop((2760,840,3300,1330)); lr,lg,lb=lc.split(); lm=ImageChops.subtract(lg,lb).filter(ImageFilter.GaussianBlur(2)).point(lambda v:max(0,min(255,(v-19)*22))); lm=lm.filter(ImageFilter.MedianFilter(5))
wl=ImageChops.subtract(lr,lg).point(lambda v:0 if v>6 else 255).filter(ImageFilter.MedianFilter(5)); lm=ImageChops.lighter(ImageChops.multiply(lm,wl),lc.convert('L').point(lambda v:255 if v<62 else 0)); lc.putalpha(lm)
for sc,an,x,y,br,bl,fl_ in [(1.55,35,W+2*E-560,1560,.5,7,0),(2.3,-28,W+2*E-820,2820,.42,15,1),(2.0,60,W+2*E-520,3560,.36,18,0)]:
    q=ImageOps.mirror(lc) if fl_ else lc; q=q.resize((int(lc.width*sc),int(lc.height*sc)),Image.LANCZOS).rotate(an,Image.BICUBIC,expand=True); a=q.getchannel('A').filter(ImageFilter.GaussianBlur(bl)); c2=ImageEnhance.Brightness(q.convert('RGB').filter(ImageFilter.GaussianBlur(bl))).enhance(br); X.paste(c2,(x,y),a)
# --- objects, toned to sit in the photo
def tone(im,b=.84,s=.86,top=1.04,bot=.78,soft=.8):
    a=im.getchannel('A'); q=ImageEnhance.Color(im.convert('RGB')).enhance(s); q=ImageEnhance.Brightness(q).enhance(b)
    q=Image.merge('RGB',[ch.point(lambda v,k=k:min(255,round(10+v*k*.95))) for ch,k in zip(q.split(),(1.0,.965,.91))])
    gr=Image.new('L',(1,64)); gr.putdata([round(127*(top+(bot-top)*i/63)) for i in range(64)]); gr=gr.resize(im.size); q=ImageChops.multiply(q,Image.merge('RGB',[gr]*3)); q=ImageChops.add(q,q)
    q=q.filter(ImageFilter.GaussianBlur(soft)); q.putalpha(a); return q
wb=lambda p:Image.open(p).convert('RGBA')
comp=wb(SITE+'desk/computer.webp'); mac=comp.crop((325,0,1215,1167))
# its photo was taken from above: straighten the sides and flatten the top so it matches the room
face=mac.transform((880,1017),Image.QUAD,(5,150,59,1167,840,1167,885,150),Image.BICUBIC); top_=mac.crop((5,0,885,150)).resize((880,62),Image.LANCZOS)
mac=Image.new('RGBA',(880,1079)); mac.paste(top_,(0,0)); mac.paste(face,(0,62))
kb=comp.crop((0,1185,1500,1645))
R=lambda n:Image.open(f'obj/{n}.jpg').convert('RGB')
book=key(R(109),34); skt=wb('out/sketchbook.webp'); pol=wb('out/about_me.webp')
ns={}; src=open('objs.py').read(); a=src.index('# floppies'); z=src.index("o=Image.new('RGBA',(1900,1500))"); exec(src[a:z]); 
def thickr(im,n,col):
    o=Image.new('RGBA',(im.width+n,im.height+n//2)); 
    for d in range(n,0,-1): o.alpha_composite(tint(im,col),(d,d//2))
    o.alpha_composite(im); return o
fl=Image.new('RGBA',(1750,1350))
for gg,an,x,y in [(disk('oss-scout',(58,60,112)),-13,480,30),(disk('NVDA'),7,30,60),(disk('MinimEyes',(170,52,44)),-2,250,230)]:
    q=thickr(gg.rotate(an,Image.BICUBIC,expand=True),7,(28,24,32)); sh=tint(q,(10,8,14)); sh.putalpha(sh.getchannel('A').filter(ImageFilter.GaussianBlur(14)).point(lambda v:v*.6)); fl.alpha_composite(sh,(x+18,y+12)); fl.alpha_composite(q,(x,y))
src2=src[src.index('# resume page'):src.index('res=save')]; exec(src2); page=r
crop=lambda im:im.crop(im.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox())
O={'computer':tone(mac,.8,.92,1.02,.84),'about_me':tone(pol),'sketchbook':tone(skt,.86),'experience':tone(thickr(crop(book).rotate(3,Image.BICUBIC,expand=True),16,(150,134,100)),.8),'projects':tone(fl,.86),'resume':tone(crop(page.rotate(-3,Image.BICUBIC,expand=True)),.82),
 'brushes':tone(wb('out2/brushes.webp'),.88,.9),'lamp':tone(wb('out2/lamp.webp'),.95,1,1,.95),'bushy':tone(wb('out2/bushy.webp'),.66,.85),'keyboard':tone(kb,.8,.9)}
O={k:crop(v) for k,v in O.items()}
def put(bg,name,x,y,w,kind='stand',bake=False):
    """x is the middle, y the bottom edge, in photo pixels (or the top edge when hanging)"""
    im=O[name]; hh=round(im.height*w/im.width); hh=round(hh*.55) if name=='keyboard' else hh
    im=im.resize((w,hh),Image.LANCZOS); x0=x+E-w//2; y0=y if kind=='hang' else y-hh
    sh=Image.new('L',bg.size,0); al=im.getchannel('A')
    if kind=='hang' and name!='lamp': sh.paste(al,(x0+16,y0+18)); sh=sh.filter(ImageFilter.GaussianBlur(18)).point(lambda v:v*.55)
    elif kind!='hang':
        s2=sh.copy(); s2.paste(al,(x0+46,y0+22)); s2=s2.filter(ImageFilter.GaussianBlur(38)).point(lambda v:v*.42)
        ImageDraw.Draw(sh).ellipse((x0+w*.02,y-w*.035-8,x0+w*1.02,y+w*.035+10),fill=235); sh=ImageChops.lighter(sh.filter(ImageFilter.GaussianBlur(12)).point(lambda v:v*.85),s2)
    bg.paste(Image.new('RGB',bg.size,(24,17,16)),(0,0),sh)
    if bake: bg.paste(im,(x0,y0),im)
    return x0,y0,w,hh,im
S=.6; layout={}
def build(tag,items,crop_box):
    bg=X.copy(); L={}; l,t,rr,bb=crop_box; prev=bg.copy()
    for name,x,y,w,kind in items:
        x0,y0,ww,hh,im=put(bg,name,x,y,w,kind,name=='keyboard')
        if name!='keyboard': L[name]=[round(v,3) for v in (100*(x0-l)/(rr-l),100*(y0-t)/(bb-t),100*ww/(rr-l))]
        if tag=='wide' and name!='keyboard': im.resize((round(ww*S*1.15),round(hh*S*1.15)),Image.LANCZOS).save(f'out4/{name}.webp',quality=86,method=5)
        L.setdefault('_',[]).append((im,x0,y0,name))
    lay_=L.pop('_'); layout[tag]={'w':rr-l,'h':bb-t,'at':L}
    q=bg.crop(crop_box); k=S if tag=='wide' else .42; q.resize((round(q.width*k),round(q.height*k)),Image.LANCZOS).save(f'out4/{tag}.webp',quality=80,method=5)
    for im,x0,y0,n in lay_:
        if n=='computer': bg.paste((58,50,80),(x0+int(im.width*.1),y0+int(im.height*.17),x0+int(im.width*.9),y0+int(im.height*.63)))
        if n!='keyboard': bg.paste(im,(x0,y0),im)
    q=bg.crop(crop_box); q.thumbnail((1700,1700)); q.save(f'work/scene_{tag}.jpg',quality=88)
desk=[('keyboard',1985,4418,935,'stand'),('brushes',1400,3950,250,'stand')]
build('wide',[('lamp',130,1880,620,'hang'),('bushy',-10,4480,1010,'stand'),('computer',2030,3940,790,'stand')]+desk,(0,0,W+2*E,H))
build('tall',[('lamp',1990,0,520,'hang'),('computer',2010,3940,860,'stand')]+desk,(E+420,0,E+3560,H))
json.dump(layout,open('out4/scene.json','w'),indent=1)
