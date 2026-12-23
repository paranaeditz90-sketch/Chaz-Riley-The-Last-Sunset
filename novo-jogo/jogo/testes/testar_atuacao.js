// Testes da atuacao (sistemas/atuacao.js) no jogo montado. Uso: node testes/testar_atuacao.js
// Rostos novos, poses, o tiro da escada, o abraco, a cara que fica quando o jogador volta a mandar, e nenhuma fala mudada.
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(require('path').join(__dirname,'..','saida','jogo.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const ctxProxy=()=>new Proxy({}, {get:(t,k)=>k in t?t[k]:noop, set:(t,k,v)=>{t[k]=v;return true}});
function el(id){const o={id,style:{},textContent:'',children:[],
 classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
 addEventListener:noop,getBoundingClientRect:()=>({left:0,top:id==='fala'?250:0,width:100,height:id==='controles'?130:80}),setPointerCapture:noop,getContext:ctxProxy,width:0,height:0,
 appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
 Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
const els={}, errs=[];
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,setTimeout,clearInterval,setInterval,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
 navigator:{}, screen:{}, performance:{now:()=>0}, requestAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=412; sandbox.innerHeight=915; sandbox.devicePixelRatio=2.625; sandbox.addEventListener=noop;
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, E=J.ent, D=J.DADOS, dt=1/120, IDS=['chaz','rilley','lm','frankie'];
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 ok(['panico','chorando'].every(e=>J.ROSTOS.emocoes.includes(e)),'panico e chorando na lista de emocoes');
 ok(IDS.every(n=>J.ROSTOS.personagens[n].lagrimas.length===2),'os quatro tem o caminho das lagrimas');
 ok(IDS.every(n=>D.imagens[n+'Atuacao']&&D.imagens[n+'AtuacaoFrente']&&D.atuacao.personagens[n].susto)&&D.imagens.abracoChazLm,'os quatro tem folha de atuacao, e tem o abraco');
 ok(IDS.every(n=>{const P=D.atuacao.personagens[n];return Object.values(P).every(p=>p.rosto.every((r,k)=>{const q=J.ROSTOS.personagens[n].quadros.pose[p.i+k];return q&&q[0]===r[0]&&q[1]===r[1]&&q[3]===r[2];}));}),'a cara sabe onde esta a cabeca em cada quadro de pose');
 { // o LM viu a iris tremer e achou "vesgo" (23/12): nas duas colunas do panico os olhos sao pixel por pixel os mesmos; so a boca muda
  const ler=require('./ler_png'), dir=require('path').join(__dirname,'..','assets','sprites'), c=J.ROSTOS.emocoes.indexOf('panico')*2, BOCA={chaz:30,rilley:29,frankie:30,lm:31};
  for(const n of IDS){ const P=ler(dir+'/'+n+'_rostos.png'), muda=[]; for(let y=0;y<64;y++) for(let x=0;x<52;x++) if(P.cor(c*52+x,y)!==P.cor((c+1)*52+x,y)) muda.push([x,y]);
   ok(muda.length&&muda.every(([,y])=>y>=BOCA[n]),n+': no panico os olhos ficam parados, so o queixo bate'); }
  ok(IDS.every(n=>J.ROSTOS.personagens[n].suor.length===3),'os quatro tem o caminho da gota de suor'); }
 const semPose=[]; for(const id in D.cenas) for(const p of (D.cenas[id]||{}).passos||[]){ const l=p.acao==='pose'&&p.pose?[].concat(p.quem).map(q=>[q,p.pose]):p.fala&&p.pose?[[p.fala,p.pose]]:[]; for(const [q,n] of l) if(q!=='todos'&&!(D.atuacao.personagens[q]||{})[n]) semPose.push(id+':'+q+':'+n); }
 ok(!semPose.length,'todo passo de pose usa uma pose que existe ('+semPose.join(',')+')');
 function ate(id,f,max){ J.sairDaCena(false); J.comecarCena(id); for(let k=0;k<120*(max||200);k++){ const c=J.cena; if(!c.ativa||c.id!==id||c.fim) return false; if(f(c)) return true;
   if(c.c6&&c.c6.decidindo) J.decidirEscada('atirar');
   const d=J.dialogo; if(d.escolha){ if(d.t>0.6) J.escolher(1); } else if(d.ativo&&d.mostrado>=d.texto.length&&k%50===0) J.avancarFala();
   const anda=!d.ativo&&c.esperando&&c.esperando.tipo==='jogavel', alvo=c.c6&&c.c6.juntar?c.c6.juntar.x:1e9, x=(c.atores.lm||{}).x; E.dirT=!!anda&&alvo>x; E.esqT=!!anda&&alvo<x; if(k%30===0){J.desenhar();J.montarEstado();} J.atualizar(dt); } return false; }
 const anda=s=>{for(let i=0;i<s*120;i++){J.atualizar(dt); if(i%20===0) J.desenhar();}};
 ok(ate('bloco',c=>c.c2&&c.c2.abraco),'Cena 2: o abraco comeca'); anda(1); ok(J.cena.c2.abraco,'o abraco dura mais de um segundo'); anda(3);
 ok(J.cena.atores.lm.x-J.cena.atores.chaz.x>40&&J.cena.atores.lm.olha===-1&&J.cena.atores.chaz.olha===1,'depois do abraco os dois dao um passo pra tras, de frente um pro outro ('+Math.round(J.cena.atores.lm.x-J.cena.atores.chaz.x)+' px)');
 ok(ate('escada6',c=>c.c6&&c.c6.tiro),'escada: o tiro'); const A=J.cena.atores;
 ok(A.lm.olha===1&&A.lm.mirando,'o LM atira de frente pro urso');
 ok(['frankie','rilley','chaz'].every(k=>A[k].pose&&A[k].pose.nome==='susto'&&A[k].emocao==='panico'),'no estouro os tres encolhem em panico');
 anda(1.6); ok(A.frankie.pose.nome==='boca','a Frankie poe as patas na boca');
 ok(ate('escada6',c=>c.atores.lm.pose&&c.atores.lm.pose.nome==='maos')&&J.cena.atores.lm.emocao==='panico','depois do tiro o LM olha a pata tremendo');
 ok(ate('escada6',c=>c.atores.chaz.pose&&c.atores.chaz.pose.nome==='agachado'),'o Chaz se agacha do lado do urso');
 ok(ate('apartamento6',c=>c.c6&&c.c6.juntar)&&J.cena.atores.lm.emocao==='triste'&&J.cena.c2.jog.velMax<100,'o jogador volta a mandar no LM: a cara continua pesada e ele anda mais devagar');
 J.sairDaCena(false); console.log(errs.length?errs.length+' FALHAS':'TUDO OK'); process.exit(errs.length?1:0);
},50);
