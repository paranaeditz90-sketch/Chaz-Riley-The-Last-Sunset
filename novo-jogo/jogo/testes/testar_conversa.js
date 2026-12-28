// Testes de CONVERSA nas cenas (saida/jogo.html). Uso: node testes/testar_conversa.js
// Roda a Cena 1 e a Cena 2 inteiras e confere que ninguem fala pra costas do outro (orientarConversa, sistemas/cena.js).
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
 const J=sandbox.jogo, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const CE=J.DADOS.cenas;
 ok(['elevador','apartamento','bloco','apartamento2','apartamento3','corredor4','apartamento4','apartamento5'].every(id=>CE[id].conversaAoFalar===true),'as cenas de gente conversando parada tem conversaAoFalar');
 ok(['onibus','rua','mercado'].every(id=>!CE[id].conversaAoFalar),'onibus, rua e mercado (sentado, sozinho, andando) ficam como o roteiro mandou');

 const falas=[]; let ultima=null, anterior=[];
 J.comecarCena('elevador');
 for(let k=0;k<120*1500 && !(J.cena.ativa&&J.cena.fim&&J.cena.id==='apartamento5');k++){
  const cc=J.cena; if(!cc.ativa) break;
  const C=cc.c2; E.dirT=!!(C&&C.jog); E.esqT=false;
  if(J.dialogo.escolha&&J.dialogo.t>0.5) J.escolher(J.dialogo.escolha==='arma1'?0:1);   // Parte 5: pega a arma e depois guarda (sem luta; as outras combinacoes estao em testar_cena5.js)
  if(J.dialogo.ativo&&J.dialogo.cena&&J.dialogo.mostrado>=J.dialogo.texto.length&&k%90===0) J.avancarFala();
  if(J.dialogo.ativo&&J.dialogo.cena&&cc.falando&&cc.falando!==ultima){
   ultima=cc.falando; const A=cc.atores, f=cc.falando;
   const duo=((J.FALANTES[f.quem]||{}).retrato||{}).duo, quem=(duo?duo.map(m=>m.id):[f.quem]).filter(i=>A[i]);
   const parado=a=>a&&!a.oculto&&!a.silhueta&&!a.sentado&&!a.controlado&&a.anim==='parado'&&a.alvoX===null;
   const pf=cc.def.passos[cc.i]||{};   // a fala pode desligar o olhar (para:false, so rubrica) ou escolher com quem fala (para: id)
   if(cc.def.conversaAoFalar&&f.via!=='telefone'&&quem.length&&pf.para!==false){
    for(const q of quem){
     const outros=(typeof pf.para==='string'?[pf.para]:anterior).filter(o=>A[o]&&!quem.includes(o)&&Math.abs(A[o].x-A[q].x)>6&&Math.abs(A[o].x-A[q].x)<=220);
     if(!outros.length||!parado(A[q])) continue;
     const lado=o=>Math.sign(A[o].x-A[q].x);
     const frente=outros.filter(o=>lado(o)===A[q].olha).sort((a,b)=>Math.abs(A[a].x-A[q].x)-Math.abs(A[b].x-A[q].x));
     const alvo=frente[0];   // com quem fala: o mais perto que esta na frente (a fala em dupla conta o falante que estiver de frente pro ouvinte)
     falas.push({cena:cc.id,q,o:alvo||outros[0],txt:(J.dialogo.texto||'').slice(0,20),falanteDeFrente:!!alvo,
      ouvinteDeFrente:!alvo||!parado(A[alvo])||quem.some(s=>Math.sign(A[s].x-A[alvo].x)===A[alvo].olha)});
    }
    anterior=quem;
   }
  }
  J.atualizar(dt);
 }
 ok(falas.length>=25,'conferi '+falas.length+' falas de gente parada conversando nas 8 cenas');
 const ruins=falas.filter(f=>!f.falanteDeFrente||!f.ouvinteDeFrente);
 ruins.forEach(f=>console.log('   ruim:',JSON.stringify(f)));
 ok(ruins.length===0,'ninguem fala pra costas de quem escuta, nem escuta de costas pra quem fala');
 ok(['elevador','apartamento','bloco','apartamento2','apartamento3','corredor4','apartamento4','apartamento5'].every(id=>falas.some(f=>f.cena===id)),'as 8 cenas de conversa foram conferidas: '+[...new Set(falas.map(f=>f.cena))].join(', '));

 // regra: a fala pode escolher com quem fala ("para") e pode desligar ("para": false)
 J.comecarCena('bloco');
 const A=J.cena.atores; A.chaz.x=300; A.lm.x=360; A.chaz.olha=-1; A.lm.olha=1; A.chaz.alvoX=null; A.lm.alvoX=null; A.chaz.anim='parado'; A.lm.anim='parado';
 J.cena.ultimosFalantes=null;
 J.orientarConversa({fala:'chaz',texto:'oi'});
 ok(A.chaz.olha===1&&A.lm.olha===-1,'a primeira fala vira quem fala e quem ouve um pra cara do outro');
 A.chaz.olha=-1; A.lm.olha=1;
 J.orientarConversa({fala:'chaz',texto:'oi',para:false});
 ok(A.chaz.olha===-1&&A.lm.olha===1,'"para": false deixa a direcao do roteiro');
 A.lm.sentado=true; A.lm.olha=1; J.cena.ultimosFalantes=null;
 J.orientarConversa({fala:'chaz',texto:'oi'});
 ok(A.lm.olha===1,'quem esta sentado nao vira');
 A.lm.sentado=false; A.chaz.olha=-1; A.lm.olha=1;
 J.orientarConversa({fala:'lm',texto:'oi',via:'telefone'});
 ok(A.chaz.olha===-1&&A.lm.olha===1,'fala no telefone nao vira ninguem');

 console.log(errs.length?'\nFALHOU: '+errs.length:'\nTUDO OK'); process.exit(errs.length?1:0);
},300);
