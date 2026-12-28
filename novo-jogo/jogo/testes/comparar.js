// Compara duas versoes montadas do jogo: mesma semente e mesmos comandos -> tem que dar o mesmo estado e os mesmos desenhos.
// Serve pra mexer na organizacao do codigo sem mudar o jogo. Uso: node testes/comparar.js antigo.html novo.html
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function rodar(arq,seed,cb){
 const html=fs.readFileSync(arq,'utf8');
 const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
 const noop=()=>{};
 const log=[]; const nEl={};
 const nomeArg=a=>{ if(a&&typeof a==='object'){ if(a._s) return 'img:'+a._s.length+':'+a._s.slice(-30); if(a._lab) return 'cv:'+a._lab; return JSON.stringify(a);} return typeof a==='number'?+a.toFixed(6):a; };
 const ctxRec=(lab)=>new Proxy({}, {get:(t,k)=>k in t?t[k]:(...args)=>{log.push(lab+'.'+String(k)+'('+args.map(nomeArg).join(',')+')'); if(k==='measureText') return {width:10}; if(k==='createLinearGradient') return {addColorStop:noop};}, set:(t,k,v)=>{t[k]=v;log.push(lab+'.'+String(k)+'='+nomeArg(v));return true}});
 function el(id){nEl[id]=(nEl[id]||0)+1;const lab=id+'#'+nEl[id];const o={id,_lab:lab,style:{},textContent:'',children:[],
  classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
  addEventListener:noop,getBoundingClientRect:()=>({left:0,top:id==='fala'?250:0,width:100,height:id==='controles'?130:80}),setPointerCapture:noop,_ctx:null,getContext(){return this._ctx||(this._ctx=ctxRec(lab))},width:0,height:0,
  appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
  Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
 const els={};
 const r=rng(seed); const M=Object.create(Math); M.random=r;
 const sandbox={console,Math:M,JSON,Date,Object,Array,Map,Set,Proxy,setTimeout,clearInterval,setInterval,
  document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:(t)=>el('c'),createTextNode:t=>({t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
  navigator:{}, screen:{}, performance:{now:()=>0}, requestAnimationFrame:noop,
  Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
 sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.625; sandbox.addEventListener=noop;
 const sons=[]; sandbox.aoSom=(e,d)=>sons.push(e+JSON.stringify(d));
 vm.createContext(sandbox); vm.runInContext(code,sandbox);
 setTimeout(()=>{
  const J=sandbox.jogo, E=J.ent, ent=rng(seed*7+1), marcas=[];
  const snap=()=>{const e=J.montarEstado(); delete e.iniciadoEm; return JSON.stringify({e,p:J.pers,a:J.alvos,n:J.npcs,c:J.chumbos,ar:J.arma,f:J.flags,cv:J.conversas,es:J.escolhasFeitas,d:J.dialogo,cam:J.cam,s:sons.splice(0),tx:['falaTexto','falaNome','opcoes','municao','nome','retratoCx','fala'].map(i=>els[i]&&[els[i].textContent,JSON.stringify(els[i].style),[...els[i].classList._s].join(' '),els[i].children.length])});};
  marcas.push(snap()); marcas.push('LOG0:'+crypto.createHash('md5').update(log.join('\n')).digest('hex'));
  const mapaH=crypto.createHash('md5').update(JSON.stringify(J.mapa)).digest('hex'); marcas.push('mapa:'+mapaH);
  const vai=(col)=>{const c=J.pers[J.atual]; c.x=col*16+8-c.w/2; c.y=16*16-c.h; c.vx=c.vy=0; for(let k=0;k<30;k++){J.recalcEntrada();J.atualizar(1/120);}};
  const conversar=()=>{J.interagir(); if(process.env.DBG) console.log('perto',J.pertoDe&&J.pertoDe.id,'ativo',J.dialogo.ativo,'noChao',J.pers[J.atual].noChao); for(let k=0;k<3000&&J.dialogo.ativo;k++){ if(k%7===0){ if(J.dialogo.opcoes&&J.dialogo.opcoes.length) J.escolher(Math.floor(ent()*J.dialogo.opcoes.length)); else J.avancarFala(); } J.recalcEntrada(); J.atualizar(1/120); if(k%50===0) J.desenhar(); } marcas.push(snap()); marcas.push('LOG:'+crypto.createHash('md5').update(log.splice(0).join('\n')).digest('hex'));};
  for(let rep=0;rep<3;rep++){ vai(36); conversar(); vai(44); conversar(); J.trocar(); vai(36); conversar(); }
  { const o=J.pers[(J.atual+1)%2]; o.x=J.pers[J.atual].x+30; o.y=J.pers[J.atual].y; conversar(); }
  vai(26); J.pers[J.atual].olha=-1; for(let k=0;k<1500;k++){ if(k%100===0) J.atirar(); J.recalcEntrada(); J.atualizar(1/120); if(k%40===0) J.desenhar(); } marcas.push(snap());
  for(let i=0;i<24000;i++){
   const x=ent();
   if(x<0.02) E.dirT=!E.dirT; else if(x<0.04) E.esqT=!E.esqT; else if(x<0.06) E.puloT=!E.puloT;
   else if(x<0.064) J.atirar(); else if(x<0.066) J.interagir(); else if(x<0.075) J.avancarFala();
   else if(x<0.078 && J.dialogo.ativo && J.dialogo.opcoes) J.escolher(Math.floor(ent()*3)); else if(x<0.0785) J.trocar();
   else if(x<0.079) J.comecarRecarga();
   else if(x<0.0792){ const c=J.pers[J.atual]; const col=[10,25,38,45,50,70,100,150,190][Math.floor(ent()*9)]; c.x=col*16+8-c.w/2; c.y=10*16-c.h; c.vx=c.vy=0; }
   J.recalcEntrada(); J.atualizar(1/120);
   if(i%60===0){ J.desenhar(); }
   if(i%400===0){ marcas.push(snap()); marcas.push('LOG:'+(process.env.DUMP?log.splice(0).join('\n'):crypto.createHash('md5').update(log.splice(0).join('\n')).digest('hex'))); }
  }
  marcas.push(snap()); marcas.push('LOG:'+(process.env.DUMP?log.splice(0).join('\n'):crypto.createHash('md5').update(log.splice(0).join('\n')).digest('hex')));
  cb(marcas, J);
 },20);
}
const [a,b]=process.argv.slice(2);
let falhas=0, total=0;
const seeds=process.env.SEEDS?process.env.SEEDS.split(',').map(Number):[1,2,3,42,777];
(function prox(k){
 if(k>=seeds.length){ console.log(falhas?('DIFERENTE em '+falhas+' de '+total+' pontos'):('IGUAL: '+total+' pontos comparados em '+seeds.length+' sementes')); return; }
 rodar(a,seeds[k],(m1,J1)=>rodar(b,seeds[k],(m2,J2)=>{
  for(let i=0;i<Math.max(m1.length,m2.length);i++){ total++; if(m1[i]!==m2[i]){ falhas++; if(process.env.DUMP){fs.writeFileSync('/tmp/a.txt',m1[i]);fs.writeFileSync('/tmp/b.txt',m2[i]);} if(falhas<4){ console.log('semente',seeds[k],'ponto',i); const s1=m1[i]||'',s2=m2[i]||''; let j=0; while(j<s1.length&&s1[j]===s2[j]) j++; console.log(' antigo:',s1.slice(Math.max(0,j-150),j+150)); console.log(' novo:  ',s2.slice(Math.max(0,j-150),j+150)); } } }
  {const e=J1.montarEstado(); console.log('semente',seeds[k],'escolhas',J1.escolhasFeitas.length,'flags',JSON.stringify(J1.flags),'estado.conversas',JSON.stringify(e.conversas||e.dialogo||'').slice(0,100));}
  prox(k+1);
 }));
})(0);
