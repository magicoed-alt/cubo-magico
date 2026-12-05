// Autocorreção: (A) o mágico vira o cubo na mão no meio da solução; (B) ele usa o sentido contrário
// em esquerda/baixo/trás; (C) giro sem querer da direita logo depois do "cima frente".
const Cube = require('../CuboMagico/cube.txt'); const E = require('../CuboMagico/engine.txt'); const {encode} = require('./giisim.js');
const VEC = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const same=(a,b)=>a[0]==b[0]&&a[1]==b[1]&&a[2]==b[2]; const neg=a=>a.map(x=>-x);
const R = n => Math.floor(Math.random()*n);
let T=1e6, fails=0; const ok=(c,m)=>{ if(!c){fails++; console.log('FALHA',m); console.log(E.logText().split('\n').slice(-8).join('\n'));} };
let phys=new Cube.CC(); const falas=[]; let acoes=[];
function handle(a){ for (const x of JSON.parse(a)) { if (x.type==='speak') falas.push(x.text); else acoes.push(x); } }
function turn(m){ phys=Cube.applyMove(phys,m); T+=300; handle(E.feed(0,encode(phys,m),T)); handle(E.tick(T)); }
function wait(ms){ const e=T+ms; while(T<e){ T+=200; handle(E.tick(T)); } }
const ui=()=>JSON.parse(E.ui());
const NOMES=['top','right','front','bottom','left','back'], DIR={forward:0,double:1,reverse:2};
E.config({optimizeMs:100, language:'en', faceNames:NOMES, wordCW:'forward', wordHalf:'double', wordCCW:'reverse', invertLeft:true, invertBottom:true, invertBack:true});
handle(E.feed(0,encode(phys,-1),T));
function novaOrient(){ let top=R(6), right; do { right=R(6);} while(right%3===top%3); return [top,right]; }
// o mágico: inv = inversões que ELE usa (pode ser diferente das do app)
function mago(o, inv, virarApos){
  let [top,right]=o, lidas=0, giros=0;
  for (let g=0; g<400; g++){
    const r=ui().run; if(!r || !['armed','orient1','orient1r','orient2','guide'].includes(r.phase)) break;
    if (falas.length===lidas){ wait(3300); if (falas.length===lidas) break; }
    let txt=falas[falas.length-1]; lidas=falas.length;
    txt=txt.split('. ').pop().replace(/^(correction|no|again), /,'').replace(/^now turn /,'');
    const [nome,dir]=txt.split(' '); const pi=NOMES.indexOf(nome);
    if (pi<0 || !(dir in DIR)) { ok(false,'fala estranha '+txt); break; }
    if (virarApos && r.phase==='guide' && giros===virarApos) { [top,right]=novaOrient(); }  // virou o cubo na mão
    const up=VEC[top], rt=VEC[right], fr=cross(rt,up); const pos=[up,rt,fr,neg(up),neg(rt),neg(fr)];
    const face=VEC.findIndex(v=>same(v,pos[pi])); let d=DIR[dir]; if (inv[pi] && d!==1) d=2-d;
    const m=face*3+d; const qs = m%3===1 ? [m-1,m-1] : [m];
    for (const q of qs) turn(q);
    if (r.phase==='guide') giros++;
  }
}
function rodada(nome, inv, virarApos, giroSemQuerer){
  phys=new Cube.CC(); handle(E.feed(0,encode(phys,-1),T));
  handle(E.cmd('start',{steps:[{type:'solve'}]},T));
  for(let i=0;i<20;i++) turn(R(18));
  wait(7300);
  const o=novaOrient();
  if (giroSemQuerer) turn(o[1]*3);
  mago(o, inv, virarApos);
  const okk = Cube.isSolved(phys); ok(okk, nome);
  return okk;
}
const INV_APP=[0,0,0,1,1,1], INV_CONTRA=[0,0,0,0,0,0];
let res={A:0,B:0,C:0};
for (let i=0;i<6;i++){
  E.config({invertLeft:true, invertBottom:true, invertBack:true, optimizeMs:100, language:'en', faceNames:NOMES, wordCW:'forward', wordHalf:'double', wordCCW:'reverse'});
  res.A+=rodada('A virou o cubo na mão', INV_APP, 4, false);
  E.config({invertLeft:true, invertBottom:true, invertBack:true, optimizeMs:100, language:'en', faceNames:NOMES, wordCW:'forward', wordHalf:'double', wordCCW:'reverse'});
  res.B+=rodada('B sentido contrário em L/D/B', INV_CONTRA, 0, false);
  E.config({invertLeft:true, invertBottom:true, invertBack:true, optimizeMs:100, language:'en', faceNames:NOMES, wordCW:'forward', wordHalf:'double', wordCCW:'reverse'});
  res.C+=rodada('C giro sem querer da direita', INV_APP, 0, true);
}
console.log('resolvidos de 6:', JSON.stringify(res), 'ajustes de config:', acoes.filter(a=>a.type==='setConfig').length);
console.log('fails', fails); process.exitCode = fails?1:0;
