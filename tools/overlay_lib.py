import numpy as np
def cr(p,n=14):
    p=np.array(p,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(len(p)-1):
        a,b,c,d=q[i:i+4]; f=lambda u,v:max(np.linalg.norm(v-u),1e-4)**.5
        ta=0;tb=ta+f(a,b);tc=tb+f(b,c);td=tc+f(c,d)
        for t in np.linspace(tb,tc,n,endpoint=i==len(p)-2):
            A1=(tb-t)/(tb-ta)*a+(t-ta)/(tb-ta)*b;A2=(tc-t)/(tc-tb)*b+(t-tb)/(tc-tb)*c;A3=(td-t)/(td-tc)*c+(t-tc)/(td-tc)*d
            B1=(tc-t)/(tc-ta)*A1+(t-ta)/(tc-ta)*A2;B2=(td-t)/(td-tb)*A2+(t-tb)/(td-tb)*A3
            o.append((tc-t)/(tc-tb)*B1+(t-tb)/(tc-tb)*B2)
    return [tuple(x) for x in o]
