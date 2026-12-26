"""How wide, deep and high the houses of one piece are, from 3DBAG (CC BY 4.0). Only statistics, no single house."""
import json,sys,urllib.request,numpy as np,shapely.geometry as g,collections
a=sys.argv[1]; A={"shops":(91350,436400,91650,436700),"terraced":(91950,441350,92250,441650),"garden":(94350,432950,94650,433250),"prewar":(90950,438350,91250,438650)}[a]
u="https://api.3dbag.nl/collections/pand/items?bbox=%s&limit=100"%",".join(map(str,A)); R=[]
for _ in range(9):
    try: d=json.load(urllib.request.urlopen(u,timeout=25))
    except Exception as e: print(a,"stop",e); break
    s=np.array(d["metadata"]["transform"]["scale"])
    for f in d["features"]:
        V=np.array(f["vertices"])*s
        for o in f["CityObjects"].values():
            if o["type"]!="Building": continue
            q=o["attributes"]; m=q.get("b3_h_maaiveld")
            if q.get("b3_h_dak_max") is None or m is None: continue
            r=o["geometry"][0]["boundaries"][0][0]; p=g.Polygon(V[r][:,:2]); c=list(p.minimum_rotated_rectangle.exterior.coords); w=sorted([g.Point(c[0]).distance(g.Point(c[1])),g.Point(c[1]).distance(g.Point(c[2]))])
            if not 35<p.area<260 or q["b3_h_dak_max"]-m<5: continue
            R.append((w[0],w[1],q["b3_h_dak_min"]-m,q["b3_h_dak_max"]-m,q["b3_dak_type"],q.get("b3_bouwlagen"),q["b3_opp_dak_schuin"],q["b3_opp_dak_plat"],p.area))
    n=[l["href"] for l in d["links"] if l["rel"]=="next"]
    if not n: break
    u=n[0]
q=lambda v:"%.1f %.1f %.1f"%tuple(np.percentile(v,[25,50,75])) if len(v)>5 else "-"
print("==",a,"houses",len(R),"short side",q([r[0] for r in R]),"long side",q([r[1] for r in R]),"floors",collections.Counter(r[5] for r in R).most_common(5))
for k in ("slanted","horizontal","multiple horizontal"):
    v=[r for r in R if r[4]==k]; print("  ",k,len(v),"low edge",q([r[2] for r in v]),"top",q([r[3] for r in v]),"pitch",q([np.degrees(np.arccos(min(1,max(.2,(r[8]-r[7])/r[6])))) for r in v if r[6]>10]))
