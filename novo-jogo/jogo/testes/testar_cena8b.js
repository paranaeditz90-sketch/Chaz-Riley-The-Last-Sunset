// Testes da Cena 8B (o frentista) no jogo montado. Uso: node testes/testar_cena8b.js
// Aqui a cutscene nao desenha (o simulador nao tem imagem): o teste entrega o resultado dela. A chegada, a corrida e a cutscene
// (sistemas/cutscene8b.js) sao conferidas no navegador; aqui so o texto e a ligacao com a historia.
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
 const modulo=fs.readFileSync(require('path').join(__dirname,'..','sistemas','cutscene8b.js'),'utf8');
 ok(D.passos.map(p=>p.acao).join()==='montar8b,cutscene8b,seguir8b','a cena e montar, cutscene e seguir');
 { const falas=[['Frankie','Tinha mais um aqui.'],['LM','EI! LADRÃO!'],['Frentista','LADRÃO É TU! EU TRABALHO AQUI!'],['Chaz','PUTA MERDA!']], em=falas.map(([q,t])=>q==='Chaz'?modulo.indexOf("async function abertura"):modulo.indexOf("fala('"+q+"','"+t+"')"));
   ok(em.every(i=>i>0)&&em[1]>em[0]&&em[2]>em[1]&&falas.every(([q,t])=>md.includes(q+': '+t)),'falas da chegada iguais ao roteiro guardado, na ordem'); }
 ok(/await chegada\(\);await correr\(\);await abertura\(1\)/.test(modulo),'chegada, corrida e a abertura aprovada, sem corte no meio');
 { const ev=modulo.slice(modulo.indexOf('const EVENTOS=['),modulo.indexOf('const arco='));
   ok((ev.match(/tipo:'rota'/g)||[]).length===2&&(ev.match(/nome:'/g)||[]).length===6,'a corrida tem 2 escolhas de caminho e 6 avisos');
   ok(/const LIM=6,LIM_TARDE=4,MUITO=3;/.test(modulo)&&/machucado>=MUITO\?LIM_TARDE:LIM/.test(modulo),'com 3 avisos perdidos ou mais, a escolha tem 4 segundos em vez de 6');
   ok(['lmSobe','lmBorda','lmPata','lmDesliza'].every(n=>J.DADOS.cut8b[n])&&!/ponho\('lmPega'/.test(modulo),'escada, beirada e deslize tem desenho proprio, sem o braco comprido');
   // LM, 23/12: nada de camera lenta DURANTE a corrida; so na escolha entre o Chaz e o frentista
   const corre_=modulo.slice(modulo.indexOf('const SETA='),modulo.indexOf('/* ---------- a chegada: o patio'));
   ok((corre_.match(/velAlvo=[^;,}]*/g)||[]).join()==='velAlvo=1'&&!/corAlvo=\./.test(corre_)&&/async function decisao\(\)\{\s*fala\('',''\);velAlvo=\.07/.test(modulo),'a corrida anda em tempo de verdade; so a escolha do telhado e lenta');
   const vel=+modulo.match(/VEL=([\d.]+)/)[1], jan=[...ev.matchAll(/nome:'([^']+)'[^}]*?abre:([\d.]+)/g)].map(m=>+m[2]/vel);
   ok(jan.length===6&&jan.every(j=>j>=1.28),'cada aviso da pelo menos 1,28 s com ele correndo ('+jan.map(j=>j.toFixed(2)).join(', ')+')');
   ok(/E\.fz=Math\.max\([^;]*,E\.z\+6\)/.test(modulo),'o frentista fica sempre pelo menos 6 na frente do LM'); }
 ok(['PUTA MERDA!','Desculpa! Desculpa, mano!','Tu veio.','É pro gerador. Meu pai respira por aparelho.','Teu amigo. Vai. VAI!','Achei que tu vinha.','Tava todo mundo olhando.'].every(t=>modulo.includes(t)&&md.includes(t)),'falas da cutscene: as do arquivo que o LM aprovou');
 { const corte=modulo.slice(modulo.indexOf('const FALAS_RILLEY='),modulo.indexOf('function caras(')), F=vm.runInNewContext(corte.replace(/const /g,'var ')+';({r:FALAS_RILLEY,f:FALAS_FERIDO})');
   const lista=k=>[...F.r[k].antes,...F.r[k].depois].filter(l=>l[1]), todas=[...Object.keys(F.r).flatMap(lista),...F.f.puxar,...F.f.outro];
   ok(Object.keys(F.r).join()==='puxar,tomou,deixou,tempo'&&todas.length===22,'depois de cada um dos quatro finais Rilley chega ('+todas.length+' falas)');
   const fora=todas.filter(([q,t])=>!md.includes(t)); ok(!fora.length,'falas de depois do final iguais ao roteiro guardado '+fora.map(f=>f[1]).join(' | ')); }
 ok(!/morreu|Math\.random\(\)\*100<|Chance de aguentar/.test(modulo),'sem morte, sem sorteio e sem "chance de aguentar" na cutscene (LM, 22/12)');
 ok(!J.DADOS.cut8b?false:['fr','briga','frEmp','chPend','lmBack','lmBackRun','pDentro','pLongo','zumbi'].every(n=>J.DADOS.cut8b[n]),'as folhas da cutscene vao no jogo montado');
 ok(C.fotoTurma8.passos.some(p=>p.para==='telhado8b')&&C.foto8.passos.some(p=>p.para==='telhado8b')&&![...C.foto8.passos,...C.fotoTurma8.passos].some(p=>p.para==='sitio6'),'a Cena 8 segue pro frentista pelos dois lados');
 // o robo: na cutscene entrega o resultado
 function jogar(op){
  J.sairDaCena(false); J.historia.mortos.length=0; J.historia.foto=op.foto||'guardar'; J.historia.galoes=2;
  J.comecarCena('telhado8b');
  const R={cenas:[],falas:[],cutscene:0,chazNoSitio:null};
  for(let k=0;k<120*240;k++){
   const c=J.cena; if(!c.ativa||c.fim) break;
   if(R.cenas[R.cenas.length-1]!==c.id) R.cenas.push(c.id);
   if(c.id==='cinema9'){ J.comecarCena('sitio6',true); continue; }   // a Cena 9 tem o teste dela (testar_cena9_cinema.js)
   const d=J.dialogo, T=c.c8b||{};
   if(d.ativo&&d.mostrado>=d.texto.length&&k%40===0){ R.falas.push(d.texto); J.avancarFala(); }
   if(T.naCutscene){ R.cutscene++; if(R.cutscene===20){ J.decidiu8b(op.r.escolha,op.r.machucado); R.aviso=!!J.estadoCena().avisoDeRelacao; } if(R.cutscene===60) J.terminarCutscene8b(op.r); }
   if(c.id==='sitio6'){ if(R.chazNoSitio===null){ R.chazNoSitio=!c.atores.chaz.oculto; const rel=JSON.stringify(J.montarEstado().cena.relacoes); const m=rel.match(/"chaz[^"]*lm[^"]*":\D*(\d+)|"lm[^"]*chaz[^"]*":\D*(\d+)/); R.am=m?+(m[1]||m[2]):null; R.rel=rel; } if(c.falando&&c.falando.quem==='chaz') R.chazFalou=true; }
   if(k%30===0) J.desenhar();
   J.atualizar(dt);
  }
  R.fim=J.cena.fim; R.h=JSON.parse(JSON.stringify(J.historia)); return R;
 }
 const vaiAteSitio=(R,n)=>ok(R.cenas.includes('sitio6')&&R.fim&&R.cutscene>0,n+': passa pela cutscene e vai ate o sitio ('+R.cenas.join(' > ')+')');
 let R=jogar({r:{escolha:'puxar'}});
 ok(R.h.machucado===0,'sem errar, o LM chega inteiro');
 vaiAteSitio(R,'puxar');
 ok(R.aviso,'a amizade aparece na hora da escolha, com a cutscene ainda rodando');
 ok(R.h.mortos.length===0&&R.h.galoes===1&&R.h.frentista==='puxou'&&R.chazNoSitio===true&&R.chazFalou,'puxar: um galao a menos, o Chaz esta no sitio');
 ok(R.am===6,'puxar: a confianca sobe ('+R.am+', '+R.rel+')');
 R=jogar({r:{escolha:'atras',toma:true}});
 vaiAteSitio(R,'ir atras e tomar');
 ok(R.h.mortos.length===0&&R.h.frentista==='tomou'&&R.h.galoes===2&&R.chazNoSitio===true&&R.am===2,'ir atras e tomar: o galao volta, o Chaz vive e a confianca cai muito ('+R.am+')');
 R=jogar({r:{escolha:'atras',toma:false}});
 ok(R.h.mortos.length===0&&R.h.frentista==='deixou'&&R.h.galoes===1&&R.am===2,'ir atras e deixar: galao fica com o frentista, confianca '+R.am);
 R=jogar({r:{escolha:'tempo',machucado:4}});
 ok(R.h.machucado===4,'os erros da corrida ficam na historia (machucado '+R.h.machucado+')');
 vaiAteSitio(R,'tempo zerado');
 ok(R.h.mortos.length===0&&R.h.frentista==='travou'&&R.h.galoes===1&&R.chazNoSitio===true&&R.am===2,'sem escolher: o Chaz sobe sozinho, perde o galao e a confianca ('+R.am+')');
 R=jogar({r:{escolha:'puxar'},foto:'jogar'});
 ok(R.cenas.join()==='telhado8b,fotoChao8,cinema9,sitio6','quem jogou a foto fora ve ela no fim ('+R.cenas.join(' > ')+')');
 { J.sairDaCena(false); J.historia.frentista=null; J.historia.galoes=2; J.comecarCena('telhado8b'); for(let k=0;k<30;k++) J.atualizar(dt); J.decidiu8b('puxar',1); J.pularCena(); ok(J.historia.frentista==='puxou'&&J.historia.galoes===1&&J.historia.machucado===1,'pular a cena depois de escolher: a escolha vale'); }
 // o sitio sem quem morreu continua funcionando (pra quando uma cena matar alguem)
 J.sairDaCena(false); J.historia.mortos.push('chaz'); J.comecarCena('sitio6'); { let falou=false; for(let k=0;k<120*200&&J.cena.ativa&&!J.cena.fim;k++){ const d=J.dialogo; if(d.ativo&&d.mostrado>=d.texto.length&&k%40===0) J.avancarFala(); if(J.cena.falando&&J.cena.falando.quem==='chaz') falou=true; J.atualizar(dt); } ok(J.cena.atores.chaz.oculto&&!falou,'com o Chaz morto, o sitio nao mostra nem deixa ele falar'); }
 J.historia.mortos.length=0;
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},50);
