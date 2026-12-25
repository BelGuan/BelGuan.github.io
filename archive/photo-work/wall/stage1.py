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
B.save('work/B1.png',compress_level=1)
