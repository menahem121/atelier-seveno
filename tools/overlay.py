# Vérifie les relevés en les superposant à la photo : overlay.py nom sortie
import json,sys,os
import numpy as np
from PIL import Image,ImageDraw
V="/private/tmp/claude-501/s/949840661137/scratchpad/v"
here=os.path.dirname(os.path.abspath(__file__))
def cr(p,n=14):
    p=np.array(p,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(len(p)-1):
        a,b,c,d=q[i:i+4]
        ta=0;tb=ta+np.linalg.norm(b-a)**.5;tc=tb+np.linalg.norm(c-b)**.5;td=tc+np.linalg.norm(d-c)**.5
        for t in np.linspace(tb,tc,n,endpoint=i==len(p)-2):
            A1=(tb-t)/(tb-ta)*a+(t-ta)/(tb-ta)*b;A2=(tc-t)/(tc-tb)*b+(t-tb)/(tc-tb)*c;A3=(td-t)/(td-tc)*c+(t-tc)/(td-tc)*d
            B1=(tc-t)/(tc-ta)*A1+(t-ta)/(tc-ta)*A2;B2=(td-t)/(td-tb)*A2+(t-tb)/(td-tb)*A3
            o.append((tc-t)/(tc-tb)*B1+(t-tb)/(tc-tb)*B2)
    return [tuple(x) for x in o]
nom,out=sys.argv[1:3]; d=json.load(open(f"{here}/../src/data/{nom}.json")); z=2 if d['size'][0]>800 else 3
im=Image.open(f"{V}/{d['photo']}.jpg").convert('RGB'); im=im.resize((im.size[0]*z,im.size[1]*z)); dr=ImageDraw.Draw(im)
def L(p,c,w=2,s=True): dr.line([(x*z,y*z) for x,y in (cr(p) if s and len(p)>2 else [tuple(q) for q in p])],fill=c,width=w)
C=[(255,40,40),(40,200,60),(60,120,255),(255,160,0),(220,0,220),(0,200,220)]
for k,v in d.items():
    if k in('main','tiges','racines','rameaux'):
        for i,s in enumerate(v): L(s,C[i%6],3)
    elif k in('feuilles','arums'):
        for a,b,w in v: L([a,b],(0,220,255),4)
    elif k=='brins':
        for i,(s,w) in enumerate(v): L(s,C[i%6],3)
    elif k=='barres' and nom=='herbes':
        for a,b,w in v: L([a,b],(255,255,0),2)
    elif k=='barres':
        for i,(a,b,c,e,w) in enumerate(v): L([(a,b),(c,e)],C[i%6],3)
    elif k=='ailes':
        for i,s in enumerate(v): L(s+[s[0]],C[i%6],3)
    elif k in('corps','queue','tige','anneau','levre','spadice'): L(v,C[len(k)%6],3)
    elif k=='volutes':
        for s,w in v: L(s,C[0],3)
    elif k=='epines':
        for i,(s,t,w) in enumerate(v): L(s+[t],C[1+i%5],3)
im.save(out,quality=88)
