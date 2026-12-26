// Testes de quem chega da roca (sistemas/papeis.js): a troca, a volta, os nomes e a concordancia, o save, e a historia andando com cada um.   Uso: node testes/testar_papeis.js
const {fs,path,espera,errs,ok,abrir}=require('./noite_de_mentira.js'); const erros=[],ce=console.error; console.error=(...a)=>{erros.push(a.join(' '));ce(...a);};
const GENTE=['lm','chaz','rilley','frankie'], NOME={lm:'LM',chaz:'Chaz',rilley:'Rilley',frankie:'Frankie'};
(async()=>{
 const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
 // ---- a troca e a volta ----
 { const Q=abrir({},true); await espera(60); const J=Q.J, P=J.papel, D=J.DADOS, ord=(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(q=>[q,v[q]])):v, foto=()=>JSON.stringify([J.FALANTES,D.personagens,D.armas.maos,D.atuacao,D.cenas,D.capitulos,Object.keys(J.mov.imgs).sort(),Object.keys(J.mov.espelho).sort(),D.cut8b,D.mochila,D.ligacao,D.janela,D.costas,D.solto3d,D.cena9,D.proto3d.folhas,D.escada6],ord), antes=foto(), I=Object.assign({},J.mov.imgs);
   for(const X of ['chaz','rilley','frankie']) { await P.preparaPapel(X); P.vestirPapel(X); const im=J.mov.imgs;
     ok(P.papelDe('lm')===X&&P.papelDe(X)==='lm','quem e quem: '+X); ok(im.lmParado===I[X+'Parado']&&im[X+'Parado']===I.lmParado&&im.lmRostos===I[X+'Rostos'],X+': as folhas trocaram');
     for(const k of ['lmDuto','lmTombo','lmAgacha','lmAtuacao','lmAtuacaoFrente','abracoChazLm']) ok(im[k]&&im[k]!==I[k]&&J.mov.espelho[k],X+' tem a folha '+k); ok(im[X+'Pegar']&&im[X+'Pegar']!==I[X+'Pegar'],'o LM pega coisa no lugar de '+X);
     ok(J.FALANTES.lm.nome===NOME[X]&&J.FALANTES[X].nome==='LM',X+': nome na caixa'); ok(D.personagens.vozDor.lm!==undefined&&D.armas.maos[X].cor==='#38272f','a pata do LM no lugar de '+X);
     for(const [c,ks] of [['cut8b',['lmRun','lmIdle','lmReach','lmBack','lmFace','lmBackRun','lmPega','lmSobe','lmBorda','lmPata','lmDesliza']],['cena9',['lmGesto','lmLeva','lmLevaBraco','lmSenta','lmSentaBraco','lmCostas','lmSentaCostas']],['escada6',['lmMira']]]) for(const k of ks) ok(D[c][k][1]!==JSON.parse(antes)[c==='cut8b'?8:c==='cena9'?14:16][k][1],X+': '+c+'.'+k);
     ok(!/"(lm|chaz|rilley|frankie)(Pulo|Luta|Queda)"/.test(JSON.stringify([D.personagens.jogaveis[X]])),X+': nao pede folha que o LM nao tem'); }
   P.vestirPapel('lm'); ok(foto()===antes&&Object.keys(I).every(k=>J.mov.imgs[k]===I[k]),'voltou tudo como era'); }
 // ---- os nomes ----
 { const Q=abrir({},true); await espera(60); const P=Q.J.papel, n=(X,t)=>{P.vestirPapel(X); return P.nomes(t);}; for(const X of GENTE) await P.preparaPapel(X);
   ok(n('rilley','O que o LM faz?')==='O que o Rilley faz?'&&n('frankie','O que o LM faz?')==='O que a Frankie faz?'&&n('chaz','PORRA?? LM? P-PORQUE TU TEM UMA ARMA?')==='PORRA?? CHAZ? P-PORQUE TU TEM UMA ARMA?','artigo e maiuscula');
   ok(n('frankie','A porta da Frankie')==='A porta do LM'&&n('rilley','DAE RILLEY!! COMO TA?')==='DAE LM!! COMO TA?'&&n('chaz','LM...')==='Chaz...','o outro lado tambem'); ok(n('chaz','rilley_chaz')==='rilley_chaz'&&n('chaz','lm')==='lm'&&n('rilley','rilley')==='rilley','nome de dentro nao muda');
   const todas=new Set(); const anda=o=>{ if(typeof o==='string') todas.add(o); else if(o&&typeof o==='object') Object.values(o).forEach(anda); }; for(const f of fs.readdirSync(path.join(__dirname,'..','dados')).filter(f=>/^cen/.test(f))) anda(JSON.parse(src('dados/'+f))); const c8=src('sistemas/cutscene8b.js');
   P.vestirPapel('lm'); const falta=Object.keys(P.CONCORDA).filter(k=>!todas.has(k)&&!c8.includes("'"+k+"'")); ok(!falta.length,'cada linha da tabela de concordancia existe igual no roteiro'+(falta.length?': '+falta.join(' / '):'')); }
 // ---- o save e o menu ----
 { const Q=abrir({},true); await espera(60); const J=Q.J; await J.papel.preparaPapel('rilley'); J.comecarHistoria('medio','rilley'); ok(J.historia.protagonista==='rilley'&&J.papel.atual==='rilley','comecou com Rilley'); J.comecarCena('elevador'); const g=()=>JSON.parse(Object.values(Q.guardado)[0]); ok(g().historia.estado.historia.protagonista==='rilley','foi pro save');
   J.abrirInicio(); ok(J.papel.atual==='lm','no menu cada um e cada um'); J.continuarHistoria(); ok(J.papel.atual==='rilley'&&J.historia.protagonista==='rilley','continuar volta com Rilley'); J.abrirInicio(); J.comecarHistoria('medio'); ok(J.papel.atual==='lm'&&J.historia.protagonista==='lm','novo jogo com o LM');
   const v=J.limparSalvo({v:1,historia:{quando:1,cena:'rua',dif:'medio',estado:{historia:{protagonista:'urso'},relacoes:{}}}}); ok(v.historia.estado.historia.protagonista==='lm','save estranho cai no LM'); ok(!/em breve/.test(src('pagina/pagina.html').split('pgPersonagem')[1].split('pgDificuldade')[0]),'ninguem mais em breve'); }
 // ---- a historia anda com cada um ----
 for(const X of ['chaz','rilley','frankie']) { const Q=abrir({},true); await espera(60); const J=Q.J; await J.papel.preparaPapel(X); J.comecarHistoria('medio',X); const mal=[];
   for(const id of ['elevador','onibus','apartamento','rua','mercado','bloco','apartamento2','apartamento3','corredor4','apartamento4','carro7','carro8','foto8']) { J.comecarCena(id,true); let n=0; while(n++<150000&&J.cena.id===id&&J.cena.ativa) { const D=J.dialogo; if(D.ativo&&D.escolha) { if(D.t>0.4) J.escolher(0); } else if(D.ativo) { const f=J.FALANTES[D.falante]; if(!f||(!f.nome&&D.falante!=='narrador')) mal.push(D.falante); J.avancarFala(); } J.ent.dirT=true; J.atualizar(1/60); } if(J.cena.id===id&&J.cena.ativa) mal.push('parou em '+id+' passo '+J.cena.i); }
   ok(!mal.length,'o capitulo anda com '+NOME[X]+(mal.length?': '+[...new Set(mal)].join(', '):'')); }
 ok(!erros.length,'nenhum erro no caminho'); console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
