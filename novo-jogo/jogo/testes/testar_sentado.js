// Testes do ator SENTADO (sistemas/sentado.js) no jogo montado (saida/jogo.html). Uso: node testes/testar_sentado.js
// Parte 1 (sempre roda, sem navegador: DOM de mentira + vm, como o testar.js): numeros e geometria da montagem (um canvas de mentira
//   grava o que a montagem desenha), assento de cada cenario, pulo que termina sentado e "desenhar sentado" sem excecao em cada cenario
//   de apartamento e no onibus, com Chaz, Rilley, LM, Frankie e os NPCs.
// Parte 2 (so se o Playwright estiver instalado; senao avisa e pula): pixels de verdade num Chromium: o tronco e a cabeca sentados sao os
//   mesmos pixels do quadro de pe, as pernas passam da frente do tronco, o pe aparece embaixo e o rabo mudou de lugar.
const fs=require('fs'),vm=require('vm'),path=require('path');
const arquivoJogo=path.join(__dirname,'..','saida','jogo.html');
const html=fs.readFileSync(arquivoJogo,'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const ctxProxy=()=>new Proxy({}, {get:(t,k)=>k in t?t[k]:noop, set:(t,k,v)=>{t[k]=v;return true}});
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
sandbox.aoSom=noop;
vm.createContext(sandbox);
vm.runInContext(code,sandbox);

const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
const QUEM=['chaz','rilley','lm','frankie'];   // personagens; os NPCs (urso, onca, panda) sentam na fila do onibus

// canvas de mentira que grava tudo que a montagem desenha
function gravador(){
  const calls=[]; const g=new Proxy({}, {get:(t,k)=>k in t?t[k]:(...a)=>{calls.push([k,...a]); if(k==='fillRect') calls[calls.length-1].cor=t.fillStyle;}, set:(t,k,v)=>{t[k]=v;return true}});
  return {calls, cv:{width:84,height:96,getContext:()=>g}};
}

setTimeout(()=>{
 const J=sandbox.jogo, S=J.sentado, M=J.mov, D=J.DADOS.personagens;
 const QL=D.quadro.largura, QA=D.quadro.altura;
 const step=(n)=>{for(let i=0;i<n;i++)J.atualizar(1/120);};
 const def=id=>(D.soEmCena&&D.soEmCena[id])||D.jogaveis[id]||{};

 // ---- dados: assento por cenario e numeros do sentado ----
 ok(D.sentado&&D.sentado.assento&&D.sentado.assento.apartamento>0&&D.sentado.assento.onibus>0,'dados/personagens.json tem a altura do assento do apartamento e do onibus');
 // pe no chao: sentado em qualquer movel, ninguem fica com o pe no ar (o LM reclamou do personagem "voando" no sofa)
 for(const cen of ['apartamento','onibus']) for(const id of QUEM){
   const P=S.params(id), at={id,sprite:id,x:150,olha:1,sentado:true,pulo:0,assento:J.DADOS.personagens.sentado.assento[cen]};
   const E=S.estado(at,{quadrosParado:8},1,P,null);
   ok(E.pe>=0&&E.pe<=1,id+' ('+cen+'): o pe encosta no chao (folga '+E.pe+' px, canela +'+E.ext+')');
 }
 ok(typeof S==='object'&&S.params&&S.montar,'window.jogo.sentado existe (pra teste e pra IA)');
 J.comecarCena('apartamento3'); step(5);
 ok(S.alturaAssento({})===D.sentado.assento.apartamento,'assento do apartamento: '+S.alturaAssento({}));
 J.sairDaCena(false); J.comecarCena('onibus'); step(5);
 ok(S.alturaAssento({})===D.sentado.assento.onibus,'assento do onibus: '+S.alturaAssento({}));
 ok(S.alturaAssento({assento:33})===33,'o ator pode ter assento proprio');
 J.sairDaCena(false); J.comecarCena('apartamento3'); step(5);

 // ---- geometria da montagem (de frente e espelhado), pra cada um ----
 const A0={px0:15,px1:33,cx:26,fim:62,cores:{contorno:'rgb(0,0,0)',corpo:'rgb(10,10,200)',claro:'rgb(30,30,220)',sombra:'rgb(5,5,120)',fundo:'rgb(3,3,90)'}};
 for(const id of [...QUEM,'urso','onca','panda']){
   for(const olha of [1,-1]){
     const P=S.params(id), H=P.quadril, Hc=P.cabeca, pad=S.PAD;
     const at={id,sprite:id,x:150,olha};
     const E=S.estado(at,{quadrosParado:16},1,P,A0);
     const g=gravador();
     S.montar(g.cv,{},3,olha,P,A0,E);
     const im=g.calls.filter(c=>c[0]==='drawImage'), fr=g.calls.filter(c=>c[0]==='fillRect');
     const nm=id+(olha>0?' (direita)':' (esquerda)'), falhas=[], total=[0]; const ok=(c,m)=>{ total[0]++; if(!c) falhas.push(m); };   // um resumo por personagem e lado
     // cabeca e tronco: o quadro de pe inteiro (todas as colunas) ate o quadril, sem andar de lado
     const cab=im.find(c=>c[3]===0&&c[5]===Hc&&c[6]===pad), tro=im.find(c=>c[3]===Hc&&c[5]===H-Hc);
     ok(!!cab&&cab[2]===3*QL&&cab[4]===QL,nm+': a cabeca e do quadro de pe (linhas 0 a '+Hc+', largura inteira)');
     ok(!!tro&&tro[2]===3*QL&&tro[4]===QL&&tro[6]===pad,nm+': o tronco e o do quadro de pe, ate o quadril (linha '+H+'), no mesmo x');
     // duas pernas: a de perto (cor da perna) e a de longe (cor da sombra), dobradas pra frente, com joelho, canela e pe
     const doCanvas=c=>({x0:olha>0?c[1]-pad:pad+QL-c[1]-c[3], w:c[3], y:c[2]-pad});   // x sempre como se olhasse pra direita
     const perto=fr.filter(c=>c.cor===A0.cores.corpo).map(doCanvas), longe=fr.filter(c=>c.cor===A0.cores.fundo).map(doCanvas);
     const f=l=>Math.max(...l.map(r=>r.x0+r.w)), t=l=>Math.min(...l.map(r=>r.x0));
     ok(perto.length>10&&longe.length>0,nm+': as duas pernas sao desenhadas');
     ok(perto.length>10&&f(perto)>A0.cx+8,nm+': a coxa passa da frente do tronco (dobrada pra frente)');
     const alto=H-P.coxaAlta-(E.sobe||0), canela=perto.filter(r=>r.y===alto+10), pe=perto.filter(r=>r.y===alto+13+E.ext), coxa=perto.filter(r=>r.y===alto+4);
     ok(canela.length&&coxa.length&&t(canela)>t(coxa)+5&&canela[0].w<coxa[0].w/2,nm+': a canela e fina e desce do joelho, nao do quadril (nao e um bloco)');
     ok(pe.length&&f(pe)>f(canela),nm+': o pe aponta pra frente');
     // rabo
     if(P.cauda){
       const c=P.cauda, w=c[1]-c[0]+1, vira=!!P.rabo.vira;
       const rabo=im.find(x=>x[3]===c[2]&&x[4]===w&&x[5]===c[3]-c[2]+1);
       ok(!!rabo,nm+': o rabo e redesenhado do mesmo pedaco do quadro');
       const flip=g.calls.some(x=>x[0]==='setTransform'&&x[4]===-1||x[0]==='setTransform'&&x[3]===-1);
       ok(vira?flip:rabo[7]===pad+c[2]+P.rabo.desce,nm+(vira?': o rabo cai de cabeca pra baixo (preso no quadril)':': o rabo desce em cima do assento'));
     }
     if(falhas.length) falhas.forEach(m=>{ console.log('FALHA '+m); errs.push(m); });
     else console.log('OK  '+nm+': montagem certa ('+total[0]+' conferencias: cabeca e tronco do quadro de pe, duas pernas dobradas com pe pra frente, rabo '+(P.cauda?(P.rabo.vira?'de cabeca pra baixo':'mais baixo'):'-')+')');
   }
 }

 // ---- sentado: o quadro sobe pro quadril cair em cima do assento (o contrario do "afunda 9 px" de antes) ----
 for(const id of QUEM){
   const P=S.params(id), at={id,sprite:id,x:150,olha:1,sentado:true,pulo:0};
   const aj=S.ajusteSentado(at,{},1);
   const esperado=-(S.alturaAssento(at)-P.afunda-(62-P.quadril));
   ok(aj===esperado&&aj<0,id+': sentado, o quadro sobe '+(-aj)+' px (o quadril cai em cima da almofada, nao afunda)');
   at.sentado=false; const aj0=S.ajusteSentado(at,{},1);
   ok(!S.poseSentada(at)&&aj0<=0&&aj0>=esperado,id+': ao levantar o sprite de pe desce suave (sem tranco): '+aj0.toFixed(1)+' -> 0');
   J.cena.t+=0.1; const aj1=S.ajusteSentado(at,{},1); J.cena.t+=0.2;
   ok(aj1>aj0&&S.ajusteSentado(at,{},1)===0,id+': em pe de novo fica como sempre (ajuste 0 em 0,16 s)');
   // sentar sem pulo (onibus): comeca no chao e sobe ate o assento em 0,16 s
   const sc={id,sprite:id,x:150,olha:1,sentado:false,pulo:0}; S.ajusteSentado(sc,{},1); sc.sentado=true;
   const s0=S.ajusteSentado(sc,{},1); J.cena.t+=0.08; const s1=S.ajusteSentado(sc,{},1); J.cena.t+=0.2; const s2=S.ajusteSentado(sc,{},1);
   ok(s0>=s1&&s1>=s2&&s2===esperado&&s0>esperado/2,id+': sentar sem pulo sobe aos poucos ate o assento: '+s0.toFixed(1)+' -> '+s1.toFixed(1)+' -> '+s2);
 }
 ok(!S.poseSentada({silhueta:true,sentado:true})&&S.ajusteSentado({silhueta:true,sentado:true},{},1)===0,'o motorista (silhueta) continua no desenho antigo');
 ok(!S.poseSentada({sentado:true,oculto:true}),'ator oculto nao desenha sentado');

 // ---- o pulo do LM no sofa termina na pose nova sem salto ----
 const lm={id:'lm',sprite:'lm',x:146,olha:-1,sentado:false,pulo:0,puloSeg:0.5,puloAlt:11,puloSentar:true};
 const aju=u=>{lm.pulo=0.5*(1-u); return S.ajusteSentado(lm,{},1);};
 const aSent=S.ajusteSentado({id:'lm',sprite:'lm',sentado:true,pulo:0},{},1);
 lm.pulo=0.5*(1-0.45); ok(!S.poseSentada(lm),'no comeco do pulo (45%) ainda e de pe');
 lm.pulo=0.5*(1-0.55); ok(S.poseSentada(lm),'na descida (55%) ja cai com as pernas dobradas');
 ok(aju(0)===0,'o pulo comeca do chao (ajuste 0)');
 ok(aju(0.999)===aSent||Math.abs(aju(0.999)-aSent)<=0.05,'no fim do pulo o quadro ja esta onde fica sentado (sem salto no pouso): '+aju(0.999).toFixed(2)+' = '+aSent);
 let mono=true,ant=0; for(let i=0;i<=20;i++){const v=aju(Math.min(i/20,0.999)); if(v>ant+1e-9) mono=false; ant=v;}   // (em 100% o pulo acaba e cena.js liga sentado de vez)
 ok(mono,'a subida do chao pro assento e continua (so sobe, sem tranco)');
 ok(Math.abs(aju(0.5)-aju(0.4999))<0.6,'na hora que a pose troca (50%) o quadril nao pula: '+aju(0.4999).toFixed(2)+' -> '+aju(0.5).toFixed(2));

 // ---- desenhar sentado em cada cenario, sem excecao ----
 const cenarios=[['apartamento',['chaz','rilley']],['apartamento2',['rilley','lm','chaz']],['apartamento3',['rilley','lm','chaz']]];
 for(const [id,atores] of cenarios){
   J.sairDaCena(false); J.comecarCena(id); step(20);
   const c=J.cena; c.esperando={tipo:'nada'};
   let erro=null;
   try{
     for(const quem of [...QUEM]){
       let a=c.atores[quem];
       if(!a){ const base=c.atores[atores[0]]; a=c.atores[quem]=Object.assign({},base,{id:quem,sprite:quem,viv:undefined}); }
       Object.assign(a,{x:150,sentado:true,oculto:false,anim:'parado',alvoX:null,dy:0});
       for(const olha of [1,-1]){ a.olha=olha; for(const t of [0,0.4,1.1]){ a.tParado=t; J.desenhar(); } }
       a.emocao='feliz'; J.desenhar();
     }
     step(30); J.desenhar(); JSON.stringify(J.montarEstado());
   }catch(e){ erro=e; }
   ok(!erro,'cenario '+id+': desenha Chaz, Rilley, LM e Frankie sentados (de frente e espelhado) sem excecao'+(erro?' -> '+erro.stack:''));
   ok(QUEM.every(q=>c.atores[q].sent&&c.atores[q].sentEstado),'cenario '+id+': todos montaram a pose sentada ('+QUEM.map(q=>q+(c.atores[q].sentEstado?'':'?')).join(' ')+')');
   const est=J.montarEstado();
   ok(JSON.stringify(est).includes('sentado'),'cenario '+id+': o estado pra IA diz "sentado"');
 }
 // onibus: LM e a fila sentados (NPCs com sprite de um quadro so), motorista silhueta
 J.sairDaCena(false); J.comecarCena('onibus'); step(20);
 {
   const c=J.cena; c.esperando={tipo:'nada'}; c.vista='dentro'; c.vistaAntes='dentro'; c.misturaVista=1;
   let erro=null;
   try{
     const pos={lm:190,fila1:298,fila2:262,fila3:226};
     for(const k in pos){ Object.assign(c.atores[k],{x:pos[k],sentado:true,oculto:false,olha:-1,dy:0,alvoX:null,anim:'parado'}); }
     for(let i=0;i<4;i++){ step(15); J.desenhar(); }
     c.atores.lm.olha=1; J.desenhar();
     c.vista='fora'; J.desenhar(); c.vista='janela'; J.desenhar(); c.vista='reflexo'; J.desenhar();
   }catch(e){ erro=e; }
   ok(!erro,'onibus: LM, urso, onca e panda sentados (e o motorista silhueta) desenham sem excecao'+(erro?' -> '+erro.stack:''));
   ok(['lm','fila1','fila2','fila3'].every(k=>c.atores[k].sent),'onibus: os 4 montaram a pose sentada (inclusive os NPCs urso, onca e panda)');
 }
 // a Parte 3 inteira de novo: o LM pula e senta de verdade, e a cena roda sem erro desenhando sentado
 J.sairDaCena(false); J.comecarCena('apartamento3');
 {
   let erro=null, viuSentado=false, viuPulo=false;
   try{
     for(let k=0;k<120*70;k++){
       const dlg=J.dialogo; if(dlg&&dlg.ativo&&dlg.mostrado>=dlg.texto.length&&k%15===0) J.avancarFala();
       J.atualizar(1/120);
       const lmA=J.cena.atores&&J.cena.atores.lm;
       if(lmA&&lmA.pulo>0) viuPulo=true;
       if(lmA&&lmA.sentado) viuSentado=true;
       if(k%30===0){ J.desenhar(); }
       if(J.cena.fim) break;
     }
   }catch(e){ erro=e; }
   ok(!erro&&viuPulo&&viuSentado,'Parte 3 inteira: o LM pula e termina sentado, desenhando sem excecao'+(erro?' -> '+erro.stack:''));
 }

 ok(true,'(parte 1 acabou)');
 pixels().then(()=>{ console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); if(errs.length) process.exitCode=1; });
},20);

// ---------- parte 2: pixels de verdade, num Chromium (so se o Playwright existir) ----------
async function pixels(){
  let chromium=null;
  try{ chromium=require('playwright').chromium; }catch(e){ console.log('(Playwright nao instalado: a parte de pixels foi pulada. Use NODE_PATH=/opt/node-tools/node_modules)'); return; }
  let b=null;
  try{
    b=await chromium.launch();
    const pg=await (await b.newContext({viewport:{width:915,height:412}})).newPage();
    const pe=[]; pg.on('pageerror',e=>pe.push(e.message)); pg.on('console',m=>{ if(m.type()==='error') pe.push('console: '+m.text()); });
    await pg.goto('file://'+arquivoJogo);
    await pg.waitForFunction(()=>window.jogo); await pg.waitForTimeout(600);
    const res=await pg.evaluate(()=>{
      const J=window.jogo, S=J.sentado, M=J.mov, D=J.DADOS.personagens, QL=D.quadro.largura, QA=D.quadro.altura, pad=S.PAD;
      J.comecarCena('apartamento3'); J.cena.esperando={tipo:'nada'};
      const dados=(D.soEmCena&&D.soEmCena)||{}, out=[];
      const pix=(cv,w,h)=>cv.getContext('2d').getImageData(0,0,w,h).data;
      for(const id of ['chaz','rilley','lm','frankie','urso','onca','panda']){
        const d=D.jogaveis[id]||D.soEmCena[id], nome=d.parado;
        for(const olha of [1,-1]){
          const P=S.params(id), A=S.analisar(nome,M.imgs[nome],P), H=P.quadril, Hc=P.cabeca;
          const at={id,sprite:id,x:150,olha,sentado:true,pulo:0};
          const E=Object.assign(S.estado(at,d,1,P,A),{resp:0});
          const fonte=olha<0?M.espelho[nome]:M.imgs[nome];
          const cv=S.canvas(QL+pad*2,QA+pad*2); S.montar(cv,fonte,0,olha,P,A,E);
          const comp=pix(cv,QL+pad*2,QA+pad*2);
          const st=M.novoCanvas(QL,QA); st.getContext('2d').drawImage(fonte,0,0,QL,QA,0,0,QL,QA); const sd=pix(st,QL,QA);
          const W=QL+pad*2, X=(x,w)=>olha<0?QL-x-w:x;
          const cauda=P.cauda, cx0=cauda?X(cauda[0],cauda[1]-cauda[0]+1):-1, cx1=cauda?cx0+cauda[1]-cauda[0]:-1;
          // 1. cabeca e tronco (acima da coxa, fora do rabo) iguais ao quadro de pe
          let comparados=0, diferentes=0, camisa=0;
          for(let y=0;y<H-P.coxaAlta-1;y++) for(let x=0;x<QL;x++){   // -1: a perna de longe comeca 1 px acima
            if(cauda&&x>=cx0&&x<=cx1&&y>=cauda[2]-1&&y<=cauda[3]+1) continue;
            const i=(y*QL+x)*4, j=((y+pad)*W+(x+pad))*4;
            if(sd[i+3]<200&&comp[j+3]<200) continue;
            comparados++; if(sd[i]!==comp[j]||sd[i+1]!==comp[j+1]||sd[i+2]!==comp[j+2]||(sd[i+3]>=200)!==(comp[j+3]>=200)) diferentes++;
            if(y>=Hc) camisa++;
          }
          // 2. quanto a coxa passa da frente do tronco (px) e quantos pixels tem do quadril pra baixo (perna e pe)
          const frente=(buf,w,off,y0,y1)=>{ let f=olha>0?-1:QL; for(let y=y0;y<y1;y++) for(let x=0;x<QL;x++){ if(buf[((y+off)*w+(x+off))*4+3]<200) continue; f=olha>0?Math.max(f,x):Math.min(f,x); } return f; };
          const fTronco=frente(sd,QL,0,H-3,H), fCoxa=frente(comp,W,pad,H-P.coxaAlta,H-P.coxaAlta+8);   // frente do quadril de pe x frente da coxa
          const passa=olha>0?fCoxa-fTronco:fTronco-fCoxa;
          let pernas=0, baixo=-1; for(let y=H+4;y<QA+pad;y++) for(let x=0;x<W;x++){ if(comp[(y+pad)*W*4+x*4+3]>=200){ pernas++; baixo=Math.max(baixo,y); } }
          // 3. o rabo mudou de lugar (nao e mais o do quadro de pe)
          let rabo=0; if(cauda) for(let y=cauda[2];y<=cauda[3]+8;y++) for(let x=cx0;x<=cx1;x++){ const i=(Math.min(y,QA-1)*QL+x)*4, j=((y+pad)*W+(x+pad))*4; if(sd[i+3]!==comp[j+3]||sd[i]!==comp[j]) rabo++; }
          out.push({id,olha,comparados,diferentes,camisa,passa,pernas,baixo,rabo,temRabo:!!cauda,cores:A.cores,lido:A.lido,fim:A.fim});
        }
      }
      return out;
    });
    for(const r of res){
      const nm=r.id+(r.olha>0?' (direita)':' (esquerda)'), falhas=[];
      if(!r.lido) falhas.push('o sprite de pe nao foi lido');
      if(!(r.comparados>300&&r.diferentes===0)) falhas.push('cabeca e tronco diferentes do quadro de pe ('+r.diferentes+' de '+r.comparados+')');
      if(!(r.camisa>40)) falhas.push('pouco tronco visivel acima do quadril ('+r.camisa+' pixels)');
      if(!(r.passa>=5)) falhas.push('a coxa passa so '+r.passa+' px da frente do quadril');
      if(!(r.pernas>40&&r.baixo>=62-4)) falhas.push('canela e pe: '+r.pernas+' pixels, pe na linha '+r.baixo);
      if(r.temRabo&&r.id!=='rilley'&&!(r.rabo>10)) falhas.push('o rabo nao saiu do lugar ('+r.rabo+' pixels mudaram)');
      if(falhas.length) falhas.forEach(m=>{ console.log('FALHA '+nm+': '+m); errs.push(nm+': '+m); });
      else console.log('OK  '+nm+': pixels reais: '+r.comparados+' de cabeca+tronco iguais ao quadro de pe ('+r.camisa+' do tronco), coxa '+r.passa+' px alem do quadril, '+r.pernas+' de canela e pe (ate a linha '+r.baixo+')'+(r.temRabo?', rabo mudou ('+r.rabo+')':'')+', perna '+r.cores.corpo);
    }
    ok(pe.length===0,'nenhum erro na pagina durante os testes de pixel'+(pe.length?' -> '+pe.join(' | '):''));
  }catch(e){ ok(false,'parte de pixels quebrou: '+(e&&e.stack||e)); }
  finally{ if(b) await b.close(); }
}
