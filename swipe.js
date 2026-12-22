
(function(){
'use strict';
const view=document.querySelector('#view');
if(!view||!window.PointerEvent)return;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let gesture=null,motion=null,suppress=null;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function threshold(w){return Math.min(115,Math.max(58,w*.25));}
function decision(dx,velocity,width){const min=threshold(width);return Math.abs(dx)>=min||Math.abs(dx)>=Math.max(32,min*.40)&&Math.abs(velocity)>=.55&&Math.sign(dx)===Math.sign(velocity)?Math.sign(dx):0;}
function draw(card,x,y=0){card.classList.add('swipe-motion');card.style.setProperty('--swipe-x',x+'px');card.style.setProperty('--swipe-y',y+'px');card.style.setProperty('--swipe-rotation',clamp(x*.035,-13,13)+'deg');}
function clear(card){if(!card)return;delete card.dataset.swipeDirection;delete card.dataset.swipeLabel;delete card.dataset.swipeReady;card.style.removeProperty('--swipe-intensity');card.style.removeProperty('--swipe-x');card.style.removeProperty('--swipe-y');card.style.removeProperty('--swipe-rotation');card.classList.remove('swipe-motion');}
function feedback(card,x,width,ready){if(Math.abs(x)<10){delete card.dataset.swipeDirection;delete card.dataset.swipeLabel;delete card.dataset.swipeReady;return;}card.dataset.swipeDirection=x>0?'right':'left';card.dataset.swipeLabel=x>0?'✓ Gewusst':'× Nicht gewusst';card.dataset.swipeReady=String(ready);card.style.setProperty('--swipe-intensity',String(clamp(Math.abs(x)/threshold(width),.25,1)));}
function cancelMotion(){if(!motion)return null;cancelAnimationFrame(motion.frame);const m=motion;motion=null;return m;}
function settle(card,x,y=0,vx=0,vy=0){const prev=cancelMotion();if(prev&&prev.card!==card)clear(prev.card);if(reduced.matches||!card.isConnected||Math.abs(x)<.5&&Math.abs(y)<.5){clear(card);return;}const begin=performance.now(),w=19;const m={card,x,y,vx,vy,frame:0};motion=m;draw(card,x,y);function tick(now){if(motion!==m)return;if(!card.isConnected){motion=null;return;}const t=Math.max(0,(now-begin)/1000),d=Math.exp(-w*t);
m.x=(x+(vx+w*x)*t)*d;m.y=(y+(vy+w*y)*t)*d;m.vx=(vx-w*(vx+w*x)*t)*d;m.vy=(vy-w*(vy+w*y)*t)*d;
if(Math.abs(m.x)<.5&&Math.abs(m.y)<.5&&Math.abs(m.vx)<8&&Math.abs(m.vy)<8||t>.7){motion=null;clear(card);return;}draw(card,m.x,m.y);if(card.dataset.swipeDirection)feedback(card,m.x,card.offsetWidth,false);m.frame=requestAnimationFrame(tick);}m.frame=requestAnimationFrame(tick);}
function rateCard(card,dir){if(!card.isConnected)return;const mode=card.dataset.swipeMode;const right=dir>0;if(mode==='vocabulary'&&typeof rate==='function'&&tab===2&&queue[pos]!==undefined)rate(right?2:0);else if(mode==='trainer'&&typeof nextTrainer==='function'&&tab===4&&trainerQueue[trainerPos]!==undefined)nextTrainer(right);else return;
const next=view.querySelector('.swipe-card');if(!next)return;
const label=document.createElement('span');label.className='swipe-result';label.setAttribute('role','status');label.dataset.correct=String(right);label.textContent=wordSaveFailed?'Nicht gespeichert':right?'✓ Richtig gespeichert':'× Nicht gewusst';next.append(label);
setTimeout(()=>label.remove(),950);
if(!reduced.matches)settle(next,dir*-20,0,dir*160,0);
}
function getCard(e){return e.target instanceof Element?e.target.closest('.swipe-card'):null;}
function sample(g,e){const now=Number.isFinite(e.timeStamp)?e.timeStamp:performance.now();g.samples.push({x:e.clientX,t:now});while(g.samples.length>2&&g.samples[0].t<now-100)g.samples.shift();const first=g.samples[0],last=g.samples[g.samples.length-1],dt=last.t-first.t;return dt>0&&dt<=160?(last.x-first.x)/dt:0;}
function start(e){
 suppress=null;
 const card=getCard(e);if(!card||!view.contains(card)||gesture||e.isPrimary===false||e.pointerType==='mouse'&&e.button!==0)return;
 const m=cancelMotion();if(m&&m.card!==card)clear(m.card);
 const x=m&&m.card===card?m.x:0,y=m&&m.card===card?m.y:0;
 gesture={card,id:e.pointerId,x0:e.clientX,y0:e.clientY,x,y,baseX:x,baseY:y,width:card.getBoundingClientRect().width,axis:null,samples:[{x:e.clientX,t:e.timeStamp}],velocity:0};
 try{card.setPointerCapture(e.pointerId);}catch{}
}
function move(e){
 const g=gesture;if(!g||g.id!==e.pointerId)return;if(!g.card.isConnected){gesture=null;return;}
 const dx=e.clientX-g.x0,dy=e.clientY-g.y0;g.velocity=sample(g,e);
 if(!g.axis){if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(dy)*1.15)g.axis='x';else if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)*.9)g.axis='y';}
 if(g.axis!=='x')return;
 if(e.cancelable)e.preventDefault();g.x=g.baseX+dx;g.y=g.baseY+clamp(dy*.10,-18,18);
 draw(g.card,g.x,g.y);feedback(g.card,g.x,g.width,Math.abs(g.x)>=threshold(g.width));
}
function end(e,cancel=false){
 const g=gesture;if(!g||g.id!==e.pointerId)return;
 if(!cancel)move(e);
 gesture=null;
 const horizontal=g.axis==='x',dragged=!!g.axis;
 if(dragged||cancel){suppress={x:e.clientX,y:e.clientY,until:performance.now()+600};if(e.cancelable)e.preventDefault();}
 try{if(g.card.hasPointerCapture(e.pointerId))g.card.releasePointerCapture(e.pointerId);}catch{}
 if(!g.card.isConnected)return;
 const dir=horizontal&&!cancel?decision(g.x,g.velocity,g.width):0;
 if(dir){clear(g.card);rateCard(g.card,dir);}
 else if(horizontal||g.baseX||g.baseY)settle(g.card,g.x,g.y,clamp(g.velocity*1000,-1000,1000),0);
 else clear(g.card);
}
document.addEventListener('pointerdown',start,true);
document.addEventListener('pointermove',move,{capture:true,passive:false});
document.addEventListener('pointerup',e=>end(e),true);
document.addEventListener('pointercancel',e=>end(e,true),true);
document.addEventListener('lostpointercapture',e=>end(e,true),true);
document.addEventListener('click',e=>{if(suppress&&performance.now()<suppress.until&&e.detail>0&&Math.hypot(e.clientX-suppress.x,e.clientY-suppress.y)<60){suppress=null;e.preventDefault();e.stopImmediatePropagation();}},true);
view.addEventListener('keydown',e=>{const card=getCard(e);if(!card||e.repeat||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const m=cancelMotion();if(m)clear(m.card);rateCard(card,e.key==='ArrowRight'?1:-1);});
})();
