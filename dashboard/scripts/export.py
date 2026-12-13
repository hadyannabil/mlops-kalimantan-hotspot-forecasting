"""Export trusted, pinned artifacts for the offline browser demo."""
import json, hashlib, sys
from pathlib import Path
import numpy as np
import pandas as pd
import skops.io as sio
from sklearn.metrics import average_precision_score, confusion_matrix
from shapely.geometry import shape, box
from shapely.ops import polylabel

def read(path, digest):
    assert hashlib.sha256(Path(path).read_bytes()).hexdigest() == digest

csv, model, geo, background = sys.argv[1:]
read(csv, '74073407e2df7509604f54816471cced5fb6f7e4f87c8e781556ecd78ec585bb')
read(model, 'bee9e1c1240d2558c860134687aac47d0df47522f0814ea9ba7fa498a32b7221')
df = pd.read_csv(csv)
pipe = sio.load(model, trusted=['sklearn.tree._tree.Tree'])
prep, rf = pipe.steps[0][1], pipe.steps[1][1]
names = list(prep.feature_names_in_)
ids = list(prep.named_transformers_['region'].categories_[0])
print(names)
assert names == [df.columns[1], *df.columns[4:16]] and len(ids)==56
assert list(prep.transformers_[1][2]) == names[1:]
def save(path,obj):
    Path(path).write_text(json.dumps(obj,separators=(',',':'),allow_nan=False))
trees=[]
for estimator in rf.estimators_:
    t=estimator.tree_
    nodes=[]
    for i,f in enumerate(t.feature):
        if f==-2: nodes.append(float(t.value[i,0,1]/t.value[i,0].sum()))
        else: nodes.append([int(f),float(t.threshold[i]),int(t.children_left[i]),int(t.children_right[i])])
    trees.append(nodes)
save('public/forest.json',trees)

val=df.query("split=='validation'")
test=df.query("split=='test'").copy()
ap=average_precision_score(val.spike,pipe.predict_proba(val[names])[:,1])
assert abs(ap-0.6187735493292819)<1e-10
test['ref']=pipe.predict_proba(test[names])[:,1]
print(ap,confusion_matrix(test.spike,test.ref>0.5),test.groupby('date').ref.apply(lambda x:sum(x>0.5)).tail())
# Rebuild the eight days of history needed for the earliest test date from lag columns.
dates=sorted(test.date.unique())
regions=[]
refs=[]
for id in ids:
    d=test[test.shapeID==id].sort_values('date')
    assert list(d.date)==dates
    row=d.iloc[0]
    hist=d.lag_7.iloc[:7].astype(int).tolist()+d.hotspot_count.astype(int).tolist()
    regions.append(dict(name=row.kabupaten_kota,province=row.province,counts=hist,std=d.rolling_std_7.tolist(),actual=d.spike.astype(int).tolist()))
    refs.append(d.ref.tolist())
save('public/days.json',dict(dates=dates,regions=regions))
save('tests/reference.json',refs)

# Local equirectangular rendering. Discard tiny offshore polygons at this scale.
def xy(x,y):return [round(300+(x-113.65)*39,1),round(168-(y-0.15)*39,1)]
def polys(g):
    if g.geom_type=='Polygon': yield g
    elif hasattr(g,'geoms'):
        for part in g.geoms:yield from polys(part)
def path(g):
    return ''.join('M'+' '.join('%g,%g'%tuple(xy(*p)) for p in poly.simplify(.014).exterior.coords[:-1])+'Z' for poly in polys(g) if poly.area>.001)
shapes={f['properties']['shapeID']:shape(f['geometry']) for f in json.load(open(geo))['features'] if f['properties']['shapeID'] in ids}
areas=[]
for id in ids:
    g=shapes[id].buffer(0)
    loc=polylabel(max(polys(g),key=lambda p:p.area),tolerance=.01)
    areas.append([path(g),*xy(loc.x,loc.y)])
coasts=[]
clip=box(101,-7,126,9)
for f in json.load(open(background))['features']:
    if f['properties']['adm0_a3'] in ['MYS','BRN','IDN','PHL','SGP']:
        g=shape(f['geometry'])
        if g.intersects(clip):coasts.append(path(g.intersection(clip)))
save('public/map.json',dict(areas=areas,coast=''.join(coasts)))
