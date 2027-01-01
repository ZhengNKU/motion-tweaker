(async()=>{
const $=id=>document.getElementById(id)
const P=JSON.parse($('source').textContent), D=P.project
const {width,height,frames,fps,scenes}=D
const copy=structuredClone, json=JSON.stringify
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const pad=n=>String(n).padStart(2,'0')
const clock=f=>[Math.floor(f/fps/60),Math.floor(f/fps)%60,Math.floor(f%fps)].map(pad).join(':')
function add(parent,tag,cls='',text=''){
 const el=document.createElement(tag)
 el.className=cls
 el.textContent=text
 parent.append(el)
 return el
}
function click(id,fn){$(id).onclick=fn}
function toggle(id){return $(id).classList.toggle('on')}
function on(id){return $(id).classList.contains('on')}
function download(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download=D.title+'-'+name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
let timeout
function toast(msg){
 clearTimeout(timeout)
 $('toast').textContent=msg
 $('toast').hidden=false
 timeout=setTimeout(()=>$('toast').hidden=true,2600)
}
document.querySelectorAll('[data-i]').forEach(el=>{
 el.insertAdjacentHTML('afterbegin',icon(el.dataset.i))
 if(el.title)el.setAttribute('aria-label',el.title)
})
document.title=D.title+' · Motion Tweaker'
$('projectName').textContent=D.title
$('total').textContent=scenes.length
$('length').textContent=clock(frames)
$('size').textContent=width+' × '+height
$('fps').textContent=fps+' FPS'
$('app').inert=true
const defaults={},fields={}
for(const screen of [...scenes,{...D.global,id:'global'}]){
 fields[screen.id]=(screen.groups||[]).flatMap(g=>g.controls)
 defaults[screen.id]=Object.fromEntries(fields[screen.id].map(c=>[c.key,c.default]))
}
const storage='mt:'+P.schema+':'+json(P.initial)
let values=copy(P.initial||defaults)
function preset(){return {format:'motion-tweaker/1',project:D.id,schema:P.schema,values}}
function valid(c,v){
 switch(c.type){
 case 'range':return Number.isFinite(v)&&v>=c.min&&v<=c.max
 case 'color':return typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
 case 'text':return typeof v==='string'&&v.length<=(c.maxLength||120)&&!v.includes('\n')
 case 'toggle':return typeof v==='boolean'
 case 'select':return c.options.some(o=>o[0]===v)
 default:
 const points=c.type==='point'?[v]:v
 return Array.isArray(points)&&points.length===(c.type==='point'?1:c.default.length)&&points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000))
 }
}
function parse(raw){
 const x=JSON.parse(raw)
 if(x.format!==preset().format||x.project!==D.id||x.schema!==P.schema)throw Error('预设与当前工程版本不匹配')
 const result=copy(defaults)
 for(const [id,list] of Object.entries(fields))for(const c of list){
   const v=x.values[id][c.key]
   if(!valid(c,v))throw Error('参数无效 · '+c.label)
   result[id][c.key]=v
 }
 return result
}
try{if(localStorage[storage])values=parse(localStorage[storage])}catch{}
const past=[],future=[]
let lastKey='',lastEdit=0,frame=D.initialFrame||0,index=-1,tab='',point=null,raf=0
const end=i=>scenes[i+1]?.start??frames
const locate=f=>scenes.findLastIndex(s=>s.start<=f)
function remember(key){
 const now=performance.now()
 if(!key||key!==lastKey||now-lastEdit>550)past.push(copy(values))
 if(past.length>80)past.shift()
 future.length=0
 lastKey=key
 lastEdit=now
}
function status(save=true){
 $('undo').disabled=!past.length
 $('redo').disabled=!future.length
 scenes.forEach(({id},i)=>$('shotList').children[i].classList.toggle('dirty',json(values[id])!==json(defaults[id])))
 if(!save)return
 try{
 localStorage[storage]=json(preset())
 $('saved').className='saved'
 $('saved').lastChild.textContent='已本地保存'
 }catch{$('saved').lastChild.textContent='请下载预设'}
}
function replace(next){
 pause()
 finish()
 values=next
 lastKey=''
 inspect()
 status()
 paint()
}
for(const [id,from,to] of [['undo',past,future],['redo',future,past]])click(id,()=>{
 if(from.length){to.push(values);replace(from.pop())}
})
async function load(key){
 const img=new Image()
 img.src=P.files[key]
 await img.decode()
 return img
}
const dom=D.mode==='dom'
async function surface(parent){
 const node=add($(parent),dom?'div':'canvas')
 node.width=width
 node.height=height
 if(dom)node.style.cssText='width:'+width+'px;height:'+height+'px;transform-origin:0 0;position:absolute;overflow:hidden'
 const ctx=dom?null:node.getContext('2d',{alpha:false})
 const engine=await createMotion({project:D,files:P.files,load,node,ctx})
 return {node,ctx,engine}
}
const current=await surface('current')
let original
function state(f,settings=values){
 const i=locate(f),scene=scenes[i]
 return {frame:f,time:f/fps,scene,index:i,local:f-scene.start,length:end(i)-scene.start,params:settings[scene.id],global:settings.global,values:settings}
}
function render(target,f,settings){
 const {ctx,engine,node}=target
 ctx?.save()
 ctx?.clearRect(0,0,width,height)
 try{engine.draw({...state(f,settings),ctx,node})}finally{ctx?.restore()}
}
function paint(){
 render(current,frame,values)
 if(original&&on('compare'))render(original,frame,defaults)
 if(point)position()
}
function fit(){
 const scale=Math.min($('stage').clientWidth/width,$('stage').clientHeight/height)
 $('picture').style.width=width*scale+'px'
 $('picture').style.height=height*scale+'px'
 if(dom)for(const target of [current,original])if(target)target.node.style.transform='scale('+scale+')'
}
new ResizeObserver(fit).observe($('stage'))
function drag(el,fn){
 el.onpointerdown=e=>{
 el.setPointerCapture(e.pointerId)
 fn(e)
 el.onpointermove=ev=>{if(el.hasPointerCapture(ev.pointerId))fn(ev)}
 }
}
function fraction(e,el){
 const b=el.getBoundingClientRect()
 return [clamp((e.clientX-b.left)/b.width,0,1),clamp((e.clientY-b.top)/b.height,0,1)]
}
function finish(){
 point=null
 $('overlay').hidden=$('donePoints').hidden=true
 $('overlay').querySelectorAll('button').forEach(b=>b.remove())
}
click('donePoints',finish)
function position(){
 const v=values[point.id][point.key]
 const points=(point.type==='point'?[v]:v).map((p,i)=>{
 const [x,y]=current.engine.projectPoint?.(state(frame),point.key,p)||p
 const pin=$('overlay').children[i+1]
 pin.style.left=x/width*100+'%'
 pin.style.top=y/height*100+'%'
 return [100*x/width,100*y/height].join(',')
 })
 $('pathViz').firstChild.setAttribute('points',points.join(' '))
}
function editPoints(c,id,update){
 pause()
 finish()
 if(on('compare'))$('compare').click()
 point={...c,id}
 $('overlay').hidden=$('donePoints').hidden=false
 for(let i=0;i<(c.type==='point'?1:c.default.length);i++){
 const pin=add($('overlay'),'button','pin',i+1)
 drag(pin,e=>{
 const [x,y]=fraction(e,$('picture')),p=[x*width,y*height]
 const q=(current.engine.unprojectPoint?.(state(frame),c.key,p)||p).map(Math.round)
 if(c.type==='point')update(q)
 else{const list=copy(values[id][c.key]);list[i]=q;update(list)}
 })
 }
 position()
}
function fill(el){el.style.setProperty('--p',100*(el.value-el.min)/(el.max-el.min)+'%')}
function control(parent,c,id){
 const row=add(parent,'div','row')
 const label=add(row,'span','',c.label)
 label.title='双击恢复默认'
 label.ondblclick=()=>{update(copy(c.default));finish();inspect()}
 const start=values[id][c.key]
 function mark(){row.classList.toggle('changed',json(values[id][c.key])!==json(c.default))}
 mark()
 function update(v){
 if(!valid(c,v))return
 pause()
 remember(id+'.'+c.key)
 values[id][c.key]=v
 mark()
 status()
 paint()
 }
 function field(container,type){
 const el=add(container,type==='select'?'select':'input')
 if(type!=='select')el.type=type
 el.setAttribute('aria-label',c.label)
 el.dataset.key=c.key
 return el
 }
 if(c.type==='range'){
 const slider=field(row,'range'),box=add(row,'div','value'),num=field(box,'number')
 add(box,'small','',c.unit||'')
 for(const el of [slider,num])Object.assign(el,{min:c.min,max:c.max,step:c.step,value:start})
 fill(slider)
 slider.oninput=()=>{num.value=slider.value;fill(slider);update(+slider.value)}
 num.onchange=()=>{slider.value=num.value||start;slider.oninput()}
 }else if(['point','path'].includes(c.type)){
 const button=add(row,'button')
 button.innerHTML=icon('target')+'画面定位'
 button.onclick=()=>editPoints(c,id,update)
 }else if(c.type==='toggle'){
 const el=field(row,'checkbox')
 el.checked=start
 el.onchange=()=>update(el.checked)
 }else{
 const box=add(row,'label')
 const el=field(box,c.type)
 if(c.type==='select')for(const [value,text] of c.options)el.add(new Option(text,value))
 if(c.type==='text')el.maxLength=c.maxLength||120
 const hex=c.type==='color'?add(box,'code','',start.toUpperCase()):null
 el.value=start
 el.oninput=()=>{if(hex)hex.textContent=el.value.toUpperCase();update(el.value)}
 }
}
function inspect(){
 const scene=scenes[index]
 const groups=(scene.groups||[]).map(g=>({...g,id:scene.id,tab:g.tab||'效果'}))
 for(const g of D.global?.groups||[])groups.push({...g,id:'global',tab:g.tab||'全局'})
 const tabs=[...new Set(groups.map(g=>g.tab))]
 if(!tabs.includes(tab))tab=tabs[0]
 $('tabs').replaceChildren()
 $('options').replaceChildren()
 $('tabs').hidden=tabs.length<2
 for(const name of tabs)add($('tabs'),'button',name===tab?'active':'',name).onclick=()=>{finish();tab=name;inspect()}
 for(const group of groups.filter(g=>g.tab===tab)){
 const panel=add($('options'),'details')
 panel.open=true
 const summary=add(panel,'summary','',group.label)
 summary.insertAdjacentHTML('afterbegin',icon('down'))
 for(const c of group.controls)control(panel,c,group.id)
 }
 $('options').scrollTop=0
}
let audio,buffer
if(D.audio){
 const url=P.files[D.audio]
 audio=new Audio(url)
 const offline=new OfflineAudioContext(2,1,48000)
 const raw=await offline.decodeAudioData(await (await fetch(url)).arrayBuffer())
 buffer=new AudioBuffer({length:Math.round(frames/fps*48000),sampleRate:48000,numberOfChannels:Math.min(2,raw.numberOfChannels)})
 for(let i=0;i<buffer.numberOfChannels;i++)buffer.copyToChannel(raw.getChannelData(i),i)
}else{
 document.body.classList.add('silent')
 $('volume').hidden=true
}
scenes.forEach((scene,i)=>{
 const shot=add($('shotList'),'button','shot')
 const still=add(shot,'div','still')
 add(still,'span','num',pad(i+1))
 const info=add(shot,'div','info')
 add(info,'span','name',scene.name)
 const duration=end(i)-scene.start
 add(info,'span','dur',(duration/fps).toFixed(2)+' s')
 const poster=scene.poster??scene.start+Math.floor(duration/2)
 shot.onclick=()=>seek(poster)
 const clip=add($('clips'),'div','',scene.name)
 clip.style.width=100*duration/frames+'%'
 clip.style.minWidth='0'
 let url=P.files[scene.thumb]
 if(!url&&!dom){
 render(current,poster,defaults)
 const thumb=document.createElement('canvas')
 thumb.width=230
 thumb.height=Math.round(230*height/width)
 thumb.getContext('2d').drawImage(current.node,0,0,thumb.width,thumb.height)
 url=thumb.toDataURL('image/jpeg')
 }
 if(url){
 still.style.backgroundImage='url('+url+')'
 clip.style.backgroundImage='linear-gradient(transparent 25%,#000b),url('+(P.files[scene.strip]||url)+')'
 if(scene.strip)clip.style.backgroundSize='100% 100%'
 }
})
function seek(f,playing=false){
 if(!playing)pause()
 frame=clamp(Math.round(f),0,frames-1)
 const i=locate(frame)
 if(index!==i){
 finish()
 index=i
 inspect()
 for(const parent of [$('shotList'),$('clips')])Array.from(parent.children).forEach((el,j)=>el.classList.toggle('selected',i===j))
 $('shotList').children[i].scrollIntoView({block:'nearest'})
 }
 $('now').textContent=clock(frame)
 $('frameCount').textContent=frame+' / '+frames+' 帧'
 $('cursor').style.left=100*frame/frames+'%'
 const scroll=$('trackScroll'),x=$('tracks').clientWidth*frame/frames
 if(x<scroll.scrollLeft||x>scroll.scrollLeft+scroll.clientWidth)scroll.scrollLeft=x-scroll.clientWidth/2
 paint()
}
function pause(){
 cancelAnimationFrame(raf)
 raf=0
 audio?.pause()
 $('play').innerHTML=icon('play')
}
function play(){
 if(raf)return pause()
 finish()
 const loop=on('repeat'),start=loop?scenes[index].start:0,stop=loop?end(index):frames
 if(frame>=stop-1)seek(start)
 const rate=+$('speed').value,first=frame,at=performance.now()
 let useAudio=audio&&buffer.duration<=audio.duration+.01
 if(audio){
 audio.currentTime=first/fps
 audio.playbackRate=rate
 audio.play().catch(()=>{useAudio=false})
 }
 $('play').innerHTML=icon('pause')
 function tick(){
 const f=Math.floor(useAudio&&!audio.ended?audio.currentTime*fps:first+(performance.now()-at)*fps*rate/1000)
 if(f>=stop){seek(loop?start:stop-1);if(loop)play();return}
 if(f!==frame)seek(f,true)
 raf=requestAnimationFrame(tick)
 }
 raf=requestAnimationFrame(tick)
}
click('play',play)
click('prev',()=>seek(frame-1))
click('next',()=>seek(frame+1))
click('volume',()=>{if(audio){audio.muted=!audio.muted;$('volume').innerHTML=icon(audio.muted?'mute':'sound')}})
function restart(){if(raf){pause();play()}}
$('speed').onchange=restart
click('repeat',()=>{toggle('repeat');restart()})
click('compact',()=>$('shotList').classList.toggle('compact'))
click('safe',()=>$('guides').hidden=!toggle('safe'))
click('full',()=>$('full').innerHTML=icon(document.body.classList.toggle('cinema')?'shrink':'expand'))
click('reset',()=>{
 remember()
 const next=copy(values),id=scenes[index].id
 next[id]=copy(defaults[id])
 replace(next)
})
$('freeze').hidden=dom
click('freeze',()=>current.node.toBlob(blob=>download(blob,frame+'.png')))
function wipe(x){
 $('split').style.left=x*100+'%'
 $('original').style.clipPath='inset(0 '+(1-x)*100+'% 0 0)'
}
drag($('split'),e=>wipe(fraction(e,$('picture'))[0]))
click('compare',async()=>{
 finish()
 if(!original){
 $('compare').disabled=true
 try{
 if(dom)original=await surface('original')
 else{
 const node=add($('original'),'canvas')
 node.width=width
 node.height=height
 original={node,ctx:node.getContext('2d'),engine:current.engine}
 }
 fit()
 }finally{$('compare').disabled=false}
 }
 const show=toggle('compare')
 for(const id of ['original','split','leftTag','rightTag'])$(id).hidden=!show
 wipe(.5)
 paint()
})
const marks=D.marks||[]
$('marks').hidden=!marks.length||!buffer
toggle('marks')
function timeline(){
 const w=$('tracks').clientWidth,duration=frames/fps
 const step=[.1,.2,.5,1,2,5,10,30,60,120,300,600].find(s=>w*s/duration>=65)||Math.ceil(duration/8)
 $('ruler').replaceChildren()
 $('ruler').style.setProperty('--tick',w*step/duration/5+'px')
 for(let i=0;i*step<duration;i++){
 const t=i*step
 add($('ruler'),'span','',pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))+(step<1?'.'+Math.round(t*10)%10:'')).style.left=100*t/duration+'%'
 }
 if(!buffer)return
 const wave=$('waveform')
 wave.width=w
 wave.height=wave.clientHeight
 const ctx=wave.getContext('2d'),samples=buffer.getChannelData(0)
 ctx.fillStyle='#64c7b8'
 for(let i=0;i<w;i+=3){
 let peak=0
 for(let k=Math.floor(i*samples.length/w);k<Math.min(samples.length,(i+3)*samples.length/w);k+=8)peak=Math.max(peak,Math.abs(samples[k]))
 const h=Math.max(1,Math.sqrt(peak)*wave.height*.95)
 ctx.fillRect(i,(wave.height-h)/2,2,h)
 }
 if(on('marks')){
 ctx.fillStyle='#f4bb70'
 for(const f of marks)ctx.fillRect(w*f/frames,0,2,7)
 }
}
click('marks',()=>{toggle('marks');timeline()})
click('snap',()=>toggle('snap'))
drag($('tracks'),e=>{
 let f=fraction(e,$('tracks'))[0]*frames
 if(on('snap')){
 const cuts=scenes.map(s=>s.start).concat(marks)
 const best=cuts.sort((a,b)=>Math.abs(f-a)-Math.abs(f-b))[0]
 if(Math.abs(best-f)*$('tracks').clientWidth/frames<8)f=best
 }
 seek(f)
})
new ResizeObserver(timeline).observe($('tracks'))
function zoom(n){
 $('zoom').value=n
 fill($('zoom'))
 $('tracks').style.width=100*$('zoom').value+'%'
 $('trackScroll').scrollLeft=$('tracks').clientWidth*frame/frames-$('trackScroll').clientWidth/2
}
$('zoom').oninput=e=>zoom(e.target.value)
click('fit',()=>zoom(1))
click('more',()=>zoom(+$('zoom').value+.5))
click('less',()=>zoom(+$('zoom').value-.5))
function dialog(title,message,action='关闭',fn=()=>$('modal').close()){
 pause()
 const box=$('dialogBody')
 box.replaceChildren()
 add(box,'h2','',title)
 const p=add(box,'p','',message)
 add(box,'button','primary',action).onclick=fn
 $('modal').showModal()
 return p
}
click('help',()=>dialog('快捷键','空格　播放或暂停\n← →　逐帧查看\nL　循环当前镜头　　C　对比原始画面\nF　放大预览　　　　G　构图辅助线\nM　监听静音　　　　S　时间轴吸附\n双击参数名称恢复默认值\n\n'+(D.credit||'')+(dom?'':'\nMediabunny 1.66.8 · MPL 2.0\nhttps://github.com/Vanilagy/mediabunny')))
const savePreset=()=>download(new Blob([json(preset())],{type:'application/json'}),'参数.json')
for(const [label,fn] of [['下载当前参数',savePreset],['导入参数文件',()=>$('file').click()],['全部恢复默认',()=>{remember();replace(copy(defaults))}],['快捷键与来源',()=>$('help').click()]]){
 add($('menu'),'button','',label).onclick=fn
}
click('presets',()=>{
 const b=$('presets').getBoundingClientRect()
 $('menu').style.right=innerWidth-b.right+'px'
 $('menu').style.top=b.bottom+6+'px'
 $('menu').hidden=!$('menu').hidden
})
document.addEventListener('click',e=>{if(!$('presets').contains(e.target))$('menu').hidden=true})
$('file').onchange=async e=>{
 try{
 const next=parse(await e.target.files[0].text())
 remember()
 replace(next)
 toast('已应用参数')
 }catch(err){toast(err.message)}
 e.target.value=''
}
document.onkeydown=e=>{
 if($('modal').open||e.target.matches('input,select,textarea'))return
 const key=e.key.toLowerCase()
 if(e.metaKey||e.ctrlKey){
 if(key==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 return
 }
 if(key==='escape'){finish();$('menu').hidden=true;document.body.classList.remove('cinema')}
 const id={' ':'play',arrowleft:'prev',arrowright:'next',l:'repeat',f:'full',g:'safe',m:'volume',s:'snap',c:'compare','?':'help'}[key]
 if(id){e.preventDefault();$(id).click()}
}
async function encode(){
 let cancelled=false,mux
 const cancel=()=>{cancelled=true}
 const msg=dialog('正在导出 MP4','正在准备编码器','取消',cancel)
 $('modal').oncancel=e=>{e.preventDefault();cancel()}
 const progress=document.createElement('progress')
 progress.max=frames
 msg.after(progress)
 try{
 const {Output,BufferTarget,Mp4OutputFormat,CanvasSource,AudioBufferSource}=await import(P.codec)
 mux=new Output({target:new BufferTarget(),format:new Mp4OutputFormat({fastStart:'in-memory'})})
 const video=new CanvasSource(current.node,{codec:'avc',bitrate:12000000,keyFrameInterval:2})
 mux.addVideoTrack(video,{frameRate:fps})
 const sound=buffer&&new AudioBufferSource({codec:'aac',bitrate:256000})
 if(sound)mux.addAudioTrack(sound)
 if(D.credit)mux.setMetadataTags({title:D.title,comment:D.credit})
 await mux.start()
 let audioError
 const done=sound?.add(buffer).then(()=>sound.close()).catch(e=>audioError=e)
 for(let i=0;i<frames;i++){
 if(audioError)throw audioError
 if(cancelled){await mux.cancel();return}
 render(current,i,values)
 await video.add(i/fps,1/fps)
 if(i%5===0){
 progress.value=i+1
 msg.textContent=(i+1)+' / '+frames+' 帧'
 await new Promise(resolve=>setTimeout(resolve,0))
 }
 }
 video.close()
 await done
 if(audioError)throw audioError
 await mux.finalize()
 if(!cancelled)download(new Blob([mux.target.buffer],{type:'video/mp4'}),'成片.mp4')
 }catch(err){
 console.error(err)
 await mux?.cancel().catch(()=>{})
 if(!cancelled)dialog('导出失败','请使用支持 H.264 和 AAC 编码的桌面 Chrome，或下载参数交给 Codex 渲染。\n'+err.message,'下载参数',savePreset)
 return
 }finally{
 $('modal').oncancel=null
 if(cancelled||progress.isConnected)$('modal').close()
 paint()
 }
}
if(dom){$('out').textContent='导出参数';click('out',savePreset)}
else click('out',()=>dialog('导出视频',width+' × '+height+'　·　'+fps+' FPS　·　'+(frames/fps).toFixed(2)+' 秒\nMP4 / H.264'+(buffer?' + AAC 原音轨':' 无音轨')+'\n导出完整时间轴，预览倍速和参考线仅用于调试。','开始导出',encode))
seek(frame)
status(false)
fit()
timeline()
$('loading').hidden=true
$('app').inert=false
window.motionTweaker={ready:true,seek,state:()=>copy(preset()),frame:()=>frame}
})().catch(err=>{
 console.error(err)
 document.getElementById('loading').textContent='加载失败 · '+err.message
})
