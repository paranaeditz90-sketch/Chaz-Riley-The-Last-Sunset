// Testes do Project Sunset (sistemas/sunset.js, dados/sunset.json): a aba, o prologo com as falas aprovadas, "Pular cena" e a volta pra aba.
// Uso: node testes/testar_sunset.js   Sem placa e com tela de mentira.
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','saida','jogo.html'),'utf8'), code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{}, espera=ms=>new Promise(r=>setTimeout(r,ms)), errs=[], ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
const dadosDe=(w,h)=>{const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=16){d[i]=d[i+1]=d[i+2]=120;d[i+3]=255}return d};
const contexto=sem=>new Proxy({createImageData:sem?0:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:dadosDe(w,h)}),putImageData:noop,measureText:t=>({width:t.length*9})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
function abrir(guardado={},semTela) {   // uma pagina nova, com o que estava guardado no aparelho. semTela: sem canvas de verdade, as cutscenes em 3D nao rodam
 function el(id){const o={id,style:{},textContent:'',children:[],hidden:false,ouve:{},width:0,height:0,
  classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
  addEventListener(e,f){(o.ouve[e]=o.ouve[e]||[]).push(f)},getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,querySelector:()=>o.filho||(o.filho=el('filho')),appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
  o.getContext=()=>o.ctx||(o.ctx=contexto(semTela));Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
 const S={els:{},quadros:[],relogio:0,tocou:[],janela:{},guardado};
 const s={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,Promise,Float32Array,Uint32Array,Uint8Array,Uint8ClampedArray,setTimeout,clearTimeout,clearInterval,setInterval:noop,localStorage:{getItem:k=>guardado[k]||null,setItem:(k,v)=>{guardado[k]=String(v)}},
  document:{getElementById:id=>S.els[id]||(S.els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({textContent:t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
  navigator:{},screen:{},performance:{now:()=>S.relogio},requestAnimationFrame:f=>{S.quadros.push(f);return S.quadros.length},cancelAnimationFrame:noop,
  Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
 s.window=s;s.innerWidth=915;s.innerHeight=412;s.devicePixelRatio=2.6;s.addEventListener=(e,f)=>(S.janela[e]=S.janela[e]||[]).push(f);s.removeEventListener=noop;s.aoSom=e=>S.tocou.push(e);
 vm.createContext(s);vm.runInContext(code,s);S.J=s.jogo;S.body=s.document.body;
 S.passo=async(n,ms=33)=>{for(let k=0;k<n;k++){S.relogio+=ms;const q=S.quadros;S.quadros=[];q.forEach(f=>f(S.relogio));await null;await null;await null}};
 return S;
}
(async()=>{
 const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'), doc=src('../planos/project_sunset.md'), P=abrir(); await espera(90); const J=P.J, falas=J.DADOS.cenas.sunset0.falas, clica=async id=>{ for(const f of P.els[id].ouve.click) f({preventDefault(){}}); await espera(520); };
 ok(falas.length===10&&falas.every(f=>doc.includes(f.texto)),'as 10 falas do prologo sao as do documento que o LM aprovou');
 ok(/id="btSunset"/.test(html)&&/id="pgSunset"/.test(html),'o menu tem o botao e a aba'); ok(J.noMenu,'o jogo abre no menu');
 const T=()=>J.palco&&J.palco.T; await P.passo(5); const t0=T()||0; await P.passo(30); ok((T()||0)===t0,'no menu, a cena de abertura nao roda escondida por tras');
 await clica('btSunset'); ok(P.els.pgSunset.classList.contains('ativa'),'a aba abre'); await clica('btPrologo'); ok(!J.noMenu&&J.cena.id==='sunset0','o Prologo comeca fora do menu ('+J.cena.id+')');
 const ate=async(q,max)=>{for(let i=0;i<max&&!q();i++){ await P.passo(1); await espera(0); } return q();};
 const corda=k=>{for(const f of P.els['plcorda'+k].ouve.pointerdown) f({preventDefault(){}});}, chegaNoViolao=()=>ate(()=>J.palco.info&&J.palco.info.parte==='violao',4000);
 ok(await chegaNoViolao()&&!P.els.plviolao.hidden&&J.palco.ditas.length===0,'antes da primeira fala, o violao fica na mao do jogador');
 await P.passo(400); ok(J.palco.ditas.length===0,'sem tocar, a cena espera');
 for(let n=0;n<9;n++){ corda(0); corda(1); } await P.passo(60); ok(J.palco.ditas.length===0&&J.palco.info.off.join()==='0,0,-4','com uma corda frouxa ninguem fala ('+J.palco.info.off+')');
 for(let n=0;n<4;n++) corda(2); await ate(()=>J.palco.ditas.length>0,400); ok(J.palco.ditas.length>0&&P.els.plviolao.hidden,'as tres afinadas: as cordas somem e ele fala');
 ok(await ate(()=>J.palco.ditas.length===10,6000)&&JSON.stringify(J.palco.ditas)===JSON.stringify(falas.map(f=>f.texto)),'as 10 falas saem na ordem, palavra por palavra ('+J.palco.ditas.length+')');
 ok(await ate(()=>J.noMenu,2000),'no fim volta pro menu'); await espera(30); ok(P.els.pgSunset.classList.contains('ativa')&&!J.palco.ativo,'na aba do Project Sunset, com o palco fechado');
 await clica('btPrologo'); await chegaNoViolao(); J.pularCena(); await espera(60); ok(J.noMenu&&!J.palco.ativo&&P.els.plviolao.hidden&&P.els.pgSunset.classList.contains('ativa'),'Pular cena no meio do violao tambem volta pra aba, sem as cordas na tela');
 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
