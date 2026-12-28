// Testes da garagem jogavel (sistemas/garagem3d*.js) no jogo montado: a chave, quem ouve, bater em outro carro, o agarrao, a bala que sobrou, recomecar,
// se da pra chegar no carro em qualquer vaga, e a arvore. Uso: node testes/testar_garagem3d.js   Sem placa e com tela de mentira (as contas sao as mesmas).
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','saida','jogo.html'),'utf8'), code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{}, espera=ms=>new Promise(r=>setTimeout(r,ms)), errs=[], ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
const dadosDe=(w,h)=>{const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=16){d[i]=d[i+1]=d[i+2]=120;d[i+3]=255}return d};
const contexto=sem=>new Proxy({createImageData:sem?0:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:dadosDe(w,h)}),putImageData:noop,measureText:t=>({width:t.length*9})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
function abrir(guardado={},semTela) {   // uma pagina nova, com o que estava guardado no aparelho. semTela: sem canvas de verdade, as cutscenes em 3D nao rodam
 function el(id){const o={id,style:{},textContent:'',children:[],hidden:false,ouve:{},width:0,height:0,
  classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
  addEventListener(e,f){(o.ouve[e]=o.ouve[e]||[]).push(f)},getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,querySelector:()=>o.filho||(o.filho=el('filho')),querySelectorAll:()=>o.filhos||(o.filhos=[el('a'),el('b'),el('c')]),appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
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
const deuErro=[], erroDeVerdade=console.error; console.error=(...a)=>{ deuErro.push(a.map(String).join(' ')); erroDeVerdade(...a); };
(async()=>{
 const cod=['sistemas/garagem3d.js','sistemas/garagem3d_lugar.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n');
 const entra=async(urso,barrou)=>{ const Q=abrir(); await espera(90); const J=Q.J; J.arvore.forca3d.sim=true; J.comecarHistoria('medio'); J.historia.urso=urso; J.historia.barrou=!!barrou; J.comecarCena('garagem6',true); Q.E=()=>J.garagem3d.E; Q.parte=()=>J.palco.info&&J.palco.info.parte;
   for(let i=0;i<9000&&!(Q.E()&&Q.parte()&&J.palco.lugar);i++){Q.relogio+=1; if(i%4===0) J.atualizar(1/60); await espera(0);} J.palco.salta=400; Q.ate=async(q,max)=>{let n=0; for(;n<max&&!q();n++) await Q.passo(1); return n*0.033;}; await Q.ate(()=>Q.parte()==='andar',400); return Q; };
 // ---- sem placa ----
 { const Q=abrir({},true); await espera(90); const J=Q.J; J.comecarHistoria('medio'); J.historia.urso='vivo'; J.comecarCena('garagem6',true); for(let i=0;i<60;i++) J.atualizar(1/60); ok(J.cena.id==='garagem6'&&J.cena.i>=5&&!J.garagem3d.E,'sem placa de video a cena segue em 2D, direto pro carro (passo '+J.cena.i+')'); }
 ok(!/P\.(fala|diz|legenda)\(/.test(cod),'nenhuma fala na garagem');
 // ---- o comeco ----
 const Q=await entra('vivo'), J=Q.J, G=J.garagem3d, E=Q.E(), P=J.palco;
 ok(Q.parte()==='andar'&&E.manda&&E.lm.id==='frankie'&&E.lm.x>1,'a camera chega nas costas da Frankie e o controle e do jogador');
 ok(E.amigos.map(a=>a.id).sort().join()==='chaz,lm,rilley'&&E.amigos.every(a=>a.x<1.2),'os outros tres esperam na porta');
 ok(E.S.carros.filter(c=>c.urso).length===1&&new Set(E.S.carros.map(c=>c.x+'/'+c.z)).size===E.S.carros.length,'um carro do urso so, e nenhum carro em cima do outro');
 // ---- da pra chegar em qualquer vaga ----
 for(let v=0;v<3;v++){ const [a,f]=G.LUGARES_G[v]; E.S.carros.find(c=>c.urso); Object.assign(E.carro,{x:G.KG.vagaX(a),z:G.KG.fila[f],r:f?-1:1}); const p=G.portaDoCarro(E.carro), k=0.1, visto=new Set(), fila=[[17,70]]; let chegou=false; while(fila.length){ const [i,j]=fila.pop(), c=i+','+j; if(visto.has(c)) continue; visto.add(c); if(G.bateGaragem(E,i*k,j*k,0.28)) continue; if(Math.hypot(i*k-p.x,j*k-p.z)<1) {chegou=true;break;} fila.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]); } ok(chegou,'da pra chegar na porta do carro na vaga '+(v+1)); }
 // ---- a chave ----
 const antes=E.inf.map(z=>z.estado).join(); ok(/^quieto,quieto,dorme/.test(antes),'ninguem anda antes do barulho ('+antes+')'); await Q.passo(60); ok(E.inf.every(z=>['quieto','dorme'].includes(z.estado)),'parada na porta, ela nao chama ninguem');
 G.apertaChaveG(E); let pico=0; for(let i=0;i<30;i++){ await Q.passo(1); pico=Math.max(pico,E.S.pisca); } await espera(320); await Q.passo(4); ok(pico>0.6&&Q.tocou.includes('buzina_distante'),'o carro pisca e buzina');
 ok(E.inf.filter(z=>z.estado==='vai'||z.estado==='ronda').length===3,'quem estava em pe anda pro carro, e um dos que dormiam acorda ('+E.inf.map(z=>z.estado).join()+')'); const n=E.apertou; G.apertaChaveG(E); ok(E.apertou===n,'nao da pra apertar de novo na hora');
 for(let i=0;i<420;i++){ await Q.passo(1); if(E.inf.some(z=>G.bateGaragem(E,z.x,z.z,0.1))) break; } ok(!E.inf.some(z=>G.bateGaragem(E,z.x,z.z,0.1)),'ninguem atravessa carro, pilar nem parede'); const f={x:E.carro.x,z:E.carro.r>0?5.3:8.7};
 ok(E.inf.filter(z=>z.estado!=='dorme'&&Math.hypot(z.x-f.x,z.z-f.z)<4.5).length>=2,'eles se juntam na frente do carro');
 // ---- bater em outro carro leva eles embora ----
 { const c=E.S.carros.filter(q=>!q.urso).sort((a,b)=>Math.abs(Math.abs(a.x-E.carro.x)-6)-Math.abs(Math.abs(b.x-E.carro.x)-6))[0]; E.inf.forEach(z=>{if(z.estado==='persegue')z.estado='ronda'}); E.lm.x=c.x; E.lm.z=c.z+c.r*2.4; await Q.passo(2); const a=P.avisoAgora; ok(a&&a.texto==='Bater no carro','perto de outro carro da pra bater nele'); if(a){ P.tocaAviso(); await Q.passo(1); ok(E.inf.some(z=>z.estado==='vai'&&Math.abs(z.alvo.x-c.x)<1.2),'e o barulho muda de lugar'); } }
 // ---- o agarrao, com a bala que sobrou ----
 const pega=async(Q)=>{ const E=Q.E(), z=E.inf.find(q=>!q.morto); E.livre=0; z.estado='persegue'; z.susto=0; z.alvo={x:E.lm.x,z:E.lm.z}; z.x=E.lm.x+0.5; z.z=E.lm.z; await Q.passo(2); return z; };
 { E.lm.x=6; E.lm.z=7; const z=await pega(Q); ok(E.preso===z,'encostou, agarra'); await Q.ate(()=>!E.preso,60); ok(z.morto&&E.bala===0&&Q.tocou.includes('tiro'),'com o urso vivo, o LM gasta a bala que sobrou'); E.inf.forEach(q=>{if(!q.morto){q.x=21;q.z=8;q.estado='quieto'}}); E.lm.x=5; const z2=await pega(Q); ok(z2!==z&&E.preso===z2,'agarra de novo'); await Q.ate(()=>E.fim==='pegou'||Q.parte()==='pegou',80); const lugar=E.lugar; await Q.ate(()=>Q.parte()==='andar'&&E.manda,120); ok(E.lm.x<6&&E.lugar===lugar&&E.apertou===0&&E.inf.every(q=>!q.morto),'sem bala, volta pro comeco do trecho, com o carro na mesma vaga'); }
 // ---- entrar sem buzinar ----
 { const p=G.portaDoCarro(E.carro); E.lm.x=p.x; E.lm.z=p.z; await Q.passo(2); ok(P.avisoAgora&&P.avisoAgora.texto==='Entrar no carro','na porta do carro certo aparece Entrar no carro'); P.tocaAviso(); await Q.ate(()=>!P.ativo,400); await Q.passo(3); for(let i=0;i<20;i++) J.atualizar(1/60); ok(!P.ativo&&J.cena.id==='garagem6'&&J.cena.i>=1&&!J.garagem3d.E,'os quatro entram e a cena segue dentro do carro (passo '+J.cena.i+')'); ok(J.arvore.caminho.escolhas.garagem==='silencio','a arvore guarda que ela achou sem buzinar'); }
 // ---- com o urso morto ----
 { const Q=await entra('morto'), E=Q.E(); ok(E.bala===0&&E.cara==='triste','com o urso morto a escopeta esta vazia e a Frankie vem triste'); E.lm.x=6; await pega(Q); await Q.ate(()=>Q.parte()==='pegou',80); ok(Q.parte()==='pegou','ninguem salva: volta pro comeco'); await Q.ate(()=>Q.parte()==='andar',120);
   Q.J.garagem3d.apertaChaveG(E); const p=Q.J.garagem3d.portaDoCarro(E.carro); E.lm.x=p.x; E.lm.z=p.z; await Q.passo(2); Q.J.palco.tocaAviso(); await Q.ate(()=>!Q.J.palco.ativo,400); await Q.passo(2); ok(Q.J.arvore.caminho.escolhas.garagem==='buzina','quem buzinou fica marcado na arvore'); }
// ---- quem barrou a porta: um a mais, acordado, e o machado nas costas do LM ----
 { const N=E.inf.length, Q=await entra('morto',true), F=Q.E(); ok(F.inf.length===N+1&&F.inf.filter(z=>z.estado!=='dorme').length===3&&F.machado===1,'quem barrou acha um infectado a mais, acordado, e o LM desce com o machado ('+F.inf.length+')'); F.lm.x=6; F.lm.z=7; const antes=F.inf.filter(z=>z.estado==='dorme').length, z=await pega(Q); await Q.ate(()=>!F.preso,80);
   ok(z.morto&&F.machado===0&&Q.tocou.includes('acerta_machado')&&!Q.tocou.includes('tiro'),'com a escopeta vazia, ele joga o machado e a Frankie se solta'); ok(F.inf.filter(q=>q.estado==='dorme').length===antes,'e em silencio: ninguem mais acorda');
   F.inf.forEach(q=>{if(!q.morto){q.x=21;q.z=8;q.estado='quieto'}}); F.lm.x=5; await pega(Q); await Q.ate(()=>Q.parte()==='pegou',80); ok(Q.parte()==='pegou','so uma vez: na segunda ninguem salva'); }
 ok(!deuErro.length,'nenhum erro no meio dos trechos '+deuErro.join(' | ').slice(0,200));
 console.log(errs.length?'\nFALHOU: '+errs.length:'\nTUDO OK'); process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
