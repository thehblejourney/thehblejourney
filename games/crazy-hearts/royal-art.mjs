/* Shared card artwork: cropped from Bleezy's approved full HBLE deck. */
const suits={S:0,H:1,C:2,D:3},glyph={S:'♠',H:'♥',C:'♣',D:'♦'};
export function applyRoyalCard(el,c){
 const row=c.s==='J'?4:suits[c.s],col=c.s==='J'?(c.r===16?1:0):14-c.r;
 if(!Number.isInteger(row)||!Number.isInteger(col)||col<0||col>12)return el;
 const rank=({11:'J',12:'Q',13:'K',14:'A'})[c.r]||String(c.r);
 const name=c.s==='J'?(c.r===16?'Big Joker':'Little Joker'):rank+glyph[c.s];
 el.classList.add('royal-card-art');el.dataset.cardLabel=c.s==='J'?(c.r===16?'BIG':'LITTLE'):name;
 el.style.setProperty('--card-x',((col/12)*100)+'%');el.style.setProperty('--card-y',((row/4)*100)+'%');
 el.setAttribute('aria-label',name);return el;
}
export function royalBrand(){
 const wrap=document.createElement('div');wrap.className='royal-table-brand';wrap.setAttribute('aria-hidden','true');
 const img=document.createElement('img');img.src='/HBLE%20MASTER%20CROWN%20IMAGE.png';img.alt='';
 const title=document.createElement('span');title.textContent='CRAZY HEARTS';wrap.append(img,title);return wrap;
}
