# Prépare les photos et leurs « cartes de chaleur » (R = fer, G = distance au fer) à partir des relevés.
import json,sys,os,glob
import numpy as np
from PIL import Image,ImageOps,ImageDraw,ImageFilter
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
here=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,here)
from overlay_lib import cr
RAW=sys.argv[1]; items=json.load(open(RAW+'/idx.json'))['items']; OUT=here+'/../public/photos'; os.makedirs(OUT,exist_ok=True)
def load(n): return ImageOps.exif_transpose(Image.open(glob.glob(f"{RAW}/raw/{items[n]}.*")[0])).convert('RGB')
def save(im,name,maxd,q=82):
    im=im.copy(); im.thumbnail((maxd,maxd),Image.LANCZOS); im.save(f"{OUT}/{name}.webp",quality=q,method=6); print(name,im.size,os.path.getsize(f"{OUT}/{name}.webp")//1024,'Ko')
def aura(name,n,draw,thr,dil,scale=1.0,reach=.5):
    d=json.load(open(f"{here}/../src/data/{name}.json")); W,H=d['size']; k=900/max(W,H)
    size=(round(W*k),round(H*k)); m=Image.new('L',size,0); dr=ImageDraw.Draw(m)
    def L(p,w,s=True,taper=False):
        q=cr(p) if s and len(p)>2 else p; q=[(x*k,y*k) for x,y in q]
        for i in range(len(q)-1):
            ww=w*k*(1-(i/len(q))**1.6 if taper else 1); r=max(ww/2,.6)
            dr.line([q[i],q[i+1]],fill=255,width=max(1,round(ww))); dr.ellipse([q[i][0]-r,q[i][1]-r,q[i][0]+r,q[i][1]+r],fill=255)
    def P(p): dr.polygon([(x*k,y*k) for x,y in p],fill=255)
    draw(d,L,P)
    m=np.asarray(m)>127
    if thr is not None:
        im=np.asarray(load(n).resize(size,Image.LANCZOS)).astype(float)/255; lum=im@[.3,.59,.11]
        m=nd.binary_dilation(m,iterations=dil)&thr(im,lum)
        m=nd.binary_opening(m,iterations=1)|(m&nd.binary_erosion(m,iterations=1))
    dist=nd.distance_transform_edt(~m)/max(size)/reach
    a=np.zeros((size[1],size[0],3),np.uint8); a[...,0]=nd.gaussian_filter(m*255.,.8); a[...,1]=np.clip(nd.gaussian_filter(dist,3)**.7*255,0,255)
    Image.fromarray(a).save(f"{OUT}/{name}-aura.webp",quality=90,method=6); print(name+'-aura',size,round(m.mean()*100,1),'% fer')
def herbes(d,L,P):
    for s,w in d['brins']: L([[x+2,y] for x,y in s],w*1.5,taper=True)
    for a,b,w in d['barres']: L([a,b],w*1.5)
def portail(d,L,P):
    P([[222,440],[262,400],[300,330],[330,325],[378,360],[490,310],[490,1000],[398,945],[222,797]])
    P([[205,360],[222,360],[222,700],[205,700]]); P([[498,60],[560,60],[612,230],[612,900],[498,900]])
    for s,w in d['volutes']: L([[x+6,y] for x,y in s],w*2.6)
    for s,t,w in d['epines']: L([[x+3,y] for x,y in s+[t]],w*2.4)
    L(d['jambe'],22)
def escalier(d,L,P):
    for a,b,c,e,w in d['barres']: L([[a,b],[c,e]],w*1.6)
    P([[378,199],[466,95],[950,172],[925,185],[490,115],[398,205]])
def libellule(d,L,P):
    for s in d['ailes']: P(cr(s))
    L(d['corps'],26); L(d['queue'],11); L(d['tige'],14)
    for a,b,w in d['traverses']: L([a,b],w+4)
    for s in d['rameaux']: L(s,8)
    for a,b,w in d['feuilles']:
        a,b=np.array(a),np.array(b); t=b-a; nrm=np.array([-t[1],t[0]])/np.hypot(*t); P([a,a+t*.35+nrm*w/2,b,a+t*.35-nrm*w/2])
def arum(d,L,P):
    L(d['anneau'],d['w']*2.05); P(cr(d['levre']+[d['levre'][0]])); P([[383,712],[372,900],[395,930],[430,860],[500,722]])
aura('herbes',25,herbes,lambda i,l:l<.42,4)
aura('portail',13,portail,lambda i,l:(l<.36)&(i[...,1]-i[...,2]<.10),3)
aura('escalier',1,escalier,lambda i,l:l<.42,3)
aura('libellule',66,libellule,None,0)
aura('arum',12,arum,None,0)
save(load(25),'herbes',1900); save(load(13),'portail',1900); save(load(1),'escalier',1900,80); save(load(66),'libellule',1024,88); save(load(12),'arum',1209,86)
save(load(31),'dessin',768,92); save(load(30),'main',768,88)
