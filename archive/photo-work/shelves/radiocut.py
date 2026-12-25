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
im.putalpha(m);im=im.crop((166,128,1358,976));im.save('radio/cut.png');print(im.size)
