// Testes dos zumbis, agarrao, ferimento por parte, reacao, dor e gore. Uso: node testes/testar_zumbis.js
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(dt);}};
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;};
 const est=()=>J.montarEstado();
 const evs=()=>est().eventos;
 const teve=(tipo,desde)=>J.montarEstado().eventos.some(e=>e.tipo===tipo);
 step(600); J.desenhar();   // a Cena 1 desenha um quadro, como no jogo de verdade (a luz da cena prepara o brilho que a poeira usa)
 if(J.cenaAtiva()) J.sairDaCena(true);
 step(30);
 // ---- comeco ----
 ok(J.zumbis.length===9,'9 zumbis na fase de teste (5 comuns e 4 variantes)');
 let s=est(); ok(s.versao===4 && Array.isArray(s.zumbis) && s.zumbis.length===9 && s.saude.Chaz && s.saude.Chaz.vida===100,'estado pra IA (versao 4) tem zumbis e saude');
 ok(J.zumbis.every(z=>z.x>=60*16 && z.x<=160*16),'zumbis ficam depois da praca (col 60 a 160)');
 // anda sozinho
 const z0=J.zumbis[0], x0=z0.x; step(1200); ok(J.zumbis.some(z=>Math.abs(z.x-x0)>1),'zumbis vagam pela area');

 // cenario controlado: um zumbi so, do lado do Chaz
 J.ligarZumbis(false); J.ligarCompanheiros(false);   // a cabeca dos companheiros tem teste proprio (testar_grupo.js)
  ok(J.zumbis.length===0,'desligar tira os zumbis (pros testes de fisica)');
 const c=P[0];
 const por=(e,col)=>{e.x=col*16+8-e.w/2; e.y=16*16-e.h; e.vx=e.vy=0; e.noChao=false;};
 const novo=(col,olha,id)=>{const z=J.novoZumbi({id:id||'t',col,chao:16,cabeca:0,olha,area:[col-3,col+3]}); z.bracos.frente=z.bracos.tras=3; J.zumbis.push(z); return z;};
 const limpar=()=>{P.forEach(q=>{q.ajudaEm=1e9;});   /* sem amigo socorrendo: aqui se testa o Chaz sozinho */ J.zumbis.length=0; delete J.saude[c.id]; J.dor.pausa=0; solt(); por(c,50); c.olha=1; step(5);};
 limpar();
 // ---- ve e persegue ----
 let z=novo(54,-1); step(60); ok((z.estado==='perseguindo' && z.vx<0 || z.estado==='armando') && z.olha<0,'zumbi ve o Chaz na frente e vai atras');
 // ---- agarrao: parado = agarra ----
 let agarrou=false; step(600,()=>{ if(J.saude.chaz&&J.saude.chaz.agarrado) agarrou=true; });
 ok(agarrou,'Chaz parado: zumbi agarra (estilo GnB)');
 ok(evs().some(e=>e.tipo==='agarrado'),'evento agarrado');
 limpar(); z=novo(52,-1); step(200,()=>{});
 let sa=J.saude.chaz; ok(sa&&sa.agarrado,'agarrado de novo pra testar a luta');
 const lugar=()=>c.x-((J.saude.chaz.agarrado||{}).off||0);   // sem o balanco do cabo de guerra (1,5 px pra cada lado)
 const xa=lugar(); E.dirT=true; step(120); E.dirT=false;
 ok(Math.abs(lugar()-xa)<0.5,'agarrado nao anda');
 const cart=J.arma.cartuchos; J.atirar(); ok(J.arma.cartuchos===cart,'agarrado nao atira');
 ok(sa.vida===100,'so agarrar nao tira vida (um zumbi sozinho nunca morde)');
 ok(['assustado','bravo'].includes(J.emocaoDe('chaz')),'reacao na cara ao ser agarrado: '+J.emocaoDe('chaz'));
 // solta sozinho, sem botao
 let soltou=false, tonto=false; step(120*6,()=>{ if(!soltou && J.saude.chaz && !J.saude.chaz.agarrado){ soltou=true; tonto=z.atordoado>0 && z.vx*(z.x-c.x)>0; } });
 ok(soltou && evs().some(e=>e.tipo==='soltou_do_agarrao'),'depois de uns segundos o Chaz empurra sozinho (sem barra)');
 ok(tonto,'zumbi e jogado pra tras e fica tonto');
 // ---- um zumbi sozinho nunca morde, nem insistindo ----
 limpar(); z=novo(52,-1); let mordeu=false, agarroes=0, antes=false;
 step(120*30,()=>{ const g=!!(J.saude.chaz&&J.saude.chaz.agarrado); if(g&&!antes) agarroes++; antes=g; if(J.saude.chaz&&J.saude.chaz.feridas.some(f=>f.tipo==='mordida')) mordeu=true; });
 ok(agarroes>=3 && !mordeu,'com folego e bracos inteiros, um zumbi sozinho agarra varias vezes ('+agarroes+') e nao morde');
 // ---- segundo zumbi: da a volta, pega por tras e morde; o personagem grita ----
 const INF=J.DADOS.zumbis.sobrevivencia.infeccao, chanceAntes=INF.chance.medio; INF.chance.medio=1;   // a infeccao agora e sorteio: aqui sempre pega
 limpar(); const za=novo(52,-1,'a'); step(200); ok(J.saude.chaz.agarrado,'primeiro zumbi agarrou');
 const zb=novo(55,-1,'b'); sonsTocados.length=0; let atras=false, viu=false, mord2=null, vidaBote=null;
 step(120*5,()=>{ const g=J.saude.chaz&&J.saude.chaz.agarrado; if(zb.estado==='contornando') viu=true;
   if(zb.estado==='agarrando'){ atras=zb.porTras && (zb.x-c.x)*(za.x-c.x)<0; if(zb.bote>0) vidaBote=J.saude.chaz.vida; }
   if(!mord2) mord2=evs().find(e=>e.tipo==='zumbi_mordeu'&&e.zumbi===zb.id)||null; });
 ok(viu,'segundo zumbi contorna em vez de atravessar mordendo');
 ok(atras,'segundo zumbi pega pelo lado oposto ao primeiro (por tras)');
 ok(vidaBote===100 && mord2 && mord2.porTras,'mordida so depois do bote ('+(mord2&&mord2.parte)+')');
 ok(sonsTocados.includes('grito_dor_cachorro'),'Chaz gane de dor (cachorro)');
 sa=J.saude.chaz; ok(sa.infectado && sa.feridas.some(f=>f.tipo==='mordida') && sa.vida<100,'mordida infecta (com chance 1), marca ferida e tira vida'); INF.chance.medio=chanceAntes;
 ok(J.ROSTOS!==undefined && za.porTras===false,'o da frente continua sendo o da frente');
 const fr=P.find(q=>q.id==='frankie'); sonsTocados.length=0; J.machucar(fr,'mordida',1); ok(sonsTocados.includes('grito_dor_cachorra'),'Frankie gane mais agudo'); delete J.saude.frankie; J.dor.pausa=0;
 // ---- 3 agarrando: derrubado, mordido no chao e devorado ----
 limpar(); novo(52,-1,'d1'); novo(48,1,'d2'); novo(53,-1,'d3');
 let caiu=-1, morreu=-1, gritos=sonsTocados.length=0; step(120*12,i=>{ const s=J.saude.chaz; if(!s) return; if(caiu<0&&s.agarrado&&s.agarrado.devorando) caiu=i; if(morreu<0&&s.morto>0&&s.causa==='devorado') morreu=i; if(morreu>=0 && s.morto<0.5) return; }, true);
 ok(caiu>=0,'tres zumbis agarrando: derrubado');
 ok(morreu>caiu+120*2.5,'a morte vem depois da cena no chao ('+((morreu-caiu)/120).toFixed(1)+' s), nao na hora');
 ok(sonsTocados.includes('grito_morte_cachorro'),'grito de morte ao ser derrubado');
 // morrendo longe do comeco: os zumbis ficam comendo ali, nao deslizam atras dele ate o renascimento
 J.ligarZumbis(false); limpar(); por(c,70); novo(72,-1,'e1'); novo(68,1,'e2'); novo(73,-1,'e3');
 let comendo=false, renasceu=false; step(120*14,()=>{ if(renasceu) return; if(J.zumbis.some(q=>q.estado==='comendo')) comendo=true; if(comendo&&!J.saude.chaz) renasceu=true; });
 ok(comendo,'depois da morte os zumbis ficam comendo em cima');
 step(120*2);
 ok(renasceu && J.zumbis.every(q=>q.estado!=='agarrando'&&q.estado!=='comendo'&&q.x>60*16),'renasceu: ninguem veio deslizando atras ('+J.zumbis.map(q=>q.estado+'@'+Math.round(q.x/16)).join(' ')+')');
 // ---- arranhao: fugindo ----
 limpar(); z=novo(52,-1); z.estado='preparando'; z.preparo=0.005; c.olha=-1; c.vx=-40; c.x=z.x-c.w-1; E.esqT=true; step(3); E.esqT=false;
 sa=J.saude.chaz; ok(sa && sa.feridas.some(f=>f.tipo==='arranhao') && !sa.agarrado,'indo pra longe: zumbi arranha em vez de agarrar');
 ok(sa.vida<100 && sa.adrenalina>0,'arranhao tira vida e solta adrenalina');
 // ---- sem bracos: so morde de perto ----
 limpar(); z=novo(52,-1); z.bracos.frente=z.bracos.tras=0; let semB=false, agSemB=false;
 step(600,()=>{ if(J.saude.chaz&&J.saude.chaz.agarrado) agSemB=true; if(evs().some(e=>e.tipo==='zumbi_mordeu'&&e.semBracos)) semB=true; });
 ok(!agSemB && semB,'zumbi sem os dois bracos nao agarra, morde de perto');
 // ---- zumbi sem bracos cai e se arrasta ----
 limpar(); z=novo(53,-1); z.bracos.frente=z.bracos.tras=0; J.cairZumbi(z);
 ok(z.rasteja && z.h<30 && Math.abs((z.y+z.h)-16*16)<1,'caiu: fica baixo, no chao');
 let mpe=false; const x1=z.x; step(120*12,()=>{ if(J.saude.chaz&&J.saude.chaz.feridas.some(f=>f.parte==='perna')) mpe=true; });
 ok(z.x<x1-4 && mpe && !(J.saude.chaz&&J.saude.chaz.agarrado),'se arrasta ate o Chaz e morde a perna, sem agarrar');
 // ---- mordida por tras no braco arranca e sangra ate morrer ----
 J.ligarZumbis(false); limpar(); const AGt=J.DADOS.zumbis.agarrao, antes2={c:AGt.chanceArrancar,p:AGt.partesMordida}; AGt.chanceArrancar=1; AGt.partesMordida=['braco'];
 novo(52,-1,'f1'); step(200); novo(55,-1,'f2');
 let arrancou=-1, morte=-1; step(120*40,i=>{ const s=J.saude.chaz; if(!s) return; if(arrancou<0&&s.semBraco&&s.morto<=0){ arrancou=i; J.zumbis.length=0; } if(morte<0&&s.morto>0&&s.causa==='sangrou') morte=i; });
 ok(arrancou>=0,'braco arrancado na mordida por tras');
 ok(morte>arrancou,'sem o braco, sangra ate morrer ('+((morte-arrancou)/120).toFixed(1)+' s depois)');
 AGt.chanceArrancar=antes2.c; AGt.partesMordida=antes2.p; J.ligarZumbis(false);
 // ---- variantes ----
 const tipo=(t,col)=>{ const zz=J.novoZumbi({id:'v',col,chao:16,cabeca:0,olha:-1,area:[col-6,col+6],tipo:t}); J.zumbis.push(zz); return zz; };
 const zera=()=>{ limpar(); J.perigos.tiros.length=J.perigos.fogos.length=J.perigos.pocas.length=0; c.acao=null; };
 zera(); let zz=tipo('corredor',58); const fases=new Set(); let longe=0;
 step(120*7,()=>{ if(zz.salta) fases.add(zz.salta.fase); if(zz.salta&&zz.salta.fase==='caido') longe=Math.abs(zz.x-c.x); });   // parado: sozinho ele nao mata
 ok(['salto','impacto','preso','golpe','voo','caido'].every(f=>fases.has(f))&&!fases.has('estouro'),'sozinho: derruba e leva um golpe ('+[...fases].join(' > ')+')');
 ok(J.saude.chaz.morto<=0&&longe>40,'a pessoa fica viva e o corredor vai parar longe ('+Math.round(longe)+' px)');
 zera(); zz=tipo('corredor',58); let t0=null,t1=null,k=0; step(120*5,()=>{ k++; if(zz.salta&&zz.salta.fase==='preso'){ if(t0===null)t0=k; J.apertarBote(); } if(zz.salta&&zz.salta.fase==='golpe'&&t1===null) t1=k; });
 ok(t0!==null&&t1!==null&&(t1-t0)<120,'apertando, o golpe sai antes');
 zera(); zz=tipo('corredor',58); const f2=new Set(); let chamou=false; step(120*9,()=>{ if(zz.salta){ f2.add(zz.salta.fase); if(zz.salta.fase==='impacto'&&!chamou){ chamou=true; const o=tipo('normal',54); o.x=c.x+c.w+2; } } });
 ok(['estouro','comendo'].every(f=>f2.has(f)),'com um segundo zumbi em cima ai morre e o corredor come ('+[...f2].join(' > ')+')');
 const pesoV=INF.peso.vomito; INF.chance.medio=INF.peso.vomito=1; zera(); zz=tipo('vomitador',55); let vom=false; step(120*4,()=>{ const s=J.saude.chaz; if(s&&s.enjoado>0) vom=true; });
 ok(vom && J.saude.chaz.infectado && J.multVel(c)<=1,'vomitador acerta de longe: enjoa e pode infectar (com chance 1)'); INF.chance.medio=chanceAntes; INF.peso.vomito=pesoV;
 zera(); zz=tipo('sapador',53); let mach=false, avisou=-1, bateu=-1, agar=false; step(120*6,i=>{ if(avisou<0&&zz.estado==='preparando') avisou=i; if(bateu<0&&J.saude.chaz&&J.saude.chaz.feridas.some(f=>f.tipo==='machado')) bateu=i; if(J.saude.chaz&&J.saude.chaz.agarrado) agar=true; });
 ok(bateu>avisou && avisou>=0 && (bateu-avisou)>=80 && !agar,'sapador levanta o machado antes de bater e nao agarra ('+((bateu-avisou)/120).toFixed(2)+' s de aviso)');
 ok(zz.vidaCabeca>J.DADOS.zumbis.zumbi.vidaCabeca,'sapador aguenta mais na cabeca');
 zera(); zz=tipo('incendiario',57); let fogo=false, queim=false; step(120*6,()=>{ if(J.perigos.fogos.length) fogo=true; const s=J.saude.chaz; if(s&&s.feridas.some(f=>f.tipo==='queimadura')) queim=true; });
 ok(fogo && queim && !zz.temMolotov,'incendiario joga o molotov, o chao queima, e ele fica sem outro ('+[fogo,queim,!zz.temMolotov,zz.estado].join(' ')+')');
 zera(); const zc=J.chamarZumbi('sapador'); ok(zc && zc.tipo==='sapador' && Math.abs(zc.x-c.x)>60,'botao chama a variante a frente do jogador');
 // ---- ferida na perna ----
 limpar(); J.machucar(c,'mordidaSemBraco',1,{parte:'perna'}); sa=J.saude.chaz;
 ok(sa.adrenalina>0 && J.multVel(c)>1,'adrenalina deixa mais rapido mesmo com a perna ferida');
 step(120*5.2); ok(sa.adrenalina<=0 && J.multVel(c)<0.62*0.81 && sa.cansado>0,'acabou a adrenalina: cansado e mancando ('+J.multVel(c).toFixed(2)+')');
 E.dirT=true; E.correrT=true; let vmax=0; step(120,()=>vmax=Math.max(vmax,Math.abs(c.vx))); solt();
 ok(vmax<J.FIS.velMax,'perna ferida nao corre ('+vmax.toFixed(0)+' px/s)');
 ok(est().saude.Chaz.efeitos.manca===true,'estado mostra que manca');
 // ---- braco ferido ----
 limpar(); J.machucar(c,'arranhao',1,{parte:'braco'}); ok(est().saude.Chaz.efeitos.miraTreme,'braco ferido: mira treme');
 // ---- reacao varia ----
 const cont=id=>{const p=P.find(q=>q.id===id); const r={assustado:0,bravo:0}; for(let i=0;i<400;i++) r[J.reagir(p,{})]++; delete J.saude[id]; return r;};
 const rc=cont('chaz'), rr=cont('rilley');
 ok(rc.assustado>0&&rc.bravo>0&&rr.assustado>0&&rr.bravo>0,'reacao varia (Chaz '+JSON.stringify(rc)+', Rilley '+JSON.stringify(rr)+')');
 ok(rc.assustado>rc.bravo && rr.bravo>rr.assustado,'Chaz tende ao assustado, Rilley ao bravo');
 const pc=P.find(q=>q.id==='rilley'); let rm={assustado:0,bravo:0}; for(let i=0;i<400;i++) rm[J.reagir(pc,{mordida:true,parte:'pescoco',agarrado:true})]++; delete J.saude.rilley;
 ok(rm.assustado>rr.assustado,'mordida no pescoco agarrado assusta ate o Rilley mais vezes');
 // ---- dor na camera ----
 limpar(); const xc=c.x; c.vx=50; J.machucar(c,'mordida',1);
 ok(J.dor.pausa>0,'golpe: pausa de impacto'); const xp=c.x; step(4); ok(c.x===xp,'na pausa a fisica para');
 ok(J.dor.trancoX!==0 && J.dor.clarao>0,'golpe: tranco na camera e clarao vermelho');
 sa=J.saude.chaz; sa.vida=30; sonsTocados.length=0; step(240);
 ok(sonsTocados.filter(e=>e==='coracao').length>=2,'vida baixa: coracao batendo');
 ok(est().dor.coracaoBatendo,'estado mostra o coracao');
 // ---- tiro: cabeca, braco, corpo ----
 limpar(); J.zumbis.length=0;
 const reg={acertos:0,alvos:{}}; const ch=(z,alt,dx)=>({x:z.x+z.w/2+(dx||0),y:z.y+z.h-alt,vx:300,dist:40,tiro:reg});
 z=novo(60,-1); for(let i=0;i<3;i++) J.chumboEmZumbi(ch(z,40));
 ok(evs().some(e=>e.tipo==='cabeca_estourou') && z.estado==='morto','tiro na cabeca: cabeca estoura e o zumbi morre');
 ok(J.corpos.length>=1 && J.gotas.length>20,'corpo no chao e sangue voando ('+J.gotas.length+' gotas)');
 step(240); ok(J.gotas.length<20,'sangue cai e mancha o chao');
 z=novo(62,1); J.chumboEmZumbi(ch(z,22,12)); J.chumboEmZumbi(ch(z,22,12));
 ok(z.bracos.frente<=0 && evs().some(e=>e.tipo==='arrancou_braco') && J.pedacos.length>=1,'tiro no braco: braco arrancado voa');
 const vi=z.vida; J.chumboEmZumbi(ch(z,10)); ok(z.vida<vi && z.estado!=='morto','tiro no corpo tira vida');
 // tiro de verdade de perto
 limpar(); J.zumbis.length=0; z=novo(53,-1); z.estado='vagando'; J.arma.espera=0; J.arma.cartuchos=6; c.olha=1; J.atirar(); step(30);
 ok(z.estado==='morto' || z.vida<14 || z.vidaCabeca<5,'escopeta de perto acerta o zumbi');
 // ouvir tiro
 // J.chumbos vazio: os chumbos do tiro anterior ainda no ar acertavam o zumbi novo (teste intermitente)
 limpar(); J.zumbis.length=0; J.chumbos.length=0; z=novo(63,1); z.estado='vagando'; J.arma.espera=0; J.arma.cartuchos=6; c.olha=-1; J.atirar(); step(3);
 ok(z.estado==='investigando' || z.estado==='perseguindo','zumbi ouve o tiro e vai ver');
 // ---- empurrar ----
 limpar(); z=novo(52,-1); z.x=c.x+c.w+2; z.estado='vagando'; z.tGolpe=5; step(1);
 J.atualizar(dt); ok(sandbox.document.getElementById('falar').textContent==='Empurrar','botao Falar vira Empurrar com zumbi colado');
 J.interagir(); ok(z.estado==='atordoado' && evs().some(e=>e.tipo==='empurrou_zumbi'),'empurrar deixa o zumbi tonto');
 // ---- dialogo congela ----
 limpar(); J.zumbis.length=0; z=novo(58,-1); z.estado='perseguindo'; z.vx=-30; const zx=z.x;
 J.iniciarConversa && J.iniciarConversa(Object.keys(J.DIALOGOS)[0]);
 if(J.dialogo.ativo){ step(60); ok(Math.abs(z.x-zx)<0.5,'zumbis param durante a conversa'); J.dialogo.ativo=false; } else ok(true,'(sem conversa pra testar o congelamento)');
 // ---- Cena 1 ----
 J.comecarCena('elevador'); const nz=J.zumbis.length; step(200); ok(J.zumbis.length===nz,'na cena os zumbis nao rodam'); J.sairDaCena(true);
 // ---- 90 s aleatorio com zumbis ----
 J.ligarZumbis(true); limpar(); J.zumbis.length=0; step(120*13);
 J.ligarCompanheiros(true); let ruim=null, mortes=0; const rnd=Math.random;
 for(let i=0;i<120*90 && !ruim;i++){
  if(i%90===0){ E.dirT=rnd()<0.5; E.esqT=!E.dirT&&rnd()<0.4; E.puloT=rnd()<0.2; E.correrT=rnd()<0.3; }
  if(i%200===0) J.atirar();
  if(i%400===0 && rnd()<0.3) J.trocar();
  J.atualizar(dt);
  for(const p of P) if(!isFinite(p.x)||!isFinite(p.y)) ruim='NaN em '+p.id;
  for(const q of J.zumbis) if(!isFinite(q.x)||!isFinite(q.y)) ruim='NaN em zumbi '+q.id;
  if(i%120===0){ const e=est(); mortes+=e.eventos.filter(x=>x.tipo==='morreu').length; J.desenhar(); }
 }
 J.ligarCompanheiros(false);
 ok(!ruim,'90 s aleatorio com zumbis sem NaN '+(ruim||''));
 // ---- o amigo socorre ----
 { const AG=J.DADOS.zumbis.agarrao, chance=AG.chanceArrancar; AG.chanceArrancar=0;   // braco arrancado solta a vitima e e sorteio: aqui se testa a ajuda
   J.ligarZumbis(true); limpar(); step(2); /* quem virou no sorteio de 90 s volta agora, nao no meio do teste */ for(let k=0;k<3 && J.atual!==0;k++) J.trocar(); limpar(); Object.assign(P[1],{acao:null,pego:null,semAr:false,folego:100,curando:null,pegando:null}); const r=P[1]; delete J.saude.rilley; delete J.saude.frankie; por(r,55); r.ajudaEm=0; P[2].ajudaEm=1e9; step(5);
   const za=novo(52,-1,'a'), zb=novo(48,1,'b'); za.x=c.x+22; zb.x=c.x-22; step(10);
   const rx=r.x; let ajudou=false, em=0; for(let k=0;k<120*4 && !ajudou;k++){ const g=J.saude.chaz&&J.saude.chaz.agarrado; if(g) em=g.zumbis.length; step(1); ajudou=r.ajudando>0; }
   ok(ajudou && Math.abs(r.x-rx)>8,'Rilley corre e tira um zumbi de cima do Chaz');
   step(30); const g3=J.saude.chaz&&J.saude.chaz.agarrado;   // o golpe pausa o jogo um instante: espera passar
   ok([za,zb].some(z=>z.estado==='atordoado') && (!g3 || g3.zumbis.length<em),'o zumbi empurrado sai de cima (eram '+em+')');
   ok(r.ajudaEm>0 && r.ajudaEm<1e8,'e Rilley so ajuda de tempos em tempos'); AG.chanceArrancar=chance; }
 console.log('   aleatorio: corpos no chao '+J.corpos.length+', gotas '+J.gotas.length+', zumbis em pe '+J.zumbis.length);
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},50);
