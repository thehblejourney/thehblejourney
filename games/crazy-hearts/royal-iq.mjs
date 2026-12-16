/* Crazy Hearts private Card IQ: shared estimates for solo and VIP.
   Inputs are the viewer's own hand, public trick history, scores and hand sizes.
   This is a Monte Carlo approximation, not a peek at the real opponent hands. */
import {deck, shuffle, legal, points} from './engine.mjs';
const key=c=>c.s+c.r;
export function estimateIQ(v,N=300){
 if(!v||!Array.isArray(v.history)||!Array.isArray(v.book)||!Array.isArray(v.own)||!Array.isArray(v.counts)||!Array.isArray(v.hp)||!Array.isArray(v.scores)||v.counts.length!==6||v.hp.length!==6||v.scores.length!==6||v.history.length%6||v.counts[0]!==v.own.length||!Number.isInteger(v.turn)||v.turn<0||v.turn>5)return {count:0,ha:0,qr:0};
 const known=[...v.own,...v.history.map(x=>x.card),...v.book.map(x=>x.card)],seen=new Set(known.map(key));
 const pool=deck().filter(c=>!seen.has(key(c))),voids=Array.from({length:6},()=>new Set());
 if(seen.size!==known.length||pool.length!==v.counts.slice(1).reduce((a,b)=>a+b,0))return {count:0,ha:0,qr:0};
 for(const b of [...Array.from({length:v.history.length/6},(_,i)=>v.history.slice(i*6,i*6+6)),v.book])if(b.length)for(const x of b)if(x.card.s!==b[0].card.s)voids[x.p].add(b[0].card.s);
 const opponents=[1,2,3,4,5];
 const eligibility=Object.fromEntries(['S','H','C','D'].map(s=>[s,opponents.filter(p=>!voids[p].has(s))]));
 let count=0,ha=0,qr=0;
 for(let trial=0;trial<N;trial++){
  const hands=[v.own.slice(),[],[],[],[],[]],caps=v.counts.slice(),cards=shuffle(pool).sort((a,b)=>eligibility[a.s].length-eligibility[b.s].length);
  let budget=500;
  function assign(i){if(i===cards.length)return true;if(--budget<0)return false;const c=cards[i];for(const p of shuffle(eligibility[c.s].filter(p=>caps[p]>0))){hands[p].push(c);caps[p]--;if(assign(i+1))return true;caps[p]++;hands[p].pop();if(budget<0)return false}return false}
  if(!assign(0))continue;
  let book=v.book.slice(),turn=v.turn,hp=v.hp.slice(),scores=v.scores.slice(),queen=v.queenOwner,valid=true;
  while(hands.some(h=>h.length)){const choices=legal(hands[turn],book);if(!choices.length){valid=false;break}const c=choices[Math.floor(Math.random()*choices.length)];hands[turn].splice(hands[turn].indexOf(c),1);book.push({p:turn,card:c});turn=(turn+1)%6;if(book.length===6){const w=book.filter(x=>x.card.s===book[0].card.s).reduce((a,b)=>a.card.r>b.card.r?a:b).p,n=book.reduce((a,x)=>a+points(x.card),0);hp[w]+=n;scores[w]+=n;if(book.some(x=>key(x.card)==='S12'))queen=w;book=[];turn=w;if(scores.some(x=>x>=25))break}}
  if(!valid)continue;count++;if(v.handNumber===1&&hp[0]===25)ha++;if(queen===0)qr++;
 }return {count,ha,qr}
}
export function viewerState(g,own,seat){
 if(g.phase!=='playing'||!Array.isArray(g.history)||!Array.isArray(g.handPoints)||!Array.isArray(g.counts)||!Array.isArray(g.scores))return null;
 const rel=p=>(p-seat+6)%6,rotate=a=>Array.from({length:6},(_,i)=>a[(seat+i)%6]),entries=a=>a.map(x=>({p:rel(x.p),card:x.card}));
 return {own,counts:rotate(g.counts),history:entries(g.history),book:entries(g.book),turn:rel(g.turn),hp:rotate(g.handPoints),scores:rotate(g.scores),handNumber:g.handNumber,queenOwner:g.queenOwner==null?null:rel(g.queenOwner)};
}
export function formatIQ(v,r){
 const fmt=n=>r.count?(n===0?'0 observed':Math.round(100*n/r.count)+'%'):'—';
 return {ha:v.handNumber!==1||v.hp.slice(1).some(Boolean)?'0%':fmt(r.ha),qr:v.queenOwner!==null?(v.queenOwner===0?'Taken by you':'Taken by opponent'):fmt(r.qr),note:r.count?r.count+' simulated deals · estimates from your hand and public play.':'Not enough consistent public data for an estimate.'};
}
