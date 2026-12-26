# round islands in the road (BGT) with a round road about them: how large are ordinary roundabouts?
import json,sys,urllib.request,urllib.parse,numpy as np,shapely,shapely.geometry as g,concurrent.futures as cf,time
R="http://www.opengis.net/def/crs/EPSG/0/28992"; T0=time.time()
def get(c,b,pages=8):
    u="https://api.pdok.nl/lv/bgt/ogc/v1/collections/%s/items?"%c+urllib.parse.urlencode({"f":"json","limit":1000,"bbox":",".join(map(str,b)),"bbox-crs":R,"crs":R}); o=[]
    for _ in range(pages):
        d=json.load(urllib.request.urlopen(u,timeout=20)); o+=[(shapely.make_valid(g.shape(x["geometry"])),x["properties"]) for x in d["features"] if not x["properties"].get("eind_registratie") and x["properties"].get("relatieve_hoogteligging",0)==0]
        n=[l["href"] for l in d["links"] if l["rel"]=="next"]
        if not n or time.time()-T0>45: break
        u=n[0]
    return o
def cand(b):
    o=[]
    for c in("ondersteunendwegdeel","begroeidterreindeel"):
        try:
            for p,q in get(c,b):
                if p.geom_type=="Polygon" and 60<p.area<1600 and 4*np.pi*g.Polygon(p.exterior).area/p.exterior.length**2>.965: o.append(p)
        except Exception as e: pass
    return o
B=[(x,y,x+1000,y+1000) for x in range(int(sys.argv[1]),int(sys.argv[2]),1000) for y in range(int(sys.argv[3]),int(sys.argv[4]),1000)]
with cf.ThreadPoolExecutor(5) as e: C=[p for l in e.map(cand,B) for p in l]
seen=set()
for p in C:
    k=(round(p.centroid.x/15),round(p.centroid.y/15))
    if k in seen or time.time()-T0>85: continue
    seen.add(k); c=p.centroid; W=get("wegdeel",(c.x-40,c.y-40,c.x+40,c.y+40),3); r=lambda f:shapely.union_all([x for x,q in W if q["functie"] in f])
    road=r(("rijbaan lokale weg","rijbaan regionale weg")); cyc=r(("fietspad",)); o=[];y=[]
    for a in np.arange(0,2*np.pi,np.pi/36):
        l=g.LineString([c,(c.x+38*np.cos(a),c.y+38*np.sin(a))]); q=l.intersection(road); q=min(getattr(q,"geoms",[q]),key=lambda z:z.distance(c)) if not q.is_empty else None
        if q is not None: o.append((c.distance(q),c.distance(q)+q.length))
        z=l.intersection(cyc)
        if not z.is_empty: z=min(getattr(z,"geoms",[z]),key=lambda z:z.distance(c)); y.append((c.distance(z),z.length))
    if len(o)<65: continue
    o=np.array(o); print("roundabout: middle r %.1f, road from r %.1f to %.1f"%((p.area/np.pi)**.5,np.median(o[:,0]),np.percentile(o[:,1],25)),"| cycle path r %.1f wide %.1f, seen all round %d%%"%(np.median([v[0] for v in y]),np.median([v[1] for v in y]),100*len(y)/72) if y else "| no cycle path")
