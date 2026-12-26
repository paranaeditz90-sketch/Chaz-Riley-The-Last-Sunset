// Testes da Cena 4 (Parte 4 do roteiro do LM: corredor4 e apartamento4) no jogo montado (saida/jogo.html). Uso: node testes/testar_cena4.js
// Simula a pagina sem navegador: roda as duas cenas e confere as falas (texto exato), batidas, porta, o aviso de amizade, o jornal na TV com zoom, as retratos em grupo e a tela final.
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
const sonsTocados=[]; sandbox.aoSom=(e,d)=>sonsTocados.push(e); const eventosJogo=[]; sandbox.aoEvento=(e,d)=>eventosJogo.push({e,d});
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const est=()=>J.montarEstado(), estC=()=>J.montarEstado().cena;
 const FALAS_CORREDOR=[
  ["rilley","Frankie? Tá viva? Os meninos já tão lá na festa do pijama..."],
  ["frankie","*abrindo a porta* Ué? Não era amanhã?!"],
  ["rilley","Não... E quem falou que era amanhã?"],
  ["frankie","o Chaz..."],
  ["frankie_rilley","Filha da puta."],
  ["rilley","Enfim, bora?"],
  ["frankie","Já nasci pronta!"]];
 const FALAS_AP=[
  ["frankie_rilley","CHAZ!"],
  ["lm","Se fudeu Chaz *rindo*"],
  ["chaz","EU NAO FIZ NADA!"],
  ["frankie","OQUE TU NAO FEZ, TU FALOU QUE ERA AMANHÃ"],
  ["chaz","EU SOU UMA VITIMA! A CULPA É DO LM!"],
  ["lm","O QUE? O QUE EU FIZ?!!"],
  ["chaz","..."],
  ["chaz","pior que é, o que exatamente ele fez?"],
  ["lm","TU QUE FEZ!"],
  ["frankie","Tu falou que era amanhã o dia da festa do pijama..."],
  ["chaz","AHHH...."],
  ["chaz","Tendi."],
  ["apresentador","Boa noite. Estamos em plantão extraordinário."],   // INVENTADA (introducao do jornal), precisa do OK do LM
  ["apresentadora","Nossa equipe está ao vivo na região central. Vamos para lá."],   // INVENTADA, idem
  ["reporter","Interrompemos nossa programação com informações urgentes."],
  ["reporter","As autoridades de saúde e a Polícia Militar acabam de decretar estado de emergência na região central após uma onda repentina de agressões extremas."],
  ["reporter","Testemunhas relatam que os agressores apresentam comportamento errático, insensibilidade à dor e tentam morder as vítimas."],
  ["reporter","O Ministério da Saúde ainda não confirmou se há relação com o surto viral registrado mais cedo nos hospitais, mas orienta que todos permaneçam em casa, tranquem portas e janelas e evitem qualquer contato físico com pessoas feridas ou desorientadas."],
  ["todos","..."],
  ["lm","Temporada nova de COVID-19?"],
  ["chaz","Sei lá, mas é bom nois ficar trancado hoje."],
  ["lm","Porra... Aí complica né?"],
  ["frankie","Odeio ficar em casa sozinha..."],
  ["lm","Odeio ficar sem café."],
  ["rilley","*encarando LM* "],
  ["lm","que foi?"]], FALAS_JANELA=[["chaz","LM, cadê o leite condensado?"],["rilley","Aquilo tá carregado?"],["lm","Tá."],["rilley","Me dá as balas."],["rilley","Se precisar, eu te dou. Mas tu olha primeiro."],["lm","E se precisar?"],["rilley","Se precisar, olha primeiro."]];   // a janela (testar_janela3d.js): em 2D quem da as balas ouve as 5 primeiras, e quem conta da escopeta ouve 4 na mochila (testar_mochila3d.js)
 const MOCHILA=7;
 const C1=J.DADOS.cenas.corredor4, C2=J.DADOS.cenas.apartamento4, CE=J.DADOS.cenas;
 const falasDe=C=>C.passos.filter(p=>p.fala);

 // ---- dados ----
 ok(!!C1&&!!C2&&C1.cenario==='corredor'&&C2.cenario==='apartamento'&&C1.conversaAoFalar===true&&C2.conversaAoFalar===true,'corredor4 (cenario novo) e apartamento4 (o AP de sempre) existem e usam conversaAoFalar');
 ok(CE.apartamento3.passos.slice(-1)[0].para==='corredor4'&&C1.passos.slice(-1)[0].para==='apartamento4','a Parte 3 corta pro corredor, o corredor corta pro AP');
 ok(falasDe(C1).filter(p=>!p.so).length===FALAS_CORREDOR.length&&falasDe(C1).filter(p=>!p.so).every((p,i)=>p.fala===FALAS_CORREDOR[i][0]&&p.texto===FALAS_CORREDOR[i][1]),'as '+FALAS_CORREDOR.length+' falas do corredor estao nos dados, na ordem e com o texto exato');
 ok(falasDe(C2).length===FALAS_AP.length+7+MOCHILA+9&&falasDe(C2).filter(p=>!/^(moc|lig|esfriar)/.test(p.janela||'')).every((p,i)=>{const e=FALAS_AP.concat(FALAS_JANELA)[i];return p.fala===e[0]&&p.texto===e[1];}),'as '+FALAS_AP.length+' falas do AP estao nos dados, na ordem e com o texto exato');
 ok(C2.passos.slice(-1)[0].acao==='corte'&&C2.passos.slice(-1)[0].para==='apartamento5','a Parte 4 emenda na Parte 5');
 { const rep=falasDe(C2).filter(p=>p.fala==='reporter'); ok(rep.length===4&&rep.every(p=>p.via==='tv')&&rep.map(p=>p.texto).join(' ')==='Interrompemos nossa programação com informações urgentes. As autoridades de saúde e a Polícia Militar acabam de decretar estado de emergência na região central após uma onda repentina de agressões extremas. Testemunhas relatam que os agressores apresentam comportamento errático, insensibilidade à dor e tentam morder as vítimas. O Ministério da Saúde ainda não confirmou se há relação com o surto viral registrado mais cedo nos hospitais, mas orienta que todos permaneçam em casa, tranquem portas e janelas e evitem qualquer contato físico com pessoas feridas ou desorientadas.','a fala da repórter vai na TV (via tv), em 4 caixas que, juntas, dão o texto do roteiro sem tirar nem por'); }
 ok(Object.keys(C1.atores).sort().join()==='frankie,rilley'&&Object.keys(C2.atores).sort().join()==='chaz,frankie,lm,rilley','em cena: corredor so Rilley e Frankie; AP os quatro');
 { const F=J.FALANTES; ok(!!F.frankie_rilley&&!!F.todos&&!!F.reporter&&F.todos.retrato.duo.length===4&&F.todos.retrato.duo.every(h=>h.esc===0.5),'falantes novos: dupla Frankie e Rilley, "todos" (4 cabecas em grade 2x2) e a Repórter'); }
 ok(['tv_corta','batida_porta','relacao_sobe'].every(k=>J.DADOS.sons[k]),'sons novos cadastrados (tv_corta, batida_porta, relacao_sobe)');

 // ---- o corredor: batidas, porta, aviso de amizade ----
 const vistas={}, ordem=[]; let ultima=null, tCena=0;
 let evRel=null, batidas=0, portaAbriu=false, frankieApareceu=false, portaFechou=false, rilleyBateu=false, aviso=null, avisoNaTela=false, relacoesGuardadas=null;
 const rodar=(idFim, f)=>{ for(let k=0;k<120*400;k++){
   const cc=J.cena; if(!cc.ativa||cc.id!==idFim.id) break;
   if(f) f(cc);
   if(J.dialogo.ativo&&J.dialogo.cena&&cc.falando&&cc.falando!==ultima){ ultima=cc.falando; ordem.push({cena:cc.id,q:cc.falando.quem,texto:cc.falasVistas[cc.falasVistas.length-1].texto,em:(cc.atores.frankie.emocao||'neutro')+'/'+(cc.atores.rilley.emocao||'neutro')}); }
   if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%90===0) { if(J.dialogo.escolha) J.escolher(J.dialogo.escolha==='ligacao'?1:0); else J.avancarFala(); }
   if(k%240===0){J.desenhar();JSON.stringify(J.montarEstado());}
   J.atualizar(dt); tCena+=dt;
   if(cc.fim) break;
 } };
 J.comecarCena('corredor4');
 ok(J.cena.cenario==='corredor'||J.cena.def.cenario==='corredor','a Parte 4 comeca no corredor');
 ok(J.cena.portas&&J.cena.portas.frankie&&J.cena.portas.frankie.v===1,'a porta da Frankie comeca fechada');
 ok(J.cena.atores.frankie.oculto&&!J.cena.atores.rilley.oculto,'so a Rilley esta no corredor; a Frankie ainda nao apareceu');
 const somAntes=sonsTocados.length;
 rodar({id:'corredor4'},cc=>{
   if(cc.bater) rilleyBateu=true;
   if(cc.portas.frankie.v<0.5) portaAbriu=true;
   if(!cc.atores.frankie.oculto) frankieApareceu=true;
   { const e=J.montarEstado(); if(e.cena.avisoDeRelacao){ avisoNaTela=true; aviso=e.cena.avisoDeRelacao; relacoesGuardadas=e.cena.relacoes; if(!evRel) evRel=e.eventos.find(x=>x.tipo==='relacao_mudou'); } }
   falasDe(C1).filter(p=>!p.so); vistas.corredor4=cc.falasVistas.slice();
 });
 const sonsC=sonsTocados.slice(somAntes);
 ok(J.cena.id==='apartamento4','o corredor corta pro AP dos meninos ('+J.cena.id+')');
 { const f=vistas.corredor4||[]; ok(f.length===FALAS_CORREDOR.length&&FALAS_CORREDOR.every((e,i)=>f[i]&&f[i].falanteId===e[0]&&f[i].texto===e[1]),'as '+FALAS_CORREDOR.length+' falas do corredor aparecem na ordem e com o texto exato ('+f.length+')'); }
 ok(rilleyBateu&&sonsC.filter(s=>s==='batida_porta').length===3,'a Rilley bate 3 vezes na porta ('+sonsC.filter(s=>s==='batida_porta').length+' batidas)');
 ok(portaAbriu&&frankieApareceu,'a porta da Frankie abre e a Frankie aparece');
 ok(avisoNaTela&&aviso&&aviso.entre.join()==='rilley,frankie'&&aviso.de===5&&aviso.para===6,'o aviso de amizade aparece (Rilley e Frankie, 5 -> 6): '+JSON.stringify(aviso));
 ok(relacoesGuardadas&&relacoesGuardadas['frankie+rilley']&&relacoesGuardadas['frankie+rilley'].amizade===6,'a amizade fica guardada ('+JSON.stringify(relacoesGuardadas)+')');
 ok(sonsC.includes('relacao_sobe'),'o aviso de amizade toca o som');
 ok(evRel&&evRel.para===6&&evRel.de===5&&evRel.entre.join()==='rilley,frankie','o evento relacao_mudou chega pra IA: '+JSON.stringify(evRel));
 ok(estC().relacoes&&estC().relacoes['frankie+rilley'].amizade===6,'o estado pra IA guarda a relacao depois da cena (amizade '+JSON.stringify((estC().relacoes||{})['frankie+rilley'])+')');
 { const q=ordem.filter(o=>o.cena==='corredor4'); const i=q.findIndex(o=>o.q==='frankie_rilley'); ok(i>=0&&q[i].em==='bravo/bravo','"Filha da puta." e dito em dupla e as duas ficam bravas ('+(q[i]||{}).em+')'); }

 // ---- o AP: entrada, gritos, jornal, zoom ----
 ok(J.cena.atores.rilley.oculto&&J.cena.atores.frankie.oculto&&J.cena.atores.lm.sentado,'no AP elas ainda nao entraram e o LM ja esta sentado no sofa');
 ok(J.cena.tv&&J.cena.tv.modo!=='desligada','a TV ja esta ligada (Chaves) quando elas chegam ('+(J.cena.tv||{}).modo+')');
 let zMax=0, zSubiu=false, zDesceu=false, zAntes=0, tvModos=new Set(), entraram=false, aviso2=false, chazOlhaPorta=false, pulos=0, gritos=0, mudo=null, ouviuTvCorta=false;
 let fraseTV=false, telas=[], telaNaFala={}; const somInicio=sonsTocados.length;
 let rilleyX0=null;
 rodar({id:'apartamento4'},cc=>{
   const Z=cc.zoomTV; if(Z){ zMax=Math.max(zMax,Z.k); if(Z.k>zAntes+0.001) zSubiu=true; if(Z.k<zAntes-0.001) zDesceu=true; zAntes=Z.k; }
   if(cc.tv) tvModos.add(cc.tv.modo);
   if(cc.jornal&&telas[telas.length-1]!==cc.jornal.tela) telas.push(cc.jornal.tela);
   if(cc.falando&&cc.jornal&&['apresentador','apresentadora','reporter'].includes(cc.falando.quem)) telaNaFala[cc.falando.quem]=cc.jornal.tela;
   if(!cc.atores.rilley.oculto&&!cc.atores.frankie.oculto) entraram=true;
   { const a=J.montarEstado().cena.avisoDeRelacao; if(a&&![].concat(a.entre).includes('chaz')) aviso2=true; }   // o do Chaz com a Frankie e a bronca dele (escolha da porta)
   const lm=cc.atores.lm; if(lm&&lm.pulo>0) pulos++;
   if(cc.falando&&cc.falando.quem==='reporter'&&cc.zoomTV&&cc.zoomTV.k>0.99) fraseTV=true;
   vistas.apartamento4=cc.falasVistas.slice();
 });
 const sonsA=sonsTocados.slice(somInicio);
 { const f=vistas.apartamento4||[]; ok(f.length===FALAS_AP.length+5+4+2&&FALAS_AP.concat(FALAS_JANELA.slice(0,5)).every((e,i)=>f[i]&&f[i].falanteId===e[0]&&f[i].texto===e[1]),'as '+FALAS_AP.length+' falas do AP aparecem na ordem e com o texto exato ('+f.length+')'); }
 ok(entraram,'Rilley e Frankie entram no AP (abrem a porta e aparecem)');
 ok(tvModos.has('jornal'),'a TV corta do Chaves pro jornal ('+[...tvModos].join(', ')+')');
 ok(zSubiu&&zDesceu&&zMax>=0.99,'a camera da zoom ate a TV preencher a tela e depois volta (zoom maximo '+zMax.toFixed(2)+')');
 ok(fraseTV,'a repórter fala com o zoom ja fechado na TV');
 ok(sonsA.includes('tv_corta'),'o corte pro jornal toca o som');
 ok(telas.join()==='vinheta,estudio,vivo','o jornal passa por vinheta, estudio e ao vivo, nessa ordem ('+telas.join()+')');
 ok(telaNaFala.apresentador==='estudio'&&telaNaFala.apresentadora==='estudio'&&telaNaFala.reporter==='vivo','os apresentadores falam do estudio e a repórter ao vivo ('+JSON.stringify(telaNaFala)+')');
 ok(sonsA.includes('vinheta_plantao')&&sonsA.filter(s=>s==='jornal_corte').length===2,'a vinheta e os cortes de tela tocam som ('+sonsA.filter(s=>s==='jornal_corte').length+' cortes)');
 { const ap=J.FALANTES.apresentador, ao=J.FALANTES.apresentadora, ps=C2.passos.filter(p=>p.fala==='apresentador'||p.fala==='apresentadora'); ok(ap&&ao&&ap.retrato.sprite==='pandaParado'&&ao.retrato.sprite==='oncaParado'&&ps.length===2&&ps.every(p=>p.via==='tv'),'apresentadores: o panda e a onça (NPCs aprovados), sempre via TV'); }
 ok(!aviso2,'o aviso de amizade nao reaparece no AP');
 ok(J.cena.id==='apartamento5'&&!J.cena.fim,'corta mesmo pra Parte 5 ('+tCena.toFixed(0)+' s)');
 ok(!estC().zoomTV,'depois do fim nao sobra zoom ('+JSON.stringify(estC().zoomTV)+')');

 // ---- pular a cena no meio nao deixa nada preso (zoom, aviso) ----
 J.sairDaCena(false); J.comecarCena('apartamento4');
 for(let k=0;k<120*60;k++){ J.atualizar(dt); if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%60===0) J.avancarFala(); if(J.cena.zoomTV&&J.cena.zoomTV.k>0.5) break; }
 J.desenhar(); JSON.stringify(est());
 ok(J.cena.zoomTV&&J.cena.zoomTV.k>0.5,'(pre-condicao) o zoom estava no meio quando pulei');
 J.sairDaCena(true);
 ok(!J.cena.ativa&&!sandbox.document.body.classList.contains('emCena'),'pular a cena volta pra fase sem sobrar nada');
 ok(!els.relacao||!els.relacao.classList.contains('on'),'o aviso de amizade nao fica na tela depois de sair');
 J.comecarCena('corredor4'); for(let k=0;k<120*14;k++){ J.atualizar(dt); if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%60===0) J.avancarFala(); }
 J.sairDaCena(true);
 ok(!els.relacao||!els.relacao.classList.contains('on'),'pular o corredor no meio do aviso limpa o aviso');

 // ---- as outras cenas continuam sem a Frankie e sem zoom ----
 ok(['elevador','onibus','apartamento','rua','mercado','bloco','apartamento2','apartamento3'].every(id=>!(CE[id].atores||{}).frankie),'Frankie continua fora das cenas 1 a 3 (so citada)');
 J.comecarCena('apartamento'); for(let k=0;k<30;k++) J.atualizar(dt); J.desenhar();
 ok(!(J.cena.zoomTV&&J.cena.zoomTV.k>0),'sem zoom da TV nas outras cenas do apartamento'); J.sairDaCena(true);
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK');
 if(errs.length) process.exitCode=1;
},20);
