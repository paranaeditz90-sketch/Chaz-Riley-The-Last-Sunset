// Testes da Cena 9 (cinema) no jogo montado. Uso: node testes/testar_cena9_cinema.js
// Joga a cena inteira no palco (sistemas/palco.js), com o laco dela de verdade, segurando os botoes de andar e tocando nos avisos: olhando tudo
// e indo direto pro bilhete, com o LM machucado e o Chaz de mal. A tela e de mentira (guarda cor nenhuma), mas todas as contas de desenho rodam.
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
 const J=sandbox.jogo, ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const C=J.DADOS.cenas, D=C.cinema9, S=J.DADOS.sons, src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'), roteiro=src('sistemas/cena9_cinema.js');
 const FALAS=[].concat(...['sitio9','casa9','quintal9'].map(k=>C[k].passos)).filter(p=>p.fala).map(p=>p.texto);
 ok(D&&D.passos[0].acao==='cinema9'&&/id="btCena9c">Cena 9 \(cinema\)</.test(html),'botao proprio "Cena 9 (cinema)"');
 const O=J.ORDEM_HISTORIA, onde=O.indexOf('cinema9'); ok(O[onde-1]==='telhado8b'&&O[onde+1]==='sitio6'&&!O.includes('sitio9')&&C.fotoChao8.passos.some(p=>p.para==='cinema9')&&D.passos.some(p=>p.acao==='corte'&&p.para==='sitio6'),'e a Cena 9 da historia: vem depois da 8B e segue pros 3 anos depois');
 ok(!/P\.diz\('\w+', '|P\.fala\('\w+', '/.test(roteiro),'nenhuma fala escrita no codigo: todas vem de dados/cena9.json');
 const mus=['mus9_chegada','mus9_casa_1','mus9_casa_2','mus9_casa_3','mus9_casa_4','mus9_bolo','mus9_estrada']; ok(mus.every(m=>S[m]&&S[m].arquivos.length===1),'a musica da cena tem arquivo');
 ok(['lmGesto','lmLeva','lmSenta','lmCostas','lmSentaCostas','rilleyGesto','frankieGesto','chazGesto'].every(n=>J.DADOS.cena9[n]),'as poses novas vao no jogo montado');
 async function jogar(op){
  J.sairDaCena(false); J.historia.mortos.length=0; J.historia.machucado=op.machucado||0; J.historia.ligacao=op.ligacao||null; J.relacaoDe('chaz','lm').amizade=op.amizade||6; tocou.length=0; quadros=[];
  J.comecarTeste(); J.comecarCena('cinema9',true); for(let i=0;i<400&&!(J.palco&&J.palco.ativo&&J.palco.lugar&&quadros.length);i++) await espera(5);
  const P=J.palco; P.salta=6; const R={partes:[],avisos:[],preto:0,yMax:0,velMax:0,foraDoLugar:[]}; let botao=null, xAntes=null;
  const aperta=(id,ev)=>(els[id].ouve[ev]||[]).forEach(f=>f({preventDefault:noop}));
  for(let k=0;k<6500&&P.ativo;k++){
   relogio+=50; const q=quadros; quadros=[]; q.forEach(f=>f(relogio)); await null; await null; await null; await null;
   const I=P.info, lm=P.atores.lm; if(!I||!lm) continue; if(R.partes[R.partes.length-1]!==I.parte) R.partes.push(I.parte);
   if(k>25&&P.escuro>0.9&&I.parte!=='esperando') R.preto++; R.yMax=Math.max(R.yMax,lm.y); if(I.parte==='procura'&&P.dir) R.velMax=Math.max(R.velMax,lm.vel);
   if(![P.cam.x,P.cam.y,P.cam.z,P.cam.yaw,lm.x,lm.y,lm.z].every(Number.isFinite)) { R.foraDoLugar.push(I.parte); break; }
   if(I.parte==='esperando') R.fim={olham:['rilley','frankie','chaz'].map(q=>P.atores[q].olhaCima&&!P.atores[q].gesto),arma:lm.arma,gesto:lm.gesto()[0],chaz:[P.atores.chaz.x,P.atores.chaz.gesto?P.atores.chaz.gesto()[1]:null],rilley:P.atores.rilley.papel,dia:P.lugar.dia,z:P.cam.z,yaw:P.cam.yaw};
   const a=P.avisoAgora, quer=a&&(op.tudo||!['Olhar a foto','Desligar a TV','Olhar a cama','Abrir o armário','Levantar o pano'].includes(a.texto));
   if(quer){ if(botao){aperta(botao,'pointerup');botao=null} R.avisos.push(a.texto); els.plp.onclick(); continue; }
   if(!els.pldir.hidden&&!botao){ botao='pldir'; aperta(botao,'pointerdown'); } if(els.pldir.hidden&&botao){ aperta(botao,'pointerup'); botao=null; }
  }
  R.ditas=[...P.ditas]; R.info=P.info; R.batidas=P.batidas; R.seg=P.T; R.acabou=!P.ativo; for(let k=0;k<200&&J.cena.id!=='sitio6';k++) J.atualizar(1/60); R.acabou=R.acabou&&J.cena.ativa&&J.cena.id==='sitio6'; R.som=new Set(tocou); R.passos=tocou.filter(s=>s==='passo').length; return R;
 }
 let R=await jogar({tudo:true});
 ok(R.acabou,'joga do comeco ao fim e segue pro sitio de 3 anos depois ('+R.seg.toFixed(0)+' s: '+R.partes.join(' > ')+')');
 ok(JSON.stringify(R.ditas)===JSON.stringify(FALAS),'as 6 falas, palavra por palavra e na ordem');
 ok(R.info.olhou.join()==='retrato,tv,cama,armario,prato,bilhete'&&R.avisos[0]==='Entrar'&&R.avisos.includes('Baixar o bilhete'),'a procura e jogavel: '+R.avisos.join(', '));
 ok(R.info.dobras===5,'cinco dobras, e a sexta nao vai'); ok(R.preto===0,'nenhum corte preto antes do fim');
 ok(!R.batidas.length&&!R.foraDoLugar.length,'a camera nao atravessa parede, telhado, poste nem movel '+JSON.stringify(R.batidas.slice(0,6)));
 ok(R.yMax>4&&R.info.noTelhado&&R.info.sentou&&R.fim.arma==='pe'&&R.fim.gesto==='lmSentaCostas','sobe no telhado, senta e acaba com a escopeta em pe do lado, inteira na tela');
 ok(R.fim.z>5&&Math.abs(R.fim.yaw-Math.PI)<0.2&&R.fim.dia>0.95,'acaba por tras dele, olhando a estrada, com o sol nascido'); ok(R.fim.rilley===true&&R.fim.olham.every(Boolean),'os tres ficam de costas, olhando pra cima, e o bilhete ficou com Rilley');
 const faltou=['galo','galinha','amb_mato','amb_grilos','amb_passaros','amb_galinheiro','grilo','galo_longe','papel_abre','papel_dobra','papel_teima','porta_range','armario_range','degrau','escada_encosta','telha','pano','passo','tv_desliga','choro_lm',...mus].filter(s=>!(R.som.has(s)||/^amb_|^grilo$|^galo_longe$/.test(s)&&S[s]&&S[s].arquivos.length&&roteiro.includes("'"+s+"'"))); ok(!faltou.length&&R.passos>30,'os sons e a musica tocam '+faltou);
 const vel=R.velMax, perto=R.fim.chaz, lidas=[R.info.linhas.join(' ')];
 R=await jogar({machucado:4,amizade:2,ligacao:'deixou'}); lidas.push(R.info.linhas.join(' '));
 ok(R.acabou&&R.info.olhou.join()==='bilhete','da pra ir direto no bilhete'); ok(R.info.manca&&R.velMax<vel*0.75&&R.som.has('grito_dor_cachorro_grande'),'machucado: manca, anda devagar ('+R.velMax.toFixed(2)+' contra '+vel.toFixed(2)+') e escorrega um degrau');
 ok(R.info.chazLonge&&R.fim.chaz[0]>perto[0]+1&&R.fim.chaz[1]===3,'Chaz de mal: fica longe e nao olha pra cima '+JSON.stringify([perto,R.fim.chaz])); ok(!R.batidas.length,'camera livre nesse caminho tambem '+JSON.stringify(R.batidas.slice(0,6)));
 // a ligacao da mae (Cena 4) volta no bilhete: so quem nao atendeu le "Te liguei."
 { const B=C.casa9.passos.find(p=>p.bilhete), hoje=B.bilhete.join(' '), nova=hoje.replace('Vi na TV.','Vi na TV. Te liguei.'); ok(lidas[0]===hoje,'entrando direto na Cena 9, o bilhete de sempre'); ok(lidas[1]===nova,'quem deixou tocar le: '+lidas[1]);   // atendeu e tempo: testar_cena9.js, que usa a mesma linhasDoBilhete
  J.comecarHistoria('medio'); J.historia.ligacao='deixou'; J.comecarCena('cinema9',true); await espera(60); J.sairDaCena(false); J.historia.ligacao=null; J.continuarHistoria(); ok(J.historia.ligacao==='deixou','a escolha da Cena 4 chega guardada na Cena 9, mesmo fechando e continuando'); J.sairDaCena(false); }
 // pular a cena no meio, jogando a historia: fecha o palco e segue
 J.comecarHistoria('medio'); J.comecarCena('cinema9',true); await espera(60); J.pularCena(); ok(!J.palco.ativo&&J.cena.id==='sitio6','pular a Cena 9 na historia cai nos 3 anos depois ('+J.cena.id+')'); J.sairDaCena(false);
 // sair no meio limpa tudo
 J.comecarCena('cinema9'); await espera(60); J.sairDaCena(true); ok(!J.palco.ativo&&!els.palco.classList.contains('on'),'pular a cena fecha o palco');
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
})().catch(e=>{console.log('FALHA erro no teste: '+(e.stack||e));process.exit(1)});
