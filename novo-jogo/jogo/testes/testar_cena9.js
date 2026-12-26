// Testes da Cena 9 (a roca) no jogo montado (saida/jogo.html). Uso: node testes/testar_cena9.js
// Joga a cena ate o fim: olhando tudo, indo direto pro bilhete, com o LM machucado e com o Chaz de mal.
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
const tocou=[]; sandbox.aoSom=(e,d)=>tocou.push(e);
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const C=J.DADOS.cenas, S=J.DADOS.sons, md=fs.readFileSync(require('path').join(__dirname,'..','..','planos','roteiro_cena_9.md'),'utf8');
 const FALAS=[['lm','*já descendo do carro* MÃE!'],['lm','Mãe, trouxe os menino!'],['rilley','*da porta* LM? Achou ela?'],['lm','Tem bolo.'],['frankie','O que ele tá fazendo?'],['rilley','*com o bilhete na mão* Esperando.']];
 const ids=['sitio9','casa9','quintal9'], passos=[].concat(...ids.map(k=>C[k].passos));
 ok(JSON.stringify(passos.filter(p=>p.fala).map(p=>[p.fala,p.texto]))===JSON.stringify(FALAS),'as 6 falas palavra por palavra');
 const nomes={lm:'LM',rilley:'Rilley',frankie:'Frankie'};
 ok(FALAS.every(([q,t])=>md.includes(nomes[q]+': '+t)),'falas iguais ao roteiro guardado');
 const BIL='Filho, tu esqueceu a blusa. Vi na TV. Fui te buscar. Não sai daí. Tem bolo.';
 ok(passos.find(p=>p.bilhete).bilhete.join(' ')===BIL&&md.includes(BIL),'o bilhete palavra por palavra');
 const BIL2='Filho, tu esqueceu a blusa. Vi na TV. Te liguei. Fui te buscar. Não sai daí. Tem bolo.';
 ok(passos.find(p=>p.bilhete).bilhete_nao_atendeu.join(' ')===BIL2&&md.includes(BIL2),'quem nao atendeu le "Te liguei.", palavra por palavra');
 ok(!Object.entries(C).some(([k,c])=>!ids.includes(k)&&(c.passos||[]).some(p=>ids.includes(p.para)))&&C.quintal9.passos.some(p=>p.para==='sitio6'),'nenhuma cena da historia corta pra ca (quem entra e a versao cinema)');
 ok(/id="btCena9"/.test(html)&&!J.ORDEM_HISTORIA.some(k=>ids.includes(k)),'a Cena 9 antiga ficou so no botao dela, fora da ordem da historia');
 const usados=['galo','galinha','papel_abre','papel_dobra','papel_teima','porta_range','armario_range','degrau','escada_encosta','telha','pano','passo_terra','passo_madeira','choro_lm','amb_passaros','amb_chiado_tv','ofegar_cachorro_grande','porta_pancada','vida_carro','sacar_longa'];
 ok(usados.every(k=>S[k]&&S[k].arquivos.length),'todo som da cena tem arquivo '+usados.filter(k=>!S[k]||!S[k].arquivos.length));
 function jogar(op){
  J.historia.ligacao=op.ligacao||null;
  J.sairDaCena(false); J.historia.mortos.length=0; J.historia.machucado=op.machucado||0; tocou.length=0;
  if(op.foto){ J.historia.foto='guardar'; J.historia.galoes=2; J.comecarCena('telhado8b'); } else J.comecarCena('sitio9');
  const R={cenas:[],falas:[],dobras:0,som:null,maxVel:0,emo:new Set(),reg:{}};
  for(let k=0;k<120*300;k++){
   const c=J.cena; if(!c.ativa||c.fim) break;
   if(R.cenas[R.cenas.length-1]!==c.id) R.cenas.push(c.id);
   if(c.id==='sitio6'){ R.chegou=true; break; }
   if(c.id==='cinema9'){ R.cenas.pop(); J.comecarCena('sitio9',true); continue; }   // a 8B segue pra versao cinema: aqui, desvia pra antiga
   const d=J.dialogo, q=c.c9||{}, lm=c.atores.lm, jog=c.c2&&c.c2.jog&&!d.ativo, a=c.c7&&c.c7.acao;
   if(c.c8b&&c.c8b.naCutscene) J.terminarCutscene8b(op.foto);
   if(d.ativo&&d.mostrado>=d.texto.length&&k%40===0){ R.falas.push(d.texto); J.avancarFala(); }
   let alvo=null;
   if(jog&&c.id==='sitio9') alvo=0;
   if(jog&&c.id==='casa9'){ const n=c.def.casa9.coisas.find(o=>!q.vistas[o.id]&&(op.tudo||o.id==='bilhete')); if(n) alvo=n.x; if(q.olhando) R.emo.add(J.emocaoDe('lm')); if(q.olhando&&Math.abs(lm.vel)>20) R.andouOlhando=true; R.maxVel=Math.max(R.maxVel,Math.abs(lm.vel)); if(q.olhando||q.leitura) alvo=null; }
   E.dirT=alvo!==null&&lm.x<alvo-4; E.esqT=alvo!==null&&lm.x>alvo+4;
   if(q.leitura) R.leu=q.leitura.linhas.join(' ');
   if(a&&(q.leitura||(alvo!==null&&Math.abs(lm.x-alvo)<=5))) J.fazerAcaoCena();
   if(q.vistas&&c.id==='casa9') R.olhou=Object.keys(q.vistas); if(q.dobra) R.dobras=Math.max(R.dobras,q.dobra.n);
   if(c.id==='casa9'&&q.larga&&c.atores.rilley.bilhete) R.pegou=true;
   if(c.id==='quintal9'){ R.escadaVeio=R.escadaVeio||(q.escada&&q.escada.x<70); R.dy=Math.min(R.dy||0,lm.dy); R.sentou=!!lm.fixo; R.manca=lm.manca; R.chaz={x:c.atores.chaz.x,olha:c.atores.chaz.olha}; R.estrada=R.estrada||!!q.estrada; if(q.estrada) R.fimOk=lm.fixo&&q.telhado; }
   if(k%45===0){ J.desenhar(); J.montarEstado(); }
   J.atualizar(dt);
  }
  E.dirT=E.esqT=false; R.som=new Set(tocou); return R;
 }
 let R=jogar({tudo:true});
 ok(R.chegou&&R.cenas.join()==='sitio9,casa9,quintal9,sitio6','joga ate o fim ('+R.cenas.join(' > ')+')');
 ok(R.falas.length===6,'as 6 falas tocam ('+R.falas.length+')');
 ok(R.olhou.length===6&&R.pegou===true,'olhou a casa, e Rilley pega o bilhete da mesa');
 ok(R.emo.has('triste')&&R.emo.has('feliz')&&R.emo.has('surpreso')&&!R.andouOlhando,'cada coisa tem a sua reacao ('+[...R.emo].join(', ')+')');
 ok(R.dobras===5,'cinco dobras, e a sexta nao vai');
 ok(R.escadaVeio&&R.dy<=-100&&R.sentou&&R.fimOk&&R.estrada,'pega a escada, sobe, senta e a camera mostra a estrada');
 ok(!R.manca&&R.chaz.x<200&&R.chaz.olha<0,'inteiro e de bem: nao manca, e o Chaz esta com os outros olhando pra ele');
 const faltou=['galo','galinha','papel_abre','papel_dobra','papel_teima','porta_range','armario_range','degrau','escada_encosta','telha','pano','passo','tv_desliga','fala_nova'].filter(k=>!R.som.has(k)); ok(!faltou.length,'os sons tocam '+faltou);
 const normal=R.maxVel;
 for(const [l,t] of [[null,BIL],['atendeu',BIL],['deixou',BIL2],['tempo',BIL2]]) { const r=jogar({ligacao:l}); ok(r.chegou&&r.leu===t,'de lado, ligacao '+l+': le "'+r.leu+'"'); }
 R=jogar({machucado:4}); ok(R.chegou&&R.olhou.join()==='bilhete'&&R.manca&&R.maxVel<normal*0.8,'machucado: o LM manca e anda devagar ('+R.maxVel.toFixed(0)+' contra '+normal.toFixed(0)+'), e da pra ir direto no bilhete');
 R=jogar({foto:{escolha:'atras',toma:true,machucado:3}}); ok(R.chegou&&R.cenas[0]==='telhado8b'&&R.cenas[1]==='sitio9','o que veio da 8B vale aqui ('+R.cenas.join(' > ')+')');
 ok(R.manca&&R.chaz.x>400&&R.chaz.olha>0,'quem perdeu a confianca do Chaz: ele fica longe, de costas');
 J.sairDaCena(false);
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},50);
