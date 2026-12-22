// Testes do sistema de armas (dados/armas.json + sistemas/arma.js): troca, municao por arma, recarga, golpe, quebra, barulho e pegar do chao.
// Uso: node testes/testar_armas.js   (precisa de saida/jogo.html: rode python3 construir.py antes)
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(require('path').join(__dirname,'..','saida','jogo.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const ctxProxy=()=>new Proxy({}, {get:(t,k)=>k in t?t[k]:noop, set:(t,k,v)=>{t[k]=v;return true}});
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(dt);}};
 const seg=(s,f)=>step(Math.round(s*120),f);
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;};
 const est=()=>J.montarEstado();
 const tocou=(nome)=>sonsTocados.includes(nome);
 step(600); J.desenhar();
 if(J.cenaAtiva()) J.sairDaCena(true);
 step(30);
 J.ligarZumbis(false); J.ligarCompanheiros(false);   // a cabeca dos companheiros tem teste proprio (testar_grupo.js)
 
 const c=P[0];
 const por=(e,col)=>{e.x=col*16+8-e.w/2; e.y=16*16-e.h; e.vx=e.vy=0; e.noChao=false;};
 const novo=(col,olha,id)=>{const z=J.novoZumbi({id:id||'t',col,chao:16,cabeca:0,olha,area:[col-3,col+3]}); z.bracos.frente=z.bracos.tras=3; J.zumbis.push(z); return z;};
 const limpar=()=>{J.zumbis.length=0; delete J.saude[c.id]; J.dor.pausa=0; solt(); por(c,50); c.olha=1; step(5);};
 const esperarPronta=()=>{ seg(1.0); };
 const machucado=(z)=>z.vida<14||z.vidaCabeca<5||z.bracos.frente<3||z.estado==='morto';   // o golpe cai no tronco, na cabeca ou no braco (sorteio)

 // ---- dados ----
 const A=J.ARMAS, ordem=Object.keys(A);
 ok(['escopeta','pistola','revolver','submetralhadora','fuzil','serrada','besta','taco','taco_pregos','pe_de_cabra','machado','facao','marreta','frigideira','faca'].every(id=>A[id])&&ordem.length===15,'as 15 armas existem em dados/armas.json');
 ok(J.DADOS.armas.ordem.length===ordem.length&&J.DADOS.armas.ordem.every(id=>A[id]),'toda arma esta na ordem (e a ordem so tem arma que existe)');
 ok(Object.values(A).every(a=>a.nome&&(a.tipo==='fogo'||a.tipo==='corpo')&&a.visual&&a.ruido>0),'toda arma tem nome, tipo, visual e barulho');
 ok(Object.values(A).filter(a=>a.tipo==='fogo').every(a=>a.cartuchos>0&&a.cadencia>0&&a.velChumbo>0&&a.alcance>0&&a.dano&&a.boca&&a.som&&a.som.tiro),'arma de fogo tem cartuchos, cadencia, velocidade, alcance, dano, boca e som');
 ok(Object.values(A).filter(a=>a.tipo==='corpo').every(a=>a.alcance>0&&a.dano>0&&a.cadencia>0&&a.golpeTempo>0&&a.durabilidade>0),'arma de golpe tem alcance, dano, cadencia, tempo do golpe e durabilidade');
 const sons=sandbox.jogo.DADOS.sons;
 const usados=['golpe','golpe_acerta','golpe_metal','arma_troca','arma_quebra'];
 for(const a of Object.values(A)) if(a.som) for(const v of Object.values(a.som)) usados.push(v);
 const faltam=usados.filter(n=>!sons[n]);
 ok(faltam.length===0,'todos os sons que as armas chamam existem em DADOS.sons'+(faltam.length?' (faltam: '+faltam.join(',')+')':''));
 ok(sons.tiro_pistola.arquivos.length>0&&sons.tiro_fuzil.arquivos.length>0&&sons.recarga_pente.arquivos.length>0,'tiro da pistola, tiro do fuzil e pente tem arquivo real (CC0)');

 // ---- comeco: so a escopeta, igual ao jogo de antes ----
 ok(J.maos.tem.length===1&&J.arma.id==='escopeta'&&J.ARMA.nome===A.escopeta.nome,'o jogo comeca so com a escopeta na mao');
 limpar(); esperarPronta();
 ok(J.proximaArma(1)===false,'com uma arma so, trocar nao faz nada');
 J.atirar(); ok(J.arma.cartuchos===5&&J.chumbos.length===7&&tocou('tiro'),'escopeta: 1 cartucho, 7 chumbos e o som de sempre');
 seg(1.0); step(1); J.chumbos.length=0;
 J.atirar(); seg(1.0); J.chumbos.length=0;
 ok(J.arma.cartuchos===4,'escopeta gastou 2 cartuchos');

 // ---- pegar arma = entra no armamento e vai pra mao; a municao de cada arma fica guardada ----
 J.darArma('pistola');
 ok(J.maos.tem.includes('pistola')&&J.arma.id==='pistola'&&J.arma.cartuchos===12&&J.ARMA.chumbos===1,'pegou a pistola: foi pra mao com pente cheio (12)');
 ok(J.maos.tem.join()==='escopeta,pistola','armamento fica na ordem do armas.json');
 ok(tocou('sacar_curta'),'trocar de arma faz o som de sacar daquela arma');
 seg(1.0); sonsTocados.length=0;
 J.atirar(); ok(J.arma.cartuchos===11&&J.chumbos.length===1&&tocou('tiro_pistola'),'pistola: 1 bala por tiro, som real da pistola');
 ok(J.chumbos[0].alcance===300&&J.chumbos[0].dano.perto===4,'a bala leva alcance e dano da pistola');
 J.proximaArma(1); ok(J.arma.id==='escopeta'&&J.arma.cartuchos===4,'voltar pra escopeta: ainda tem os 4 cartuchos que sobraram');
 J.equiparPosicao(2); ok(J.arma.id==='pistola'&&J.arma.cartuchos===11,'tecla 2 volta pra pistola com 11');
 J.chumbos.length=0;

 // ---- recarga com pente: troca o pente todo de uma vez ----
 seg(0.5); for(let i=0;i<5;i++){ J.atirar(); seg(0.4); } J.chumbos.length=0;
 ok(J.arma.cartuchos===6,'gastou 5 tiros: sobraram 6');
 sonsTocados.length=0; J.comecarRecarga();
 ok(J.arma.recarregando&&tocou('recarga_pente'),'recarga da pistola comeca com o som do pente');
 seg(1.8); ok(J.arma.cartuchos===6&&J.arma.recarregando,'ainda recarregando aos 1,8 s');
 seg(0.5); ok(J.arma.cartuchos===12&&!J.arma.recarregando,'pente novo: 12/12 depois de ~2,1 s');
 // atirar durante a troca de pente nao faz nada
 seg(0.5); for(let i=0;i<3;i++){ J.atirar(); seg(0.35); } J.chumbos.length=0; J.comecarRecarga();
 const antes=J.arma.cartuchos; J.atirar(); ok(J.arma.cartuchos===antes,'nao atira enquanto troca o pente');
 seg(2.6); ok(J.arma.cartuchos===12,'recarregou de novo');

 // ---- municao contada (reserva): acaba e nao recarrega ----
 J.arma.cartuchos=0; J.arma.reserva=5; J.comecarRecarga(); seg(2.4);
 ok(J.arma.cartuchos===5&&J.arma.reserva===0,'com reserva de 5: recarrega 5 e a reserva zera');
 J.arma.cartuchos=0; seg(0.5); J.comecarRecarga();
 ok(!J.arma.recarregando&&J.arma.cartuchos===0,'sem reserva nao recarrega mais');
 const antesVazio=sonsTocados.length; seg(0.4); J.atirar(); ok(sonsTocados.slice(antesVazio).includes('sem_municao')&&J.chumbos.length===0,'arma vazia clica e nao atira');
 J.arma.reserva=null; J.arma.cartuchos=12; seg(0.5);

 // ---- escopeta: um cartucho de cada vez ----
 J.equipar('escopeta'); seg(0.6);
 ok(J.arma.cartuchos===4,'escopeta guardou os 4');
 J.comecarRecarga(); seg(0.5); ok(J.arma.cartuchos===5&&J.arma.recarregando,'escopeta recarrega 1 por vez (0,4 s cada)');
 seg(0.45); ok(J.arma.cartuchos===6&&!J.arma.recarregando,'e para quando enche (6/6)');

 // ---- fuzil: alcance e dano ----
 J.darArma('fuzil'); seg(1.0); J.atirar();
 ok(J.arma.id==='fuzil'&&J.chumbos.length===1&&J.chumbos[0].alcance>=500&&tocou('tiro_fuzil'),'fuzil: 1 bala longa, som real do fuzil');
 J.chumbos.length=0;
 limpar(); seg(0.4); let z=novo(58,-1); z.olha=-1; c.olha=1;   // zumbi na frente, perto
 z.x=c.x+c.w+30; z.vx=0; const vida0=z.vida; seg(0.4); J.atirar(); seg(0.5);
 ok(z.vida<vida0||z.vidaCabeca<5||z.bracos.frente<3||z.estado==='morto'||J.zumbis.indexOf(z)<0,'bala do fuzil acerta o zumbi (tronco, cabeca ou braco da frente)');
 J.chumbos.length=0;

 // ---- golpe corpo a corpo: taco ----
 J.darArma('taco'); limpar(); seg(0.5);
 ok(J.arma.id==='taco'&&J.ARMA.tipo==='corpo'&&J.arma.durabilidade===A.taco.durabilidade,'taco na mao, durabilidade cheia');
 const cart0=J.chumbos.length; z=novo(51,-1); z.x=c.x+c.w+4; z.vx=0; const v0=z.vida, vc0=z.vidaCabeca, br0=z.bracos.frente; sonsTocados.length=0;
 J.atirar();   // no taco, atirar = golpear
 ok(J.arma.golpe&&J.chumbos.length===cart0&&tocou('golpe'),'no taco o botao golpeia (nada de chumbo) e faz som de golpe');
 seg(0.4);
 ok(z.vida<v0||z.vidaCabeca<vc0||z.bracos.frente<br0||z.estado==='morto','o taco acertou o zumbi na frente');
 ok(tocou('golpe_acerta'),'som da pancada quando acerta');
 ok(J.arma.durabilidade===A.taco.durabilidade-1,'cada golpe que acerta gasta 1 de durabilidade');
 ok(z.atordoado>0||z.estado==='morto'||z.estado==='atordoado'||z.vx>0,'o zumbi e empurrado e fica atordoado');
 const tot=est().tiros.total; ok(tot.golpes>=1&&tot.golpesQueAcertaram>=1,'contagem de golpes e de golpes que acertaram no estado pra IA');
 // golpe no vazio nao gasta
 limpar(); seg(0.6); const dur=J.arma.durabilidade; J.atirar(); seg(0.4); ok(J.arma.durabilidade===dur,'golpe no vazio nao gasta a arma');
 // cadencia: segundo golpe seguido e ignorado
 seg(0.6); J.atirar(); const g1=est().tiros.total.golpes; J.atirar(); ok(est().tiros.total.golpes===g1,'nao da pra golpear de novo no meio do golpe');
 seg(0.8);
 // golpe nao alcanca de longe
 limpar(); seg(0.5); z=novo(54,-1); z.x=c.x+c.w+60; z.vx=0; const vz=z.vida; J.atirar(); seg(0.3); ok(z.vida===vz,'zumbi fora do alcance do taco nao leva dano');
 // acerta o de tras? nao: so a frente
 limpar(); seg(0.5); z=novo(46,1); z.x=c.x-z.w-4; z.vx=0; const vt=z.vida; J.atirar(); seg(0.3); ok(z.vida===vt,'zumbi nas costas nao leva o golpe');

 // ---- taco acerta ate 2, faca so 1 ----
 limpar(); seg(0.5);
 const za=novo(51,-1,'a'), zb=novo(52,-1,'b'); za.x=c.x+c.w+3; zb.x=c.x+c.w+3+za.w+1; za.vx=zb.vx=0; za.vida=zb.vida=14;
 J.atirar(); seg(0.4); ok(machucado(za)&&machucado(zb),'taco acerta os 2 zumbis alinhados');
 J.darArma('faca'); limpar(); seg(0.5);
 const zc=novo(51,-1,'c'), zd=novo(52,-1,'d'); zc.x=c.x+c.w+2; zd.x=c.x+c.w+2+zc.w; zc.vx=zd.vx=0;
 const xf=zd.x; J.atirar(); seg(0.4); ok(machucado(zc),'faca acerta o da frente');
 ok(!machucado(zd),'faca nao acerta o de tras dele (so 1 por golpe)');

 // ---- quebrar ----
 J.equipar('taco'); limpar(); seg(0.6);
 J.arma.durabilidade=1; z=novo(51,-1,'q'); z.x=c.x+c.w+3; z.vx=0; sonsTocados.length=0;
 J.atirar(); seg(0.4);
 ok(!J.maos.tem.includes('taco')&&tocou('arma_quebra'),'o ultimo golpe quebra o taco: sai do armamento e faz som');
 ok(J.arma.id&&J.arma.id!=='taco'&&J.ARMA.nome,'depois de quebrar, outra arma vem pra mao ('+J.arma.id+')');
 ok(J.maos.tem.includes('escopeta'),'a escopeta nunca quebra e fica sempre no armamento');

 // ---- alvos tambem levam golpe ----
 J.darArma('pe_de_cabra'); limpar(); seg(0.5);
 const placa=J.alvos.find(a=>a.tipo==='placa'); c.x=placa.x-c.w-2; c.y=16*16-c.h; c.olha=1; c.vx=0; step(3);
 const va=placa.vida; J.atirar(); seg(0.4); ok(placa.vida<va||placa.caido,'o pe de cabra acerta a placa do campo de tiro');

 // ---- barulho: tiro chama zumbi de longe, golpe so de perto ----
 limpar(); J.equipar('escopeta'); seg(0.6);
 z=novo(36,1,'longe'); z.area=[30*16,40*16]; z.olha=1; z.estado='vagando'; seg(0.05);
 const dX=Math.abs((c.x+c.w/2)-(z.x+z.w/2)); ok(dX>150&&dX<250,'zumbi ficou a '+Math.round(dX)+' px (dentro dos 260 do tiro, fora da visao)');
 J.atirar(); seg(0.1); ok(z.estado==='investigando'||z.estado==='perseguindo','o tiro de escopeta atrai o zumbi a ~200 px ('+z.estado+')');
 J.chumbos.length=0;
 limpar(); J.equipar('faca'); seg(0.6);
 z=novo(36,1,'longe2'); z.area=[30*16,40*16]; z.olha=1; z.estado='vagando'; seg(0.05);
 J.atirar(); seg(0.3); ok(z.estado==='vagando','golpe de faca (barulho 25 px) nao atrai zumbi a 200 px ('+z.estado+')');
 ok(J.ruidos.length>0&&J.ruidos[J.ruidos.length-1].origem==='golpe','o barulho do golpe fica registrado pro estado da IA');

 // ---- segurar: corpo sem braco e o braco do ombro ate a arma ----
 limpar(); J.zumbis.length=0;
 {
  for(const q of P) delete J.saude[q.id];   // os tiros de antes pegaram no Rilley: ferida nao sara mais sozinha, e com dor a arma fica guardada
  const longe=[]; let folhas=0;
  for(const q of P){ c.olha=1;
   for(const id of ordem){ J.darArma(id); J.arma.fora=1; J.arma.mostrar=9; J.arma.golpe=null; J.arma.recarregando=false; J.arma.angulo=(J.ARMA.pose||{}).solta||0;
    for(const olha of [1,-1]) for(const [tipo,n] of [['parado',16],['andar',8],['correr',8],['pulo',5]]) for(let k=0;k<n;k++){
     q.olha=olha; const nome=q.id+tipo[0].toUpperCase()+tipo.slice(1), H=J.segurar.empunhar(q,nome,k,1,tipo,100,100,null);
     if(!H||!J.mov.imgs[H.folha]||H.folha!==nome+(H.m2?'Arma2':'Arma1')) folhas++;
     else { const d=Math.hypot(H.h[0]-H.perto[0],H.h[1]-H.perto[1]), d2=H.m2?Math.hypot(H.m2[0]-H.longe[0],H.m2[1]-H.longe[1]):0; if(d>16||d2>16) longe.push(q.id+' '+id+' '+tipo+k+' '+d.toFixed(0)+'/'+d2.toFixed(0)); }
    } } q.olha=1; }
  ok(folhas===0,'com a arma na pata o corpo usa a folha sem braco, em todo quadro de todo personagem');
  ok(longe.length===0,'o cabo e a segunda mao ficam no alcance do braco'+(longe.length?' ('+longe.length+': '+longe.slice(0,6).join(', ')+')':''));
  J.arma.fora=0; ok(J.segurar.empunhar(c,'chazParado',0,1,'parado',100,100,null)===null,'arma guardada: corpo normal, com os dois bracos');
 }

 // ---- pegar do chao ----
 limpar(); J.zumbis.length=0;
 const itemPistola=J.itens.find(i=>i.arma==='pistola'); ok(!!itemPistola,'tem a pistola no chao da fase de teste');
 const noChao=J.itens.filter(i=>i.arma).map(i=>i.arma);
 ok(noChao.length===14&&ordem.filter(id=>id!=='escopeta').every(id=>noChao.includes(id)),'todas as armas (menos a escopeta, que ja vem) estao pra pegar na fase de teste');
 const todas=J.maos.tem.slice(); J.maos.tem.length=0; J.maos.tem.push('escopeta');   // a mochila tem limite: esvazia antes de pegar do chao
 const col=Math.round((itemPistola.x-8)/16); por(c,col-1); c.olha=1; step(5); seg(0.2);
 J.interagir(); seg(2.0);
 ok(J.maos.tem.includes('pistola')&&J.arma.id==='pistola','pegar a pistola do chao entra no armamento e ja vai pra mao');
 ok(est().armas.includes('pistola')&&est().arma.id==='pistola'&&est().arma.cartuchos==='12/12','estado pra IA mostra arma na mao, municao e armamento');
 ok(J.inventario[c.id]&&J.inventario[c.id].some(i=>i.id==='arma_pistola'),'a arma tambem aparece no inventario');
 for(const a of todas) if(!J.maos.tem.includes(a)) J.maos.tem.push(a);

 // ---- a mochila: 3 espacos sem ela, 10 com ----
 { const g=J.maos.tem.slice(); J.maos.tem.length=0; J.maos.tem.push('escopeta'); J.mochila.tem=false; J.mochila.itens={curativo:2};
   ok(J.mochilaEspacosLista().length===3&&J.mochilaCabe('refri')===true,'sem mochila sao 3 espacos e ainda cabe um');
   J.maos.tem.push('pistola'); ok(!J.mochilaCabe('refri')&&!J.mochilaCabe('faca',true),'cheio: nao cabe mais nada');
   J.mochila.tem=true; ok(J.mochilaEspacosLista().length===10&&J.mochilaCabe('faca',true),'com a mochila cabem 10');
   J.largarDaMochila('curativo',false); ok(J.mochila.itens.curativo===1&&J.itens.some(i=>i.tipo==='curativo'&&i.id.startsWith('largado')),'largar poe a coisa no chao');
   J.mochila.tem=false; J.maos.tem.length=0; for(const a of g) J.maos.tem.push(a); }

 // ---- armas novas ----
 J.ligarZumbis(false); limpar();
 J.darArma('revolver'); seg(0.6); sonsTocados.length=0; J.atirar();
 ok(J.arma.cartuchos===5&&J.chumbos.length===1&&tocou('tiro_revolver')&&J.chumbos[0].dano.perto===8,'revolver: 6 balas, 1 por tiro, forte, som proprio');
 J.chumbos.length=0; seg(0.7); J.comecarRecarga(); seg(0.4); ok(J.arma.cartuchos===6&&tocou('recarga_revolver'),'revolver recarrega bala por bala');
 J.darArma('submetralhadora'); seg(0.6); sonsTocados.length=0; J.arma.segurando=true; J.atirar(); seg(1.0); J.arma.segurando=false;
 ok(J.arma.cartuchos<=32-9&&sonsTocados.filter(n=>n==='tiro_smg').length>=9,'submetralhadora: segurando o botao sai rajada ('+(32-J.arma.cartuchos)+' tiros em 1 s)');
 const resto=J.arma.cartuchos; seg(0.5); ok(J.arma.cartuchos===resto,'soltou o botao: para de atirar'); J.chumbos.length=0;
 J.darArma('serrada'); seg(0.6); sonsTocados.length=0; J.atirar();
 ok(J.arma.cartuchos===1&&J.chumbos.length===11&&tocou('tiro_serrada'),'cano serrado: 2 cartuchos, chuva de chumbo');
 J.chumbos.length=0; seg(0.4); J.atirar(); J.chumbos.length=0; seg(0.35); ok(J.arma.recarregando&&tocou('recarga_serrada'),'cano serrado vazio: abre e recarrega os 2');
 seg(2.0); ok(J.arma.cartuchos===2,'2/2 de novo');
 limpar(); J.ligarZumbis(true); J.zumbis.length=0; z=novo(36,1,'longe3'); z.area=[30*16,40*16]; z.olha=1; z.estado='vagando'; seg(0.05);
 J.darArma('besta'); seg(0.6); sonsTocados.length=0; J.atirar();
 ok(J.chumbos.length===1&&J.chumbos[0].virote&&tocou('tiro_besta'),'besta: atira um virote');
 J.chumbos.length=0; seg(0.1); ok(z.estado==='vagando','besta e quase muda: nao atrai o zumbi a 200 px ('+z.estado+')');
 J.ligarZumbis(false); J.zumbis.length=0;
 seg(2.0); ok(J.arma.cartuchos===1&&tocou('recarga_besta'),'besta rearma sozinha (um virote por vez)');
 J.chumbos.length=0; limpar(); c.olha=-1; const cr=J.ARMA.velChumbo; J.atirar(); seg(1.5); ok(J.chumbos.length===0&&cr>0,'virote some (bate na parede ou chega no alcance)'); c.olha=1;
 for(const [id,snd] of [['machado','golpe_pesado'],['facao','golpe_lamina'],['marreta','golpe_pesado'],['taco_pregos','golpe']]){
   J.darArma(id); limpar(); seg(1.4); z=novo(51,-1,id); z.x=c.x+c.w+4; z.vx=0; sonsTocados.length=0; J.atirar(); seg(0.6);
   ok(tocou(snd)&&machucado(z)&&tocou(A[id].som.acerta),id+': golpe machuca e tem som proprio');
 }
 J.zumbis.length=0;

 // ---- na pata ou guardada (nas costas / na cintura) ----
 J.ligarZumbis(false); limpar(); J.equipar('escopeta'); seg(0.6);
 ok(Object.values(A).every(x=>['costas','cintura','bainha'].includes(x.guardada)),'toda arma diz onde fica guardada');
 seg(6); ok(J.arma.fora===0,'sem uso e sem zumbi por perto a arma fica guardada');
 J.atirar(); ok(J.arma.fora===1,'atirou: a arma ja esta na pata'); J.chumbos.length=0;
 seg(2); ok(J.arma.fora===1,'continua na pata um tempo depois de usar');
 seg(6); ok(J.arma.fora===0,'e volta a ser guardada');
 J.equipar('pistola'); step(6); const meio=J.arma.fora; seg(0.3); ok(meio>0&&meio<1&&J.arma.fora===1,'trocar de arma: ela sai do lugar aos poucos (sacando)');
 seg(6); z=novo(56,-1,'perto'); z.area=[55*16,58*16]; z.x=c.x+c.w+90; z.estado='vagando'; seg(0.3); ok(J.arma.fora===1,'com zumbi por perto a arma ja fica na pata');
 J.zumbis.length=0; delete J.saude[c.id]; J.dor.pausa=0;
 let erroGuarda=null; try{ for(const id of Object.keys(A)){ J.maos.tem.includes(id)||J.maos.tem.push(id); J.equipar(id); for(const f of [0,0.3,0.7,1]){ J.arma.fora=f; c.olha=f>0.5?-1:1; J.desenhar(); } } }catch(e){ erroGuarda=e; }
 ok(!erroGuarda,'desenha cada arma guardada, sacando e na pata'+(erroGuarda?': '+erroGuarda.message:'')); c.olha=1;

 // ---- desenho nao quebra (todas as armas, na mao e no chao) ----
 let erroDesenho=null;
 try{ for(const id of Object.keys(A)){ J.maos.tem.includes(id)||J.maos.tem.push(id); J.equipar(id); J.arma.mostrar=1; if(J.arma.golpe===null&&A[id].tipo==='corpo') J.atirar(); for(let i=0;i<30;i++){ J.atualizar(dt); } J.desenhar(); } }catch(e){ erroDesenho=e; }
 ok(!erroDesenho,'desenha cada arma na mao e as armas do chao sem erro'+(erroDesenho?': '+erroDesenho.stack.split('\n').slice(0,3).join(' | '):''));

 // ---- 60 s aleatorios com troca de arma sem NaN ----
 J.ligarZumbis(true); limpar(); let ruim=null;
 for(let i=0;i<120*60;i++){
   if(i%47===0) J.atirar();
   if(i%397===0) J.proximaArma(1);
   if(i%613===0) J.comecarRecarga();
   E.dirT=(i%900)<450; E.esqT=!E.dirT&&(i%1300)<300; E.puloT=(i%311)<20;
   J.atualizar(dt);
   if(![c.x,c.y,J.arma.cartuchos].every(Number.isFinite)||J.arma.cartuchos<0){ ruim='i='+i; break; }
 }
 ok(!ruim,'60 s trocando de arma, atirando e golpeando sem NaN nem municao negativa'+(ruim?' ('+ruim+')':''));
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
},300);
