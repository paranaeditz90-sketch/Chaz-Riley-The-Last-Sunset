// Testes da Cena 8B (o frentista) no jogo montado. Uso: node testes/testar_cena8b.js
// Joga a cena por cada caminho (puxar, ir atras com o amigo vivo e morto, tempo zerado) e confere o que fica pra depois.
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
 const J=sandbox.jogo, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const C=J.DADOS.cenas, D=C.telhado8b, md=fs.readFileSync(require('path').join(__dirname,'..','..','planos','roteiro_cena_8b.md'),'utf8');
 ok(D.passos.filter(p=>p.fala).every(p=>md.includes(': '+p.texto))&&Object.values(D.quem_cai).every(q=>md.includes(q.pendurado)&&md.includes(q.puxado)&&md.includes(q.sozinho)),'falas iguais ao roteiro guardado');
 ok(C.fotoTurma8.passos.some(p=>p.para==='telhado8b')&&C.foto8.passos.some(p=>p.para==='telhado8b')&&![...C.foto8.passos,...C.fotoTurma8.passos].some(p=>p.para==='sitio6'),'a Cena 8 segue pro frentista pelos dois lados');
 // o robo: corre, pula no cano e no vao, escolhe
 function jogar(op){
  J.sairDaCena(false); J.historia.mortos.length=0; J.historia.foto=op.foto||'guardar'; J.historia.galoes=2;
  const sorte=sandbox.Math.random; if(op.sorte!==undefined) sandbox.Math.random=()=>op.sorte;
  J.comecarCena(op.de||'telhado8b');
  const R={cenas:[],falas:[],planos:new Set(),chance:null,preto:false,tempoCorrida:0,escorregou:0,chazNoSitio:null};
  for(let k=0;k<120*240;k++){
   const c=J.cena; if(!c.ativa||c.fim) break;
   if(R.cenas[R.cenas.length-1]!==c.id) R.cenas.push(c.id);
   const d=J.dialogo, T=c.c8b||{}, joga=!d.ativo&&c.esperando&&c.esperando.tipo==='jogavel';
   if(d.escolha){ if(d.t>0.6) J.escolher(op.galao||0); }
   else if(d.ativo&&d.mostrado>=d.texto.length&&k%40===0){ R.falas.push(d.texto); J.avancarFala(); }
   if(c.id==='telhado8b'&&T.plano) R.planos.add(T.plano.nome);
   let dir=0;
   if(T.jog&&joga){ dir=1; R.tempoCorrida+=dt; R.escorregou=T.jog.fora; if(!op.semPulo&&[330,480,620,880].some(o=>o-T.jog.x>8&&o-T.jog.x<28)) J.fazerAcaoCena(); if(op.semPulo&&[480,880].some(o=>o-T.jog.x>8&&o-T.jog.x<28)) J.fazerAcaoCena(); if(op.semPulo&&T.jog.fora>0&&[330,620].some(o=>o-T.jog.x>8&&o-T.jog.x<28)) J.fazerAcaoCena(); }
   if(T.relogio){ if(R.chance===null&&T.relogio.t>0.5) R.chance=Math.round(T.relogio.chance-T.relogio.t*D.relogio.cai_por_segundo); if(op.vai!=='tempo'&&T.relogio.t>(op.quando||0.6)) J.decidir8b(op.vai); }
   if(els.preto8b&&els.preto8b.classList.contains('on')) R.preto=els.preto8bTexto.textContent;
   if(c.id==='sitio6'&&R.chazNoSitio===null) R.chazNoSitio=!c.atores.chaz.oculto;
   E.dirT=dir>0; E.esqT=false;
   if(k%30===0) J.desenhar();
   J.atualizar(dt);
   if(c.id==='sitio6'&&J.cena.falando&&J.cena.falando.quem==='chaz') R.chazFalou=true;
  }
  sandbox.Math.random=sorte; E.dirT=false; R.fim=J.cena.fim; R.h=JSON.parse(JSON.stringify(J.historia)); return R;
 }
 const vaiAteSitio=(R,n)=>ok(R.cenas.includes('sitio6')&&R.fim,n+': vai ate o sitio ('+R.cenas.join(' > ')+')');
 let R=jogar({vai:'puxar'});
 vaiAteSitio(R,'puxar');
 ok(['letreiro','empurrao','queda','maos','rosto','escolha','puxa','vaiembora','salvo'].every(p=>R.planos.has(p)),'puxar: passa por todos os planos ('+[...R.planos].join(' ')+')');
 ok(R.falas.includes('Tu veio.')&&R.falas.includes('Não vou aguentar, mano, não vou aguentar!'),'puxar: o Chaz fala pendurado e puxado');
 ok(R.h.mortos.length===0&&R.h.galoes===1&&R.h.frentista==='puxou'&&R.chazNoSitio===true&&R.chazFalou,'puxar: ninguem morre, um galao a menos, o Chaz esta no sitio');
 ok(R.tempoCorrida>8&&R.tempoCorrida<22,'a perseguicao dura '+R.tempoCorrida.toFixed(1)+' s');
 ok(R.chance>75&&R.chance<89,'a chance cai com o tempo ('+R.chance+'% meio segundo depois)');
 R=jogar({vai:'atras',sorte:0.01,galao:0});
 vaiAteSitio(R,'ir atras, ele aguenta');
 ok(R.h.mortos.length===0&&R.h.frentista==='tomou'&&R.h.galoes===2&&R.planos.has('sentado')&&R.falas.includes('Achei que tu vinha.')&&R.falas.includes('É pro gerador. Meu pai respira por aparelho.'),'ir atras e tomar: o galao volta, o Chaz sobe sozinho');
 R=jogar({vai:'atras',sorte:0.99,galao:1});
 vaiAteSitio(R,'ir atras, ele cai');
 ok(R.h.mortos.join()==='chaz'&&R.h.galoes===1&&R.falas.includes('Cadê ele?')&&R.preto==='Chaz morreu. A história continua.','ir atras e deixar: o Chaz morre, a tela avisa');
 ok(R.chazNoSitio===false&&!R.chazFalou,'no sitio o Chaz nao aparece nem fala');
 R=jogar({vai:'tempo'});
 vaiAteSitio(R,'tempo zerado');
 ok(R.h.mortos.join()==='chaz'&&R.h.frentista==='travou'&&R.falas.includes('AJUDA ELE, PORRA!')&&R.planos.has('solta'),'sem escolher: perde o Chaz e o galao');
 R=jogar({vai:'puxar',foto:'jogar',semPulo:true});
 ok(R.cenas.join()==='telhado8b,fotoChao8,sitio6','quem jogou a foto fora ve ela no fim ('+R.cenas.join(' > ')+')');
 ok(R.escorregou>=1&&R.fim,'errar o pulo do vao so atrasa: escorregou '+R.escorregou+' vez(es) e terminou');
 J.comecarCena('garagem6'); J.historia.mortos.length=0;
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},50);
