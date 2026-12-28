// A maquina de mentira dos testes da noite do AP (testar_janela3d.js, testar_mochila3d.js): o jogo montado rodando sem placa e sem desenhar.
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','saida','jogo.html'),'utf8'), code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{}, espera=ms=>new Promise(r=>setTimeout(r,ms)), errs=[], ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
const dadosDe=(w,h)=>{const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=16){d[i]=d[i+1]=d[i+2]=120;d[i+3]=255}return d};
const contexto=sem=>new Proxy({createImageData:sem?0:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:dadosDe(w,h)}),putImageData:noop,measureText:t=>({width:t.length*9})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
function abrir(guardado={},semTela) {
 function el(id){const o={id,style:{},textContent:'',children:[],hidden:false,ouve:{},width:0,height:0,
  classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(...c){c.forEach(x=>this._s.add(x))},remove(...c){c.forEach(x=>this._s.delete(x))},contains(c){return this._s.has(c)}},
  addEventListener(e,f){(o.ouve[e]=o.ouve[e]||[]).push(f)},setAttribute:noop,getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,querySelector:()=>o.filho||(o.filho=el('filho')),appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
  o.getContext=()=>o.ctx||(o.ctx=contexto(semTela));Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
 const S={els:{},quadros:[],relogio:0,tocou:[],janela:{},guardado};
 const s={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,Promise,Float32Array,Uint32Array,Uint8Array,Uint8ClampedArray,setTimeout,clearTimeout,clearInterval,setInterval:noop,localStorage:{getItem:k=>guardado[k]||null,setItem:(k,v)=>{guardado[k]=String(v)}},
  document:{getElementById:id=>S.els[id]||(S.els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({textContent:t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
  navigator:{},screen:{},performance:{now:()=>S.relogio},requestAnimationFrame:f=>{S.quadros.push(f);return S.quadros.length},cancelAnimationFrame:noop,
  Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
 s.window=s;s.innerWidth=915;s.innerHeight=412;s.devicePixelRatio=2.6;s.addEventListener=(e,f)=>(S.janela[e]=S.janela[e]||[]).push(f);s.removeEventListener=noop;s.aoSom=e=>S.tocou.push(e);
 vm.createContext(s);vm.runInContext(code,s);S.J=s.jogo;S.body=s.document.body;
 S.passo=async(n,ms=33)=>{for(let k=0;k<n;k++){S.relogio+=ms;const q=S.quadros;S.quadros=[];q.forEach(f=>f(S.relogio));await null;await null;await null}};
 S.ate=async(q,max)=>{let n=0; for(;n<max&&!q();n++) await S.passo(1); return n<max;};
 return S;
}
const chega4=J=>{const alvo=J.cena.def.passos.findIndex(p=>p.acao==='janela3d'); let n=0; while(n++<200000&&J.cena.i<alvo&&J.cena.id==='apartamento4'){if(J.dialogo.ativo) J.avancarFala(); J.atualizar(1/60);} return alvo;};
const chega5=(J,cam)=>{const alvo=J.cena.def.passos.findIndex(p=>p.acao==='ap3d'&&p.caminho===cam); let n=0; while(n++<200000&&J.cena.i<alvo&&J.cena.id==='apartamento5'){const D=J.dialogo; if(D.ativo&&D.escolha&&D.t>0.4) J.escolher(D.escolha==='arma2'?(cam==='mochila'?1:0):cam==='mochila'?1:0); else if(D.ativo) J.avancarFala(); if(J.cena.alerta&&J.cena.alerta.estado==='esperandoOk') J.apertarOkAlerta(); J.atualizar(1/60);} return alvo;};
const entra=async(dif='medio')=>{const Q=abrir(); await espera(90); const J=Q.J; J.arvore.forca3d.sim=true; J.comecarHistoria(dif); J.comecarCena('apartamento4',true); Q.alvo=chega4(J); for(let i=0;i<6000&&!(J.palco&&J.palco.info);i++){Q.relogio+=1; await espera(0);} J.palco.salta=400; Q.P=J.palco; Q.am=()=>J.relacoes&&J.relacoes['lm+rilley']?J.relacoes['lm+rilley'].amizade:5; return Q;};
module.exports={fs,path,espera,errs,ok,abrir,chega4,chega5,entra};
