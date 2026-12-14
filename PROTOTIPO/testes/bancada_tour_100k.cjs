// Node.js: node PROTOTIPO/testes/bancada_tour_100k.cjs
// O original é lido do commit anterior; sem dependências externas.
const fs=require('node:fs');
const cp=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
function testar(original, corrigido, ciclos=100000) {
  const extrair = fonte => new Function('window', fonte.slice(fonte.indexOf('  function posicionar('), fonte.indexOf('  async function mostrar('))+'\nreturn posicionar;');
  const a=extrair(original), b=extrair(corrigido);
  let seed=20261213, antes=0, depois=0;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
  function verificar(fn,W,H,bw,bh,r){
    const bal={offsetWidth:bw,offsetHeight:bh,style:{}}, seta={style:{}};
    fn({innerWidth:W,innerHeight:H})(bal,seta,r);
    const x=parseFloat(bal.style.left),y=parseFloat(bal.style.top);
    return Number.isFinite(x)&&Number.isFinite(y)&&x>=12&&y>=12&&x+bw<=W-12+1e-9&&y+bh<=H-12+1e-9;
  }
  for(let i=0;i<ciclos;i++){
    const W=320+rand(2241),H=256+rand(1185),h=100+rand(700),w=Math.min(340,W-24);
    const left=rand(W+200)-100,top=rand(H+200)-100,width=1+rand(500),height=1+rand(250);
    const r=i%7===0?null:{left,top,width,height,right:left+width,bottom:top+height};
    // Dimensões modeladas: antes, altura sem limite; depois, max-height CSS.
    if(!verificar(a,W,H,w,h,r))antes++;
    if(!verificar(b,W,H,w,Math.min(h,H-24),r))depois++;
  }
  return {ciclos,avaliacoes:2*ciclos,seed:20261213,falhas_antes:antes,falhas_depois:depois,aprovados_depois:ciclos-depois,escopo:'posicionamento sintético do tour; dimensões CSS modeladas, sem navegador'};
}
const original=cp.execFileSync('git',['show','7836c1a:PROTOTIPO/tour.js'],{cwd:root,encoding:'utf8'});
const corrigido=fs.readFileSync(path.join(root,'PROTOTIPO/tour.js'),'utf8');
const resultado=testar(original,corrigido);
console.log(JSON.stringify(resultado,null,2));
if(resultado.falhas_depois)process.exitCode=1;
