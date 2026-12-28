// Testes da historia inteira no jogo montado (saida/jogo.html). Uso: node testes/testar_historia.js   (tempos = quanto dura cada cena)
// Um robo aperta "Jogar" e vai ate o fim pelos dois caminhos, sem pular nada: nenhuma cena pode parar a historia no meio.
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
 const CE=J.DADOS.cenas;
 J.ligarCompanheiros&&J.ligarCompanheiros(false);

 // ---- os dados: todo corte leva a uma cena que existe, e "continua..." so nos dois fins da historia ----
 const cortes=[], fins=[];
 for(const id in CE) for(const p of (CE[id].passos||[])){ if(p.acao==='corte') cortes.push([id,p.para]); if(p.acao==='fim') fins.push(id); }
 ok(cortes.every(([,b])=>CE[b]&&CE[b].passos),'todo corte leva a uma cena que existe ('+cortes.length+')');
 ok(JSON.stringify([...new Set(fins)].sort())===JSON.stringify(['fogueira6','sitio6']),'so duas cenas tem fim (a fogueira esta guardada, fora do caminho): '+[...new Set(fins)].join(', '));

 // ---- um robo que joga a historia do "Jogar" ate o fim, sem pular nada ----
 function historia(op){
  J.comecarHistoria('medio');
  const R={cenas:[],falas:0,t:0,porCena:{},parado:0,maxParado:0,ondeParado:'',preto:0,saiuCedo:null}; let marca='', tMarca=0;
  for(let k=0;k<120*60*40;k++){
   if(J.arvore.aberta){ (R.arvores=R.arvores||[]).push(J.arvore.aberta.cap+1); J.arvore.fechar(); continue; }   // no fim do capitulo a arvore aparece; "Continuar"
   const c=J.cena;
   if(!c.ativa){ R.saiuCedo=R.cenas[R.cenas.length-1]; break; }
   if(c.fim){ R.fim=c.id; R.texto=c.fimTexto; break; }
   if(R.cenas[R.cenas.length-1]!==c.id) R.cenas.push(c.id);
   R.porCena[c.id]=(R.porCena[c.id]||0)+dt; if(c.fade>=0.95) R.preto+=dt;
   const d=J.dialogo, K=c.c7||{}, joga=!d.ativo&&c.esperando&&c.esperando.tipo==='jogavel', at=c.c2&&c.c2.jog&&c.atores[c.c2.jog.quem];
   let dir=0;
   if(d.escolha){ if(d.t>0.6) J.escolher(op[d.escolha]||0); }
   else if(d.ativo&&d.mostrado>=d.texto.length&&k%40===0){ R.falas++; J.avancarFala(); }
   if(c.luta&&c.luta.ativa&&k%12===0) J.atirarNaLuta();
   if(joga){ dir=1;
    if(c.c6&&c.c6.juntar) dir=Math.sign(c.c6.juntar.x-c.atores.lm.x);
    const t=K.acao&&K.acao.texto;
    if(c.id==='avenida7'&&t==='Empurrar') J.fazerAcaoCena();
    if(c.id==='posto8'){ const G=K.posto, lm=c.atores.lm, cfg=c.def.posto8, p=cfg.pontos.find(p=>!G.pegos[p.id]); const alvo=p?p.x:G.cheios&&(G.cheios>=2||!G.vazios)?cfg.carro:G.entregues>=3?cfg.carro:cfg.caminhao;
     if(t&&(t==='Procurar'||t==='Encher galão'&&alvo===cfg.caminhao||t==='Empurrar'||/^Ir/.test(t)&&G.entregues>=3)) J.fazerAcaoCena(); dir=Math.abs(alvo-lm.x)<8?0:Math.sign(alvo-lm.x); }
   }   // a Cena 9 (cinema9) roda no palco, que precisa de tela: quem joga ela inteira e testar_cena9_cinema.js
   if(c.c8b&&c.c8b.naCutscene) J.terminarCutscene8b({escolha:op.telhado||'puxar'});
   if(c.c6&&c.c6.decidindo&&c.tPasso>0.5) J.decidirEscada(op.escada||'tempo');
   E.dirT=dir>0; E.esqT=dir<0;
   const m=c.id+c.i+(c.or?'plano'+c.or.i:'')+(d.ativo?d.mostrado:'')+(at?Math.round(at.x/4):''); if(m!==marca){ marca=m; tMarca=0; } else { tMarca+=dt; if(tMarca>R.maxParado){ R.maxParado=tMarca; R.ondeParado=c.id+' passo '+(c.i+1); } if(tMarca>60) { R.travou=c.id+' passo '+(c.i+1); break; } }
   if(k%240===0){ J.desenhar(); JSON.stringify(J.montarEstado()); }
   J.atualizar(dt); R.t+=dt;
  }
  E.dirT=E.esqT=false; return R;
 }
 const COMECO=['origem','elevador','onibus','apartamento','rua','mercado','bloco','apartamento2','apartamento3','corredor4','apartamento4','apartamento5','apartamento6'];
 const resumo=R=>R.falas+' falas, '+(R.t/60).toFixed(1)+' min, preto '+R.preto.toFixed(1)+' s, maior parada '+R.maxParado.toFixed(1)+' s em '+R.ondeParado;
 const F=historia({arma1:0,arma2:0,fugirOuBarrar:1});
 ok(!F.travou&&!F.saiuCedo&&F.fim==='sitio6','fugir: do Jogar ate o sitio sem travar nem sair no meio ('+(F.travou||F.saiuCedo||F.fim)+'; '+resumo(F)+')');
 ok(JSON.stringify(F.cenas)===JSON.stringify([...COMECO,'escada6','garagem6','carro7','avenida7','carro8','posto8','foto8','telhado8b','cinema9','sitio6']),'fugir: as cenas na ordem ('+F.cenas.join(' > ')+')');
 ok(JSON.stringify(F.arvores)==='[1,2]','a arvore aparece no fim do capitulo 1 e do 2 ('+F.arvores+')');
 if(process.argv[2]==='tempos') console.log(Object.entries(F.porCena).map(([k,v])=>k+' '+v.toFixed(0)+'s').join(', '));
 ok(els.btIrFase.textContent==='Menu principal'&&els.btRever.textContent==='Voltar ao começo do capítulo','no fim da historia os botoes sao da historia');
 const V=historia({arma1:0,arma2:0,fugirOuBarrar:1,escada:'abaixar',telhado:'atras'});
 ok(!V.travou&&!V.saiuCedo&&V.fim==='sitio6'&&J.historia.urso==='vivo'&&JSON.stringify(V.cenas)===JSON.stringify(F.cenas),'fugir abaixando a arma na escada: do Jogar ate o fim, pelas mesmas cenas ('+(V.travou||V.saiuCedo||V.fim)+'; '+resumo(V)+')');
 const B=historia({arma1:1,arma2:1,fugirOuBarrar:0});
 ok(!B.travou&&!B.saiuCedo&&B.fim==='sitio6'&&J.historia.barrou===true,'ficar, sem pegar a arma: a barricada cede e a fuga vai ate o sitio ('+(B.travou||B.saiuCedo||B.fim)+'; '+resumo(B)+')');
 ok(JSON.stringify(B.cenas)===JSON.stringify([...COMECO,'duto6','corredor6',...F.cenas.slice(COMECO.length)]),'ficar: as cenas na ordem ('+B.cenas.join(' > ')+')');

 // ---- a escolha da escada fica guardada, e pular depois dela nao desfaz ----
 { const sv=u=>J.limparSalvo({v:1,historia:{quando:5,cena:'carro7',dif:'medio',estado:{historia:{urso:u},relacoes:{}}}}).historia.estado.historia.urso;
   ok(sv('vivo')==='vivo'&&sv('morto')==='morto'&&sv('<b>')===null&&sv(undefined)===null,'o save guarda se o urso esta vivo');
   J.comecarHistoria('medio'); J.comecarCena('escada6',true); for(let k=0;k<120*90&&!(J.cena.c6&&J.cena.c6.decidindo);k++){ const d=J.dialogo; if(d.ativo&&d.mostrado>=d.texto.length&&k%30===0) J.avancarFala(); E.dirT=!d.ativo; J.atualizar(dt); } E.dirT=false;
   const chegou=!!J.cena.c6.decidindo; J.decidirEscada('abaixar'); J.pularCena(); ok(chegou&&J.cena.id==='garagem6'&&J.historia.urso==='vivo','pular depois de abaixar a arma: segue pra garagem com o urso vivo ('+J.cena.id+')');
   J.comecarHistoria('medio'); ok(J.historia.urso===null,'comecar de novo esquece a escolha'); }
 // ---- pular cena por cena, do comeco ao fim: nunca cai no menu antes da hora ----
 J.comecarHistoria('medio'); const pulos=[J.cena.id]; for(let n=0;n<40&&J.cena.ativa;n++){ for(let i=0;i<60;i++) J.atualizar(dt); const id=J.cena.id; J.pularCena(); if(J.cena.ativa) pulos.push(J.cena.id); else { pulos.push('menu depois de '+id); } }
 ok(pulos[pulos.length-1]==='menu depois de sitio6'&&pulos.includes('onibus')&&pulos.includes('cinema9')&&!pulos.some(p=>['sitio9','casa9','quintal9'].includes(p)),'"Pular cena" passa por tudo e so volta pro menu no fim ('+pulos.join(' > ')+')');

 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
},300);
