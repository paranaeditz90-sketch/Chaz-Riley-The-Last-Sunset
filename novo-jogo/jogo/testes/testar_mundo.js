// Testes do modo Mundo e da abertura "Como aconteceu" no jogo montado (saida/jogo.html). Uso: node testes/testar_mundo.js [semente]
// O mundo e sorteado, entao o teste roda com semente fixa. Pra procurar defeito raro: for s in 1 2 3 4 5; do node testes/testar_mundo.js $s; done
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(require('path').join(__dirname,'..','saida','jogo.html'),'utf8');
const espiao='function tocarSom(evento, opc) {', code=html.match(/<script>([\s\S]*)<\/script>/)[1].replace(espiao,espiao+' window.aoTocar(evento);');   // de fora nao da pra ver tocarSom: o teste escuta aqui
let semente=+(process.argv[2]||7); Math.random=()=>{ semente=(semente*1664525+1013904223)>>>0; return semente/4294967296; };
const noop=()=>{};
const imagem=(l,a)=>({width:l,height:a,data:new Uint8ClampedArray(Math.max(1,l|0)*Math.max(1,a|0)*4)});   // a pintura da rua escreve pixel a pixel
const ctxProxy=()=>new Proxy({createImageData:imagem,getImageData:(x,y,l,a)=>imagem(l,a)}, {get:(t,k)=>k in t?t[k]:noop, set:(t,k,v)=>{t[k]=v;return true}});
function el(id){const o={id,style:{},textContent:'',children:[],
 classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(...c){c.forEach(x=>this._s.add(x))},remove(...c){c.forEach(x=>this._s.delete(x))},contains(c){return this._s.has(c)}},
 _ev:{},addEventListener(e,f){this._ev[e]=f},getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,getContext:ctxProxy,width:0,height:0,
 appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
 Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
const els={}, errs=[], timers=[];
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,setTimeout,clearInterval,setInterval,clearTimeout,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
 navigator:{}, screen:{}, performance:{now:()=>0}, requestAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.625; sandbox.addEventListener=noop;
const tocou=[]; sandbox.aoTocar=e=>tocou.push(e);
const evs=[]; let olha=false;   // olha: junta os eventos do jogo (lidos do estado, o unico jeito de fora)
vm.createContext(sandbox);
vm.runInContext(code,sandbox);
const espera=ms=>new Promise(r=>setTimeout(r,ms));

setTimeout(async ()=>{
 const J=sandbox.jogo, M=J.mundo, A=J.apiMundo, D=J.DADOS.mundo.dados, dt=1/60;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const junta=()=>{ for(const e of J.montarEstado().eventos){ const k=e.t+e.tipo+(e.plano||e.quem||''); if(!junta.v.has(k)){ junta.v.add(k); evs.push([e.tipo,e]); } } }; junta.v=new Set(); const ouvir=()=>{ junta(); evs.length=0; olha=true; };
 const passa=(s,cada)=>{ for(let i=0;i<s*60;i++){ J.atualizar(dt); if(i%30===0) J.desenhar(); if(olha&&i%6===0) junta(); if(cada&&cada(i)) return true; } if(olha) junta(); return false; };
 const jog=()=>A.muJogador(), poe=u=>{ const e=jog().e; e.x=560+u-e.w/2; e.vx=e.vy=0; }, quem=id=>A.muPessoa(id);
 const bomNumero=()=>M.gente.every(q=>isFinite(q.u)&&isFinite(q.prof)&&isFinite(q.alt))&&J.pers.every(e=>isFinite(e.x)&&isFinite(e.y));
 const entra=async t=>{ J.comecarMundo(t); await espera(30); };

 // ---- os dados ----
 const AT=D.atividades, rot=[...D.moradores,...D.quatro].flatMap(m=>m.rotina).concat(Object.values(D.tempos).flatMap(t=>t.rotinas||[]));
 ok(rot.every(r=>AT[r.faz]),'toda rotina tem uma atividade ('+rot.length+')');
 const semVaga=Object.entries(AT).filter(([,a])=>a.passos.some(p=>(p[0]==='ir'||p[0]==='fila')&&!D.vagas[p[1]])).map(([k])=>k); ok(!semVaga.length,'todo lugar citado existe '+semVaga.join(', '));
 const comePao=m=>m.rotina.some(r=>AT[r.faz].passos.some(p=>p[0]==='come'||p.includes('pao')));
 ok(D.quatro.length===3&&!D.quatro.some(comePao),'Chaz, Rilley e Frankie nunca comem o pao da padaria');
 ok(D.moradores.filter(comePao).length>=4&&D.moradores.some(m=>!comePao(m)),'parte da vizinhanca come o pao, parte nao');

 // ---- a abertura ----
 const C=J.DADOS.cenas.origem; ok(C&&C.passos.every(p=>!p.fala&&!p.texto&&p.acao!=='fala'),'a abertura nao tem nenhuma fala');
 J.comecarHistoria('medio'); ok(J.cena.id==='origem','"Jogar" comeca pela abertura');
 let falou=false; ouvir(); tocou.length=0; const acabou=passa(120,()=>{ if(J.dialogo.ativo) falou=true; return J.cena.id!=='origem'; });
 olha=false; const planos=evs.filter(e=>e[0]==='origem_plano').map(e=>e[1].plano);
 ok(acabou&&J.cena.id==='elevador'&&!falou,'a abertura vai ate o fim sozinha e cai na primeira cena');
 ok(planos.join()==='mosca,cozinha,conta,janela,moinho,entrega,forno,titulo,fila,mesa,preto','os planos na ordem: ele ve, tem a conta, olha o trigo, e so depois o moinho gira ('+planos.join(' > ')+')');
 const S=J.DADOS.sons; ok(['or_mosca','or_mosca_vai','or_ovo','or_sino','or_moinho','mu_violao_sol','mu_violao_re','mu_violao_si'].every(k=>S[k]&&S[k].arquivos.length),'todo som novo existe');
 ok(['or_ovo','or_mosca_vai','or_sino','mu_domino','zumbi_gemido','vida_sirene_longe'].every(s=>tocou.includes(s)),'os sons da abertura tocam');
 J.comecarHistoria('medio'); passa(5); J.pularCena(); ok(J.cena.id==='elevador','"Pular cena" sai da abertura pra primeira cena');
 J.sairDaCena(false); J.comecarTeste(); els.btOrigem._ev.click({preventDefault:noop}); ok(J.cena.id==='origem'&&!J.naHistoria,'o botao "Como aconteceu" abre a abertura');
 passa(120,()=>!J.cena.ativa); ok(!J.cena.ativa,'vista pelo botao, ela acaba e volta pro jogo'); J.sairDaCena(false);

 // ---- entrar guarda tudo, sair devolve ----
 J.comecarTeste(); passa(1); const antes={mapa:JSON.stringify(J.mapa),npcs:J.npcs.length,itens:J.itens.length,x:J.pers.map(e=>Math.round(e.x)),amigos:J.estadoCompanheiros?1:0};
 await entra(); ok(M.ativo&&M.tempo==='antes'&&J.npcs.length===0,'entra no "antes"'); ok(J.pers[J.atual].id==='rilley','comeca com Rilley, com o Chaz ja no violao: '+(quem('chaz').plano||{}).nome);
 const nTiros=tocou.filter(s=>s==='tiro').length; J.atirar(); ok(tocou.filter(s=>s==='tiro').length===nTiros,'no "antes" ninguem atira');
 const G0=M.guardado;

 // ---- o "antes" vive sozinho ----
 const faz={}, preso={}, ult={}, tp={}; let nan=0, papos=0, bus=0, filaMax=0;
 olha=false; evs.length=0; passa(300,()=>{ if(!bomNumero()) nan++; if(M.onibus&&M.onibus.estado==='para'&&!M._c){M._c=1;bus++;} if(!M.onibus) M._c=0; filaMax=Math.max(filaMax,M.gente.filter(q=>q.plano&&q.plano.passo&&q.plano.passo[0]==='fila'&&q.some<=0).length);
  for(const q of M.gente){ const f=q.plano?q.plano.nome:'-'; (faz[q.id]=faz[q.id]||new Set()).add(f); if(q.papo) papos++; const k=f+(q.plano?q.plano.i:''); if(q.id===J.pers[J.atual].id) continue; if(ult[q.id]!==k||q.some>0){ult[q.id]=k;tp[q.id]=0;} else { tp[q.id]+=dt; if(tp[q.id]>(preso[q.id]||[0])[0]) preso[q.id]=[Math.round(tp[q.id]),k]; } } });
 ok(!nan,'5 minutos sem numero quebrado');
 ok(Object.values(faz).filter(s=>s.size>=3).length>=6,'cada um muda de atividade: '+Object.entries(faz).map(([k,s])=>k+' '+s.size).join(', '));
 ok(papos>60,'conversam na rua ('+Math.round(papos*dt)+' s de conversa)'); ok(bus>=1,'o 17 passa e para ('+bus+')'); ok(filaMax>=1,'faz fila na padaria (ate '+filaMax+')');
 { const [k,[t,o]]=Object.entries(preso).sort((a,b)=>b[1][0]-a[1][0])[0]; ok(t<150,'ninguem trava: mais tempo no mesmo passo '+t+' s ('+k+', '+o+')'); }
 ok(M.musica.tentativas>3,'o Chaz tenta a frase de novo e de novo ('+M.musica.tentativas+'x, inteira '+M.musica.inteiras+'x)');
 ok(!evs.some(e=>/mundo_(pegou|morreu)/.test(e[0]))&&J.zumbis.length===0,'nenhum infectado no "antes"');

 // ---- as coisas de tocar ----
 const acao=()=>M.acao&&M.acao.rotulo; const limpa=()=>{ for(const q of M.gente) if(!(q.some>0)&&Math.abs(q.u-jog().u)<60&&q.id!==J.pers[J.atual].id){ q.u=jog().u+400; q.plano=q.vaga=null; } };
 const usa=(u,rot)=>{ poe(u); for(let i=0;i<240;i++){ limpa(); J.atualizar(dt); if(acao()===rot) break; } const certo=acao()===rot; if(certo) J.mundoInteragir(); return certo; };
 ok(usa(1832,'Regar')&&M.muda.regada,'rega a muda'); ok(usa(697,'Interfone')&&M.vizinha>0,'interfone: a vizinha aparece'); passa(4); ok(M.vizinha<=0,'e fecha a janela'); ok(usa(1690,'Telefone')&&M.gesto&&M.gesto.tipo==='telefone','orelhao'); passa(4); ok(!M.gesto,'e desliga sozinho');
 J.trocarPara(J.pers.findIndex(e=>e.id==='rilley')); A.muSentar('mureta',0); passa(2); ok(M.sentado&&M.sentado.nome==='mureta','senta na mureta'); J.ent.dirT=true; passa(.4); J.ent.dirT=false; passa(.2); ok(!M.sentado,'e levanta quando anda');
 const Q=M.gente.find(q=>q.id==='dona'); Object.assign(Q,{plano:null,papo:null,item:'sacola',u:1250,prof:0,some:0,assento:0,tEsbarra:0,alt:0}); Q.plano={nome:'casa',i:0,t:0,passo:['casa',20,50]}; poe(1236); { limpa(); Q.u=1250; const e=jog().e; e.vx=200; e.olha=1; J.atualizar(dt); }
 ok(M.caidas.some(f=>f.dono==='dona'),'esbarrar correndo derruba as compras'); passa(2); { const f=M.caidas.find(f=>f.dono==='dona'); if(f) ok(usa(f.u,'Ajudar')&&Q.ajudado,'e da pra ajudar a catar'); }
 const P2=M.gente.find(q=>q.id==='operario'); Object.assign(P2,{plano:{nome:'pao',i:1,t:3,passo:['come',5,8]},papo:null,item:'pao',u:1250,prof:0,some:0,assento:0,tEsbarra:0,alt:0,comeu:false}); delete M.comeu.operario; poe(1236); { limpa(); P2.u=1250; const e=jog().e; e.vx=200; e.olha=1; J.atualizar(dt); } passa(12);
 ok(M.caidas.some(f=>f.pao)||!P2.comeu,'pao que cai no chao ninguem come'); ok(!M.comeu.operario,'e quem perdeu o pao nao entra na conta');
 poe(D.rua.largura+50); passa(.5); ok(Math.abs(jog().u)<200,'da a volta no quarteirao ('+Math.round(jog().u)+')');
 poe(690); passa(1);

 // ---- quem joga nunca fica preso: andar acaba com qualquer gesto na hora ----
 const solta=()=>{ J.ent.dirT=J.ent.esqT=J.ent.puloT=false; passa(.1); }, anda=nome=>{ const x=jog().e.x; J.ent.dirT=true; passa(.35); solta(); return Math.abs(jog().e.x-x)>14; };
 for(const [rot,u] of [['Telefone',1690],['Interfone',697],['Pegar refri',1346]]){ const fez=usa(u,rot); passa(.2); const preso=!!M.gesto||!!jog().e.comendo; const saiu=anda(rot); ok(fez&&preso&&saiu&&!M.gesto&&!jog().e.comendo,rot+': andou, largou, e o corpo anda junto'); }
 J.apiMundo.muSentar('mureta',0); passa(.3); ok(anda('mureta')&&!M.sentado,'sentado: andar levanta');

 // ---- as falas aprovadas ----
 const AP=['De novo essa parte? Aprende o resto, menino.','Essa aí olha como quem tá cobrando dinheiro.','Café de novo? Tu bebe isso ou passa no pelo?','A banda de vocês ainda existe?','Olha o buraco. Faz oito meses que a prefeitura vem amanhã.','Aquele papagaio ainda assobia tua música. Só até a metade.','Trouxe daquele trigo de vocês? Do limpo?','Tem café. Não pergunta de quando.','Ainda cobrando todo mundo com o olho.','Teu amigo lá em cima não dorme, não?'];
 ok(JSON.stringify(D.falas.lista.map(f=>f.texto))===JSON.stringify(AP),'as 10 falas aprovadas, palavra por palavra, e nenhuma outra');
 ok(D.falas.lista.every(f=>D.moradores.some(m=>m.id===f.quem&&m.voz)&&(!f.sobre||['chaz','rilley','frankie'].includes(f.sobre))),'cada fala tem quem fala, com voz de bicho');
 { const f=D.falas.lista.find(x=>x.id==='caixa_rilley'), c=quem('caixa'); const quieta=()=>{ M.fala=null; M.falou={}; M.tFala=0; for(const x of D.falas.lista) if(x.id!==f.id) M.falou[x.id]=J.tempo; Object.assign(c,{some:0,papo:null,atende:0,vx:0,u:1290,prof:-16,plano:{nome:'caixa',i:1,t:60,passo:['fica',null,60,60]},vaga:null}); };
  J.trocarPara(J.pers.findIndex(e=>e.id==='rilley')); quieta(); poe(700); passa(3); ok(!M.fala,'longe, ninguem fala'); quieta(); poe(1260); passa(1); ok(M.fala&&M.fala.F.id==='caixa_rilley','Rilley perto do caixa: a fala vem'); ok(anda('fala'),'e da pra andar durante a fala'); passa(8); M.tFala=0; const n0=M.falou.caixa_rilley; poe(1260); passa(6); ok(M.falou.caixa_rilley===n0,'e nao repete logo'); }

 // ---- o pao decide quem vira ----
 for(const k in M.comeu) delete M.comeu[k]; Object.assign(M.comeu,{dona:true,estudante:true}); ok(J.mundoTrocarTempo()&&M.tempo==='depois3','troca pro "depois"'); passa(3);
 ok(M.destino.dona==='virou'&&M.destino.estudante==='virou'&&!quem('dona')&&!quem('estudante'),'quem comeu o pao virou'); ok(['domino1','caixa','repositor','vizinha'].every(id=>M.destino[id]!=='virou'||!M.comeu[id]),'e quem nao comeu pode estar vivo ('+Object.entries(M.destino).filter(([,v])=>v==='vivo').map(([k])=>k).join(', ')+')');
 ok(J.zumbis.some(z=>z.morador==='dona'||z.morador==='estudante'),'os vizinhos que viraram estao na rua, com a roupa deles');

 ok(['vizinha','repositor','caixa','domino1'].every(id=>M.destino[id]==='vivo'),'quem nunca compra pao esta vivo no "depois"');
 { M.gente.splice(M.gente.findIndex(q=>q.id==='domino1'),1); M.fala=null; M.falou={}; M.tFala=0; for(const x of D.falas.lista) if(x.quem!=='domino1') M.falou[x.id]=J.tempo; poe(1100); passa(5); ok(!M.fala,'quem nao esta mais la nao fala'); }

 // ---- o "depois" vive sozinho ----
 M.hora=8; let aguas=0, foraAntes={}, vmin=100; const fz={}; const R=passa(360,()=>{ if(!bomNumero()) nan++; if(M.hora>18) M.hora=7; for(const b of M.barr) vmin=Math.min(vmin,b.vida); for(const q of M.gente){ (fz[q.id]=fz[q.id]||new Set()).add(q.plano?q.plano.nome:'-'); if(q.fora&&!foraAntes[q.id]) aguas++; foraAntes[q.id]=q.fora; } });
 ok(!nan,'6 minutos sem numero quebrado'); ok(aguas>=1,'saem pra buscar agua por cima da barricada ('+aguas+'x)'); ok(vmin<99,'os infectados gastam a barricada (chegou a '+Math.round(vmin)+')'); ok(Object.values(fz).every(s=>s.size>=2),'cada um tem mais de um trabalho');
 ok(usa(1832,'Pegar manga'),'a muda regada no "antes" virou mangueira'); poe(700); passa(1);
 // alguem agarrado, longe do LM: vira se ninguem ajuda
 const semZumbi=()=>{ J.zumbis.length=0; }, livre=()=>{ semZumbi(); for(const b of M.barr){ b.vida=100; } M.agito=0; M.tChega=999; M.hora=9; const acha=()=>M.gente.find(q=>!(q.some>0)&&!q.morto&&!q.pego&&!q.pulo&&q.medo<=0); passa(3); passa(90,acha); return acha(); };
 M.lm=null; const q1=livre(); q1.u=1520; q1.prof=0; q1.fora=true; q1.plano={nome:'agua',i:5,t:0,passo:['enche']}; q1.medo=0; q1.papo=null; A.muInfectado(1528); ouvir(); poe(500); passa(10); ok(evs.some(e=>e[0]==='mundo_pegou')&&M.mortos[q1.id],'agarrado la fora e sem ajuda, a pessoa morre'); ok(M.sangue.some(s=>s.id===q1.id),'e o corpo fica');
 // o LM so atira se alguem esta sendo pego
 const q2=livre(); M.lm={u:D.tempos.depois3.lm,olha:1,estado:'senta',t:3,balas:5,alvo:null,tRespira:0,espera:0}; q2.u=1470; q2.prof=0; q2.fora=true; q2.plano={nome:'agua',i:5,t:0,passo:['enche']}; q2.medo=0; q2.papo=null; q2.pego=null; A.muInfectado(1478); ouvir(); passa(9); ok(evs.some(e=>e[0]==='lm_cobriu')&&!M.mortos[q2.id],'o LM, na marquise, atira so pra salvar quem foi agarrado'); olha=false; const b0=M.lm.balas; passa(20); ok(M.lm.balas===b0,'e nao gasta bala a toa');
 // barricada cai, e o conserto levanta
 semZumbi(); for(const q of M.gente) if(!q.morto&&Math.abs(q.u-1440)<160){ q.u=600; q.plano=q.vaga=null; } M.barr[1].vida=2; for(let i=0;i<3;i++) A.muInfectado(M.barr[1].u+20+i*4); M.agito=20; for(const z of J.zumbis){ z.estado='investigando'; z.alvoX=560+1300; } passa(8,()=>M.barr[1].caida); ok(M.barr[1].caida,'barricada sem vida cai'); semZumbi(); M.lm=null; M.tChega=999; M.hora=9; const cx=J.pers[J.atual]; poe(700); const levantou=passa(240,()=>!M.barr[1].caida); ok(levantou,'e os vizinhos levantam de novo');
 // quem o jogador controla morre la fora, e acorda do lado de dentro
 { const e=jog().e; poe(1700); for(let k=0;k<12&&!((J.saude[e.id]||{}).morto>0);k++) J.machucar(e,'mordida',1,{dano:60}); const morreu=(J.saude[e.id]||{}).morto>0; passa(20,()=>!((J.saude[e.id]||{}).morto>0)); passa(.3); ok(morreu&&jog().u>306&&jog().u<1440,'quem cai la fora acorda do lado de dentro ('+Math.round(jog().u)+')'); }

 // ---- outra idade so nos dados ----
 J.sairMundo(); D.tempos.depois5=JSON.parse(JSON.stringify(D.tempos.depois3)); Object.assign(D.tempos.depois5,{nome:'5 anos depois',idade:5,vivos:[2,2],virados:[1,1]}); await entra('depois5'); passa(30); ok(M.tempo==='depois5'&&!nan&&bomNumero(),'"5 anos depois" entra so com dados'); ok(els.tempoPara.textContent.endsWith(D.tempos.antes.nome),'o botao de tempo segue a ordem dos dados'); J.sairMundo(); delete D.tempos.depois5;

 // ---- sair devolve a fase de teste como estava ----
 J.comecarTeste(); await entra(); passa(5); J.mundoTrocarTempo(); passa(5); J.sairMundo(); ok(!M.ativo&&JSON.stringify(J.mapa)===antes.mapa&&J.npcs.length===antes.npcs&&J.itens.length===antes.itens,'sair devolve o mapa, a gente e os itens'); ok(!sandbox.document.body.classList.contains('noMundo')&&!sandbox.document.body.classList.contains('mundoDepois'),'e a tela'); passa(3); ok(J.pers.every(e=>!e.semCorpo),'o jogo segue depois'); await entra(); J.comecarHistoria('medio'); ok(!M.ativo&&J.cena.id==='origem','"Jogar" de dentro do Mundo sai do Mundo');

 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
},300);
process.on('unhandledRejection',e=>{ console.log('FALHA '+(e&&e.stack||e)); process.exit(1); });
