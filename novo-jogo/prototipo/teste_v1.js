const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync('/mnt/project-files/novo-jogo/prototipo/fase_teste.html','utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const ctxProxy=()=>new Proxy({}, {get:(t,k)=>k in t?t[k]:noop, set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return {id,style:{},textContent:'',classList:{toggle:noop,contains:()=>false},addEventListener:noop,getBoundingClientRect:()=>({left:0,top:0,width:100,height:id==='controles'?130:80}),setPointerCapture:noop,getContext:ctxProxy,width:0,height:0};}
const els={};
const errs=[];
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,setTimeout,clearInterval,setInterval,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,documentElement:{requestFullscreen:null}},
 navigator:{}, screen:{}, performance:{now:()=>0}, requestAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?416:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.625; sandbox.addEventListener=noop;
vm.createContext(sandbox);
vm.runInContext(code,sandbox);
setTimeout(()=>{
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(dt);}};
 const reset=(col,lin)=>{const c=P[J.atual];c.x=col*16+8-c.w/2;c.y=lin*16-c.h;c.vx=c.vy=0;c.noChao=false;step(10);};
 const solt=()=>{E.dirT=E.esqT=E.puloT=false;};
 console.log('G',J.G.toFixed(0),'V0',J.V0.toFixed(0));
 step(60); const c=P[0];
 ok(c.noChao && Math.abs(c.y+c.h-256)<0.01,'Chaz parado no chao (pes='+(c.y+c.h)+')');
 // pulo curto
 let y0=c.y, min=y0; E.puloT=true; step(1); E.puloT=false; step(120,()=>{min=Math.min(min,c.y)});
 const curto=y0-min; ok(curto>20&&curto<35,'pulo curto '+curto.toFixed(1)+' px');
 // pulo longo
 step(30); y0=c.y; min=y0; let t=0,tTopo=0; E.puloT=true; step(150,i=>{if(c.y<min){min=c.y;tTopo=i}}); E.puloT=false; step(30);
 const longo=y0-min; ok(longo>84&&longo<100,'pulo segurando '+longo.toFixed(1)+' px, topo em '+(tTopo/120).toFixed(2)+' s');
 ok(c.noChao,'voltou pro chao');
 // anda ate o degrau sem pular: deve parar
 solt(); E.dirT=true; step(400); ok(c.x+c.w<=22*16+0.01 && c.x+c.w>22*16-1,'degrau segura sem pulo (x='+(c.x+c.w).toFixed(1)+')');
 ok(c.anim==='parado','encostado na parede fica parado: '+c.anim);
 // pula o degrau
 E.puloT=true; step(40); E.puloT=false; step(120); ok(c.noChao && Math.abs(c.y+c.h-240)<0.01 && c.x>22*16,'subiu o degrau');
 // velocidade max e animacao
 ok(Math.abs(c.vx-100)<0.01 && c.anim==='andar','velocidade '+c.vx+' anim '+c.anim);
 // buraco: corre da col 46 e pula na beirada
 solt(); reset(45,15); E.dirT=true; let pulou=false;
 step(400,()=>{ if(!pulou && c.x+c.w/2>50*16-2){E.puloT=true;pulou=true;} });
 E.puloT=false; step(60); solt(); step(60);
 ok(c.noChao && c.x>53*16 && Math.abs(c.y+c.h-240)<0.01,'atravessou o buraco (x='+c.x.toFixed(0)+')');
 // coyote: sai da beirada sem pular e aperta pular 80 ms depois
 reset(47,15); E.dirT=true; let saiu=-1,ip=false; step(300,i=>{ if(saiu<0 && !c.noChao && c.vy>0) saiu=i; if(saiu>=0 && !ip && i-saiu>=9){E.puloT=true;ip=true;} });
 ok(J.montarEstado().eventos.some(e=>e.tipo==='pulou' && e.blocoX>=50),'coyote time deixou pular 75 ms depois de sair da beirada');
 solt(); step(200);
 // cair no buraco
 reset(48,15); E.dirT=true; step(80); solt(); step(400);
 const est=J.montarEstado();
 ok(est.eventos.some(e=>e.tipo==='caiu_no_buraco'),'caiu no buraco e gerou evento');
 ok(c.noChao && c.x<50*16,'voltou pro ultimo lugar seguro (x='+c.x.toFixed(0)+')');
 // degrau alto: pulo curto nao sobe, longo sobe
 solt(); reset(61,15); E.dirT=true; step(120); E.puloT=true; step(1); E.puloT=false; step(150);
 ok(c.x+c.w<=64*16+0.01,'pulo curto nao sobe o degrau alto');
 E.puloT=true; step(60); E.puloT=false; step(150); ok(c.x>64*16 && Math.abs(c.y+c.h-208)<0.01,'pulo segurando sobe o degrau alto');
 solt();
 // buffer: aperta pular 90 ms antes de tocar o chao
 reset(70,8); let ap=false, pulos0=J.montarEstado().eventos.filter(e=>e.tipo==='pulou').length;
 step(200,i=>{ if(!ap && !c.noChao && c.vy>0 && (208-(c.y+c.h))<c.vy*0.09){E.puloT=true;ap=true;} else if(ap) E.puloT=false; });
 ok(J.montarEstado().eventos.filter(e=>e.tipo==='pulou').length>pulos0 || J.montarEstado().eventos.slice(-5).some(e=>e.tipo==='pulou'),'buffer: pulo apertado antes de cair saiu');
 solt(); step(200);
 // troca
 J.trocar(); ok(J.atual===1,'trocou pra Rilley'); step(120);
 const e2=J.montarEstado(); ok(e2.jogador.personagem==='Rilley' && e2.npcs[0].personagem==='Chaz','estado mostra Rilley jogando');
 J.trocar(); step(30);
 // estado
 const e3=J.montarEstado();
 console.log(JSON.stringify(e3).slice(0,900));
 ok(e3.jaViu.some(v=>v.id==='rilley'),'jaViu tem o Rilley');
 // aleatorio 120 s
 let ruim=null; const M=J.mapa;
 for(let k=0;k<14400;k++){ if(k%30===0){E.dirT=Math.random()<.5;E.esqT=Math.random()<.3;E.puloT=Math.random()<.4;} if(k%2000===0) J.trocar(); J.atualizar(dt);
  for(const p of P){ if(!isFinite(p.x+p.y+p.vx+p.vy)) ruim='NaN';
   const x0=Math.floor((p.x+.01)/16),x1=Math.floor((p.x+p.w-.01)/16),y0=Math.floor((p.y+.01)/16),y1=Math.floor((p.y+p.h-.01)/16);
   for(let ty=Math.max(0,y0);ty<=Math.min(21,y1);ty++)for(let tx=x0;tx<=x1;tx++) if(tx<0||tx>=140||M[ty][tx]) ruim='dentro do bloco '+tx+','+ty+' '+p.id; }
  if(k%60===0){J.desenhar();J.montarEstado();} if(ruim) break; }
 ok(!ruim,'120 s aleatorios sem NaN nem entrar em bloco '+(ruim||''));
 console.log('maior x alcancado', Math.max(...P.map(p=>p.x)).toFixed(0));
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK');
},20);
