// A CUTSCENE DA CENA 8B (o frentista), versao que o LM aprovou em 22/12/2026. Feita pelo Claude do chat com o LM, com os
// desenhos dele (assets/cutscene8b). O codigo e o do arquivo dele, quase sem mexer, pra ficar IGUAL: renderizador proprio
// em 480x270 (cenario em perspectiva, personagens em 2D), planos e sons. O que mudou: desenha numa camada do jogo, o som
// passa pelo barramento do jogo, e o fim devolve o resultado pra historia (sistemas/cena8b.js) em vez de repetir.
// Antes dela, no mesmo renderizador: a chegada no posto e a corrida pelos telhados (parte "A CHEGADA E A CORRIDA"), que acaba no
// primeiro quadro da cutscene aprovada. Os planos aprovados (abertura, decisao, puxar, atras, parado) nao mudam.
function criarCutscene8b(aoFim, aoDecidir, naFolga) {   // aoDecidir(escolha): na hora em que a escolha sai (a amizade aparece ali, sistemas/cena8b.js). naFolga(inicio do quadro): depois de pintar
const raiz = document.getElementById('cut8b');
const SPR=DADOS.cut8b;
const W=480,H=270,F=300,$=i=>document.getElementById('c8'+i);
const cv=$('c'),g=cv.getContext('2d'),im=g.createImageData(W,H),out=new Uint32Array(im.data.buffer);
const R=new Float32Array(W*H),G=new Float32Array(W*H),B=new Float32Array(W*H),Z=new Float32Array(W*H);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- palco: cabe na tela e gira no celular em pe ---------- */
function fit(){const k=Math.min(larguraCss()/960,alturaCss()/540);$('s').style.transform=`scale(${k}) translate(-50%,-50%)`}
/* ---------- texturas ---------- */
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const mod=(a,n)=>((a%n)+n)%n,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,sm=k=>{k=cl(k);return k*k*(3-2*k)};
function noise(n,cel){const a=new Float32Array(cel*cel).map(rnd),o=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const fx=x/n*cel,fy=y/n*cel,ix=fx|0,iy=fy|0,u=sm(fx-ix),v=sm(fy-iy),p=(i,j)=>a[(j%cel)*cel+i%cel];
  o[y*n+x]=mix(mix(p(ix,iy),p(ix+1,iy),u),mix(p(ix,iy+1),p(ix+1,iy+1),u),v)}return o}
const N1=noise(256,8),N2=noise(256,32),N3=noise(256,96);
// telhado: 1 unidade = 16 px; guarda brilho e poca
const TF=new Float32Array(256*256),TP=new Float32Array(256*256);
for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y*256+x;let v=.5+.22*(N2[i]-.5)+.2*(N3[i]-.5);
 if(x%64<1||y%64<1)v*=.5;else if(x%64===1||y%64===1)v*=1.18;if(x%8===0)v*=.93;
 TF[i]=v;TP[i]=cl((N1[i]*.75+N2[i]*.25-.53)*9)}
// patio: 1 unidade = 8 px
const TG=new Float32Array(256*256*3);
for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y*256+x;let v=.3+.16*(N2[i]-.5)+.14*(N3[i]-.5),r=v,q=v*1.02,b=v*1.14;
 if(y>40&&y<108&&x%28<2){r=q=b=.62}if(y>168&&y<172&&x%24<14){r=.7;q=.58;b=.2}if(N1[i]>.66){r*=.6;q*=.6;b*=.66}
 TG[i*3]=r;TG[i*3+1]=q;TG[i*3+2]=b}
// cidade em volta
const SW=1536,SH=150,SK=new Uint8Array(SW*SH),SL=new Uint8Array(SW*SH);
for(const[cam,mn,mx]of[[1,34,96],[2,14,56]]){let x=0;while(x<SW){const w=16+rnd()*44|0,h=mn+rnd()*(mx-mn)|0,ant=rnd()<.25;
 for(let i=x;i<Math.min(SW,x+w);i++)for(let j=0;j<h;j++){SK[(SH-1-j)*SW+i]=cam;SL[(SH-1-j)*SW+i]=0;
  if((i-x)%5>1&&(i-x)%5<4&&j%7>2&&j%7<5&&i-x>1&&i<x+w-2){const s=Math.sin((x+((i-x)/5|0)*13+(j/7|0)*57)*12.9)*43758,f=s-Math.floor(s);if(f<.09)SL[(SH-1-j)*SW+i]=f<.06?1:2}}
 if(ant)for(let j=0;j<16;j++){SK[Math.max(0,SH-1-h-j)*SW+Math.min(SW-1,x+(w>>1))]=cam}x+=w+(rnd()*5|0)}}
const FOGO=[210,690,1150,1420],EST=[...Array(130)].map(()=>[rnd()*SW|0,rnd()*190,.3+rnd()*.7]);
/* ---------- sprites ---------- */
const A={};
const abreFolhas=()=>Promise.all(Object.entries(SPR).map(([n,[fw,b]])=>new Promise(r=>{const i=new Image;i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);A[n]={d:x.getImageData(0,0,i.width,i.height).data,w:i.width,h:i.height,fw,n:i.width/fw|0};r()};i.src='data:image/png;base64,'+b})));
let carrega=abreFolhas();
const refaz=()=>{for(const k in A)delete A[k];carrega=abreFolhas()};   // trocou quem joga (sistemas/papeis.js)
/* ---------- estado da cena ---------- */
const cam={x:0,y:1.5,z:-4,yaw:0,pit:0};let C={};
// qd: quanto tempo passou neste quadro, em quadros de 1/60 s. A chuva, os pingos e o tremor andam por ele: iguais em 30, 60 ou 120 fps
const decai=k=>Math.pow(k,qd);
let leve=0,qd=1,rol=0,T=0,vel=1,velAlvo=1,cor=1,corAlvo=1,trem=0,luz=0,escuro=0,quadro=null,lista=[],chuva=1,neon=1,relampago=6;
const gotas=[...Array(170)].map(()=>[rnd()*W,rnd()*H,.4+rnd()*.6]);
const pingos=[...Array(46)].map(()=>[0,0,9]);
function prep(){const a=cam.yaw+C.sx*.004,b=cam.pit+C.sy*.004;C.c=Math.cos(a);C.s=Math.sin(a);C.cp=Math.cos(b);C.sp=Math.sin(b);C.a=a}
function proj(x,y,z){const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z,xr=dx*C.c-dz*C.s,zr=dx*C.s+dz*C.c,yr=dy*C.cp-zr*C.sp,d=dy*C.sp+zr*C.cp;return[W/2+F*xr/d,H/2-F*yr/d,d]}
const RX=15,RZ=9,GY=-6;
/* linhas que aparecem: as barras de cinema cobrem o resto. Com a camera torta (rol) o quadro gira, entao sobra uma folga */
let LV0=0,LV1=H-1;
function linhasVistas(){const m=Math.ceil(((H/2-BAR)*Math.cos(rol)+W/2*Math.abs(Math.sin(rol)))/(1+Math.abs(rol)*.62))+2;LV0=Math.max(0,H/2-m)&~1;LV1=Math.min(H-1,H/2+m)}
/* ceu, telhado e patio: um raio por pixel */
function colunasDoCeu(){for(let x=0;x<W;x++){const az=mod((C.a+AT[x])*330|0,SW);AZ[x]=az;PF[x]=0;for(const f of FOGO){const d=Math.abs(az-f);if(d<46){PF[x]=1;PE[x]=1-d/46;PT[x]=.24+.05*Math.sin(T*9+f)}}}}   // a coluna do ceu e o fogo dela (nunca dois na mesma): igual em toda linha
// as estrelas que caem na tela agora, no ponto (x, y) com brilho b
function estrelas(f){for(const[x,y,b]of EST){const q=W/2+Math.tan(mod((x/330)-C.a+Math.PI,SW/330)-Math.PI)*F;if(q>1&&q<W-1&&Math.abs(mod((x/330)-C.a+Math.PI,SW/330)-Math.PI)<.75){const yy=H/2-(y/250+.62-C.sp/C.cp)*F|0;if(yy>0&&yy<H)f(q|0,yy,b)}}}
function mundo(){
 const {c,s,cp,sp}=C;const li=luz;colunasDoCeu();
 for(let y=LV0;y<=LV1;y++){if(leve&&y&1){for(const a of[R,G,B,Z])a.copyWithin(y*W,(y-1)*W,y*W);continue}const v=(H/2-y-.5)/F,dy=sp+v*cp,zr=cp-v*sp,o=y*W;
  const tr=dy<-1e-4?-cam.y/dy:1e9,tg=dy<-1e-4?(GY-cam.y)/dy:1e9;
  const el=dy/Math.max(.05,Math.abs(zr)),row=SH-1-Math.round(el*250+6);
  const alt=cl(el*1.5),cr=mix(.27,.06,alt)+li*.5,cg=mix(.29,.085,alt)+li*.55,cb=mix(.46,.21,alt)+li*.7;
  if(corrida)linhaTelhados(dy,zr);const f=Math.exp(-tg*.035),telhados=corrida&&TN>0;
  for(let x=0;x<W;x++){const i=o+x,u=(x+.5-W/2)/F,wx=u*c+zr*s,wz=-u*s+zr*c;
   let X=cam.x+wx*tr,Q=cam.z+wz*tr;
   if(telhados&&x>=TA&&x<=TB&&telhadoCorrida(i,x,wx,wz,tr>0&&X>-RX&&X<RX&&Q>0&&Q<RZ?tr:150,li))continue;
   if(tr>0&&tr<200&&X>-RX&&X<RX&&Q>0&&Q<RZ){
    const ti=((Q*16|0)&255)*256+((X*16|0)&255),t=TF[ti],p=TP[ti],n=neon/(1+Q*Q*.16),lu=1/(1+((X-2)*(X-2)+(Q-7)*(Q-7))*.02);
    let r=t*(.42+.5*n+.12*lu),q=t*(.47+.12*n+.15*lu),b=t*(.7+.12*n+.22*lu);
    const px=X-1.1,pz=Q-4.7,pd=px*px+pz*pz;if((pd<4.4&&(pd>3.4||(pd<1.7&&pd>1.1)))||(Math.abs(px-pz)<.14&&pd>3.4&&pd<9)){const k=N3[ti]>.3?.8:.25;r+=(.72-r)*k;q+=(.34-q)*k;b+=(.08-b)*k}
    if(p>0){const w=.55+.25*Math.sin(X*5+Q*9+T*5)+.2*Math.sin(X*13-T*8),k=p*.8;r+=(.07+n*.62*w-r)*k;q+=(.09+n*.1*w+lu*.05-q)*k;b+=(.18+n*.13*w+lu*.1-b)*k}
    R[i]=r+li*.22;G[i]=q+li*.25;B[i]=b+li*.32;Z[i]=tr;continue}
   if(tg>0&&tg<60){X=cam.x+wx*tg;Q=cam.z+wz*tg;
    if(Q>-60||corrida){const ti=(((Q*8|0)&255)*256+((X*8|0)&255))*3,
     p1=1.7/(1+((X-3)*(X-3)+(Q-11.5)*(Q-11.5))*.035),p2=.9/(1+((X+9)*(X+9)+(Q-17)*(Q-17))*.06),p3=neon*.9/(1+((Q+3)*(Q+3)+X*X*.05)*.08),
     so=(Q>-.5&&Q<RZ+.4&&X>-RX&&X<RX)?.25:1,L=.16*so+(corrida?.8/(1+(Q-becoZ)*(Q-becoZ)*.08):0);
     R[i]=cr+(TG[ti]*(L+(p1+p2)*.95*so+p3)-cr)*f+li*.12;G[i]=cg+(TG[ti+1]*(L*1.1+(p1+p2)*.75*so+p3*.12)-cg)*f+li*.13;B[i]=cb+(TG[ti+2]*(L*1.7+(p1+p2)*.42*so+p3*.14)-cb)*f+li*.17;Z[i]=tg;continue}}
   Z[i]=1e9;let r=cr,q=cg,b=cb;
   const az=AZ[x];
   if(row>=0&&row<SH){const k=SK[row*SW+az];if(k){const e=SL[row*SW+az],h=1-row/SH;
     r=(k===1?.15:.095)+li*.12;q=(k===1?.165:.105)+li*.13;b=(k===1?.29:.2)+li*.17;if(e){r=e===1?.75:.35;q=e===1?.56:.5;b=e===1?.26:.62}}
    if(PF[x]){const e=PE[x]*cl(1-(SH-1-row)/70)*PT[x];r+=e*1.5;q+=e*.55;b+=e*.1}}
   else if(row<0){const m=mod(az-520,SW),yy=-row,d=m<95&&yy<69?Math.hypot(m-60,yy-34):99;if(d<11)r=q=b=.82-(((m*7+yy*3)%11)<2?.12:0);else if(d<34){const e=(1-(d-11)/23)*.14;r+=e;q+=e;b+=e*1.2}
    const nv=N1[(((yy*2|0)&255)*256)+((az*1+T*3|0)&255)];if(nv>.5){const e=(nv-.5)*.42;r=mix(r,.13+li*.5,e*2);q=mix(q,.13+li*.55,e*2);b=mix(b,.2+li*.7,e*2)}}
   R[i]=r;G[i]=q;B[i]=b}}
 estrelas((x,y,b)=>{const i=y*W+x;if(Z[i]>1e8&&B[i]<.3){R[i]+=b*.4;G[i]+=b*.42;B[i]+=b*.5}})}
const AT=new Float32Array(W).map((_,x)=>Math.atan((x+.5-W/2)/F)),AZ=new Int32Array(W),PF=new Uint8Array(W),PE=new Float64Array(W),PT=new Float64Array(W);
/* faces chapadas com profundidade */
let placa=null;   // a placa de video, so enquanto pintaPlaca() trabalha (motor/placa3d.js): as pecas abaixo vao pra ela em vez dos vetores R, G, B e Z
function tri(a,b,c,r,g_,bl){if(placa){placa.tri(a,b,c,r,g_,bl);return}const x0=Math.max(0,Math.min(a[0],b[0],c[0])|0),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(LV0,Math.min(a[1],b[1],c[1])|0),y1=Math.min(LV1,Math.ceil(Math.max(a[1],b[1],c[1])));
 const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<.01)return;const ia=1/a[2],ib=1/b[2],ic=1/c[2],cx=c[0],cy=c[1],bc=b[1]-cy,cb=cx-b[0],ca=cy-a[1],ac=a[0]-cx;
 for(let y=y0;y<=y1;y++){const uy=cb*(y+.5-cy),vy=ac*(y+.5-cy);for(let x=x0;x<=x1;x++){const px=x+.5,u=(bc*(px-cx)+uy)/den;if(u<-.001)continue;const v=(ca*(px-cx)+vy)/den,w=1-u-v;
  if(v<-.001||w<-.001)continue;const d=1/(u*ia+v*ib+w*ic),i=y*W+x;if(d<Z[i]){Z[i]=d;R[i]=r;G[i]=g_;B[i]=bl}}}}
function caixa(x0,y0,z0,x1,y1,z1,c,e=0){const p=[];for(const y of[y0,y1])for(const[x,z]of[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){const q=proj(x,y,z);if(q[2]<.12)return;p.push(q)}
 const l=luz*.35,f=(i,j,k,m,s)=>{const r=c[0]*s+l*(1-e),h=c[1]*s+l*(1-e),b=c[2]*s+l*(1-e);tri(p[i],p[j],p[k],r,h,b);tri(p[i],p[k],p[m],r,h,b)};
 if(cam.z<z0)f(0,1,5,4,1);if(cam.z>z1)f(2,3,7,6,e?.42:.62);if(cam.x<x0)f(3,0,4,7,.55);if(cam.x>x1)f(1,2,6,5,.5);if(cam.y>y1)f(4,5,6,7,e?.75:1.25);if(cam.y<y0)f(0,1,2,3,.35)}
const LET={P:['11110','10001','10001','11110','10000','10000','10000'],O:['01110','10001','10001','10001','10001','10001','01110'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100']};
function letreiro(){const u=.3;let x=-7.4;[...'POSTO'].forEach((ch,n)=>{const on=n===2?(Math.sin(T*23)+Math.sin(T*7.3)>.2?1:.14):1,k=on*neon,m=LET[ch],c=[.16+.95*k,.05+.2*k,.06+.16*k];
  for(let r=0;r<7;r++){let a=-1;for(let q=0;q<=5;q++){const l=m[r][q]==='1';if(l&&a<0)a=q;if(!l&&a>=0){caixa(x+a*u,.35+(6-r)*u,-.75,x+q*u,.35+(7-r)*u,-.35,c,k>.3?1:0);a=-1}}}
  caixa(x+.6,-.3,-.6,x+.72,.4,-.5,[.13,.13,.18]);caixa(x+1,-.3,-.6,x+1.12,.4,-.5,[.13,.13,.18]);x+=3})}
const HM=.55;
function predio(){caixa(-RX,-.55,-.02,RX,-.02,0,[.85*neon,.18,.16],1);
 for(let i=0;i<10;i++)caixa(-RX+i*3,-.02,RZ-.35,-RX+i*3+3,HM,RZ,i%2?[.33,.37,.52]:[.31,.35,.49]);caixa(-RX,-.55,RZ,RX,-.02,RZ+.04,[.42,.37,.22]);
 caixa(-RX,-.02,0,-RX+.3,HM,RZ,[.3,.34,.48]);
 caixa(5.4,0,5.7,6.7,1.15,6.8,[.62,.65,.74]);caixa(5.6,1.15,5.9,6.5,1.25,6.6,[.3,.32,.4]);caixa(7.1,0,6.4,8,.85,7.2,[.56,.59,.68]);caixa(12.2,0,6.6,12.4,3.6,6.8,[.22,.24,.33]);
 // predio do outro lado da rua: muro, grade verde e tanque
 caixa(-26,GY,21,26,-.5,24,[.2,.22,.33]);for(let i=0;i<7;i++)caixa(-19+i*6,-2.2,20.95,-16.6+i*6,-1.2,21,i%3===1?[.8,.58,.24]:[.1,.11,.18],i%3===1?1:0);
 caixa(-26,.35,21,26,.45,21.08,[.16,.5,.2]);caixa(-26,-.08,21,26,0,21.08,[.16,.5,.2]);for(let x=-24;x<26;x+=2)caixa(x,-.5,21,x+.09,.4,21.08,[.16,.5,.2]);
 for(let i=0;i<5;i++){const w=[.62,1.15,1.35,1.15,.62][i],c=[.42,.56,.68,.5,.34][i],x=-3.4+[0,.5,1.35,2.35,3.2][i];caixa(x,-.5,22.6-w*.4,x+[.5,.85,1,.85,.5][i],3.1,23.4,[c*.8,c*.84,c])}
 caixa(5,-.5,22.4,13,1.5,24,[.3,.34,.55]);caixa(6,1.5,22.5,12,2.4,24,[.36,.4,.63]);caixa(7.2,2.4,22.6,10.8,3,24,[.42,.46,.7]);
 for(const x of[-3,1.2,5.4])caixa(x,GY,13.4,x+.9,GY+1.7,14,[.5,.42,.3]);if(!noPatio){caixa(6.8,GY,16,10.6,GY+.8,17.9,[.6,.1,.11]);caixa(7.7,GY+.8,16.2,9.7,GY+1.4,17.7,[.35,.08,.1])}}
/* boneco 2D no mundo 3D */
const D255=new Float64Array(256).map((_,v)=>v/255),TX=new Int32Array(W),ZERO3=[0,0,0];
// quem anda pra esquerda e o desenho virado: a marca do peito (o 3) ja vai desvirada, pra ler certo dos dois lados
const DO3=[[238,232,200],[238,224,200],[202,163,175]];
function certo3(a){if(a.v3)return a.v3;const d=a.v3=new Uint8ClampedArray(a.d);for(let f=0;f<a.n;f++){let x0=99,x1=-1,y0=999,y1=-1;for(let y=a.h*.5|0;y<a.h;y++)for(let x=0;x<a.fw;x++){const i=(y*a.w+f*a.fw+x)*4;if(d[i+3]>127&&DO3.some(c=>c[0]===d[i]&&c[1]===d[i+1]&&c[2]===d[i+2])){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
  if(x1<0||x1-x0>6||y1-y0>7)continue;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)for(let k=0;k<4;k++)d[(y*a.w+f*a.fw+x)*4+k]=a.d[(y*a.w+f*a.fw+x0+x1-x)*4+k]}return d}
function boneco(n,q,x,y,z,alt,o={}){const a=A[n];const p=proj(x,y+(o.meio||o.topo?0:alt/2),z);if(p[2]<.25)return;const e=F*alt/p[2],esc=e/a.h,w=a.fw*esc,x0=p[0]-w/2,y0=p[1]-(o.topo?o.topo*esc:e/2),d=p[2]-(o.frente||0);
 const n_=neon/(1+Math.max(0,z)*Math.max(0,z)*.16+Math.min(0,z+5)*Math.min(0,z+5)*.03),l=(o.luz??1)*1.18,lr=l*(.8+.4*n_)+luz*.6,lg=l*(.84+.06*n_)+luz*.6,lb=l*(1+.06*n_)+luz*.6,fr=mod(q|0,a.n)*a.fw,al=o.alfa??1,D=o.flip?certo3(a):a.d,aw=a.w,ah=a.h,fw=a.fw,flip=o.flip,borda=o.borda>.5;
 const s0=Math.max(0,x0-2|0),s1=Math.min(W,x0+w+2),y9=Math.min(LV1+1,y0+e),reto=!o.vento;if(reto&&!placa)for(let sx=s0;sx<s1;sx++)TX[sx]=Math.floor((sx+.5-x0)/esc);   // sem vento a coluna do desenho e a mesma em toda linha
 if(placa){placa.boneco(D,aw,ah,fr,fw,x0,y0,esc,d,ah,[lr,lg,lb],ZERO3,al,(flip?1:0)|(o.vira?2:0)|(borda?4:0)|16,ZERO3,o.vento?o.vento*esc:0,T*4,30,.3);return}
 for(let sy=Math.max(LV0,y0|0);sy<y9;sy++){let ty=((sy+.5-y0)/esc)|0;if(ty<0||ty>=ah)continue;if(o.vira)ty=ah-1-ty;const bal=o.vento?Math.sin(T*4+ty*.35)*o.vento*(ty<30?1:.3)*esc:0;
  for(let sx=s0;sx<s1;sx++){let tx=reto?TX[sx]:Math.floor((sx+.5-x0-bal)/esc);if(tx<0||tx>=fw)continue;if(flip)tx=fw-1-tx;const k=(ty*aw+fr+tx)*4;if(D[k+3]<128){if(borda&&((tx>0&&D[k-1]>127)||(tx<fw-1&&D[k+7]>127)||(ty>0&&D[k-aw*4+3]>127)||(ty<ah-1&&D[k+aw*4+3]>127))){const i=sy*W+sx;if(d<=Z[i]){Z[i]=d;R[i]=3;G[i]=2;B[i]=.1}}continue}const i=sy*W+sx;if(d>Z[i])continue;
   const r=D255[D[k]]*lr,g_=D255[D[k+1]]*lg,b=D255[D[k+2]]*lb;if(al<1){R[i]=mix(R[i],r,al);G[i]=mix(G[i],g_,al);B[i]=mix(B[i],b,al)}else{Z[i]=d;R[i]=r;G[i]=g_;B[i]=b}}}}
function sombra(x,z,r,y=0){const p=proj(x,y+.01,z);if(p[2]<.3)return;const w=F*r/p[2],h=Math.max(1,w*.28);if(placa){if(placa.aberta)placa.sombra(p[0],p[1],w,h,p[2],.8,.45,.45,.5,1);return}for(let y=Math.max(LV0,p[1]-h|0);y<Math.min(LV1+1,p[1]+h);y++)for(let q=Math.max(0,p[0]-w|0);q<Math.min(W,p[0]+w);q++){const a=(q-p[0])/w,b=(y-p[1])/h;if(a*a+b*b<1){const i=y*W+q;if(Z[i]>p[2]-.8&&Z[i]<p[2]+.8){R[i]*=.45;G[i]*=.45;B[i]*=.5}}}}
/* o mesmo quadro pela placa: monta a lista de pecas na mesma ordem do pinta() de baixo, e a placa pinta */
const LIN=new Float32Array(H*8),COL=new Float32Array(W*4);let FIXO=null;
function pintaPlaca(G3){
 placa=G3;G3.comeca();G3.aberta=false;C.sx=calm?0:(Math.sin(T*61)*trem);C.sy=calm?0:(Math.cos(T*47)*trem);prep();lista=[];extra=null;if(quadro)quadro();prep();
 for(let y=0,i=0,j=H*4;y<H;y++,i+=4,j+=4){const v=(H/2-y-.5)/F,dy=C.sp+v*C.cp,zr=C.cp-v*C.sp,el=dy/Math.max(.05,Math.abs(zr)),alt=cl(el*1.5);LIN[i]=dy;LIN[i+1]=zr;LIN[i+2]=dy<-1e-4?-cam.y/dy:1e9;LIN[i+3]=dy<-1e-4?(GY-cam.y)/dy:1e9;LIN[j]=SH-1-Math.round(el*250+6);LIN[j+1]=mix(.27,.06,alt)+luz*.5;LIN[j+2]=mix(.29,.085,alt)+luz*.55;LIN[j+3]=mix(.46,.21,alt)+luz*.7}
 colunasDoCeu();for(let x=0;x<W;x++){COL[x*4]=AZ[x];COL[x*4+1]=PF[x]?PE[x]*PT[x]:0}
 G3.fundo8({fixo:FIXO||(FIXO={TF,TP,TG,N1,N3,SK,SL,TEL}),linhas:LIN,colunas:COL,cam:[cam.x,cam.y,cam.z],C:[C.c,C.s,C.cp,C.sp],luz,neon,T,becoZ,corrida});G3.aberta=true;
 estrelas((x,y,b)=>G3.ponto('estrela',x,y,1,0,b*.4,b*.42,b*.5));
 if(corrida)cidade();if(!corrida||cam.z>-82){predio();letreiro()}if(extra)extra();
 passaPingos((x,y,d)=>G3.ponto('pingo',x,y,1,d,.2,.22,.3,.6));lista.sort((a,b)=>b[0]-a[0]).forEach(l=>l[1]());if(chuva)passaChuva((x,y,a)=>G3.ponto('chuva',x,y,1,0,a*.55,a*.62,a*.8));
 REV.claro=(1-escuro)*1.12;REV.cor=cor;REV.rol=rol;REV.dor=corrida&&(dor>.02||machucado>1)?[dor,dorQueFica()]:null;G3.revela(REV)}
/* pingos no chao: f(x, y, distancia) em cada ponto que respinga */
function passaPingos(f){for(const p of pingos){p[2]+=.06*vel*qd;if(p[2]>1){p[0]=cam.x+C.s*5+(Math.random()-.5)*12;p[1]=corrida?cam.z+C.c*5+(Math.random()-.5)*9:Math.random()*RZ;p[2]=Math.random()*.3}const q=proj(p[0],corrida?.02+chaoEm(p[1]):.02,p[1]);if(q[2]>.4){const r=1+p[2]*22/q[2];for(const s of[-1,1])if(q[1]>0&&q[1]<H&&q[0]+s*r>0&&q[0]+s*r<W)f(q[0]+s*r|0,q[1]|0,q[2])}}}
/* a chuva: f(x, y, forca) em cada ponto dos riscos */
function passaChuva(f){for(const p of gotas){const v=p[2]*(3+13*vel);p[1]+=v*qd;p[0]-=v*.18*qd;if(p[1]>H){p[1]=-10;p[0]=Math.random()*(W+50)}if(p[0]<0)p[0]+=W;const n=2+p[2]*15*vel|0,a=.16+.2*p[2];for(let k=0;k<n;k++){const y=p[1]-k|0,x=p[0]+k*.18|0;if(y>=0&&y<H&&x>=0&&x<W)f(x,y,a)}}}
function pinta(){
 const G3=placa3d();if(G3)try{pintaPlaca(G3);placa=null;G3.mostra(cv);return}catch(e){placa=null;G3.falhou(e)}if(placaUnica)placaUnica.esconde(cv);
 C.sx=calm?0:(Math.sin(T*61)*trem);C.sy=calm?0:(Math.cos(T*47)*trem);prep();lista=[];extra=null;if(quadro)quadro();prep();linhasVistas();mundo();if(corrida)cidade();if(!corrida||cam.z>-82){predio();letreiro()}if(extra)extra();
 // pingos no chao
 passaPingos((x,y,d)=>{const i=y*W+x;if(Math.abs(Z[i]-d)<.6){R[i]+=.2;G[i]+=.22;B[i]+=.3}});
 lista.sort((a,b)=>b[0]-a[0]).forEach(l=>l[1]());
 // chuva
 if(chuva)passaChuva((x,y,a)=>{const i=y*W+x;R[i]+=a*.55;G[i]+=a*.62;B[i]+=a*.8});
 if(cena2d)cena2d();
 if(corrida&&(dor>.02||machucado>1))vermelho();
 REV.claro=(1-escuro)*1.12;REV.cor=cor;REV.rol=rol;revelar(out,R,G,B,REV);   // vinheta, cor e granulado: motor/revelar.js
 g.putImageData(im,0,0)}
const BAR=22,REV={W,H,BAR,claro:1,cor:1,rol:0,fator:1.02,amarelo:true};let cena2d=null;
const poe=(n,q,x,y,z,alt,o)=>{const p=proj(x,y,z);if(!o?.meio&&y>-.05&&y<.4)sombra(x,z,alt*.3);lista.push([p[2]-(o?.frente||0),()=>boneco(n,q,x,y,z,alt,o)])};
/* ---------- som feito na hora ---------- */
let ac=null,mudo=false,mestre,filtro,zum;
const fontes=[];
function som(){if(ac||!audioCtx)return;try{ac=audioCtx;mestre=ac.createGain();mestre.gain.value=1;mestre.connect(canais.sfx||ac.destination);const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.loop=true;filtro=ac.createBiquadFilter();filtro.type='lowpass';filtro.frequency.value=5200;const v=ac.createGain();v.gain.value=.09;s.connect(filtro).connect(v).connect(mestre);s.start();som.b=b;
 zum=ac.createOscillator();const zg=ac.createGain();zum.type='sawtooth';zum.frequency.value=55;zg.gain.value=.012;zum.connect(zg).connect(mestre);zum.start();fontes.push(s,zum)}catch(e){ac=null}}
function calaSom(){for(const f of fontes.splice(0))try{f.stop()}catch(e){}if(mestre)try{mestre.disconnect()}catch(e){}ac=null;filtro=null}
function nota(f,d,v=.2,t='square',f2=f){if(!ac)return;const o=ac.createOscillator(),k=ac.createGain(),n=ac.currentTime;o.type=t;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+d);k.gain.setValueAtTime(v,n);k.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(k).connect(mestre);o.start();o.stop(n+d)}
function sopro(d,v,f1,f2){if(!ac)return;const s=ac.createBufferSource(),k=ac.createGain(),q=ac.createBiquadFilter(),n=ac.currentTime;s.buffer=som.b;q.type='bandpass';q.frequency.setValueAtTime(f1,n);q.frequency.exponentialRampToValueAtTime(f2,n+d);k.gain.setValueAtTime(v,n);k.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(q).connect(k).connect(mestre);s.start(n,Math.random());s.stop(n+d)}
const efeito=(ev,volume=1,taxa=1)=>tocarSom(ev,{volume,taxa});
const passo=()=>{sopro(.06,1.1,1700,600);sopro(.035,.7,4200,2600)},
 bum=()=>{nota(230,.11,.6,'triangle',90);sopro(.07,.5,700,300)},
 trovao=()=>{luz=1;sopro(.22,1.6,3200,900);sopro(2.2,1.3,900,160)};
// cada mudanca do corpo do LM na corrida tem o seu som
function somModo(de,para){
 if(para==='voo'||para==='curto'){efeito('esforco_cachorro',.9,1.15);sopro(.28,.9,900,2600)}
 else if(para==='beirada'){efeito('golpe_metal',.9);efeito('esforco_cachorro_grande',.8)}
 else if(para==='desliza'){sopro(.75,1.3,2800,800);efeito('esforco_cachorro',.6)}
 else if(para==='bate'||para==='bateu'||para==='caiu'){efeito('porta_pancada',1);efeito('golpe_pesado',.9)}
 else if(para==='tropeca'){efeito('golpe_leve',1);sopro(.2,.8,1400,500)}
 else if(para==='rasteja')efeito('esforco_cachorro',.7,.9);
 else if(para==='pouso'||(de==='voo'&&para==='corre')){efeito('golpe_leve',.8,.8);sopro(.14,1.2,1100,350)}
}
// a voz de quem fala: o latido ou o miado de cada um (o frentista guincha)
let vozDela=null;
function vozCut(q,t){calarSom(vozDela);vozDela=null;const grita=/!$/.test(t)&&t===t.toUpperCase();
 if(q==='Frentista'){for(let i=0;i<(grita?7:5);i++)setTimeout(()=>nota(880+Math.random()*620,.05,grita?.34:.24,'square',760+Math.random()*400),i*62);return}
 const ev={LM:'voz_lm',Chaz:'voz_chaz',Rilley:'voz_rilley',Frankie:'voz_frankie'}[q];if(ev)vozDela=efeito(ev,grita?1.5:1,grita?1.12:1)}
/* ---------- roteiro ---------- */
const COR={LM:'#c9a4d6',Chaz:'#7f8cff',Frentista:'#ffcf4a',Frankie:'#ff9166',Rilley:'#e0566a'};
function fala(q,t){t=nomes(t);const papel=q;q=nomes(q);$('leg').innerHTML=q?`<b style="color:${COR[q]}">${q}:</b>${t}`:t||'';if(papel)vozCut(papel,t)}
let passoFn=null,rodada=0;
// roda um plano por "dur" segundos de relogio real; fn(k de 0 a 1, t)
const plano=(dur,fn)=>new Promise((ok,nao)=>{const r=rodada;let t=0;passoFn=dt=>{if(r!==rodada){passoFn=null;return nao('fim')}t+=dt;const k=cl(t/dur);quadro=()=>fn(k,t);if(k>=1){passoFn=null;ok()}}});
const olha=(x,y,z,yaw,pit)=>{cam.x=x;cam.y=y;cam.z=z;cam.yaw=yaw;cam.pit=pit;prep()};
const corre=(t,v=13)=>t*v;
const zumbis=[[.2,9.9,0],[4.7,10.1,4],[-1.6,10.9,4],[6.3,10.7,0],[1.3,11.5,0],[3.8,11.7,4],[7.9,9.8,4],[-3.2,9.8,0],[-.5,12,4],[5.6,11.9,0]];
function mortos(perto=0){zumbis.forEach(([x,z,q],i)=>{const a=Math.sin(T*.8+i*2)*.25,X=mix(x,MX+(x-MX)*.8,perto),Q=z;lista.push([proj(X,GY+.8,Q)[2],()=>boneco('zumbi',q+(T*4+i|0)%4,X+a,GY+Math.abs(Math.sin(T*3+i))*.08,Q,1.75,{flip:X<MX,luz:1.05})])})}
/* LUGARES FIXOS, os mesmos em todos os planos */
const MX=2.4,LMZ=4.7; // onde o Chaz se segura; onde o LM para
const pata=(cai=0,o={})=>poe('pDentro',0,MX+Math.sin(T*23)*.012,HM-.02-cai,RZ-.4,.42,{meio:1,frente:.3,luz:1.2,...o});
const PX=.0285; // tamanho de um pixel do boneco: o mesmo pra todo mundo neste plano
function pendurado(esc,q=0,mao=0){ // de cima: maos, bracos, cabeca e corpo sao uma figura so, presa na mureta
 const x=MX+Math.sin(T*19)*.005,y=HM+.06-esc;
 poe('chPend',q?4+(Math.sin(T*5)>0?1:0):(T*1.5|0)%4,x,y,RZ+.02,86*PX,{topo:6,frente:2,luz:1.08});
 if(mao)poe('lmPega',0,x-.43,y,RZ+.02,96*PX,{topo:83+(1-mao)*70,frente:2.4,luz:1.15})}
const deCima=(d=0)=>olha(MX,3.55+d,12.05+d*.6,Math.PI,-1);
async function abertura(emenda){   // emenda: vem direto da corrida, sem abrir do preto
 cor=corAlvo=1;velAlvo=1;escuro=emenda?0:1;neon=1;cena2d=null;rol=0;fala('','');
 let pp=0;const pisa=(t,v=6.4)=>{if((t*v|0)!==pp){pp=t*v|0;passo()}};
 // PLANO 1, sem corte: atravessa as letras atras do LM, passa por ele, chega na briga, acompanha a queda e tomba na mao
 let foi=0,bat=0;
 await plano(4.1,(k,t)=>{escuro=emenda?0:1-cl(t*3);if(t<2.4)pisa(t);
  const a=sm(t/1.9),b=sm((t-1.55)/1.05),c=sm((t-2.95)/.75);
  trem=t<2.6?.7:trem*decai(.9);rol=.24*c;
  olha(mix(mix(.95,.75,a),mix(1.55,2.75,c),b),mix(mix(1.35,1.45,a),mix(1.25,1.62,c),b),mix(mix(-4.6,2.3,a),mix(5.1,6.5,c),b),mix(mix(-.02,.02,a),.08,b),mix(-.05,-.36,c)-.02*b);
  poe('lmBackRun',t*15,mix(.3,-.12,sm(t/1.3)),0,mix(.5,LMZ,cl(t/2.35)),1.97,{});
  // a briga na beirada
  const s=Math.sin(t*10)*.07,e=cl((t-2.62)/.62);
  if(t<2.62){const v=t*1.55;poe('briga',(v*8|0)%8,1.68+Math.sin(v*6.283)*-.05,0,8.05,1.914,{})}
  else{if(!foi){foi=1;sopro(.35,1.3,400,2000);efeito('golpe_pesado',1);efeito('esforco_cachorro_grande',1);fala('Chaz','PUTA MERDA!');trem=2}
   if(e<.75)poe('frEmp',e<.12?0:e<.24?1:2,1.72+sm(e*3)*.22,0,8.05,1.914,{});else poe('fr',8,1.2-c*.45,0,8.05,1.856,{});
   if(e<1)poe('chCai',0,mix(2.25,MX,e),Math.sin(e*2.6)*1.05-e*e*1.5,mix(8.1,9.55,e),1.8,{flip:1})}
  if(e>=1){if(!bat){bat=1;bum();trem=3;trovao();efeito('golpe_metal',1);efeito('porta_pancada',.8)}pata()}});
 // PLANO 2: pelos olhos de quem ta pendurado
 fala('Frentista','Desculpa! Desculpa, mano!');trem=0;
 await plano(1.5,(k,t)=>{rol=-.05+Math.sin(t*3)*.02;const y=t<.12?-.12:Math.sin(t*5)*.025;
  olha(MX+.25+Math.sin(t*2)*.03,.66+y,10.75,Math.PI+mix(.2,.36,sm(k)),mix(.03,0,k));
  for(const[x,d]of[[MX+.42,0],[MX-.42,.03]])poe('pLongo',0,x,HM+.02+Math.sin(T*23+d*90)*.003,RZ+.03,1.4375,{topo:4,frente:.25,luz:1.1});
  const f=cl((t-.4)/1.1);poe('fr',t<.4?8:(t*17|0)%8,mix(.7,-1.1,f*f),0,8.05,1.856,{flip:t<.4});
  poe(lmCorre(),corre(t,lmCorre()==='lmManca'?8:13),mix(.6,.05,sm(k)),0,mix(3.2,LMZ,sm(k)),1.75)});
 // PLANO 3: o rosto do LM, de baixo. Olha pro frentista, depois pro Chaz
 rol=0;fala('','');
 await plano(1.7,(k,t)=>{olha(mix(-.14,-.05,k),1.02,mix(6.55,6.38,k),Math.PI,.13);const p=t>.95&&t<1.03;
  if(t>.95&&t<.99)nota(300,.06,.08);poe('lmFace',p?4:t<.95?0:1,0,0,LMZ,1.75,{vento:.35,luz:1.2})})}
// PLANO 4, a escolha: nas costas do LM, frentista na esquerda, mao na direita
function escolhaQ(k,t,cai=0,borda=0){rol=0;olha(Math.sin(t*.5)*.03,1.3,mix(2.8,2.94,k),0,-.03);
 poe('lmBack',0,0,.2+Math.sin(t*2)*.012,LMZ,1.62,{vento:.3,luz:1.05});
 poe('fr',(t*3.4|0)%8,mix(-2.3,-2.75,k),0,8.05,1.856,{flip:1,luz:1.2,borda});pata(cai,{luz:1.35,borda})}
let clique=null;
const LIM=6,LIM_TARDE=4,MUITO=3;   // segundos pra escolher; com MUITO erros ou mais na corrida o LM chega tarde e sobra LIM_TARDE
async function decisao(){
 fala('','');velAlvo=.07;corAlvo=.3;sopro(.8,.5,1500,120);if(filtro)filtro.frequency.linearRampToValueAtTime(420,ac.currentTime+.6);
 await plano(.85,(k,t)=>escolhaQ(0,t));
 let r=null,ult=9,bat=0;clique=q=>{r=q};const lim=machucado>=MUITO?LIM_TARDE:LIM;$('pc').textContent=lim;$('a').hidden=$('b').hidden=$('ch').hidden=false;const an=[...$('s').querySelectorAll('.r')];
 const rr=rodada;let t=0;
 await new Promise((ok,nao)=>{passoFn=dt=>{if(rr!==rodada){passoFn=null;return nao('fim')}t+=dt;const k=cl(t/lim);$('pc').textContent=Math.max(1,Math.ceil(lim-t));
   an.forEach(a=>{a.setAttribute('stroke-dashoffset',Math.round(k*48)/48*100);a.setAttribute('stroke',k>.66?'#ff4a3d':'#ffd23e')});
   const s=Math.ceil(lim-t);if(s<ult){ult=s;nota(s<3?880:620,.07,.34)}bat-=dt;if(bat<0){bat=mix(.95,.38,k);bum();setTimeout(bum,130);escuro=.12}escuro*=.9;
   quadro=()=>escolhaQ(k,t+.85,k*.1,cl(t*3)*(.75+.25*Math.sin(t*6)));if(r||k>=1){passoFn=null;ok()}}});
 clique=null;escuro=0;$('a').hidden=$('b').hidden=$('ch').hidden=true;velAlvo=1;corAlvo=1;if(filtro)filtro.frequency.linearRampToValueAtTime(5200,ac.currentTime+.3);return r}
const pergunta=ops=>new Promise((ok,nao)=>{const r=rodada;$('q').replaceChildren(...ops.map((o,i)=>{const b=document.createElement('button');b.textContent=o;b.onclick=()=>{$('q').replaceChildren();nota(500,.08,.15);passoFn=null;ok(i)};return b}));const p=quadro;let t=0;passoFn=dt=>{if(r!==rodada){passoFn=null;$('q').replaceChildren();return nao('fim')}t+=dt}});
async function puxar(){
 sopro(.3,.6,400,1200);await plano(.6,(k)=>{olha(mix(0,1.75,sm(k)),mix(1.3,1.4,k),mix(2.94,5.2,sm(k)),mix(0,.1,k),mix(-.03,-.17,k));poe('lmBackRun',k*9,mix(0,2.05,sm(k)),0,mix(LMZ,7.9,sm(k)),1.97);poe('fr',(k*10|0)%8,mix(-2.75,-4.9,k),0,8.05,1.856,{flip:1});pata(.1)});
 let pegou=0;await plano(2.4,(k,t)=>{if(t>.42&&!pegou){pegou=1;bum();trem=6;efeito('golpe_acerta',1);efeito('golpe_metal',.8);nota(180,.3,.2,'triangle',360)}trem*=decai(.88);deCima();mortos(.6);const s=t>.8?-sm((t-.85)/1.5)*1.05:t>.3?.07:.03;pendurado(s,t>.42,sm(t/.42))});
 trem=0;fala('Chaz','Tu veio.');
 await plano(2.8,(k,t)=>{olha(mix(2.2,2,k),1.05,mix(4.5,4.9,k),0,-.03);poe('chSit',0,2.6,0,8.1,1.75,{flip:1});poe('lmReach',0,1.45,0,8,1.75)});
 fala('','O frentista olha pra trás, vê que deu certo e some com o galão.');
 await plano(3.2,(k,t)=>{olha(mix(-8.6,-10,k),1.2,4.3,-.1,-.03);poe('fr',t<1.6?8:(corre(t,16)|0)%8,t<1.6?-10.4:mix(-10.4,-15.2,(t-1.6)/1.6),0,8.05,1.856,{flip:t>=1.6})});
 return ['O Chaz tá vivo','A confiança do Chaz em ti subiu. O sítio vai ter um galão a menos.']}
async function atras(){let pp=0;
 fala('','');await plano(2,(k,t)=>{if((t*7|0)!==pp){pp=t*7|0;passo()}trem=.7;const b=sm(k);olha(mix(0,-10.6,b),mix(1.3,1.25,k),mix(2.94,3.6,b),mix(0,-.18,Math.sin(b*3.1)),mix(-.03,-.04,b));poe(lmCorre(),corre(t),mix(0,-10.9,b),0,mix(LMZ,7.2,b),1.75,{flip:1});poe('fr',(corre(t,18)|0)%8,mix(-2.75,-13.6,b),0,8.05,1.856,{flip:1})});
 trem=0;fala('Frentista','É pro gerador. Meu pai respira por aparelho.');
 const enc=(k,t)=>{olha(-12.4,1.1,4.2,0,-.03);poe('fr',8,-13.6+Math.sin(T*40)*.015,0,8.05,1.856);poe('lmIdle',T*3,-11.4,0,7.9,1.856,{flip:1,vento:.3})};
 await plano(2.6,enc);const toma=await pergunta(['Tomar o galão','Deixar com ele']);res.toma=toma===0;
 fala('Frentista',toma===0?'...':'Teu amigo. Vai. VAI!');await plano(1.7,enc);
 fala('','');await plano(.5,k=>{escuro=k;enc(k)});
 await sozinho('Achei que tu vinha.');
 return ['Ele subiu sozinho','A confiança do Chaz em ti caiu muito.'+galao(toma)]}
async function sozinho(f){let d=0;await plano(4.2,(k,t)=>{escuro=1-cl(t*2);olha(mix(1.4,1.9,k),1.1,mix(4,4.7,k),.05,-.03);poe('chSit',t>1.5?1:0,MX,0,8.1,1.75);if(!d&&t>1.3){d=1;fala('Chaz',f)}})}
/* ---------- DEPOIS DE CADA FINAL: Rilley chega correndo, sem folego (pedido e falas aprovados pelo LM, 22/12/2026) ----------
   Cada item: [quem, texto, segundos, gesto]. Texto vazio e so um momento em cena. antes = antes de Rilley aparecer. */
const FALAS_RILLEY={
 puxar:{antes:[['Chaz','Se não fosse eu, tu tinha pego ele.'],['LM','É. Vai empurrar o carro.',0,'praChaz']],
  depois:[['Rilley','Eu ouvi... o grito.',1.8,'arfa'],['Rilley','',.8,'arfa'],['Rilley','Cadê o galão?',1.6,'arfa'],['Chaz','',.6,'boca'],['LM','Escorregou da minha mão.'],['pata','',1.4],['LM','',1.1,'calado'],['Rilley','...Tá. Desce, que tá enchendo lá embaixo.']]},
 tomou:{antes:[],
  depois:[['Rilley','Pegou!',1.6,'feliz'],['Chaz','Quantos litros?'],['LM','Vinte.',0,'praChaz'],['Chaz','Tá barato.'],['todos','',2.8,'levanta'],['Rilley','',1.7,'murcha']]},
 deixou:{antes:[],
  depois:[['Rilley','Cadê o galão?',1.7,'arfa'],['LM','Deixei com ele. É pro pai dele.'],['Chaz','Então tu me largou por nada.'],['Rilley','Largou onde?'],['todos','',1.5],['beirada','',2]]},
 tempo:{antes:[['LM','Eu travei, mano.',0,'praChaz'],['Chaz','Eu vi.']],
  depois:[['Rilley','O que aconteceu?',1.8,'arfa'],['Chaz','Pergunta pro LM. Ele viu tudo.'],['todos','',2.8,'desce']]}};
// so quando o LM chegou machucado e tarde (MUITO avisos perdidos ou mais): entra antes de tudo
const FALAS_FERIDO={puxar:[['Chaz','Tu tá pior que eu, mano.'],['LM','Eu caí em tudo. Tudo.',0,'praChaz']],outro:[['LM','Eu tô todo arrebentado, mano.',0,'praChaz'],['Chaz','Eu tava pendurado.']]};
// caras: os desenhos parados do jogo com a boca e a emocao das folhas de rosto dele. O Chaz sentado e o da cutscene, com boca e a pata ralada
function caras(pega,tela){const monta=(nome,id,lista)=>{const c=tela(52*lista.length,64),x=c.getContext('2d'),R=ROSTOS.personagens[id];lista.forEach(([em,boca],i)=>{x.drawImage(imgs[id+'Parado'],0,0,52,64,i*52,0,52,64);if(em)x.drawImage(imgs[R.folha],ROSTOS.emocoes.indexOf(em)*104,0,52,64,i*52,0,52,64);if(boca)x.drawImage(imgs[R.folha],(ROSTOS.emocoes.length*2+boca-1)*52,0,52,64,i*52,0,52,64)});pega(nome,c,52)};
 const L=[[0,0],[0,1],[0,2]];monta('lmPara','lm',L);monta('chPara','chaz',L);monta('rilPara','rilley',[...L,['feliz',0],['feliz',2],['triste',0]]);
 const s=A.chSit,d=new Uint8ClampedArray(240*64*4),cor=(x,y,c)=>{const i=(y*240+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255};
 for(let q=0;q<3;q++)for(let y=0;y<64;y++)for(let x=0;x<80;x++){const i=(y*s.w+Math.min(q,1)*80+x)*4,j=(y*240+q*80+x)*4;for(let k=0;k<4;k++)d[j+k]=s.d[i+k]}
 for(let x=0;x<4;x++)for(let y=0;y<3;y++)if(!(y===2&&(x===0||x===3)))cor(160+49+x,37+y,y===2?[196,84,120]:[24,12,34]);
 for(const q of[1,2])for(const[x,y]of[[49,44],[50,45],[51,46],[49,47],[52,44],[53,45]])cor(q*80+x,y,(x+y)%3?[190,40,52]:[120,22,36]);
 A.chSenta={d,w:240,h:64,fw:80,n:3}}
// folego de gato: pares curtos e agudos de ar, sem voz de gente
const arfa=f=>{sopro(.08,.75*f,3000,4300);setTimeout(()=>sopro(.11,.95*f,3800,1900),105)};
async function rilleyChega(fim){
 artesDoJogo();fala('','');trem=0;rol=0;velAlvo=corAlvo=1;
 const roteiro=FALAS_RILLEY[fim],puxou=fim==='puxar',antes=[...(machucado>=MUITO?FALAS_FERIDO[puxou?'puxar':'outro']:[]),...roteiro.antes];
 const LX=puxou?1.35:.75,LQ=puxou?7.9:7.5,CX=puxou?2.6:MX,PARA=-1.15,RQ=7.55,CH=1.15;let pp=-1,ar=0,chegaLM=puxou?1:0,chegou=0;
 // quem esta em cena. fala: quem mexe a boca; g: o gesto do momento
 const boca=(t,q)=>q?1+(t*9|0)%2:0;
 const turma=(t,quem='',g='')=>{
  const sai=g==='levanta'||g==='desce',s=sai?cl((t-1.35)/1.4):0,olhaR=chegou||g==='olha',lmVira=olhaR&&g!=='praChaz'&&!sai;
  if(sai&&t>.75){if(s<1||g!=='desce')poe(s>0?'chAnda':'chPara',s>0?t*10:0,CX+s*4.2,-.03,8,1.75,{flip:0})}
  else poe('chSenta',quem==='Chaz'||g==='boca'?boca(t,1)===1?2:1:chegou||g?1:0,CX,0,8.1,1.75,{flip:puxou||olhaR});
  const correndo=chegaLM<1,x=correndo?mix(-2.6,LX,1-(1-chegaLM)**1.5):LX;
  if(correndo)poe(lmCorre(),t*11,x,0,LQ,1.75,{});
  else if(g==='levanta'&&t<1.5)poe('lmReach',t>.25?1:0,LX+.35,0,LQ,1.75,{});   // estende a pata; o Chaz nao pega
  else if(g==='calado')poe('lmFace',t>.55?1:0,x,0,LQ,1.856,{flip:1,vento:.3});
  else poe('lmPara',boca(t,quem==='LM'),x,0,LQ,1.856,{flip:lmVira,vento:.3});
  if(fim==='tomou')poe('lata',0,x+(lmVira?-.5:.5)*(g==='levanta'&&t<1.5?-1.2:1),correndo?.12+Math.abs(Math.sin(t*11))*.06:0,LQ-.05,16*PXU,{luz:1.3,flip:1});
  if(chegou){const cansado=g==='arfa'||chegou<2;
   if(cansado){poe('rilleyCansado',t*5.5,PARA,-.05,RQ,1.75,{luz:1.15});if(t>ar){ar=t+.32;arfa(quem==='Rilley'?.5:.9)}bafo(t)}
   else poe('rilPara',g==='feliz'?3+(t*8|0)%2:g==='murcha'?t<.45?3:t<.9?0:5:boca(t,quem==='Rilley'),PARA,-.04,RQ,1.75,{luz:1.15})}};
 const bafo=t=>{for(let i=0;i<3;i++){const v=(t*1.6+i/3)%1,p=proj(PARA+.5+v*.5,.68+v*.25,RQ-.1);lista.push([p[2]-.3,()=>{const r=F*(.05+v*.1)/p[2],a=.5*(1-v);if(placa){placa.bola(1,p[0],p[1],r,r,[.75,.8,.95],a);return}for(let y=p[1]-r|0;y<=p[1]+r;y++)for(let x=p[0]-r|0;x<=p[0]+r;x++){const d=((x-p[0])**2+(y-p[1])**2)/(r*r);if(d<1&&x>=0&&x<W&&y>=0&&y<H){const i=y*W+x;R[i]=mix(R[i],.75,a*(1-d*.6));G[i]=mix(G[i],.8,a*(1-d*.6));B[i]=mix(B[i],.95,a*(1-d*.6))}}}])}};   // o bafo no frio da chuva
 // a camera vai pra quem fala
 const CAM={Rilley:k=>olha(mix(-.75,-.88,k),mix(.86,.82,k),mix(5,5.2,k),-.05,.02),LM:k=>olha(LX+mix(.16,.08,k),1,LQ-mix(3,2.85,k),0,0),
  Chaz:k=>olha(CX-mix(.3,.2,k),.78,8.1-mix(3.2,3.05,k),.02,0),todos:k=>olha(mix(.62,.75,k),1.02,mix(3.2,3.35,k),0,-.02),
  pata:k=>olha(CX-.3,mix(.62,.55,k),8.1-mix(1.75,1.6,k),0,-.06),beirada:k=>olha(mix(.6,1.6,k),mix(1.6,2.1,k),mix(7.7,8.9,k),.1,mix(-.4,-1.18,sm(k*1.5)))};
 const toca=async L=>{for(const[quem,texto,seg,g]of L){ar=0;if(quem==='Rilley'&&g!=='arfa')chegou=2;fala(texto?quem:'',texto);if(g==='boca')nota(210,.06,.06);
   await plano(seg||Math.max(1.6,.8+texto.length*.058),(k,t)=>{CAM[quem](sm(k));if(quem==='beirada')mortos(.3);else turma(t,texto&&g!=='feliz'?quem:'',g)})}fala('','')};
 if(antes.length){   // os dois sozinhos primeiro
  const c={...cam};await plano(puxou?.7:1.3,(k,t)=>{const q=sm(k),x=(LX+CX)/2-.1;escuro=puxou?1-cl(t*2.5):0;if(puxou)olha(x,.98,4.5+k*.1,0,-.02);else olha(mix(c.x,x,q),mix(c.y,.98,q),mix(c.z,4.4,q),mix(c.yaw,0,q),-.02);chegaLM=puxou?1:cl(t/.95);turma(t)});
  chegaLM=1;escuro=0;await toca(antes)}
 // Rilley: passos na agua, os dois viram, entra pela esquerda e para
 {const c={...cam},ja=chegaLM>=1;if(antes.length){c.x=(LX+CX)/2;c.y=1;c.z=4.5;c.yaw=0;c.pit=-.02}
  await plano(2.7,(k,t)=>{const q=sm((t-.2)/1.5);olha(mix(c.x,.62,q),mix(c.y,1.02,q),mix(c.z,3.2,q),mix(c.yaw,0,q),mix(c.pit,-.02,q));
   if(!ja)chegaLM=cl(t/.85);const u=cl((t-.55)/CH),n=t*15|0;chegou=t>.95?1:0;const tem=u>=1;
   if(tem)turma(t-.55-CH);else{chegou=0;turma(t,'',t>.95?'olha':'');if(t>.15&&(n>>2)!==pp){pp=n>>2;passo()}poe('rilleyCorrer',t*15,mix(-9,PARA,1-(1-u)**1.7),0,RQ,1.75,{luz:1.15})}});
  chegaLM=chegou=1}
 ar=0;await plano(1.5,(k,t)=>{CAM.Rilley(sm(k));turma(t,'','arfa')});
 await toca(roteiro.depois);
 fala('','')}
const galao=q=>q===0?' O galão é de vocês.':' O galão ficou com o frentista.';
async function parado(){fala('Frentista','AJUDA ELE, PORRA!');corAlvo=.6;
 await plano(1.2,(k,t)=>{escolhaQ(1,t,.1);lista.length=0;poe('lmBack',0,0,.2,LMZ,1.62,{vento:.3,luz:1.05});poe('fr',8,-2.75,0,8.05,1.856);pata(.1)});
 velAlvo=.5;fala('','');let g=0;await plano(3.4,(k,t)=>{deCima();mortos(.7);trem*=decai(.9);
  if(t>.7&&!g){g=1;trem=5;bum()}
  const s=t<.7?t*.07:t<.95?.05+(t-.7)*.4:t<1.7?.15:.15-sm((t-1.7)/1.6)*1.15;if(t>1.7&&g===1){g=2;velAlvo=1}pendurado(s,t>.7)});
 trem=0;await plano(.35,k=>{escuro=k;deCima();mortos(.7);pendurado(-1,1)});
 await sozinho('Tava todo mundo olhando.');
 return ['Ele subiu sozinho','Ninguém escolheu. A confiança do Chaz em ti caiu muito, e o frentista fugiu com o galão.']}
async function joga(op){rodada++;const r=rodada;som();ac?.resume?.();await carrega;$('m').hidden=true;$('q').replaceChildren();fala('','');['a','b','ch',...FLU].forEach(i=>$(i).hidden=true);corrida=noPatio=false;escuro=0;trem=0;rol=0;cena2d=null;vel=velAlvo=1;cor=corAlvo=1;
 res={};marcaLM(0);dor=0;try{if(op.desde==='abertura')await abertura();else{if(op.desde!=='corrida')await chegada();await correr();await abertura(1)}const d=await decisao();res.machucado=machucado;res.escolha=d==='a'?'atras':d==='b'?'puxar':'tempo';if(aoDecidir)aoDecidir(res.escolha,machucado);const f=await(d==='a'?atras:d==='b'?puxar:parado)();
  await rilleyChega(res.escolha==='atras'?res.toma?'tomou':'deixou':res.escolha);
  fala('','');cena2d=null;{const e=quadro;await plano(.5,k=>{e&&e();escuro=Math.max(escuro,k*.72)})}fim(...f)}catch(e){if(e!=='fim')throw e}}
let res={};
function fim(t,p){t=nomes(t);p=nomes(p);$('m').hidden=false;$('m').querySelector('h1').textContent=t;$('m').querySelector('p').textContent=p;const b=document.createElement('button');b.textContent='Continuar';b.onclick=()=>{parar();aoFim(res)};$('m').querySelector('div').replaceChildren(b)}
$('a').onclick=()=>clique&&clique('a');$('b').onclick=()=>clique&&clique('b');
const tecla=e=>{const esq=e.key==='ArrowLeft'||e.code==='KeyA',dir=e.key==='ArrowRight'||e.code==='KeyD';
 if(aperta&&!e.repeat&&(esq||dir||e.code==='Space'||e.key==='Enter'||/^Arrow/.test(e.key)||/^Key[WS]$/.test(e.code))){e.preventDefault();aperta(esq?0:dir?1:-1);return}
 if(!clique)return;if(e.key==='ArrowLeft'||e.code==='KeyA')clique('a');if(e.key==='ArrowRight'||e.code==='KeyD')clique('b')};
/* ---------- A CHEGADA E A CORRIDA (antes da cutscene aprovada; pedido do LM em 22/12/2026, com Detroit de base) ----------
   Tudo no mesmo mundo: a rota vem de z=-156 ate o telhado do posto (z=0), que e onde a cutscene comeca. O LM corre sozinho;
   quem joga so responde: anel fechando em cima do obstaculo e duas escolhas de caminho. O frentista guarda distancia dele,
   nao da pra alcancar nem passar. Errar custa tempo (tropeca, ou fica pendurado e sobe), nunca reinicia.
   NADA fica lento aqui (LM, 23/12/2026): o aviso aparece com o LM correndo e o anel fecha quando ele chega no obstaculo, 1,3 s
   depois ou mais. Camera lenta so na escolha entre o Chaz e o frentista (decisao). Os cortes de camera caem antes do aviso, nunca no meio. */
let extra=null,corrida=false,noPatio=false,becoZ=-116,E=null,aperta=null;
const FLU=['p','r1','r2','rt'],VEL=7.4,Z0=-166,LX0=-5,LX1=6.2,CX0=7.6,CX1=13.6;
// os telhados do caminho: comeco, fim, altura. O do Chaz corre do lado, com os mesmos vaos
const TRECHOS=[[Z0,-118,.6],[-114.4,-84,0],[-80.6,-52,1.5],[-44,-24.4,1],[-20.8,-5.3,.4]],PONTE={a:-52.2,b:-43.8,x:4.9,h:1.02};
const TEL=[],TT=[];
TRECHOS.forEach(([a,b,h],i)=>{TEL.push({z0:a,z1:b,h,x0:LX0,x1:LX1,lx:[-3.9,5.4,-4,5.5,-3.7][i],lz:b-7,lz2:i?b-7:-153,c:[[1,1,1],[.95,1,1.08],[1.12,1,.92],[.86,1.02,.86],[1,1,1]][i]});
 TEL.push({z0:a+(i?.5:0),z1:b+(i<4?-.3:0),h:h-.3,x0:CX0,x1:CX1,lx:12.8,lz:a+9,lz2:i?a+9:-137,c:[.86,.92,1.1]})});
const chaoEm=z=>{for(const[a,b,h]of TRECHOS)if(z>=a&&z<=b)return h;return z>0?0:GY};
/* o que tem no caminho, na ordem. a = onde sai do chao, b = onde pisa, abre = quanto antes o aviso aparece (10 = 1,35 s correndo), em = onde ele flutua */
const EVENTOS=[
 {tipo:'rota',a:-164.7,ops:[['DIRETO, MAS','ARRISCADO',-1.2],['CONTORNAR,','MAIS LENTO',5]],em:-148},
 {tipo:'pulo',nome:'PULA!',rota:0,a:-139.5,b:-136.1,z0:-138.4,z1:-137.4,topo:1.03,H:1.4,abre:10.1,em:[1.9,1.5,-138.2]},
 {tipo:'vao',nome:'PULA!',a:-118.3,b:-113.9,H:1.2,abre:9.9,em:[.8,.5,-114.4]},
 {tipo:'baixo',nome:'ABAIXA!',a:-94.8,b:-90.6,abre:10.2,em:[.6,1.5,-93]},
 {tipo:'vao',agarra:1,a:-84.3,b:-80.1,H:1.25},
 {tipo:'rota',a:-79.4,ops:[['PULAR, MAIS','ARRISCADO',-1],['PELA TÁBUA,','MAIS LENTO',5]],em:-62},
 {tipo:'vao',nome:'PULA!',rota:1,a:-52.4,b:-43.4,H:2,abre:10.2,grande:1,em:[1,1.6,-46.5]},
 {tipo:'pulo',nome:'PULA!',a:-33.7,b:-30.5,z0:-32.6,z1:-31.7,topo:.85,H:1.25,abre:9.65,em:[.8,1.75,-32.3]},
 {tipo:'vao',a:-24.7,b:-20.3,H:1.1},
 {tipo:'vao',nome:'PULA!',a:-5.6,b:.12,H:1.25,abre:9.9,fim:1,em:[.86,2.75,-.55]}];
const arco=(e,z,H=e.H)=>{const u=cl((z-e.a)/(e.b-e.a));return mix(chaoEm(e.a),chaoEm(e.b),u)+4*H*u*(1-u)};
// altura de quem faz o caminho sem errar (frentista e Chaz); no cano o frentista passa por cima
const rota=(z,ch)=>{for(const e of EVENTOS)if(z>e.a&&z<e.b&&(e.tipo==='vao'||!ch))return{y:arco(e,z,e.H||2),voa:1};return{y:chaoEm(z),voa:0}};
const lmX=z=>{let x=mix(mix(.75+.45*Math.sin(z*.13),.86,sm((z+20)/12)),.3,sm((z+1.2)/1.6));if(!E)return x;
 if(E.rotas[0])x=mix(x,4.6,sm((z+147)/5.5)*(1-sm((z+134)/8)));if(E.rotas[1])x=mix(x,PONTE.x,sm((z+62.5)/8)*(1-sm((z+43)/8)));return x};
const frX=z=>{const x=.6+1.7*Math.sin(z*.17+.8),j=(c,l)=>sm(2-Math.abs(z-c)/l);return mix(mix(x,.75,j(-107,3)),.86,j(-.5,2.5))};   // no varal e no letreiro ele passa pelo meio
/* telhado da corrida: um raio por pixel, como no telhado do posto */
let TN=0,TA=0,TB=0;   // TA e TB: de onde ate onde tem telhado nesta linha
function linhaTelhados(dy,zr){TN=0;TA=1e9;TB=-1e9;if(dy>-1e-4)return;const{c,s}=C,u0=(.5-W/2)/F;
 for(const r of TEL){if(cam.y<=r.h)continue;const k=(r.h-cam.y)/dy;if(k>140)continue;let a=0,b=W-1;
  // o ponto anda em linha reta ao longo da linha da tela: da pra saber de onde ate onde o telhado aparece
  for(const[o,d,lo,hi]of[[cam.x+(u0*c+zr*s)*k,c*k/F,r.x0,r.x1],[cam.z+(-u0*s+zr*c)*k,-s*k/F,r.z0,r.z1]]){if(Math.abs(d)<1e-7){if(o<lo||o>hi)b=-1;continue}const p=(lo-o)/d,q=(hi-o)/d;a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q))}
  if(b>=a){const m=TT[TN]||(TT[TN]={});m.k=k;m.a=a;m.b=b;m.r=r;TN++;TA=Math.min(TA,a);TB=Math.max(TB,b)}}}
function telhadoCorrida(i,x,wx,wz,lim,li){let t=lim,b=null;
 for(let j=0;j<TN;j++){const m=TT[j];if(x>=m.a&&x<=m.b&&m.k<t){t=m.k;b=m.r}}
 if(!b)return false;const X=cam.x+wx*t,Q=cam.z+wz*t,ti=((Q*16|0)&255)*256+((X*16|0)&255),v=TF[ti],p=TP[ti],dx=X-b.lx,dz=Math.min(Math.abs(Q-b.lz),Math.abs(Q-b.lz2)),
  lu=1.5/(1+(dx*dx+dz*dz)*.07),n=neon/(1+Q*Q*.012),f=1/(1+t*t*.0009),bo=Math.min(X-b.x0,b.x1-X,Q-b.z0,b.z1-Q)<.28?1.45:1;
 let r=v*(.40+.42*n+.62*lu)*b.c[0]*bo,q=v*(.46+.1*n+.52*lu)*b.c[1]*bo,l=v*(.7+.1*n+.3*lu)*b.c[2]*bo;
 if(p>0&&bo===1){const w=.6+.13*Math.sin(X*5+Q*9+T*5)+.07*Math.sin(X*13-T*8),k=p*.8;r+=(.07+(n*.5+lu*.4)*w-r)*k;q+=(.09+(n*.08+lu*.4)*w-q)*k;l+=(.19+(n*.12+lu*.22)*w-l)*k}
 R[i]=.13+(r-.13)*f+li*.22;G[i]=.145+(q-.145)*f+li*.25;B[i]=.26+(l-.26)*f+li*.32;Z[i]=t;return true}
/* parede ou tampo chapado, com corte perto da camera. eixo 0: x fixo, 1: z fixo, 2: y fixo. tex 1 = janelas, 2 = pano no varal */
function chapa(eixo,pos,a0,a1,b0,b1,c,s,tex=0,e=0){
 const pts=eixo===0?[[pos,b0,a0],[pos,b0,a1],[pos,b1,a1],[pos,b1,a0]]:eixo===1?[[a0,b0,pos],[a1,b0,pos],[a1,b1,pos],[a0,b1,pos]]:[[a0,pos,b0],[a1,pos,b0],[a1,pos,b1],[a0,pos,b1]];
 const v=pts.map(([x,y,z])=>{const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z,zr=dx*C.s+dz*C.c;return[dx*C.c-dz*C.s,dy*C.cp-zr*C.sp,dy*C.sp+zr*C.cp]}),o=[];
 for(let i=0;i<4;i++){const p=v[i],q=v[(i+1)&3];if(p[2]>.15)o.push(p);if((p[2]>.15)!==(q[2]>.15)){const k=(.15-p[2])/(q[2]-p[2]);o.push([mix(p[0],q[0],k),mix(p[1],q[1],k),.15])}}
 if(o.length<3)return;
 // 1/distancia e reta na tela: sai do plano da parede
 const n=[0,0,0],m=[v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]],w=[v[3][0]-v[0][0],v[3][1]-v[0][1],v[3][2]-v[0][2]];
 n[0]=m[1]*w[2]-m[2]*w[1];n[1]=m[2]*w[0]-m[0]*w[2];n[2]=m[0]*w[1]-m[1]*w[0];const K=n[0]*v[0][0]+n[1]*v[0][1]+n[2]*v[0][2];if(Math.abs(K)<1e-6)return;
 const P=o.map(p=>[W/2+F*p[0]/p[2],H/2-F*p[1]/p[2]]);if(placa){placa.chapa8(P,o,eixo,pos,c[0]*s,c[1]*s,c[2]*s,tex,e);return}let y0=1e9,y1=-1e9;for(const p of P){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
 const folga=rol?8:0;y0=Math.max(BAR-folga,Math.ceil(y0-.5));y1=Math.min(H-BAR-1+folga,Math.floor(y1-.5));const l=luz*.33*(1-e),kx=n[0]/F/K,cr=c[0]*s,cg=c[1]*s,cb=c[2]*s,lg=l*1.08,lb=l*1.35,Cs=C.s,Cc=C.c,camx=cam.x,camy=cam.y,camz=cam.z;let ju0=NaN,jv0=NaN,jj=0;   // a janela da conta anterior: o sorteio de acesa ou apagada so muda de janela em janela
 for(let y=y0;y<=y1;y++){const Y=y+.5;let xa=1e9,xb=-1e9;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];if((p[1]<=Y)!==(q[1]<=Y)){const x=p[0]+(q[0]-p[0])*(Y-p[1])/(q[1]-p[1]);if(x<xa)xa=x;if(x>xb)xb=x}}
  const x0=Math.max(0,Math.ceil(xa-.5)),x1=Math.min(W-1,Math.floor(xb-.5)),vv=(H/2-Y)/F,dy=C.sp+vv*C.cp,zr=C.cp-vv*C.sp;let id=(n[0]*(x0+.5-W/2)/F+n[1]*vv+n[2])/K,r=cr,q=cg,b=cb,m=-9;
  for(let x=x0,i=y*W+x0;x<=x1;x++,i++,id+=kx){const d=1/id;if(d>=Z[i]||d<=0)continue;Z[i]=d;const f=e?1:1/(1+d*d*.0009);
   if(tex&&!(leve&&x===m+1)){r=cr;q=cg;b=cb;m=x;const u=(x+.5-W/2)/F,al=eixo===0?camz+(-u*Cs+zr*Cc)*d:camx+(u*Cc+zr*Cs)*d,h=camy+dy*d;
    if(tex===2){const k=.72+.2*Math.sin(al*7+T*4+pos)+.13*Math.sin(al*17-T*3)+.1*Math.sin(h*3+T*5);r*=k;q*=k;b*=k}
    else{const ju=al*.45+pos*.37,jv=(h+20)*.42,cu=Math.floor(ju),cw=Math.floor(jv),fu=ju-cu,fv=jv-cw,N=N3[((h*22|0)&255)*256+((al*22|0)&255)],ha=(h-GY)/6,k=(.62+.38*(ha<0?0:ha>1?1:ha))*(.75+.5*N);r*=k;q*=k;b*=k;
     if(h>-5.2&&fu>.3&&fu<.72&&fv>.25&&fv<.75){if(cu!==ju0||cw!==jv0){const a=Math.sin(cu*12.9+cw*78.2+pos*3.1)*43758;jj=a-Math.floor(a);ju0=cu;jv0=cw}const j=jj;if(j<.17){r=j<.12?.78:.3;q=j<.12?.55:.5;b=j<.12?.24:.6}else{r=.05;q=.06;b=.12}if(fv<.3){r+=.08;q+=.09;b+=.14}}
     else if(fv<.06){r*=.6;q*=.6;b*=.6}
     if(h<-1){const z=eixo===1?0:al-becoZ,j=.5*cl((-1-h)/5)/(1+z*z*.1);r+=j*.5;q+=j*.36;b+=j*.16}}}
   R[i]=.13+(r-.13)*f+l;G[i]=.145+(q-.145)*f+lg;B[i]=.26+(b-.26)*f+lb}}}
function bloco(x0,y0,z0,x1,y1,z1,c,tex=0,e=0){if(Math.max(z0-cam.z,cam.z-z1,0)>95||(C.c>.9&&z1<cam.z)||(C.c<-.9&&z0>cam.z))return;
 if(cam.z<z0)chapa(1,z0,x0,x1,y0,y1,c,1,tex,e);else if(cam.z>z1)chapa(1,z1,x0,x1,y0,y1,c,.7,tex,e);
 if(cam.x<x0)chapa(0,x0,z0,z1,y0,y1,c,.72,tex,e);else if(cam.x>x1)chapa(0,x1,z0,z1,y0,y1,c,.66,tex,e);
 if(cam.y>y1)chapa(2,y1,x0,x1,z0,z1,c,e?.8:1.3,0,e);else if(cam.y<y0)chapa(2,y0,x0,x1,z0,z1,c,.4,0,e)}
/* os predios em volta. Nada passa de z=-5: dali pra frente e o posto da cutscene */
const VIZ=[];{const c=[[.25,.28,.42],[.3,.27,.36],[.22,.27,.38],[.29,.3,.44]];
 for(const[x0,x1,mn,mx]of[[-24,-11,-2.5,4.5],[17.5,30,1,9]]){let z=-184,i=0;while(z<-14){const w=9+rnd()*9,h=mn+rnd()*(mx-mn);VIZ.push([x0,z,x1-rnd()*1.5*(x0<0?1:0),Math.min(-6,z+w),h,c[(i++)%4]]);z+=w+1.6}}}
/* coisas de telhado */
const FERRO=[.24,.26,.36];
const caixaAr=(x,h,z,l=1.7,a=.95,p=1.2)=>{bloco(x,h,z,x+l,h+a,z+p,[.6,.64,.74]);bloco(x+.12,h+a,z+.12,x+l-.12,h+a+.08,z+p-.12,[.3,.32,.4]);if(cam.z<z){chapa(1,z-.01,x+.2,x+l*.62,h+.15,h+a-.15,[.13,.14,.2],1);chapa(1,z-.02,x+.3,x+l*.55,h+a*.47,h+a*.55,[.5,.53,.62],1)}};
const poste=(x,h,z)=>{bloco(x-.05,h,z-.05,x+.05,h+2.5,z+.05,FERRO);bloco(x-.22,h+2.4,z-.12,x+.22,h+2.62,z+.12,[1,.86,.55],0,1)};
const tanque=(x,h,z)=>{for(const[i,j]of[[0,0],[1.7,0],[0,1.7],[1.7,1.7]])bloco(x+i,h,z+j,x+i+.14,h+1.5,z+j+.14,FERRO);bloco(x-.1,h+1.5,z-.1,x+1.95,h+3.1,z+1.95,[.38,.42,.6]);bloco(x-.2,h+3.1,z-.2,x+2.05,h+3.25,z+2.05,[.26,.28,.4]);bloco(x-.12,h+2.1,z-.12,x+1.97,h+2.25,z+1.97,FERRO)};
// varal: [x0,x1,cor,quanto cai]. O pano no meio do caminho levanta quando o LM passa
const varal=(h,z,panos)=>{for(const x of[LX0+.4,LX1-.5])bloco(x,h,z,x+.1,h+2.35,z+.1,FERRO);chapa(1,z+.05,LX0+.4,LX1-.4,h+2.2,h+2.24,[.6,.62,.7],1);
 for(const[a,b,c,q,meio]of panos){let g=q;if(meio&&E)g=mix(q,.4,Math.max(sm((E.z-z+1.1)/.9),sm(1.6-Math.abs(E.fz-z)/.9)));chapa(1,z,a,b,h+2.2-g,h+2.2,c,1,2)}};
const outdoor=(x,h,z)=>{for(const i of[.3,2.9])bloco(x+i,h,z+.1,x+i+.14,h+1.4,z+.24,FERRO);bloco(x,h+1.3,z,x+3.3,h+3.5,z+.12,[.5,.47,.4]);if(cam.z<z){const w=z-.02,p=(a,b,c,d,k)=>chapa(1,w-.01*k[3],x+a,x+b,h+c,h+d,k,1,0,1);
  p(.1,3.2,1.4,3.4,[.5,.44,.33,0]);p(.1,3.2,2.95,3.4,[.55,.13,.1,1]);p(.1,3.2,1.4,1.55,[.6,.45,.12,1]);p(.45,1.15,1.75,2.55,[.58,.12,.1,1]);p(.6,.9,2.55,2.7,[.2,.12,.1,1]);p(1.45,2.9,2.4,2.55,[.2,.18,.2,1]);p(1.45,2.6,2.1,2.22,[.3,.27,.26,1]);p(1.45,2.75,1.82,1.94,[.3,.27,.26,1])}
 for(const i of[.7,2.4])bloco(x+i,h+3.62,z-.3,x+i+.25,h+3.7,z-.1,[1,.9,.62],0,1)};
const canteiro=(x0,x1,h,z,p)=>bloco(x0,h,z,x1,h+.5,z+p,[.4,.27,.2]);
function cidade(){
 for(const[x0,z0,x1,z1,h,c]of VIZ)bloco(x0,GY,z0,x1,h,z1,c,1);
 for(const t of TEL){bloco(t.x0,GY,t.z0,t.x1,t.h-.001,t.z1,t.x0<0?[.36,.38,.54]:[.3,.32,.48],1);
  bloco(t.x0,t.h,t.z0,t.x0+.22,t.h+.3,t.z1,[.34,.38,.54]);bloco(t.x1-.22,t.h,t.z0,t.x1,t.h+.3,t.z1,[.34,.38,.54]);poste(t.lx,t.h,t.lz);if(t.lz2!==t.lz)poste(t.lx,t.h,t.lz2)}
 const[a,b,c,d,e]=TRECHOS.map(t=>t[2]),perto=(z0,z1)=>z1>cam.z-14&&z0<cam.z+70;
 if(perto(Z0,-118)){   // 1: maquinas de ar e caixa d'agua
  for(const x of[-2.8,-.75,1.3])caixaAr(x,a,-138.4,1.95,.95,1);caixaAr(-4.3,a,-147,1.7,1.2);caixaAr(3.7,a,-158,1.7,1,1.4);bloco(-4.7,a,-162,-3.1,a+2.1,-159.4,[.33,.35,.48]);if(cam.z<-162)chapa(1,-162.01,-4.3,-3.5,a,a+1.7,[.12,.13,.2],1);caixaAr(-4.2,a,-155.2,1.5,.7);bloco(-4.6,a,-144.4,-3,a+1.9,-141.4,[.32,.34,.48]);tanque(-4.6,a,-132);caixaAr(-4.3,a,-126.5,1.6,.8,1.4);bloco(3,a,-124.4,3.1,a+3.4,-124.3,FERRO);chapa(1,-124.35,2.4,3.7,a+2.9,a+3,FERRO,1)}
 if(perto(-114.4,-84)){   // 2: roupa no varal e o cano atravessado
  varal(b,-109,[[-4.2,-2.6,[.62,.64,.76],1.5],[-2.3,-.7,[.6,.3,.3],1.2],[-.4,1.9,[.74,.75,.84],1.75,1],[2.3,3.3,[.3,.42,.6],1],[3.6,5.2,[.7,.66,.52],1.6]]);
  varal(b,-105.6,[[-4,-2,[.72,.7,.62],1.7],[-1.6,-.5,[.34,.5,.44],1.1],[2,4.2,[.68,.7,.8],1.7],[4.4,5.4,[.62,.34,.3],1.1]]);
  for(const x of[LX0+.3,LX1-.5])bloco(x,b,-93.1,x+.2,b+1.65,-92.9,FERRO);bloco(LX0+.2,b+1.36,-93.2,LX1-.2,b+1.65,-92.86,[.7,.42,.28]);for(const x of[-3,.1,3.1])bloco(x,b+1.33,-93.25,x+.16,b+1.69,-92.8,[.42,.27,.22]);
  caixaAr(3.8,b,-98.5);caixaAr(-4.3,b,-100,1.7,1,1.4);caixaAr(-4.3,b,-88,1.6,.9,1.2)}
 if(perto(-80.6,-43)){   // 3: o outdoor, e a tabua por cima do vao
  outdoor(-4.6,c,-68);tanque(3.7,c,-74);caixaAr(-4.3,c,-77.5,1.7,1);caixaAr(-3.9,c,-59.5,1.6,.8);
  bloco(PONTE.x-.42,PONTE.h-.1,PONTE.a-.5,PONTE.x+.42,PONTE.h,PONTE.b+.5,[.62,.46,.3]);for(let z=PONTE.a;z<PONTE.b;z+=1.4)bloco(PONTE.x-.44,PONTE.h,z,PONTE.x+.44,PONTE.h+.03,z+.12,[.4,.29,.2])}
 if(perto(-44,-24.4)){canteiro(-4.4,4.9,d,-32.6,.9);canteiro(-4.6,-2.6,d,-42.4,8);canteiro(4.1,5.7,d,-37.8,4.4)}   // 4: a horta de alguem
 if(perto(-20.8,-5.3)){caixaAr(-4.3,e,-14);caixaAr(3.8,e,-17,1.6,.9);bloco(4.6,e,-10.4,4.75,e+3,-10.25,FERRO);bloco(4,e+2.6,-10.35,5.4,e+2.7,-10.3,FERRO)}
 for(const z of[-161,-149,-133,-121,-101,-73,-59,-38,-12])if(perto(z,z))caixaAr(8,chaoEm(z)-.3,z,1.4,.8,1);
 if(E&&!E.fechou&&TOMADAS[E.tom].postes&&E.modo!=='beirada')for(let z=Math.floor(cam.z/6)*6-6;z<cam.z+12;z+=6)bloco(-4.62,GY,z,-4.5,4.6,z+.12,[.09,.1,.15])}
/* plantas da horta (desenhadas aqui: milho alto e couve) */
function plantas(){if(A.milho)return;const faz=(n,w,h,f)=>{const d=new Uint8ClampedArray(w*h*4);f((x,y,c)=>{x|=0;y|=0;if(x>=0&&x<w&&y>=0&&y<h){const i=(y*w+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255}});A[n]={d,w,h,fw:w,n:1}};
 const V=[[34,62,44],[52,92,54],[84,128,66],[122,160,84]];
 faz('milho',26,52,p=>{for(let y=6;y<52;y++){p(13,y,V[1]);p(12,y,V[0])}for(let k=0;k<9;k++){const y0=10+k*4.6,l=k%2?1:-1,n=8+(k*5)%5;for(let i=0;i<n;i++){const y=y0-Math.sin(i/n*2.6)*4+i*i*.045;p(13+l*i,y,V[2+(i%3===0)]);p(13+l*i,y+1,V[1]);if(i<n-3)p(13+l*i,y+2,V[0])}}for(let k=0;k<7;k++){p(13+(k-3)*.6,k%4,[196,168,96]);p(13,k,[168,136,76])}for(let y=22;y<30;y++)for(let x=15;x<18;x++)p(x,y,x<17?[214,178,84]:[160,122,58])});
 faz('couve',20,14,p=>{for(let y=0;y<14;y++)for(let x=0;x<20;x++){const a=(x-9.5)/9.5,b=(y-8)/7;if(a*a+b*b<.9+.15*Math.sin(x*2+y))p(x,y,V[Math.max(0,Math.min(3,1-(b*1.7|0)+(Math.abs(a)<.12||Math.abs(Math.abs(a)-.55+b*.2)<.09?1:0)))])}})}
const MILHO=[];for(let z=-42.8;z<-34.6;z+=.85)for(const x of[-4.2,-3.3,-2.4,-1.4,2.8,3.8,4.9])MILHO.push([x+rnd()*.5-.25,z+rnd()*.4,1.75+rnd()*.65]);for(let i=0;i<7;i++)MILHO.push([-.6+rnd()*3.2,-39.6+rnd()*1.3,1.7+rnd()*.5]);
function horta(){if(cam.z>-20||cam.z<-72)return;const h=TRECHOS[3][2];MILHO.forEach(([x,z,a],i)=>{const p=proj(x,h,z);if(p[2]<.8||p[2]>30||Math.abs(p[0]-W/2)>330)return;const m=E.z>z-.4&&E.z<z+1.6&&Math.abs(E.x-x)<1.1?.5:0;lista.push([p[2],()=>boneco('milho',0,x+m*Math.sign(x-E.x||1),h+(z>-42.4&&(x<-2.6)?.4:0),z,a,{vento:.5+m*3,flip:i&1,luz:.82})])});
 for(let i=0;i<13;i++){const x=-4+i*.7,p=proj(x,h,-32.2);if(p[2]>1.2&&p[2]<30)lista.push([p[2],()=>boneco('couve',0,x,h+.42,-32.2,.5,{flip:i&1,luz:.8})])}}
/* gente da corrida */
const viraDe=(vx,vz)=>vx*C.c-vz*C.s<0;
const ponho=(n,q,x,y,z,alt,o={},chao=chaoEm(z))=>{const p=proj(x,y,z);if(chao>GY&&p[2]>.4&&p[2]<40)lista.push([p[2]+60,()=>sombra(x,z,alt*.3*(1-.4*cl(y-chao)),chao)]);lista.push([p[2]-(o.frente||0),()=>boneco(n,q,x,y,z,alt,o)])};
const HORDA=[[-3.6,.3],[-1.9,-.6],[-.4,.7],[1.2,-.2],[2.6,.5],[4.4,-.5],[6.4,.4],[8.3,-.3],[10.6,.6],[13,-.5],[15.5,.2]];
function beco(z,l=1){HORDA.forEach(([x,d],i)=>{const X=x+Math.sin(T*.8+i*2)*.3,Q=z+d*l,p=proj(X,GY+.8,Q);if(p[2]>.3&&p[2]<45)lista.push([p[2],()=>boneco('zumbi',(i%2?4:0)+(T*4+i|0)%4,X,GY+Math.abs(Math.sin(T*3+i))*.12,Q,1.75,{flip:viraDe(E.x-X,E.z-Q),luz:1.2})])})}
function chazLado(){if(!E.verChaz||C.c>.75||TOMADAS[E.tom].semChaz&&E.modo!=='beirada')return;const r=rota(E.cz,1);ponho('chRun',r.voa?3:E.ph,10.6+Math.sin(E.cz*.2)*.5,r.y-.3,E.cz,1.75,{flip:viraDe(0,1),luz:1.25},r.voa?GY:r.y-.3)}   // de costas nao tem desenho dele: nesses angulos ele fica fora do quadro
function frentistaFoge(){if(TOMADAS[E.tom].semFrentista)return;const r=rota(E.fz),x=frX(E.fz),vx=(frX(E.fz+.1)-x)*10;ponho('fr',r.voa?4:E.fph,x,r.y,E.fz,1.856,{flip:viraDe(vx*3,1),luz:1.2},chaoEm(E.fz))}
/* o LM machucado: cada aviso perdido conta e nao passa */
let machucado=0,dor=0;
const lmCorre=()=>machucado>=MUITO&&A.lmManca?'lmManca':'lmRun';
const dorQueFica=()=>machucado>1?(.1+.05*machucado)*(.7+.3*Math.sin(T*(4+machucado*.5)))*(E.modo==='pouso'?1-cl(E.t/.34):1):0;
function vermelho(){const p=dorQueFica();for(let y=BAR,i=BAR*W;y<H-BAR;y++){const v=(y/H-.5)*1.25,vv=v*v;for(let x=0;x<W;x++,i++){const u=x/W-.5,e=(u*u+vv)*2.4;let k=dor*(.2+e)+p*e*1.5;k=k<0?0:k>.66?.66:k;R[i]+=(.62-R[i])*k;G[i]*=1-k;B[i]*=1-k*.9}}}
// arranhoes em cima dos desenhos dele: so pinta pelo, nunca olho nem contorno. n = quantos erros
const LADO=['lmPara','lmRun','lmManca','lmTombo','lmFace','lmReach','lmIdle','lmDesliza'],COSTAS=['lmBackRun','lmBack','lmBorda'];
const ARRANHAO={lado:[[[-13,10],[-13,11],[-14,12],[-14,13],[-13,14]],[[-32,21],[-31,22],[-30,23],[-29,24],[-31,20]],[[-9,8],[-10,9],[-9,10],[-9,11],[-10,12],[-24,41],[-23,42],[-22,43],[-23,43]]],
 costas:[[[-13,22],[-14,23],[-14,24],[-13,25]],[[3,12],[4,13],[5,14],[5,15],[4,14]],[[-4,34],[-3,35],[-2,36],[-1,37],[0,38],[-3,36],[13,25],[13,26],[14,27]]]};
function marcaLM(n){machucado=n;for(const f of[...LADO,...COSTAS]){const a=A[f];if(!a)continue;a.limpo=a.limpo||a.d;if(!n){a.d=a.limpo;continue}const d=a.d=a.limpo.slice(),cs=COSTAS.includes(f),L=ARRANHAO[cs?'costas':'lado'];
 for(let q=0;q<a.n;q++){const o=(x,y)=>a.limpo[(y*a.w+q*a.fw+x)*4+3]>127,c0=cs?a.fw*.35|0:0,c1=cs?a.fw*.65|0:a.fw;let y0=0,xr=0,xl=a.fw;busca:for(;y0<a.h;y0++)for(let x=c0;x<c1;x++)if(o(x,y0))break busca;
  for(let y=y0+10;y<Math.min(a.h,y0+20);y++)for(let x=cs?a.fw*.2|0:0;x<(cs?a.fw*.8:a.fw);x++)if(o(x,y)){xr=Math.max(xr,x);xl=Math.min(xl,x)}
  const cx=cs?(xl+xr)>>1:xr+1;L.slice(0,n).forEach(m=>m.forEach(([dx,dy],i)=>{const x=cx+dx,y=y0+dy;if(x<0||x>=a.fw||y>=a.h)return;const k=(y*a.w+q*a.fw+x)*4,s=a.limpo[k]+a.limpo[k+1]+a.limpo[k+2];if(a.limpo[k+3]<128||s<70||s>190)return;const c=i%3===2?[112,20,34]:[176,34,46];d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2]}))}}}
function apanha(f=1){dor=f;trem=6;bum();tocarSom('grito_dor_cachorro_grande',{volume:.8})}
const PXC=1.97/72,ALTB=82*PXC,MAOS=[19,23,27,31,35,39,43,47];   // folhas de costas: mesmo tamanho de pixel; altura da mao em cada quadro de lmBorda
const naBorda=(i,borda)=>borda-(72-MAOS[i])*PXC+.03;          // onde fica o pe da folha pra mao cair em cima da beirada
function eu(){const costas=C.c>.6,m=E.modo,ch=E.naPonte?PONTE.h:chaoEm(E.z),manco=machucado>1&&(m==='corre'||m==='tropeca');
 if(m==='beirada'){const s=E.s,b=mix(0,Math.sin(T*3)*.04,1-s);
  if(!costas){   // de frente: as patas batem na borda e o rosto sobe
   const u=sm(E.t/.5);ponho('lmFace',E.t<.22?4:E.t<.5?2:machucado>1?4:0,E.x+b,E.borda-1.55+u*.78,E.bz-.12,1.75,{vento:.4,luz:1.3},GY);for(const k of[-.54,.54])ponho('lmPata',0,E.x+k,E.borda-.05,E.bz+.1,9*PXC*.9,{luz:1.4},GY);return}
  const f=E.e.fim?.3:1.3;
  if(s<.72){const i=Math.min(7,s/.72*8|0);ponho('lmBorda',i,E.x+b*.5,naBorda(i,E.borda),E.bz-.08,ALTB,{frente:f},GY)}
  else ponho('lmBackRun',(E.t*7|0)%8,E.x,E.y,E.z,1.97,{frente:f*(1-cl((s-.72)/.2))},GY);return}
 if(TOMADAS[E.tom].semChaz){if(E.z>-84.4)ponho('lmRun',2,E.x,E.y,E.z,1.75,{flip:1,luz:1.2,frente:3},GY);return}   // do beco, ele so aparece no salto, sempre na frente das paredes
 if(costas){const cai=m==='tropeca'?Math.sin(cl(E.t/E.tdur)*Math.PI)*.62:m==='bateu'&&E.subiu?.9:m==='pouso'?.16*Math.sin(cl(E.t/.3)*Math.PI):manco&&E.ph<4?.1:0;ponho('lmBackRun',m==='voo'||m==='curto'||m==='bateu'?6:E.ph,E.x+(manco?(E.ph<4?-.05:.03):0),E.y-cai,E.z,1.97,{},ch);return}
 const f=viraDe(C.s*C.s<.3?.6:0,1),bota=(n,q)=>ponho(n,q,E.x,E.y,E.z,1.75,{flip:f,vento:n==='lmRun'?.25:0,luz:1.1},ch);
 if(m==='desliza'){const p=(E.z-E.e.a)/(E.e.b-E.e.a);bota('lmDesliza',p<.12?0:p>.86?4:1+(E.t*11|0)%3)}
 else if(m==='caiu')bota('lmTombo',E.t<.6?3:4);
 else if(m==='rasteja')bota('lmReach',0);
 else if(m==='bateu')bota('lmTombo',E.subiu?(E.z>E.e.z1?2:1):0);
 else if(m==='tropeca')bota('lmTombo',E.t<E.tdur*.5?3:E.t<E.tdur*.8?4:5);
 else if(m==='voo'||m==='curto')bota('lmRun',2);
 else if(manco)bota('lmManca',E.dist*1.5|0);
 else bota('lmRun',E.ph)}
/* as tomadas da corrida: ate = z do LM em que corta. Cada uma so mexe na camera */
const atrasDele=(d,alt,dx,pit)=>{olha(E.x+dx,E.cy+alt+Math.abs(Math.sin(E.dist*1.05))*.05,E.z-d,-.02,pit);rol=Math.sin(E.dist*.52)*.014};
const TOMADAS=[
 {ate:-128.5,cam:t=>{const k=sm(t/1.4);atrasDele(mix(4.4,3.6,k),mix(2.2,1.45,k),mix(.75,1.15,k),mix(-.2,-.09,k))}},
 {ate:-112.6,beco:-116.2,postes:1,cam:t=>{olha(-6.5,E.cy+1.35,E.z+.7+E.puxa,Math.PI/2-.33,-.14);rol=.02}},
 {ate:-105.1,cam:t=>{atrasDele(3.5,1.3,1.1-.4*sm(t/1.2),-.05)}},
 {ate:-90.3,semFrentista:1,cam:t=>{olha(-1.15+t*.12,.5,-88.2,Math.PI-.24,.06);rol=-.05}},
 {ate:-80.4,luzBeco:-82.3,semChaz:1,semFrentista:1,comeca:-88,cam:t=>{olha(-3.2+t*.2,-5.6,-82.5,Math.PI/2,.86);rol=.1-t*.06;for(const[x,z,q]of[[-1.5,-83.5,0],[-1.4,-81.6,4],[.3,-82.7,0]])lista.push([proj(x,GY+.8,z)[2],()=>boneco('zumbi',q+(T*4|0)%4,x,GY+Math.abs(Math.sin(T*3+q+x))*.2,z,1.75,{flip:z>-82,luz:.8})])}},
 {ate:-62.7,cam:t=>{const k=sm(t/1.3);atrasDele(mix(4.4,3.7,k),mix(1.9,1.4,k),mix(.5,1.15,k),mix(-.02,-.07,k))}},
 {ate:-42.9,beco:-48,postes:1,cam:t=>{
   if(E.rotas[1]){const k=sm((E.z+54)/3.5);if(E.z<-53.4)atrasDele(3.7,1.45,-.7,-.08);else{olha(PONTE.x-.9*k,E.cy+mix(2.6,3.9,k),E.z-mix(3.4,2.5,k),.12,mix(-.5,-.98,k));rol=.09*k}return}
   const k=sm((E.z+56)/11);olha(mix(-6.2,-9.4,k),E.cy+mix(1.2,1.9,k),E.z+.7+E.puxa,Math.PI/2-mix(.34,.14,k),mix(-.08,-.2,k));rol=mix(.02,-.06,k)}},
 {ate:-30.3,cam:t=>{const k=sm(t/1.3);atrasDele(mix(3.9,3.2,k),mix(1.6,1.3,k),.95,mix(-.08,-.05,k))}},
 {ate:-25.3,cam:t=>{olha(E.x-1.5+t*.35,E.cy+1.5,E.z+mix(4.4,3.9,cl(t/.8)),Math.PI-.36,-.15);rol=.03}},
 {ate:-18.6,beco:-22.6,cam:t=>{atrasDele(3.9,.6,.95,.05);rol=-.04}},
 {ate:-1e3,seg:2.5,chega:1},
 {ate:9,fim:1,cam:t=>{const k=sm(t/1.4);atrasDele(mix(3.7,5.1,k),mix(1.8,1.35,k),mix(.95,.65,k),mix(-.1,-.05,k));rol=0}}];
// o fim da linha: ele chega na beirada do posto, nao tem pra onde ir, e o Chaz entra pela direita e agarra o galao
const agarrou=()=>poe('briga',(E.bf*8|0)%8,1.68+Math.sin(E.bf*6.283)*-.05,0,8.05,1.914,{});
function semSaida(t){const k=t/2.5;olha(mix(3.1,1.9,sm(k)),mix(.75,1.15,k),mix(1.6,3.3,sm(k)),mix(-.16,-.05,k),mix(.05,-.02,k));rol=.02;
 const a=cl(t/.95),x=mix(-1.9,.92,a),z=mix(2.6,8.05,Math.pow(a,.8)),b=cl((t-.95)/.9);
 if(b<1){ponho('fr',a<1?t*14:8,x,0,z,1.856,{flip:t>1.25&&t<1.6,luz:1.2},0);if(b>0)ponho('chRun',t*15,mix(9.6,2.28,b),Math.sin(cl((b-.62)/.38)*Math.PI)*.35,mix(5,8.05,sm((b-.55)/.45)),1.75,{flip:1,luz:1.2},0)}
 else{if(!E.pegou){E.pegou=1;E.bf=0;bum();sopro(.25,.7,900,250);trem=3}agarrou()}
 if(t>.95&&!E.trovoa){E.trovoa=1;trovao()}}
/* aviso na tela: o anel da escolha aprovada, preso no obstaculo */
const SETA={'PULA!':'M20 8l9 11h-6v11h-6V19h-6z','ABAIXA!':'M20 32l9-11h-6V10h-6v11h-6z'},TROTA=2.2;   // TROTA: segundos pra ler e escolher o caminho
function abreAviso(e){E.aviso=e;E.ta=0;E.za=E.z;nota(988,.07,.34,'square',1318);
 if(e.tipo==='rota'){['r1','r2'].forEach((n,i)=>{$(n).innerHTML=e.ops[i][0]+' <b>'+e.ops[i][1]+'</b>';$(n).hidden=false});$('rt').hidden=false;aperta=q=>{if(q>=0)fechaRota(q)};return}
 const b=$('p');b.querySelector('span').textContent=e.nome;b.querySelector('.seta').setAttribute('d',SETA[e.nome]);b.classList.remove('certo','errou');b.hidden=false;
 if(!E.ensinou){E.ensinou=1;fala('','Toca antes do anel fechar (ou espaço)')}
 aperta=()=>{E.aviso.ok=1;fechaAviso(1)}}
const some=()=>{E.aviso=null;aperta=null;FLU.forEach(i=>$(i).hidden=true)};
// a resposta ao toque aparece na hora, no proprio aviso (enche de amarelo, ou fica vermelho e treme), e some logo
function fechaAviso(ok){const e=E.aviso;if(!e)return;some();fala('','');{const b=$('p');b.classList.add(ok?'certo':'errou');b.hidden=false;const eu_=b.vez=(b.vez||0)+1;setTimeout(()=>{if(b.vez===eu_&&!(E&&E.aviso))b.hidden=true},220)}if(ok){E.acertos++;nota(760,.08,.34,'square',1140)}else{E.erros++;e.ok=-1;nota(240,.24,.34,'sawtooth',110)}}
// o preco de cada aviso perdido: machuca, marca, e o frentista abre distancia de vez
function custa(){marcaLM(E.erros);E.atraso+=2.4;E.bonus+=2.5;apanha()}
function fechaRota(q){E.aviso.ok=1;some();E.rotas[E.rotas.length]=q;nota(500,.08,.15)}
function poeAviso(){const e=E.aviso;if(!e)return;const lugar=(n,x,y,z,x0,x1)=>{const p=proj(x,y,z);$(n).style.left=cl(p[0]*2,x0,x1)+'px';$(n).style.top=cl(p[1]*2,132,390)+'px'};
 if(e.tipo==='rota'){const h=chaoEm(e.a)+1.9;lugar('r1',e.ops[0][2],h,e.em,190,300);lugar('r2',e.ops[1][2],h-.3,e.em,665,770)}else lugar('p',e.em[0],chaoEm(e.tipo==='vao'?e.b:e.a)+e.em[1],e.em[2],120,840)}
raiz.addEventListener('pointerdown',e=>{if(!aperta)return;const r=e.target.closest&&e.target.closest('.rota');if(E.aviso.tipo==='rota'){if(r)aperta(r.id==='c8r1'?0:1)}else{e.preventDefault();aperta(-1)}});
for(const[n,q]of[['r1',0],['r2',1]])$(n).onclick=()=>{if(aperta&&E.aviso.tipo==='rota')aperta(q)};   // leitor de tela e teclado
function novaCorrida(){EVENTOS.forEach(e=>{e.ok=0});return{z:Z0+.6,y:.6,cy:.6,x:1,v:3,modo:'corre',t:0,s:0,dist:0,ph:0,fph:0,fz:Z0+10.5,cz:Z0+4,bonus:0,atraso:0,tdur:1.1,folego:0,puxa:0,i:0,tom:0,tt:0,acertos:0,erros:0,rotas:[],aviso:null,ta:0,bf:0,pulso:0,seg:0,verChaz:true}}
const correr=()=>new Promise((ok,nao)=>{const r=rodada;artesDoJogo();corrida=true;noPatio=false;escuro=0;velAlvo=1;corAlvo=1;fala('','');E=novaCorrida();E.x=lmX(E.z);
 passoFn=dt=>{if(r!==rodada){passoFn=null;return nao('fim')}const d=dt*vel;E.t+=d;E.tt+=d;E.seg+=dt;
  let tm=TOMADAS[E.tom];
  while(EVENTOS[E.i]&&EVENTOS[E.i].rota!==undefined&&E.rotas[EVENTOS[E.i].rota]===1)E.i++;   // foi pelo caminho calmo: esse nao acontece
  const e=EVENTOS[E.i];
  if(!tm.chega){
   if(E.modo==='corre'){const calmo=(E.rotas[0]&&E.z<-131)||(E.rotas[1]&&E.z>-62&&E.z<-42);E.naPonte=E.rotas[1]&&E.z>PONTE.a-.2&&E.z<PONTE.b+.1;
    E.v+=((E.naPonte?4.3:calmo?5.8:VEL)*(1-.045*machucado)-E.v)*Math.min(1,d*3.2);if(calmo)E.bonus+=d*1.9;E.z+=E.v*d;E.y=E.naPonte?PONTE.h:chaoEm(E.z);if(E.naPonte)becoZ=-48;
    if(e){
     if(!E.aviso&&!e.ok&&(e.tipo==='rota'?E.z>=e.a:e.nome&&E.z>=e.a-e.abre))abreAviso(e);
     if(E.aviso){E.ta+=dt;const k=e.tipo==='rota'?cl(E.ta/TROTA):cl((E.z-E.za)/(e.a-E.za));   // o anel fecha exatamente quando ele chega
      if(e.tipo==='rota'){$('rt').querySelector('i').style.width=100*(1-k)+'%';$('rt').querySelector('b').textContent='-00:0'+(TROTA*(1-k)).toFixed(1).replace('.',':');if(k>=1)fechaRota(0)}
      else{const a=$('p').querySelector('.r');a.setAttribute('stroke-dashoffset',Math.round(k*48)/48*100);a.setAttribute('stroke',k>.6?'#ff4a3d':'#ffd23e');if(k>=1||E.z>=e.a)fechaAviso(0)}}
     if(e.tipo==='rota'){if(e.ok)E.i++}
     else if(E.z>=e.a){E.t=0;E.i++;E.e=e;E.z=e.a;const falhou=e.ok<0;
      if(e.tipo==='baixo'){E.modo=falhou?'bate':'desliza';if(!falhou)sopro(.5,.5,900,300)}
      else{E.subiu=0;E.modo=e.tipo==='pulo'&&falhou?'bateu':falhou||e.agarra?'curto':'voo';passo();sopro(.4,.4,400,1100)}}}}
   else if(E.modo==='voo'){const v=E.e;E.z+=VEL*(v.grande?1.05:1)*d;if(v.grande&&!E.trovoou&&E.z>v.a+2.2){E.trovoou=1;trovao()}
    if(E.z>=v.b){E.modo=v.fim?'pouso':'corre';E.t=0;E.z=v.b;E.y=chaoEm(v.b);bum();passo();trem=2.2}else E.y=arco(v,E.z)}
   else if(E.modo==='desliza'){E.z+=VEL*d;E.y=chaoEm(E.z);trem=.8;if(E.z>=E.e.b)E.modo='corre'}
   else if(E.modo==='bate'){E.z=Math.min(-93.6,E.z+VEL*.8*d);E.y=chaoEm(E.z);if(E.z>=-93.6){E.modo='caiu';E.t=0;custa();nota(900,.2,.16,'triangle',500)}}   // de cabeca no cano
   else if(E.modo==='caiu'){E.z+=(-94.1-E.z)*Math.min(1,d*6);trem*=decai(.93);if(E.t>1.05){E.modo='rasteja';E.t=0}}
   else if(E.modo==='rasteja'){E.z+=2.9*d;if(E.z>=-91.7){E.modo='corre';E.v=2}}
   else if(E.modo==='bateu'){const v=E.e,h0=chaoEm(v.a),za=v.z0-.25,zb=v.z1+.25;E.z+=(E.z<za?VEL:E.z<zb?2.5:4.2)*d;   // bate no obstaculo, passa por cima de barriga e cai do outro lado
    if(E.z<za)E.y=h0+v.topo*sm((E.z-v.a)/(za-v.a));else{if(!E.subiu){E.subiu=1;custa()}trem*=decai(.95);const u=(E.z-zb)/.85;E.y=h0+v.topo*(u<0?1:1-u*u);if(u>=1){E.modo='tropeca';E.t=0;E.v=1.2;E.tdur=1.05+.1*machucado;E.y=h0;bum();dor=Math.max(dor,.7);trem=5}}}
   else if(E.modo==='curto'){const v=E.e;E.z+=VEL*d;const h=chaoEm(v.b),b=v.fim?-.06:TRECHOS.find(q=>q[0]>v.a)[0]-.08,u=cl((E.z-v.a)/(b-.95-v.a));E.y=mix(chaoEm(v.a),h-.7,u*u)+3*u*(1-u);
    if(u>=1){E.modo='beirada';E.t=0;E.s=0;E.forca=0;E.z=E.bz=b;E.borda=h;E.y=h-1.4;if(!v.agarra)custa();bum();sopro(.12,.6,2400,500);trem=6;becoZ=b-1.6}}   // corta pra beirada antes de encostar na parede
   else if(E.modo==='tropeca'){E.v+=(1.8-E.v)*d*2;E.z+=E.v*d;E.y=chaoEm(E.z);trem*=decai(.93);if(E.t>E.tdur)E.modo='corre'}
   else if(E.modo==='beirada'){E.t+=d*(E.e.agarra?.35:0)-d*.05*machucado;E.s=cl((E.t-.85)/.85);trem*=decai(.9);{const k=sm((E.s-.72)/.18);E.y=E.borda-(72-47)*PXC*(1-k);E.z=E.bz+.62*sm((E.s-.88)/.12)}if(E.t>.8&&!E.forca){E.forca=1;nota(170,.3,.14,'triangle',300)}
    if(E.t>1.75){E.forca=0;E.y=E.borda;E.v=3.5;E.t=0;if(E.e.fim){E.modo='pouso';E.z=.5}else{E.modo='corre';E.z=E.bz+.62;while(TOMADAS[E.tom].ate<E.z+3){E.tom++;E.tt=0;E.novo=1}}}}
   else if(E.modo==='pouso')E.z+=(.5-E.z)*Math.min(1,d*9),E.y=0;
   E.x=lmX(E.z);if(E.modo==='beirada'&&E.e.fim)E.x=mix(.86,.3,E.s);
   E.dist+=d*(E.naPonte?4.6:VEL)*(E.modo==='tropeca'?.4:1-.04*machucado);E.ph=(E.dist*2.05|0)%8;
   if(E.modo==='corre'||E.modo==='tropeca'){const p=E.dist*.52|0;if(p!==E.pp){E.pp=p;passo()}}
   if(E.modo!==E.ant){somModo(E.ant,E.modo);E.ant=E.modo}
   const v=E.e;E.cy+=((E.modo==='beirada'?E.borda:E.modo==='voo'||E.modo==='curto'?mix(chaoEm(v.a),chaoEm(v.b),cl((E.z-v.a)/(v.b-v.a)))+(E.y-E.cy)*.25:E.modo==='bateu'?chaoEm(E.z)+.3:E.y)-E.cy)*Math.min(1,d*7);
   // o frentista guarda a distancia; o Chaz vai um pouco na frente do LM
   E.bonus=Math.max(0,Math.min(6.5,E.bonus)-d*.9);E.fz=Math.max(Math.min(6,E.fz+cl((E.z+8.4+E.atraso+E.bonus-E.fz)*1.3+VEL,2.5,11)*d),E.z+6);E.fph=(E.fz*1.9+400|0)%8;
   E.cz+=cl((E.z+(E.modo==='beirada'?6:4.4)+machucado*.7-E.cz)*1.5+VEL,3,10)*d;
   E.puxa+=((E.modo==='tropeca'?1:0)-E.puxa)*Math.min(1,d*3);
   if(E.modo==='corre'||E.modo==='voo')trem+=((E.naPonte?1.3:.7)-trem)*Math.min(1,d*5);
   E.pulso-=d;if(E.pulso<0){E.pulso=.27;E.np=(E.np||0)+1;nota(E.np%4===1?200:160,.1,E.np%4===1?.42:.3,'triangle',70);if(E.np%2)sopro(.035,.45,6500,4800)}   // batida
  }else trem*=decai(.94);
  dor*=Math.pow(.18,d);
  if(machucado>1){E.folego-=d;if(E.folego<0){E.folego=1.5-.1*machucado;tocarSom('ofegar_cachorro_grande',{volume:.7+.1*machucado})}}   // o folego dele, com a gravacao do jogo
  E.bf+=d*1.55*(E.acerta||1);
  // corte de tomada
  if(tm.chega?E.tt>=tm.seg:E.z>=TOMADAS[E.tom].ate&&E.modo!=='beirada'&&E.modo!=='curto'){E.tom++;E.tt=0;E.novo=1}
  tm=TOMADAS[E.tom];if(E.novo){E.novo=0;if(tm.comeca){E.z=Math.max(E.z,tm.comeca);E.fz=Math.max(E.fz,E.z+8);E.cz=Math.max(E.cz,E.z+4)}E.puxa=0;if(E.tom===5)trovao();
   if(tm.chega){E.verChaz=false;sopro(.3,.4,300,900)}
   if(tm.fim){E.fechou=1;E.z=Math.max(E.z,-17.8);E.y=E.cy=chaoEm(E.z);E.x=lmX(E.z);E.modo='corre';E.v=VEL}}
  if(E.modo!=='beirada'&&(tm.beco||tm.luzBeco))becoZ=tm.beco||tm.luzBeco;
  const t=E.tt;
  quadro=()=>{
   if(tm.chega)return semSaida(Math.min(t,tm.seg));
   if(E.modo==='beirada'){const b=E.bz,frente=E.t<.8,k=sm((E.t-.95)/.75);
    if(frente){olha(E.x+.42-E.t*.12,E.borda+mix(.55,.72,E.t/.8),b+mix(2.1,1.75,E.t/.8),Math.PI+.2,-.12);rol=-.07}
    else{rol=mix(.07,0,k);if(E.e.fim)olha(mix(1.5,.95,k),mix(2.5,1.35,k),mix(-3.9,-4.6,k),mix(-.1,-.02,k),mix(-.5,-.05,k));else olha(E.x+mix(1.4,.6,k),E.borda+mix(2.3,1.6,k),b-mix(3.1,3.7,k),mix(-.2,-.02,k),mix(-.56,-.08,k))}
    beco(b-1.7)}
   else{tm.cam(t);if(tm.beco)beco(tm.beco,tm.beco===-48?2.6:1)}
   if(E.modo==='pouso'){const k=sm(E.t/.32),c={...cam};rol*=1-k;olha(mix(c.x,.95,k),mix(c.y,1.35,k),mix(c.z,-4.6,k),mix(c.yaw,-.02,k),mix(c.pit,-.05,k))}
   if(E.fechou)agarrou();else frentistaFoge();chazLado();eu();horta();poeAviso()};
  if(E.modo==='pouso'){if(!E.acerta)E.acerta=Math.max(.4,(Math.ceil(E.bf+.15)-E.bf)/(1.55*.34));trem=.7;
   if(E.t>=.34){passoFn=null;corrida=false;rol=0;leve=0;ritmo.zera();ok()}}   // a cutscene aprovada mede o aparelho de novo, do zero
 }});
/* ---------- a chegada: o patio, a fila de galoes, o barulho la em cima ---------- */
function artesDoJogo(){if(A.carro)return;plantas();const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},pega=(n,cv,fw)=>{const c=tela(cv.width,cv.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(cv,0,0);A[n]={d:x.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height,fw:fw||c.width,n:fw?c.width/fw|0:1}};
 pega('frankie',imgs.frankieParado,52);pega('rilley',imgs.rilleyParado,52);for(const n of['Correr','Cansado'])pega('rilley'+n,imgs['rilley'+n],52);pega('chAnda',imgs.chazAndar,52);
 caras(pega,tela);pega('lmManca',imgs.lmManca,52);pega('lmTombo',imgs.lmTombo,80);
 // o carro e o galao sao os do jogo (sistemas/veiculos.js e cena7.js)
 const m=modeloDoCarro(COR_CARRO),M=CARROS[m],a=arteCarro(m,COR_CARRO,true),c=tela(a.w,a.ay+1),l=tela(14,16),q=c.getContext('2d'),o=arteRoda(M.r,'carro');q.drawImage(a.cv,0,0);for(const rx of M.rodas){const x=a.ax+rx,y=a.ay-M.r;q.drawImage(o.pneu.cv,x-M.r,y-M.r);q.drawImage(o.tira,0,0,o.da,o.da,x-o.aro,y-o.aro,o.da,o.da)}desenharGalao(6,16,true,l.getContext('2d'));pega('carro',c);pega('lata',l)}
const PXU=1.75/64,CARRO={x:9.3,z:15.4},LATAS=[7.9,7.3,6.7,6.1,4.9],SECO=5.5,LZ=17;
function patio(quem){const pe=(n,q,x,z,alt,op={})=>{const p=proj(x,GY,z);lista.push([p[2]+60,()=>sombra(x,z,op.sb||alt*.3,GY)]);lista.push([p[2],()=>boneco(n,q,x,GY,z,alt,{luz:1.25,...op})])};
 extra=()=>{for(const x of[-9,-1.5,6,13])for(const z of[1.2,8])bloco(x-.22,GY,z-.22,x+.22,-.55,z+.22,[.34,.37,.5]);chapa(2,-.56,-RX,RX,0,RZ,[.16,.18,.27],1);
 bloco(-12,GY,1.5,-3,-1.6,5,[.3,.33,.46]);bloco(-11.4,GY+1.2,5,-7.6,GY+3,5.02,[.42,.5,.44],0,1);bloco(-6.6,GY,5,-5,GY+2.8,5.02,[.07,.08,.13]);
  for(const x of[-3,1.2,5.4]){chapa(1,14.01,x+.12,x+.78,GY+.95,GY+1.45,[.1,.12,.2],1);chapa(1,14.01,x+.12,x+.78,GY+1.5,GY+1.65,[.62,.14,.11],1);chapa(1,14.01,x+.3,x+.6,GY+.35,GY+.8,[.2,.17,.14],1)}};
 pe('carro',0,CARRO.x,CARRO.z,A.carro.h*PXU*1.12,{flip:1,sb:1.9,luz:1.4});LATAS.forEach(x=>pe('lata',0,x,LZ,16*PXU*1.25,{luz:1.6,flip:1}));
 // o lugar do que falta: seco no chao molhado
 {const p=proj(SECO,GY+.01,LZ);if(p[2]>.4)lista.push([p[2]+59,()=>{const w=F*.3/p[2],h=Math.max(1,w*.34);if(placa){placa.bola(2,p[0],p[1],w,h,[.3,.29,.3],1);return}for(let y=p[1]-h|0;y<p[1]+h;y++)for(let x=p[0]-w|0;x<p[0]+w;x++){const a=(x-p[0])/w,b=(y-p[1])/h,s=a*a+b*b;if(s<1&&x>=0&&x<W&&y>=0&&y<H){const i=y*W+x,k=s>.62?1.4:.45;R[i]=k*.3;G[i]=k*.29;B[i]=k*.3}}}])}
 if(quem){pe('frankie',T*3,4,16.6,1.75,{flip:0});pe('rilley',T*3+1,2.5,16.1,1.75,{flip:0})}return pe}
async function chegada(){
 artesDoJogo();noPatio=true;cor=corAlvo=1;velAlvo=1;escuro=1;rol=0;trem=0;E=null;
 // 1: rente aos galoes: a fila e o buraco
 let f=0;await plano(3.5,(k,t)=>{escuro=1-cl(t*1.6);const b=sm(t/3.1);olha(mix(8.7,4.8,b),GY+mix(.5,1.05,b),mix(18.9,19.9,b),Math.PI,mix(.02,.03,b));patio(1);if(t>1.6&&!f){f=1;fala('Frankie','Tinha mais um aqui.')}});
 // 2: barulho de lata la em cima. A camera sobe junto com a cabeca deles
 fala('','');[[1500,.03,0],[900,.04,70],[1900,.03,150],[700,.09,230]].forEach(([q,s,m])=>setTimeout(()=>nota(q,s,.12),m));let g=0,tr=0;
 await plano(2.5,(k,t)=>{const b=sm(t/.9);olha(mix(4.8,4.4,b),GY+mix(1.05,1.25,b),19.9,Math.PI,mix(.03,.36,b));rol=.02*b;patio(1)('lmBack',0,5.6,17.6,1.62,{vento:.2});if(t>.45&&!tr){tr=1;trovao()}
  poe('fr',t*14,mix(9.5,-1.5,cl((t-.35)/2.1)),HM,8.82,1.856,{flip:0,luz:1.5});if(t>1.15&&!g){g=1;fala('LM','EI! LADRÃO!')}});
 // 3: o LM, de baixo
 await plano(1.15,(k,t)=>{rol=-.04;olha(4,GY+.72,mix(14,14.25,k),.02,.16);patio(0)('lmFace',t<.75?((t*9|0)%2?3:2):1,4.1,16.2,1.75,{vento:.35,luz:1.3})});
 // 4: ele para na beirada, responde e foge
 fala('Frentista','LADRÃO É TU! EU TRABALHO AQUI!');let h=0;
 await plano(2.7,(k,t)=>{rol=.03;const s=cl((t-2.05)/.65);olha(mix(-.5,-.2,k),.5,mix(4.6,4.9,k),0,.1);poe('fr',t<.35?t*14:s>0?t*17:8,t<.35?mix(1.3,.1,t/.35):mix(.1,-5.4,s*s),t>.35&&t<1.6?Math.abs(Math.sin(t*11))*.05:0,mix(8.2,6.4,s),1.856,{flip:t<.35||s>0,luz:1.3});if(s>0&&!h){h=1;sopro(.3,.5,400,1200)}});
 // 5: a escada. Ele sobe, o Chaz vai pelo predio do lado; a camera passa da beirada junto e ja vira a corrida
 fala('','');noPatio=false;corrida=true;becoZ=Z0-3;rol=0;E=novaCorrida();E.x=lmX(E.z);let pp=0;
 await plano(2.5,(k,t)=>{const sobe=cl(t/1.45),y=mix(-4.3,-.95,sobe),m=(y+9)/.21|0;if(sobe<1&&m!==pp){pp=m;if(m&1){efeito('golpe_metal',.35,1.5);nota(620+m%4*40,.05,.2,'triangle',420)}}
  const c=sm((t-1.1)/1.3);olha(mix(-1,E.x+.75,c),mix(mix(-3.5,-.1,cl(t/1.5)),2.8,c),mix(Z0-5,Z0-3.8,c),mix(.2,-.02,c),mix(.07,-.2,c));
  extra=()=>{for(const x of[-.6,.54])bloco(E.x+x,GY,Z0-.12,E.x+x+.06,1.25,Z0-.05,[.6,.62,.72]);for(let q=GY+.1;q<.55;q+=.42)bloco(E.x-.55,q,Z0-.11,E.x+.55,q+.07,Z0-.06,[.66,.68,.78])};
  const s=cl((t-1.45)/.65);   // da escada pra beirada: a mesma puxada das outras beiradas
  if(sobe<1)ponho('lmSobe',m%4,E.x,y,Z0-.25,ALTB,{frente:.6},GY);
  else if(s<.8){const i=Math.min(7,s/.8*8|0);ponho('lmBorda',i,E.x,naBorda(i,.6),Z0-.2,ALTB,{frente:.6},GY)}
  else{const q=sm((s-.8)/.2);ponho('lmBackRun',(t*9|0)%8,E.x,mix(-.08,.6,q),mix(Z0-.2,Z0+.6,sm((t-2)/.35)),1.97,{frente:.6*(1-q)},GY)}
  if(t<1.5)ponho('chRun',t*15,mix(2,10.5,t/1.5),GY,Z0-2.2,1.75,{luz:1.3},GY+.001);
  E.fz=Z0+8+cl(t-1.3)*2.5;E.fph=(t*14|0)%8;frentistaFoge()})}
/* ---------- laco (liga e desliga com a cena do jogo) ---------- */
let ant=0,quadroRaf=0,ativo=false;const ritmo=criarRitmo3d(()=>ativo);
function laco(n){if(!ativo)return;if(arvoreAberta()){ant=n;quadroRaf=requestAnimationFrame(laco);return}const dt=Math.min(.05,(n-ant)/1000||0);ant=n;qd=dt*60;vel+=(velAlvo-vel)*Math.min(1,dt*7);cor+=(corAlvo-cor)*Math.min(1,dt*6);T+=dt*mix(vel,1,.12);luz*=Math.pow(.02,dt);relampago-=dt*vel;if(relampago<0){relampago=7+Math.random()*7;if(!calm&&!rodada)trovao()}
 if(passoFn)passoFn(dt);const t0=performance.now();pinta();ritmo.mede(performance.now()-t0,dt);leve=ritmo.leve;if(naFolga)naFolga(n);quadroRaf=requestAnimationFrame(laco)}
function iniciar(op={}){parar();ativo=true;raiz.classList.add('on');fit();addEventListener('resize',fit);addEventListener('keydown',tecla);$('m').hidden=true;escuro=1;
 carrega.then(()=>{if(!ativo)return;ant=performance.now();quadroRaf=requestAnimationFrame(laco);joga(op)})}
function parar(){ativo=false;rodada++;passoFn=null;clique=aperta=null;corrida=noPatio=false;cancelAnimationFrame(quadroRaf);removeEventListener('resize',fit);removeEventListener('keydown',tecla);calaSom();raiz.classList.remove('on');['a','b','ch','m',...FLU].forEach(i=>$(i).hidden=true);$('q').replaceChildren();fala('','')}
return{iniciar,parar,refaz,get T(){return T},get ativo(){return ativo},get corrida(){return corrida&&E?{lm:E.z,frentista:E.fz,chaz:E.cz,acertos:E.acertos,erros:E.erros,atraso:+(E.fz-E.z).toFixed(1),rotas:E.rotas,modo:E.modo,tomada:E.tom,seg:E.seg,aviso:E.aviso?E.aviso.nome||'rota':null}:null}};
}
