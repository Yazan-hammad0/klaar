"""Fetches four ordinary pieces of Rotterdam from the BGT (CC0) into open/. Run in a scratch folder: nothing of it goes in the repo."""
import json,sys,urllib.request,urllib.parse,concurrent.futures as cf
R="http://www.opengis.net/def/crs/EPSG/0/28992"
A={"shops":(91300,436350,91700,436750),"terraced":(91900,441300,92300,441700),"garden":(94300,432900,94700,433300),"prewar":(90900,438300,91300,438700)}
C=["wegdeel","ondersteunendwegdeel","pand","vegetatieobject_punt","begroeidterreindeel","onbegroeidterreindeel"]
def get(a,c):
    u="https://api.pdok.nl/lv/bgt/ogc/v1/collections/%s/items?"%c+urllib.parse.urlencode({"f":"json","limit":1000,"bbox":",".join(map(str,A[a])),"bbox-crs":R,"crs":R}); out=[]
    for _ in range(12):
        d=json.load(urllib.request.urlopen(u,timeout=40)); out+=d["features"]
        n=[l["href"] for l in d["links"] if l["rel"]=="next"]
        if not n: break
        u=n[0]
    __import__("os").makedirs("open",exist_ok=True); json.dump(out,open(f"open/{a}-{c}.json","w")); return a,c,len(out)
with cf.ThreadPoolExecutor(4) as e:
    for f in [e.submit(get,a,c) for a in A for c in C]:
        try: print(*f.result())
        except Exception as x: print("fail",x)
