// Testes da historia em capitulos (dados/capitulos.json, sistemas/capitulo.js, motor/arvore.js) e da rua em 2D com 3D (sistemas/rua3d*.js) no jogo
// montado. Uso: node testes/testar_capitulos.js   Roda com o laco de verdade, sem placa de video e com tela de mentira (as contas sao as mesmas).
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','saida','jogo.html'),'utf8'), code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{}, espera=ms=>new Promise(r=>setTimeout(r,ms)), errs=[], ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
const dadosDe=(w,h)=>{const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=16){d[i]=d[i+1]=d[i+2]=120;d[i+3]=255}return d};
const contexto=sem=>new Proxy({createImageData:sem?0:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:dadosDe(w,h)}),putImageData:noop,measureText:t=>({width:t.length*9})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
function abrir(guardado={},semTela) {   // uma pagina nova, com o que estava guardado no aparelho. semTela: sem canvas de verdade, as cutscenes em 3D nao rodam
 function el(id){const o={id,style:{},textContent:'',children:[],hidden:false,ouve:{},width:0,height:0,
  classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
  addEventListener(e,f){(o.ouve[e]=o.ouve[e]||[]).push(f)},getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,querySelector:()=>o.filho||(o.filho=el('filho')),appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
  o.getContext=()=>o.ctx||(o.ctx=contexto(semTela));Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
 const S={els:{},quadros:[],relogio:0,tocou:[],janela:{},guardado};
 const s={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,Promise,Float32Array,Uint32Array,Uint8Array,Uint8ClampedArray,setTimeout,clearInterval,setInterval:noop,localStorage:{getItem:k=>guardado[k]||null,setItem:(k,v)=>{guardado[k]=String(v)}},
  document:{getElementById:id=>S.els[id]||(S.els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({textContent:t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
  navigator:{},screen:{},performance:{now:()=>S.relogio},requestAnimationFrame:f=>{S.quadros.push(f);return S.quadros.length},cancelAnimationFrame:noop,
  Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
 s.window=s;s.innerWidth=915;s.innerHeight=412;s.devicePixelRatio=2.6;s.addEventListener=(e,f)=>(S.janela[e]=S.janela[e]||[]).push(f);s.removeEventListener=noop;s.aoSom=e=>S.tocou.push(e);
 vm.createContext(s);vm.runInContext(code,s);S.J=s.jogo;S.body=s.document.body;
 S.passo=async(n,ms=33)=>{for(let k=0;k<n;k++){S.relogio+=ms;const q=S.quadros;S.quadros=[];q.forEach(f=>f(S.relogio));await null;await null;await null}};
 return S;
}
(async()=>{
 let P=abrir(); await espera(90); let J=P.J, A=J.arvore; const CE=J.DADOS.cenas, CAP=J.DADOS.capitulos, NOS=A.NOS, todos=Object.values(NOS), dt=1/60;

 // ---- a arvore, nos dados ----
 ok(CAP[0].nos[0].cena==='origem'&&J.ORDEM_HISTORIA.every(id=>A.NO_DA_CENA[id]),'o primeiro no e o "Como aconteceu", e toda cena da historia tem um no');
 const ids=CAP.flatMap(c=>c.nos.map(n=>n.id)); ok(new Set(ids).size===ids.length&&todos.every(n=>[...(n.prox||[]),...(n.liga||[]),...(n.causa?[n.causa]:[]),...(n.opcoes||[]).flatMap(o=>o.prox||[])].every(k=>NOS[k])),'todo no citado existe, sem repetir ('+ids.length+' nos)');
 ok(todos.every(n=>['cena','jogo','escolha'].includes(n.tipo)&&['antes','durante','depois'].includes(n.fase)&&n.nome&&(n.falta||[n.cena,n.dentro].filter(Boolean).every(c=>CE[c]&&CE[c].passos))&&(n.cena||n.dentro||n.falta)),'cada no tem tipo, fase, nome e uma cena que existe');
 const seg=n=>n.dia*1440+(+n.hora.slice(0,2))*60+(+n.hora.slice(3)); ok(todos.every(n=>Number.isInteger(n.dia)&&/^\d\d:\d\d$/.test(n.hora))&&todos.every(n=>(n.prox||[]).every(k=>seg(NOS[k])>=seg(n))),'cada no tem dia e hora, e o relogio nunca anda pra tras');
 ok(todos.every(n=>!n.causa||seg(NOS[n.causa])<seg(n)),'a causa vem sempre antes da consequencia'); const fio=[]; for(let n=NOS.alerta;n;n=NOS[n.causa]) fio.unshift(n.id); ok(fio.join()==='mosca,pao,rua,jornal,alerta'&&todos.filter(n=>n.surto).length>=7,'o fio do surto: '+fio.join(' > '));
 ok(CE.rua.rua.hora==='18:00'&&NOS.rua.hora==='18:00'&&NOS.rua.certa&&/id="alertaHora">21:47</.test(html)&&NOS.alerta.hora==='21:47'&&NOS.alerta.certa,'a rua e as 18:00 e o alerta as 21:47, como no jogo');
 for(const c of CAP){ const f=['antes','durante','depois'], col=f.map(q=>c.nos.filter(n=>n.fase===q).map(n=>n.col)); ok(c.nos.every(n=>c.nos.every(m=>m===n||m.col!==n.col||m.lin!==n.lin))&&col.every((l,i)=>!i||!l.length||!col[i-1].length||Math.min(...l)>Math.max(...col[i-1])),'capitulo "'+c.nome+'": nenhuma caixa em cima da outra, e antes / durante / depois em faixas separadas'); }
 // todo corte do roteiro leva a um no que a arvore preve
 const fora=[]; for(const n of todos) if(n.cena) for(const p of CE[n.cena].passos) if(p.acao==='corte'&&!A.nosSeguintes(n).includes(A.NO_DA_CENA[p.para])) fora.push(n.cena+'>'+p.para); ok(!fora.length,'todo corte das cenas segue a arvore '+fora);
 ok(CAP.every((c,i)=>c.pontos.every(p=>J.ORDEM_HISTORIA.includes(p)&&c.cenas.includes(p))&&c.pontos[0]===c.cenas[0]),'cada capitulo grava no comeco dele');

 // ---- jogar: um robo passa pela historia, e a arvore vai abrindo ----
 function robo(op,ate){ const vistas=[]; let fim=0; for(let k=0;k<60*60*40;k++){ const c=J.cena; if(A.aberta){ vistas.push({cap:A.aberta.cap,ver:A.ver(A.aberta.cap)}); A.fechar(); if(ate==='cap') return vistas; continue; } if(!c.ativa||c.fim||c.id===ate) break;
   const d=J.dialogo,joga=!d.ativo&&c.esperando&&c.esperando.tipo==='jogavel',K=c.c7||{}; if(d.escolha){ if(d.t>0.6) J.escolher(op[d.escolha]||0); } else if(d.ativo&&d.mostrado>=d.texto.length) J.avancarFala(); if(c.luta&&c.luta.ativa&&k%6===0) J.atirarNaLuta(); if(c.c6&&c.c6.decidindo&&c.tPasso>0.5) J.decidirEscada(op.escada||'tempo');
   const t=K.acao&&K.acao.texto; if(joga&&c.id==='avenida7'&&t==='Empurrar') J.fazerAcaoCena(); const dir=!joga?0:c.c6&&c.c6.juntar?Math.sign(c.c6.juntar.x-c.atores.lm.x):1; J.ent.dirT=dir>0; J.ent.esqT=dir<0; if(c.or) c.or.t+=0.2; J.atualizar(dt); } J.ent.dirT=J.ent.esqT=false; return vistas; }
 J.comecarHistoria('medio'); let V=A.ver(0); ok(V.nos[0].visto&&V.nos.slice(1).every(q=>!q.visto&&q.nome==='???'&&!q.hora),'no comeco so a primeira caixa tem nome; o resto e ???');
 robo({},'rua'); V=A.ver(0); const N=(v,id)=>v.nos.find(q=>q.id===id); ok(['mosca','pao','elevador','onibus','apartamento','rua'].every(id=>N(V,id).passou)&&N(V,'pao').nome==='O pão da padaria'&&!N(V,'mercado').visto&&N(V,'rua').agora,'a caixa abre quando a cena comeca, e a do pao quando a fila da padaria aparece');
 ok(V.fios.map(f=>f.de+'>'+f.ate).join()==='mosca>pao,pao>rua','o fio da causa so liga o que ja foi visto'); const antes=J.cena.t; P.J.arvore.abrir(); await P.passo(20); ok(A.aberta&&!A.aberta.fim&&J.cena.t===antes&&P.els.avFechar.textContent==='Voltar','abrir no meio pausa a historia'); P.els.avFechar.ouve.click[0]({preventDefault:noop}); await P.passo(20); ok(!A.aberta&&J.cena.t>antes&&J.cena.id==='rua','"Voltar" segue de onde estava');
 const fim=robo({arma1:0,arma2:1,fugirOuBarrar:1,escada:'abaixar'},'cap')[0]; if(!fim) console.log('parou em',J.cena.id,'passo',J.cena.i+1,J.cena.esperando,J.dialogo.ativo,J.cena.t); ok(fim&&fim.cap===0&&fim.ver.nos.find(q=>q.agora).id==='avenida','no fim do capitulo 1 a arvore aparece sozinha'); V=fim.ver;
 ok(V.nos.filter(q=>!q.passou).map(q=>q.id).join()==='arroz,paoMercado,duto,corredor,fogueira','so ficou trancado o que nao aconteceu: '+V.nos.filter(q=>!q.passou).map(q=>q.id));
 const op=id=>N(V,id).opcoes.map(o=>(o.tomada?'*':'')+o.nome).join('|'); ok(op('arma1')==='*Pegou a arma|???'&&op('arma2')==='???|*Sem arma'&&op('depoisDaLuta')==='*Fugiram|???'&&op('urso')==='*Abaixou a arma|???|???','as escolhas mostram so o caminho tomado');
 const rel=JSON.stringify(N(V,'porta').pontos); ok(rel==='{"frankie+rilley":1}'&&N(V,'arma1').pontos['frankie+lm']===-1&&N(V,'arma1').pontos['lm+rilley']===1&&N(V,'urso').soma!==0,'os pontos de amizade ficam na caixa onde mudaram');
 { const soma={}; for(const id in A.caminho.pontos) for(const k in A.caminho.pontos[id]) soma[k]=(soma[k]||0)+A.caminho.pontos[id][k]; ok(Object.keys(J.relacoes).every(k=>J.relacoes[k].amizade===5+(soma[k]||0)),'e a soma das caixas bate com a amizade de cada par'); }
 ok(J.cena.id==='carro8','"Continuar" abre o capitulo 2'); let g=JSON.parse(P.guardado.chazRileySalvo); ok(g.historia.cena==='carro8'&&g.historia.caminho.nos.length===A.caminho.nos.length&&g.arvore.vistos.includes('avenida')&&P.els.continuarOnde.textContent==='Cap. 2 · Médio','grava no comeco do capitulo 2, com o caminho');

 // ---- fechar e abrir: continuar ----
 { const Q=abrir(Object.assign({},P.guardado)); await espera(90); ok(Q.J.continuarHistoria()&&Q.J.cena.id==='carro8'&&Q.J.arvore.caminho.escolhas.escada==='abaixar'&&Q.J.arvore.ver(0).nos.filter(q=>q.passou).length===V.nos.filter(q=>q.passou).length,'Continuar volta com a arvore como estava');
   Q.J.comecarHistoria('facil'); const v=Q.J.arvore.ver(0); ok(N(v,'alerta').visto&&!N(v,'alerta').passou&&N(v,'mosca').passou&&!N(v,'arma1').opcoes.some(o=>o.tomada),'jogo novo: o que ja foi visto continua com nome, mas o caminho recomeca'); }
 // ---- save de antes da arvore ----
 const velho=(cena,estado={})=>({chazRileySalvo:JSON.stringify({v:1,historia:{quando:5,cena,dif:'medio',estado:{historia:estado,relacoes:{'chaz+lm':{amizade:7}}}},chefes:null})});
 for(const [cena,est,tem,nao] of [['elevador',{},['mosca','pao','elevador'],['onibus']],['apartamento5',{},['rua','jornal','alerta'],['arma1','luta']],['carro7',{urso:'morto'},['arma1','luta','escada','garagem','carro'],['duto','avenida']],['cinema9',{urso:'vivo',foto:'jogar',frentista:'puxou'},['avenida','foto','telhado','fotoChao','casa'],['fotoTurma','sitio','fogueira']]]){
  const Q=abrir(velho(cena,est)); await espera(70); const j=Q.J, certo=!Q.els.btContinuar.hidden&&j.continuarHistoria()&&j.cena.id===cena, c=j.arvore.caminho; ok(certo&&j.relacoes['chaz+lm'].amizade===7&&tem.every(k=>c.nos.includes(k))&&!nao.some(k=>c.nos.includes(k)),'save antigo em '+cena+': continua, e a arvore mostra por onde passou ('+c.nos.length+' caixas; '+JSON.stringify(c.escolhas)+')');
 }
 { const L=J.limparSalvo({v:1,historia:{quando:5,cena:'carro7',dif:'medio',caminho:{nos:['mosca','<b>','__proto__','carro'],escolhas:{escada:'<i>',arma1:'pegar',x:1},pontos:{mosca:{'chaz+lm':99,'a+b':1},carro:{'chaz+lm':-2}}},estado:{}},arvore:{quando:3,vistos:['mosca','mosca','constructor',7]}}); ok(L.historia.caminho.nos.join()==='mosca,carro'&&JSON.stringify(L.historia.caminho.escolhas)==='{"arma1":"pegar"}'&&JSON.stringify(L.historia.caminho.pontos)==='{"carro":{"chaz+lm":-2}}'&&L.arvore.vistos.join()==='mosca','o que vem estragado no save nao entra na arvore'); }

 // ---- pular cena nao abre buraco ----
 P=abrir({},true); await espera(90); J=P.J; const A2=J.arvore; J.comecarHistoria('medio'); const pulos=[]; for(let i=0;i<40&&J.cena.ativa;i++){ if(!A2.aberta) pulos.push(J.cena.id); J.pularCena(); } ok(pulos.join().startsWith('origem,elevador,onibus,apartamento,rua,mercado,bloco')&&pulos.includes('carro8')&&pulos.slice(-1)[0]==='sitio6'&&A2.caminho.nos.includes('pao')&&A2.caminho.nos.includes('luta'),'pular segue a mesma arvore ate o fim');
 J.comecarTeste(); ok(!J.naHistoria&&!P.body.classList.contains('naArvore'),'fora da historia nada disso vale'); J.comecarCena('rua'); ok(J.cena.id==='rua','o botao "Cena 2" da fase de teste continua abrindo a rua 2D'); J.sairDaCena(false);
 /*RUA3D*/
 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
