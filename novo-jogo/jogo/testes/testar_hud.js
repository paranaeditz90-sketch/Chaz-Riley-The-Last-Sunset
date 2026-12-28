// Testes da interface que se machuca junto (motor/hud_ferido.js e motor/hud_arte.js): qual ferida estraga qual botao, curativo, cura, troca e sigilo da infeccao.
// Uso: node testes/testar_hud.js   (precisa de saida/jogo.html: rode python3 construir.py antes)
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
const sonsTocados=[]; sandbox.aoSom=(e)=>sonsTocados.push(e);
vm.createContext(sandbox);
vm.runInContext(code,sandbox);
setTimeout(()=>{
 const J=sandbox.jogo, P=J.pers, H=J.hud, c=P[0], dt=1/120;
 const ok=(q,m)=>{console.log((q?'OK  ':'FALHA ')+m); if(!q) errs.push(m)};
 const seg=s=>{for(let i=0;i<Math.round(s*120);i++) J.atualizar(dt);};
 seg(5); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3); J.ligarZumbis(false);
 J.DADOS.zumbis.sobrevivencia.infeccao.chance.medio=0;
 const ids=Object.keys(H.HUD_ALVOS), D=(id,e)=>H.danosDe(id,H.sinaisHud(e||c));
 const limpar=()=>{ for(const p of P){ delete J.saude[p.id]; delete H.cicatrizesHud[p.id]; p.folego=100; p.semAr=false; p.curando=null; p.acao=null; p.emocao='neutro'; } J.dor.pausa=0; J.mochila.itens.curativo=4; seg(0.2); };
 const curar=()=>{ J.dor.pausa=0; c.acao=null; c.vx=0; const r=J.curarAtual(); seg(3.2); return r; };
 limpar();
 ok(ids.every(i=>D(i).limpo),'inteiro: nenhum botao estragado');
 J.machucar(c,'pancada',1,{parte:'perna'});
 ok(!D('pulo').limpo&&!D('correr').limpo&&D('pulo').mal&&D('atirar').limpo&&D('btCorpo').limpo,'perna: Pular e Correr quebram, o resto nao');
 ok(!D('setaD').seta&&!D('pulo').pingos,'pancada nao sangra: nada pinga');
 limpar(); J.machucar(c,'mordida',1,{parte:'braco'});
 ok(D('atirar').treme&&D('atirar').pingos>0&&D('pulo').limpo,'braco: o ataque treme e pinga');
 ok(D('setaD').seta>0&&D('setaD').pata&&!D('setaE').seta,'sangrando: pinga da seta da direita, com a pegada vermelha');
 const canto=D('atirar').marcas[0].lugar; J.machucar(c,'arranhao',1,{parte:'braco'});
 ok(D('atirar').marcas[0].lugar===canto&&D('atirar').marcas[1].lugar!==canto,'a segunda ferida vai pra outro canto e a primeira nao sai do lugar');
 ok(P.slice(1).every(p=>ids.every(i=>D(i,p).limpo)),'trocar pra quem ta inteiro limpa tudo');
 seg(3); ok(curar(),'curativo no braco');
 { const A=D('atirar'); ok(!A.treme&&!A.pingos&&A.marcas.every(m=>m.est==='tratada'&&m.fase===0)&&!D('setaD').seta,'enfaixado: para de tremer e de pingar'); }
 { const F=H.pintarEstrago(H.HUD_ALVOS.atirar,D('atirar'),'chaz').P; ok(F.px.filter(q=>q==='#f2e7d8').length>40,'a faixa aparece na placa'); }
 for(const f of J.saude.chaz.feridas) f.tCura=f.cura*0.7; ok(D('atirar').marcas.every(m=>m.fase===2),'vai sarando: o estrago diminui em fases');
 for(const f of J.saude.chaz.feridas) f.tCura=f.cura+1; seg(0.3);
 ok(D('atirar').marcas.length===0&&D('atirar').cicatrizes.length>0,'sarou: fica o remendo dourado'); seg(21); ok(D('atirar').limpo||J.saude.chaz.vida<40,'e o remendo some');
 // vida
 limpar(); J.saudeDe(c).vida=65; const n1=D('btCorpo').rachas; J.saudeDe(c).vida=35; const n2=D('btCorpo').rachas; J.saudeDe(c).vida=15; const n3=D('btCorpo').rachas;
 ok(n1<n2&&n2<n3&&!D('pulo').limpo,'menos vida, cartao mais trincado ('+[n1,n2,n3]+') e no fim ate os botoes');
 J.saudeDe(c).vida=65; ok(H.humorHud(c,H.sinaisHud(c))==='triste','fraco: retrato triste'); J.saudeDe(c).vida=15; ok(H.humorHud(c,H.sinaisHud(c))==='dor','quase morto: cara de dor');
 limpar(); J.gastarFolego(c,999); ok(H.sinaisHud(c).semAr&&H.sinaisHud(c).suando&&H.humorHud(c,H.sinaisHud(c))==='cansado','sem folego: embaca, sua e a cara fica exausta');
 // sigilo: infectado ou nao, a interface e igual
 limpar(); const antes=JSON.stringify([H.sinaisHud(c),ids.map(i=>D(i))]);
 J.saudeDe(c).infeccao={k:0.6,ferida:null,tSinal:99}; J.saude.chaz.infectado=true; c.folego=J.folegoMax(c);
 ok(J.faseInfeccao(c)===2&&JSON.stringify([H.sinaisHud(c),ids.map(i=>D(i))])===antes,'infeccao nao aparece na interface');
 seg(0.2); ok(els.hudFolego.style.width==='100%'&&els.hudFolegoLinha.style.visibility==='hidden','nem pela barra de folego, que enche ate o maximo do corpo');
 // o estrago nunca passa de um pedaco do botao: o miolo (icone e nome) continua com placa atras
 limpar(); for(const parte of ['perna','braco','ombro','tronco','pescoco']) for(const t of ['mordida','machado','queimadura','chumbo_amigo']) J.machucar(c,t,1,{parte,naoMata:true,mult:0.01}); J.saudeDe(c).vida=10;
 for(const i of ids){ const F=H.pintarEstrago(H.HUD_ALVOS[i],D(i),'chaz').P; let furo=0; for(let y=Math.round(F.h*0.3);y<F.h*0.85;y++) for(let x=Math.round(F.w*0.3);x<F.w*0.7;x++) if(!F.px[y*F.w+x]) furo++; ok(furo===0,i+' com tudo quebrado: sem furo atras do icone e do nome'); }
 const pinta=()=>H.pintarEstrago(H.HUD_ALVOS.pulo,D('pulo'),'chaz').P.px.join(); ok(pinta()===pinta(),'repintar da sempre o mesmo desenho');
 console.log(errs.length?errs.length+' falhas':'TUDO OK'); process.exit(errs.length?1:0);
},50);
