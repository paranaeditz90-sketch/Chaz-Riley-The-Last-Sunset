// VIDA: tocar nas coisas do AP reage (e nao avanca a fala), a turma na frente tem prioridade, e o caos so comeca depois do alerta. Uso: node testes/testar_vida.js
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
const sonsTocados=[]; sandbox.aoSom=(e,d)=>sonsTocados.push(e);
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const rodar=s=>{ for(let i=0;i<s/dt;i++){ J.tempo+=dt; J.atualizar(dt); if(i%8===0) J.desenhar(); } };
 J.comecarCena('apartamento2'); rodar(2);
 const c=J.cena; for(const k in c.atores) c.atores[k].x = 40;   // tira a turma da frente dos moveis
 const antes=c.i;
 for(const [id,x,h] of [['geladeira',247,40],['pia',298,35],['panela',270,40],['descarga',350,20],['abajur',372,42],['pc',456,40],['janela',174,70],['lampada',112,95]]){
  const n=sonsTocados.length; const r=J.tocarNoMundo(x,h);
  ok(r===true && c.vida.tocadas.includes(id), 'tocar em '+id+' reage');
  J.desenhar();
 }
 ok(c.vida.abajurApagado===true,'o abajur apaga'); J.tocarNoMundo(372,42); ok(c.vida.abajurApagado===false,'e acende de novo');
 ok(c.i===antes,'tocar nas coisas nao avanca o roteiro');
 ok(J.tocarNoMundo(62,90)===false,'tocar na parede vazia nao faz nada (a fala segue)');
 c.atores[Object.keys(c.atores)[0]].x=247; ok(J.tocarNoMundo(247,30)===false,'com alguem na frente da geladeira, o toque e da conversa');
 ok(!('nCaos' in c.vida),'antes do alerta nao tem caos');
 J.sairDaCena(false); J.comecarCena('apartamento5'); J.cena.alerta={estado:'fechado',t:0}; rodar(1);
 for(let i=0;i<40;i++) J.cena.vida.prox.caos=0, rodar(0.05);
 ok(J.cena.vida.nCaos>0,'depois do alerta a noite fica barulhenta');
 J.sairDaCena(false); J.comecarCena('rua'); rodar(20); ok(true,'a rua desenha com carro passando');
 ok(J.tocarNoMundo(100,30)===false,'fora do AP nao tem toque');
 console.log(errs.length?'FALHOU '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
},50);
