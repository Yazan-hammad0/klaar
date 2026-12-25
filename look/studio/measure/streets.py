"""Cuts across the roads of one piece (after fetch.py): how wide are road, bays, pavement, garden. Only statistics."""
import json,sys,numpy as np,shapely,shapely.geometry as g
from shapely.strtree import STRtree
a=sys.argv[1]; A={"shops":(91300,436350,91700,436750),"terraced":(91900,441300,92300,441700),"garden":(94300,432900,94700,433300),"prewar":(90900,438300,91300,438700)}[a]
def L(c,f=None):
    o=[]
    for x in json.load(open(f"open/{a}-{c}.json")):
        p=x["properties"]
        if p.get("eind_registratie") or p.get("termination_date") or p.get("relatieve_hoogteligging",0)!=0: continue
        o.append((shapely.make_valid(g.shape(x["geometry"])),p.get("functie") or p.get("fysiek_voorkomen") or c))
    return o
W=L("wegdeel"); P=[(x,"pand") for x,_ in L("pand")]; G=[(x,"green") for x,_ in L("begroeidterreindeel")]; E=[(x,"yard:"+n) for x,n in L("onbegroeidterreindeel")]; O=[(x,"island") for x,_ in L("ondersteunendwegdeel")]
S=W+P+G+E+O; T=STRtree([s[0] for s in S]); road=shapely.union_all([s for s,n in W if n=="rijbaan lokale weg"]); rng=np.random.default_rng(1); rows=[]
pts=[p for p in (g.Point(*q) for q in rng.uniform(A[:2],A[2:],(9000,2))) if road.contains(p)][:500]
for p in pts:
    best=None
    for t in np.arange(0,np.pi,np.pi/18):
        d=np.array([np.cos(t),np.sin(t)])*40; c=g.LineString([np.array(p.coords[0])-d,np.array(p.coords[0])+d]).intersection(road); c=min(getattr(c,"geoms",[c]),key=lambda q:q.distance(p))
        if best is None or c.length<best[0]: best=(c.length,d,c)
    w,d,c=best; m=np.array(c.centroid.coords[0]); d=d/40
    if w>14 or w<2.5: continue
    side=[]
    for s in(1,-1):
        l=g.LineString([m,m+s*d*30]); hit=[]
        for i in T.query(l):
            q=S[i][0].intersection(l)
            if q.length>.05: hit.append((l.project(g.Point(shapely.get_coordinates(q)[np.argmin(shapely.line_locate_point(l,shapely.points(shapely.get_coordinates(q))))])),q.length,S[i][1]))
        h=sorted(hit); b=[x[0] for x in h if x[2]=="pand"]
        if not b: side=None;break
        k={}
        for x,n,f in h:
            if x<b[0]-.01: k[f]=k.get(f,0)+n
        side.append((b[0],k))
    if side: rows.append((w,side))
def q(v): return "%.1f %.1f %.1f"%tuple(np.percentile(v,[25,50,75])) if len(v)>5 else "-"
print("==",a,"cuts",len(rows),"| road",q([r[0] for r in rows]),"| front to front",q([r[1][0][0]+r[1][1][0] for r in rows]))
for f in ("voetpad","parkeervlak","fietspad","green","yard:erf"):
    v=[s[1][f] for r in rows for s in r[1] if s[1].get(f,0)>.4]; print("  ",f,q(v),"on %d%% of sides"%(100*len(v)/max(1,2*len(rows))))
