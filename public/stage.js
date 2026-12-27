const byId = id => document.getElementById(id);
const canvas=byId("device"),stage=byId("stage"),poster=byId("poster");
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const titles=["אוזניות קשת","שעון חכם","בקר משחק"];
let paused=reduce.matches, current=0, visible=true;
let updateModel,requestFrame;
const particles=document.querySelector(".particles");
for(let i=0;i<47;i++){
  const spark=document.createElement("i");
  const size=(.9+Math.random()*2.2)+"px";
  Object.assign(spark.style,{width:size,height:size,left:10+Math.random()*80+"%",top:15+Math.random()*76+"%",
    animationDelay:-Math.random()*10+"s",animationDuration:4+Math.random()*6+"s"});
  particles.append(spark);
}
function pause(value) {
  paused=value;
  document.body.classList.toggle("paused",value);
  byId("motion").title=value?"הפעלת תנועה":"עצירת תנועה";
  byId("motion").setAttribute("aria-label",byId("motion").title);
  requestFrame?.();
}
pause(paused);
byId("motion").onclick=()=>pause(!paused);
reduce.addEventListener("change",()=>pause(reduce.matches));

function select(id){
  current=(id+titles.length)%titles.length;
  byId("counter").textContent="0"+(current+1);
  byId("track").style.setProperty("--pos",100*current+"%");
  byId("subject").textContent=poster.alt=titles[current];
  poster.src="/assets/model"+current+".webp";
  stage.dataset.id=String(current);
  if(!paused&&!reduce.matches)stage.animate([{opacity:.45,scale:.94},{opacity:1,scale:1}],{duration:330,easing:"ease-out"});
  updateModel?.();
}
byId("nextModel").onclick=()=>select(current+1);
byId("prevModel").onclick=()=>select(current-1);
document.addEventListener("displayModel",e=>select(e.detail));
function usePoster(){
  canvas.hidden=true;poster.hidden=false;byId("dragTip").hidden=true;
  requestFrame=updateModel=null;
}
function observe(){
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    document.body.classList.toggle("outside",!visible);
    if(visible)requestFrame?.();
  });
  observer.observe(stage);
  document.addEventListener("visibilitychange",()=>requestFrame?.());
  new MutationObserver(()=>requestFrame?.()).observe(byId("panel"),{attributes:true,attributeFilter:["open"]});
}
async function start(){
  const {studio,model,poses}=await import("./models.js");
  const {scene,renderer,draw}=studio(canvas);
  const objects=[];
  let obj,spin=0,tilt=0,pointer=null,frame=0,last=0,t=0,failed=false;
  function schedule(){
    if(!failed&&!frame&&visible&&!document.hidden&&!byId("panel").open)frame=requestAnimationFrame(render);
  }
  function fallback(){failed=true;cancelAnimationFrame(frame);usePoster()}
  function render(now){
    frame=0;
    if(failed||!visible||document.hidden||byId("panel").open)return;
    const dt=Math.min(54,now-last);
    if(!paused&&pointer===null&&dt<31){schedule();return}
    last=now;
    if(!paused&&pointer===null)t+=dt/1000;
    const [x,y,z]=poses[current];
    obj.position.y=.068*Math.sin(t*1.6);
    obj.rotation.set(x+tilt+.035*Math.sin(t*.82),y+spin+.146*Math.sin(t*1.02),z+.027*Math.sin(t*1.31),"ZXY");
    try {draw()}catch{fallback();return}
    canvas.hidden=false;poster.hidden=true;byId("dragTip").hidden=false;
    if(!paused&&pointer===null)schedule();
  }
  function resize(){
    const width=Math.min(1120,Math.round(stage.clientWidth*Math.min(2,devicePixelRatio)));
    if(width>0&&canvas.width!==width)renderer.setSize(width,width,false);
    schedule();
  }
  canvas.addEventListener("webglcontextlost",fallback);
  canvas.tabIndex=0;
  canvas.setAttribute("role","group");
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    pointer={x:e.clientX,y:e.clientY,spin,tilt};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!pointer||!e.isPrimary)return;
    spin=pointer.spin+(e.clientX-pointer.x)*5/stage.clientWidth;
    tilt=Math.max(-.8,Math.min(.8,pointer.tilt+(e.clientY-pointer.y)*3/stage.clientHeight));
    schedule();
  };
  canvas.onlostpointercapture=()=>{pointer=null;schedule()};
  byId("dragTip").onclick=()=>{spin+=Math.PI/4;schedule()};
  canvas.ondblclick=()=>{tilt=spin=0;schedule()};
  canvas.onkeydown=e=>{
    if(e.key==="ArrowRight")spin+=.26;
    else if(e.key==="ArrowLeft")spin-=.26;
    else if(e.key==="Home")tilt=spin=0;
    else return;
    e.preventDefault();schedule();
  };
  requestFrame=schedule;
  updateModel=()=>{
    if(obj)scene.remove(obj);
    obj=objects[current]??=model(current);
    canvas.setAttribute("aria-label",titles[current]+". גררו או השתמשו בחיצים לסיבוב, מקש Home לאיפוס");
    scene.add(obj);spin=tilt=t=0;
    schedule();
  };
  new ResizeObserver(resize).observe(stage);
  resize();updateModel();
}
observe();
if(navigator.connection?.saveData){
  stage.addEventListener("click",()=>start().catch(usePoster),{once:true});
}else start().catch(usePoster);

// Short filtered noise bursts only after the visitor explicitly enables sound.
const audio=byId("audio");
let ctx,noise,sounds=false;
function effect(long=false){
  if(!sounds||!ctx||!noise)return;
  const now=ctx.currentTime,len=long ? .23 : .075;
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  source.buffer=noise;filter.type="bandpass";filter.Q.value=1.25;
  filter.frequency.setValueAtTime(long?520:2000,now);
  filter.frequency.exponentialRampToValueAtTime(long?2700:660,now+len);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.115,now+len*.2);
  gain.gain.exponentialRampToValueAtTime(.0001,now+len);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);source.stop(now+len);
}
audio.onclick=()=>{
  try{
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      noise=ctx.createBuffer(1,Math.ceil(.28*ctx.sampleRate),ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    sounds=!sounds;
    audio.setAttribute("aria-pressed",String(sounds));
    audio.title=sounds?"השתקת צלילים":"הפעלת צלילים";
    if(sounds){ctx.resume();effect(true)}
    else ctx.suspend();
  }catch{audio.hidden=true}
};
document.addEventListener("click",event=>{
  const control=event.target.closest("button,a");
  if(control&&control!==audio)effect(!!control.closest(".carousel,.guides"));
});

