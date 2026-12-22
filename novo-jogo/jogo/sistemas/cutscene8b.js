// A CUTSCENE DA CENA 8B (o frentista), versao que o LM aprovou em 22/12/2026. Feita pelo Claude do chat com o LM, com os
// desenhos dele (assets/cutscene8b). O codigo e o do arquivo dele, quase sem mexer, pra ficar IGUAL: renderizador proprio
// em 480x270 (cenario em perspectiva, personagens em 2D), planos e sons. O que mudou: desenha numa camada do jogo, o som
// passa pelo barramento do jogo, e o fim devolve o resultado pra historia (sistemas/cena8b.js) em vez de repetir.
function criarCutscene8b(aoFim) {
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
const carrega=Promise.all(Object.entries(SPR).map(([n,[fw,b]])=>new Promise(r=>{const i=new Image;i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);A[n]={d:x.getImageData(0,0,i.width,i.height).data,w:i.width,h:i.height,fw,n:i.width/fw|0};r()};i.src='data:image/png;base64,'+b})));
/* ---------- estado da cena ---------- */
const cam={x:0,y:1.5,z:-4,yaw:0,pit:0};let C={};
let leve=0,gasto=0,rol=0,T=0,vel=1,velAlvo=1,cor=1,corAlvo=1,trem=0,luz=0,escuro=0,quadro=null,lista=[],chuva=1,neon=1,relampago=6;
const gotas=[...Array(170)].map(()=>[rnd()*W,rnd()*H,.4+rnd()*.6]);
const pingos=[...Array(46)].map(()=>[0,0,9]);
function prep(){const a=cam.yaw+C.sx*.004,b=cam.pit+C.sy*.004;C.c=Math.cos(a);C.s=Math.sin(a);C.cp=Math.cos(b);C.sp=Math.sin(b);C.a=a}
function proj(x,y,z){const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z,xr=dx*C.c-dz*C.s,zr=dx*C.s+dz*C.c,yr=dy*C.cp-zr*C.sp,d=dy*C.sp+zr*C.cp;return[W/2+F*xr/d,H/2-F*yr/d,d]}
const RX=15,RZ=9,GY=-6;
/* ceu, telhado e patio: um raio por pixel */
function mundo(){
 const {c,s,cp,sp}=C;const li=luz;
 for(let y=0;y<H;y++){if(leve&&y&1){for(const a of[R,G,B,Z])a.copyWithin(y*W,(y-1)*W,y*W);continue}const v=(H/2-y-.5)/F,dy=sp+v*cp,zr=cp-v*sp,o=y*W;
  const tr=dy<-1e-4?-cam.y/dy:1e9,tg=dy<-1e-4?(GY-cam.y)/dy:1e9;
  const el=dy/Math.max(.05,Math.abs(zr)),row=SH-1-Math.round(el*250+6);
  const alt=cl(el*1.5),cr=mix(.27,.06,alt)+li*.5,cg=mix(.29,.085,alt)+li*.55,cb=mix(.46,.21,alt)+li*.7;
  for(let x=0;x<W;x++){const i=o+x,u=(x+.5-W/2)/F,wx=u*c+zr*s,wz=-u*s+zr*c;
   let X=cam.x+wx*tr,Q=cam.z+wz*tr;
   if(tr>0&&tr<200&&X>-RX&&X<RX&&Q>0&&Q<RZ){
    const ti=(mod(Q*16|0,256))*256+mod(X*16|0,256),t=TF[ti],p=TP[ti],n=neon/(1+Q*Q*.16),lu=1/(1+((X-2)*(X-2)+(Q-7)*(Q-7))*.02);
    let r=t*(.42+.5*n+.12*lu),q=t*(.47+.12*n+.15*lu),b=t*(.7+.12*n+.22*lu);
    const px=X-1.1,pz=Q-4.7,pd=px*px+pz*pz;if((pd<4.4&&(pd>3.4||(pd<1.7&&pd>1.1)))||(Math.abs(px-pz)<.14&&pd>3.4&&pd<9)){const k=N3[ti]>.3?.8:.25;r=mix(r,.72,k);q=mix(q,.34,k);b=mix(b,.08,k)}
    if(p>0){const w=.55+.25*Math.sin(X*5+Q*9+T*5)+.2*Math.sin(X*13-T*8);r=mix(r,.07+n*.62*w,p*.8);q=mix(q,.09+n*.1*w+lu*.05,p*.8);b=mix(b,.18+n*.13*w+lu*.1,p*.8)}
    R[i]=r+li*.22;G[i]=q+li*.25;B[i]=b+li*.32;Z[i]=tr;continue}
   if(tg>0&&tg<60){X=cam.x+wx*tg;Q=cam.z+wz*tg;
    if(Q>-60){const ti=((mod(Q*8|0,256))*256+mod(X*8|0,256))*3,f=Math.exp(-tg*.035),
     p1=1.7/(1+((X-3)*(X-3)+(Q-11.5)*(Q-11.5))*.035),p2=.9/(1+((X+9)*(X+9)+(Q-17)*(Q-17))*.06),p3=neon*.9/(1+((Q+3)*(Q+3)+X*X*.05)*.08),
     so=(Q>-.5&&Q<RZ+.4&&X>-RX&&X<RX)?.25:1,L=.16*so;
     R[i]=mix(cr,TG[ti]*(L+(p1+p2)*.95*so+p3),f)+li*.12;G[i]=mix(cg,TG[ti+1]*(L*1.1+(p1+p2)*.75*so+p3*.12),f)+li*.13;B[i]=mix(cb,TG[ti+2]*(L*1.7+(p1+p2)*.42*so+p3*.14),f)+li*.17;Z[i]=tg;continue}}
   Z[i]=1e9;let r=cr,q=cg,b=cb;
   const az=mod((C.a+AT[x])*330|0,SW);
   if(row>=0&&row<SH){const k=SK[row*SW+az];if(k){const e=SL[row*SW+az],h=1-row/SH;
     r=(k===1?.15:.095)+li*.12;q=(k===1?.165:.105)+li*.13;b=(k===1?.29:.2)+li*.17;if(e){r=e===1?.75:.35;q=e===1?.56:.5;b=e===1?.26:.62}}
    for(const f of FOGO){const d=Math.abs(az-f);if(d<46){const e=(1-d/46)*cl(1-(SH-1-row)/70)*(.24+.05*Math.sin(T*9+f));r+=e*1.5;q+=e*.55;b+=e*.1}}}
   else if(row<0){const m=mod(az-520,SW),yy=-row;const d=Math.hypot(m-60,yy-34);if(d<11)r=q=b=.82-(((m*7+yy*3)%11)<2?.12:0);else if(d<34){const e=(1-(d-11)/23)*.14;r+=e;q+=e;b+=e*1.2}
    const nv=N1[(((yy*2|0)&255)*256)+((az*1+T*3|0)&255)];if(nv>.5){const e=(nv-.5)*.42;r=mix(r,.13+li*.5,e*2);q=mix(q,.13+li*.55,e*2);b=mix(b,.2+li*.7,e*2)}}
   R[i]=r;G[i]=q;B[i]=b}}
 for(const[x,y,b]of EST){const q=W/2+Math.tan(mod((x/330)-C.a+Math.PI,SW/330)-Math.PI)*F;if(q>1&&q<W-1&&Math.abs(mod((x/330)-C.a+Math.PI,SW/330)-Math.PI)<.75){const yy=H/2-(y/250+.62-C.sp/C.cp)*F|0,i=yy*W+(q|0);if(yy>0&&yy<H&&Z[i]>1e8&&B[i]<.3){R[i]+=b*.4;G[i]+=b*.42;B[i]+=b*.5}}}}
const AT=new Float32Array(W).map((_,x)=>Math.atan((x+.5-W/2)/F));
/* faces chapadas com profundidade */
function tri(a,b,c,r,g_,bl){const x0=Math.max(0,Math.min(a[0],b[0],c[0])|0),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.min(a[1],b[1],c[1])|0),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
 const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<.01)return;const ia=1/a[2],ib=1/b[2],ic=1/c[2];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,u=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/den,v=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/den,w=1-u-v;
  if(u<-.001||v<-.001||w<-.001)continue;const d=1/(u*ia+v*ib+w*ic),i=y*W+x;if(d<Z[i]){Z[i]=d;R[i]=r;G[i]=g_;B[i]=bl}}}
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
 for(const x of[-3,1.2,5.4])caixa(x,GY,13.4,x+.9,GY+1.7,14,[.5,.42,.3]);caixa(6.8,GY,16,10.6,GY+.8,17.9,[.6,.1,.11]);caixa(7.7,GY+.8,16.2,9.7,GY+1.4,17.7,[.35,.08,.1])}
/* boneco 2D no mundo 3D */
function boneco(n,q,x,y,z,alt,o={}){const a=A[n];const p=proj(x,y+(o.meio||o.topo?0:alt/2),z);if(p[2]<.25)return;const e=F*alt/p[2],esc=e/a.h,w=a.fw*esc,x0=p[0]-w/2,y0=p[1]-(o.topo?o.topo*esc:e/2),d=p[2]-(o.frente||0);
 const n_=neon/(1+Math.max(0,z)*Math.max(0,z)*.16),l=(o.luz??1)*1.18,lr=l*(.8+.4*n_)+luz*.6,lg=l*(.84+.06*n_)+luz*.6,lb=l*(1+.06*n_)+luz*.6,fr=mod(q|0,a.n)*a.fw,al=o.alfa??1;
 for(let sy=Math.max(0,y0|0);sy<Math.min(H,y0+e);sy++){let ty=((sy+.5-y0)/esc)|0;if(ty<0||ty>=a.h)continue;if(o.vira)ty=a.h-1-ty;const bal=o.vento?Math.sin(T*4+ty*.35)*o.vento*(ty<30?1:.3)*esc:0;
  for(let sx=Math.max(0,x0-2|0);sx<Math.min(W,x0+w+2);sx++){let tx=Math.floor((sx+.5-x0-bal)/esc);if(tx<0||tx>=a.fw)continue;if(o.flip)tx=a.fw-1-tx;const k=(ty*a.w+fr+tx)*4;if(a.d[k+3]<128){if(o.borda>.5&&((tx>0&&a.d[k-1]>127)||(tx<a.fw-1&&a.d[k+7]>127)||(ty>0&&a.d[k-a.w*4+3]>127)||(ty<a.h-1&&a.d[k+a.w*4+3]>127))){const i=sy*W+sx;if(d<=Z[i]){Z[i]=d;R[i]=3;G[i]=2;B[i]=.1}}continue}const i=sy*W+sx;if(d>Z[i])continue;
   const r=a.d[k]/255*lr,g_=a.d[k+1]/255*lg,b=a.d[k+2]/255*lb;if(al<1){R[i]=mix(R[i],r,al);G[i]=mix(G[i],g_,al);B[i]=mix(B[i],b,al)}else{Z[i]=d;R[i]=r;G[i]=g_;B[i]=b}}}}
function sombra(x,z,r){const p=proj(x,.01,z);if(p[2]<.3)return;const w=F*r/p[2],h=Math.max(1,w*.28);for(let y=Math.max(0,p[1]-h|0);y<Math.min(H,p[1]+h);y++)for(let q=Math.max(0,p[0]-w|0);q<Math.min(W,p[0]+w);q++){const a=(q-p[0])/w,b=(y-p[1])/h;if(a*a+b*b<1){const i=y*W+q;if(Z[i]>p[2]-.8&&Z[i]<p[2]+.8){R[i]*=.45;G[i]*=.45;B[i]*=.5}}}}
function pinta(){
 C.sx=calm?0:(Math.sin(T*61)*trem);C.sy=calm?0:(Math.cos(T*47)*trem);prep();lista=[];if(quadro)quadro();prep();mundo();predio();letreiro();
 // pingos no chao
 for(const p of pingos){p[2]+=.06*vel;if(p[2]>1){p[0]=cam.x+C.s*5+(Math.random()-.5)*12;p[1]=Math.random()*RZ;p[2]=Math.random()*.3}const q=proj(p[0],.02,p[1]);if(q[2]>.4){const r=1+p[2]*22/q[2];for(const s of[-1,1]){const i=(q[1]|0)*W+(q[0]+s*r|0);if(q[1]>0&&q[1]<H&&q[0]+s*r>0&&q[0]+s*r<W&&Math.abs(Z[i]-q[2])<.6){R[i]+=.2;G[i]+=.22;B[i]+=.3}}}}
 lista.sort((a,b)=>b[0]-a[0]).forEach(l=>l[1]());
 // chuva
 if(chuva)for(const p of gotas){const v=p[2]*(3+13*vel);p[1]+=v;p[0]-=v*.18;if(p[1]>H){p[1]=-10;p[0]=Math.random()*(W+50)}if(p[0]<0)p[0]+=W;const n=2+p[2]*15*vel|0;for(let k=0;k<n;k++){const y=p[1]-k|0,x=p[0]+k*.18|0;if(y>=0&&y<H&&x>=0&&x<W){const i=y*W+x,a=.16+.2*p[2];R[i]+=a*.55;G[i]+=a*.62;B[i]+=a*.8}}}
 if(cena2d)cena2d();
 const D=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],qz=26,claro=(1-escuro)*1.12,rc=Math.cos(rol),rs=Math.sin(rol),rz=1/(1+Math.abs(rol)*.62);
 for(let y=0,i=0;y<H;y++){const vy=(y/H-.5),bar=y<BAR||y>=H-BAR;for(let x=0;x<W;x++,i++){if(bar){out[i]=0xff000000;continue}
  let j=i;if(rol){const X=(x-W/2)*rz,Y=(y-H/2)*rz;const u=X*rc+Y*rs+W/2|0,w=Y*rc-X*rs+H/2|0;j=cl(w,0,H-1)*W+cl(u,0,W-1)}
  let r=R[j],q=G[j],b=B[j];if(r>1.05&&b<.15){out[i]=0xff22c8ff;continue}const m=r*.35+q*.45+b*.2,vx=x/W-.5,vg=(1-(vx*vx*1.5+vy*vy*1.3)*(1.15+(1-cor)*.5))*claro;r=mix(m*.84,r,cor);q=mix(m*.96,q,cor);b=mix(m*1.34,b,cor);
  const d=(D[(y&3)*4+(x&3)]/16-.5)/qz;r=((Math.sqrt(cl(r*vg*1.02))+d)*qz+.5|0)/qz;q=((Math.sqrt(cl(q*vg*1.02))+d)*qz+.5|0)/qz;b=((Math.sqrt(cl(b*vg*1.02))+d)*qz+.5|0)/qz;
  out[i]=0xff000000|(cl(b*b)*255<<16)|(cl(q*q)*255<<8)|(cl(r*r)*255)}}
 g.putImageData(im,0,0)}
const BAR=22;let cena2d=null;
const poe=(n,q,x,y,z,alt,o)=>{const p=proj(x,y,z);if(!o?.meio&&y>-.05&&y<.4)sombra(x,z,alt*.3);lista.push([p[2]-(o?.frente||0),()=>boneco(n,q,x,y,z,alt,o)])};
/* ---------- som feito na hora ---------- */
let ac=null,mudo=false,mestre,filtro,zum;
const fontes=[];
function som(){if(ac||!audioCtx)return;try{ac=audioCtx;mestre=ac.createGain();mestre.gain.value=.8;mestre.connect(canais.sfx||ac.destination);const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.loop=true;filtro=ac.createBiquadFilter();filtro.type='lowpass';filtro.frequency.value=5200;const v=ac.createGain();v.gain.value=.09;s.connect(filtro).connect(v).connect(mestre);s.start();som.b=b;
 zum=ac.createOscillator();const zg=ac.createGain();zum.type='sawtooth';zum.frequency.value=55;zg.gain.value=.012;zum.connect(zg).connect(mestre);zum.start();fontes.push(s,zum)}catch(e){ac=null}}
function calaSom(){for(const f of fontes.splice(0))try{f.stop()}catch(e){}if(mestre)try{mestre.disconnect()}catch(e){}ac=null;filtro=null}
function nota(f,d,v=.2,t='square',f2=f){if(!ac)return;const o=ac.createOscillator(),k=ac.createGain(),n=ac.currentTime;o.type=t;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),n+d);k.gain.setValueAtTime(v,n);k.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(k).connect(mestre);o.start();o.stop(n+d)}
function sopro(d,v,f1,f2){if(!ac)return;const s=ac.createBufferSource(),k=ac.createGain(),q=ac.createBiquadFilter(),n=ac.currentTime;s.buffer=som.b;q.type='bandpass';q.frequency.setValueAtTime(f1,n);q.frequency.exponentialRampToValueAtTime(f2,n+d);k.gain.setValueAtTime(v,n);k.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(q).connect(k).connect(mestre);s.start(n,Math.random());s.stop(n+d)}
const passo=()=>sopro(.07,.35,500,180),bum=()=>{nota(75,.22,.6,'sine',34)},trovao=()=>{luz=1;sopro(1.8,.7,220,50)};
/* ---------- roteiro ---------- */
const COR={LM:'#c9a4d6',Chaz:'#7f8cff',Frentista:'#ffcf4a',Frankie:'#ff9166'};
function fala(q,t){$('leg').innerHTML=q?`<b style="color:${COR[q]}">${q}:</b>${t}`:t||'';if(q)for(let i=0;i<Math.min(7,t.length/4);i++)setTimeout(()=>nota({LM:120,Chaz:210,Frentista:290,Frankie:240}[q]*(1+Math.random()*.2),.05,.06),i*70)}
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
async function abertura(){
 cor=corAlvo=1;velAlvo=1;escuro=1;neon=1;cena2d=null;rol=0;fala('','');
 let pp=0;const pisa=(t,v=6.4)=>{if((t*v|0)!==pp){pp=t*v|0;passo()}};
 // PLANO 1, sem corte: atravessa as letras atras do LM, passa por ele, chega na briga, acompanha a queda e tomba na mao
 let foi=0,bat=0;
 await plano(4.1,(k,t)=>{escuro=1-cl(t*3);if(t<2.4)pisa(t);
  const a=sm(t/1.9),b=sm((t-1.55)/1.05),c=sm((t-2.95)/.75);
  trem=t<2.6?.7:trem*.9;rol=.24*c;
  olha(mix(mix(.95,.75,a),mix(1.55,2.75,c),b),mix(mix(1.35,1.45,a),mix(1.25,1.62,c),b),mix(mix(-4.6,2.3,a),mix(5.1,6.5,c),b),mix(mix(-.02,.02,a),.08,b),mix(-.05,-.36,c)-.02*b);
  poe('lmBackRun',t*15,mix(.3,-.12,sm(t/1.3)),0,mix(.5,LMZ,cl(t/2.35)),1.97,{});
  // a briga na beirada
  const s=Math.sin(t*10)*.07,e=cl((t-2.62)/.62);
  if(t<2.62){const v=t*1.55;poe('briga',(v*8|0)%8,1.68+Math.sin(v*6.283)*-.05,0,8.05,1.914,{})}
  else{if(!foi){foi=1;sopro(.35,.8,300,1400);fala('Chaz','PUTA MERDA!');trem=2}
   if(e<.75)poe('frEmp',e<.12?0:e<.24?1:2,1.72+sm(e*3)*.22,0,8.05,1.914,{});else poe('fr',8,1.2-c*.45,0,8.05,1.856,{});
   if(e<1)poe('chCai',0,mix(2.25,MX,e),Math.sin(e*2.6)*1.05-e*e*1.5,mix(8.1,9.55,e),1.8,{flip:1})}
  if(e>=1){if(!bat){bat=1;bum();trem=3;trovao()}pata()}});
 // PLANO 2: pelos olhos de quem ta pendurado
 fala('Frentista','Desculpa! Desculpa, mano!');trem=0;
 await plano(1.5,(k,t)=>{rol=-.05+Math.sin(t*3)*.02;const y=t<.12?-.12:Math.sin(t*5)*.025;
  olha(MX+.25+Math.sin(t*2)*.03,.66+y,10.75,Math.PI+mix(.2,.36,sm(k)),mix(.03,0,k));
  for(const[x,d]of[[MX+.42,0],[MX-.42,.03]])poe('pLongo',0,x,HM+.02+Math.sin(T*23+d*90)*.003,RZ+.03,1.4375,{topo:4,frente:.25,luz:1.1});
  const f=cl((t-.4)/1.1);poe('fr',t<.4?8:(t*17|0)%8,mix(.7,-1.1,f*f),0,8.05,1.856,{flip:t<.4});
  poe('lmRun',corre(t),mix(.6,.05,sm(k)),0,mix(3.2,LMZ,sm(k)),1.75)});
 // PLANO 3: o rosto do LM, de baixo. Olha pro frentista, depois pro Chaz
 rol=0;fala('','');
 await plano(1.7,(k,t)=>{olha(mix(-.14,-.05,k),1.02,mix(6.55,6.38,k),Math.PI,.13);const p=t>.95&&t<1.03;
  if(t>.95&&t<.99)nota(300,.06,.08);poe('lmFace',p?4:t<.95?0:1,0,0,LMZ,1.75,{vento:.35,luz:1.2})})}
// PLANO 4, a escolha: nas costas do LM, frentista na esquerda, mao na direita
function escolhaQ(k,t,cai=0,borda=0){rol=0;olha(Math.sin(t*.5)*.03,1.3,mix(2.8,2.94,k),0,-.03);
 poe('lmBack',0,0,.2+Math.sin(t*2)*.012,LMZ,1.62,{vento:.3,luz:1.05});
 poe('fr',(t*3.4|0)%8,mix(-2.3,-2.75,k),0,8.05,1.856,{flip:1,luz:1.2,borda});pata(cai,{luz:1.35,borda})}
let clique=null,chance=89;
const LIM=6;
async function decisao(){
 fala('','');velAlvo=.07;corAlvo=.3;sopro(.8,.5,1500,120);if(filtro)filtro.frequency.linearRampToValueAtTime(420,ac.currentTime+.6);
 await plano(.85,(k,t)=>escolhaQ(0,t));
 let r=null,ult=9,bat=0;clique=q=>{r=q};chance=89;$('a').hidden=$('b').hidden=$('ch').hidden=false;const an=[...$('s').querySelectorAll('.r')];
 const rr=rodada;let t=0;
 await new Promise((ok,nao)=>{passoFn=dt=>{if(rr!==rodada){passoFn=null;return nao('fim')}t+=dt;const k=cl(t/LIM);chance=Math.round(89-48*Math.pow(k,1.25));$('pc').textContent=chance+'%';
   an.forEach(a=>{a.setAttribute('stroke-dashoffset',Math.round(k*48)/48*100);a.setAttribute('stroke',k>.66?'#ff4a3d':'#ffd23e')});
   const s=Math.ceil(LIM-t);if(s<ult){ult=s;nota(s<3?880:620,.05,.12)}bat-=dt;if(bat<0){bat=mix(.95,.38,k);bum();setTimeout(bum,130);escuro=.12}escuro*=.9;
   quadro=()=>escolhaQ(k,t+.85,k*.1,cl(t*3)*(.75+.25*Math.sin(t*6)));if(r||k>=1){passoFn=null;ok()}}});
 clique=null;escuro=0;$('a').hidden=$('b').hidden=$('ch').hidden=true;velAlvo=1;corAlvo=1;if(filtro)filtro.frequency.linearRampToValueAtTime(5200,ac.currentTime+.3);return r}
const pergunta=ops=>new Promise((ok,nao)=>{const r=rodada;$('q').replaceChildren(...ops.map((o,i)=>{const b=document.createElement('button');b.textContent=o;b.onclick=()=>{$('q').replaceChildren();nota(500,.08,.15);passoFn=null;ok(i)};return b}));const p=quadro;let t=0;passoFn=dt=>{if(r!==rodada){passoFn=null;$('q').replaceChildren();return nao('fim')}t+=dt}});
async function puxar(){
 sopro(.3,.6,400,1200);await plano(.6,(k)=>{olha(mix(0,1.75,sm(k)),mix(1.3,1.4,k),mix(2.94,5.2,sm(k)),mix(0,.1,k),mix(-.03,-.17,k));poe('lmBackRun',k*9,mix(0,2.05,sm(k)),0,mix(LMZ,7.9,sm(k)),1.97);poe('fr',(k*10|0)%8,mix(-2.75,-4.9,k),0,8.05,1.856,{flip:1});pata(.1)});
 let pegou=0;await plano(2.4,(k,t)=>{if(t>.42&&!pegou){pegou=1;bum();trem=6;nota(180,.3,.2,'triangle',360)}trem*=.88;deCima();mortos(.6);const s=t>.8?-sm((t-.85)/1.5)*1.05:t>.3?.07:.03;pendurado(s,t>.42,sm(t/.42))});
 trem=0;fala('Chaz','Tu veio.');
 await plano(2.8,(k,t)=>{olha(mix(2.2,2,k),1.05,mix(4.5,4.9,k),0,-.03);poe('chSit',0,2.6,0,8.1,1.75,{flip:1});poe('lmReach',0,1.45,0,8,1.75)});
 fala('','O frentista olha pra trás, vê que deu certo e some com o galão.');
 await plano(3.2,(k,t)=>{olha(mix(-8.6,-10,k),1.2,4.3,-.1,-.03);poe('fr',t<1.6?8:(corre(t,16)|0)%8,t<1.6?-10.4:mix(-10.4,-15.2,(t-1.6)/1.6),0,8.05,1.856,{flip:t>=1.6})});
 return ['O Chaz tá vivo','Amizade com o Chaz: subiu. O sítio vai ter um galão a menos.']}
async function atras(){const ch=chance,aguenta=Math.random()*100<ch;let pp=0;res.aguentou=aguenta;
 fala('','');await plano(2,(k,t)=>{if((t*7|0)!==pp){pp=t*7|0;passo()}trem=.7;const b=sm(k);olha(mix(0,-10.6,b),mix(1.3,1.25,k),mix(2.94,3.6,b),mix(0,-.18,Math.sin(b*3.1)),mix(-.03,-.04,b));poe('lmRun',corre(t),mix(0,-10.9,b),0,mix(LMZ,7.2,b),1.75,{flip:1});poe('fr',(corre(t,18)|0)%8,mix(-2.75,-13.6,b),0,8.05,1.856,{flip:1})});
 trem=0;fala('Frentista','É pro gerador. Meu pai respira por aparelho.');
 const enc=(k,t)=>{olha(-12.4,1.1,4.2,0,-.03);poe('fr',8,-13.6+Math.sin(T*40)*.015,0,8.05,1.856);poe('lmIdle',T*3,-11.4,0,7.9,1.856,{flip:1,vento:.3})};
 await plano(2.6,enc);const toma=await pergunta(['Tomar o galão','Deixar com ele']);res.toma=toma===0;
 fala('Frentista',toma===0?'...':'Teu amigo. Vai. VAI!');await plano(1.7,enc);
 fala('','');await plano(.5,k=>{escuro=k;enc(k)});
 if(aguenta){await plano(3.4,(k,t)=>{escuro=1-cl(t*2);olha(mix(1.4,1.9,k),1.1,mix(4,4.7,k),.05,-.03);poe('chSit',t>1.4?1:0,MX,0,8.1,1.75);if(k>.3&&k<.33)fala('Chaz','Achei que tu vinha.')});
  return ['O Chaz aguentou','Ele subiu sozinho, com '+ch+'% de chance. Amizade com o Chaz: caiu.'+galao(toma)]}
 await plano(3,(k,t)=>{escuro=1-cl(t*2);olha(MX,mix(1.75,1.5,k),mix(6,7,k),0,mix(-.36,-.5,k));marcas()});
 fala('Frankie','Cadê ele?');await plano(2.2,()=>{olha(MX,1.5,7,0,-.5);marcas()});fala('','');await plano(.6,k=>{escuro=k;marcas()});
 return ['Chaz morreu','A história continua. A chance era '+ch+'%.'+galao(toma)]}
const galao=q=>q===0?' O galão é de vocês.':' O galão ficou com o frentista.';
function marcas(){cena2d=()=>{for(let d=0;d<4;d++)for(let j=0;j<24;j++){const p=proj(MX-.17+d*.11,HM+.005,RZ-.3+j*.012);for(let e=0;e<3;e++){const x=p[0]+e|0,i=(p[1]|0)*W+x;if(p[1]>0&&p[1]<H&&x>=0&&x<W&&(j*7+d*5)%6){R[i]=.8;G[i]=.84;B[i]=1}}}}}
async function parado(){fala('Frentista','AJUDA ELE, PORRA!');corAlvo=.6;
 await plano(1.2,(k,t)=>{escolhaQ(1,t,.1);lista.length=0;poe('lmBack',0,0,.2,LMZ,1.62,{vento:.3,luz:1.05});poe('fr',8,-2.75,0,8.05,1.856);pata(.1)});
 velAlvo=.35;await plano(1.9,(k,t)=>{deCima();mortos(.7);const s=k<.55?k*.35:.2+Math.pow((k-.55)/.45,2)*1.1;pendurado(s);if(k>.55&&k<.6)fala('','')});
 sopro(.5,.6,900,90);velAlvo=1;await plano(.12,k=>{escuro=k;deCima();mortos(.7)});escuro=1;bum();await plano(1.1,()=>{});
 return ['Chaz morreu','A história continua. Ninguém escolheu, e o frentista fugiu com o galão.']}
async function joga(pula){rodada++;const r=rodada;som();ac?.resume?.();await carrega;$('m').hidden=true;$('q').replaceChildren();fala('','');['a','b','ch'].forEach(i=>$(i).hidden=true);escuro=0;trem=0;rol=0;cena2d=null;vel=velAlvo=1;cor=corAlvo=1;
 res={};try{if(!pula)await abertura();const d=await decisao();res.escolha=d==='a'?'atras':d==='b'?'puxar':'tempo';res.chance=chance;const f=await(d==='a'?atras:d==='b'?puxar:parado)();
  fala('','');cena2d=null;{const e=quadro;await plano(.5,k=>{e&&e();escuro=Math.max(escuro,k*.72)})}fim(...f)}catch(e){if(e!=='fim')throw e}}
let res={};
function fim(t,p){$('m').hidden=false;$('m').querySelector('h1').textContent=t;$('m').querySelector('p').textContent=p;const b=document.createElement('button');b.textContent='Continuar';b.onclick=()=>{parar();aoFim(res)};$('m').querySelector('div').replaceChildren(b)}
$('a').onclick=()=>clique&&clique('a');$('b').onclick=()=>clique&&clique('b');
const tecla=e=>{if(!clique)return;if(e.key==='ArrowLeft'||e.code==='KeyA')clique('a');if(e.key==='ArrowRight'||e.code==='KeyD')clique('b')};
/* ---------- laco (liga e desliga com a cena do jogo) ---------- */
let ant=0,quadroRaf=0,ativo=false;
function laco(n){if(!ativo)return;const dt=Math.min(.05,(n-ant)/1000||0);ant=n;vel+=(velAlvo-vel)*Math.min(1,dt*7);cor+=(corAlvo-cor)*Math.min(1,dt*6);T+=dt*mix(vel,1,.12);luz*=Math.pow(.02,dt);relampago-=dt*vel;if(relampago<0){relampago=7+Math.random()*7;if(!calm&&!rodada)trovao()}
 if(passoFn)passoFn(dt);const t0=performance.now();pinta();gasto+=(performance.now()-t0-gasto)*.05;if(gasto>24)leve=1;quadroRaf=requestAnimationFrame(laco)}
function iniciar(){parar();ativo=true;raiz.classList.add('on');fit();addEventListener('resize',fit);addEventListener('keydown',tecla);$('m').hidden=true;escuro=1;
 carrega.then(()=>{if(!ativo)return;ant=performance.now();quadroRaf=requestAnimationFrame(laco);joga(0)})}
function parar(){ativo=false;rodada++;passoFn=null;clique=null;cancelAnimationFrame(quadroRaf);removeEventListener('resize',fit);removeEventListener('keydown',tecla);calaSom();raiz.classList.remove('on');['a','b','ch','m'].forEach(i=>$(i).hidden=true);$('q').replaceChildren();fala('','')}
return{iniciar,parar,get T(){return T},get ativo(){return ativo}};
}
