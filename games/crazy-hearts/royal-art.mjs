/* Shared HBLE card artwork. Numbered cards are native-resolution typography
   and exactly counted suit pips; court cards retain the approved portraits. */
const suits={S:0,H:1,C:2,D:3},glyph={S:'♠',H:'♥',C:'♣',D:'♦'};
const pair=(ys)=>ys.flatMap(y=>[[24,y],[76,y]]);
export const NUMBER_LAYOUTS={
 2:[[50,24],[50,76]],
 3:[[50,15],[50,50],[50,85]],
 4:pair([19,81]),
 5:[...pair([19,81]),[50,50]],
 6:pair([14,50,86]),
 7:[...pair([14,50,86]),[50,32]],
 8:[...pair([14,50,86]),[50,32],[50,68]],
 9:[...pair([9,36,64,91]),[50,50]],
 10:[...pair([9,36,64,91]),[50,23],[50,77]]
};
function element(name,cls,text){
 const el=document.createElement(name);el.className=cls;if(text!==undefined)el.textContent=text;return el;
}
function numberFace(el,c,rank,name){
 el.classList.add('royal-number-card','suit-'+c.s.toLowerCase());
 el.dataset.cardLabel=name;el.dataset.rank=c.r;
 const root=element('span','royal-number-face');root.setAttribute('aria-hidden','true');
 const corner=(cls)=>{
  const node=element('span','royal-index '+cls);
  node.append(element('b','royal-index-rank',rank),element('span','royal-index-suit',glyph[c.s]+'\uFE0E'));
  return node;
 };
 const pips=element('span','royal-pips');
 for(const [x,y] of NUMBER_LAYOUTS[c.r]){
  const pip=element('span','royal-pip',glyph[c.s]+'\uFE0E');
  pip.style.setProperty('--pip-x',x+'%');pip.style.setProperty('--pip-y',y+'%');
  if(y>50)pip.classList.add('pip-inverted');
  pips.append(pip);
 }
 const upper=corner('royal-index-top'),lower=corner('royal-index-bottom');
 root.append(element('span','royal-frame'),pips,upper,lower,
   element('span','royal-ornament royal-ornament-top','✧'),element('span','royal-ornament royal-ornament-bottom','✧'));
 el.replaceChildren(root);
 return el;
}
export function applyRoyalCard(el,c){
 const row=c.s==='J'?4:suits[c.s],col=c.s==='J'?(c.r===16?1:0):14-c.r;
 if(!Number.isInteger(row)||!Number.isInteger(col)||col<0||col>12)return el;
 const rank=({11:'J',12:'Q',13:'K',14:'A'})[c.r]||String(c.r);
 const name=c.s==='J'?(c.r===16?'Big Joker':'Little Joker'):rank+glyph[c.s];
 el.setAttribute('aria-label',name);el.dataset.royalKey=c.s+':'+c.r;
 if(c.s!=='J'&&NUMBER_LAYOUTS[c.r])return numberFace(el,c,rank,name);
 el.classList.add('royal-card-art','royal-portrait-card');el.dataset.cardLabel=c.s==='J'?(c.r===16?'BIG':'LITTLE'):name;
 el.style.setProperty('--card-x',((col/3)*100)+'%');el.style.setProperty('--card-y',((row/4)*100)+'%');
 return el;
}
export function royalBrand(){
 const wrap=document.createElement('div');wrap.className='royal-table-brand';wrap.setAttribute('aria-hidden','true');
 const img=document.createElement('img');img.src='/HBLE%20MASTER%20CROWN%20IMAGE.png';img.alt='';
 const left=document.createElement('span');left.className='royal-star-word royal-star-left';left.textContent='CRAZY';const right=document.createElement('span');right.className='royal-star-word royal-star-right';right.textContent='HEARTS';wrap.append(left,img,right);return wrap;
}
