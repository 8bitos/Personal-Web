(() => {
'use strict';
const $=id=>document.getElementById(id);
if (/^#(projects|about|skills|experience|contact|hero)$/.test(location.hash)) {
    location.replace('portfolio.html'+location.search+location.hash);
    return;
}
const icons={
 person:'M8 3h8v9H8zM4 21v-6h16v6',
 book:'M12 6L3 4v14l9 2 9-2V4zM12 6v14',
 folder:'M2 5h8l2 3h10v12H2zM2 11h20',
 case:'M2 7h20v13H2zM8 7V3h8v4M2 12h20M12 11v4',
 mail:'M2 5h20v14H2zM2 6l10 8L22 6',
 pin:'M4 4h16v13h-5l-3 4-3-4H4zM8 10h8',
 sound:'M8 17V5l12-2v13M8 15H3v5h5zM20 14h-5v5h5z',
 tools:'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
 heart:'M2 6h3V4h5v2h4V4h5v2h3v7L12 21 2 13z',
 sun:'M7 7h10v10H7zM12 0v4m0 16v4M0 12h4m16 0h4M3 3l2 2m14 14 2 2M3 21l2-2M19 5l2-2',
 stars:'M15 2H9v3H5v4H3v7h3v4h4v2h7v-3h3v-4h-6v-3h-3V6h4z',
 cloud:'M3 17v-7h5V6h9v4h4v7z',
 rain:'M3 14V8h5V4h9v4h4v6zM6 17v4m6-3v5m6-6v4',
 snow:'M12 1v22M2 6l20 12M2 18L22 6M9 3l3 3 3-3M9 21l3-3 3 3'
};
function icon(key){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const pan=$('pan'),world=$('world'),stage=$('stage'),ctx=world.querySelector('canvas').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    const width=w/h<1.06 ? h*16/9 : Math.min(w,h*16/9);
    const focus=.5;
    world.style.width=width+'px';world.style.height=width*9/16+'px';
    pan.scrollLeft=width*focus-pan.clientWidth/2;
    $('arrows').style.display=width>w+1?'flex':'none';
}
world.style.width='0';resize();new ResizeObserver(resize).observe(stage);
for(const [key,sign] of [['left',-1],['right',1]])$(key).onclick=()=>pan.scrollBy({left:pan.clientWidth*.7*sign,behavior:reduced.matches?'instant':'smooth'});
document.querySelectorAll('.close').forEach(el=>el.onclick=()=>el.closest('dialog').close());
document.querySelectorAll('dialog').forEach(el=>el.addEventListener('click',e=>{
 const r=el.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();
}));
$('labels').onclick=()=> $('labels').setAttribute('aria-pressed',world.classList.toggle('labels'));
let msgTimer,awake=0,lamp=false;
function notice(text){
 $('notice').textContent=text;$('notice').classList.add('show');clearTimeout(msgTimer);
 msgTimer=setTimeout(()=>$('notice').classList.remove('show'),2150)
}
const audio=$('audio');let tracks=[],track=0;
function setTrack(idx){
 track=(idx+tracks.length)%tracks.length;const song=tracks[track];
 $('track').textContent=song.title;$('artist').textContent=song.artist;
 audio.src='assets/Audio/'+encodeURIComponent(song.file)
}
async function play(){try{await audio.play()}catch{$('artist').textContent='Audio unavailable. Try another track.'}}
function music(){ $('player').showModal() }
$('music').onclick=music;
$('play').onclick=()=>audio.paused?play():audio.pause();
$('next').onclick=audio.onended=()=>{setTrack(track+1);play()};
$('prev').onclick=()=>{setTrack(track-1);play()};
audio.onplay=audio.onpause=()=>{$('play').textContent=audio.paused?'Play':'Pause';$('music').setAttribute('aria-pressed',!audio.paused);draw()};
function lockAudio(val){for(const id of ['prev','play','next'])$(id).disabled=val}
lockAudio(true);
fetch('songlist.json').then(r=>r.json()).then(data=>{tracks=data;setTrack(0);lockAudio(false)}).catch(()=>$('track').textContent='Playlist unavailable');
const climate=()=>$('climate').showModal();
$('weather').onclick=climate;
const spots=[
 ['Music',29,99,42,22,music],['Skills',71,72,37,80,'portfolio.html#skills'],
 ['Weather',160,53,70,43,climate],['Playlist',126,95,22,29,music],
 ['Projects',160,96,37,29,'portfolio.html#projects'],['Contact',195,104,15,21,'portfolio.html#contact'],
 ['Lamp',209,94,18,26,()=>{lamp=!lamp;notice(lamp?'Lamp on':'Lamp off');draw()}],
 ['Experience',241,50,34,28,'portfolio.html#experience'],['About',257,78,23,21,'portfolio.html#about'],
 ['Personal',292,115,43,42,'personal.html'],['8BiTools',160,112,43,8,'8bitools/'],
 ['Games',210,151,33,17,'portfolio.html?category=games#projects'],
 ['Say hi',87,139,34,20,()=>{awake=Date.now()+2300;notice('Meow!  +1 friendship');draw();setTimeout(draw,2350)}]
];
for(const [name,x,y,w,h,action] of spots){
 const link=typeof action==='string',el=document.createElement(link?'a':'button');
 if(link)el.href=action;else el.onclick=action;
 el.className='spot'+(x<45?' left':x>270?' right':'');
 el.style.cssText='left:'+x/3.2+'%;top:'+y/1.8+'%;width:'+w/3.2+'%;height:'+h/1.8+'%';
 el.innerHTML='<i aria-hidden="true"></i><span>'+name+'</span>';el.setAttribute('aria-label',name);
 $('objects').append(el);
}
// Keep text inside the visible camera area, including when swiping.
function placeLabels(){
 const view=pan.getBoundingClientRect();
 for(const el of $('objects').children){
  const box=el.getBoundingClientRect(),center=box.left+box.width/2;
  const label=el.lastElementChild,half=label.offsetWidth/2+4;
  label.style.visibility=center<view.left||center>view.right?'hidden':'visible';
  label.style.translate=Math.round(Math.max(view.left+half,Math.min(view.right-half,center))-center)+'px 0';
 }
}
pan.addEventListener('scroll',placeLabels,{passive:true});
new ResizeObserver(placeLabels).observe(world);
placeLabels();
const home={lat:-8.11,lon:115.09,name:'Singaraja',tz:'Asia/Makassar',bali:true};
let place=home,weather=null,request=0,mode='auto',state={},status='',updated=0;
const two=n=>String(n).padStart(2,'0');
function weatherType(code){
 if([71,73,75,77,85,86].includes(code))return 'snow';
 if(code>=51)return 'rain';
 if(code>=2)return 'cloud';
 return 'sun'
}
function seasonAt(month){
 if(place.bali)return month>=11||month<=4?'Wet season':'Dry season';
 if(Math.abs(place.lat)<23.5){
  const mm=weather?.daily?.precipitation_sum.slice(0,-1).filter(Number.isFinite);
  return mm?.length>=25?(mm.reduce((a,b)=>a+b,0)>=150?'Wet spell':'Dry spell'):'Tropics';
 }
 return ['Winter','Spring','Summer','Autumn'][(Math.floor(month%12/3)+(place.lat<0?2:0))%4]
}
function clock(){
 const now=new Date(),tz=weather?.timezone||place.tz;
 const local=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:tz,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
 if(updated&&Date.now()-updated>3600000){weather=null;updated=0;status='Weather expired. Using the local clock.'}
 const hh=+local.hour+local.minute/60,day=weather?.daily;
 const hours=(t,f)=>t?Number(t.slice(11,13))+Number(t.slice(14,16))/60:f;
 const rise=hours(day?.sunrise.at(-1),6),set=hours(day?.sunset.at(-1),18);
 const polar=weather&&!day?.sunrise.at(-1);
 const phase=polar?(weather.current.is_day?'day':'night'):hh<rise-.48||hh>set+.5?'night':Math.abs(hh-set)<.75||Math.abs(hh-rise)<.7?'dusk':'day';
 let season=seasonAt(+local.month),type=weatherType(weather?.current.weather_code||0);
 let light=phase;
 if(mode!=='auto'){
   type=['stars','dusk'].includes(mode)?'sun':mode;
   light=mode==='stars'?'night':mode==='dusk'?'dusk':'day';
   season=({snow:'Winter',sun:'Dry season',rain:'Wet season'})[mode]||season
 }
 state={light,type,season,hh};
 $('time').textContent=two(local.hour)+':'+two(local.minute);
 $('location').textContent=place.name;
 $('season').textContent=season;
 $('skyIcon').innerHTML=icon(type==='sun'&&light==='night'?'stars':type);
 const desc=({snow:'Snow',sun:'Clear',rain:'Rain',cloud:weather?.current.weather_code>=45?'Fog':'Cloudy'})[type];
 $('conditions').textContent=mode!=='auto'?'Preview':weather?Math.round(weather.current.temperature_2m)+'°C · '+desc:'Clock only';
 $('details').textContent=[place.name,$('time').textContent,season,mode!=='auto'?'Preview':$('conditions').textContent].join(' • ');
 $('source').textContent=status+(weather?' · '+weather.current.time.slice(11,16)+' · Sunrise '+(day.sunrise.at(-1)?.slice(11,16)||'—')+' · Sunset '+(day.sunset.at(-1)?.slice(11,16)||'—'):'');
 draw()
}
async function refresh(){
 const id=++request,ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),9000);
 status='Checking weather…';clock();
 try{
  const params=new URLSearchParams({latitude:place.lat,longitude:place.lon,current:'temperature_2m,weather_code,is_day',daily:'sunrise,sunset,precipitation_sum',timezone:'auto',forecast_days:1,past_days:place.bali?0:30});
  const res=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{cache:'no-store',signal:ctrl.signal,referrerPolicy:'no-referrer'});
  if(!res.ok)throw Error();
  const data=await res.json();
  if(id!==request)return;
  if(!Number.isFinite(data.current?.temperature_2m)||!Number.isFinite(data.current.weather_code)||!data.daily?.sunrise||!data.daily.sunset||!data.daily.precipitation_sum)throw Error();
  new Intl.DateTimeFormat('en',{timeZone:data.timezone});
  if(Math.abs(new Date(data.current.time+'Z').getTime()-Date.now()-data.utc_offset_seconds*1000)>3600000)throw Error('Stale weather');
  weather=data;updated=Date.now();status='Open-Meteo';
 }catch{
  if(id===request)status=weather?'Last weather update':'Weather unavailable. Using local time and seasonal colours.';
 }finally{clearTimeout(timer);if(id===request)clock()}
}
let geoRequest=0;
function choose(next){place=next;weather=null;updated=0;mode=$('mode').value='auto';refresh()}
$('bali').onclick=()=>{geoRequest++;choose(home)};
$('local').onclick=()=>{
 const token=++geoRequest;
 const fail=()=>{if(token===geoRequest){status='Location unavailable. Keeping '+place.name+'.';clock()}};
 if(!navigator.geolocation)return fail();
 status='Waiting for location permission…';clock();
 navigator.geolocation.getCurrentPosition(p=>{
  if(token!==geoRequest)return;
  const lat=+p.coords.latitude.toFixed(1),lon=+p.coords.longitude.toFixed(1);
  choose({lat,lon,name:'Local',tz:Intl.DateTimeFormat().resolvedOptions().timeZone,bali:lat>=-9&&lat<=-8&&lon>=114.4&&lon<=115.8})
 },fail,{enableHighAccuracy:false,timeout:12000,maximumAge:1800000})
};
$('mode').onchange=e=>{mode=e.target.value;clock();$('climate').close()};

// Camera units are 960 × 540. The backdrop is a 2x Cycles render;
// each animated region was rendered in Blender at 1280 × 720.
const clips=[
 {name:'left',x:365,y:164,w:130,h:193},
 {name:'right',x:788,y:164,w:130,h:193},
 {name:'cat',x:260,y:496,w:164,h:98}
];
let seconds=0, last=0, raf=0, paused=reduced.matches, visible=true;
const motion=$('motion');
function updateControl(){
 motion.innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="M7 4l12 8-12 8z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 4v16M16 4v16" stroke-width="4"/></svg>';
 motion.title=paused?'Play animation':'Pause animation';
 motion.setAttribute('aria-label',motion.title);
 document.body.classList.toggle('still',paused);
}
function schedule(){
 cancelAnimationFrame(raf);last=0;
 if(!paused&&visible&&!document.hidden)raf=requestAnimationFrame(animate);
}
function animate(now){
 if(!last)last=now;
 const elapsed=now-last;
 if(elapsed>=1000/30-1){
  seconds+=Math.min(elapsed,100)/1000;last=now;draw();
 }
 raf=requestAnimationFrame(animate)
}
function loadClips(){
 for(const part of clips){
  if(part.img)continue;
  const img=part.img=new Image();
  img.onload=()=>{part.ready=true;draw()};
  img.src='assets/room/'+part.name+'-loop.webp';
 }
}
function togglePause(stop){
 paused=stop;updateControl();if(!paused)loadClips();schedule();draw()
}
motion.onclick=()=>togglePause(!paused);
reduced.addEventListener('change',e=>togglePause(e.matches));
document.addEventListener('visibilitychange',schedule);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(world);
function paintClips(){
 const frame=Math.floor(seconds*12)%60;
 for(const {img,x,y,w,h,ready} of clips){
  if(!ready)continue;
  ctx.drawImage(img,frame%10*w,Math.floor(frame/10)*h,w,h,x,y,w,h)
 }
}
function glow(x,y,r,color){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
 ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=g;
 ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function orb(x,y,r,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
}
function wash(c){ctx.fillStyle=c;ctx.fillRect(0,0,960,540)}
function outside(t,night,dusk,kind){
 ctx.save();
 ctx.beginPath();ctx.moveTo(350,78);ctx.lineTo(609,78);ctx.lineTo(636,174);
 ctx.lineTo(605,231);ctx.lineTo(355,231);ctx.lineTo(324,174);ctx.closePath();ctx.clip();
 const sky=ctx.createLinearGradient(0,78,0,226);
 const colors=night?['#08143dec','#1b2860bc','#122448aa']:dusk?['#7042929a','#ff874693','#ffc05f33']:
  kind==='sun'?['#328ace36','#ffde9b16','#fff3c811']:['#40648675','#7e92aa57','#9bb6cb29'];
 colors.forEach((c,i)=>sky.addColorStop(i/2,c));wash(sky);
 if(kind==='sun'){
  if(night){
   for(let i=1;i<48;i++)orb(364+i*37%229,81+i*23%61,.33+i%3*.17,'rgba(255,246,210,'+(.55+.39*Math.sin(t*1.7+i))+')');
   glow(542,105,27,'#9bb6ff82');orb(542,105,8,'#fff8df');orb(545,102,7,'#26365b');
   for(const x of [372,378,396,564,568,589])orb(x,213+Math.sin(x)*5,1.1,'#ffc476');
  }else{
   glow(dusk?465:519,dusk?151:100,72,dusk?'#ffb755aa':'#fffada57');
   // A small flock crosses the sky before turning back off-camera.
   const drift=(t*22)%540;
   ctx.strokeStyle='#3c3449bd';ctx.lineWidth=1.15;
   for(let i=0;i<3;i++){
    const x=310+drift-i*16,y=122-i*6+Math.sin(t*1.8+i)*2;
    const wing=3*Math.sin(t*7+i);
    ctx.beginPath();ctx.moveTo(x-4,y-wing);ctx.quadraticCurveTo(x-2,y-1,x,y);
    ctx.quadraticCurveTo(x+2,y-1,x+4,y-wing);ctx.stroke()
   }
  }
 }
 if(kind==='rain'||kind==='snow'){
  const snow=kind==='snow';
  ctx.lineWidth=.88;ctx.strokeStyle=night?'#cbdcff75':'#f2fbffb3';ctx.beginPath();
  for(let i=0;i<(snow?80:156);i++){
   const y=(i*89+t*(snow?17+i%17:162+i%91))%178;
   const x=312+(i*53+400+(snow?6*Math.sin(t+i):-y*.18))%346;
   if(snow){ctx.moveTo(x+1,y+65);ctx.arc(x,y+65,.6+i%3*.32,0,Math.PI*2)}
   else{ctx.moveTo(x,y+65);ctx.lineTo(x-1.7,y+72+i%5)}
  }
  ctx.stroke()
 }
 if(kind==='cloud'||kind==='rain'){
  for(let i=0;i<4;i++)glow(295+((t*7+i*127)%480),89+i*9,89,night?'#c9d5ed10':'#e8f2ff47')
 }
 ctx.restore()
}
function steam(t){
 ctx.save();ctx.lineCap='round';
 for(let j=0;j<3;j++){
  const phase=(t*.43+j/3)%1;
  const y=417-42*phase,x=700+Math.sin(phase*7+j)*4;
  ctx.strokeStyle='rgba(255,241,214,'+.48*Math.sin(phase*Math.PI)+')';
  ctx.lineWidth=1.3+phase*2.4;
  ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+8,y-6,x-7,y-9,x+2,y-16);ctx.stroke()
 }
 ctx.restore()
}
function draw(){
 if(!state.light)return;
 const t=seconds,night=state.light==='night',dusk=state.light==='dusk',rain=state.type==='rain';
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,1280,720);paintClips();
 ctx.setTransform(4/3,0,0,4/3,0,0);
 if(['Winter','Wet season','Wet spell'].includes(state.season))wash('#4272bb0e');
 else if(state.season==='Spring')wash('#b1ef9620');
 else wash('#ea952711');
 if(night)wash('#10123d95');else if(dusk)wash('#af3e302a');else if(rain||state.type==='cloud')wash('#2c385726');
 outside(t,night,dusk,state.type);
 const pulse=.5+.5*Math.sin(t*2.6);
 if(night||dusk){
  glow(87,134,123,'#ff953292');glow(88,135,32,'#ffcc76cf');
  glow(479,280,84,'#5beaff65');glow(582,306,28,'#66e3ac68')
 }
 if(lamp){
  const cone=ctx.createLinearGradient(579,265,566,338);
  cone.addColorStop(0,'#ffdf7070');cone.addColorStop(1,'#ffa83b00');
  ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=cone;ctx.beginPath();
  ctx.moveTo(570,258);ctx.lineTo(600,269);ctx.lineTo(608,345);ctx.lineTo(509,333);ctx.fill();ctx.restore();
  glow(582,266,53,'#ffc669c9');glow(564,321,65,'#ffb44d68')
 }
 // Screen activity and the record react to playback.
 glow(480,280,55,'rgba(72,231,255,'+(.13+.068*pulse)+')');
 orb(516,315,1.7,pulse>.34?'#a7ffb3':'#4f995a');
 const playing=!audio.paused;
 if(playing){
  const a=audio.currentTime*3.5;
  ctx.save();ctx.translate(86,305);ctx.scale(1,.18);ctx.rotate(a);
  ctx.fillStyle='#e5be8f';ctx.fillRect(6,0,19,2);ctx.restore();
  for(let i=0;i<18;i++){
   const h=2+Math.abs(8*Math.sin(t*5+i*.7)*Math.sin(t*3+i));
   ctx.fillStyle='#dafff1';ctx.fillRect(444+i*4,303-h,2,h)
  }
 }
 steam(t);
 if(awake>Date.now()){
  const p=1-(awake-Date.now())/2300;
  ctx.save();ctx.globalAlpha=Math.min(1,5*p,5-5*p);ctx.font='bold 23px sans-serif';
  ctx.fillStyle='#f84c60';ctx.strokeStyle='#fff2c4';ctx.lineWidth=3;
  const y=386-26*p;ctx.strokeText('♥',275,y);ctx.fillText('♥',275,y);ctx.restore()
 }
 if(!rain&&state.type==='sun'){
  for(let i=0;i<26;i++){
   const alpha=.45*Math.pow(Math.sin(i+t*.55),2);
   orb(291+(i*31+t*3)%351,330-(i*71+t*5)%215,.45+i%3*.22,'rgba(255,236,186,'+alpha+')')
  }
 }
}
updateControl();
if(!paused)loadClips();
schedule();


refresh();
setInterval(()=>{if(!document.hidden)clock()},15000);
setInterval(()=>{if(!document.hidden)refresh()},15*60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(Date.now()-updated>900000)refresh();else clock()}});
})();
