// Testes do sitio em 3D jogavel (sistemas/proto3d*.js) no jogo montado. Uso: node testes/testar_proto3d.js
// Roda o modo inteiro com o laco dele de verdade, sem placa de video e com tela de mentira: as contas sao as mesmas, so nao pinta quase nada.
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','saida','jogo.html'),'utf8'), code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const dadosDe=(w,h)=>{const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=16){d[i]=d[i+1]=d[i+2]=120;d[i+3]=255}return d};
const contexto=c=>new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:dadosDe(w,h)}),putImageData:noop,measureText:t=>({width:t.length*9})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
function el(id){const o={id,style:{},textContent:'',children:[],hidden:false,ouve:{},width:0,height:0,
 classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
 addEventListener(e,f){(o.ouve[e]=o.ouve[e]||[]).push(f)},getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,querySelector:()=>o.filho||(o.filho=el('filho')),
 appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
 o.getContext=()=>o.ctx||(o.ctx=contexto(o));Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
const els={}, errs=[]; let quadros=[], relogio=0; const tocou=[], janela={};
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,Promise,Float32Array,Uint32Array,Uint8Array,Uint8ClampedArray,setTimeout,clearInterval,setInterval:noop,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({textContent:t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
 navigator:{}, screen:{}, performance:{now:()=>relogio}, requestAnimationFrame:f=>{quadros.push(f);return quadros.length}, cancelAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.6; sandbox.addEventListener=(e,f)=>(janela[e]=janela[e]||[]).push(f); sandbox.removeEventListener=noop; sandbox.aoSom=e=>tocou.push(e);
vm.createContext(sandbox); vm.runInContext(code,sandbox);
const espera=ms=>new Promise(r=>setTimeout(r,ms));


(async()=>{
 await espera(80);
 const J=sandbox.jogo, S3=J.sitio3d, D=J.DADOS.proto3d, ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)}, src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 const codigo=['sistemas/proto3d.js','sistemas/proto3d_gente.js','sistemas/proto3d_folhas.js'].map(src).join('\n'), css=src('pagina/estilo.css'), passo=async(n,ms=33)=>{for(let k=0;k<n;k++){relogio+=ms;const q=quadros;quadros=[];q.forEach(f=>f(relogio));await null;await null;await null}};
 // o menu: uma coluna por tecla, senao a ultima quebra pra fora do teclado e some
 const menu=html.slice(html.indexOf('id="teclasMenu"'),html.indexOf('id="pgPersonagem"')), teclas=(menu.match(/<button/g)||[]).length, colunas=sel=>css.split(sel+'{grid-template-columns:')[1].split('}')[0].trim().split(/\s+/).length;
 ok(/id="btSitio3d"[^>]*>Sítio 3D</.test(menu),'botao proprio no menu principal'); ok(colunas('.teclas.cinco')===teclas-1&&colunas('.teclas.cinco.seis')===teclas,'todas as teclas do menu tem coluna, sem e com "Continuar" ('+teclas+')');
 ok(!J.ORDEM_HISTORIA.includes('proto3d')&&!J.CAPITULOS.some(c=>(c.cenas||[]).includes('proto3d')),'fica fora da ordem da historia e dos capitulos');
 ok(D.cenas.proto3d.passos.every(p=>!p.fala&&!p.rubrica)&&!/P\.(diz|fala|legenda)\(|fala_nova/.test(codigo),'nenhuma fala nem rubrica'); ok(['lmFpTiro','lmFpRecarga','lmCostasArma'].every(n=>D.folhas[n]),'as folhas novas vao no jogo montado');
 const sons=[...codigo.matchAll(/toca\('(\w+)'/g)].map(m=>m[1]).concat(D.cenas.proto3d.somAmbiente.map(a=>a.som||a.pontual),'porta_arromba','porta_pancada','voz_chaz','voz_frankie','passo_terra','passo_madeira'), mudos=sons.filter(s=>s!=='mochila'&&!(J.DADOS.sons[s]&&J.DADOS.sons[s].arquivos.length)); ok(!mudos.length,'todo som e gravacao que ja existe '+mudos);
 // sem placa de video: avisa e fica no menu
 const nao=els.p3nao||(sandbox.document.getElementById('p3nao')); els.btSitio3d.ouve.click[0]({preventDefault:noop}); ok(nao.hidden===false&&J.noMenu&&!S3.E,'sem WebGL2: aviso curto, sem abrir o modo'); els.p3naoVoltar.ouve.click[0]({preventDefault:noop}); ok(nao.hidden===true&&J.noMenu,'"Voltar" fecha o aviso');
 // abre
 const mochilaAntes=JSON.stringify(J.kits), comeca=async()=>{quadros=[];S3.comecarProto3d({semPlaca:true});for(let i=0;i<800&&!(S3.E&&S3.E.intro&&quadros.length);i++)await espera(5);S3.E.P.salta=60;}; await comeca(); let E=S3.E; const P=E.P; await passo(1);
 ok(J.palco&&J.palco.ativo&&E.lm.y>4&&E.S.dia>0.5,'abre no telhado, de manha, com o LM olhando a estrada'); let ruim=0; for(let k=0;k<300&&E.intro;k++){await passo(1);if(![P.cam.x,P.cam.y,P.cam.z,P.cam.yaw,P.cam.pit].every(Number.isFinite)||P.cam.y<0.3)ruim++;} ok(!E.intro&&!ruim&&E.lm.y===0&&!S3.bate3d(E,E.lm.x,E.lm.z,0.2),'a abertura desce pro quintal sem corte e entrega o jogo'); ok(tocou.includes('telha')&&tocou.includes('passo_terra'),'com o som da telha e do pulo');
 // andar: nunca atravessa parede, movel nem cerca. Um passeio sorteado, nas duas visoes
 let s=7; const r=()=>(s=s*16807%2147483647)/2147483647; const anda=(x,y)=>{E.stick=[x,y]}, vai=(x,z,yaw)=>{E.lm.x=x;E.lm.z=z;E.lm.vel=0;E.yaw=E.yawA=E.lm.rumo=yaw;E.pit=E.pitA=0;E.alcanca=0;E.depois=null;E.stick=[0,0]};
 let dentro=0,entrou=0,saiu=0,amigoPreso=0; E.tProximo=1e9; for(const [x,z] of [[4,-6],[-6.9,3.5],[0,3.4],[5.5,1.5],[10,-5],[2,-12]]){vai(x,z,0);for(let k=0;k<260;k++){if(k%14===0){anda(r()*2-1,r()*2-1);E.yawA+=r()*2-1;}if(k===130)S3.trocarVista3d();await passo(1,40);if(S3.bate3d(E,E.lm.x,E.lm.z,0.2))dentro++;S3.naCasa3d(E.lm.x,E.lm.z)?entrou++:saiu++;E.amigos.forEach(a=>{if(S3.bate3d(E,a.x,a.z,0.1))amigoPreso++;});if(![E.lm.x,E.lm.z,P.cam.x,P.cam.y].every(Number.isFinite)){dentro+=1e6;break}}}
 ok(!dentro&&entrou>100&&saiu>100,'andar livre dentro e fora de casa sem atravessar nada ('+dentro+')'); ok(amigoPreso<20,'os amigos tambem nao ('+amigoPreso+' quadros raspando)');
 if(E.vista)S3.trocarVista3d(); vai(-6.9,-3,0); E.rastro.length=0; E.amigos.forEach((a,i)=>{a.x=-8+i;a.z=-5.5;}); await passo(30); const zA=E.lm.z; anda(0,0.8); await passo(70); ok(E.lm.z>1.5,'entra em casa pela porta ('+zA.toFixed(1)+' > '+E.lm.z.toFixed(1)+')'); anda(0,0); await passo(90); ok(E.amigos.every(a=>Math.hypot(a.x-E.lm.x,a.z-E.lm.z)<7),'os tres vem atras: '+E.amigos.map(a=>Math.hypot(a.x-E.lm.x,a.z-E.lm.z).toFixed(1)));
 // visoes
 vai(3,-6,0.3); await passo(2); const olho=P.cam.y; S3.trocarVista3d(); await passo(40); ok(E.k===1&&P.cam.y>5&&P.cam.pit<-0.7&&P.cam.pit>-1.2,'de cima: alta e INCLINADA ('+(-P.cam.pit*57.3).toFixed(0)+' graus)'); ok(!E.S.semTeto,'casa fechada quando nao atrapalha'); vai(0,3.4,0); await passo(4); ok(!!E.S.semTeto,'dentro de casa o telhado abre'); vai(3,-2.6,3.1); await passo(4); ok(!!E.S.semTeto,'com a casa entre a camera e o LM, tambem'); vai(3,-6,0.3); S3.trocarVista3d(); await passo(40); ok(E.k===0&&Math.abs(P.cam.y-olho)<0.15&&!E.S.semTeto,'primeira pessoa: na altura do olho ('+olho.toFixed(2)+')');
 // mexer nas coisas
 const lugar=async(x,z,yaw)=>{vai(x,z,yaw);await passo(3);return els.p3agir.textContent}; const faz=async()=>{const f=S3.agirProto3d();await passo(26);return f};
 ok(await lugar(1.7,4.4,0)==='Abrir o armário'&&await faz()&&E.S.armario>0.5,'armario abre'); const res0=J.arma.reserva; ok(await lugar(1.7,4.4,0)==='Pegar cartuchos'&&await faz()&&J.arma.reserva===res0+D.acha.cartuchos,'e tem cartuchos'); ok(await lugar(5.3,2.4,0)==='Pegar lata de comida'&&await faz()&&J.mochila.itens.comida===1,'lata na mesa vai pra mochila');
 ok(await lugar(13.7,-3.4,0)==='Mexer no ninho'&&await faz()&&tocou.includes('galinha'),'ninho: a galinha reclama'); ok(await lugar(7.3,-1.2,0)==='Fechar porta'&&await faz()&&E.portas.portaC===0,'porta fecha'); await passo(20); ok(S3.bate3d(E,7.3,0.1,0.2)&&S3.tapado3d(E,7.3,-1,7.3,1.5),'e fechada ela segura e tapa'); await lugar(7.3,-1.2,0); await faz(); await passo(20); ok(!S3.bate3d(E,7.3,0.1,0.2),'e abre de novo');
 // a mochila de sempre
 J.abrirMochila(); ok(els.mochilaPainel.classList.contains('aberto')&&/^LM · Mochila/.test(els.mochilaTitulo.textContent),'abre a mochila que ja existe: '+els.mochilaTitulo.textContent); J.fecharPaineis(); E.vida=30; J.usarDaMochila('comida'); await passo(24); ok(E.vida===30+D.cura.comida&&!J.mochila.itens.comida,'comer cura um pouco'); vai(3,-6,0.3); J.largarDaMochila('curativo'); ok(E.soltos.length===1&&!J.mochila.itens.curativo,'largar poe no chao'); const o=E.soltos[0]; await lugar(o.x,o.z+0.8,Math.PI); await faz(); ok(!E.soltos.length&&J.mochila.itens.curativo===1,'e da pra pegar de volta');
 // a escopeta e o infectado
 const poe=(d,op={})=>{E.infectados.length=0;const z=S3.nasceInfectado3d(E);z.x=E.lm.x+Math.sin(E.yaw)*d;z.z=E.lm.z+Math.cos(E.yaw)*d;return Object.assign(z,op)}; E.vida=100; vai(3.4,-5,3.1); J.arma.cartuchos=6; let z=poe(3.5); E.espera=0; await passo(1); const b0=J.arma.cartuchos; tocou.length=0; ok(S3.atirarProto3d()&&J.arma.cartuchos===b0-1&&z.morto,'de perto, um tiro abate'); ok(['tiro','bomba','capsula','acerto_alvo'].every(x=>tocou.includes(x)),'tiro, bombeada, capsula e acerto fazem som'); ok(!S3.atirarProto3d(),'tem que bombear antes do proximo'); await passo(40); ok(z.poca>0&&E.tProximo<1e8,'cai, e o barulho chama o proximo');
 z=poe(14); E.espera=0; let n=0; while(!z.morto&&n<6){z.x=E.lm.x+Math.sin(E.yaw)*14;z.z=E.lm.z+Math.cos(E.yaw)*14;z.estado='manca';E.espera=0;if(!J.arma.cartuchos)J.arma.cartuchos=6;S3.atirarProto3d();n++;} ok(z.morto&&n>=2,'de longe precisa de mais ('+n+')'); vai(-1,-1.2,0); z=poe(3); await passo(1); E.espera=0; J.arma.cartuchos=6; S3.atirarProto3d(); ok(!z.morto&&z.vida===D.infectado.vida,'parede segura o chumbo');
 E.infectados.length=0; E.espera=0; vai(3.4,-5,3.1); J.arma.cartuchos=4; J.arma.reserva=5; await passo(1); S3.recarregarProto3d(); await passo(80); ok(J.arma.cartuchos===6&&J.arma.reserva===3&&!E.recarga,'recarga um cartucho por vez e conta a reserva'); J.arma.cartuchos=0; J.arma.reserva=0; E.espera=0; tocou.length=0; ok(!S3.atirarProto3d()&&tocou.includes('sem_municao'),'sem municao, so o clique');
 // ele chega sozinho, da estrada, mancando
 vai(3.4,-6,3.1); E.infectados.length=0; E.nasceram=0; E.tProximo=0.1; E.vida=100; await passo(6); z=E.infectados[0]; ok(z&&z.z<-30,'nasce la na estrada'); let q=0; const vel=[]; while(E.vida===100&&q++<2600){const zx=z.x,zz=z.z;await passo(1,40);vel.push(Math.hypot(z.x-zx,z.z-zz)/0.04);} ok(E.vida<100&&q>300,'chega e morde ('+(q*0.04).toFixed(0)+' s)'); const v1=vel.slice(20,200).filter(v=>v>0).sort((a,b)=>a-b); ok(v1[v1.length*0.8|0]>v1[v1.length*0.2|0]*2,'mancando: um passo arrasta, o outro puxa'); ok(tocou.includes('grito_dor_cachorro_grande')&&tocou.includes('voz_chaz'),'o LM gane, e antes disso o Chaz latiu avisando');
 while(!E.caiu&&q++<4000)await passo(1,40); ok(!!E.caiu,'tres mordidas derrubam'); for(let k=0;k<200&&E.caiu;k++)await passo(1); ok(!E.caiu&&E.vida===D.vida&&!E.infectados.length&&!E.intro,'e recomeca no quintal');
 // porta fechada: ele bate ate abrir
 vai(5,3.2,0); E.portas.portaA=E.portas.portaC=0; await passo(20); E.infectados.length=0; z=S3.nasceInfectado3d(E); z.x=7.3; z.z=-3; tocou.length=0; for(let k=0;k<700&&!tocou.includes('porta_arromba');k++)await passo(1,40); ok(tocou.includes('porta_pancada')&&tocou.includes('porta_arromba')&&E.portas.portaC===1,'porta fechada: bate ate arrombar');
 // sair
 S3.sairProto3d(); await passo(3); ok(J.noMenu&&!S3.E&&!J.cena.ativa&&!J.palco.ativo,'sair volta pro menu'); ok(JSON.stringify(J.kits)===mochilaAntes&&J.mochila===J.kits[J.pers[J.atual].id].mochila,'as mochilas da fase de teste ficam como estavam'); ok(P.sitio9&&P.sitio9.semTeto===null&&P.sitio9.dia===0&&!P.sitio9.semPrato,'e o sitio volta zerado pra Cena 9');
 await comeca(); E=S3.E; J.sairDaCena(true); await passo(3); ok(!S3.E&&els.p3.hidden===true,'pular a cena no meio da abertura tambem limpa tudo');
 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTudo certo'); process.exit(errs.length?1:0);
})().catch(e=>{console.log('FALHA erro no teste:',e.stack||e);process.exit(1)});
