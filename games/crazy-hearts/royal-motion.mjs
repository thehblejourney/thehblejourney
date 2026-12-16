/* Shared seat-to-felt movement. Viewport coordinates are converted to the
   table's local axes, including when the landscape shell rotates on a phone. */
export function royalCardKey(card){return card.s+':'+card.r}
export function localDelta(dx,dy,matrix){
 const {a,b,c,d}=matrix,det=a*d-b*c;
 return Math.abs(det)<1e-8?{x:dx,y:dy}:{x:(d*dx-c*dy)/det,y:(a*dy-b*dx)/det};
}
export function slideRoyalCard(target,origin,delay=0){
 if(!origin||!target?.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const face=target.querySelector('.card')||target,to=face.getBoundingClientRect();
 if(!to.width||!to.height||!origin.width||!origin.height)return;
 const dx=origin.left+origin.width/2-to.left-to.width/2,dy=origin.top+origin.height/2-to.top-to.height/2;
 const shell=target.closest('.royal-view'),tr=shell?getComputedStyle(shell).transform:'none';
 let delta={x:dx,y:dy};
 if(tr!=='none'&&typeof DOMMatrixReadOnly!=='undefined')delta=localDelta(dx,dy,new DOMMatrixReadOnly(tr));
 target.classList.add('sliding');
 const animation=target.animate([
  {transform:'translate(-50%,-50%) translate('+delta.x+'px,'+delta.y+'px)',filter:'drop-shadow(0 8px 8px #0008)'},
  {transform:'translate(-50%,-50%) translate(0px,0px)',filter:'drop-shadow(0 1px 2px #0003)'}
 ],{duration:630,delay,easing:'cubic-bezier(.17,.7,.25,1)',fill:'backwards'});
 animation.onfinish=animation.oncancel=()=>target.classList.remove('sliding');
 return animation;
}
export function syncRoyalBook(container,played,relative,makeCard,playerLabel,originFor){
 const keys=new Set(played.map(x=>x.p+':'+royalCardKey(x.card)));
 for(const child of [...container.children])if(!keys.has(child.dataset.cardKey))child.remove();
 const present=new Map([...container.children].map(el=>[el.dataset.cardKey,el]));
 let arrival=0;
 for(const x of played){
  const key=x.p+':'+royalCardKey(x.card),pos=relative(x.p);
  let d=present.get(key);
  if(d){d.dataset.player=pos;continue}
  const from=originFor?.(pos,x);
  d=document.createElement('div');d.className='played';d.dataset.player=pos;d.dataset.cardKey=key;
  const tag=document.createElement('span');tag.className='tag';tag.textContent=playerLabel(x.p);tag.title=tag.textContent;
  d.append(makeCard(x.card),tag);container.append(d);
  if(from)slideRoyalCard(d,from,arrival++*85);
 }
}
