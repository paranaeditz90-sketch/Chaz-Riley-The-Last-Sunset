// Testes do SOM no jogo montado (saida/jogo.html). Uso: node testes/testar_som.js
// Confere os dados (voz, loops, ambiente por cena) e roda o jogo inteiro: uma voz por fala nova, o ambiente troca com a cena.
// (nao toca nada: sem navegador nao tem AudioContext. O audio de verdade foi conferido num Chromium, ver README do jogo)
// (o resto do cabecalho e o mesmo do testar.js: DOM de mentira + vm)
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(require('path').join(__dirname,'..','saida','jogo.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const desenhos=[]; let gravando=false; const gravar=(...a)=>{ if(gravando) desenhos.push(a); };   // drawImage gravado pros testes de rosto
const ctxProxy=()=>new Proxy({}, {get:(t,k)=>k in t?t[k]:(k==='drawImage'?gravar:noop), set:(t,k,v)=>{t[k]=v;return true}});
function el(id){const o={id,style:{},textContent:'',innerHTML:'',children:[],
 classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
 addEventListener:noop,getBoundingClientRect:()=>({left:0,top:id==='fala'?250:0,width:100,height:id==='controles'?130:80}),setPointerCapture:noop,getContext:ctxProxy,width:0,height:0,
 appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
 Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
const els={};
const errs=[];
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,setTimeout,clearInterval,setInterval,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
 navigator:{}, screen:{}, performance:{now:()=>0}, requestAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.625; sandbox.addEventListener=noop;
const sonsTocados=[]; sandbox.aoSom=(e,d)=>sonsTocados.push({e,d});
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, E=J.ent, dt=1/120, S=J.DADOS.sons, CE=J.DADOS.cenas;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};

 // ---- dados: voz de quem fala ----
 ok(['voz_chaz','voz_lm','voz_rilley','voz_frankie'].every(k=>S[k]&&S[k].arquivos.length>=3&&S[k].canal==='voz'&&S[k].variacao>0),'Chaz, LM, Rilley e Frankie tem 3+ sons de voz, no canal voz, com variacao de tom');
 ok(J.FALANTES.chaz.voz==='voz_chaz'&&J.FALANTES.lm.voz==='voz_lm'&&J.FALANTES.rilley.voz==='voz_rilley'&&J.FALANTES.frankie.voz==='voz_frankie','cada protagonista tem a sua voz (Chaz, LM e Frankie latem, Rilley mia)');
 ok(Array.isArray(J.FALANTES.frankie_rilley.voz)&&J.FALANTES.frankie_rilley.voz.join()==='voz_frankie,voz_rilley','a fala em dupla (Frankie e Rilley) toca latido e miado');
 ok(Array.isArray(J.FALANTES.rilley_chaz.voz)&&J.FALANTES.rilley_chaz.voz.join()==='voz_rilley,voz_chaz','a fala em dupla (Rilley e Chaz) toca miado e latido');
 ok(Object.keys(J.FALANTES).filter(k=>J.FALANTES[k].voz).sort().join()==='chaz,frankie,frankie_rilley,lm,rilley,rilley_chaz','so os bichos protagonistas tem voz (humanos e NPCs ficam sem)');
 ok(Object.keys(J.FALANTES).every(k=>!J.FALANTES[k].voz||[].concat(J.FALANTES[k].voz).every(v=>S[v]&&S[v].arquivos.length)),'toda voz aponta pra um evento com arquivo');

 // ---- dados: loops e ambiente ----
 const loops=Object.keys(S).filter(k=>S[k].loop);
 ok(loops.length>=7&&loops.every(k=>S[k].arquivos.length===1&&S[k].loop>1&&S[k].loopIni>0),'loops ('+loops.length+') tem 1 arquivo, tamanho do miolo e margem circular');
 ok(['amb_rua_transito','amb_vento','amb_mercado','amb_apartamento','amb_elevador','amb_onibus_motor'].every(k=>S[k]&&S[k].loop&&S[k].canal==='amb'),'os 6 ambientes sao loops no canal amb');
 ok(S.sirene_loop&&S.sirene_loop.loop&&S.sirene_loop.canal==='sfx','a sirene e um loop (a gravacao real)');
 ok(['onibus_chega','onibus_freio','onibus_parte','elevador_chega'].every(k=>S[k].arquivos.length&&!S[k].sintese),'onibus e elevador usam gravacao (nao a sintese)');
 ok(['pneu_cantando','buzina_distante','latido_distante'].every(k=>S[k]&&S[k].arquivos.length&&!S[k].loop),'pneu cantando, buzina e latido ao longe existem');
 const IDS=Object.keys(CE).filter(id=>CE[id].passos);
 ok(IDS.length===35&&IDS.every(id=>Array.isArray(CE[id].somAmbiente)&&CE[id].somAmbiente.length),'as 35 cenas (com a do sitio 3D, a da rua, a do mercado e o prologo do Project Sunset) tem ambiente ('+IDS.join(', ')+')');
 ok(IDS.every(id=>CE[id].somAmbiente.every(a=>a.som?(S[a.som]&&S[a.som].loop):(S[a.pontual]&&!S[a.pontual].loop&&a.cada&&a.cada[0]<a.cada[1]))),'cada item de ambiente aponta pra um loop ou pra um som pontual com intervalo');
 ok(CE.rua.somAmbiente.some(a=>a.pontual==='pneu_cantando')&&CE.rua.somAmbiente.some(a=>a.pontual==='buzina_distante'),'rua tem pneu cantando e buzina ao longe');
 ok(J.DADOS.fase.somAmbiente&&J.DADOS.fase.somAmbiente.length,'a fase de teste tem ambiente (vento e latido ao longe)');
 ok(J.estadoSom().ambiente.join()===J.DADOS.fase.somAmbiente.map(a=>a.som||'~'+a.pontual).join()||J.cena.ativa,'sem cena, o ambiente e o da fase');

 // ---- o jogo inteiro: da Cena 1 ate a Parte 5 ----
 const ambPorCena={}, falasPorCena={};
 J.comecarCena('elevador');
 for(let k=0;k<120*1500 && !(J.cena.ativa&&J.cena.fim&&J.cena.id==='apartamento5');k++){
  const cc=J.cena; if(!cc.ativa) break;
  const C=cc.c2; E.dirT=!!(C&&C.jog); E.esqT=false;
  if(!ambPorCena[cc.id]) ambPorCena[cc.id]=J.estadoSom().ambiente.join();
  falasPorCena[cc.id]=cc.falasVistas.slice();
  if(J.dialogo.escolha&&J.dialogo.t>0.5) J.escolher(['arma1','sacola','onibus','porta'].includes(J.dialogo.escolha)?0:1);   // Parte 5: pega a arma e depois guarda (sem luta; as outras combinacoes estao em testar_cena5.js)
  if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%90===0) J.avancarFala();
  J.atualizar(dt);
 }
 const vistas=Object.keys(falasPorCena);
 ok(vistas.join()==='elevador,onibus,apartamento,rua,mercado,bloco,apartamento2,apartamento3,corredor4,apartamento4,apartamento5','a sequencia toda rodou: '+vistas.join(' > '));
 ok(vistas.every(id=>ambPorCena[id]===CE[id].somAmbiente.map(a=>a.som||'~'+a.pontual).join()),'o ambiente de cada cena e o que a cena pede');
 const novas=sonsTocados.filter(s=>s.e==='fala_nova');
 const total=vistas.reduce((n,id)=>n+falasPorCena[id].length,0);
 ok(novas.length===total&&total>40,'toda fala nova manda um som de voz: '+novas.length+' sons pra '+total+' falas');
 ok(vistas.every(id=>falasPorCena[id].every(f=>novas.some(n=>n.d.falante===f.falanteId))),'cada falante que falou foi anunciado ao som');
 const quemLatiu=new Set(novas.map(n=>n.d.falante).filter(f=>J.FALANTES[f]&&J.FALANTES[f].voz));
 ok(['chaz','lm','rilley','rilley_chaz','frankie','frankie_rilley'].every(f=>quemLatiu.has(f)),'Chaz, LM, Rilley, Frankie e as duplas tiveram voz nas cenas: '+[...quemLatiu].join(', '));
 ok(novas.some(n=>n.d.efeito==='grito'),'o grito chega ao som com efeito grito (mais alto e mais agudo)');
 ok(sonsTocados.some(s=>s.e==='sirene'),'a ambulancia chama o evento da sirene');

 // ---- sair da cena devolve o ambiente da fase ----
 J.sairDaCena(false);
 ok(J.estadoSom().ambiente.join()===J.DADOS.fase.somAmbiente.map(a=>a.som||'~'+a.pontual).join(),'ao sair da cena o ambiente volta pro da fase de teste');
 J.comecarCena('rua');
 ok(J.estadoSom().ambiente.includes('amb_rua_transito'),'comecar a cena troca o ambiente na hora');
 J.sairDaCena(true);
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK');
 if(errs.length) process.exitCode=1;
},20);
