import sys, numpy as np
from PIL import Image
D='/tmp/claude-tool-results/4eec8948-22ae-55f3-8c48-eb7aa88ccd31/'
import json, os
sets=json.loads(os.environ['POSE_SETS']) if os.environ.get('POSE_SETS') else {'leap':['091306-5s8u9f','096146-33dgo0','101902-qnldex','102846-nlswy2'],
'sleep':['110279-txedpy','111235-yej2ma','112323-w33y4z','113466-1rqv13'],
'sit':['121744-v0amge','122853-ivzhlz','123828-10x7of','124901-87kqru'],
'reach':['132951-60dwt7','134846-2dju1e','135753-g7kyzt','136687-buvzhj']}
PREFIX=os.environ.get('POSE_PREFIX','1796305')
import glob
out=sys.argv[1]
for name,ids in sets.items():
    full=Image.new('RGB',(1000,1000))
    for k,i in enumerate(ids):
        f=glob.glob(D+'*'+PREFIX+i+'*.png')[0]
        t=Image.open(f).convert('RGB')
        full.paste(t,((k%2)*500,(k//2)*500))
    a=np.asarray(full).astype(np.float32)
    g=np.median(a[:8,:8].reshape(-1,3),axis=0)
    # greenness: g channel dominance
    r,gg,b=a[...,0],a[...,1],a[...,2]
    dom=gg-np.maximum(r,b)
    gdom=g[1]-max(g[0],g[2])
    alpha=np.clip(1-(dom-40)/(gdom-40-30),0,1)  # dom<=40 opaque, near gdom transparent
    alpha=np.where(dom<40,1,alpha)
    # despill
    lim=np.maximum(r,b)
    gg2=np.where(gg>lim, lim+ (gg-lim)*0.0, gg)
    rgb=np.stack([r,gg2,b],-1)
    img=np.dstack([rgb,alpha*255]).clip(0,255).astype(np.uint8)
    im=Image.fromarray(img,'RGBA')
    bb=im.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox()
    im=im.crop((max(0,bb[0]-4),max(0,bb[1]-4),min(1000,bb[2]+4),min(1000,bb[3]+4)))
    im.save(f'{out}/simba-{name}-full.png')
    s=560/max(im.size); sm=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
    sm.save(f'{out}/simba-{name}.webp',quality=86,method=6)
    print(name,g,im.size,sm.size)
