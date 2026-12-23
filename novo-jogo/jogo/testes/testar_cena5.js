// Testes da Cena 5 (Parte 5 do roteiro do LM) no jogo montado (saida/jogo.html). Uso: node testes/testar_cena5.js
// Joga as quatro combinacoes das duas escolhas e confere: falas (texto exato), alerta no celular, pontos de amizade, tiros da demora, porta e a luta com 5 zumbis.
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
const sonsTocados=[]; sandbox.aoSom=(e,d)=>sonsTocados.push(e);
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const est=()=>J.montarEstado(), estC=()=>J.montarEstado().cena;
 const D=J.DADOS, C=D.cenas.apartamento5;
 ok(!!C&&C.cenario==='apartamento','a cena apartamento5 existe');

 // ---- as falas, palavra por palavra ----
 const COMECO=[["chaz","Surto biológico?"],["lm","puta que pariu... Tu ainda usa Samsung?"],["chaz","..."],["lm","*pega o celular e clica em Ok para remover o aviso*"],
  ["lm","Oque significa esse \"surto biológico\"?"],["frankie","Arma nuclear?"],["rilley","Pior... É contagioso segundo o próprio aviso."],["voz_fora","NAO! ---- DEIXA ELES --- *Vocês não conseguem ouvir tudo*"]];
 const PEGOU=[["frankie","PORRA?? LM? P-PORQUE TU TEM UMA ARMA?"],["lm","defesa pessoal, só pra nois se sentir seguro"],["chaz","..."],["rilley","Pelo menos pra isso."]];
 const NAO=[["chaz","Ok, o que nois faz?"],["rilley","*olha para a mochila de LM, onde tá a arma*"],["rilley","Só trancar a porta, é o que temos."]];
 const MEIO=[["frankie","Isso vai acabar logo? Preciso fazer as unhas. "],["chaz","Unhas? Essa hora?"],["frankie","Qualé, eh... Tipo... Um banho de lua..."],["frankie","Só que de unha."],["frankie","..."],
  ["lm","*rindo*  Puta que pariu, que mentira fudida de ruim kakaka"],["rilley","Não é hora pra isso, Frankie."],["frankie","Tá legal.. "],["chaz","Tu tá assistindo muito Henry danger."],
  ["frankie","Melhor seriado, tá legal?"],["lm","Não melhor que chaves-"],["rilley","Da pra vocês ficarem quietos? Ouçam... "]];
 ok(C.passos.filter(p=>p.fala).every(p=>!p._nova),'nenhuma fala inventada nesta cena');

 // joga a cena inteira. e1/e2: opcao (0 pegar, 1 nao pegar); demora: segundos parado na segunda escolha
 function jogar(e1,e2,op){
  op=op||{}; J.sairDaCena(false); const ini=J.tempo; J.comecarCena('apartamento5');
  const R={ini,falas:[],sons:[],ev:new Map(),opcoes:{},t:0,alerta:new Set(),avisos:[],maxVivos:0,armaNoMeio:null}; const s0=sonsTocados.length; let av=null, ult=null;
  for(let k=0;k<120*400;k++){
   const cc=J.cena; if(!cc.ativa||cc.fim) break;
   if(cc.id!=='apartamento5'){ R.seguiu=cc.id; R.corpos=cc.luta&&cc.luta.corpos.length; break; }
   ult=cc;
   if(cc.alerta) R.alerta.add(cc.alerta.estado);
   if(op.ok&&cc.alerta&&cc.alerta.estado==='esperandoOk'&&cc.alerta.t>0.6) J.apertarOkAlerta();
   if(J.dialogo.escolha){
    const id=J.dialogo.escolha; R.opcoes[id]=J.dialogo.opcoes.map(o=>o.texto);
    if(!R['cedo'+id]){ R['cedo'+id]=true; J.escolher(0); R['trava'+id]=J.dialogo.escolha===id; }   // toque na hora que abre nao conta
    if(id==='arma2'&&R.armaNoMeio===null) R.armaNoMeio=!!cc.atores.lm.arma;
    const n=sonsTocados.slice(s0).filter(x=>x==='tiro_corredor').length; if(id==='arma2') R.tirosAntes=n;
    if(J.dialogo.t>(id==='arma2'?(op.demora||0.6):0.6)) J.escolher(id==='arma1'?e1:e2);
   } else if(J.dialogo.ativo&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%60===0) J.avancarFala();
   const E0=J.montarEstado(); for(const x of E0.eventos) R.ev.set(JSON.stringify(x),x); const a=E0.cena.avisoDeRelacao; if(a&&JSON.stringify(a)!==av){ av=JSON.stringify(a); R.avisos.push(a.entre.join('+')+(a.para>a.de?'+':'-')); }
   const L=cc.luta; if(L&&L.ativa){ R.lutou=true; R.maxVivos=Math.max(R.maxVivos,L.z.length); if(L.preso>0) R.preso=true; if(k%12===0&&(!op.espera||L.t>op.espera)) J.atirarNaLuta(); E.esqT=op.anda&&L.t<1; }
   if(k%180===0){J.desenhar();JSON.stringify(J.montarEstado());}
   J.atualizar(dt); R.t+=dt;
  }
  E.esqT=false; J.desenhar();
  R.falas=ult.falasVistas.map(f=>[f.falanteId,f.texto]); R.sons=sonsTocados.slice(s0); R.eventos=[...R.ev.values()].filter(x=>x.t>=R.ini); R.fim=R.seguiu==='apartamento6'; R.est=J.montarEstado().cena; R.lm=ult.atores.lm; R.quebrou=!!ult.portaQuebrada; R.luta=ult.luta;
  R.rel=k=>((R.est.relacoes||{})[k]||{amizade:5}).amizade; return R;
 }
 const igual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

 // 1) pega e fica com ela: luta
 const A=jogar(0,0,{ok:true,anda:true});
 ok(igual(A.falas,[...COMECO,...PEGOU,...MEIO]),'pegando a arma: '+A.falas.length+' falas na ordem e com o texto exato');
 ok(['tocando','aberto','esperandoOk','fechando','fechado'].every(e=>A.alerta.has(e)),'o alerta toca, abre no celular do Chaz e fecha no OK ('+[...A.alerta].join(' > ')+')');
 ok(!els.alertaCel.classList.contains('on'),'a tela do celular some');
 ok(A.sons.includes('alerta_celular')&&A.sons.includes('alerta_ok')&&A.sons.includes('grito_fora')&&A.sons.filter(x=>x==='tiro_fora').length===6&&A.sons.filter(x=>x==='tiro_fundo').length===6,'sons na ordem do roteiro: alerta, OK, grito, tiros la fora e tiros ao fundo');
 ok(A.sons.indexOf('grito_fora')<A.sons.indexOf('tiro_fora')&&A.sons.indexOf('tiro_fora')<A.sons.indexOf('tiro_fundo'),'primeiro o grito, depois os tiros, bem depois os do fundo');
 ok(igual(A.opcoes.arma1,['Pegar arma','Não pegar arma por enquanto.']),'as opcoes sao as do LM: '+A.opcoes.arma1.join(' / '));
 ok(A.travaarma1&&A.travaarma2,'toque no instante em que a escolha abre nao escolhe sem querer');
 ok(A.rel('frankie+lm')===3&&A.rel('lm+rilley')===7&&A.rel('chaz+lm')===5,'pegar nas duas: Frankie -2, Rilley +2, Chaz igual');
 ok(igual(A.avisos.slice(0,2),['lm+frankie-','lm+rilley+']),'os avisos aparecem um de cada vez ('+A.avisos.join(', ')+')');
 ok(A.sons.includes('relacao_desce')&&A.sons.includes('relacao_sobe'),'perder e ganhar ponto tem sons diferentes');
 ok(A.lutou&&A.quebrou&&A.sons.includes('porta_arromba')&&A.sons.filter(x=>x==='porta_pancada').length>=6,'os zumbis batem e arrombam a porta');
 ok(A.luta.total===5&&A.luta.mortos===5&&A.eventos.filter(e=>e.tipo==='cena_zumbi_morreu').length===5,'sao 5 zumbis e os 5 caem ('+A.luta.tiros+' tiros)');
 ok(A.maxVivos<=3,'no maximo 3 dentro do AP ao mesmo tempo ('+A.maxVivos+')');
 ok(A.fim&&A.corpos===5&&!els.fimCena.classList.contains('on')&&!sandbox.document.body.classList.contains('cenaLuta'),'segue pra Cena 6 sem tela de continua, com os 5 corpos no chao, e os controles da luta somem ('+A.t.toFixed(0)+' s)');

 // 2) nao pega nenhuma vez
 const B=jogar(1,1);
 ok(igual(B.falas,[...COMECO,...NAO,...MEIO]),'sem pegar a arma: '+B.falas.length+' falas na ordem e com o texto exato');
 ok(B.alerta.has('fechado'),'sem o jogador apertar, o LM aperta o OK sozinho');
 ok(B.rel('frankie+lm')===7&&B.rel('chaz+lm')===7&&B.rel('lm+rilley')===3,'nao pegar nas duas: Frankie +2, Chaz +2, Rilley -2 (e a cena rejogada nao soma com a anterior)');
 ok(B.sons.includes('chave'),'a Rilley tranca a porta');
 ok(B.sons.filter(x=>x==='tiro_corredor').length===6&&B.lutou&&B.quebrou&&B.lm.arma&&B.fim,'sem arma: os tiros no corredor, silencio, e a porta cede: ele corre ate a mochila e a historia chega na Cena 6 do mesmo jeito');

 // 3) pega e depois guarda
 const G=jogar(0,1);
 ok(igual(G.opcoes.arma2,['Ficar com a arma na mão','Guardar a arma por enquanto.'])&&G.armaNoMeio,'com a arma na mao, os botoes mudam de texto: '+G.opcoes.arma2.join(' / '));
 ok(G.lutou&&G.fim,'guardar a arma: ela volta pra mochila, e ele tem que buscar de novo');
 ok(G.rel('frankie+lm')===5&&G.rel('lm+rilley')===5&&G.rel('chaz+lm')===6,'pegar e guardar: Frankie e Rilley voltam pro 5, Chaz +1');

 // 4) nao pega, demora, e so pega depois
 const H=jogar(1,0,{demora:19,espera:9});
 ok(igual(H.opcoes.arma2,['Pegar arma','Não pegar arma por enquanto.'])&&!H.armaNoMeio,'sem a arma, a segunda escolha repete as opcoes do LM');
 ok(H.tirosAntes===6&&H.eventos.filter(e=>e.tipo==='escolha_demora').length===2,'demorando 19 s: tiros atras da porta duas vezes ('+H.tirosAntes+' tiros)');
 ok(H.lutou&&H.lm.arma&&H.luta.mortos===5&&H.fim,'ele busca a arma e a luta acontece');
 ok(H.preso&&H.sons.includes('zumbi_empurra'),'se deixar chegar perto o zumbi agarra e o LM empurra (ninguem morre)');
 ok(!A.eventos.some(e=>e.tipo==='escolha_demora'),'escolhendo rapido nao tem tiro no corredor');
 ok(J.escolhasFeitas.slice(-2).map(x=>x.marca).join()==='nao_pegar,pegar','as escolhas ficam guardadas pra IA e pras proximas partes');

 // ---- limites e saida no meio ----
 for(let n=0;n<12;n++){ jogarSo('lm','frankie',-1); } function jogarSo(a,b,d){ J.cena.def.passos.push({acao:'relacao',entre:[a,b],delta:d}); J.cena.i=J.cena.def.passos.length-2; J.cena.esperando={tipo:'tempo',seg:0}; J.cena.fim=false; J.atualizar(dt); J.cena.def.passos.pop(); }
 ok(J.montarEstado().cena.relacoes['frankie+lm'].amizade===0,'a amizade nao passa de zero pra baixo');
 J.comecarCena('apartamento5'); let k=0; while(!(J.cena.luta&&J.cena.luta.ativa&&J.cena.luta.t>2)&&k++<120*200){ if(J.dialogo.escolha){ if(J.dialogo.t>0.5) J.escolher(0); } else if(J.dialogo.ativo&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%60===0) J.avancarFala(); J.atualizar(dt); }
 ok(J.cena.luta&&J.cena.luta.ativa,'(entrou na luta de novo)');
 J.sairDaCena(true); for(let i=0;i<240;i++) J.atualizar(dt); J.desenhar();
 ok(!J.cena.ativa&&!sandbox.document.body.classList.contains('cenaLuta')&&!J.dialogo.ativo,'pular no meio da luta volta pra fase sem sobrar nada');
 J.comecarCena('apartamento4'); for(let i=0;i<240;i++) J.atualizar(dt); J.desenhar(); ok(!J.cena.luta&&!J.cena.portaQuebrada,'a Parte 4 rejogada depois tem a porta inteira');
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
},20);
