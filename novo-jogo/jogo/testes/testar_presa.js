// Testes de quem os infectados atacam (sistemas/presa.js): a escolha da presa, cada ataque num companheiro, o socorro, o aviso na tela e a morte.
// Uso: node testes/testar_presa.js   (precisa de saida/jogo.html: rode python3 construir.py antes)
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120, Z=J.DADOS.zumbis, A=J.arma, M=J.missao;
 // sorteio com semente: o robo joga sempre a mesma partida
 const semente=n=>{ let a=n>>>0; sandbox.Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const seg=(s,f)=>{for(let i=0;i<Math.round(s*120);i++){f&&f(i);J.atualizar(dt);}};
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;};
 const meio=e=>e.x+e.w/2, evs=()=>J.montarEstado().eventos, teve=t=>evs().some(e=>e.tipo===t);
 semente(3); seg(5); J.desenhar(); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3); J.ligarZumbis(false); semente(7);
 const [c,r,f]=P, K=id=>J.kits[id], AG=Z.agarrao, H=J.hud;
 const novo=(col,o)=>{ const z=J.novoZumbi({id:'t',col,chao:16,cabeca:0,olha:1,area:[col-3,col+3],tipo:o&&o.tipo}); z.bracos.frente=z.bracos.tras=3; Object.assign(z,o||{}); J.zumbis.push(z); return z; };
 const lugar=(a,b,d)=>{ while(J.atual!==0) J.trocarPara(0); solt(); J.zumbis.length=0; for(const l of ['tiros','fogos','pocas']) J.perigos[l].length=0; J.chumbos.length=0; J.ruidos.length=0; J.diretor.fila.length=0; J.diretor.atencao=0; J.dor.pausa=0; sonsTocados.length=0;
  [a,b,d].forEach((col,i)=>{ const p=P[i]; delete J.saude[p.id]; Object.assign(p,{x:col*16,y:16*16-p.h,vx:0,vy:0,acao:null,pego:null,pegando:null,comendo:null,curando:null,ajudaEm:0,ajudando:0,folego:100,semAr:false,ia:null,pisca:0,aviso:null,livreAte:0,noChao:true}); K(p.id).arma.espera=0; }); c.olha=1; for(let i=0;i<4;i++) J.atualizar(dt); };
 const semAjuda=()=>P.forEach(p=>p.ajudaEm=1e9), parados=()=>{ for(const p of P) K(p.id).arma.espera=9; };   // ninguem socorre nem atira: so o que se quer medir
 const s=id=>J.saude[id]||{vida:100,feridas:[]};

 // ---- 1. quem ele escolhe ----
 lugar(50,60,75); let z=novo(63,{estado:'perseguindo',olha:-1}); parados(); seg(0.1); ok(z.presa==='rilley','vai em quem esta perto, mesmo nao sendo o jogador');
 lugar(60,50,40); z=novo(63,{estado:'perseguindo',olha:-1}); seg(0.1); ok(z.presa==='chaz','jogador na frente: o alvo e o jogador');
 lugar(40,55,54); for(let i=0;i<6;i++) novo(58+i,{estado:'perseguindo',olha:-1,cacando:50}); semAjuda(); let mx=0; seg(1,()=>{ parados(); for(const p of [r,f]) mx=Math.max(mx,J.cacadoresDe(p)); }); ok(mx<=Z.presa.maxAmigo.medio&&mx>0&&J.zumbis.some(q=>q.presa==='chaz'),'seis juntos: no maximo '+mx+' em cada companheiro, e sobra pro jogador');
 { const conta=barulho=>{ let n=0; for(let k=0;k<20;k++){ lugar(50,58,30); const q=novo(54,{estado:'perseguindo'}); q.x=c.x+75; if(barulho) J.comoSe(r,()=>J.fazerRuido(meio(r),260,'tiro')); parados(); J.atualizar(dt); if(q.presa==='rilley') n++; } return n; }; const a=conta(false),b=conta(true); ok(b>a,'quem atira chama atencao ('+a+' contra '+b+' de 20)'); }
 J.ligarCompanheiros(false); lugar(50,60,75); z=novo(63,{estado:'perseguindo',olha:-1}); seg(0.1); ok(z.presa==='chaz','companheiros desligados: tudo como antes'); J.ligarCompanheiros(true);

 // ---- 2. cada ataque pega num companheiro ----
 J.DADOS.zumbis.sobrevivencia.infeccao.chance.medio=0;
 const ataque=(nome,o,arruma,pegou,t)=>{ lugar(40,56,20); semAjuda(); const q=novo(58,Object.assign({estado:'perseguindo',olha:-1,presa:'rilley',tPresa:99,cacando:99},o)); arruma&&arruma(q); let sim=false; for(let i=0;i<120*(t||6)&&!sim;i++){ parados(); r.ajudando=J.tempo+1; r.vx=nome==='arranhao'?-120:0; J.dor.pausa=0; q.tPresa=99; J.atualizar(dt); sim=pegou(q); } ok(sim&&!s('chaz').feridas.length&&!s('chaz').agarrado&&!c.pego&&!s('chaz').enjoado,nome+' pega no companheiro, nao em voce'); return q; };
 ataque('agarrao',{},null,()=>!!s('rilley').agarrado);
 ataque('arranhao',{},q=>{ q.x=r.x+24; q.estado='preparando'; q.preparo=0.05; r.noChao=true; r.vx=-120; },()=>s('rilley').feridas.some(w=>w.tipo==='arranhao'),0.3);
 ataque('bote do corredor',{tipo:'corredor'},q=>{ q.x=r.x+130; },()=>!!r.pego);
 ataque('machado',{tipo:'sapador'},q=>{ q.x=r.x+30; q.estado='preparando'; q.preparo=0.02; },()=>s('rilley').feridas.some(w=>w.tipo==='machado'));
 ataque('vomito',{tipo:'vomitador'},q=>{ q.x=r.x+70; },()=>s('rilley').enjoado>0);
 ataque('molotov',{tipo:'incendiario'},q=>{ q.x=r.x+110; },()=>s('rilley').feridas.some(w=>w.tipo==='queimadura'),8);
 lugar(40,56,20); J.perigos.fogos.push({x:meio(r),y:16*16,t:0,dura:7,tDano:0.5}); seg(0.9); ok(Math.abs(meio(r)-J.perigos.fogos[0].x)>=22,'e ele sai de cima do fogo sozinho');

 // ---- 3. agarrado: se debate, e da pra socorrer ----
 const preso=n=>{ semAjuda(); parados(); for(let i=0;i<n;i++) J.agarrar(novo(Math.floor(r.x/16),{x:r.x+(i%2?-24:24)}),r); };
 lugar(40,50,20); preso(1); ok(sonsTocados.some(e=>/^grito_dor_/.test(e))&&J.dor.clarao===0,'agarrou o amigo: o bicho grita e a sua tela nao treme');
 seg(5.2,parados); ok(!s('rilley').agarrado&&s('rilley').vida===100,'um so: se solta por conta propria, sem mordida');
 const janela=n=>{ lugar(40,50,20); preso(n); let t=0; for(;t<120*15&&s('rilley').agarrado&&s('rilley').agarrado.devorando&&s('rilley').agarrado.devorando.t<=AG.socorroAte;t++){ parados(); J.atualizar(dt); } return t/120; };
 { const t=janela(3); ok(t>3.5,'tres em cima: '+t.toFixed(1)+' s pra chegar (a fila mais longa anda isso em menos de 1 s)'); }
 lugar(40,50,20); preso(3); seg(14,parados); ok(teve('devorado')||teve('morreu'),'ninguem foi: morre');
 lugar(40,50,20); preso(3); c.x=r.x-30; seg(0.05); ok(J.zumbiColado()&&J.zumbiColado().alvo==='rilley'&&els.falar.textContent==='Empurrar','do lado, o botao vira Empurrar'); J.interagir(); seg(0.05); ok(s('rilley').agarrado&&!s('rilley').agarrado.devorando&&teve('salvo_do_chao'),'empurrar tira um e ele levanta');
 lugar(40,50,20); preso(1); c.x=r.x-4; K('chaz').maos.tem.includes('taco')||J.darArma('taco'); J.equipar('taco'); J.arma.espera=0; c.olha=1; const presoZ=J.zumbis[0]; J.atirar(); seg(0.5); ok(presoZ.estado!=='agarrando','golpe faz largar');
 lugar(40,50,20); preso(1); J.zumbis[0].vida=2; J.zumbis[0].vidaCabeca=2; J.darArma('escopeta'); J.equipar('escopeta'); J.arma.cartuchos=6; J.arma.espera=0; J.arma.recarregando=false; c.x=r.x-60; c.olha=1; J.atirar(); seg(0.4); ok(!s('rilley').agarrado,'tiro tambem');
 lugar(40,50,53); preso(2); f.ajudaEm=0; let ajudou=false; seg(2.5,()=>{ parados(); ajudou=ajudou||evs().some(e=>e.tipo==='amigo_ajudou'&&e.quem==='frankie'&&e.salvou==='rilley'); }); ok(ajudou,'um companheiro socorre o outro');
 // corredor
 const corredor=()=>{ lugar(40,50,20); semAjuda(); const q=novo(58,{tipo:'corredor',estado:'perseguindo',olha:-1,presa:'rilley',tPresa:99,cacando:99}); for(let i=0;i<900&&!(q.salta&&q.salta.fase==='preso');i++){ parados(); r.vx=0; q.tPresa=99; J.atualizar(dt); } return q; };
 z=corredor(); ok(r.pego===z,'corredor derruba o companheiro'); seg(4,parados); ok(!r.pego&&s('rilley').vida>70,'sozinho com ele, se solta');
 z=corredor(); c.x=r.x-26; seg(0.02); J.interagir(); ok(z.salta&&z.salta.fase==='golpe','empurrar tira o corredor de cima');
 z=corredor(); J.trocarPara(1); ok(J.atual===1,'da pra trocar pra quem esta no chao'); const tq=z.salta.toques; for(let i=0;i<4;i++) J.atirar(); ok(z.salta.toques>tq+3.9,'e se debater nos botoes'); while(J.atual!==0) J.trocarPara(0);

 // ---- 4. na tela ----
 lugar(40,50,20); ok(J.apuroDe(r)==='bem'&&!J.ladoDoApuro(r),'inteiro: nenhum aviso'); J.machucar(r,'arranhao',1); ok(J.apuroDe(r)==='sangrando','plaquinha: sangrando');
 preso(1); r.x=c.x+900; J.zumbis[0].x=r.x+24; J.desenhar(); ok(J.apuroDe(r)==='agarrado'&&J.ladoDoApuro(r)===1,'agarrado e fora da tela: aviso na beira direita'); r.x=c.x+40; ok(J.ladoDoApuro(r)===0,'na tela: sem aviso, o corpo ja mostra');
 lugar(40,50,20); J.saudeDe(r).infeccao={k:0.6,ferida:null,tSinal:99}; ok(J.apuroDe(r)==='bem','infeccao continua em segredo');

 // ---- 5. morte de companheiro ----
 lugar(40,50,20); J.morrerPers(r,'mordido ate morrer'); ok(els.morteNome.textContent===r.nome+' morreu','fase de teste: o cartao diz quem'); J.trocar(); ok(J.atual!==1,'nao da pra trocar pra quem caiu'); while(J.atual!==0) J.trocarPara(0); seg(3.7); ok(!s('rilley').morto&&Math.abs(meio(r)-meio(c))<80&&r.livreAte>J.tempo,'e ele volta do seu lado, com um respiro');
 J.comecarMissao('medio'); J.zumbis.length=0; preso(3); seg(16,()=>{parados(); J.zumbis.length>3&&(J.zumbis.length=3);}); ok(M.fim&&!M.fim.ganhou&&M.fim.titulo===r.nome+' morreu'&&/devoraram/.test(M.fim.texto)&&/Tirar um de cima/.test(M.fim.texto)&&!M.morreu.jogador,'missao: acaba e diz quem e como: '+(M.fim&&M.fim.titulo+' / '+M.fim.texto)); J.sairMissao();
 { const l=['devorado','sangrou','mordido ate morrer','queimou','ferimentos'].map(q=>J.contarMorte(r,q,true).join(' ')).join(' '); ok(!/\b(ela|dela|morta|ferida ela|agarrada|presa|agarrado|preso)\b/i.test(l),'textos sem genero'); }
 J.comecarChefe('medio'); ok(!J.companheiroAge(),'chefe: nada disto vale la'); J.sairMissao();
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},50);
