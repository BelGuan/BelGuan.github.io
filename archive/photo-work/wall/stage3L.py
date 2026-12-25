import json,math,random
exec(open('lib.py').read())
from PIL import ImageOps
random.seed(3); GB=ImageFilter.GaussianBlur; E=420; SITE='C:/Users/guanb/dev/personal-site/public/'; BOT=4560
B=Image.open('work/B1.png').convert('RGB'); X=Image.open('work/XL.png').convert('RGB'); XW,H=X.size; ART=json.load(open('art/have.json'))
def pm(size,ps,S=2,blur=.8):
    m=Image.new('L',(size[0]*S,size[1]*S),0); d=ImageDraw.Draw(m)
    for p in ps: d.polygon([(x*S,y*S) for x,y in p],fill=255)
    return m.resize(size,Image.LANCZOS).filter(GB(blur))
crop=lambda im:im.crop(im.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox())
def tone(im,b=.8,s=.85,warm=(1,.96,.9),top=1.05,bot=.78,left=1.08,right=.86,soft=.8):
    """same exposure, same window light from the left, same lifted blacks as the room photo"""
    a=im.getchannel('A'); q=ImageEnhance.Color(im.convert('RGB')).enhance(s); q=Image.merge('RGB',[c.point(lambda v,k=k:min(255,round(12+v*k*b*.95))) for c,k in zip(q.split(),warm)])
    g=Image.new('L',(16,16)); g.putdata([round(min(255,127*(top+(bot-top)*y/15)*(left+(right-left)*x/15))) for y in range(16) for x in range(16)]); g=g.resize(im.size,Image.BICUBIC); q=ImageChops.multiply(q,Image.merge('RGB',[g]*3)); q=ImageChops.add(q,q).filter(GB(soft)); q.putalpha(a); return q
# the basket that peeked out under the books becomes desk
q=X.copy(); d_=B.crop((965,4290,1165,4450)); q.paste(d_.resize((560,160)),(E-290,4290)); mm=Image.new('L',X.size,0); ImageDraw.Draw(mm).rectangle((E-250,4310,E+235,4432),fill=255); X.paste(q,(0,0),mm.filter(GB(9)))
wb=lambda p:Image.open(p).convert('RGBA')
# --- the Macintosh, straightened, with its little marks of use
comp=wb(SITE+'desk/computer.webp'); mac=comp.crop((325,0,1215,1167)); face=mac.transform((880,1017),Image.QUAD,(5,150,59,1167,840,1167,885,150),Image.BICUBIC); top_=mac.crop((5,0,885,150)).resize((880,62),Image.LANCZOS); mac=Image.new('RGBA',(880,1079)); mac.paste(top_,(0,0)); mac.paste(face,(0,62))
al=mac.getchannel('A'); mot=Image.effect_noise((44,54),34).resize(mac.size,Image.BICUBIC).filter(GB(8)); mr=ImageChops.add(mac.convert('RGB'),Image.merge('RGB',[mot.point(lambda v:round(128+(v-128)*.10)),mot.point(lambda v:round(128+(v-128)*.11)),mot.point(lambda v:round(128+(v-128)*.2))]),1,-128); mr.putalpha(al); mac=mr
def stick(im,x,y,a,hole=True):
    im=im.convert('RGBA').rotate(a,Image.BICUBIC,expand=True); s=tint(im,(30,20,16)); s.putalpha(im.getchannel('A').point(lambda v:v*.5)); b=Image.new('RGBA',mac.size); b.alpha_composite(s,(x+5,y+7)); mac.alpha_composite(b.filter(GB(5))); mac.alpha_composite(im,(x,y))
st=Image.new('RGB',(178,178),(240,208,104)); g=Image.new('L',(1,178)); g.putdata([round(120+22*i/178) for i in range(178)]); st=ImageChops.add(st,Image.merge('RGB',[g.resize(st.size)]*3),1,-128); d=ImageDraw.Draw(st); d.multiline_text((18,28),'come\non in!',fill=(52,42,66),font=ImageFont.truetype(F+'Inkfree.ttf',50),spacing=4); stick(st,82,800,4)
fl=Image.open(f"art/t/{ART[63]['id']}.jpg").convert('RGB')
def badge(col,ch,sz=74):
    b=Image.new('RGBA',(sz*4,sz*4)); d=ImageDraw.Draw(b); d.ellipse((0,0,sz*4-1,sz*4-1),fill=(244,238,226)); d.ellipse((18,18,sz*4-19,sz*4-19),fill=col); 
    if ch=='flower':
        for k in range(6): x=sz*2+sz*.85*math.cos(k*math.pi/3); y=sz*2+sz*.85*math.sin(k*math.pi/3); d.ellipse((x-sz*.45,y-sz*.45,x+sz*.45,y+sz*.45),fill=(250,240,226))
        d.ellipse((sz*1.55,sz*1.55,sz*2.45,sz*2.45),fill=(232,176,70))
    else:
        d.polygon([(sz*2+sz*1.35*(1 if k%2==0 else .55)*math.sin(k*math.pi/5),sz*2-sz*1.35*(1 if k%2==0 else .55)*math.cos(k*math.pi/5)) for k in range(10)],fill=(250,226,150))
    return b.resize((sz,sz),Image.LANCZOS)
stick(badge((196,92,74),'flower'),300,905,-8); stick(badge((74,86,132),'star',60),385,925,12)
# --- lamp: cut by colour, so the dome keeps its real curve
L=Image.open('room/lamp.jpg').convert('RGB').crop((620,480,1330,1030)); r,g,b=L.split(); sat=ImageChops.subtract(r,b).filter(GB(1)); m=sat.point(lambda v:max(0,min(255,round((44-v)*14)))).filter(ImageFilter.MedianFilter(5)); m=m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(11)).filter(GB(1)); m.paste(0,(0,0,L.width,110)); d=ImageDraw.Draw(m); d.polygon([(341,20),(367,20),(374,126),(334,126)],fill=255); L.putalpha(m); lamp=crop(L)
# --- books
bk=Image.open('new/books6.jpg').convert('RGB'); bp=[(374,195),(1170,182),(1530,175),(1536,292),(1640,310),(1725,360),(1778,470),(1720,505),(1803,512),(1806,598),(1990,640),(2000,745),(2000,925),(1680,928),(1500,905),(1370,765),(1280,800),(1200,900),(1100,930),(230,924),(213,914),(212,775),(206,750),(212,640),(255,628),(254,520),(318,505),(315,405),(362,395),(361,345),(378,340)]
bk.putalpha(pm(bk.size,[bp],1,1)); art_books=crop(bk)
b8=Image.open('new/books8.jpg').convert('RGB'); r,g,b=b8.split(); gm=ImageChops.subtract(g,b).filter(GB(1)).point(lambda v:max(0,min(255,(v-14)*22))); dk=b8.convert('L').filter(GB(1)).point(lambda v:max(0,min(255,(112-v)*8))); gm=ImageChops.lighter(gm,dk); k=Image.new('L',b8.size,0); k.paste(gm.crop((1090,630,1880,1050)),(1090,630)); k.paste(0,(1090,630,1130,800))
sp=[[(1294,1040),(1300,1026),(1400,1032),(1600,1030),(1668,1035),(1671,1290),(1640,1312),(1485,1320),(1330,1308),(1296,1290)],
 [(1210,1232),(1240,1230),(1262,1225),(1792,1224),(1815,1330),(1828,1366),(1826,1376),(1806,1382),(1902,1462),(1958,1502),(1956,1514),(1928,1518),(1922,1590),(1956,1632),(1986,1668),(1986,1674),(1954,1680),(1938,1760),(1940,1840),(1946,1884),(1966,1892),(1964,1906),(1946,1916),(1100,1926),(1054,1914),(1040,1840),(1038,1780),(1046,1720),(1062,1686),(1078,1580),(1100,1480),(1084,1472),(1080,1390),(1098,1376),(1106,1326),(1130,1322)]]
b8.putalpha(ImageChops.lighter(k,pm(b8.size,sp,1,1))); plant=crop(b8)
kb=comp.crop((0,1185,1500,1645)); kb=crop(kb); kb=kb.resize((kb.width,round(kb.height*.55)),Image.LANCZOS)
O={'computer':tone(mac,.86,.95,(1,.95,.86),1.04,.8,1.06,.84),'brushes':tone(wb('out2/brushes.webp'),.86,.9),'lamp':tone(lamp,.9,.8,(1,.97,.92),1.04,.96,1.02,.95),'plant':tone(plant,.8,.88,(1,.95,.86)),'books':tone(art_books,.7,.85,(1,.95,.88),1.05,.8,1.05,.9),'keyboard':tone(kb,.82,.95,(1,.95,.86),1,.88,1.04,.88)}
O={k:crop(v) for k,v in O.items()}
cams={}
for n,ps in {'polaroid':[(3061,1308),(3222,1310),(3229,1318),(3227,1362),(3262,1364),(3270,1372),(3277,1430),(3278,1500),(3269,1506),(3271,1590),(3277,1595),(3277,1660),(3272,1676),(3002,1677),(2999,1660),(3004,1600),(3007,1512),(2989,1500),(2996,1450),(3000,1390),(3009,1364),(3058,1361),(3058,1314)],'kodak':[(1614,1230),(1628,1222),(1650,1226),(1700,1231),(1750,1229),(1795,1225),(1826,1229),(1829,1240),(1831,1310),(1834,1680),(1602,1680),(1602,1248),(1616,1246)]}.items():
    c=B.copy(); c.putalpha(pm(B.size,[ps],1,1.1)); cams[n]=crop(c)
O['polaroid']=cams['polaroid']; O['kodak']=cams['kodak']
def ground(bg,al,x0,y0,w,hh,k=.85):
    y=y0+hh; s=Image.new('L',bg.size,0); s.paste(al,(x0+50,y0+16)); s=s.filter(GB(36)).point(lambda v:v*.42); c=Image.new('L',bg.size,0); ImageDraw.Draw(c).rectangle((x0+w*.03,y-14,x0+w*.99,y+9),fill=255); c=c.filter(GB(9)).point(lambda v:v*k); bg.paste((22,15,13),(0,0),ImageChops.lighter(s,c))
def size(n,w): im=O[n]; return im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
def flat(im,w,x,y,a,sq=.34):
    """a sheet lying on the desk"""
    im=im.convert('RGBA'); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); im=crop(lay(im,a,sq,.93)); im=tone(im,.74,.85,soft=1.1,top=.92,bot=1.02); A=im.getchannel('A'); s=Image.new('L',X.size,0); s.paste(A,(x+E+4,y+7)); X.paste((20,13,11),(0,0),s.filter(GB(5)).point(lambda v:v*.75)); X.paste(im.convert('RGB'),(x+E,y),A)
artf=lambda i:Image.open(f"art/t/{ART[i]['id']}.jpg").convert('RGB')
keep=X.copy()
flat(artf(145),470,1240,4275,14); flat(Image.open('new/pshop.jpg').convert('RGB'),282,2470,4215,-24); flat(Image.open('new/ptree.jpg').convert('RGB').crop((46,50,862,1300)),176,2350,4330,35); flat(Image.open('new/pdome.jpg').convert('RGB').crop((54,82,854,1050)),282,1010,4310,-15)
for n,w,x,y,a in [('brush-flat',430,1560,4395,8),('brush-round',400,1000,4350,-12)]:
    try: flat(wb(f'out2/{n}.webp'),w,x,y,a,.5)
    except FileNotFoundError: print('no',n)
# the mug stands on top of the papers
mug=pm(X.size,[[(E+1190,4060),(E+1370,4045),(E+1400,4130),(E+1480,4130),(E+1480,4260),(E+1420,4300),(E+1440,4350),(E+1160,4350)]],1,3); X=Image.composite(keep,X,mug)
# --- fairy lights along the lower shelf
bulbs=[]; wire=Image.new('L',X.size,0); wd=ImageDraw.Draw(wire); xs=[425,905,1420,1890,2400,2850]
for a,b_ in zip(xs,xs[1:]):
    dr=random.randint(70,115); pts=[(a+(b_-a)*t/40,2470+4*dr*(t/40)*(1-t/40)) for t in range(41)]; wd.line([(x+E,y) for x,y in pts],fill=255,width=4)
    for t in range(3,40,6): x,y=pts[t]; bulbs.append((x+E+random.randint(-4,4),y+13))
ws=Image.new('L',X.size,0); ws.paste(wire.crop((0,2400,XW,2700)),(12,2416)); X.paste((30,22,20),(0,0),ws.filter(GB(6)).point(lambda v:v*.6)); X.paste((74,62,48),(0,0),wire.filter(GB(1)).point(lambda v:v*.9)); bd=ImageDraw.Draw(X)
for x,y in bulbs: bd.ellipse((x-7,y-11,x+7,y+11),fill=(214,196,160)); bd.ellipse((x-4,y-8,x+1,y-1),fill=(250,240,220)); bd.rectangle((x-5,y-16,x+5,y-9),fill=(66,56,44))
# --- evening: how much light reaches each spot, instead of a tint laid over everything
C=40; lw,lh=XW//C+2,H//C+2
def lightmap(lampx,lampy):
    im=Image.new('RGB',(lw,lh)); p=im.load()
    for j in range(lh):
        for i in range(lw):
            x,y=i*C,j*C; c=[.47,.395,.47]
            dx,dy=x-lampx,y-lampy; d2=(dx*dx+dy*dy*(.8 if dy>0 else 2.0)); f=1.35/(1+d2/980**2)
            c=[v+f*k for v,k in zip(c,(1,.66,.32))]
            for bx,by in bulbs:
                d2=(x-bx)**2+(y-by)**2
                if d2<1500**2: f=.055/(1+d2/270**2)+.12*math.exp(-d2/75**2); c=[v+f*k for v,k in zip(c,(1,.52,.20))]
            d2=((x-E-1960)/1.3)**2+(y-3900)**2; f=.30/(1+d2/330**2) if y>3500 else 0; c=[v+f*k for v,k in zip(c,(1,.80,.60))]
            e=max(0,(abs(x-XW/2)/(XW/2))-.55)*.3; p[i,j]=tuple(max(0,min(255,round(v*(1-e)*127.5))) for v in c)
    return im.resize((lw*C,lh*C),Image.BICUBIC).crop((C//2,C//2,XW+C//2,H+C//2)) if False else im.resize((lw*C,lh*C),Image.BICUBIC).crop((0,0,XW,H))
def night(rgb,lm): q=ImageChops.multiply(rgb,lm); return ImageChops.add(q,q)
def grain(im,s=5):
    a=im.getchannel('A') if im.mode=='RGBA' else None; n=Image.effect_noise(im.size,s*2).point(lambda v:v); q=ImageChops.add(im.convert('RGB'),Image.merge('RGB',[n]*3),1,-128)
    if a: q.putalpha(a)
    return q
layout={}
def build(tag,box,items,bulb):
    k=.6 if tag=='wide' else .44; bg=X.copy(); l,t,rr,bb=box; at={}; done=[]
    for n,x,y,w in items:
        im=size(n,w); x0=x+E-w//2; y0=y if n=='lamp' else y-im.height
        if n!='lamp': ground(bg,im.getchannel('A'),x0,y0,w,im.height)
        if n in('keyboard','books','kodak','polaroid'): bg.paste(im.convert('RGB'),(x0,y0),im.getchannel('A')); continue
        at[n]=[round(v,3) for v in (100*(x0-l)/(rr-l),100*(y0-t)/(bb-t),100*w/(rr-l))]; done.append((n,im,x0,y0))
    if tag=='wide' or 1: # the blue pot stands in front of the books
        pot=pm(X.size,[[(E+366,4000),(E+990,4000),(E+960,4330),(E+925,4366),(E+440,4366),(E+400,4330)]],1,2); r,g,b=X.split(); gr=ImageChops.subtract(g,r).filter(GB(1.5)).point(lambda v:255 if v>=4 else 0); gr.paste(0,(0,0,E+330,H)); gr.paste(0,(E+1000,0,XW,H)); gr.paste(0,(0,0,XW,3880)); bg=Image.composite(X,bg,ImageChops.lighter(pot,gr.filter(GB(1))))
    lm=lightmap(*bulb); ng=night(bg,lm)
    gl=Image.new('RGB',(XW//4,H//4)); gd=ImageDraw.Draw(gl)
    for x,y in bulbs: gd.ellipse((x/4-7,y/4-8,x/4+7,y/4+8),fill=(150,78,26))
    gl=gl.filter(GB(6)); 
    ng=ImageChops.screen(ng,gl.resize(X.size,Image.BICUBIC)); nd=ImageDraw.Draw(ng)
    for x,y in bulbs: nd.ellipse((x-9,y-13,x+9,y+13),fill=(255,206,120)); nd.ellipse((x-5,y-9,x+5,y+9),fill=(255,246,214))
    res=lambda im:im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    for nm,im in (('day',bg),('night',ng)): grain(res(im.crop(box)),2.4).save(f'outL/{tag}-{nm}.webp',quality=70,method=5)
    for n,im,x0,y0 in done:
        if n=='lamp': # lit from inside
            q=im.convert('RGB'); g=ImageOps.grayscale(q).point(lambda v:round(v*.9)); hot=Image.new('L',(24,24)); hot.putdata([round(255*math.exp(-(((i-11.5)/9)**2+((j-21)/11)**2))) for j in range(24) for i in range(24)]); hot=hot.resize(q.size,Image.BICUBIC); base=Image.merge('RGB',[g.point(lambda v:min(255,round(v*1.3))),g.point(lambda v:min(255,round(v*.88))),g.point(lambda v:round(v*.58))]); q=ImageChops.add(base,Image.merge('RGB',[hot.point(lambda v:round(v*.3)),hot.point(lambda v:round(v*.34)),hot.point(lambda v:round(v*.36))]))
        else: q=night(im.convert('RGB'),lm.crop((x0,y0,x0+im.width,y0+im.height)))
        q.putalpha(im.getchannel('A'))
        if tag=='wide':
            for nm,i2 in (('day',im),('night',q)): grain(res(i2),2.4).save(f'outL/{n}-{nm}.webp',quality=84,method=5)
        for tgt,i2 in ((bg,im),(ng,q)):
            if n=='computer': tgt.paste((222,190,140),(x0+int(im.width*.1),y0+int(im.height*.17),x0+int(im.width*.9),y0+int(im.height*.63)))
            tgt.paste(i2.convert('RGB'),(x0,y0),i2.getchannel('A'))
    layout[tag]={'at':at}
    for nm,im in (('day',bg),('night',ng)): q=im.crop(box); q.thumbnail((1700,1700)); q.save(f'work/L_{tag}_{nm}.jpg',quality=88)
desk=[('books',60,4345,960),('kodak',-70,3952,225),('keyboard',1960,4418,900),('brushes',1405,3950,250)]; late=[('polaroid',2590,4300,285)]
build('wide',(0,800,XW,BOT),desk+[('lamp',150,2215,520),('plant',2625,3945,420),('computer',1985,3942,790)]+late,(150+E,2570))
build('tall',(E+420,800,E+3560,BOT),desk+[('lamp',2010,1010,460),('plant',2625,3945,420),('computer',1985,3942,790)]+late,(2010+E,1330))
json.dump(layout,open('outL/scene.json','w'),indent=1); print(O['lamp'].size,O['computer'].size)
