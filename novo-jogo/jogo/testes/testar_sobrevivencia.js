// Testes da sobrevivencia: sangrar, curativo, infeccao escondida, virar zumbi, folego, empurrao que falha e as poses de "nao to bem".
// Uso: node testes/testar_sobrevivencia.js   (precisa de saida/jogo.html: rode python3 construir.py antes)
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120, Z=J.DADOS.zumbis, SV=Z.sobrevivencia, INF=SV.infeccao;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const seg=(s,f)=>{for(let i=0;i<Math.round(s*120);i++){f&&f(i);J.atualizar(dt);}};
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;};
 const evs=()=>J.montarEstado().eventos;
 seg(5); J.desenhar(); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3);
 J.ligarZumbis(false); J.ligarCompanheiros(false);   // a cabeca dos companheiros tem teste proprio (testar_grupo.js)
 
 const c=P[0], M=J.mochila;
 const por=(e,col)=>{e.x=col*16+8-e.w/2; e.y=16*16-e.h; e.vx=e.vy=0; e.noChao=false; e.yTopo=undefined; e.acao=null;};
 const novo=(col,olha,tipo)=>{const z=J.novoZumbi({id:'t',col,chao:16,cabeca:0,olha,area:[col-3,col+3],tipo:tipo||'normal'}); z.bracos.frente=z.bracos.tras=3; J.zumbis.push(z); return z;};
 const limpar=()=>{solt(); J.zumbis.length=0; J.chumbos.length=0; J.perigos.pocas.length=0; for(const p of P){delete J.saude[p.id]; p.ajudaEm=1e9; p.folego=100; p.semAr=false; p.curando=null; p.aviso=null; p.acao=null; p.pego=null; p.emocao='neutro';}
   J.dor.pausa=0; J.arma.mira=0; por(c,50); c.olha=1; M.itens.curativo=2; M.itens.alcool=1; while(J.atual!==0) J.trocar(); seg(0.2); };
 const chance0=INF.chance.medio; INF.chance.medio=0;   // sorteio desligado: cada teste liga quando precisa
 const vida=()=>J.saude.chaz.vida, feridas=()=>J.saude.chaz.feridas;
 const semAcao=()=>{ J.dor.pausa=0; c.acao=null; };

 // ---- 1. nada sara sozinho ----
 for(const tipo of ['mordida','mordidaSemBraco','machado']){ limpar(); J.machucar(c,tipo,1); let t=0; while(!(J.saude.chaz.morto>0)&&t<200){ seg(1); t++; }
   ok(t>=60&&t<=122&&J.saude.chaz.causa==='sangrou',tipo+': sem curativo sangra ate morrer em '+t+' s (60 a 120 pra reagir)'); }
 limpar(); J.machucar(c,'arranhao',1,{parte:'tronco'}); seg(25); ok(J.sangrando(c),'arranhao ainda sangra aos 25 s'); seg(7); const va=vida();
 ok(!J.sangrando(c)&&feridas().length===1,'aos 32 s o arranhao estancou, mas a ferida continua'); seg(60);
 ok(feridas().length===1&&Math.abs(vida()-va)<0.01,'mais 60 s parado: ferida aberta nao sara e a vida nao volta');
 limpar(); J.machucar(c,'pancada',1,{parte:'perna'}); const vp=vida(); seg(60); ok(feridas().length===1&&vida()===vp,'roxo da queda: nao sangra, mas fica ate por curativo');

 // ---- 2. curativo ----
 semAcao(); ok(J.podeCurar(c)&&J.comecarCurativo(c)===true,'comeca o curativo'); seg(1.5);
 let C=J.estadoCorpo(c); ok(C.curando>0.4&&C.curando<0.6&&M.itens.curativo===2,'no meio: '+C.curando.toFixed(2)+' feito e ainda nao gastou');
 ok(J.comecarCurativo(c)===false,'nao comeca outro por cima'); seg(1.7);
 ok(c.curando===null&&feridas()[0].curativo&&M.itens.curativo===1&&!J.podeCurar(c),'terminou em 3 s: gastou 1 curativo e a ferida esta tratada');
 seg(5); ok(vida()>vp,'tratado e parado: a vida volta'); let v1=vida(); E.dirT=true; seg(0.6); v1=vida(); seg(2); solt(); ok(vida()===v1,'andando a vida nao volta');
 seg(Z.dano.pancada.cura); ok(feridas().length===0,'com curativo a ferida sara no tempo dela');
 const interrompe=(nome,faz)=>{ limpar(); J.machucar(c,'pancada',1,{parte:'perna'}); semAcao(); const comecou=J.comecarCurativo(c); seg(1); faz(); seg(0.3); solt(); const parou=!c.curando; seg(3);
   ok(comecou&&parou&&M.itens.curativo===2&&!feridas()[0].curativo,'interrompe: '+nome+' (nao gasta)'); };
 interrompe('andar',()=>{E.dirT=true;}); interrompe('pular',()=>{E.puloT=true;}); interrompe('levar um golpe',()=>{J.machucar(c,'arranhao',1);});
 interrompe('ser agarrado',()=>{const z=novo(51,-1); J.agarrar(z,c);}); interrompe('atirar',()=>{J.arma.espera=0; J.arma.cartuchos=6; J.atirar();});
 limpar(); J.machucar(c,'pancada',1,{parte:'perna'}); M.itens.curativo=0; semAcao(); ok(J.comecarCurativo(c)===false&&J.podeCurar(c),'sem curativo na mochila nao comeca');
 ok(J.curarAtual()===false&&c.aviso.texto==='sem curativo','curarAtual() diz por que nao deu');
 limpar(); ok(J.comecarCurativo(c)===false&&!J.podeCurar(c),'sem ferida nao comeca');
 limpar(); J.machucar(c,'pancada',1,{parte:'perna'}); J.machucar(c,'mordida',1,{parte:'pescoco'}); semAcao(); J.comecarCurativo(c); ok(c.curando.parte==='pescoco','primeiro a que sangra'); seg(3.2);
 ok(!J.sangrando(c)&&J.podeCurar(c),'estancou a mordida; a perna ainda espera');
 // braco arrancado: nao tem curativo que segure
 limpar(); J.machucar(c,'mordida',1,{parte:'braco'}); { const s=J.saude.chaz, a=Z.agarrao, g=[a.chanceArrancar,a.partesMordida]; a.chanceArrancar=1; a.partesMordida=['braco']; const z=novo(51,-1), y=novo(49,1); J.agarrar(z,c); J.agarrar(y,c); seg(1.2+a.avisoBraco,()=>{J.dor.pausa=0;}); a.chanceArrancar=g[0]; a.partesMordida=g[1];
   J.zumbis.length=0; M.itens.curativo=5; ok(s.semBraco,'braco arrancado'); let n=0; for(let k=0;k<4&&J.podeCurar(c);k++){ semAcao(); if(J.comecarCurativo(c)){ seg(3.1); n++; } }
   ok(n>0&&J.sangrando(c)&&!J.podeCurar(c),'trata o resto, mas o toco continua sangrando e nao da pra tratar'); let t=0; while(!(s.morto>0)&&t<60){ seg(1); t++; } ok(s.causa==='sangrou','e morre disso ('+t+' s)'); }

 // ---- 3. infeccao escondida ----
 const R=sandbox.Math.random, sorteio=(v,f)=>{ sandbox.Math.random=()=>v; try{ return f(); } finally{ sandbox.Math.random=R; } };
 INF.chance.medio=chance0; ok(J.dificuldade==='medio'&&J.mudarDificuldade('xx')===false,'dificuldade comeca no medio');
 for(const [d,p] of [['facil',.15],['medio',.3],['dificil',.5],['hardcore',.7]]){ J.mudarDificuldade(d); const t=(tipo,v)=>{ delete J.saude.chaz; return sorteio(v,()=>J.sortearInfeccao(c,tipo)); };
   ok(t('mordida',p-.01)&&!t('mordida',p+.01)&&t('arranhao',p/4-.01)&&!t('arranhao',p/4+.01)&&!t('machado',0),d+': mordida '+p+', arranhao um quarto, machado nao infecta'); }
 J.mudarDificuldade('medio'); INF.chance.medio=1;
 limpar(); J.machucar(c,'mordida',1,{parte:'ombro'}); ok(J.saude.chaz.infeccao,'mordido e infectado');
 { const e=J.montarEstado(), txt=JSON.stringify([e.saude,e.eventos,J.estadoCorpo(c)]); ok(!/infec|infect|febre/i.test(txt),'nada no estado, nos eventos nem no estadoCorpo conta que infectou'); }
 semAcao(); INF.chance.medio=0; J.comecarCurativo(c); sorteio(0,()=>seg(3.2)); ok(!J.saude.chaz.infeccao&&M.itens.alcool===0,'alcool logo depois da mordida pode cortar a infeccao');
 INF.chance.medio=1; limpar(); J.machucar(c,'mordida',1,{parte:'ombro'}); semAcao(); J.comecarCurativo(c); sorteio(0.99,()=>seg(3.2)); ok(J.saude.chaz.infeccao&&M.itens.alcool===0,'ou nao (gasta do mesmo jeito)');
 limpar(); J.machucar(c,'mordida',1,{parte:'ombro'}); seg(31); semAcao(); J.comecarCurativo(c); sorteio(0,()=>seg(3.2)); ok(J.saude.chaz.infeccao&&M.itens.alcool===1&&feridas()[0].curativo,'31 s depois nao adianta mais: nem usa o alcool');
 // o caminho ate virar
 seg(5); const s=J.saude.chaz, viraEm=INF.dura/INF.aceleraTeste; ok(viraEm===300,'na fase de teste leva '+viraEm+' s');
 const k0=s.infeccao.k; seg(10); ok(Math.abs((s.infeccao.k-k0)*INF.dura/INF.aceleraTeste-10)<0.1,'o tempo da infeccao anda');
 s.infeccao.k=0.25; ok(J.faseInfeccao(c)===1&&J.folegoMax(c)===100,'fase 1: calafrio'); let treme=false; seg(12,()=>{ if(c.calafrio>0) treme=true; }); ok(treme,'treme de frio de vez em quando');
 s.infeccao.k=0.55; ok(J.tremidaMira(c)>0&&J.folegoMax(c)<100,'fase 2: mira tremendo e menos folego');
 s.infeccao.k=0.82; c.emocao='neutro'; sonsTocados.length=0; seg(14); ok(c.emocao==='bravo'&&sonsTocados.includes('esforco_cachorro'),'fase 3: cara de bravo e rosnado');
 s.infeccao.k=0.9999; seg(0.5); const z=c.virou;
 ok(z&&J.zumbis.includes(z)&&J.atual===1&&J.zumbis.length===1,'no fim vira zumbi e o controle passa pro proximo'); J.desenhar();
 J.trocar(); J.trocar(); ok(J.atual===1&&J.proximoJogavel()===2,'trocar pula quem virou');
 { const e=J.montarEstado(); ok(e.saude.Chaz.virou===true&&J.estadoCorpo(c).resumo==='Virou zumbi','o estado diz que o Chaz virou'); }
 INF.chance.medio=0; por(P[1],Math.floor(z.x/16)+4); P[1].x=z.x+40; z.olha=1; let pegou=false; seg(8,()=>{ if(J.saude.rilley&&(J.saude.rilley.agarrado||J.saude.rilley.feridas.length)) pegou=true; if(pegou&&!c._d){ c._d=1; J.desenhar(); } }); ok(pegou,'e ataca o grupo');
 J.cairZumbi(z); ok(!z.rasteja,'quem virou nao vira rastejante'); J.matarZumbi(z,{vx:100,dist:20}); J.desenhar(); seg(0.1); ok(!c.virou&&c.x>0&&!J.saude.chaz&&J.proximoJogavel(1)===2&&J.proximoJogavel(2)===0,'morto o zumbi, o Chaz volta a ser jogavel');
 limpar(); for(const p of P.slice()) J.virarZumbi(p); ok(P.every(p=>!p.virou&&p.x>0)&&J.zumbis.length===0&&P.every(p=>!J.saude[p.id]),'todos viraram: recomeca todo mundo');
 limpar(); J.virarZumbi(P[2]); J.ligarZumbis(false); seg(0.1); ok(!P[2].virou&&J.atual===0,'parceiro que virou volta se o zumbi some');

 // ---- 4. folego ----
 limpar(); E.dirT=E.correrT=true; let t0=0; while(!c.semAr&&t0<30){ seg(0.1); t0+=0.1; if(c.x>100*16) c.x=50*16; if(c.x>54*16){ c.x=50*16; } }
 ok(t0>8&&t0<13,'correndo sem parar o folego acaba em '+t0.toFixed(1)+' s'); seg(0.6);
 ok(Math.abs(c.vx)<=J.FIS.velMax+1&&c.aviso&&c.aviso.texto==='sem fôlego','sem ar: so anda, e aparece "sem fôlego"');
 ok(sonsTocados.includes('ofegar_cachorro'),'ofega (som de cachorro)'); solt(); seg(0.3); ok(c.semAr&&J.poseCorpo(c)&&J.poseCorpo(c)[0]==='chazCansado','pose de exausto');
 let t1=0; while(c.semAr&&t1<10){ seg(0.1); t1+=0.1; } ok(t1>1&&t1<5&&c.folego>=30,'parado recupera em '+t1.toFixed(1)+' s'); 
 limpar(); E.dirT=true; seg(1); ok(c.folego===100,'andar nao cansa'); solt(); E.puloT=true; seg(0.2); ok(c.folego<100,'pular cansa'); solt();
 limpar(); J.darArma('taco'); seg(1); const f0=c.folego; J.atirar(); ok(c.folego<f0,'golpear cansa'); J.equipar('escopeta'); seg(0.5);
 limpar(); let zz=novo(51,-1); zz.x=c.x+c.w+2; zz.estado='vagando'; zz.tGolpe=5; J.empurrarZumbi(); ok(c.folego===85&&zz.estado==='atordoado','empurrar cansa');
 limpar(); c.folego=0; c.semAr=true; seg(1.3); c.folego=1; zz=novo(51,-1); zz.x=c.x+c.w+2; zz.estado='vagando'; zz.tGolpe=5; J.empurrarZumbi(); ok(zz.estado!=='atordoado'&&c.aviso.texto==='sem fôlego','sem ar o empurrao falha');
 limpar(); c.folego=10; J.darFolego(c,35); ok(c.folego===45,'comer da folego'); J.darFolego(c,999); ok(c.folego===J.folegoMax(c),'mas nao passa do maximo'); c.semAr=true; c.folego=0; J.darFolego(c,35); ok(!c.semAr,'e tira do sufoco');

 // ---- 5. um zumbi sozinho so morde quem esta fraco ----
 const luta=(prepara)=>{ limpar(); prepara(); semAcao(); const n0=J.saude.chaz?feridas().filter(f=>f.tipo==='mordida').length:0; const g=novo(51,-1); J.agarrar(g,c); let mordidas=0, soltou=false;
   seg(12,()=>{ if(soltou) return; mordidas=feridas().filter(f=>f.tipo==='mordida').length-n0; if(!J.saude.chaz.agarrado) soltou=true; }); return {mordidas,soltou,vivo:!(J.saude.chaz.morto>0)}; };
 let l=luta(()=>{}); ok(l.mordidas===0&&l.soltou,'inteiro: empurra sem levar mordida');
 l=luta(()=>{c.folego=5;}); ok(l.mordidas===1&&l.soltou&&l.vivo,'sem folego: UMA mordida e depois empurra');
 l=luta(()=>{J.machucar(c,'arranhao',1,{parte:'braco'});}); ok(l.mordidas===1&&l.soltou&&l.vivo,'braco com ferida aberta: UMA mordida');
 l=luta(()=>{J.machucar(c,'arranhao',1,{parte:'braco'}); feridas()[0].curativo=true;}); ok(l.mordidas===0&&l.soltou,'braco com curativo: aguenta');
 l=luta(()=>{J.machucar(c,'arranhao',1,{parte:'tronco'});}); ok(l.mordidas===0,'ferida no tronco nao atrapalha o empurrao');
 const bote=(prepara)=>{ limpar(); const zc=novo(58,-1,'corredor'); prepara(); const fases=new Set(); let caido=false, n=0; seg(9,()=>{ if(caido) return; if(zc.salta) fases.add(zc.salta.fase); if(zc.salta&&zc.salta.fase==='voo'){ caido=true; n=feridas().filter(f=>f.tipo==='mordida').length; } }); return {caido,n,morreu:fases.has('estouro')}; };
 l=bote(()=>{}); ok(l.caido&&l.n===0,'corredor em cima de quem esta inteiro: nenhuma mordida');
 l=bote(()=>{c.folego=1;c.semAr=true;J.machucar(c,'arranhao',1,{parte:'braco'});}); ok(l.caido&&l.n===1&&!l.morreu,'corredor em cima de quem esta fraco: UMA mordida e depois o golpe');

 const nQ=f=>J.mov.imgs[f].width/52;   // as imagens de mentira do teste tem outra largura
 // ---- 6. o corpo diz "nao to bem" ----
 limpar(); J.machucar(c,'pancada',1,{parte:'perna'}); ok(J.podeCorrer(c),'com adrenalina ainda corre'); seg(5.3); semAcao(); E.dirT=E.correrT=true; seg(0.3);
 ok(J.spritePers(c)[0]==='chazManca'&&c.aviso&&c.aviso.texto==='a perna não deixa','perna machucada: manca e avisa "a perna não deixa"');
 const q0=J.spritePers(c)[1], d0=c.distManca; seg(0.2); ok((Math.floor(c.distManca/2)-Math.floor(d0/2)+q0)%nQ('chazManca')===J.spritePers(c)[1],'manca: um quadro a cada 2 px andados'); const vManca=Math.abs(c.vx); solt(); seg(0.5); seg(6);
 J.comecarCurativo(c); seg(0.1); ok(J.spritePers(c)[0]==='chazCurativo','pose de fazer curativo'); seg(2.7); ok(J.spritePers(c)[1]===nQ('chazCurativo')-1,'no fim aperta a faixa (ultimo quadro)'); seg(0.5); E.dirT=E.correrT=true; seg(0.5);
 ok(J.spritePers(c)[0]==='chazManca'&&Math.abs(c.vx)>vManca&&!J.podeCorrer(c),'com curativo ainda manca, mais rapido ('+vManca.toFixed(0)+' > '+Math.abs(c.vx).toFixed(0)+' px/s), sem correr'); solt();
 limpar(); J.saudeDe(c).vida=35; seg(0.3); ok(J.spritePers(c)[0]==='chazDor','muito machucado parado: pose de dor');
 ok(J.segurar.empunhar(c,'chazParado',0,1,'parado',100,100,null)===null,'com dor a arma fica guardada'); J.arma.espera=0; J.arma.cartuchos=6; J.atirar(); ok(J.spritePers(c)[3]==='parado'&&J.segurar.empunhar(c,'chazParado',0,1,'parado',100,100,null)!==null,'atirando: folha normal com a arma na pata');
 J.arma.mira=0; J.arma.cartuchos=6; J.arma.recarregando=false; desenhos.length=0; c.emocao='bravo'; seg(0.6); desenhos.length=0; gravando=true; J.desenhar(); gravando=false; const rosto=J.mov.imgs.chazRostos; ok(J.poseCorpo(c)&&!desenhos.some(d=>d[0]===rosto),'nao pinta a cara por cima dessas folhas');
 const guarda=J.mov.imgs.chazDor; delete J.mov.imgs.chazDor; ok(J.spritePers(c)[0]==='chazParado'&&J.acoes.poseAcao(c)!==null,'sem a folha: usa a normal, curvado'); J.mov.imgs.chazDor=guarda;
 for(const p of ['chaz','rilley','frankie','lm']) for(const f of ['Manca','Dor','Cansado','Curativo']) if(!J.DADOS.imagens[p+f]) ok(false,'falta a folha '+p+f);
 // ---- o que a tela usa ----
 limpar(); C=J.estadoCorpo(c); ok(C.resumo==='Bem'&&C.folego===100&&C.curando===null&&C.feridas.length===0,'estadoCorpo inteiro');
 J.machucar(c,'mordida',1,{parte:'braco'}); C=J.estadoCorpo(c); ok(C.resumo==='Sangrando: braço'&&C.feridas[0].sangrando&&!C.feridas[0].curativo&&C.feridas[0].parte==='braco','estadoCorpo sangrando: "'+C.resumo+'"');
 // conversa para o tempo do corpo; cena nao mexe
 { const v=vida(); semAcao(); J.iniciarConversa(Object.keys(J.DIALOGOS)[0]); const ativo=J.dialogo.ativo; seg(1); ok(ativo&&vida()===v,'conversando nao sangra'); J.dialogo.ativo=false; J.comecarCena('elevador'); const f=c.folego; seg(3); ok(vida()===v&&c.folego===f,'na cena a sobrevivencia nao roda'); J.sairDaCena(true); }
 // ---- 3 min aleatorios com tudo ligado ----
 INF.chance.medio=1; INF.aceleraTeste=40; J.ligarCompanheiros(true); J.ligarZumbis(true); limpar(); let ruim=null, viraram=0, antes=0; const rnd=Math.random;
 for(let i=0;i<120*180&&!ruim;i++){
  if(i%90===0){ E.dirT=rnd()<0.6; E.esqT=!E.dirT&&rnd()<0.4; E.puloT=rnd()<0.2; E.correrT=rnd()<0.5; }
  if(i%200===0) J.atirar(); if(i%333===0) J.interagir(); if(i%500===0){ solt(); J.curarAtual(); M.itens.curativo=2; } if(i%700===0) J.trocar(); if(i%5000===0) J.chamarZumbi();
  if(J.dialogo.ativo) J.dialogo.ativo=false;
  J.atualizar(dt); const n=P.filter(p=>p.virou).length; if(n>antes) viraram++; antes=n;
  for(const p of P) if(![p.x,p.y,p.folego===undefined?0:p.folego].every(Number.isFinite)) ruim='NaN em '+p.id;
  if(P[J.atual].virou) ruim='controlando quem virou';
  if(i%60===0) J.desenhar();
 }
 ok(!ruim,'3 min aleatorios sem quebrar ('+viraram+' viraram zumbi) '+(ruim||''));
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
},300);
