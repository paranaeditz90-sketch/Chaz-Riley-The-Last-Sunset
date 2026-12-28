// Testes do capitulo 1 do Project Sunset (sistemas/sunset1.js): o percurso, o susto sem fala, o esconderijo que esconde de verdade, a travessia.
// Uso: node testes/testar_sunset1.js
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
 const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'), cod=src('sistemas/sunset1.js'), P=abrir(); await espera(90); const J=P.J, W=J.jogo3d, clica=async id=>{ for(const f of P.els[id].ouve.click) f({preventDefault(){}}); await espera(520); };
 // ---- o esconderijo (LM, 28/12: "facil do atirador ver") ----
 for(const [q,[x,z]] of Object.entries(W.ESCONDE_HP)) ok([0.3,0.7,1.15].every(y=>W.tapadoHospital(x,z,y)),q+' agachado: do pe a cabeca, o carro tapa o atirador'); ok(!W.tapadoHospital(-0.6,23.95,1.2),'onde o LM estava antes, a cabeca aparecia');
 ok(W.PONTOS_HP.every(([x,z])=>W.tapadoHospital(x,z,1.1)),'atras de cada carro da travessia da pra se esconder'); ok(!W.tapadoHospital(1.5,31,0.8)&&!W.tapadoHospital(1.5,43,0.8),'no meio da calcada, nao');
 ok(!/P\.(fala|diz)\(/.test(cod),'nenhuma fala nova'); { const m=[...cod.matchAll(/som\('(\w+)'/g)].map(q=>q[1]).filter(s=>!(J.DADOS.sons[s]&&J.DADOS.sons[s].arquivos.length)); ok(!m.length,'todo som e gravacao que ja existe '+m); }
 // ---- do menu ate o fim ----
 J.arvore.forca3d.sim=true; await clica('btSunset'); await clica('btCap1'); const I=()=>J.palco.info||{}, E=()=>W.E, ate=async(q,max)=>{for(let i=0;i<max&&!q();i++){await P.passo(1); if(i%4===0) await espera(0);} return !!q();};
 for(let i=0;i<9000&&!(E()&&E().manda);i++){P.relogio+=1; await P.passo(1,1); await espera(0);} J.palco.salta=400; ok(J.cena.id==='sunset1'&&I().parte==='andar'&&E().corpo===E().corpo&&P.els.p3objTxt.textContent==='Ir até o hospital','comeca jogando, com o objetivo');
 E().stick=[0,0]; const z0=E().lm.z; await P.passo(200); ok(Math.abs(E().lm.z-z0)<0.05&&I().parte==='andar','parado, nada acontece'); E().stick=[1,0.2]; await P.passo(120); ok(E().lm.x<3.5&&E().lm.x>0.3,'nao sai da calcada');
 let t=0; while(I().parte==='andar'&&t<2500){ E().yaw=E().yawA=0; E().stick=[E().lm.x>1.9?-0.4:0,1]; await P.passo(1); t++; } ok(t*0.033>7&&t*0.033<30,'um percurso normal antes do tiro: '+(t*0.033).toFixed(0)+' s'); ok(P.els.p3.hidden&&!P.tocou.includes('tiro_fuzil'),'o controle sai, e o tiro ainda nao veio');
 ok(await ate(()=>I().parte==='travessia',3000)&&P.tocou.includes('tiro_fuzil')&&E().manda,'o tiro, o susto, a gangue; e o controle volta atras do carro');
 // ---- a travessia ----
 const poe=(x,z)=>{E().lm.x=x;E().lm.z=z;E().lm.vel=0;E().stick=[0,0];}; await P.passo(700); ok(!I().vezes,'quem fica atras do carro nunca e visto'); poe(1.2,32); await ate(()=>I().vezes===1,1500); ok(I().vezes===1,'parado na calcada, a luz acha'); await ate(()=>E().manda,400); ok(Math.hypot(E().lm.x-W.PONTOS_HP[0][0],E().lm.z-W.PONTOS_HP[0][1])<0.3&&E().manda,'volta pro ultimo carro, sem recomecar a cena');
 poe(...W.PONTOS_HP[1]); await P.passo(5); ok(I().ponto===1,'chegar no carro seguinte guarda o lugar'); // um jogador esperto: espera a luz passar e corre
 let k=0,ult=I().vezes; for(;k<9000&&I().parte==='travessia';k++){ const l=E().lm,f=I().foco,p=I().ponto||0,alvo=p<3?W.PONTOS_HP[p+1]:[2.7,51.6],aqui=W.PONTOS_HP[p],noCarro=Math.hypot(l.x-aqui[0],l.z-aqui[1])<0.5; if(I().vezes!==ult){ult=I().vezes; if(process.env.VER) console.log('visto em',P.ux,P.uz,'luz',P.fz);} P.ux=+l.x.toFixed(2);P.uz=+l.z.toFixed(2);P.fz=f&&[+f.x.toFixed(1),+f.z.toFixed(1),p]; if(process.env.VER&&k%150===0) console.log(k,P.ux,P.uz,P.fz,E().manda); let dir=[0,0]; const livre=f.z>l.z+7||f.z<l.z-2.5; if(E().manda&&(!noCarro||livre)){ if(!E().correndo) W.correrJogo3d(); const naRua=l.x<0.45&&Math.abs(l.z-alvo[1])>1.0; const px=naRua||l.z<alvo[1]-0.35?1.15:alvo[0]; const dx=px-l.x,dz=(naRua&&l.x<0.25)?0:alvo[1]-l.z; const n=Math.hypot(dx,dz)||1; dir=[dx/n,dz/n]; } E().yaw=E().yawA=0; E().stick=dir; await P.passo(1); if(k%8===0) await espera(0); }
 ok(I().parte!=='travessia','da pra chegar na porta de servico ('+(k*0.033).toFixed(0)+' s, visto '+ult+' vez)'); ok(await ate(()=>J.noMenu,3000),'e volta pra aba'); await espera(30); ok(!J.palco.ativo&&!P.body.classList.contains('jogo3d')&&P.els.p3.hidden,'sem deixar nada na tela');
 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
