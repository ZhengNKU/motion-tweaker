#!/usr/bin/env python3
"""Motion Tweaker builder. Pure Python 3.9+, no network or project execution."""
import argparse, base64, hashlib, json, math, mimetypes, os, re, shutil, subprocess, sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parents[1] / "assets"
SKIP = {"node_modules", ".git", "dist", ".next", "target", "venv", ".venv", "__pycache__", ".cache", "vendor"}
CODE = {".html",".js",".cjs",".mjs",".jsx",".ts",".tsx",".vue",".css",".cpp",".cc",".py",".frag",".glsl",".json",".svg"}
MEDIA = {".mp4",".mov",".webm",".m4v",".wav",".mp3",".aac",".ogg",".m4a",".webp",".png",".jpg",".jpeg",".woff2"}
def check(ok, message):
    if not ok: raise ValueError(message)
def finite(v):
    return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v)
def key(k):
    return isinstance(k,str) and re.fullmatch(r"[a-zA-Z][\w-]{0,79}",k) and k not in ("constructor","prototype","toString","valueOf")
def read(f):
    return Path(f).read_text(encoding='utf-8-sig')
def dump(v):
    return json.dumps(v,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<',r'\u003c').replace('>',r'\u003e').replace('&',r'\u0026')
def mime(path):
    return {'.wav':'audio/wav','.js':'text/javascript','.svg':'image/svg+xml','.mjs':'text/javascript','.woff2':'font/woff2'}.get(path.suffix.lower()) or mimetypes.guess_type(str(path))[0] or 'application/octet-stream'
def data(path):
    return 'data:'+mime(path)+';base64,'+base64.b64encode(path.read_bytes()).decode()
def media_info(path):
    p=shutil.which("ffprobe")
    if not p: return {}
    try:
        raw=subprocess.check_output([p,"-v","error","-show_entries","stream=codec_type,width,height,avg_frame_rate,duration,nb_frames,sample_rate,channels:format=duration","-of","json",str(path.resolve())],timeout=12,stderr=subprocess.DEVNULL)
        return json.loads(raw)
    except Exception: return {"warning":"ffprobe could not inspect this file"}
def scan(root):
    root=root.resolve()
    check(root.exists(),'Input missing')
    paths=[]
    if root.is_dir():
        for folder,dirs,files in os.walk(root,followlinks=False):
            dirs[:]=sorted(d for d in dirs if d not in SKIP and not d.startswith('.'))
            for f in sorted(files):
                if not f.startswith('.'):paths.append(Path(folder)/f)
            if len(paths)>5000:break
    else:paths=[root]
    files=[]; stages=set(); media=[]; fields=[]; timeline=[]
    for p in paths:
        if p.is_symlink() or not p.is_file():continue
        name=str(p.relative_to(root if root.is_dir() else root.parent)); ext=p.suffix.lower()
        if ext in MEDIA:
            if len(media)<150:
                info={'path':name,'bytes':p.stat().st_size}
                if ext in {'.mp4','.mov','.webm','.m4v'} and sum('metadata' in i for i in media)<8:info['metadata']=media_info(p)
                media.append(info)
            continue
        if ext not in CODE or p.name.endswith(('.min.js','-lock.json')) or p.name.startswith(('package-lock','yarn.lock')) or p.stat().st_size>6*1024*1024: continue
        if len(files)>=240: continue
        s=p.read_text(encoding='utf-8',errors='replace')
        if 'name="motion-tweaker"' in s:continue
        files.append(name)
        if p.name=='motion.json':stages.add('Motion Tweaker')
        for label,pattern in [('HyperFrames',r'data-composition-id|__timelines|hyperframes\.json'),('GSAP',r'\bgsap\b'),('Remotion',r'\bremotion\b|useCurrentFrame\('),('Canvas',r'getContext\(|<canvas'),('WebGL',r'webgl2?|THREE\.|gl_FragColor'),('CSS/HTML',r'<html|@keyframes|<svg'),('native',r'#include\s*<|import (?:cv2|manim)|ffmpeg')]:
            if re.search(pattern,s,re.I):stages.add(label)
        seen=0
        for i,line in enumerate(s.splitlines(),1):
            if len(line)>900:continue
            if len(timeline)<60 and re.search(r'\b(?:durationInFrames|fps|cues|cuts|frames|sceneStart|tempo|bpm|data-duration|data-start)\b|<Sequence|\.seek\(',line):timeline.append([name,i,line.strip()[:140]])
            if len(fields)<160 and seen<26:
                for m in re.finditer(r"""(?<!\w)(?:const\s+|let\s+|float\s+|int\s+)?(--[\w-]+|[a-zA-Z_]\w{1,44})\s*(?::|=(?!=))\s*['"]?(#[\da-fA-F]{3,8}|[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:px|%|deg|ms|s)?|true|false)\b""",line):
                    if re.search('password|secret|token|api_?key|auth|nonce',m.group(1),re.I): continue
                    fields.append([name,i,m.group(1),m.group(2)]);seen+=1
    return {'engines':sorted(stages),'source':files,'media':media,'timelineHints':timeline,'candidateLiterals':fields,'notice':('Inspect candidate uses and verify real frame deltas before exposing controls.' if files else 'No editable source located. A flattened movie does not contain per-object animation parameters. Locate its source or explicitly scope a post-process.')}
def allowed_value(c,v):
    t=c['type']
    if t=='range':
        return finite(v) and c['min']<=v<=c['max']
    if t=='color':return isinstance(v,str) and re.fullmatch('#[0-9a-fA-F]{6}',v)
    if t=='text':return isinstance(v,str) and len(v)<=c.get('maxLength',120) and '\n' not in v
    if t=='toggle':return type(v) is bool
    if t=='select':return isinstance(v,str) and v in [a[0] for a in c['options']]
    if t in ['point','path']:
        pts=[v] if t=='point' else v
        return isinstance(pts,list) and 1<=len(pts)<=64 and (t!='path' or len(pts)==len(c['default'])) and all(isinstance(x,list) and len(x)==2 and all(finite(k) and abs(k)<=100000 for k in x) for x in pts)
    return False
def validate(d):
    check(isinstance(d,dict) and key(d.get('id')),'Invalid project id')
    check(d.get('title') and isinstance(d['title'],str),'Missing title')
    check(d.get('mode','canvas') in ('canvas','dom'),'mode must be canvas or dom')
    for k in ('width','height','frames'):
        check(type(d.get(k)) is int and d[k]>0,'Invalid '+k)
    check(0<d['frames']<=500000 and d['width']%2==0 and d['height']%2==0,'Use even dimensions, at most 500000 frames')
    check(finite(d.get('fps')) and 1<=d['fps']<=240,'Invalid fps')
    check(0<=d.get('initialFrame',0)<d['frames'] and type(d.get('initialFrame',0)) is int,'Invalid initialFrame')
    scenes=d.get('scenes')
    check(isinstance(scenes,list) and scenes and scenes[0]['start']==0,'Need a scene starting at frame 0')
    end=-1; ids=set()
    for s in scenes:
        i=s.get('id'); check(key(i) and i not in ids,'Invalid / duplicate scene id: '+str(i));ids.add(i)
        check(type(s.get('start')) is int and end<s['start']<d['frames'],'Invalid start: '+i);end=s['start']
        check(isinstance(s.get('name'),str) and s['name'],'Missing scene name: '+i)
    for screen in ([d['global']] if 'global' in d else [])+scenes:
        names=set()
        for group in screen.get('groups',[]):
            check(group.get('label') and group.get('controls'),'Groups need labels and controls')
            for c in group['controls']:
                k=c.get('key')
                check(key(k) and k not in names and c.get('label'),'Invalid / duplicate key or label: '+str(k));names.add(k)
                if c['type']=='range':
                    check(all(finite(c.get(prop)) for prop in ('min','max','step')) and c['min']<c['max'] and c['step']>0,'Invalid bounds: '+k)
                if c['type']=='select':
                    check(c.get('options') and all(isinstance(o,list) and len(o)==2 and all(type(q) is str for q in o) for o in c['options']),'Invalid options: '+k)
                check(allowed_value(c,c['default']),'Invalid default: '+k)
    check('global' not in ids,'global is reserved')
    for i,s in enumerate(scenes):
        end=scenes[i+1]['start'] if i+1<len(scenes) else d['frames']
        check(s['start']<=s.get('poster',s['start'])<end,'Poster outside '+s['id'])
        for k in ['thumb','strip']:
            if s.get(k):check(s[k] in d.get('assets',{}),'Missing asset '+s[k])
    if d.get('audio'):check(d['audio'] in d.get('assets',{}),'Missing audio asset')
    check(any(x.get('groups') for x in scenes+[d.get('global',{})]),'No controls defined')
def validate_state(d,version,config):
    check(config.get("project")==d['id'] and config.get("schema")==version and config.get("format")=="motion-tweaker/1",'Settings are for a different project or control schema')
    state=config['values']
    screens={s['id']:s for s in d['scenes']}
    screens['global']=d.get('global',{})
    check(set(screens)==set(state),'Settings have different scenes')
    for i,s in screens.items():
        controls={c['key']:c for g in s.get('groups',[]) for c in g['controls']}
        check(set(controls)==set(state[i]),'Settings have different keys: '+i)
        for k,c in controls.items():check(allowed_value(c,state[i][k]),'Invalid setting '+i+'.'+k)
    return state
def build(src,out,config=None,force=False):
    f=src/'motion.json' if src.is_dir() else src
    d=json.loads(read(f));validate(d)
    home=f.resolve().parent
    def local(path):
        p=(home/path).resolve()
        check(home in p.parents and p.is_file(),'Missing/outside project: '+str(path))
        return p
    js=read(local(d.get('adapter','adapter.js')))
    check(re.search(r'\bfunction\s+createMotion\s*\(',js),'Provide a createMotion(api) factory')
    check(not re.search(r'</script',js,re.I),'Escape embedded script closers in adapter')
    items=d.pop('assets',{})
    check(all(key(k) for k in items),'Invalid asset key')
    paths={k:local(v) for k,v in items.items()}
    check(out.suffix.lower()=='.html' and out.resolve() not in paths.values(),'Use a new .html output path')
    check(force or not out.exists(),'Output exists. Choose a new path or use --force on a known generated page.')
    fingerprint=hashlib.sha256()
    fingerprint.update(dump(d).encode())
    fingerprint.update(js.encode())
    for k,p in sorted(paths.items()):
        fingerprint.update(k.encode());fingerprint.update(p.read_bytes())
    h=fingerprint.hexdigest()[:16]
    initial=validate_state(d,h,json.loads(read(config))) if config else None
    payload={'project':d,'schema':h,'initial':initial,'files':{k:data(v) for k,v in paths.items()}}
    if d.get('mode','canvas')=='canvas':
        payload['codec']=data(ASSETS/'vendor'/'mediabunny.min.mjs')
        payload['license']=read(ASSETS/'vendor'/'mediabunny.LICENSE')
    markup=read(ASSETS/'shell.html')
    pieces={'STYLE':read(ASSETS/'desk.css'),'ADAPTER':js,'ICONS':read(ASSETS/'icons.js'),'DESK':read(ASSETS/'desk.js'),'PAYLOAD':dump(payload)}
    html=re.sub(r'@@([A-Z]+)@@',lambda m:pieces[m.group(1)],markup)
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(html,encoding='utf8')
    print(f'{out.resolve()} | {h} | {out.stat().st_size/1048576:.2f} MiB | {len(d["scenes"])} shots | {d["frames"]} frames')
def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest='op',required=True)
    s=sub.add_parser('scan');s.add_argument('input',type=Path);s.add_argument('--out',type=Path)
    b=sub.add_parser('build');b.add_argument('input',type=Path);b.add_argument('output',type=Path);b.add_argument('--settings',type=Path);b.add_argument('--force',action='store_true')
    a=p.parse_args()
    if a.op=='scan':
        raw=json.dumps(scan(a.input),ensure_ascii=False,indent=2)
        if a.out:
            with a.out.open('x',encoding='utf8') as out:out.write(raw)
        else:print(raw)
    else:build(a.input,a.output,a.settings,a.force)
if __name__=='__main__':
    try:main()
    except (OSError,ValueError,KeyError,TypeError,IndexError) as e:sys.exit('Motion Tweaker: '+str(e))
