// Legge una schermata del gestionale nel browser (Tesseract.js) e restituisce una riga per cliente.
// La foto non viene mai inviata: librerie e dizionario stanno nella cartella ocr/ di questo sito.
const Foto=(()=>{
const RIGA=/\d{2}\/\d{2}\/\d{4}|3\d{8,9}/;
let wk,onp=()=>{};
const worker=()=>wk??=Tesseract.createWorker('ita',1,{workerPath:'ocr/worker.min.js',corePath:'ocr',langPath:'ocr',workerBlobURL:false,logger:m=>onp(m)}).catch(e=>{wk=null;throw e});
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
// Porta ogni sfondo (verde, giallo, riga selezionata) a bianco e toglie le linee della griglia
function pulisci(src){
 const W=src.width,H=src.height,im=src.getContext('2d').getImageData(0,0,W,H),p=im.data,g=new Uint8Array(W*H),o=new Uint8Array(W*H);
 for(let i=0;i<g.length;i++)g[i]=.3*p[i*4]+.59*p[i*4+1]+.11*p[i*4+2];
 const k=Math.max(1,W/1900),rx=Math.round(18*k),ry=Math.round(3*k),sx=Math.max(1,Math.round(2*k)),sy=Math.max(1,Math.round(k)),h=new Uint16Array(256);
 for(let y=0;y<H;y++)for(let bx=0;bx<W;bx+=4){let n=0;h.fill(0);
  for(let yy=Math.max(0,y-ry);yy<=Math.min(H-1,y+ry);yy+=sy)for(let xx=Math.max(0,bx-rx);xx<=Math.min(W-1,bx+rx);xx+=sx){h[g[yy*W+xx]]++;n++}
  let c=0,m=0;while((c+=h[m])<n*.6)m++;m=Math.max(m,40);
  for(let x=bx;x<Math.min(W,bx+4);x++)o[y*W+x]=Math.min(255,g[y*W+x]*255/m)}
 const L=Math.round(45*k),V=Math.round(20*k),del=[];
 for(let y=0;y<H;y++)for(let x=0,s=0;x<=W;x++)if(x===W||o[y*W+x]>225){if(x-s>L)for(let i=s;i<x;i++)del.push(y*W+i);s=x+1}
 for(let x=0;x<W;x++)for(let y=0,s=0;y<=H;y++)if(y===H||o[y*W+x]>225){if(y-s>V)for(let i=s;i<y;i++)del.push(i*W+x);s=y+1}
 for(const i of del)o[i]=255;
 for(let i=0;i<g.length;i++){p[i*4]=p[i*4+1]=p[i*4+2]=o[i];p[i*4+3]=255}
 const c=canvas(W,H);c.getContext('2d').putImageData(im,0,0);return c}
function ritaglia(c,x,y,w,h,f,bordo=0){const o=canvas(Math.round(w*f)+2*bordo,Math.round(h*f)+2*bordo),q=o.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,o.width,o.height);q.imageSmoothingQuality='high';q.drawImage(c,x,y,w,h,bordo,bordo,w*f,h*f);return o}
const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]||0;
async function leggi(file,passo){
 const bm=await createImageBitmap(file,{imageOrientation:'from-image'}),src=canvas(bm.width,bm.height),q=src.getContext('2d',{willReadFrequently:true});
 q.fillStyle='#fff';q.fillRect(0,0,src.width,src.height);q.drawImage(bm,0,0);
 onp=m=>passo(m.status==='recognizing text'?'Leggo la foto: '+Math.round(m.progress*100)+'%':'Preparo la lettura…');
 passo('Preparo la lettura…');const w=await worker(),pul=pulisci(src),f=Math.max(1,Math.min(4,7600/src.width));
 await w.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1',tessedit_char_whitelist:''});
 const r=await w.recognize(ritaglia(pul,0,0,src.width,src.height,f),{},{blocks:true});
 const P=r.data.blocks.flatMap(b=>b.paragraphs).flatMap(p=>p.lines).flatMap(l=>l.words).map(x=>({t:x.text.replace(/[\\|~_{}<>«»"“”]/g,'').trim(),c:x.confidence,x0:x.bbox.x0/f,x1:x.bbox.x1/f,y0:x.bbox.y0/f,y1:x.bbox.y1/f})).filter(x=>x.t);
 if(!P.length)return[];
 const alt=med(P.map(x=>x.y1-x.y0)),R=[];
 for(const x of P.sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1))){const y=(x.y0+x.y1)/2,l=R.at(-1);if(l&&Math.abs(y-l.y)<alt*.75){l.w.push(x);l.y=(l.y*(l.w.length-1)+y)/l.w.length}else R.push({y,w:[x]})}
 const celle=l=>{const C=[];for(const x of l.w.sort((a,b)=>a.x0-b.x0)){if(/^[|=\[\]_—]+$/.test(x.t))continue;const u=C.at(-1);if(u&&x.x0-u.x1<alt*1.1){u.t+=' '+x.t;u.x1=x.x1;u.w.push(x)}else C.push({t:x.t,x0:x.x0,x1:x.x1,w:[x]})}return C};
 let col=null,ti=-1;
 R.some((l,i)=>{const C=celle(l),n=C.map(c=>chiave(c.t));if(new Set(n.filter(Boolean)).size>=3&&!RIGA.test(C.map(c=>c.t).join(' '))){col=C.map((c,j)=>({k:n[j],x:c.x0}));ti=i;return true}});
 const pre=R.slice(ti+1).filter(l=>{const t=l.w.map(x=>x.t).join(' ');return RIGA.test(t)||/\d{6,}/.test(t)||l.w.length>3&&/\d/.test(t)}),out=[],passi=pre.map((a,i)=>i?a.y-pre[i-1].y:0).slice(1).filter(d=>d<alt*5),pas=med(passi)||alt*2;
 onp=()=>{};let n=0;
 for(const l of pre){passo(`Ricontrollo i numeri: ${++n} di ${pre.length}`);
  const v={},conf={};let righe;
  if(col)for(const x of l.w.sort((a,b)=>a.x0-b.x0)){if(/^[|\[\]_—]+$/.test(x.t))continue;const c=col.filter(c=>c.x<=x.x0+alt*.6).at(-1);if(c?.k){v[c.k]=((v[c.k]||'')+' '+x.t).trim();conf[c.k]=Math.min(conf[c.k]??100,x.c)}}
  else righe=celle(l).map(c=>c.t).join('\t');
  const y=Math.max(0,l.y-pas/2),h=Math.min(src.height-y,pas);
  // seconda lettura del solo telefono, con le sole cifre ammesse e un altro ingrandimento
  const tw=l.w.filter(x=>/\d{6,}/.test(x.t)&&(!col||col.filter(c=>c.x<=x.x0+alt*.6).at(-1)?.k==='tel')),a=col?.find(c=>c.k==='tel');
  let tel2='',forse='';const tx=a?a.x-3:tw[0]?.x0-3;
  if(tx>=0){const nx=a?col.find(c=>c.x>a.x+1)?.x??src.width:tw[0].x1+4;
   await w.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789;'});
   // si rilegge a più ingrandimenti: vale solo se almeno 3 letture danno lo stesso cellulare e nessuna un altro
   const voti={},vota=t=>{const m=/(?<!\d)(?:39)?(3\d{9})(?!\d)/.exec(t);if(m)voti[m[1]]=(voti[m[1]]||0)+1};
   vota(a?v.tel||'':tw[0].t);
   for(const z of[1.25,.75,1,.6,1.5])vota((await w.recognize(ritaglia(pul,tx,y,Math.min(nx-2,src.width)-tx,h,Math.max(1,f*z),12))).data.text);
   const cl=Object.entries(voti).sort((a,b)=>b[1]-a[1]);if(cl.length===1&&cl[0][1]>2)tel2=cl[0][0];else forse=cl[0]?.[0]||'';}
  out.push({v,conf,righe,tel2,forse,foto:ritaglia(src,0,y,src.width,h,1).toDataURL('image/png')})}
 return out}
// quale dato contiene una colonna, dal suo titolo
function chiave(t){for(const[k,re]of[['tel',/recap|telef|cell|contatt/i],['data',/obiett|appunt|^data/i],['ora',/^ora|orari|fascia/i],['gest',/operator|gestor|provider/i],['cognome',/cogn/i],['nome',/^nome|nominat|client|intest/i],['civ',/civico/i],['ind',/indir/i],['citta',/locali|comune|citt/i]])if(re.test(t))return k;return''}
return{leggi}})();
