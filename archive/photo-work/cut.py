import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
im=Image.open(sys.argv[1]).convert('RGB'); k=im.size[0]/1100
computer=[(338,14.5),(346,13.5),(470,13.5),(477,16),(480.5,21),(487,55),(703,56),(707,25),(711,19),(718,17),(838,17.5),(847,20),(854.5,27),(876,95),(884,121),(888.5,131),(890,143),(889,180),(863.5,730),(861.5,770),(860,784),(856,793),(853,797),(851.5,830),(848,840),(840,846.5),(700,843.5),(480,840.5),(322,839.5),(313,832),(309.5,820),(307.5,800),(306.5,789),(299,786.5),(292,780),(289.5,770),(287.5,730),(254.5,160),(254.5,140),(256.5,130),(262,120),(278,100),(292,80),(304,60)]
keyboard=[(81,882),(84,877),(89,873),(97,871),(500,870),(1022,868.5),(1035,872),(1041,878),(1045,886),(1070,1008),(1079.5,1070),(1091,1127),(1093.5,1141),(1091,1164),(1083,1177),(1075,1186.5),(1068,1188.5),(240,1189),(44,1190),(36,1184),(27,1171),(23,1154),(24,1141),(28,1120),(38.5,1086),(49.5,1048),(58,1010)]
glass=[(336.5,234),(338,226),(343,218),(351,214),(360,212.5),(480,210.5),(600,212),(700,214.7),(793,218),(803,223),(809,231),(811,241),(811.7,298),(810.7,348),(805,472),(801,515),(798,528.7),(791.7,539),(783,543.7),(700,548.7),(600,552.7),(540,551),(500,549),(440.7,543),(380.7,539),(364,534.7),(355,528),(350,519.7),(346.7,488),(343,441),(337.7,348)]
S=2
def mask(*polys):
    m=Image.new('L',(im.size[0]*S,im.size[1]*S),0); d=ImageDraw.Draw(m)
    for p in polys: d.polygon([(x*k*S,y*k*S) for x,y in p],fill=255)
    return m.resize(im.size,Image.LANCZOS)
# paint out the logo: blend the plastic just above with the plastic just below
box=[int(v*k) for v in (324,649,488,689)]; w,h=box[2]-box[0],box[3]-box[1]
up=im.crop((box[0],box[1]-h,box[2],box[1])).transpose(Image.FLIP_TOP_BOTTOM)
dn=im.crop((box[0],box[3],box[2],box[3]+h)).transpose(Image.FLIP_TOP_BOTTOM)
ramp=Image.linear_gradient('L').resize((w,h))
patch=Image.composite(dn,up,ramp)
soft=Image.new('L',(w,h),0); ImageDraw.Draw(soft).rectangle((8,8,w-9,h-9),fill=255)
im.paste(patch,box[:2],soft.filter(ImageFilter.GaussianBlur(4)))
# a touch warmer
r,g,b=im.split(); im=Image.merge('RGB',(r.point(lambda v:min(255,int(v*1.02))),g.point(lambda v:int(v*.988)),b.point(lambda v:int(v*.955))))
body=mask(computer,keyboard).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
hole=mask(glass).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(3))
im.putalpha(ImageChops.subtract(body,hole))
im=im.crop([int(v*k) for v in (18,10,1098,1194)])
im=im.resize((1500,round(1500*im.size[1]/im.size[0])),Image.LANCZOS)
im.save(sys.argv[2],quality=88,method=6); print(im.size)
bg=Image.new('RGB',im.size,(223,163,155)); bg.paste(im,(0,0),im); bg.save('work/check.jpg')
