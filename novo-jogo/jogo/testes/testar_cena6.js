// Testes da Cena 6 (Parte 6 do roteiro do LM, caminho ficar) no jogo montado (saida/jogo.html). Uso: node testes/testar_cena6.js
// Joga a abertura, a escolha, a barricada, o duto, o corredor com o machado e a barricada que cede; confere as falas palavra por palavra.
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
 const FALAS=[["lm","ok... Ok?!.. calma"],["chaz","MANO..."],["frankie_rilley","..."],["frankie","Que merda aconteceu aqui? Tu matou todo mundo LM!"],["lm","ELES TAVAM COM SANGUE, EU NAO CONFIO NELES."],
  ["rilley","Frankie, ele mesmo disse. É para uso de defesa pessoal. Eles ARROMBARAM a porta do meu AP."],
  ["lm","OK, OK, peguem qualquer coisa pesada e entulhem tudo na porta"],["rilley","Entulhem?"],["lm","tu entendeu.."],["lm","Agora... É só aguardar. "],["lm","..."],["frankie","..."],["chaz","..."],["rilley","..."],
  ["lm","ok, isso é chato pra caralho."],["chaz","Aliás, uma pergunta mano."],["lm","Chore"],["chaz","É uma escopeta? Quantas balas ainda tem?"],["lm","é sim, tem umas... *Olhando as balas*"],["lm","Umas... {balas}."],
  ["lm","Ainda tenho munição reserva na mochila. Mas é só uma. O resto e comida"],["rilley","Boa, verdade. Enquanto isso, bora estocar."],["chaz","*Já pegando um saco de arroz* Já é algo..."],
  ["lm","Enquanto vocês fazem isso, eu vou ver alguma rota de fuga daqui do AP, tem um duto de ar no banheiro que deve levar em algum lugar."],["rilley","Como tu sabe??"],["lm","Senti o cheiro de ferro no banheiro"],
  ["frankie","..."],["rilley","..."],["lm","tô zoando... Eh... Bem..."],["rilley","Sem detalhes."],["lm","Tá bom, tá bom... Eu já volto."],["rilley","Ok, o que temos?"],["rilley","Ok... "],
  ["frankie","Isso é bem pouco. Dura quanto? 1 semana?"],["chaz","Somos 4, então uns... 4 dias. E é uma boa ideia encher a banheira e todas as garrafas que temos de água, né?"],
  ["rilley","Essa ideia merece entrar para o Oscar de \"senhor óbvio\""],["frankie","Eu admito, é uma boa ideia."],["chaz","Hehe..."],
  ["lm","*Falando baixo* Caraca... Mal cheguei e já tá dando maior pepino-"],
  ["lm","*Olhando para um machado de emergência do corredor, e para uma três zumbis parados no fim do corredor* Isso vai servir como uma luva."],
  ["lm","*Ele quebra o vidro com a própria mão e pega o machado* Caraca, é mais pesada do que me lembro."]];
 const FUGA=[["chaz","Mano... esse aí morava aqui do lado."],["lm","Não olha."],["chaz","Já olhei, porra."],["rilley","Mochila. Água, comida, o que der."],["frankie","*sentada no chão, descascando o esmalte*"],["rilley","Frankie."],["frankie","Tô indo. Tô indo..."],
  ["lm","Sério?"],["rilley","Cala a boca."],["chaz","Papel higiênico conta?"],["lm","Conta pra caralho."],["chaz","...Nem Chaves."],
  ["lm","Tá com quanto?"],["chaz","Oito por cento."],["lm","Samsung."],["chaz","Vai se foder."],["urso","Graças a Deus. Gente, gente, me ajuda a—"],["lm","*escopeta levantada* Fica aí."],["urso","Não, calma, isso é do vidro, eu cortei no vidro—"],["lm","Fica. Aí."],["frankie","LM."],["urso","Cara, eu só preciso subir—"],
  ["urso","Valeu. Meu menino tá lá em cima."],["chaz","...caiu uma chave."],   // abaixar a arma: falas aprovadas pelo LM em 23/12/2026
  ["lm","...Ele tava vindo."],["lm","Ele tava VINDO, mano."],["chaz","*agachado do lado do urso* ...tem uma chave aqui."],["chaz","A gente precisa de um carro. Né?"],["rilley","O portão não abre sem luz."],["frankie","Segura em alguma coisa."],
  ["chaz","Essa porra não bota ovo faz uma semana."],["frankie","*cortando mandioca, unha roída até o talo* Ela sabe o que vem depois."],["chaz","Cadê ele?"],["frankie","Onde tu acha?"],["rilley","Tu não dormiu."],["lm","Dormi."],["rilley","LM."],["lm","...Uns vinte minuto."],["rilley","Tem gente vindo pela estrada velha."],["lm","Quantos?"],["rilley","Um. Mancando. Tá sangrando."],["rilley","Dessa vez tu olha primeiro."],["rilley","É um urso."]];
 const das=(ids,de,ate)=>[].concat(...ids.map(k=>J.DADOS.cenas[k].passos.filter(p=>p.fala).map(p=>[p.fala,p.texto])));
 const ap=J.DADOS.cenas.apartamento6.passos, iF=ap.findIndex(p=>p.acao==='rotulo'&&p.id==='fugir'), iK=ap.findIndex(p=>p.acao==='rotulo'&&p.id==='ficar');
 const fl=l=>l.filter(p=>p.fala).map(p=>[p.fala,p.texto]);
 const ficar=fl(ap.slice(0,iF)).concat(fl(ap.slice(iK)),das(['duto6','corredor6']));
 ok(JSON.stringify(ficar)===JSON.stringify(FALAS),'ficar: falas palavra por palavra ('+ficar.length+')');
 const fuga=fl(ap.slice(iF,iK)).concat(das(['escada6','garagem6','sitio6']));
 ok(JSON.stringify(fuga)===JSON.stringify(FUGA),'fugir: falas palavra por palavra ('+fuga.length+')');

 function jogar(escolha,escada){
  J.sairDaCena(false); J.historia.urso=null; J.comecarCena('apartamento6');
  const R={cenas:[],falas:[],ev:new Set(),rel:new Set(),emo:new Set(),agachou:false,barricada:false,machado:false};
  for(let k=0;k<120*400;k++){
   const c=J.cena; if(!c.ativa||c.fim) break;
   if(R.cenas[R.cenas.length-1]!==c.id) R.cenas.push(c.id);
   if(c.id==='carro7'){ J.comecarCena('sitio6',true); continue; }   // as Cenas 7 e 8 tem o teste delas (testar_cena7.js)
   const d=J.dialogo; if(c.c6&&c.c6.decidindo&&c.tPasso>0.5) J.decidirEscada(escada||'tempo');
   for(const n in c.atores) if(['chorando','panico','triste'].includes(c.atores[n].emocao)&&J.historia.urso) R.emo.add(c.id+' '+n+' '+c.atores[n].emocao); if(c.c6&&c.c6.urso&&c.c6.urso.q===7) R.corpo=true; if(c.c6&&c.c6.olhaCarro) R.olhaCarro=true; if(c.c6&&c.c6.seguraCano) R.pegou=true;
   if(d.escolha){ if(d.t>0.6) J.escolher(escolha); }
   else if(d.ativo&&d.mostrado>=d.texto.length&&k%50===0){ R.falas.push(d.texto); J.avancarFala(); }
   const anda=!d.ativo&&c.esperando&&c.esperando.tipo==='jogavel', alvo=c.c6&&c.c6.juntar?c.c6.juntar.x:1e9; E.dirT=!!anda&&alvo>c.atores.lm.x; E.esqT=!!anda&&alvo<c.atores.lm.x;
   if(c.luta&&c.luta.ativa){ if(k%12===0) J.atirarNaLuta(); if(c.atores.lm.arma==='machado') R.machado=true; }
   if(c.sofaX!==undefined&&c.sofaX<60&&c.gelX<40) R.barricada=true;
   if(c.c6&&c.c6.agacha) R.agachou=true;
   if(k%90===0){J.desenhar(); for(const x of J.montarEstado().eventos){ R.ev.add(x.tipo||JSON.stringify(x)); if(x.tipo==='relacao_mudou') R.rel.add(x.entre.join('+')+(x.para>x.de?'+':x.para<x.de?'-':'=')+' '+x.t); }}
   if(c.id==='sitio6'&&c.atores.rilley.sentado&&c.atores.rilley.dy<-40) R.telhado=true; if(c.c6&&c.c6.tiro) R.tiro=true; if(c.c6&&c.c6.radio) R.radio=true;
   J.atualizar(dt);
  }
  R.fim=J.cena.fim; R.texto=J.cena.fimTexto; R.id=J.cena.id; R.L=J.cena.luta; return R;
 }
 const F=jogar(1);
 ok(JSON.stringify(F.cenas.slice(0,4))===JSON.stringify(['apartamento6','escada6','garagem6','carro7'])&&F.cenas[F.cenas.length-1]==='sitio6','fugir: passa pela Cena 7 e, depois dela, o sitio ('+F.cenas.join(' > ')+')');
 ok(F.tiro&&F.radio,'o tiro na escada e o radio do carro acontecem');
 ok(F.telhado,'no sitio a Rilley sobe e senta no telhado');
 ok(F.fim&&F.id==='sitio6'&&F.texto==='continua...','fugir termina no sitio ('+F.id+': '+F.texto+')');
 ok([...F.rel].some(x=>/^lm\+frankie-/.test(x))&&[...F.rel].some(x=>/^lm\+rilley\+/.test(x)),'fugir mexe nos pontos de amizade ('+F.rel.size+')');
 // ---- a escolha na escada: o caminho de abaixar a arma, inteiro, sem nada do que so existe depois do tiro ----
 ok(J.historia.urso==='morto'&&F.corpo&&F.pegou&&F.falas.includes('...Ele tava vindo.')&&F.falas.includes('Dessa vez tu olha primeiro.')&&!F.falas.some(t=>/Valeu|caiu uma chave|É um urso/.test(t)),'o tempo acaba: o LM atira e a historia e a de antes');
 { const A=jogar(1,'atirar'); ok(J.historia.urso==='morto'&&JSON.stringify(A.falas)===JSON.stringify(F.falas),'escolher atirar da no mesmo caminho'); }
 { const V=jogar(1,'abaixar');
  ok(J.historia.urso==='vivo'&&V.fim&&V.id==='sitio6'&&JSON.stringify(V.cenas)===JSON.stringify(F.cenas),'abaixar a arma: a historia vai ate o fim ('+V.cenas.join(' > ')+')');
  const i=V.falas.indexOf('Valeu. Meu menino tá lá em cima.'); ok(i>0&&V.falas[i+1]==='...caiu uma chave.'&&V.falas[i+2]==='A gente precisa de um carro. Né?','as falas aprovadas, na ordem');
  ok(!V.tiro&&!V.corpo&&!V.falas.some(t=>/Ele tava|do lado do urso|tu olha primeiro/.test(t)),'sem tiro, sem corpo e sem as falas de depois do tiro');
  ok(![...V.emo].some(e=>/chorando|panico/.test(e)||/^(escada6|garagem6)/.test(e)),'ninguem chora nem fica com a cara de quem viu alguem morrer ('+[...V.emo].join(', ')+')');
  ok(V.falas[V.falas.length-1]==='É um urso.'&&V.olhaCarro&&!V.pegou,'3 anos depois: "É um urso.", ele olha o carro e nao pega a escopeta');
  ok([...V.rel].some(x=>/^lm\+frankie\+/.test(x)||/^frankie\+lm\+/.test(x)),'a Frankie confia mais no LM'); }
 // ---- o curativo do mercado: a terceira saida. Mesmas falas de abaixar a arma, o urso sobe com a faixa nova, e sem ter comprado nao da ----
 { const dele=()=>{const c=J.cena&&J.cena.c6; if(c&&c.urso){vistos.add(c.urso.q); if(c.curado) curou=true;}}; let vistos=new Set(),curou=false; const at=J.atualizar;
  J.atualizar=d=>{at(d); dele();}; J.historia.compras=['agua','curativo']; const V=jogar(1,'curativo'), Q=[...vistos]; const abaixa=(J.historia.compras=null,jogar(1,'abaixar'));
  ok(V.fim&&J.historia.urso==='vivo'&&curou&&JSON.stringify(V.falas)===JSON.stringify(abaixa.falas),'jogar o curativo: o urso vive e nenhuma fala nova entra');
  ok([12,13,14,15].every(q=>Q.includes(q)),'ele sobe com o curativo novo no braco ('+Q.sort((x,y)=>x-y).join(',')+')');
  ok(!V.tiro&&!V.corpo&&[...V.rel].some(x=>/frankie.*2|2.*frankie/.test(x)),'sem tiro, e a Frankie confia mais ainda ('+[...V.rel].filter(x=>/frankie/.test(x)&&/lm/.test(x)).join(' ')+')');
  J.historia.compras=['agua']; jogar(1,'curativo'); ok(J.historia.urso==='morto','sem ter comprado o curativo, a terceira saida nao existe'); J.atualizar=at; J.historia.compras=null; }
 const R=jogar(0);
 ok(JSON.stringify(R.cenas)===JSON.stringify(['apartamento6','duto6','corredor6',...F.cenas.slice(1)]),'ficar: duto, corredor, e a barricada devolve pra mesma fuga ('+R.cenas.join(' > ')+')');
 ok(R.barricada,'sofa e geladeira vao pra porta');
 ok(R.falas.some(t=>t==='Umas... uma.'),'o LM fala quantas balas tem (sem ter jogado a Cena 5: uma)');
 ok(R.agachou,'o LM se agacha no duto');
 ok(R.machado,'o LM luta com o machado');
 ok(J.historia.barrou===true&&R.fim&&R.id==='sitio6'&&R.texto==='continua...','a historia lembra que ele barrou, e termina no sitio ('+R.id+': '+R.texto+')');
 { const f=J.DADOS.cenas.fogueira6.passos; ok(f.some(p=>p.acao==='corte'||p.acao==='fim')&&f.length>3,'a fogueira do LM (5 anos depois) continua guardada inteira'); }
 ok(R.rel.size>=5,'ficar mexe nos pontos de amizade ('+R.rel.size+')');
 console.log(errs.length?errs.length+' FALHAS':'TUDO OK'); process.exit(errs.length?1:0);
},50);
