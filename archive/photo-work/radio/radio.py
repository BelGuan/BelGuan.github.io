import json
from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageEnhance,ImageStat
P='C:/Users/guanb/dev/personal-site/public/scene/';J='C:/Users/guanb/dev/personal-site/src/scene.json'
im=Image.open('radio/crop.png').convert('RGB');S=2
m=Image.new('L',(im.width*S,im.height*S),0);d=ImageDraw.Draw(m)
def pg(p,f=255): d.polygon([(x*S,y*S) for x,y in p],fill=f)
pg([(174,277),(190,274),(1284,276),(1300,284),(1302,376),(1312,378),(1316,392),(1346,394),(1353,404),(1353,508),(1346,517),(1312,520),(1302,526),(1302,572),(1286,598),(1284,968),(1278,973),(180,970),(172,964),(172,430),(173,420)])
for a,b,t in [(259,318,250),(324,385,250),(391,450,250),(457,519,250),(523,651,249),(655,717,250),(811,833,264),(899,921,264),(981,1033,250),(1110,1161,250)]: d.rounded_rectangle((a*S,t*S,b*S,280*S),4*S,fill=255)
pg([(217,276),(221,164),(226,149),(236,142),(272,142),(276,133),(1186,137),(1192,146),(1228,147),(1239,156),(1243,172),(1249,276),(1238,276),(1228,190),(1222,182),(1187,180),(1185,190),(276,186),(272,178),(240,181),(234,190),(230,276)])
m=m.resize(im.size,Image.LANCZOS).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
r,g,b=im.split() # undo the pink filter
im=Image.merge('RGB',(r.point(lambda v:round((max(0,v-22))*.93)),g.point(lambda v:round(max(0,v-10)*.955)),b.point(lambda v:round(max(0,v-16)*.90))))
im=ImageEnhance.Color(im).enhance(.72);im=ImageEnhance.Brightness(im).enhance(.80)
im.putalpha(m);im=im.crop((166,128,1358,976));W=440;im=im.resize((W,round(im.height*W/im.width)),Image.LANCZOS)
im=im.filter(ImageFilter.GaussianBlur(.35))
# contact shadow under it
pad=12;c=Image.new('RGBA',(W,im.height+pad),(22,15,13,0));sh=Image.new('L',c.size,0);ImageDraw.Draw(sh).rectangle((8,im.height-9,W-34,im.height+3),fill=235);sh=sh.filter(ImageFilter.GaussianBlur(3.5));c.putalpha(sh);c.alpha_composite(im);day=c
# evening: as much light as falls on the top of the computer
cd,cn=[Image.open(P+f'computer-{k}.webp').convert('RGBA') for k in('day','night')];bx=(60,30,410,75);A,B=[ImageStat.Stat(q.crop(bx).convert('RGB'),q.crop(bx).getchannel('A').point(lambda v:255*(v>250))).mean for q in(cd,cn)];k=[y/x for x,y in zip(A,B)];print('light',[round(v,2) for v in k])
R=day.convert('RGB').split();night=Image.merge('RGB',[ch.point(lambda v,f=f:min(255,round(v*f))) for ch,f in zip(R,k)]);night.putalpha(day.getchannel('A'))
day.save(P+'radio-day.webp',quality=86,method=6);night.save(P+'radio-night.webp',quality=86,method=6)
s=json.load(open(J))
for tag,o in s.items():
    a=o['at'];X,Y,w=a['computer'];rw=w*.76;W0,H0=Image.open(P+tag+'-day.webp').size
    h=rw/100*W0*day.height/day.width;base=Y/100*H0+w/100*W0*.047
    a['radio']=[round(X+w*.09,3),round((base-h*(1-pad/day.height))/H0*100,3),round(rw,3)]
json.dump(s,open(J,'w'),indent=1);print(s['wide']['at']['radio'],s['tall']['at']['radio'],day.size)
out=Image.new('RGB',(1500,760))
for n,k in enumerate(('day','night')):
    bg=Image.open(P+f'wide-{k}.webp').convert('RGBA')
    for q in('computer','radio'):
        i=Image.open(P+f'{q}-{k}.webp').convert('RGBA');x,y,w=s['wide']['at'][q];ww=round(bg.width*w/100);i=i.resize((ww,round(i.height*ww/i.width)),Image.LANCZOS);bg.alpha_composite(i,(round(x*bg.width/100),round(y*bg.height/100)))
    out.paste(bg.crop((1080,1480,1830,2240)).convert('RGB'),(n*750,0))
out.save('radio/fit.png')
