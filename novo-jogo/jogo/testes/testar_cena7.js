// Testes das Cenas 7 e 8 (caminho fugir) no jogo montado (saida/jogo.html). Uso: node testes/testar_cena7.js
// Joga as duas cenas ate o fim por cada caminho (com e sem a sirene, as tres escolhas da foto) e confere as falas com o roteiro.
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
 const C=J.DADOS.cenas, md=fs.readFileSync(require('path').join(__dirname,'..','..','planos','roteiro_cenas_7_8.md'),'utf8');
 // as falas do roteiro, na ordem: "Nome: texto" em qualquer lugar da linha (as das escolhas vem depois de uma rubrica)
 const IDS={Frankie:'frankie',LM:'lm',Rilley:'rilley',Chaz:'chaz'}, doRoteiro=[];
 for(const l of md.split('\n')){ const m=l.match(/^(?:Se [^.]+\. \*.*\* )?(Frankie|LM|Rilley|Chaz): (.*)$/); if(m) doRoteiro.push([IDS[m[1]],m[2]]); }
 const ids=['carro7','avenida7','carro8','posto8','foto8','fotoTurma8','fotoChao8'];
 const noJogo=[].concat(...ids.map(k=>C[k].passos.filter(p=>p.fala).map(p=>[p.fala,p.texto])));
 ok(JSON.stringify(noJogo)===JSON.stringify(doRoteiro),'falas iguais ao roteiro, na ordem ('+noJogo.length+' de '+doRoteiro.length+')');
 const esc=C.foto8.passos.find(p=>p.acao==='escolha').opcoes.map(o=>o.texto);
 ok(esc.every(t=>md.includes('['+t+']'))&&esc.length===3,'as tres escolhas da foto com o texto do roteiro');
 ok(C.garagem6.passos.some(p=>p.acao==='corte'&&p.para==='carro7'),'a fuga da Cena 6 segue pra Cena 7');

 { // um carro so na historia (LM, 23/12): toda cena que mostra o carro usa o desenho de sistemas/veiculos.js, com a mesma cor
  const ler=n=>fs.readFileSync(require('path').join(__dirname,'..','sistemas',n+'.js'),'utf8'), v=ler('veiculos'), usa={cena6:/desenharCarroAberto\([^;]*COR_CARRO/,cena7:/desenharCarroV\([^;]*COR_CARRO/,cutscene8b:/arteCarro\(m,COR_CARRO[,)]/,cena9_lugar:/arteCarro\(m, COR_CARRO[,)]/};
  ok(/function arteCarroAberto\(/.test(v)&&Object.keys(usa).every(k=>usa[k].test(ler(k)))&&!/#a8382e/.test(ler('cena6')),'garagem, estrada, posto, 8B e roca: o mesmo carro, da mesma cor');
  const lug=['garagem6','carro7','carro8','fotoTurma8'].map(k=>JSON.stringify(['chaz','rilley','lm','frankie'].map(q=>C[k].atores[q].x))); ok(new Set(lug).size===1,'dentro do carro cada um fica sempre no mesmo lugar '+lug[0]); }
 // o robo: anda, aperta o botao de acao, escolhe
 function jogar(op){
  J.sairDaCena(false); J.historia.foto=null; J.historia.galoes=null; J.comecarCena('carro7');
  const R={cenas:[],falas:[],ev:{},acoes:new Set(),lento:0,maxZ:0,fala2:0};
  for(let k=0;k<120*500;k++){
   const c=J.cena; if(!c.ativa||c.fim) break;
   if(R.cenas[R.cenas.length-1]!==c.id) R.cenas.push(c.id);
   if(c.id==='cinema9'){ J.comecarCena('sitio6',true); continue; }   // a Cena 9 tem o teste dela (testar_cena9_cinema.js)
   const d=J.dialogo, K=c.c7||{}, joga=!d.ativo&&c.esperando&&c.esperando.tipo==='jogavel';
   if(d.escolha){ if(d.t>0.6) J.escolher(op.foto); }
   else if(d.ativo&&d.mostrado>=d.texto.length&&k%40===0){ R.falas.push(d.texto); J.avancarFala(); }
   let dir=0;
   if(joga&&c.id==='avenida7'){
    const t=K.acao&&K.acao.texto; if(t) R.acoes.add(t);
    if(t==='Empurrar'&&op.reage) J.fazerAcaoCena(); else if(t==='Desligar sirene'&&op.desliga) J.fazerAcaoCena();
    dir=1; R.maxZ=Math.max(R.maxZ,c.luta.z.length);
   }
   if(joga&&c.id==='posto8'){
    const G=K.posto; R.noCarro=G.entregues; const lm=c.atores.lm, cfg=c.def.posto8, t=K.acao&&K.acao.texto; if(t) R.acoes.add(t.replace(/\(.*/,''));
    if(G.cheios>=2&&Math.abs(lm.vel)>1) R.lento=Math.max(R.lento,Math.abs(lm.vel));
    const p=cfg.pontos.find(p=>!G.pegos[p.id]);
    let alvo;
    if(p) alvo=p.x; else if(G.cheios&&(G.cheios>=op.leva||!G.vazios)) alvo=cfg.carro; else if(G.entregues+G.cheios>=op.quer&&G.entregues>=op.quer) alvo=cfg.carro; else alvo=cfg.caminhao;
    if(t&&(t==='Procurar'||t==='Encher galão'&&alvo===cfg.caminhao||t==='Empurrar'&&op.reage||/^Ir/.test(t)&&G.entregues>=op.quer)) J.fazerAcaoCena();
    dir=Math.abs(alvo-lm.x)<8?0:Math.sign(alvo-lm.x);
   }
   if(c.id==='telhado8b'){ const T=c.c8b||{}; if(T.naCutscene) J.terminarCutscene8b({escolha:'puxar',chance:80}); }
   E.dirT=dir>0; E.esqT=dir<0;
   if(k%60===0){ J.desenhar(); for(const x of J.montarEstado().eventos){ const n=x.tipo; if(n) (R.ev[n]=R.ev[n]||new Set()).add(x.t); } }
   J.atualizar(dt);
  }
  E.dirT=E.esqT=false; R.fim=J.cena.fim; R.id=J.cena.id; R.h=Object.assign({},J.historia); return R;
 }
 const n=(R,k)=>R.ev[k]?R.ev[k].size:0;
 const FIM={guardar:'foto8',mostrar:'fotoTurma8',jogar:'fotoChao8'};
 const casos=[{nome:'sirene ligada, guardar',foto:0,marca:'guardar',desliga:false,reage:true,quer:2,leva:1},{nome:'sirene desligada, mostrar',foto:1,marca:'mostrar',desliga:true,reage:true,quer:5,leva:3},{nome:'sem reagir, jogar fora',foto:2,marca:'jogar',desliga:false,reage:false,quer:3,leva:2}];
 const rs=casos.map(o=>{ const R=jogar(o);
  const vai=['carro7','avenida7','carro8','posto8','foto8'].concat(o.marca==='mostrar'?['fotoTurma8']:[],['telhado8b'],o.marca==='jogar'?['fotoChao8']:[],['cinema9','sitio6']);
  ok(JSON.stringify(R.cenas)===JSON.stringify(vai)&&R.fim,o.nome+': vai ate o sitio ('+R.cenas.join(' > ')+')');
  ok(R.h.foto===o.marca&&R.h.galoes===Math.max(0,R.noCarro-3)&&R.noCarro>=o.quer,o.nome+': historia guarda a foto e a sobra ('+R.h.foto+', '+R.h.galoes+')');
  ok(R.falas.filter(t=>t==='Ele tá preso no cinto, mano.').length===1,o.nome+': a conversa do motorista acontece uma vez so');
  return R; });
 ok(rs[0].falas.includes('Não tem pano.')&&!rs[0].falas.includes('Guarda isso.')&&rs[1].falas.includes('Guarda isso.')&&!rs[2].falas.includes('Guarda isso.'),'cada escolha tem a sua fala');
 ok(rs[0].maxZ>=2&&rs[1].maxZ<rs[0].maxZ,'a sirene chama infectado; desligada, vem menos ('+rs[0].maxZ+' contra '+rs[1].maxZ+')');
 ok(n(rs[1],'sirene_desligada')===1&&n(rs[1],'cena_cinto')===1&&n(rs[0],'sirene_desligada')===0,'da pra desligar na cabine, e o motorista avanca no cinto');
 ok(rs[2].ev.cena_agarrado&&rs[2].ev.cena_empurrou_zumbi,'agarrado sem reagir, o LM se solta sozinho');
 ok(rs[1].lento>0&&rs[1].lento<60,'com galao cheio ele anda mais devagar ('+Math.round(rs[1].lento)+' px/s)');
 ok(n(rs[0],'galao_cheio')>=2&&n(rs[1],'cena_achou')===3,'acha a mangueira e enche os galoes');
 console.log(errs.length?errs.length+' FALHAS':'TUDO OK'); process.exit(errs.length?1:0);
},50);
