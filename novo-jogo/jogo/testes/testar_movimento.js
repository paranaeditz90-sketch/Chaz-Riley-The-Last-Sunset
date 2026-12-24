// Testes do MOVIMENTO natural dos sprites (sistemas/movimento.js) no jogo montado. Uso: node testes/testar_movimento.js
// Relogio de mentira (performance.now) pra mola da cabeca, esticar/achatar no pulo, rabo e respiracao. Visual so: nada de fisica.
// (o resto do cabecalho e o mesmo do testar.js: DOM de mentira + vm)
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
const sonsTocados=[]; sandbox.aoSom=(e,d)=>sonsTocados.push({e,d});
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

setTimeout(()=>{
 const J=sandbox.jogo, M=J.mov, errs2=errs;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 let T=0; sandbox.performance.now=()=>T*1000;
 const passo=(e,d,seg)=>{ let V=null; for(let k=0;k<Math.round(seg*60);k++){ T+=1/60; V=M.movimentoVivo(e,d(k)); } return V; };
 const parado={x:100,y:0,noChao:true,olha:1,anim:'parado',tipo:'parado'};

 // dados
 const C=J.DADOS.personagens.corpo;
 ok(C&&['chaz','rilley','lm','frankie'].every(k=>C[k]&&C[k].cauda&&C[k].cauda.length>=4),'os 4 jogaveis tem o rabo marcado em dados/personagens.json (corpo)');
 ok(M.corpoDe('urso').cabeca===36&&M.corpoDe('urso').tronco===51&&!M.corpoDe('urso').cauda,'NPC sem dados usa o padrao (36/51) e nao abana rabo');

 // relogio parado = quadro puro (os outros testes dependem disso)
 const e0={id:'chaz'}; T=0;
 ok(M.movimentoVivo(e0,parado)===null&&M.movimentoVivo(e0,parado)===null,'sem o relogio andar, o quadro sai puro (nada de fatia)');

 // ANDAR pra direita (o que o LM pediu pra ajustar): a cabeca quica a cada batida do pe, o tronco balanca, o rabo abana no ritmo
 const e1={id:'chaz'}; T=1; M.movimentoVivo(e1,parado);
 const gait=k=>({x:100+k*1.5,y:0,noChao:true,olha:1,anim:'andar',tipo:'andar',quadro:Math.floor(k/7.5*1.5/1.5/1)%8});   // 90 px/s, um quadro a cada 7,5 px
 const cabYs=new Set(), trons=new Set(), rabos=new Set(), cabXs=[];
 for(let k=0;k<60*3;k++){ T+=1/60; const v=M.movimentoVivo(e1,gait(k)); if(v){ cabYs.add(v.cabY); trons.add(v.tron); rabos.add(v.rabo[0]); cabXs.push(v.cabX); } }
 ok([...cabYs].some(y=>y>=1)&&[...cabYs].some(y=>y<=0),'andando a cabeca quica na mola a cada passada: cabY '+[...cabYs].sort().join(','));
 ok(trons.has(1)&&trons.has(-1)||(trons.has(1)&&trons.has(0)),'o tronco balanca de lado a lado: tron '+[...trons].sort().join(','));
 ok(rabos.has(1)&&rabos.has(-1),'o rabo abana no ritmo dos passos: '+[...rabos].sort().join(','));
 ok(cabXs.filter(x=>x>=1).length>cabXs.filter(x=>x<=-1).length,'andando pra direita o corpo inclina pra frente (direita)');
 // CORRER e PULO com folha: nao mexe (o LM aprovou como estao): fator 0 = quadro puro
 const eC={id:'chaz'}; T=2; M.movimentoVivo(eC,parado);
 let nulos=true; for(let k=0;k<60*2;k++){ T+=1/60; const v=M.movimentoVivo(eC,{x:100+k*3,y:0,noChao:true,olha:1,anim:'correr',tipo:'correr',quadro:k%8,fator:0}); if(v) nulos=false; }
 ok(nulos,'correndo (folha de correr): o quadro sai puro, sem fatia');
 const eP={id:'chaz'}; T=2.5; M.movimentoVivo(eP,parado);
 nulos=true; for(let k=0;k<40;k++){ T+=1/60; const v=M.movimentoVivo(eP,{x:100,y:-k*2.5,noChao:k>=39,olha:1,anim:'pulo',tipo:'pulo',fator:0}); if(v) nulos=false; }
 ok(nulos,'pulo de quem tem folha de pulo (Chaz, Rilley, Frankie): o quadro sai puro');
 // parar de andar: a mola assenta
 let tr=0; for(let k=0;k<30;k++){ T+=1/60; const v=M.movimentoVivo(e1,{x:100+60*1.5*3,y:0,noChao:true,olha:1,anim:'parado',tipo:'parado'}); if(v) tr=Math.max(tr,Math.abs(v.cabX)); }
 let V=passo(e1,()=>({x:100+60*1.5*3,y:0,noChao:true,olha:1,anim:'parado',tipo:'parado'}),1.5);
 ok(!V||(Math.abs(V.cabX)<=1&&Math.abs(V.tron)<=1&&Math.abs(V.est)<=1),'depois de 1,5 s parado tudo assenta perto de zero');
 // andar pra esquerda: espelhado
 const e2={id:'chaz'}; T=3; M.movimentoVivo(e2,parado);
 const cabEsq=[]; for(let k=0;k<60*2;k++){ T+=1/60; const v=M.movimentoVivo(e2,{x:500-k*1.5,y:0,noChao:true,olha:-1,anim:'andar',tipo:'andar',quadro:Math.floor(k*1.5/7.5)%8}); if(v) cabEsq.push(v.cabX); }
 ok(cabEsq.filter(x=>x<=-1).length>cabEsq.filter(x=>x>=1).length,'andando pra esquerda o corpo inclina pra esquerda');
 // NPC de um quadro so: gingado enquanto desliza (sobe a cada passada e balanca)
 const eG={id:'urso'}; T=4; M.movimentoVivo(eG,parado);
 const gests=new Set(), gtron=new Set(); for(let k=0;k<60*3;k++){ T+=1/60; const v=M.movimentoVivo(eG,{x:100+k*1.2,y:0,noChao:true,olha:1,anim:'andar',tipo:'andar',quadro:0,gingado:true}); if(v){ gests.add(v.est); gtron.add(v.tron); } }
 ok(gests.has(1)&&gests.has(0)&&gtron.size>=2,'NPC que desliza (urso, onca, panda, caramelo) ganha gingado: est '+[...gests].join(',')+' tron '+[...gtron].join(','));

 // pulo: decolar estica, pousar achata e afunda a cabeca, depois assenta
 const e3={id:'lm'}; T=5; M.movimentoVivo(e3,parado);
 passo(e3,()=>parado,0.3);
 let esticou=-9, achatou=9, afundou=-9;
 for(let k=0;k<40;k++){ T+=1/60; const sub=k<20; const v=M.movimentoVivo(e3,{x:100,y:sub?-k*2.5:-(40-k)*2.5,noChao:k>=39,olha:1,anim:sub?'pulo':'queda',tipo:'andar',quadro:2}); if(v){ esticou=Math.max(esticou,v.est); } }
 ok(esticou>=1,'no ar o tronco estica (LM nao tem folha de pulo): est max '+esticou);
 for(let k=0;k<20;k++){ T+=1/60; const v=M.movimentoVivo(e3,parado); if(v){ achatou=Math.min(achatou,v.est); afundou=Math.max(afundou,v.cabY); } }
 ok(achatou<=-1||afundou>=1,'no pouso achata ou afunda a cabeca: est min '+achatou+', cabY max '+afundou);
 V=passo(e3,()=>parado,1.5);
 ok(!V||(Math.abs(V.est)<=1&&Math.abs(V.cabY)<=1),'e assenta depois do pouso');

 // respirar: sprite de um quadro so (NPC) sobe e desce 0..1 px parado
 const eN={id:'urso'}; T=9; M.movimentoVivo(eN,{x:50,y:0,noChao:true,olha:1,anim:'parado',respira:true});
 const ests=new Set(); for(let k=0;k<60*5;k++){ T+=1/60; const v=M.movimentoVivo(eN,{x:50,y:0,noChao:true,olha:1,anim:'parado',respira:true}); ests.add(v?v.est:0); }
 ok(ests.has(0)&&ests.has(1)&&[...ests].every(x=>x>=0&&x<=1),'NPC parado respira: est entre 0 e 1 px ('+[...ests].join(',')+')');
 const eS={id:'chaz'}; T=20; M.movimentoVivo(eS,parado); let sob=false; for(let k=0;k<60*5;k++){ T+=1/60; const v=M.movimentoVivo(eS,parado); if(v&&v.est!==0) sob=true; }
 ok(!sob,'quem tem animacao de parado propria (Chaz) nao respira em cima');

 // rabo
 const eR={id:'chaz'}; T=30; M.movimentoVivo(eR,parado); const pontas=new Set(); for(let k=0;k<60*4;k++){ T+=1/60; const v=M.movimentoVivo(eR,Object.assign({},parado,{emocao:'neutro'})); if(v) pontas.add(v.rabo[0]); }
 ok(pontas.has(1)&&pontas.has(-1),'o rabo do Chaz abana (sobe e desce 1 px): '+[...pontas].join(','));
 const eT={id:'chaz'}; T=40; M.movimentoVivo(eT,parado); const tristes=new Set(); for(let k=0;k<60*4;k++){ T+=1/60; const v=M.movimentoVivo(eT,Object.assign({},parado,{emocao:'triste'})); tristes.add(v?v.rabo[0]:0); }
 ok([...tristes].every(x=>x===0),'triste: rabo parado');
 const eU={id:'urso'}; T=50; M.movimentoVivo(eU,parado); const urso=new Set(); for(let k=0;k<60*4;k++){ T+=1/60; const v=M.movimentoVivo(eU,parado); urso.add(v?v.rabo[0]:0); }
 ok([...urso].every(x=>x===0),'NPC sem rabo marcado nao abana');

 // virar: a cabeca balanca pro lado novo
 const eV={id:'chaz'}; T=60; M.movimentoVivo(eV,parado); passo(eV,()=>parado,0.5);
 T+=1/60; M.movimentoVivo(eV,Object.assign({},parado,{olha:-1})); let bal=0; for(let k=0;k<12;k++){ T+=1/60; const v=M.movimentoVivo(eV,Object.assign({},parado,{olha:-1})); if(v) bal=Math.min(bal,v.cabX); }
 ok(bal<=-1,'ao virar pra esquerda a cabeca balanca pra esquerda: '+bal);

 // o desenho: fatia o quadro em cabeca/tronco/pes quando tem movimento e usa o quadro inteiro quando nao tem
 const fake=[]; const cx={drawImage:(...a)=>fake.push(a),clearRect:()=>{},imageSmoothingEnabled:true};
 const rec=[]; const orig=M.novoCanvas;
 M.desenharVivo(cx,{},3,10,20,null,1);
 ok(fake.length===1&&fake[0][1]===3*52&&fake[0][4]===64,'sem movimento: um drawImage do quadro inteiro, como sempre foi');

 console.log(errs.length?'\nFALHOU: '+errs.length:'\nTUDO OK'); process.exit(errs.length?1:0);
},300);
