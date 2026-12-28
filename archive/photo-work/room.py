import sys
from concurrent.futures import ProcessPoolExecutor
exec(open('lib.py').read())
from PIL import ImageOps
R=lambda n:Image.open(f'room/{n}.jpg').convert('RGB')
ramp=lambda im,a,b:im.point(lambda v:max(0,min(255,round((v-a)*255/(b-a)))))
def shape(size,*ps,holes=(),S=2):
    m=Image.new('L',(size[0]*S,size[1]*S),0); d=ImageDraw.Draw(m)
    for p in ps: d.polygon([(x*S,y*S) for x,y in p],fill=255)
    for p in holes: d.polygon([(x*S,y*S) for x,y in p],fill=0)
    return m.resize(size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
def colour(im,s0,s1,d0=0,d1=0):
    h,s,v=im.convert('HSV').split(); m=ramp(s,s0,s1)
    return ImageChops.lighter(m,ramp(ImageOps.invert(v),d0,d1)) if d1 else m
def warm(im,b=1.05,c=1.0,s=1.0,t=(1.03,1,.94)):
    im=ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(b)).enhance(c)).enhance(s)
    return Image.merge('RGB',[ch.point(lambda v,k=k:min(255,round(v*k))) for ch,k in zip(im.split(),t)])
def cut(im,m): im=im.copy(); im.putalpha(m); return im
def out(im,name,w):
    im=im.crop(im.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox()); im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); im.save(f'out2/{name}.webp',quality=82,method=5); return im
def brushes():
    r=R('brushes'); p=[(372,2300),(375,2050),(385,1980),(420,1930),(470,1890),(480,1868),(440,1835),(432,1800),(440,1768),(480,1745),(470,1690),(388,1440),(345,1300),(308,1165),(325,1150),(275,1005),(214,832),(290,824),(332,995),(357,985),(330,840),(398,830),(398,785),(347,512),(475,499),(503,690),(502,745),(560,730),(605,950),(610,940),(607,800),(596,605),(690,597),(686,512),(870,499),(885,520),(1072,500),(1074,560),(1052,815),(1108,805),(1180,552),(1350,577),(1290,820),(1272,900),(1320,735),(1465,782),(1372,1000),(1272,1350),(1240,1380),(1132,1740),(1165,1745),(1182,1775),(1175,1810),(1140,1850),(1135,1880),(1190,1920),(1230,1980),(1238,2040),(1236,2300),(1205,2345),(1120,2375),(980,2394),(800,2399),(620,2394),(480,2375),(400,2345)]
    hole=[(712,880),(722,900),(768,1170),(768,1230),(745,1290),(733,1440),(705,1440),(703,1100)]
    return out(cut(warm(r,1.18,1.05,1.08),shape(r.size,p,holes=[hole])),'brushes',640)
def bushy():
    r=R('bushy'); pot=[(438,1580),(1106,1560),(1103,1720),(1072,1880),(1028,2060),(1008,2130),(940,2163),(800,2175),(640,2167),(548,2128),(520,2060),(472,1850),(442,1700)]
    k=colour(r,70,120,120,170); k.paste(0,(0,2100,1600,2400)); k.paste(0,(0,0,1600,640))
    return out(cut(warm(r,.95,1,.8),ImageChops.lighter(k,shape(r.size,pot))),'bushy',760)
def zz():
    r=R('zz'); pot=[(792,1530),(812,1470),(880,1437),(1080,1442),(1138,1480),(1156,1540),(1148,1640),(1130,1740),(1124,1810),(1078,1868),(1000,1903),(930,1898),(862,1868),(818,1800),(806,1720)]
    k=colour(r,60,105,105,150); k.paste(0,(0,1640,1600,1998)); k.paste(0,(0,0,300,1998)); k.paste(0,(1320,0,1600,1998))
    return out(cut(warm(r,1.05,1,.9),ImageChops.lighter(k,shape(r.size,pot))),'zz',640)
def window():
    import math
    r=R('window'); a=[(800+738*math.cos(t/60*math.pi),1040-725*math.sin(t/60*math.pi)) for t in range(61)]
    p=a+[(62,2345),(24,2360),(24,2440),(1576,2440),(1576,2360),(1538,2345)]
    return out(cut(warm(r,1.28,1.02,1.15,(1.05,1.01,.93)),shape(r.size,p,S=1)),'window',900)
def tin():
    r=R('tin'); p=[(598,470),(612,437),(640,421),(668,423),(1110,563),(1132,582),(1140,610),(1134,640),(850,1443),(830,1473),(805,1485),(775,1482),(325,1323),(304,1299),(299,1265),(307,1235)]
    return out(thick(lay(cut(warm(r,1.06),shape(r.size,p)).crop((280,400,1160,1500)),-38,.6,.93),16,lambda d,n:(24,28,48)),'tin',620)
def pencils():
    r=R('pencils'); g=[(320,2715),(330,2760),(385,2768),(412,2742),(455,2748),(490,2706),(545,2704),(575,2722),(620,2726),(650,2690),(1172,1435),(1150,1340),(1100,1400),(1080,1310),(1035,1390),(995,1350),(955,1420),(905,1365),(874,1470)]
    k=colour(r,22,48,150,185).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MinFilter(9)); 
    o=cut(r,ImageChops.multiply(k,shape(r.size,g,S=1))).crop((300,1300,1200,2800)).resize((600,1000),Image.LANCZOS); return out(lay(o,-62,.7,.96),'pencils',560)
def loose():
    r=R('loose'); m=lambda *g:shape(r.size,*g,S=1); res=[]
    fan=[(1750,408),(1830,372),(1900,363),(1970,375),(2032,418),(1990,470),(1915,528),(1906,620),(1905,712),(1911,820),(1902,1300),(1894,1575),(1880,1584),(1865,1573),(1868,1300),(1864,820),(1870,712),(1866,530),(1800,488)]
    flat=[(1708,538),(1776,550),(1776,640),(1766,800),(1772,905),(1774,1000),(1768,1400),(1768,1715),(1752,1734),(1736,1715),(1722,1300),(1714,1000),(1716,905),(1726,800),(1710,650)]
    rnd=[(1322,412),(1343,470),(1342,552),(1350,765),(1353,900),(1352,1200),(1357,1735),(1343,1752),(1328,1738),(1310,1200),(1303,900),(1304,765),(1310,552),(1306,470)]
    for n,g,a in [('fan',fan,-68),('flat',flat,52),('round',rnd,84)]:
        x=[q[0] for q in g]; y=[q[1] for q in g]; res.append(out(lay(cut(warm(r,1.02),m(g)).crop((min(x)-4,min(y)-4,max(x)+4,max(y)+4)),a,.7,.97),'brush-'+n,620))
    return res
def mugs():
    r=R('mugs'); k=colour(r,70,120); 
    fill=shape(r.size,[(645,905),(1085,905),(1085,1360),(1090,1385),(1085,1800),(1060,1850),(850,1870),(690,1840),(650,1790)],S=1)
    fill=ImageChops.multiply(fill,colour(r,30,60)); m=ImageChops.lighter(k,fill); m.paste(0,(0,1885,1800,2387)); return out(cut(warm(r,.93,1,.72),m),'mugs',420)
def vine():
    r=R('vine'); k=colour(r,38,80,165,195).filter(ImageFilter.GaussianBlur(.6)); lo=colour(r,38,80,205,225); k.paste(lo.crop((0,955,330,2110)),(0,955)); k.paste(ramp(r.convert('HSV').split()[1],60,95).crop((0,560,190,915)),(0,560)); g=Image.new('L',r.size,0); g.paste(255,(0,280,1060,2110)); k=ImageChops.multiply(k,g)
    return out(ImageOps.mirror(cut(warm(r,1.12,1,1.1),k)),'vine',760)
def lamp():
    r=R('lamp'); c=[(963,0),(972,0),(974,508),(988,510),(995,602),(1080,625),(1180,690),(1250,790),(1278,870),(1286,930),(1180,936),(1077,938),(1060,970),(1020,998),(973,1008),(925,998),(885,968),(868,938),(760,934),(659,926),(668,860),(700,770),(770,680),(870,618),(954,602),(955,510),(967,508)]
    return out(cut(warm(r,1.06,1,.8),shape(r.size,c,S=1)),'lamp',520)
def wood():
    r=R('wood'); r=ImageEnhance.Brightness(ImageEnhance.Contrast(r).enhance(.8)).enhance(.92); w,h=r.size; t=r.crop((0,int(h*.12),w,int(h*.8)))
    q=lay(t.convert('RGBA'),0,.95,.72); W,H=q.size; i=int(W*.145); q=q.crop((i,0,W-i,H)).convert('RGB').resize((2400,900),Image.LANCZOS); q.save('out2/wood.webp',quality=76,method=5); return q
def wall():
    r=R('wall'); w,h=r.size; g=ImageOps.grayscale(r.crop((int(w*.5),int(h*.34),w,int(h*.94)))).resize((900,1350)); b=g.filter(ImageFilter.GaussianBlur(90))
    g=ImageChops.subtract(g,b,1.0,214).point(lambda v:min(255,round(214+(v-214)*1.25))); t=Image.new('L',(1800,2700)); t.paste(g,(0,0)); t.paste(ImageOps.mirror(g),(900,0)); t.paste(ImageOps.flip(t.crop((0,0,1800,1350))),(0,1350)); t=t.resize((1200,1800)); t.save('out2/wall.webp',quality=70,method=5); return t
fs=[brushes,bushy,zz,window,tin,pencils,loose,mugs,vine,lamp,wood,wall]
if __name__=='__main__':
    want=[f for f in fs if len(sys.argv)<2 or f.__name__ in sys.argv[1:]]
    with ProcessPoolExecutor(4) as ex: res=[f.result() for f in [ex.submit(f) for f in want]]
    S=Image.new('RGB',(1960,1500),(214,150,142)); n=0
    for r in res:
        for im in (r if isinstance(r,list) else [r]):
            im=im.convert('RGBA'); im.thumbnail((470,480)); S.paste(im,(n%4*490,n//4*500) if n<12 else (1480,1000+(n-12)*250),im); n+=1
    S.save('work/roomcheck.jpg',quality=88)
