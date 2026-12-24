const fs=require('fs'),vm=require('vm');
const [,,W,H,outName,script]=process.argv;
const html=fs.readFileSync('/mnt/project-files/novo-jogo/prototipo/fase_teste.html','utf8');
let code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const SP=JSON.parse(fs.readFileSync('/home/user/fase/sprites.json'));
const order=['chazAndar','chazParado','rilleyAndar','rilleyParado']; let imgIdx=0;
function parse(c){ if(c[0]==='#') return [parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16),1];
 const m=c.match(/rgba?\(([^)]+)\)/); const p=m[1].split(',').map(Number); return [p[0],p[1],p[2],p.length>3?p[3]:1]; }
class Cv{constructor(w,h){this.width=w;this.height=h;this.style={};}
 set width(v){this._w=v;this.data=new Float32Array(v*(this._h||0)*4)} get width(){return this._w}
 set height(v){this._h=v;this.data=new Float32Array((this._w||0)*v*4)} get height(){return this._h}
 getContext(){return this.ctx||(this.ctx=new Ctx(this))}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:130}} addEventListener(){} setPointerCapture(){}}
class Ctx{constructor(c){this.c=c;this.t=[1,1,0,0];this.st=[];this.fillStyle='#000';}
 setTransform(a,b,c,d,e,f){this.t=[a,d,e,f]} save(){this.st.push(this.t.slice())} restore(){this.t=this.st.pop()}
 translate(x,y){this.t[2]+=x*this.t[0];this.t[3]+=y*this.t[1]} scale(x,y){this.t[0]*=x;this.t[1]*=y}
 put(x,y,r,g,b,a){const C=this.c;if(x<0||y<0||x>=C._w||y>=C._h||a<=0)return;const i=(y*C._w+x)*4,d=C.data,ia=d[i+3];
  const oa=a+ia*(1-a); if(oa<=0)return; d[i]=(r*a+d[i]*ia*(1-a))/oa;d[i+1]=(g*a+d[i+1]*ia*(1-a))/oa;d[i+2]=(b*a+d[i+2]*ia*(1-a))/oa;d[i+3]=oa;}
 fillRect(x,y,w,h){const [r,g,b,a]=parse(this.fillStyle);const [sx,sy,ex,ey]=this.t;
  let x0=Math.round(x*sx+ex),x1=Math.round((x+w)*sx+ex),y0=Math.round(y*sy+ey),y1=Math.round((y+h)*sy+ey);
  if(x0>x1)[x0,x1]=[x1,x0]; if(y0>y1)[y0,y1]=[y1,y0];
  for(let yy=Math.max(0,y0);yy<Math.min(this.c._h,y1);yy++)for(let xx=Math.max(0,x0);xx<Math.min(this.c._w,x1);xx++)this.put(xx,yy,r,g,b,a);}
 strokeRect(){}
 clearRect(x,y,w,h){const [sx,sy,ex,ey]=this.t;for(let yy=Math.round(y*sy+ey);yy<Math.round((y+h)*sy+ey);yy++)for(let xx=Math.round(x*sx+ex);xx<Math.round((x+w)*sx+ex);xx++){if(xx<0||yy<0||xx>=this.c._w||yy>=this.c._h)continue;const i=(yy*this.c._w+xx)*4;this.c.data[i+3]=0;}}
 drawImage(img,...a){ let sx,sy,sw,sh,dx,dy,dw,dh; if(a.length===2){[dx,dy]=a;sx=0;sy=0;sw=img.width;sh=img.height;dw=sw;dh=sh}else [sx,sy,sw,sh,dx,dy,dw,dh]=a;
  const [tsx,tsy,ex,ey]=this.t; let X0=dx*tsx+ex,X1=(dx+dw)*tsx+ex,Y0=dy*tsy+ey,Y1=(dy+dh)*tsy+ey;
  const fx=X1<X0, fy=Y1<Y0; const xa=Math.round(Math.min(X0,X1)),xb=Math.round(Math.max(X0,X1)),ya=Math.round(Math.min(Y0,Y1)),yb=Math.round(Math.max(Y0,Y1));
  const src=img.data, SW=img.width;
  for(let y=Math.max(0,ya);y<Math.min(this.c._h,yb);y++){ let v=(y+0.5-ya)/(yb-ya); if(fy)v=1-v; const syy=Math.floor(sy+v*sh);
   for(let x=Math.max(0,xa);x<Math.min(this.c._w,xb);x++){ let u=(x+0.5-xa)/(xb-xa); if(fx)u=1-u; const sxx=Math.floor(sx+u*sw);
    if(sxx<0||syy<0||sxx>=SW||syy>=img.height)continue; const i=(syy*SW+sxx)*4; this.put(x,y,src[i],src[i+1],src[i+2],img.isImg?src[i+3]/255:src[i+3]); } } }
 set imageSmoothingEnabled(v){} set strokeStyle(v){} set lineWidth(v){}}
const els={};
const mk=id=>{const c=new Cv(1,1);c.id=id;c.classList={toggle(){},contains(){return false}};c.textContent='';return c};
const sb={console,Math,JSON,Date,Object,Array,Map,Set,setTimeout,clearInterval,setInterval,
 document:{getElementById:id=>els[id]||(els[id]=mk(id)),createElement:()=>new Cv(1,1),addEventListener(){},documentElement:{}},
 navigator:{},screen:{},performance:{now:()=>0},requestAnimationFrame(){},
 Image:class{set src(v){const s=SP[order[imgIdx++]];this.width=s.w;this.height=s.h;this.data=s.d;this.isImg=true;setTimeout(()=>this.onload(),0)}}};
sb.window=sb;sb.innerWidth=+W;sb.innerHeight=+H;sb.devicePixelRatio=1;
sb.addEventListener=()=>{};
vm.createContext(sb); vm.runInContext(code,sb);
setTimeout(()=>{ const J=sb.jogo,E=J.ent,P=J.pers; const step=n=>{for(let i=0;i<n;i++)J.atualizar(1/120)};
 eval(script||'');
 J.desenhar(); const C=els.tela; const buf=Buffer.alloc(C._w*C._h*3);
 for(let i=0;i<C._w*C._h;i++){buf[i*3]=C.data[i*4];buf[i*3+1]=C.data[i*4+1];buf[i*3+2]=C.data[i*4+2];}
 fs.writeFileSync(outName+'.raw',buf); fs.writeFileSync(outName+'.dim',C._w+' '+C._h);
},10);
