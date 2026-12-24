// Testes do mercado em 2D com 3D (sistemas/mercado3d*.js, dados/mercado3d.json) no jogo montado: as falas, o que da pra levar, o dinheiro, a loja que
// esvazia, os moveis, o que fica guardado. Uso: node testes/testar_mercado3d.js   Sem placa e com tela de mentira (as contas sao as mesmas).
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','saida','jogo.html'),'utf8'), code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{}, espera=ms=>new Promise(r=>setTimeout(r,ms)), errs=[], ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
const dadosDe=(w,h)=>{const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=16){d[i]=d[i+1]=d[i+2]=120;d[i+3]=255}return d};
const contexto=sem=>new Proxy({createImageData:sem?0:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:dadosDe(w,h)}),putImageData:noop,measureText:t=>({width:t.length*9})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
function abrir(guardado={},semTela) {   // uma pagina nova, com o que estava guardado no aparelho. semTela: sem canvas de verdade, as cutscenes em 3D nao rodam
 function el(id){const o={id,style:{},textContent:'',children:[],hidden:false,ouve:{},width:0,height:0,
  classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
  addEventListener(e,f){(o.ouve[e]=o.ouve[e]||[]).push(f)},getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,querySelector:()=>o.filho||(o.filho=el('filho')),querySelectorAll:()=>o.filhos||(o.filhos=[el('a'),el('b'),el('c')]),appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
  o.getContext=()=>o.ctx||(o.ctx=contexto(semTela));Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
 const S={els:{},quadros:[],relogio:0,tocou:[],janela:{},guardado};
 const s={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,Promise,Float32Array,Uint32Array,Uint8Array,Uint8ClampedArray,setTimeout,clearTimeout,clearInterval,setInterval:noop,localStorage:{getItem:k=>guardado[k]||null,setItem:(k,v)=>{guardado[k]=String(v)}},
  document:{getElementById:id=>S.els[id]||(S.els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({textContent:t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
  navigator:{},screen:{},performance:{now:()=>S.relogio},requestAnimationFrame:f=>{S.quadros.push(f);return S.quadros.length},cancelAnimationFrame:noop,
  Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
 s.window=s;s.innerWidth=915;s.innerHeight=412;s.devicePixelRatio=2.6;s.addEventListener=(e,f)=>(S.janela[e]=S.janela[e]||[]).push(f);s.removeEventListener=noop;s.aoSom=e=>S.tocou.push(e);
 vm.createContext(s);vm.runInContext(code,s);S.J=s.jogo;S.body=s.document.body;
 S.passo=async(n,ms=33)=>{for(let k=0;k<n;k++){S.relogio+=ms;const q=S.quadros;S.quadros=[];q.forEach(f=>f(S.relogio));await null;await null;await null}};
 return S;
}
(async()=>{
 const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'), cod=['sistemas/mercado3d.js','sistemas/mercado3d_lugar.js'].map(src).join('\n');
 const entra=async()=>{ const Q=abrir(); await espera(90); const J=Q.J; J.arvore.forca3d.sim=true; J.comecarHistoria('medio'); J.comecarCena('rua',true); J.pularCena(); Q.E=()=>J.jogo3d.E; Q.pal=()=>J.palco; Q.L=()=>J.palco.mercado3d; Q.info=()=>J.palco.info;
   for(let i=0;i<6000&&!(Q.E()&&Q.info());i++){Q.relogio+=1; await espera(0);} Q.pal().salta=400; Q.ate=async(q,max)=>{let n=0; for(;n<max&&!q();n++) await Q.passo(1); return n*0.033;};
   Q.va=async(x,z)=>{Q.E().lm.x=x; Q.E().lm.z=z; Q.E().lm.vel=0; await Q.passo(2);}; Q.aviso=()=>Q.pal().avisoAgora?Q.pal().avisoAgora.texto:null; Q.toca=async()=>{Q.pal().tocaAviso(); await Q.passo(22);}; Q.vaPro=async id=>Q.va(...J.jogo3d.ITENS_MERC[id].de); return Q; };
 const Q=await entra(), J=Q.J, CE=J.DADOS.cenas, A=J.arvore, falas=CE.mercado.passos.filter(p=>p.fala).map(p=>p.texto), IT=J.jogo3d.ITENS_MERC, compras=()=>JSON.stringify(Q.info().levou);

 // ---- o roteiro ----
 ok(J.cena.id==='mercado3d'&&A.caminho.nos.includes('mercado'),'da rua a historia entra no mercado em 3D ('+J.cena.id+')');
 ok(!/P\.(diz|legenda)\(/.test(cod)&&!/P\.fala\((?!f\.fala, f\.texto)/.test(cod)&&CE.mercado3d.passos.every(p=>!p.fala&&!p.rubrica),'nenhuma fala nova: todas saem da cena mercado');
 { const sons=[...cod.matchAll(/toca\('(\w+)'/g)].map(m=>m[1]).concat(CE.mercado3d.somAmbiente.map(a=>a.som||a.pontual)), mudos=sons.filter(s=>s!=='mochila'&&!(J.DADOS.sons[s]&&J.DADOS.sons[s].arquivos.length)); ok(sons.length>5&&!mudos.length,'todo som do mercado e gravacao que ja existe '+mudos); }
 { const ids=['caixa','repositor','dona','estudante','escritorio']; ok(ids.every(id=>J.DADOS.mundo.dados.moradores.some(m=>m.id===id)),'quem esta na loja ja existe no modo Mundo'); }
 // ---- ANTES ----
 ok(!Q.E().manda&&Q.info().parte==='arroz'&&A.caminho.nos.includes('arroz'),'comeca no preco do arroz, sem o jogador no controle'); await Q.ate(()=>Q.info().parte==='andar',1200);
 ok(Q.E().manda&&JSON.stringify(Q.pal().ditas)===JSON.stringify(falas.slice(0,1))&&Q.els.p3dinheiro.textContent==='R$ 28'&&!Q.els.p3compras.hidden,'uma fala, e o jogador assume com 28 reais na carteira');
 // ---- os moveis ----
 { let s0=11; const r=()=>(s0=s0*16807%2147483647)/2147483647, M=J.jogo3d.MOVEIS_MERC; let ruim=0, cam=0; await Q.va(5,9); for(let k=0;k<1600;k++){ if(k%25===0){const q=r()*6.28; Q.E().stick=[Math.cos(q),Math.sin(q)]; Q.E().yawA=r()*6.28; if(k%200===0) J.jogo3d.visaoJogo3d(); if(k%400===0){const p=[[1.8,8],[5,9],[8.2,8],[11,9]][k/400]; Q.E().lm.x=p[0]; Q.E().lm.z=p[1];}}
     if(Q.info().parte!=='andar') break; if(Q.E().lm.z>12) Q.E().lm.z=8; await Q.passo(1); const l=Q.E().lm; for(const n in M){const c=M[n]; if(l.x>c[0]-0.1&&l.x<c[2]+0.1&&l.z>c[1]-0.1&&l.z<c[3]+0.1) ruim++;} const c=Q.pal().cam; if(![c.x,c.y,c.z].every(Number.isFinite)||c.y<0.4) cam++; } Q.E().stick=[0,0]; ok(!ruim&&!cam&&Q.info().parte==='andar','passeio sorteado nas duas visoes: nao atravessa gondola nenhuma ('+ruim+', '+cam+')'); }
 { const M=Object.values(J.jogo3d.MOVEIS_MERC), preso=Object.entries(IT).filter(([,i])=>M.some(c=>i.de[0]>c[0]-0.2&&i.de[0]<c[2]+0.2&&i.de[1]>c[1]-0.2&&i.de[1]<c[3]+0.2)).map(q=>q[0]); ok(!preso.length,'da pra chegar em tudo que se vende '+preso); }

 // ---- a loja esvazia sozinha: quem demora perde ----
 await Q.va(8.2,8); Q.info().tempo=49; await Q.ate(()=>Q.L().estoque.pilha===0,900); ok(Q.L().estoque.pilha===0&&Q.L().estoque.curativo===1,'a estudante leva a ultima pilha'); await Q.vaPro('pilha'); await Q.passo(4);
 { const a=Q.aviso(); ok(a==='Acabou'||a==='Pegar chocolate R$ 6','no gancho vazio: '+a); }
 await Q.va(8.2,8); Q.info().tempo=84; await Q.ate(()=>Q.L().estoque.curativo===0,900); ok(Q.L().estoque.curativo===0,'e o do escritorio leva o ultimo curativo'); await Q.vaPro('curativo'); await Q.passo(4); ok(Q.aviso()==='Acabou','a prateleira diz que acabou ('+Q.aviso()+')'); await Q.toca(); ok(compras()==='[]','e nao da pra pegar o que acabou');
 Q.L().estoque.curativo=1; await Q.passo(3);
 // ---- pegar, devolver, trocar ----
 ok(Q.aviso()==='Pegar curativo R$ 7','o aviso diz o que e e quanto custa'); await Q.toca(); ok(compras()==='["curativo"]'&&Q.els.p3dinheiro.textContent==='R$ 21'&&Q.L().estoque.curativo===0,'pega: sai da prateleira e do dinheiro'); ok(Q.aviso()==='Devolver curativo','e da pra devolver'); await Q.toca(); ok(compras()==='[]'&&Q.els.p3dinheiro.textContent==='R$ 28'&&Q.L().estoque.curativo===1,'devolvido, tudo volta'); await Q.toca();
 await Q.vaPro('fita'); await Q.passo(4); await Q.toca(); ok(compras()==='["curativo","fita"]'&&Q.els.p3dinheiro.textContent==='R$ 12','dois itens, e ainda sobra pro refri');
 { const p=Object.values(IT).map(i=>i.preco).sort((a,b)=>b-a); ok(p[0]+p[1]+10<=28,'os dois mais caros e o refri cabem na carteira ('+(p[0]+p[1]+10)+')'); }
 // ---- o pao, a conversa, o refri ----
 await Q.va(9.7,5.0); await Q.passo(4); ok(Q.aviso()==='Olhar o pão','o cesto de pao da pra olhar'); await Q.toca(); await Q.ate(()=>Q.info().parte==='andar',400); ok(A.caminho.nos.includes('paoMercado')&&Q.els.p3compras.hidden===false,'olhou: a caixa do pao abre na arvore');
 await Q.va(8.2,12.6); await Q.ate(()=>Q.info().parte==='conversa',60); ok(!Q.E().manda&&Q.els.p3compras.hidden,'no fundo da loja alguem fala alto'); const T0=Q.pal().T; A.abrir(); await Q.passo(25); ok(Q.pal().T===T0,'a arvore pausa no meio da conversa'); A.fechar(); await Q.ate(()=>Q.info().parte==='andar',1500);
 ok(JSON.stringify(Q.pal().ditas)===JSON.stringify(falas.slice(0,3)),'as falas do urso e do panda, palavra por palavra'); await Q.vaPro('agua'); await Q.passo(4); ok(Q.aviso()==='Trocar curativo por água','o terceiro so entra no lugar do primeiro ('+Q.aviso()+')'); await Q.toca(); ok(compras()==='["fita","agua"]'&&Q.L().estoque.curativo===1,'trocou, e o curativo voltou pra prateleira'); await Q.va(7.2,14.5); await Q.passo(4); ok(Q.aviso()==='Pegar o refri R$ 10','so depois delas o refri'); await Q.toca(); await Q.ate(()=>Q.info().refri&&Q.info().parte==='andar',1500); ok(JSON.stringify(Q.pal().ditas)===JSON.stringify(falas)&&Q.els.p3dinheiro.textContent==='R$ 5','todas as falas, e o dinheiro bate: '+Q.els.p3dinheiro.textContent);
 // ---- o caixa ----
 await Q.va(4.7,3.4); await Q.passo(4); ok(Q.aviso()==='Pagar R$ 23','o caixa cobra a conta certa ('+Q.aviso()+')'); await Q.toca(); await Q.ate(()=>J.cena.id!=='mercado3d',2500); ok(J.cena.id==='bloco'&&JSON.stringify(J.historia.compras)==='["fita","agua"]','pagou, saiu, e o que ele leva fica guardado '+JSON.stringify(J.historia.compras));
 ok(!Q.pal().ativo&&!Q.body.classList.contains('jogo3d')&&Q.els.p3.hidden&&Q.els.p3compras.hidden&&A.caminho.nos.slice(-4).join()==='mercado,arroz,paoMercado,bloco','nada da loja fica pra tras: '+A.caminho.nos.slice(-4));
 // ---- o save ----
 { const L=e=>{const r=J.limparSalvo({v:1,historia:{quando:5,cena:'carro8',dif:'medio',estado:{historia:e,relacoes:{}}},arvore:null}); return JSON.stringify(r.historia.estado.historia.compras);}; ok(L({compras:['fita','agua']})==='["fita","agua"]'&&L({})==='null'&&L({compras:['<b>','__proto__','pilha',7]})==='["pilha"]'&&L({compras:Object.keys(IT)})!==undefined&&JSON.parse(L({compras:Object.keys(IT)})).length===2&&L({compras:'fita'})==='null','o save guarda so o que existe, no maximo dois, e o antigo fica sem nada'); }
 J.comecarHistoria('medio'); ok(J.historia.compras===null,'jogo novo comeca sem compras');
 // ---- pular, e perder a placa de video ----
 { const q=await entra(), j=q.J; await q.passo(20); j.pularCena(); ok(j.cena.id==='bloco'&&!q.pal().ativo&&!q.body.classList.contains('jogo3d')&&j.historia.compras===null,'pular vai pro bloco sem deixar nada, e sem compras inventadas'); }
 { const q=abrir({},true); await espera(90); const j=q.J; j.arvore.forca3d.sim=true; j.comecarHistoria('medio'); j.comecarCena('rua',true); j.pularCena(); await espera(60); ok(j.cena.id==='mercado'&&j.arvore.NOS.mercado.sem3d,'sem tela pra 3D, o mesmo trecho roda em 2D ('+j.cena.id+')'); let ditas=[]; for(let n=0;n<60*400&&j.cena.id==='mercado';n++){ if(j.dialogo.ativo){ if(ditas.slice(-1)[0]!==j.dialogo.texto) ditas.push(j.dialogo.texto); if(j.dialogo.mostrado>=j.dialogo.texto.length) j.avancarFala(); } j.ent.dirT=true; j.atualizar(1/60); } ok(j.cena.id==='bloco'&&falas.every(f=>ditas.includes(f)),'e chega no bloco com as mesmas falas'); }
 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
