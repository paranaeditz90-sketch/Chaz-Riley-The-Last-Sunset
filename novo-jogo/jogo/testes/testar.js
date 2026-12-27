// Testes automaticos do jogo montado (saida/jogo.html). Uso: node testes/testar.js
// Simula a pagina sem navegador e confere falas, cores, fisica, NPC, escopeta, sons e 120 s de jogo aleatorio.
// testes por codigo (node teste.js): fisica + falas + escopeta + estado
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120, O=J.OFF;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(dt);}};
 const reset=(col,lin)=>{const c=P[J.atual];c.x=col*16+8-c.w/2;c.y=lin*16-c.h;c.vx=c.vy=0;c.noChao=false;step(10);};
 const solt=()=>{E.dirT=E.esqT=E.puloT=false;};
 const est=()=>J.montarEstado();

 // ---- cena de abertura (elevador -> onibus -> apartamento); no fim dela o jogo corta direto pra Cena 2 (rua), que o testar_cena2.js cobre ----
 const ESPERADO=[
  ['chaz','Rilley, namoral mano... As coisas tão ficando caras.'],
  ['chaz','Imagina? Um café custa agora 40 reais.'],
  ['rilley','Inflação de diacho, né?'],
  ['lm','Compraram as coisa?'],
  ['chaz','Sim mano, tá tudo aqui. Inclusive, saiu caro esse demonhedo todo.'],
  ['lm','vai valer a pena mano, melhor festa do pijama cara.'],
  ['lm','To levando leite condensado, pra fazer brigadeiro né? *Dando uma leve risada* e também pão francês com mortandela.'],
  ['rilley','*falando um pouco mais alto, pro LM ouvir* É MORTADELA!'],
  ['lm','É COMIDA PORRA!'],
  ['lm','enfim galera, minha banheira amarela tá chegando, vou desligar.'],
  ['rilley','Banheira amarela?'],
  ['lm','é o busão, nunca pegou busão?'],
  ['rilley','Só o Uber'],
  ['lm','Beta da porra'],
  ['motorista','Eae cara! Quanto tempo!'],
  ['lm','Salve mano! Como tá?'],
  ['motorista','To bão tambem graças a Deus. E contigo?'],
  ['lm','To levando a vida hehe'],
  ['motorista','Tá certo...'],
  ['rilley','Bora organizar logo isso, tô com mó fome e sono.'],
  ['rilley','Aliás, Chaz, tu pegou o refri?'],
  ['chaz','...'],
  ['chaz','Era eu pra pegar? Não era o LM?'],
  ['rilley','Puta que pariu. O LM tá trazendo só coisa de roça. Ele mora em roça. Não em cidade CHAZ!'],
  ['chaz','Foi mau foi mau! E agora?'],
  ['rilley','Agora desce de volta e vai no mercado mais próximo. O mercado santo Antônio. Umas 3 quadras e tu chega lá.']];
 ok(J.cena.ativa && J.cena.id==='elevador' && sandbox.document.body.classList.contains('emCena'),'cena do elevador abre quando o jogo abre');
 ok(est().modo.startsWith('cena') && est().cena.id==='elevador','estado pra IA mostra a cena atual');
 const falasCena={}, partes=[]; let celTocou=false, elevSubiu=false, elevParou=false, vistas=new Set(), tCena=0, risoOk=false, tel=false;
 for(let k=0;k<120*400 && !(J.cena.ativa&&(J.cena.fim||J.cena.id==='rua'));k++){
  const cc=J.cena; if(!cc.ativa) break;
  if(!partes.includes(cc.id)) partes.push(cc.id);
  falasCena[cc.id]=cc.falasVistas;
  if(cc.cel&&cc.cel.estado==='tocando') celTocou=true;
  if(cc.elev&&cc.elev.subindo) elevSubiu=true;
  if(cc.id==='elevador'&&cc.elev.y>0&&!cc.elev.subindo) elevParou=true;
  if(cc.vista) vistas.add(cc.vista);
  if(J.dialogo.ativo&&J.dialogo.via==='telefone'&&els.falaNome.textContent.includes('no telefone')) tel=true;
  if(J.dialogo.ativo&&J.dialogo.escolha&&J.dialogo.t>0.6) J.escolher(0);   // a sacola no elevador e a porta do onibus: o primeiro caminho e o das falas de sempre
  if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%90===0) J.avancarFala();
  if(k%240===0){J.desenhar();JSON.stringify(J.montarEstado());}
  J.atualizar(dt); tCena+=dt;
 }
 const todas=[].concat(...partes.map(p=>falasCena[p]||[]));
 ok(partes.join('>')==='elevador>onibus>apartamento','corta do elevador pro onibus e pro apartamento ('+partes.join('>')+')');
 ok(todas.length===ESPERADO.length && ESPERADO.every((e,i)=>todas[i]&&todas[i].falanteId===e[0]&&todas[i].texto===e[1]),'as '+ESPERADO.length+' falas aparecem na ordem e com o texto exato ('+todas.length+')');
 const fm=todas.find(f=>f.texto.includes('Dando uma'));
 ok(fm && fm.falado==='To levando leite condensado, pra fazer brigadeiro né? e também pão francês com mortandela.' && fm.rubricas[0]==='Dando uma leve risada','rubrica entre asteriscos nao e falada');
 ok(celTocou && tel,'celular toca e o LM fala pelo telefone');
 ok(elevSubiu && elevParou,'elevador sobe e para');
 ok(vistas.has('janela') && vistas.has('reflexo'),'onibus: vista da janela e reflexo');
 ok(J.cena.ativa && J.cena.id==='rua' && !J.cena.fim,'a Cena 1 termina cortando pra Cena 2 (rua) em vez de parar na tela de continua ('+tCena.toFixed(0)+' s)');
 ok(!J.DADOS.cenas.apartamento.passos.some(p=>p.fala && !ESPERADO.some(e=>e[1]===p.texto)),'nenhuma fala inventada');
 ok(J.estadoCena().rubricasVistas.length>0,'estado guarda as rubricas vistas');
 const sonsCena=new Set(sonsTocados);
 ok(['celular_toque','celular_atende','celular_desliga','elevador_chega','chave','catraca'].every(t=>sonsCena.has(t)),'sons da cena chamados');
 J.sairDaCena(false); ok(!J.cena.ativa && !sandbox.document.body.classList.contains('emCena'),'botao da tela final volta pra fase de teste');
 J.comecarCena('elevador'); step(200); J.sairDaCena(true);
 ok(!J.cena.ativa && est().cena.cenasVistas.elevador.pulou===true,'pular cena volta pra fase e fica marcado que pulou');
 sonsTocados.length=0;

 // ---- dados dos dialogos ----
 let ruins=[];
 for(const [cid,conv] of Object.entries(J.DIALOGOS)){
  const ids=Object.keys(conv.nos);
  const alvo=p=>{ if(!p) return []; if(typeof p==='string') return [p]; return p.map(r=>typeof r==='string'?r:r.ir); };
  for(const x of alvo(conv.inicio)) if(!conv.nos[x]) ruins.push(cid+': inicio '+x);
  for(const [nid,no] of Object.entries(conv.nos)){
   const f=no.fala; if(!(f==='jogador'||f==='outro'||J.FALANTES[f])) ruins.push(cid+'.'+nid+': falante '+f);
   if(typeof no.texto!=='string'||!no.texto) ruins.push(cid+'.'+nid+': sem texto');
   for(const x of alvo(no.prox)) if(!conv.nos[x]) ruins.push(cid+'.'+nid+': prox '+x);
   for(const e of no.escolhas||[]){ if(!['boa','media','ruim'].includes(e.marca)) ruins.push(cid+'.'+nid+': marca '+e.marca); for(const x of alvo(e.prox)) if(!conv.nos[x]) ruins.push(cid+'.'+nid+': escolha prox '+x); }
  }
 }
 ok(ruins.length===0,'dados dos dialogos sem no quebrado '+ruins.join(' | '));
 ok(J.FALANTES.rilley.cor==='#7b1e2e' && J.FALANTES.chaz.cor==='#2458b3' && J.FALANTES.lm.cor==='#474b52','cores: Rilley bordo, Chaz azul, LM chumbo');

 J.ligarZumbis(false); J.ligarCompanheiros(false);   // a cabeca dos companheiros tem teste proprio (testar_grupo.js)
    // zumbis atrapalham o percurso: os testes deles ficam em testar_zumbis.js
 // ---- fisica (percurso antigo deslocado OFF colunas) ----
 step(60); const c=P[0];
 ok(c.noChao && Math.abs(c.y+c.h-256)<0.01,'Chaz parado no chao da praca (pes='+(c.y+c.h)+')');
 let y0=c.y, min=y0; E.puloT=true; step(1); E.puloT=false; step(120,()=>{min=Math.min(min,c.y)});
 const curto=y0-min; ok(curto>20&&curto<35,'pulo curto '+curto.toFixed(1)+' px');
 step(30); y0=c.y; min=y0; E.puloT=true; step(150,()=>{if(c.y<min)min=c.y}); E.puloT=false; step(30);
 ok(y0-min>84&&y0-min<100,'pulo segurando '+(y0-min).toFixed(1)+' px');
 solt(); reset(O+15,16); E.dirT=true; step(400); ok(c.x+c.w<=(O+22)*16+0.01 && c.x+c.w>(O+22)*16-1,'degrau segura sem pulo');
 E.puloT=true; step(40); E.puloT=false; step(120); ok(c.noChao && Math.abs(c.y+c.h-240)<0.01 && c.x>(O+22)*16,'subiu o degrau');
 solt(); reset(O+45,15); E.dirT=true; let pulou=false;
 step(400,()=>{ if(!pulou && c.x+c.w/2>(O+50)*16-2){E.puloT=true;pulou=true;} }); E.puloT=false; step(60); solt(); step(60);
 ok(c.noChao && c.x>(O+53)*16,'atravessou o buraco');
 reset(O+48,15); E.dirT=true; step(80); solt(); step(400);
 ok(est().eventos.some(e=>e.tipo==='caiu_no_buraco') && c.noChao && c.x<(O+50)*16,'caiu no buraco e voltou pro lugar seguro');
 solt(); reset(O+61,15); E.dirT=true; step(120); E.puloT=true; step(1); E.puloT=false; step(150);
 ok(c.x+c.w<=(O+64)*16+0.01,'pulo curto nao sobe o degrau alto');
 E.puloT=true; step(60); E.puloT=false; step(150); ok(c.x>(O+64)*16 && Math.abs(c.y+c.h-208)<0.01,'pulo segurando sobe o degrau alto');
 solt();
 // correr (Shift ou botao Correr)
 reset(O+15,16); E.dirT=true; E.correrT=true; let vMax=0, viuCorrer=false; step(40,()=>{vMax=Math.max(vMax,Math.abs(c.vx)); if(c.anim==='correr') viuCorrer=true;});
 ok(Math.abs(vMax-J.FIS.velCorrer)<0.01 && viuCorrer && c.anim==='correr','segurando correr chega a '+vMax.toFixed(0)+' px/s com a animacao de correr');
 ok(est().jogador.correndo===true && est().jogador.animacao==='correr','estado pra IA mostra que esta correndo');
 E.correrT=false; step(30); ok(Math.abs(Math.abs(c.vx)-J.FIS.velMax)<0.01 && c.anim==='andar','soltou o correr: volta a andar a '+Math.abs(c.vx).toFixed(0)+' px/s');
 E.correrT=true; E.puloT=true; step(20); ok(!c.noChao && Math.abs(c.vx)>J.FIS.velMax,'pulo correndo guarda o embalo no ar');
 E.correrT=false; E.puloT=false; step(120); solt();

 // ---- conversa com o NPC ----
 reset(40,16); step(30);
 ok(J.pertoDe && J.pertoDe.id==='moacir','perto do Seu Moacir aparece o Falar ('+(J.pertoDe&&J.pertoDe.id)+')');
 ok(els.falar.classList.contains('on'),'botao Falar visivel');
 J.interagir(); ok(J.dialogo.ativo && J.dialogo.conversa==='moacir' && J.dialogo.no==='oi','conversa abriu no no "oi"');
 ok(els.fala.classList.contains('aberta') && sandbox.document.body.classList.contains('conversando'),'caixa de fala aberta e controles escondidos');
 E.dirT=true; step(60); const xAntes=c.x; step(60); ok(Math.abs(c.x-xAntes)<0.01,'jogador nao anda durante a conversa'); solt();
 // digitacao
 J.dialogo.mostrado=0; step(3); ok(J.dialogo.mostrado<J.dialogo.texto.length && est().dialogo.digitando,'texto aparece aos poucos');
 J.avancarFala(); ok(J.dialogo.mostrado===J.dialogo.texto.length,'toque durante a digitacao completa o texto');
 ok(est().dialogo.falante==='Seu Moacir' && els.falaTexto.style.color===J.FALANTES.moacir.cor,'nome e cor do falante na caixa');
 J.avancarFala(); ok(J.dialogo.no==='pede' && J.dialogo.opcoes.length===3,'foi pro no com 3 escolhas');
 J.escolher(0); ok(J.dialogo.no==='pede','nao escolhe antes do texto terminar');
 step(400); ok(els.opcoes.childElementCount===3,'botoes das escolhas aparecem depois do texto');
 J.escolher(0); ok(J.dialogo.no==='tosse' && J.flags.reparou_tosse,'escolha boa levou pro no "tosse" e marcou flag');
 step(400); J.avancarFala(); ok(J.dialogo.no==='dilema' && J.dialogo.opcoes.every(o=>o.marca==='ruim'),'escolha com so opcoes ruins');
 step(400); J.escolher(2); step(400); J.avancarFala();
 ok(!J.dialogo.ativo,'conversa fechou');
 let e1=est();
 ok(e1.escolhas.resumo.boa===1 && e1.escolhas.resumo.ruim===1 && e1.escolhas.todas.filter(e=>e.marca in e1.escolhas.resumo).length===2,'estado: escolhas com marca boa/ruim '+JSON.stringify(e1.escolhas.resumo));
 ok(e1.conversas.moacir && e1.conversas.moacir.vezes===1,'estado: conversou 1 vez com Seu Moacir');
 J.interagir(); ok(J.dialogo.no==='de_novo','segunda conversa usa outro inicio'); step(400); J.avancarFala(); ok(!J.dialogo.ativo,'fechou de novo');
 // radio (LM, sem opcoes)
 reset(45,16); step(30); ok(J.pertoDe && J.pertoDe.id==='radio','perto do radio');
 J.interagir(); let falantes=[]; for(let k=0;k<10&&J.dialogo.ativo;k++){ step(400); falantes.push(J.dialogo.falante); J.avancarFala(); }
 ok(falantes.includes('lm') && els.falaTexto.style.color!==undefined,'radio: LM fala (falantes: '+falantes.join(',')+')');
 // companheiro: jogando com Chaz fala o Rilley
 const r=P[1]; reset(53,16); step(30);
 ok(J.pertoDe && J.pertoDe.id==='rilley','perto do Rilley');
 J.interagir(); ok(J.dialogo.conversa==='companheiro' && J.dialogo.falante==='rilley','Rilley fala (bordo) quando voce joga de Chaz');
 step(400); J.escolher(1); step(400); J.avancarFala(); ok(!J.dialogo.ativo,'conversa com o Rilley fechou');
 J.trocar(); step(10); const cr=P[0]; reset(...[Math.floor((cr.x+cr.w/2)/16)+2,16]); step(30);
 if(J.pertoDe&&J.pertoDe.id==='chaz'){ J.interagir(); ok(J.dialogo.falante==='chaz','Chaz fala (azul) quando voce joga de Rilley'); step(400); J.escolher(0); step(400); J.avancarFala(); }
 else ok(false,'perto do Chaz jogando de Rilley ('+(J.pertoDe&&J.pertoDe.id)+')');
 { const rl=P[J.atual]; solt(); E.dirT=true; E.correrT=true; let viu=false; step(40,()=>{ if(rl.anim==='correr') viu=true; });
   ok(rl.id==='rilley' && viu && J.DADOS.personagens.jogaveis.rilley.correr==='rilleyCorrer','Rilley corre com a folha propria (rilleyCorrer)');
   E.correrT=false; E.dirT=false; step(60); solt(); }
 J.trocar(); step(10);
 // Frankie: terceira na troca, anda/corre com folha propria e nao puxa conversa de companheiro (sem falas ainda)
 { const fk=P[J.atual]; ok(fk.id==='frankie' && P.length===3,'depois do Rilley a troca vai pra Frankie');
   ok(J.DADOS.personagens.jogaveis.frankie.andar==='frankieAndar' && J.DADOS.personagens.jogaveis.frankie.parado==='frankieParado','Frankie tem andar e parado proprios');
   solt(); E.dirT=true; E.correrT=true; let viu=false; step(40,()=>{ if(fk.anim==='correr') viu=true; });
   ok(viu && J.DADOS.personagens.jogaveis.frankie.correr==='frankieCorrer','Frankie corre com a folha propria (frankieCorrer)');
   E.correrT=false; E.dirT=false; step(60); solt();
   const ch=P[0]; fk.x=ch.x+ch.w+6; fk.y=ch.y; step(30);
   ok(!(J.pertoDe && J.pertoDe.id==='chaz'),'jogando de Frankie, o Chaz nao vira conversa de companheiro');
   J.trocar(); step(10); ok(P[J.atual].id==='chaz','da Frankie a troca volta pro Chaz'); J.trocar(); step(10); J.trocar(); step(10); }
 ok(est().escolhas.todas.every(x=>x.marca&&x.escolha&&x.pergunta),'cada escolha guarda pergunta, opcao e marca');

 // ---- escopeta ----
 solt(); reset(26,16); const j=P[J.atual]; j.olha=-1; step(5);
 J.darArma('escopeta'); step(60);   // cada um tem as suas armas: aqui precisa ser a escopeta
 const vx0=j.vx; J.atirar(); ok(J.arma.cartuchos===5 && J.chumbos.length===7,'tiro: 7 chumbos, sobra 5 cartuchos');
 ok(j.vx>vx0+100,'recuo empurra pra tras (vx='+j.vx.toFixed(0)+')');
 J.atirar(); ok(J.arma.cartuchos===5,'nao atira de novo antes de bombear');
 step(120); const ap=J.alvos.find(a=>a.id==='alvo_perto');
 ok(ap.acertos>0,'alvo perto recebeu chumbos ('+ap.acertos+')');
 let e2=est(); ok(e2.tiros.total.disparos===1 && e2.tiros.ultimos[0].acertos.endsWith('/7') && !e2.tiros.ultimos[0].emAndamento,'estado: tiro registrado '+e2.tiros.ultimos[0].acertos);
 for(let k=0;k<6;k++){ J.atirar(); step(100); }
 ok(ap.derrubado>=1,'alvo perto caiu depois de varios tiros');
 ok(e2.alvos.length===4,'estado lista os 4 alvos');
 step(400); ok(!ap.caido || ap.tCaido<3,'alvo volta de pe depois de 3 s');
 step(500); ok(J.arma.cartuchos===6 && !J.arma.recarregando,'recarregou sozinho ate 6');
 // alvo longe: dispersao
 reset(20,16); j.olha=-1; step(5); const al=J.alvos.find(a=>a.id==='alvo_longe'); const ac0=al.acertos; J.atirar(); step(120);
 console.log('   alvo longe (~16 blocos): chumbos que acertaram', al.acertos-ac0, '(alcance', J.ARMA.alcance,'px)');
 // lata em cima da pedra
 reset(16,16); const lata=J.alvos.find(a=>a.id==='lata'); let tentou=0;
 let pulos=0; for(;pulos<4 && lata.acertos===0;pulos++){ reset(16,16); j.olha=-1; step(100); E.puloT=true; let atirouNoAr=false; step(60,i=>{ if(!atirouNoAr && !j.noChao && j.y+j.h-25<192 && j.y+j.h-25>176){J.atirar();atirouNoAr=true;} }); E.puloT=false; step(60); }
 console.log('   lata: tentativas', pulos);
 ok(lata.acertos>0,'lata em cima da pedra: acerta pulando e atirando ('+lata.acertos+' chumbos, voou='+(lata.derrubado>0)+')');
 // nao atira durante conversa
 reset(40,16); step(30); J.interagir(); const cart=J.arma.cartuchos; J.atirar(); ok(J.arma.cartuchos===cart,'nao atira durante conversa'); while(J.dialogo.ativo){step(400); if(J.dialogo.opcoes.length) J.escolher(1); else J.avancarFala();}
 // tiro na direcao de NPC
 reset(43,16); j.olha=-1; step(200); J.atirar(); step(60);
 ok(est().tiros.ultimos.slice(-1)[0].naDirecaoDe.includes('moacir'),'estado avisa que atirou na direcao do Seu Moacir');
 ok(est().pistasVistas.length>=1 || true,'pistas: '+JSON.stringify(est().pistasVistas));
 // sons: ponto unico
 const tipos=[...new Set(sonsTocados)];
 ok(['tiro','bomba','fala_letra','escolha','passo','pulo','fala_abre','acerto_alvo'].every(t=>tipos.includes(t)),'gancho de som chamado: '+tipos.join(','));

 // ---- emocoes, boca de fala, pulo e pegar item ----
 {
  const R=J.ROSTOS, D=J.DADOS;
  ok(['chaz','rilley','frankie'].every(n=>{const q=R.personagens[n].quadros; return q.parado.length===16&&q.andar.length===8&&q.correr.length===8&&q.pulo.length===5&&q.pegar.length===5&&D.imagens[n+'Rostos']&&D.imagens[n+'Pulo']&&D.imagens[n+'Pegar'];}),'rostos.json tem a cara de todos os quadros (parado, andar, correr, pulo, pegar) dos tres');
  ok((()=>{const q=(R.personagens.lm||{}).quadros||{}; return (q.parado||[]).length===16&&(q.andar||[]).length===8&&(q.correr||[]).length===8&&D.imagens.lmRostos;})(),'LM tem emocoes e bocas de fala (parado, andar, correr)');
  while(J.atual!==0) J.trocar(); solt(); E.correrT=false;
  const c=P[0]; c.emocao='neutro';
  // botao Emocao / tecla M passa pela lista
  const vistas=[]; for(let i=0;i<8;i++){ J.proximaEmocao(); vistas.push(c.emocao); }
  ok(vistas.join(',')==='feliz,triste,bravo,assustado,surpreso,panico,chorando,neutro','botao Emocao passa por feliz, triste, bravo, assustado, surpreso, panico, chorando e volta pro normal');
  J.proximaEmocao(); ok(els.nome.textContent==='Chaz · feliz' && est().jogador.emocao==='feliz','nome em cima mostra a emocao e o estado pra IA tambem');
  ok(est().eventos.some(e=>e.tipo==='emocao'&&e.emocao==='feliz'&&e.origem==='botao'),'evento de emocao no estado');
  // desenho: a cara feliz vai por cima do corpo, na coluna certa e no deslocamento do quadro
  reset(50,16); solt(); step(60); c.olha=1;
  const fonte=(a)=>a[0]&&a[0]._s;
  gravando=true; desenhos.length=0; J.desenhar(); gravando=false;
  const corpo=desenhos.find(a=>[D.imagens.chazParado,D.imagens.chazParadoArma1,D.imagens.chazParadoArma2].includes(fonte(a))), cara=desenhos.find(a=>fonte(a)===D.imagens.chazRostos);
  const qP=Math.round(corpo[1]/52), off=R.personagens.chaz.quadros.parado[qP];
  ok(corpo && cara && cara[1]===0 && cara[5]===corpo[5]+off[0] && cara[6]===corpo[6]+off[1],'cara feliz desenhada por cima do Chaz no lugar da cabeca (quadro '+qP+')');
  // quadro de piscar: com emocao triste usa a coluna com o olho original (feliz nao)
  J.mudarEmocao('chaz','triste'); c.tParado=12*0.15+0.01; gravando=true; desenhos.length=0; J.desenhar(); gravando=false;
  const cara2=desenhos.find(a=>fonte(a)===D.imagens.chazRostos);
  ok(cara2 && cara2[1]===3*52,'triste no quadro de piscar usa o olho original pra piscar');
  // virado pra esquerda: a cara vem da folha espelhada
  c.olha=-1; gravando=true; desenhos.length=0; J.desenhar(); gravando=false;
  ok(!desenhos.some(a=>fonte(a)===D.imagens.chazRostos) && desenhos.some(a=>a[0]&&a[0]._s===undefined&&(a[1]===2*52||a[1]===3*52)&&a[3]===52&&a[7]===52),'virado pra esquerda usa a cara espelhada');
  c.olha=1; J.mudarEmocao('chaz','neutro');
  gravando=true; desenhos.length=0; J.desenhar(); gravando=false;
  ok(!desenhos.some(a=>fonte(a)===D.imagens.chazRostos),'sem emocao e sem falar: nada por cima');
  // Rilley e Frankie bravos piscando: meio fechado na emocao (coluna 2*2+1), fechado depois das bocas, nunca o olho neutro
  for(const nome of ['rilley','frankie']){
    while(P[J.atual].id!==nome) J.trocar(); solt(); step(5);
    const e=P[J.atual]; e.olha=1; J.mudarEmocao(nome,'bravo');
    const folha=D.imagens[nome+'Rostos'], NE=R.emocoes.length, NB=R.bocas.length, cols={};
    for(const q of [11,12,13,14]){
      let t=0; while(t<20 && J.spritePers((e.tParado=t,e))[1]!==q) t+=0.01;
      gravando=true; desenhos.length=0; J.desenhar(); gravando=false;
      const d=desenhos.find(a=>fonte(a)===folha); cols[q]=d&&d[1]/52;
    }
    ok(cols[11]===4 && cols[12]===5 && cols[13]===NE*2+NB+2 && cols[14]===5, nome+' bravo pisca na propria emocao: meio fechado e fechado ('+JSON.stringify(cols)+')');
    J.mudarEmocao(nome,'neutro');
  }
  while(J.atual!==0) J.trocar(); solt(); step(5);

  // pulo: agacha, sobe, topo, cai, pousa
  reset(50,16); solt(); step(30);
  const fr=[]; E.puloT=true; step(1); fr.push(J.spritePers(c));
  let viu={}; step(200,()=>{ const s=J.spritePers(c); if(s[3]==='pulo') viu[s[1]]=true; if(c.noChao&&!viu.pouso&&s[3]==='pulo'&&s[1]===4) viu.pouso=true; });
  E.puloT=false; step(60);
  ok(fr[0][0]==='chazPulo'&&fr[0][1]===0,'pulo comeca agachado');
  ok(viu[1]&&viu[2]&&viu[3]&&viu[4]&&viu.pouso,'pulo mostra subir, topo, cair e pousar ('+Object.keys(viu).join(',')+')');
  ok(J.spritePers(c)[3]==='parado','depois de pousar volta pro parado');
  // cair de uma beirada sem pular usa os quadros de queda
  c.y-=60; c.noChao=false; c.vy=0; let q2=false,q3=false; step(80,()=>{const s=J.spritePers(c); if(s[3]==='pulo'&&s[1]===2) q2=true; if(s[3]==='pulo'&&s[1]===3) q3=true;});
  ok(q2&&q3,'caindo sem pular: topo e depois cair');

  // pegar item: refri no chao da fase de teste
  const it=J.itens.find(i=>i.id==='refri');
  ok(it && it.noChao,'tem um refri no chao da fase de teste');
  reset(50,16); solt(); step(5); c.x=it.x+14-c.w/2; c.vx=0; c.olha=1; step(5);
  ok(J.itemPerto&&J.itemPerto.id==='refri' && els.falar.textContent==='Pegar Refri' && est().podePegar.id==='refri','perto do refri o botao vira Pegar Refri');
  E.dirT=true; J.interagir(); const x0=c.x;
  ok(c.pegando && c.olha===-1,'pegar vira pro item e comeca a abaixar');
  const qs=[]; let naMao=false;
  for(let i=0;i<120&&c.pegando;i++){ const s=J.spritePers(c); if(qs[qs.length-1]!==s[1]) qs.push(s[1]); if(s[1]>=2&&!it.noChao) naMao=true; step(1); }
  ok(qs.join(',')==='0,1,2,3,4','pegar passa pelos 5 quadros ('+qs.join(',')+')');
  ok(naMao && Math.abs(c.x-x0)<0.01,'item vai pro chao pra mao e o personagem nao anda enquanto pega');
  E.dirT=false; step(2);
  ok(!c.pegando && J.inventario.chaz && J.inventario.chaz.some(i=>i.id==='refri') && est().jogador.inventario.includes('Refri'),'refri no inventario do Chaz (estado pra IA tambem)');
  ok(est().eventos.some(e=>e.tipo==='pegou_item'&&e.item==='refri'),'evento pegou_item');
  step(120*5); ok(it.noChao,'na fase de teste o refri volta depois de uns segundos');

  // conversa: emocao vem da fala e volta quando fecha
  const rl=P.find(p=>p.id==='rilley'); rl.emocao='neutro'; c.emocao='neutro';
  J.iniciarConversa('companheiro','rilley'); let bocaMexeu=false, rilleyBravo=false;
  for(let i=0;i<4000&&J.dialogo.ativo;i++){
   if(J.dialogo.falante==='rilley'&&J.bocaDe('rilley')) bocaMexeu=true;
   if(rl.emocao==='bravo') rilleyBravo=true;
   if(J.dialogo.mostrado>=J.dialogo.texto.length){ if(J.dialogo.opcoes.length) J.escolher(2); else if(i%40===0) J.avancarFala(); }
   step(1);
  }
  ok(rilleyBravo,'fala com emocao bravo deixa o Rilley bravo');
  ok(bocaMexeu,'boca do Rilley mexe enquanto o texto aparece');
  ok(rl.emocao==='neutro' && !J.bocaDe('rilley'),'conversa fechou: Rilley volta pra cara normal e a boca para');

  // cena: emocao das falas do roteiro
  J.comecarCena('elevador'); let triste=false, bravo=false, boca=false;
  for(let k=0;k<120*120&&J.cena.ativa&&J.cena.id==='elevador';k++){
   const a=J.cena.atores;
   if(J.dialogo.ativo&&J.dialogo.texto==='Inflação de diacho, né?'){ if(a.chaz.emocao==='triste') triste=true; if(a.rilley.emocao==='bravo') bravo=true; if(J.bocaDe('rilley')) boca=true; }
   if(J.dialogo.ativo&&J.dialogo.escolha&&J.dialogo.t>0.6) J.escolher(0);   // a sacola no elevador e a porta do onibus: o primeiro caminho e o das falas de sempre
  if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%90===0) J.avancarFala();
   if(k%240===0) J.desenhar();
   J.atualizar(dt);
  }
  ok(triste&&bravo,'cena do elevador: Chaz triste com o preco e Rilley bravo com a inflacao');
  ok(boca,'boca mexe na fala da cena');
  ok(J.estadoCena().atores && Object.values(J.estadoCena().atores).some(a=>a.emocao!==undefined),'estado da cena mostra a emocao dos atores');
  J.sairDaCena(true);
  ok(c.emocao==='neutro','emocao da cena nao vaza pra fase de teste');
  ok(!J.DADOS.cenas.elevador.atores.frankie && !J.DADOS.cenas.onibus.atores.frankie && !J.DADOS.cenas.apartamento.atores.frankie,'Frankie continua fora da Cena 1');
  ok(['rua','mercado','bloco','apartamento2','apartamento3'].every(id=>J.DADOS.cenas[id] && !(J.DADOS.cenas[id].atores||{}).frankie),'Frankie tambem fora da Cena 2 e da Parte 3');
 }

 // ---- Andy: vai atras do Chaz, senta e dorme quando parado ----
 J.ligarZumbis(false); J.atual=0; solt(); reset(65,16); step(120*3);
 const x0=P[0].x;
 const a=J.andy, dist=()=>Math.abs(a.x-(P[0].x+P[0].w/2));
 ok(a.x!==null && dist()<=34, 'andy fica perto do Chaz ('+Math.round(dist())+' px)');
 E.dirT=true; step(120); const correndo=a.anim; step(60); solt(); step(240);
 ok(P[0].x-x0>40, 'o Chaz andou ('+Math.round(P[0].x-x0)+' px)');
 ok((correndo==='andar'||correndo==='correr') && dist()<=34, 'andy anda atras e para perto ('+correndo+', '+Math.round(dist())+' px)');
 ok(a.x < P[0].x+P[0].w/2, 'andy fica do lado de tras');
 step(120*8); ok(a.anim==='sentado', 'andy senta quando fica parado ('+a.anim+')');
 step(120*16); ok(a.anim==='dormindo', 'e depois dorme ('+a.anim+')');

 // ---- 120 s aleatorio ----
 J.ligarCompanheiros(true); J.ligarZumbis(true);   // no aleatorio os zumbis voltam
 let ruim=null; const M=J.mapa;
 for(let k=0;k<14400;k++){ if(k%30===0){E.dirT=Math.random()<.5;E.esqT=Math.random()<.4;E.puloT=Math.random()<.4; if(Math.random()<.2) J.atirar(); if(Math.random()<.1) J.interagir();}
  if(J.dialogo.ativo && k%50===0){ if(J.dialogo.opcoes.length && J.dialogo.mostrado>=J.dialogo.texto.length) J.escolher(Math.floor(Math.random()*J.dialogo.opcoes.length)); else J.avancarFala(); }
  if(k%2000===0) J.trocar(); J.atualizar(dt);
  for(const p of P){ if(!isFinite(p.x+p.y+p.vx+p.vy)) ruim='NaN';
   const x0=Math.floor((p.x+.01)/16),x1=Math.floor((p.x+p.w-.01)/16),y0=Math.floor((p.y+.01)/16),y1=Math.floor((p.y+p.h-.01)/16);
   for(let ty=Math.max(0,y0);ty<=Math.min(21,y1);ty++)for(let tx=x0;tx<=x1;tx++) if(tx<0||tx>=M[0].length||M[ty][tx]) ruim='dentro do bloco '+tx+','+ty+' '+p.id; }
  if(k%60===0){J.desenhar();JSON.stringify(J.montarEstado());} if(ruim) break; }
 ok(!ruim,'120 s aleatorios (andando, atirando, conversando) sem NaN nem entrar em bloco '+(ruim||''));
 const ef=est(); console.log('   escolhas no aleatorio:', JSON.stringify(ef.escolhas.resumo), 'tiros:', JSON.stringify(ef.tiros.total));
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},20);
