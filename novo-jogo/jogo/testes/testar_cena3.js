// Testes da Cena 3 (Parte 3 do roteiro do LM: apartamento3) no jogo montado (saida/jogo.html). Uso: node testes/testar_cena3.js
// Simula a pagina sem navegador: roda a cena inteira e confere as falas (texto exato), TV, caneca, o LM no sofa, a Rilley saindo e a tela final.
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

 // ---- as falas, exatamente como o LM escreveu na Parte 3 (a ordem do roteiro; rubricas entre *...* ficam no texto) ----
 const ESPERADO=[
  ["rilley","Aliás, tava quanto o refri Chaz?"],
  ["chaz","Eh... Tava uns 20 reais."],
  ["rilley","Ok então... Então cadê a nota fiscal?"],
  ["chaz","Não peguei"],
  ["rilley","Tá, blz, não tava tão caro?"],
  ["chaz","Não. "],
  ["chaz","Alias, algum de vocês conhece um jogo chamado \"Project zomboid\""],
  ["lm","EU! EU! É... É um projeto. Que zomba... *Ele fazendo uma cara de preocupado*"],
  ["chaz","LM..."],
  ["lm","To zoando tu *rindo* "],
  ["lm","É um jogo de zumbi, foda pra caralho inclusive."],
  ["rilley","*bebendo um café, indo olhar a janela*"],
  ["lm","porque?"],
  ["chaz","Ouvi falar no corredor do supermercado. Tavam falando sobre esse jogo.."],
  ["chaz","*indo ligar a TV* quase esqueci"],
  ["rilley","*olhando para o Chaz e em seguida para a tv* Ai não.."],
  ["lm","o que deu rilley?"],
  ["chaz","Só um pouco!! Por favor rilley!"],
  ["rilley","*suspirando* Ele ama desenho, agora vai passar chaves. Sabe?"],
  ["lm","*já pulando no sofá* QUE HORAS PASSA?"],
  ["rilley","Puta que pariu... E, LM, e as suas coisas?"],
  ["lm","Deixei na mochila, perto da geladeira *ainda olhando para a tela, clássico som da abertura do chaves, seriado.*"],
  ["rilley","Tá, ok, vou ir na Frankie ver porque ela tá demorando, fiquem aí. *Saindo pela porta*"]];
 const C3=J.DADOS.cenas.apartamento3;

 // ---- dados ----
 ok(!!C3 && C3.cenario==='apartamento' && C3.conversaAoFalar===true,'apartamento3 existe, usa o cenario do apartamento e tem conversaAoFalar');
 ok(C3.passos.filter(p=>p.fala).length===ESPERADO.length && C3.passos.filter(p=>p.fala).every((p,i)=>p.fala===ESPERADO[i][0]&&p.texto===ESPERADO[i][1]),'as '+ESPERADO.length+' falas do roteiro estao nos dados, na ordem e com o texto exato');
 ok(!(C3.atores||{}).frankie && Object.keys(C3.atores).sort().join()==='chaz,lm,rilley','Frankie fora da Parte 3 (so citada); em cena so Chaz, LM e Rilley');
 ok(C3.passos.slice(-1)[0].acao==='corte' && C3.passos.slice(-1)[0].para==='corredor4','termina cortando pra Parte 4 (corredor4)');
 ok(J.DADOS.cenas.apartamento2.passos.slice(-1)[0].para==='apartamento3','a Parte 2 corta pra ela');
 ok(['tv_liga','tv_abertura','tv_desliga','caneca_pega'].every(k=>J.DADOS.sons.eventos?J.DADOS.sons.eventos[k]:true),'sons novos cadastrados (se a pagina expoe a lista)');

 // ---- a cena inteira ----
 J.comecarCena('apartamento3');
 ok(J.cena.objetos.mochila && J.cena.objetos.mochila.onde==='chao' && J.cena.objetos.mochila.x>=230,'a mochila ja comeca largada perto da geladeira (x '+(J.cena.objetos.mochila||{}).x+')');
 ok(!J.cena.atores.lm.arma,'a escopeta ja esta guardada (LM nao segura mais)');
 const falas=[]; let tv={}, caneca=false, lmSentou=false, lmPulou=false, rilleyOculta=false, portaAberta=false, atoresVisiveis=new Set(), ordem=[], ultima=null, lmAntesDoSofa=null, tvLigadaAntesDaFala=null, rilleyJanela=false;
 let tCena=0, sons=new Set();
 const vistoTV=m=>{ tv[m]=true; };
 for(let k=0;k<120*400 && !(J.cena.ativa&&J.cena.id==='apartamento3'&&J.cena.i>=C3.passos.length-1);k++){   // para no ultimo passo (o corte pra Parte 4), com a cena ainda montada
  const cc=J.cena; if(!cc.ativa) break;
  for(const id in cc.atores) if(!cc.atores[id].oculto) atoresVisiveis.add(id);
  if(cc.tv) vistoTV(cc.tv.modo);
  if(cc.atores.rilley.caneca) caneca=true;
  if(cc.atores.lm.pulo>0&&cc.atores.lm.puloAlt>3) lmPulou=true;
  if(cc.atores.lm.sentado) lmSentou=true;
  if(cc.atores.rilley.oculto) rilleyOculta=true;
  if(cc.porta.v<0.5) portaAberta=true;
  if(cc.atores.rilley.x>180&&cc.atores.rilley.x<215&&cc.atores.rilley.anim==='parado'&&cc.atores.rilley.caneca) rilleyJanela=true;
  if(J.dialogo.ativo&&J.dialogo.cena&&cc.falando!==ultima){
   ultima=cc.falando;
   ordem.push({q:cc.falando.quem,tv:cc.tv?cc.tv.modo:'sem',lmSentado:cc.atores.lm.sentado,rx:Math.round(cc.atores.rilley.x),cx:Math.round(cc.atores.chaz.x),texto:cc.falasVistas[cc.falasVistas.length-1].texto});
  }
  if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%90===0) J.avancarFala();
  if(k%240===0){J.desenhar();JSON.stringify(J.montarEstado());}
  J.atualizar(dt); tCena+=dt;
 }
 const vistas=J.cena.falasVistas;
 ok(vistas.length===ESPERADO.length && ESPERADO.every((e,i)=>vistas[i]&&vistas[i].falanteId===e[0]&&vistas[i].texto===e[1]),'as '+ESPERADO.length+' falas aparecem na ordem e com o texto exato ('+vistas.length+')');
 ok(J.cena.ativa && J.cena.id==='apartamento3' && C3.passos[J.cena.i].acao==='corte' && !J.cena.fim,'chega no corte pra Parte 4 em vez de parar na tela de continua ('+tCena.toFixed(0)+' s)');
 ok(!atoresVisiveis.has('frankie'),'Frankie nunca aparece');
 ok(caneca,'a Rilley pega a caneca de cafe');
 ok(rilleyJanela,'a Rilley vai ate a janela com a caneca');
 ok(tv.ligando&&tv.canal&&tv.abertura,'a TV passa por chuvisco, canal e abertura ('+Object.keys(tv).join(', ')+')');
 { const i=ordem.findIndex(o=>/indo ligar a TV/.test(o.texto)); const desl=m=>m==='sem'||m==='desligada'; ok(i>0&&desl(ordem[i].tv)&&!desl(ordem[i+1].tv),'a TV so liga depois do "indo ligar a TV" do Chaz (antes: '+(ordem[i]||{}).tv+', depois: '+(ordem[i+1]||{}).tv+')');
   ok(J.cena.atores.chaz.x>=50&&J.cena.atores.chaz.x<=70,'o Chaz foi pro lado esquerdo do movel da TV (x '+Math.round(J.cena.atores.chaz.x)+')'); }
 { const i=ordem.findIndex(o=>/QUE HORAS PASSA/.test(o.texto)); ok(i>0&&!ordem[i-1].lmSentado,'o LM ainda esta de pe antes de "QUE HORAS PASSA?"');
   const j=ordem.findIndex(o=>/Deixei na mochila/.test(o.texto)); ok(j>0&&ordem[j].lmSentado,'o LM ja esta sentado no sofa quando fala da mochila');
   ok(ordem[j].tv==='abertura','a abertura ja esta passando quando o LM fala da mochila'); }
 ok(lmPulou&&lmSentou,'o LM pula no sofa e termina sentado');
 ok(rilleyOculta&&portaAberta,'a Rilley sai pela porta (abre, ela some)');
 ok(J.cena.porta.v>=0.95,'a porta fecha depois que ela sai');
 ok(J.cena.atores.lm.sentado && J.cena.atores.lm.x>=130 && J.cena.atores.lm.x<=170,'o LM termina sentado no sofa (x '+Math.round(J.cena.atores.lm.x)+')');
 { const e=est().cena; ok(!!e.tv && /abertura/.test(e.tv.estado),'o estado pra IA fala da TV: '+JSON.stringify(e.tv)); }
 const sonsT=new Set(sonsTocados);
 ok(['tv_liga','tv_abertura','caneca_pega','porta_abre','porta_fecha','suspiro','sentar'].every(t=>sonsT.has(t)),'sons da Parte 3 chamados (tv, caneca, porta, suspiro, sentar)');
 ok(![...sonsT].some(t=>/chaves|abertura_real/i.test(t)),'nenhum som com audio original do Chaves (so o jingle generico nosso)');

 { const antes=J.cena.id; for(let k=0;k<120*3 && J.cena.id===antes;k++) J.atualizar(dt); ok(J.cena.ativa && J.cena.id==='corredor4','o corte leva mesmo pra Parte 4 (corredor4): '+J.cena.id); }

 // ---- TV desligada nas outras cenas, e desenho da TV nao quebra ----
 J.sairDaCena(false); J.comecarCena('apartamento'); step(50); J.desenhar();
 ok(!J.cena.tv||J.cena.tv.modo==='desligada','nas outras cenas do apartamento a TV fica desligada');
 J.sairDaCena(false); J.comecarCena('apartamento3'); step(400); J.desenhar(); JSON.stringify(J.montarEstado());
 J.sairDaCena(true);
 ok(!J.cena.ativa && !sandbox.document.body.classList.contains('emCena'),'pular a Parte 3 volta pra fase sem sobrar nada');
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK');
 if(errs.length) process.exitCode=1;
},20);
