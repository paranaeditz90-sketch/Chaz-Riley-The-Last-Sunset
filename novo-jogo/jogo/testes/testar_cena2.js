// Testes da Cena 2 (rua > mercado > bloco > apartamento2) no jogo montado (saida/jogo.html). Uso: node testes/testar_cena2.js
// Simula a pagina sem navegador: roda a cena inteira andando nos trechos jogaveis e confere falas, acoes novas, retratos e a tela final.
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
const sonsTocados=[]; sandbox.aoSom=(e)=>sonsTocados.push(e);
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(dt);}};
 const est=()=>J.montarEstado();

 // ---- as falas, exatamente como o LM escreveu (a ordem do roteiro) ----
 const ESPERADO={
  rua:[
  ["lm","Puta que pariu..."],
  ["lm","Tomara que dê tempo de chegar antes das 18:30. Não quero ficar aqui fora no frio, nem trusse jaqueta."],
  ["lm","Ué... Que merda foi essa?"],
  ["lm","Tão com pressa de cagar eu acho *dando risada*"]],
  mercado:[
  ["chaz","Cacete... Dia 20 preciso fazer as compras do mês."],
  ["alguem","Cara.. o bagulho da ficando sério.."],
  ["amigo","Para de ser idiota, isso é ficção. Tu tá jogando demais aquele jogo \"Project zomboid\""],
  ["chaz","Acho que era desse que ele pediu... Sei la."]],
  bloco:[
  ["lm","CHAZ?!! É TU??"],
  ["chaz","*assustado* CARACA! EAE IRMÃO!! *Eles se aproximam, se abraçam*"],
  ["lm","Como tá cara? Tá tudo certo? Ninguém mexeu contigo?"],
  ["chaz","Nah, tá tudo de boa. O rilley tá levemente puto comigo e-"],
  ["lm","Como assim?"],
  ["chaz","Calma mano, o rilley é gente boa. É que eu tinha esquecido um refri hehe.."],
  ["lm","Ahh..."],
  ["lm","Então tu que é cabeção mesmo né?"],
  ["chaz","Ehh... Tipo isso."],
  ["chaz","Enfim, bem vindo cara. Tava com mó saudade de tu."],
  ["lm","valeu irmão. Aliás, não trusse blusa, tu tem na teu AP?"],
  ["chaz","Trusse?"],
  ["lm","Trouxer... Trusse... Trouxar..."],
  ["chaz","Tu não quis dizer \"Esqueci de trazer a minha\"?"],
  ["lm","Vai toma no cu. Tu entendeu."],
  ["chaz","*rindo*"]],
  apartamento2:[
  ["lm","DAE RILLEY!! COMO TA?"],
  ["rilley","Eae... *Escoando o café* To bão e tu?"],
  ["lm","tô loco de bão. Se liga no que eu trusse! *LM tira a mochila das costas, tirando a arma escopeta*"],
  ["rilley_chaz","PUTA QUE PARIU LM!?"],
  ["lm","Ué, o que deu?"],
  ["rilley","se a polícia te pega com isso, tu se fode mano!"],
  ["lm","Relaxa, é autorizada"],
  ["chaz","por quem?"],
  ["lm","pela minha mãe"],
  ["chaz","... Irmão.."],
  ["lm","tô zoando, quero dizer, é meu e da minha mãe. Mas temos autorização pela polícia de andar armado com isso. So não posso atirar sem ser por \"legítima defesa\"."],
  ["chaz","Eles tão certos mano."],
  ["lm","claro..."]]};
 const ORDEM=['rua','mercado','bloco','apartamento2'];

 // ---- dados ----
 ok(ORDEM.every(id=>J.DADOS.cenas[id]),'as 4 cenas da Cena 2 existem nos dados');
 ok(!ORDEM.some(id=>(J.DADOS.cenas[id].atores||{}).frankie),'Frankie fora da Cena 2');
 ok(J.DADOS.cenas.apartamento2.passos.slice(-1)[0].acao==='corte' && J.DADOS.cenas.apartamento2.passos.slice(-1)[0].para==='apartamento3','a Cena 2 termina cortando pra Parte 3');
 ok(J.DADOS.cenas.apartamento.passos.slice(-1)[0].acao==='corte' && J.DADOS.cenas.apartamento.passos.slice(-1)[0].para==='rua','a Cena 1 termina cortando pra rua');
 ok(!ORDEM.some(id=>J.DADOS.cenas[id].passos.some(p=>p.fala && !ESPERADO[id].some(e=>e[0]===p.fala && e[1]===p.texto))),'nenhuma fala inventada na Cena 2');
 ok(['onca','caramelo','alguem','amigo'].every(a=>J.DADOS.cenas.mercado.atores[a]),'mercado usa so os NPCs aprovados (onca, caramelo, urso, panda)');

 // ---- retratos ----
 ok(J.FALANTES.lm.retrato.sprite==='lmParado','o LM tem retrato de sprite (nao so a letra)');
 ok(J.FALANTES.alguem.retrato.sprite==='ursoParado' && J.FALANTES.amigo.retrato.sprite==='pandaParado','urso e panda tem retrato');
 ok(J.FALANTES.rilley_chaz.retrato.duo && J.FALANTES.rilley_chaz.retrato.duo.map(m=>m.id).join()==='chaz,rilley','fala em dupla tem retrato com as duas cabecas (Chaz a esquerda, Rilley a direita)');

 // ---- rubricas ----
 { const a=J.separarRubricas('Tão com pressa de cagar eu acho *dando risada*'), b=J.separarRubricas('*rindo*'), c=J.separarRubricas('To levando leite *Dando uma leve risada* e pao.');
   ok(a.falado==='Tão com pressa de cagar eu acho' && a.rubricas[0].pos===a.falado.length,'rubrica no fim da fala fica no fim do texto falado (antes ficava 1 letra alem e nunca aparecia)');
   ok(b.falado==='' && b.rubricas[0].pos===0 && b.rubricas[0].texto==='rindo','fala so de rubrica: texto vazio e rubrica na posicao 0');
   ok(c.falado==='To levando leite e pao.' && c.rubricas[0].pos===17,'rubrica no meio continua no lugar (depois do espaco)'); }

 // ---- a cena inteira, andando nos trechos jogaveis ----
 J.comecarCena('rua');
 const falasCena={}, partes=[]; let tCena=0, jogou={}, zoomMax=0, amb=false, ambFoi=false, pegou=false, abracou=false, escopeta=false, cafe=false, mochilaChao=false;
 const duoDesenhos=[]; let duoVisto=false, rubricas=0;
 for(let k=0;k<120*1500 && !(J.cena.ativa&&J.cena.fim);k++){
  const cc=J.cena; if(!cc.ativa||cc.id==='apartamento6') break;   // a Parte 5 segue pra Cena 6
  if(!partes.includes(cc.id)) partes.push(cc.id);
  falasCena[cc.id]=cc.falasVistas;
  const C=cc.c2, jog=C&&C.jog;
  E.dirT=!!jog; E.esqT=false;   // nos trechos jogaveis o jogador segura "andar pra frente"
  if(jog) jogou[cc.id]=true;
  if(C){ zoomMax=Math.max(zoomMax,C.zoom.z); if(C.amb){amb=true; if(C.amb.estado==='foi') ambFoi=true;} if(C.latasTiradas>0) pegou=true; if(C.abraco) abracou=true; }
  if(cc.atores.lm&&cc.atores.lm.arma) escopeta=true;
  if(cc.def.cafe) cafe=true;
  if(cc.objetos&&cc.objetos.mochila&&cc.objetos.mochila.onde==='chao') mochilaChao=true;
  if(J.dialogo.ativo&&J.dialogo.falante==='rilley_chaz'&&!duoVisto){ duoVisto=true; gravando=true; desenhos.length=0; }
  if(cc.luta&&cc.luta.ativa&&k%12===0) J.atirarNaLuta();
  if(J.dialogo.escolha&&J.dialogo.t>0.5) J.escolher(J.dialogo.escolha==='arma1'?0:1);   // Parte 5: pega a arma e depois guarda ( as outras combinacoes estao em testar_cena5.js)
  if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%90===0) J.avancarFala();
  if(k%240===0){J.desenhar();JSON.stringify(J.montarEstado()); rubricas=Math.max(rubricas,J.estadoCena().rubricasVistas.length);}
  J.atualizar(dt); tCena+=dt;
  if(duoVisto&&gravando&&desenhos.length>=4){ duoDesenhos.push(...desenhos.filter(a=>a.length===9)); gravando=false; }
 }
 E.dirT=false;
 ok(partes.join('>')==='rua>mercado>bloco>apartamento2>apartamento3>corredor4>apartamento4>apartamento5','as quatro cenas da Cena 2 passam na ordem e cortam pras Partes 3, 4 e 5 ('+partes.join('>')+')');
 for(const id of ORDEM){
  const f=falasCena[id]||[];
  ok(f.length===ESPERADO[id].length && ESPERADO[id].every((e,i)=>f[i]&&f[i].falanteId===e[0]&&f[i].texto===e[1]),id+': as '+ESPERADO[id].length+' falas aparecem na ordem e com o texto exato ('+f.length+')');
 }
 ok(jogou.rua && jogou.mercado,'rua e mercado tem trecho jogavel (o jogador anda)');
 ok(!jogou.bloco && !jogou.apartamento2 && !jogou.apartamento3,'bloco, apartamento2 e apartamento3 sao so cena (sem controle)');
 ok(amb && ambFoi,'a ambulancia passa na rua e some');
 ok(zoomMax>2.5,'mercado aproxima a camera (zoom '+zoomMax.toFixed(1)+'x)');
 ok(pegou,'Chaz pega a lata na geladeira');
 ok(abracou,'Chaz e LM se abracam');
 ok(escopeta,'LM tira a escopeta da mochila');
 ok(cafe,'apartamento2 tem o cafe pingando');
 ok(mochilaChao,'a mochila vai pro chao antes da escopeta');
 ok(J.cena.ativa && J.cena.id==='apartamento6' && !els.fimCena.classList.contains('on'),'a Cena 2 corta pras Partes 3, 4 e 5, que seguem pra Cena 6 sem parar ('+tCena.toFixed(0)+' s)');
 ok(J.estadoCena().cenasVistas.apartamento5.terminou===true,'estado pra IA diz que a Parte 5 terminou');
 ok(rubricas>=1,'estado guarda as indicacoes de cena (rubrica dos passos) ('+rubricas+')');
 { const perto=x=>duoDesenhos.some(a=>a[5]===x||a[5]===x-1);   // os dois estao em panico: a cabeca treme 1 px pro lado (sistemas/rostos.js)
  ok(perto(-12) && perto(11),'retrato em dupla desenha as duas cabecas (dx -12 e 11)'); }
 const sons=new Set(sonsTocados);
 ok(['lata_pega','geladeira','abraco','recarga'].every(t=>sons.has(t)),'sons da Cena 2 chamados (lata, geladeira, abraco, recarga)');

 // ---- sair no meio: nada vaza pro jogo ----
 J.sairDaCena(false);
 J.comecarCena('rua'); step(400); J.sairDaCena(true);
 ok(!J.cena.ativa && !sandbox.document.body.classList.contains('cenaJogavel') && !sandbox.document.body.classList.contains('emCena'),'pular a cena limpa o modo jogavel e volta pra fase');
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK');
 if(errs.length) process.exitCode=1;
},20);
