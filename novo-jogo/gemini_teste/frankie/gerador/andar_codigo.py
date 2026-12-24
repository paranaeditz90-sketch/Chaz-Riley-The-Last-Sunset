# Andar da Frankie (Gemini) refeito por codigo: cabeca fixa, rabo fixo balancando,
# perna de tras mais escura (alternando), quadros intermediarios por inclinacao das pernas.
import math, sys
import numpy as np
from PIL import Image
D='/mnt/project-files/novo-jogo/gemini_teste/frankie/'
SRC=D+'frankie_gemini_andar_v3_4q.png'
W,H=46,52; TOP=2; CW,CH=48,56   # quadro de saida 48x56 com margem

WH={(239,238,244),(237,233,241)}; LIL=(191,168,184)
WHITE=WH|{LIL}
RED={(198,49,16),(174,36,12),(140,50,32),(97,51,43),(85,52,46),(53,42,48)}
DARK={(40,19,35),(47,8,25)}
STRAY={(47,50,55)}
# tons da perna de tras (longe)
FAR={(239,238,244):(212,200,216),(237,233,241):(208,196,212),LIL:(166,142,160)}

def load():
    a=np.array(Image.open(SRC).convert('RGBA'))
    fr=[]
    for i in range(4):
        f=a[:,i*W:(i+1)*W].copy()
        dy=0 if i in (0,2) else 1          # 1 e 3 estao 1px acima: normaliza
        g=np.zeros((CH,CW,4),np.uint8)
        g[TOP+dy:TOP+dy+H,1:1+W]=f
        fr.append(g)
    return fr

def rgb(p): return tuple(int(v) for v in p[:3])

def clean_stray(g):
    for y in range(CH):
        for x in range(CW):
            if g[y,x,3] and rgb(g[y,x]) in STRAY|{(53,42,48)}:
                # vira a cor mais comum dos vizinhos
                viz=[rgb(g[b,a]) for a,b in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)) if 0<=a<CW and 0<=b<CH and g[b,a,3] and rgb(g[b,a]) not in STRAY]
                if viz: g[y,x,:3]=max(set(viz),key=viz.count)
                else: g[y,x]=0
    # pixels soltos (sem vizinho 8)
    for y in range(CH):
        for x in range(CW):
            if g[y,x,3]:
                n=sum(1 for a in (-1,0,1) for b in (-1,0,1) if (a or b) and 0<=x+a<CW and 0<=y+b<CH and g[y+b,x+a,3])
                if n==0: g[y,x]=0
    return g

HEAD_Y=TOP+26   # linhas <= isso sao cabeca
def head_mask(g):
    m=np.zeros((CH,CW),bool)
    m[:HEAD_Y+1]=g[:HEAD_Y+1,:,3]>0
    for y in range(HEAD_Y+1,HEAD_Y+5):
        for x in range(CW):
            xx=x-1
            if y==HEAD_Y+4 and xx>17: continue
            if g[y,x,3] and rgb(g[y,x]) in RED|DARK and (xx<=17 or xx>=33): m[y,x]=True
    return m

def tail_mask(g):
    m=np.zeros((CH,CW),bool)
    for y in range(TOP+31,TOP+45):
        for x in range(0,1+15):
            p=g[y,x]
            if not p[3]: continue
            c=rgb(p)
            if c in RED: m[y,x]=True
            elif c in DARK:
                viz=[rgb(g[b,a]) for a,b in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)) if g[b,a,3]]
                if not any(v in WHITE for v in viz): m[y,x]=True
    return m

def recolor(g, mask, table):
    for y,x in zip(*np.where(mask)):
        c=rgb(g[y,x])
        if c in table: g[y,x,:3]=table[c]

def leg_masks(g, split, y0):
    """perna de tras = x<split, perna da frente = x>=split, de y0 ate o chao"""
    yy,xx=np.mgrid[0:CH,0:CW]
    body=g[:,:,3]>0
    back=body&(yy>=y0)&(xx<split)
    front=body&(yy>=y0)&(xx>=split)
    return back,front

def shear_legs(g, split, y0, s, near):
    """aproxima as pernas: frente vai -s px no pe, tras +s px; desenha a perna de perto por cima"""
    if s==0: return g
    out=g.copy()
    back,front=leg_masks(g,split,y0)
    out[back|front]=0
    ybot=TOP+H-1
    def put(mask,sign):
        for y,x in zip(*np.where(mask)):
            d=sign*round(s*max(0,y-y0)/(ybot-y0))
            X=x+d
            if 0<=X<CW: out[y,X]=g[y,x]
    if near=='front': put(back,+1); put(front,-1)
    else: put(front,-1); put(back,+1)
    return out

def crouch(g, y_cut, n):
    """n>0: tira n linhas em y_cut e desce o que esta acima; n<0: estica a linha y_cut"""
    if n==0: return g
    out=np.zeros_like(g)
    if n>0:
        out[y_cut+n:]=g[y_cut+n:]
        out[n:y_cut+n]=g[0:y_cut]
    else:
        k=-n
        out[y_cut:]=g[y_cut:]
        for i in range(k): out[y_cut-1-i]=g[y_cut]
        out[0:y_cut-k]=g[k:y_cut]
    return out

def shift(g,dx,dy):
    out=np.zeros_like(g)
    ys,xs=np.where(g[:,:,3]>0)
    for y,x in zip(ys,xs):
        Y,X=y+dy,x+dx
        if 0<=X<CW and 0<=Y<CH: out[Y,X]=g[y,x]
    return out

def over(base,top):
    m=top[:,:,3]>0; base=base.copy(); base[m]=top[m]; return base

def tail_layer(tail, tip_dy, base_x):
    """balanco: ponta sobe/desce tip_dy, proporcional a distancia da base"""
    out=np.zeros_like(tail)
    ys,xs=np.where(tail[:,:,3]>0)
    for y,x in zip(ys,xs):
        t=max(0,(base_x-x))/base_x
        Y=y+round(tip_dy*t)
        if 0<=Y<CH: out[Y,x]=tail[y,x]
    # tapa buracos de 1px na vertical
    for y in range(1,CH-1):
        for x in range(CW):
            if not out[y,x,3] and out[y-1,x,3] and out[y+1,x,3] and rgb(out[y-1,x]) not in DARK:
                out[y,x]=out[y-1,x]
    return out

def build():
    fr=[clean_stray(f) for f in load()]
    hm=head_mask(fr[0])
    head=fr[0].copy(); head[~hm]=0
    tm=tail_mask(fr[0])
    tail=fr[0].copy(); tail[~tm]=0
    bodies=[]
    for f in fr:
        b=f.copy()
        b[head_mask(f)]=0
        # restos da ponta da orelha embaixo da cabeca
        for y in range(HEAD_Y+1,HEAD_Y+5):
            for x in range(1+4,1+18):
                if b[y,x,3] and rgb(b[y,x]) in RED|DARK:
                    viz=[rgb(b[q,p]) for p,q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)) if b[q,p,3]]
                    if not any(v in WHITE for v in viz) and not (y>=TOP+30 and x<=1+3): b[y,x]=0
        b[tail_mask(f)]=0
        bodies.append(b)
    C_A,P_A,C_B,P_B=bodies
    # perna de tras escura no contato A (perna de longe = de tras)
    SPA,SPB=1+22,1+21; Y0=TOP+44
    back,front=leg_masks(C_A,SPA,Y0); recolor(C_A,back,FAR)
    # contato B: troca, perna da frente e a de longe
    back,front=leg_masks(C_B,SPB,Y0)
    recolor(C_B,front,FAR)
    for y,x in zip(*np.where(back)):
        if rgb(C_B[y,x])==LIL: C_B[y,x,:3]=(237,233,241)
    # passagem A: perna que passa (de longe) ja esta lilas; ok
    # passagem B: perna que passa e a de perto -> clareia joelho; perna de apoio escurece
    yy,xx=np.mgrid[0:CH,0:CW]
    knee=(P_B[:,:,3]>0)&(yy>=TOP+38)&(yy<=TOP+44)&(xx>=1+25)
    for y,x in zip(*np.where(knee)):
        if rgb(P_B[y,x])==LIL: P_B[y,x,:3]=(237,233,241)
    sup=(P_B[:,:,3]>0)&(yy>=TOP+44)
    recolor(P_B,sup,FAR)
    # sequencia de 8: (corpo, pernas s, sobe/desce)
    seq=[('CA',0,0),('CA',2,1),('PA',0,-1),('CB',2,0),('CB',0,0),('CB',2,1),('PB',0,-1),('CA',2,0)]
    B={'CA':(C_A,SPA,'front'),'CB':(C_B,SPB,'back'),'PA':(P_A,None,None),'PB':(P_B,None,None)}
    tips=[round(1.6*math.sin(2*math.pi*i/8)) for i in range(8)]
    out=[]
    for i,(k,s,bob) in enumerate(seq):
        body,sp,near=B[k]
        b=shear_legs(body,sp,Y0,s,near) if sp else body
        b=crouch(b,TOP+43,bob)
        prev_bob=seq[i-1][2]
        hb=round((bob+prev_bob)/2) if bob!=prev_bob else bob   # cabeca atrasa
        hb=bob
        t=tail_layer(tail,tips[i],1+14)
        # encosta a base do rabo no corpo (passagem tem tronco mais estreito)
        bx=min(x for y in range(TOP+35,TOP+40) for x in range(CW) if b[y+bob if 0<=y+bob<CH else y,x,3] and rgb(b[y+bob,x]) in WHITE)
        tx=max(x for y in range(TOP+35,TOP+40) for x in range(CW) if t[y,x,3])
        t=shift(t,max(0,bx-tx),bob)
        h=shift(head,0,hb)
        g=np.zeros((CH,CW,4),np.uint8)
        g=over(g,t); g=over(g,b); g=over(g,h)
        g=clean_stray(g)
        out.append(Image.fromarray(g))
    return out

def export(frames, nome, ms=95):
    sheet=Image.new('RGBA',(CW*len(frames),CH),(0,0,0,0))
    for i,f in enumerate(frames): sheet.paste(f,(i*CW,0))
    sheet.save(D+f'{nome}_8q.png')
    big=[]
    for f in frames:
        bg=Image.new('RGBA',f.size,(60,64,72,255)); bg.alpha_composite(f)
        big.append(bg.resize((CW*6,CH*6),Image.NEAREST).convert('P',palette=Image.ADAPTIVE,colors=64))
    big[0].save(D+f'{nome}_6x.gif',save_all=True,append_images=big[1:],duration=ms,loop=0,disposal=2)
    bg=Image.new('RGBA',sheet.size,(60,64,72,255)); bg.alpha_composite(sheet)
    bg.resize((sheet.width*6,sheet.height*6),Image.NEAREST).save(D+f'{nome}_folha_6x.png')
    return sheet

if __name__=='__main__':
    fr=build(); export(fr,'frankie_codigo_andar')
    print('ok')
