/* Universum · Schattierer für das Niedergehen: Landschaft, Himmel von unten, Wolken. Reihenfolge und Zweck stehen in landung.js.
   Alle Längen in km, alle Richtungen im Ankersystem: x und z liegen flach, y zeigt am Anker nach oben. */
(function (W) {
'use strict';
var U = W.U, G = U.glsl, L = U.landglsl = {}, KOPF = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DArray;\n';
var HASH = `
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h33(ivec3 p){return vec3(pcg(uvec3(p))>>8u)/16777216.;}
`;
/* ---------- Grobe Karte: dieselbe Rechnung wie die Kugel von oben, nur näher ---------- */
L.makro = function () {
  function tausch(q, a, b) { if (q.indexOf(a) < 0) throw new Error('Kugelschattierer hat sich geändert, Landung braucht: ' + a.slice(0, 40)); return q.replace(a, b); }
  var q = G.back, i = q.indexOf('vec3 ri(vec2 q)'), j = q.indexOf('\n', i); if (i < 0) throw new Error('Kugelschattierer ohne ri');
  q = q.slice(0, i) + 'layout(location=2) out vec4 oC;uniform vec3 uPa,uPu,uPv;uniform float uPw,uNurWolke;vec3 ri(vec2 q){vec2 x=q*uPw;return normalize(uPu*x.x+uPv*x.y+uPa*sqrt(max(0.,1.-dot(x,x))));}' + q.slice(j);
  q = tausch(q, 'float h=hoehe(d),e=uEps', 'float h=hoehe(d);oC=vec4(h,0.,0.,1.);float e=uEps');
  return tausch(q, 'vec3 d=ri(vP),', 'vec3 d=ri(vP);oC=vec4(0.);if(uNurWolke>.5){oA=vec4(0.);oB=vec4(0.,0.,wolke(d),0.);return;}vec3 ');
};
/* ---------- Eine Stufe Landschaft: Höhe und Farbe ---------- */
L.land = function (art) { return KOPF + '#define ART ' + art + '\n' + HASH + `
in vec2 vP;layout(location=0) out vec4 oH;layout(location=1) out vec4 oC;
uniform vec2 uMi;uniform float uTx,uR;uniform ivec3 uGi[18];uniform vec3 uGf[18];uniform mat3 uGr[18];
uniform sampler2DArray uMA,uMB,uMH;uniform vec3 uPv[3],uPx[3],uPz[3];uniform float uPw[3];
uniform vec3 uF0,uF1,uF2,uF3;uniform vec4 uZ0,uZ1;uniform float uEis,uKalt,uIo,uSeen;uniform int uEcht;/* 1 Erde, 2 Mond: das Große kommt aus Messungen, erfunden wird nur, was feiner ist */uniform vec3 uWi;uniform float uWp[4];
float lam(int k){return 64./exp2(float(k));}
float oct(int k){return smoothstep(2.,4.5,lam(k)/uTx);}
/* Rauschen mit Ableitung, der Punkt ist ganze Zelle plus Rest: bis auf den Meter genau, überall auf der Welt */
void gitter(int k,vec3 q,out ivec3 i,out vec3 w){vec3 x=uGr[k]*q/lam(k)+uGf[k];vec3 g=floor(x);w=x-g;i=ivec3(g)+uGi[k];}
vec4 vn(int k,vec3 q,int s){ivec3 i;vec3 w;gitter(k,q,i,w);i+=s*ivec3(71,-37,113);vec3 u=w*w*w*(w*(w*6.-15.)+10.),du=30.*w*w*(w*(w-2.)+1.);
 float a=h33(i).x,b=h33(i+ivec3(1,0,0)).x,c=h33(i+ivec3(0,1,0)).x,d=h33(i+ivec3(1,1,0)).x,e=h33(i+ivec3(0,0,1)).x,f=h33(i+ivec3(1,0,1)).x,g=h33(i+ivec3(0,1,1)).x,h=h33(i+ivec3(1,1,1)).x;
 float k0=a,k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;
 vec3 dv=2.*du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y);
 return vec4(-1.+2.*(k0+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z),dv*uGr[k]);}
float summe(int k,int n,vec3 q,int s,float r){float a=1.,x=0.;for(int i=0;i<n;i++){float w=oct(k+i);if(w<=0.)break;x+=a*w*vn(k+i,q,s).x;a*=r;}return x;}
/* Gebirge: wo es steil wird, nehmen die feinen Lagen ab, wie nach langem Regen */
float berg(int k,int n,vec3 q,int s,float e){float a=1.,x=0.;vec3 d=vec3(0.);for(int i=0;i<n;i++){float w=oct(k+i);if(w<=0.)break;vec4 v=vn(k+i,q,s);d+=v.yzw*.5*w;x+=a*w*(v.x*.5+.5)/(1.+e*dot(d,d));a*=.5;}return x;}
/* Grate */
float grat(int k,int n,vec3 q,int s,float r){float a=.5,x=0.,g=1.;for(int i=0;i<n;i++){float w=oct(k+i);if(w<=0.)break;float v=1.-abs(vn(k+i,q,s).x);v*=v;x+=a*v*g*w;g=clamp(v*1.5,0.,1.);a*=r;}return x;}
/* Risse und Platten: Abstand zur Grenze, Kennzahl, Lage in der Platte */
vec4 platten(int k,vec3 q,int s,out vec3 kz,out vec3 in1){ivec3 c;vec3 w;gitter(k,q,c,w);c+=s*ivec3(31,17,-53);float a=9.,b=9.;kz=vec3(0.);in1=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ivec3 g=ivec3(x,y,z);vec3 h=h33(c+g);vec3 r=vec3(g)+h-w;float d=dot(r,r);if(d<a){b=a;a=d;kz=h;in1=r;}else if(d<b)b=d;}return vec4(sqrt(b)-sqrt(a),sqrt(a),0.,0.);}
float krater(int k,vec3 q,int s,float dicht,out float wurf){wurf=0.;ivec3 c;vec3 w;gitter(k,q,c,w);c+=s*ivec3(13,-29,41);vec3 h=h33(c);if(h.x>dicht)return 0.;float r=.10+.26*h.y*h.y;vec3 m=vec3(.5)+(h33(c+91)-.5)*(1.-2.*r*1.35);float d=length(w-m)/r;if(d>1.35)return 0.;
 float alt=.35+.65*h.z;float b=d<1.?mix(-.42,(d*d-1.)*.42,smoothstep(.0,.55,d))+(r>.2?.13*exp(-d*d*28.):0.):0.;b+=.16*exp(-pow((d-1.)/(d<1.?.10:.17),2.));wurf=exp(-pow((d-1.)/.25,2.))*h.z;return b*r*lam(k)*alt*smoothstep(1.35,1.15,d);}
/* Brocken: Kuppeln mit Ecken, verstreut. a: wie dicht */
float brocken(vec3 q,int k0,int k1,float a,out float wa){float h=0.;wa=0.;for(int k=k0;k<k1;k++){float ok=oct(k);if(ok<=0.)break;ivec3 c;vec3 w;gitter(k,q,c,w);vec3 z=h33(c+5);if(z.x>a)continue;float ra=.07+.17*z.y*z.y;vec3 m=vec3(.5)+(h33(c+77)-.5)*(1.-2.6*ra);vec3 e=(w-m)*(vec3(.8)+.5*h33(c+177));float d=length(e)/ra+.16*vn(min(k+2,17),q,47).x;float x=sqrt(max(0.,1.-d*d))*ra*lam(k)*.72*ok;if(x>h){h=x;}wa=max(wa,smoothstep(1.,.8,d)*ok);}return h;}
/* Dünen: flach gegen den Wind, steil dahinter, mit scharfem Kamm */
float duene(vec3 q,float l,float ph,float wf){float t=fract(dot(q,uWi)/l+ph+wf);float x=t/.70;if(t<.70)return x*(.42+.58*x);float y=(t-.70)/.30;return pow(1.-y,1.55);}
vec4 bs(float x){float x2=x*x,x3=x2*x;return vec4(1.-3.*x+3.*x2-x3,4.-6.*x2+3.*x3,1.+3.*x+3.*x2-3.*x3,x3)/6.;}
void main(){vec2 p=uMi+vP*uTx*256.;float r=length(p),th=r/uR,sn=th<1e-3?1.-th*th/6.:sin(th)/th,sh=sin(th*.5);vec3 q=vec3(p.x*sn,-2.*uR*sh*sh,p.y*sn);
 /* aus der groben Karte: die feinste Lage, in der der Punkt noch liegt */
 vec4 A=vec4(0.),B=vec4(0.);float mh=0.,rest=1.;
 for(int i=2;i>=0;i--){vec3 v=q+uPv[i];vec2 u=vec2(dot(v,uPx[i]),dot(v,uPz[i]))/uPw[i];float m=max(abs(u.x),abs(u.y));float g=i==0?1.:smoothstep(.95,.70,m);g*=rest;if(g<=0.)continue;rest-=g;u=clamp(u*.5+.5,0.,1.);
  A+=g*texture(uMA,vec3(u,float(i)));B+=g*texture(uMB,vec3(u,float(i)));vec2 t=u*512.-.5,f=fract(t);ivec2 c=ivec2(floor(t));vec4 bx=bs(f.x),by=bs(f.y);float s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=bx[x]*by[y]*texelFetch(uMH,ivec3(clamp(c+ivec2(x-1,y-1),ivec2(0),ivec2(511)),i),0).x;mh+=g*s;if(rest<=0.)break;}
 vec3 grund=A.rgb*A.rgb;float h=0.,weich=0.;vec3 f=grund;
 float gz=vn(0,q,1).x*.6+vn(1,q,1).x*.4;/* Gegenden */
#if ART==2 || ART==8
 {float hm=mh*(ART==8?3.4:4.2);float land=smoothstep(-.5,.9,hm);float zone=smoothstep(-.45,.45,gz);
  vec3 qv=q+vec3(vn(2,q,5).x,vn(2,q,6).x,vn(2,q,7).x)*2.2;
  bool tief=hm<-2.3;float b=tief?0.:berg(2,14,qv,2,1.15);float spitz=pow(clamp(b*1.05,0.,1.6),1.75);
  float am=mix(.45,3.7,zone)*mix(.30,1.,land);if(uEcht==1)am=clamp(.05+.34*hm,.05,1.7);h=hm*.75+(spitz-.34)*am-.05;
  float gr=tief?.42:grat(3,11,qv+3.1,3,.52);h+=(gr-.42)*am*.34*smoothstep(.0,.5,h+.25);
  if(hm<-.9)h=min(h,mix(h,hm*.6,smoothstep(-.9,-2.2,hm)));
  /* flache Küste, ein Saum Strand */
  float st=smoothstep(.0,.10,h);h=h>0.?h*mix(.35,1.,st):h;
  float fest=1.-A.a;if(uEcht==1){float la=h>.04?h:.04*exp((h-.04)/.08);h=mix(min(h,-.03),la,smoothstep(.35,.65,fest));/* Land und Meer liegen, wo die Karte sie hat */}float decke=0.,jung=0.,alt=0.,blaeue=0.;
  /* Meereis: große Felder, dazwischen Rinnen mit Bruch und dünnem jungem Eis. Aus der Höhe bleibt davon nur die Dichte */
  if(h<.004&&fest>.03&&(uEcht!=1||dot(grund,vec3(.333))>.4)){float zf=vn(2,q,51).x*.5+vn(3,q,52).x*.3+vn(4,q,53).x*.22+vn(5,q,54).x*.14;float di=clamp(fest*1.35-.36+zf*.75*(1.-smoothstep(.75,1.,fest)),0.,1.);
   if(di>.01){vec3 qe=q+vec3(vn(5,q,55).x,vn(5,q,56).x,vn(5,q,57).x)*.34+vec3(vn(7,q,58).x,vn(7,q,59).x,vn(7,q,60).x)*.10*oct(7)+vec3(vn(9,q,61).x,vn(9,q,62).x,vn(9,q,63).x)*.030*oct(9)+vec3(vn(11,q,64).x,vn(11,q,65).x,vn(11,q,66).x)*.010*oct(11);
    vec3 kz,ii;float o1=oct(4),o2=oct(7),o3=oct(9);float gross=di,mi=di,kl=di*.7,dick=.0022,ruecken=0.;
    /* die Kante wird nie schmaler als ein paar Punkte der Karte, sonst franst sie in Treppen aus */
    if(o1>0.){vec4 pl=platten(4,qe,31,kz,ii);float e=max(.010,uTx/lam(4)*3.4),ri=.008+.030*kz.y;float r=smoothstep(ri-e*.3,ri+e,pl.x)*smoothstep(-.10,.10,di*1.30-kz.x-.16);gross=mix(di,r,o1);dick=.0014+.0034*kz.z*kz.z;ruecken=exp(-pow((pl.x-ri-.03)/.016,2.))*step(.45,kz.z)*o2;}
    float zer=smoothstep(.02,.42,vn(3,q,67).x+.5*vn(5,q,68).x+.45*(1.-di));/* zerbrochene Gegenden */
    if(o2>0.){vec4 pl=platten(7,qe+5.3,32,kz,ii);float e=max(.016,uTx/lam(7)*3.4),ri=.02+.07*kz.y;float r=smoothstep(ri-e*.3,ri+e,pl.x);float da=smoothstep(-.08,.08,di*.62-kz.x-.05);mi=mix(di,r*da,o2);gross=mix(gross,gross*mix(1.,r*smoothstep(-.08,.08,di*1.35-kz.x),zer),o2);if(gross<.5){dick=.0008+.0022*kz.z;ruecken=0.;}
     /* hin und wieder ein eingefrorener Eisberg, oben flach */if(kz.x>.965&&hm<-.25){alt=smoothstep(.10,.10+max(.05,e),pl.x)*o2;dick=mix(dick,.010+.020*kz.z,alt);blaeue=1.-smoothstep(.10,.34,pl.x);}}
    if(o3>0.&&gross<.98){vec4 pl=platten(9,qe+1.7,33,kz,ii);float e=max(.03,uTx/lam(9)*3.4);kl=mix(di*.55,smoothstep(.05,.05+e,pl.x)*smoothstep(-.1,.1,di*.72-kz.x),o3);}
    decke=max(max(max(gross,mi),kl*.96),alt);jung=(1.-decke)*smoothstep(.72,.95,di+.30*vn(6,q,69).x);
    dick+=.0060*ruecken*(.25+.9*max(0.,vn(8,q,70).x+.35))+.0030*smoothstep(.1,.6,vn(8,q,71).x)*oct(8)+(duene(q,.047,uWp[2],vn(8,q,72).x*.8)*.0011+duene(q,.013,uWp[2]*.96,vn(10,q,77).x*.7)*.00028*oct(13))*oct(10);{float pr=grat(6,5,q+vec3(vn(7,q,78).x)*.1,79,.55);dick+=.0070*smoothstep(.66,.86,pr)*oct(9);}
    h=mix(max(h,-.05),dick,decke);h=mix(h,max(h,.0003),smoothstep(.35,.6,jung));}}
  float w=summe(6,8,q,4,.6);vec3 fels=mix(uF2*.55,vec3(dot(uF2,vec3(.333)))*.5,.35)*(1.+.35*w);vec3 sand=mix(uF3,uF2,.25)*1.05;
#if ART==8
  fels=vec3(.115,.095,.075)*(1.+.3*w);sand=vec3(.38,.30,.19);
#endif
  vec3 boden=grund*(1.+.38*w)*mix(vec3(1.),uF2/max(.02,dot(uF2,vec3(.333))),ART==8?0.:.25);boden=mix(boden,fels,smoothstep(.3,1.6,h+.4*w)*.75);
  f=boden;f=mix(sand*(1.+.12*w),f,smoothstep(.006,.035,h+.012*w));weich=smoothstep(.045,.006,h);
  float schnee=smoothstep(-.25,.35,h+.35*w-uKalt);f=mix(f,vec3(.78,.82,.86),schnee);weich=max(weich,schnee*.8);
  if(fest>.3){float e=smoothstep(.3,.7,fest)*smoothstep(.42,.6,dot(grund,vec3(.333)));f=mix(f,vec3(.74,.81,.87)*(1.+.06*w),e);weich=max(weich,e);}
  
  if(h>0.)h+=summe(8,8,q,19,.56)*.011*smoothstep(.004,.12,h)*(1.-.7*schnee);
#if ART==8
  /* Wald: nur hier, nur zu Hause. Kronen als kleine Kuppeln */
  {float wz=smoothstep(-.22,.12,vn(3,q,41).x+.45*vn(5,q,42).x+.25*vn(7,q,43).x)*smoothstep(.012,.05,h+.01*w)*smoothstep(1.7,1.0,h+.3*w)*(1.-schnee);if(uEcht==1)wz*=smoothstep(.98,1.25,grund.g/max(.004,grund.r));/* Wald nur, wo es von oben grün ist */if(wz>.01){float kr=0.,to=0.;for(int k=12;k<15;k++){float ok=oct(k);if(ok<=0.)break;ivec3 c;vec3 wo;gitter(k,q,c,wo);vec3 z=h33(c+7);if(z.x>wz*.9)continue;float ra=.30+.16*z.y;vec3 m=vec3(.5)+(h33(c+57)-.5)*(1.-2.*ra);float d2=length(wo-m)/ra+(.20*vn(k+2,q,44).x+.13*vn(min(k+3,17),q,45).x+.10*vn(17,q,46).x)*oct(k+2);float ku=sqrt(max(0.,1.-d2*d2))*ra*lam(k)*.95*ok;if(ku>kr){kr=ku;to=z.z;}}
   h+=kr+wz*.004*(1.-oct(13));vec3 laub=mix(vec3(.030,.050,.016),vec3(.075,.090,.026),to*.7+.25*w);float an=mix(wz*.85,smoothstep(.0002,.0012,kr),oct(13));f=mix(f,laub*(.8+.5*smoothstep(0.,.006,kr)),an);f=mix(f,vec3(.12,.13,.045)*(1.+.3*w),(1.-an)*wz*.6);weich*=1.-an;}}
#endif
  if(h<0.)f=mix(sand,uF1,smoothstep(0.,-.05,h));
  if(decke>0.||jung>0.){float ei=.5+.75*w+.35*vn(5,q,73).x+.30*vn(8,q,74).x+.22*vn(10,q,75).x*oct(10);vec3 eis=mix(vec3(.30,.37,.43),vec3(.54,.575,.60),smoothstep(-.05,.95,ei));eis=mix(eis,vec3(.14,.36,.46),blaeue*alt*.8);f=mix(f,vec3(.020,.046,.072)*(1.+.8*w+.8*vn(8,q,76).x),clamp(jung*4.+decke*3.,0.,1.));float dk=smoothstep(.62,.96,decke);f=mix(f,eis,dk);weich=mix(h<0.?0.:weich,.92-.5*alt,dk);}else if(h<0.)weich=0.;}
#elif ART==1 || ART==6
 {float hm=mh*2.2;float zone=smoothstep(-.05,.32,gz+.35*vn(2,q,9).x);
  /* Tafelberge: Ebenen, Schutthang, Wand */
  vec3 qv=q+vec3(vn(3,q,5).x,vn(3,q,6).x,vn(3,q,7).x)*.8;float m=summe(2,5,qv,2,.52)*.42+.42+(grat(4,5,qv,3,.55)-.45)*.36;float t=clamp(m,0.,.999)*3.;float x=fract(t);float wand=x<.50?.16*x/.50:x<.60?mix(.16,.95,smoothstep(0.,1.,(x-.50)/.10)):.95+.05*(x-.60)/.40;float ta=(floor(t)+wand)/3.;
  float stufe=ta*1.45*zone;
  /* Dünenmeer dazwischen */
  float ebene=1.-smoothstep(.02,.20,stufe);float w1=vn(3,q,11).x*.9+vn(5,q,12).x*.30,w2=vn(6,q,13).x*.8+vn(8,q,14).x*.22;float ga=.35+.65*smoothstep(-.35,.45,vn(3,q,15).x+.3*vn(4,q,16).x);
  float d1=duene(q,2.3,uWp[0],w1*1.0),d2=duene(q+uWi*.13,.52,uWp[1],w2*.9+w1*2.4);float hd=d1*.21*ga+d2*.036*(.35+.65*(1.-d1))*smoothstep(1.4,.2,uTx/.1);
  hd+=duene(q,.071,uWp[2],vn(9,q,17).x*.5+w2*3.)*.0022*oct(9);
  h=hm+stufe+hd*mix(.18,1.,ebene)+vn(2,q,18).x*.12;
  h+=summe(8,8,q,19,.5)*.010*(1.-ebene)*zone;float bw=0.;{float hang=smoothstep(.02,.30,x)*smoothstep(.60,.52,x);h+=brocken(q,11,17,.07+.20*smoothstep(.05,.5,vn(7,q,48).x)+.22*hang,bw)*(1.-.75*ebene)*(ART==6?.7:1.);}
  weich=clamp(ebene+.0,0.,1.);
  /* Farbbänder im Stein */
  float w=summe(5,8,q,4,.6),sch=stufe*1000.+w*24.;float bn=.5+.5*sin(sch*.041+2.*sin(sch*.013));float bf=.5+.5*sin(sch*.19+3.*bn);
  vec3 stein=mix(uF0*1.5,uF1,bn);stein=mix(stein,uF3*.8,smoothstep(.62,1.,bf)*.36*smoothstep(-.35,.45,vn(8,q,77).x+.5*vn(11,q,78).x));stein*=.82+.2*w;vec3 sand=mix(uF1,uF2,.45+.25*w1)*mix(vec3(1.),grund/max(.02,dot(grund,vec3(.333)))*dot(uF1,vec3(.333))/max(vec3(.02),uF1),.25);sand*=.94+.10*(d1-.4);
  float oben=smoothstep(.60,.66,x);stein=mix(stein,mix(sand,stein,.45),oben);f=mix(stein,sand,weich);f=mix(f,stein*.78,bw*.8);weich*=1.-bw;
  if(uEis>.01){float e=smoothstep(.35,.7,dot(grund,vec3(.333))/max(.1,dot(uF2,vec3(.333)))-.35);f=mix(f,vec3(.80,.81,.82),e*.85);}
#if ART==6
  /* Senken: auf kalten Welten flache Seen, auf heißen erstarrte Lava */
  h=h-.10-hm*.8;f*=vec3(.42,.38,.36);
  if(uSeen>.5)weich=h<0.?1.:weich;
  else{float la=smoothstep(.012,-.012,h+.010*w);if(la>0.){vec3 kz,ii;vec3 qf=q+vec3(vn(6,q,81).x,vn(6,q,82).x,vn(6,q,83).x)*.22;
    /* Zungen, die übereinander geflossen sind, mit Runzeln und Rissen */
    float zu=.5+.5*vn(3,qf,84).x+.35*vn(5,qf,85).x;float sz=fract(zu*3.);float lap=smoothstep(0.,.10,sz)*(1.-.3*sz);float ru=grat(8,8,qf,86,.62);vec4 pr=platten(9,qf,87,kz,ii);float ri=smoothstep(.0,.05+uTx/lam(9)*3.,pr.x);ri=mix(1.,ri,oct(9));float bw2;float br=brocken(q,12,17,.10,bw2);
    float hl=.004+.009*lap+.007*(ru-.4)-.003*(1.-ri)+br*.8+.02*vn(4,q,88).x;h=mix(h,hl,la);vec3 ba=mix(uF0,vec3(dot(uF0,vec3(.333))),.45)*mix(.16,.30,clamp(floor(zu*3.)*.27+.25*w+.2,0.,1.));ba*=mix(.55,1.,ri)*(.80+.45*ru);f=mix(f,ba*(1.+.25*bw2),la);weich*=1.-la;}
  }
#endif
 }
#elif ART==0
 {float hm=mh*3.2;vec3 qv=q+vec3(vn(3,q,5).x,vn(3,q,6).x,vn(3,q,7).x)*.9;float zone=smoothstep(-.1,.4,gz);
  float b=uEcht==2?berg(5,9,qv,2,.9):berg(2,12,qv,2,.9);h=hm+pow(b,1.6)*(uEcht==2?mix(.10,.42,zone):mix(.35,2.1,zone))+(uEcht==2?summe(4,9,q,3,.52)*.075:summe(3,10,q,3,.47)*.10);
  float wu=0.,wa=0.,u;for(int k=0;k<11;k++){if(oct(k)<=0.)break;if(uEcht==2&&k<2)continue;float dk=uEcht==2?(k<3?.10:k<4?.26:k<6?.34:.45):k<3?.34:.55;h+=krater(k,q,3,dk,u)*oct(k);wu=max(wu,u*step(1.,float(k)));if(k>3){h+=krater(k,q+7.7,4,.45,u)*oct(k);wu=max(wu,u*.7);}}
  /* Brocken */
  for(int k=12;k<17;k++){if(oct(k)<=0.)break;ivec3 c;vec3 w;gitter(k,q,c,w);vec3 z=h33(c+5);if(z.x<.16){float ra=.10+.20*z.y;vec3 m=vec3(.5)+(h33(c+77)-.5)*.35;float d=length((w-m)*vec3(1.,1.,1.))/ra;h+=sqrt(max(0.,1.-d*d))*ra*lam(k)*.62;wa=max(wa,step(d,1.));}}
  float w=summe(4,10,q,4,.62);f=uEcht==2?grund*(1.+.16*w+.22*summe(2,6,q,14,.7))*.92:mix(mix(uF0,uF1,.55+.3*w),grund,.55)*1.05;f=mix(f,uF2,smoothstep(.15,.9,wu)*.40);f*=1.+.22*w;f=mix(f,uF1*.85,wa*.6);weich=.35+.3*w-wa;}
#elif ART==3
 {float hm=mh*7.;float zone=smoothstep(-.12,.22,gz);vec3 qv=q+vec3(vn(4,q,5).x,vn(4,q,6).x,vn(4,q,7).x)*.45;
  /* gebrochene Tafeln, verkippt, mit tiefen Spalten */
  vec3 kz,ii,kz2,i2;vec4 p1=platten(4,qv,2,kz,ii);float s1=lam(4);float kipp=dot(ii,normalize(kz-.5))*s1*.16*(.3+kz.x);float hoch=(kz.y-.35)*.46;float sp=smoothstep(.012,.05,p1.x);float cha=((hoch+kipp+.25)*smoothstep(0.,.085,p1.x)-.25)*zone;
  vec4 p2=platten(6,qv+1.3,3,kz2,i2);cha+=((kz2.y-.5)*.10+dot(i2,normalize(kz2-.5))*.16)*smoothstep(0.,.10,p2.x)*smoothstep(.35,.8,kz.z)*zone;float sp2=smoothstep(.015,.06,p2.x);
  h=hm+cha;float kl=mix(1.,sp,zone);h-=(1.-kl)*.20;float kl2=mix(1.,sp2,zone*smoothstep(.35,.8,kz.z));h-=(1.-kl2)*.05;
  /* Zwillingskämme über die Ebene */
  float li=0.;for(int k=2;k<5;k++){float a=abs(vn(k,q,20+k).x+.07*vn(k+3,q,30).x);float br=.022*exp2(float(k-2)*.4);li+=(smoothstep(br*2.4,br,a)-1.15*smoothstep(br,.0,a))*.11/exp2(float(k-2)*.7);}h+=li*(1.-.6*zone);
  /* Schnee, vom Wind gezogen */
  float we=duene(q,.19,uWp[1],vn(7,q,13).x*.9+vn(5,q,12).x*2.)*.006*oct(8)+duene(q,.034,uWp[2],vn(9,q,14).x*.9)*.0011*oct(10);float fl=clamp(kl*kl2-.35*max(0.,li*12.),0.,1.);h+=we*fl;h+=(grat(5,10,q,6,.5)-.45)*.10*(.35+zone);
  float w=summe(5,9,q,4,.6);vec3 schnee=mix(uF1,uF2,.72+.25*w),blau=mix(uF0,vec3(.10,.34,.50),.6);f=mix(schnee,grund,.35);float tief=1.-kl*kl2;f=mix(f,blau*.55,clamp(tief*1.15,0.,1.));f=mix(f,uF3,smoothstep(.10,.0,abs(li-.02))*smoothstep(.03,.10,abs(li))*.35);weich=fl;}
#elif ART==5
 {float hm=mh*2.6;vec3 qv=q+vec3(vn(3,q,5).x,vn(3,q,6).x,vn(3,q,7).x)*1.1;float b=berg(2,13,qv,2,1.);float zone=smoothstep(-.35,.35,gz);
  h=hm*.6+pow(b,1.7)*mix(.35,2.3,zone);float gl=0.;h+=(grat(4,11,q,3,.55)-.45)*.16;
  /* Kegelberge mit Glutsee */
  for(int k=1;k<3;k++){ivec3 c;vec3 w;gitter(k,q,c,w);vec3 z=h33(c+37);if(z.x<.42){float ra=.24+.14*z.y;vec3 m=vec3(.5)+(h33(c+99)-.5)*(1.-2.*ra);vec3 e=w-m;float d=length(e)/ra;float an=vn(k+3,q,8).x*.10+vn(k+5,q,8).x*.04;d+=an*smoothstep(.12,.4,d);if(d<1.){float ho=lam(k)*ra*.42;float pr=pow(1.-d,1.9);float kr=.72;pr=min(pr,kr);float s=smoothstep(.155,.10,d);h+=ho*(pr-s*.16);gl=max(gl,smoothstep(.115,.09,d));}}}
  /* Flüsse aus Glut in den Tälern */
  float a=abs(vn(2,qv,21).x+.32*vn(4,qv,22).x+.10*vn(6,q,23).x+.035*vn(8,q,24).x);float br=.030+.05*smoothstep(-.3,.6,vn(2,q,25).x);float fl=smoothstep(br*1.15,br*.9,a);float tal=smoothstep(br*7.,br,a);
  float a2=abs(vn(4,qv,26).x+.3*vn(6,qv,27).x+.1*vn(8,q,28).x);float b2=.030;float f2=smoothstep(b2*1.2,b2*.8,a2)*smoothstep(.02,.35,vn(3,q,29).x);
  h=mix(h,h*.35-.12,tal*.85);h-=f2*.02;h-=fl*.018;float fluss=max(fl,f2*.85);
  /* erkaltete Haut in Schollen auf der Glut */
  if(fluss>.01){vec3 kz,ii;vec4 p=platten(10,q+vec3(vn(10,q,3).x)*.02,5,kz,ii);vec4 p2=platten(12,q,6,kz,ii);float ri=1.-smoothstep(.0,.16,p.x)*.86;ri=max(ri,.75*(1.-smoothstep(.0,.14,p2.x)));float he=smoothstep(-.2,.6,vn(5,q,31).x+.4*vn(8,q,32).x);gl=max(gl,fluss*mix(.16+.84*ri,1.,he*he)*oct(10)+fluss*(1.-oct(10))*mix(.5,1.,he));h-=fluss*ri*.0012;}
  /* feine Adern im Gestein */
  float ad=abs(vn(7,q,33).x+.35*vn(9,q,34).x);gl=max(gl,.55*smoothstep(.035,.008,ad)*smoothstep(br*9.,br*2.,a));
  float w=summe(6,9,q,4,.62);f=mix(mix(uF0,uF1,.6+.4*w),grund,.35)*(1.+.35*w);f=mix(f,uF2*vec3(1.15,.95,.8),smoothstep(.5,1.6,h-.4*w)*.7);weich=clamp(gl,0.,1.);
  if(uIo>.5)f=mix(grund,f*2.5,.25)*(1.+.25*w);}
#endif
 f*=clamp(1.,.0,1.);oH=vec4(h,0.,0.,1.);oC=vec4(sqrt(clamp(f,0.,1.)),clamp(weich,0.,1.));}`; };
/* ---------- Neigung, Schatten der Sonne, Offenheit zum Himmel ---------- */
L.licht = KOPF + `out vec4 o;uniform sampler2D uH0,uH1,uH2;uniform vec4 uL0,uL1,uL2;/* Mitte, Punktgröße */uniform vec3 uSo;uniform float uR,uSw,uSee;
float g(sampler2D t,vec4 l,vec2 p){vec2 u=(p-l.xy)/l.z+255.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(510.99))))return -99.;ivec2 i=ivec2(u);vec2 f=fract(u);float a=mix(mix(texelFetch(t,i,0).x,texelFetch(t,i+ivec2(1,0),0).x,f.x),mix(texelFetch(t,i+ivec2(0,1),0).x,texelFetch(t,i+ivec2(1,1),0).x,f.x),f.y);return uSee>.5?max(a,0.):a;}
float n(ivec2 i){float a=texelFetch(uH0,clamp(i,ivec2(0),ivec2(511)),0).x;return uSee>.5?max(a,0.):a;}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);float tx=uL0.z,h=n(i);vec2 p=uL0.xy+(vec2(i)-255.5)*tx;vec2 s=vec2(n(i+ivec2(1,0))-n(i-ivec2(1,0)),n(i+ivec2(0,1))-n(i-ivec2(0,1)))/(2.*tx);
 float ls=max(length(uSo.xz),1e-4),te=uSo.y/ls,hell=1.;vec2 r=uSo.xz/ls;float d=tx*.9,w=max(uSw,.007);float h0=h+tx*.05;
 for(int k=0;k<44;k++){float x=-99.;vec2 z=p+r*d;if(d<tx*150.)x=g(uH0,uL0,z);if(x<-90.&&d<uL1.z*200.)x=g(uH1,uL1,z);if(x<-90.)x=g(uH2,uL2,z);if(x>-90.){float e=(x-d*d/(2.*uR)-h0-te*d)/d;hell=min(hell,clamp(.5-e/(2.*w),0.,1.));if(hell<=0.)break;}d*=1.17;if(h0+te*d>9.&&te>0.)break;}
 float of=0.;for(int a=0;a<8;a++){float an=float(a)*.7854+.39;vec2 v=vec2(cos(an),sin(an));float m=0.;for(int k=0;k<4;k++){float e=exp2(float(k)*1.6)*1.5;float x=e<200.?n(i+ivec2(v*e+.5)):h;m=max(m,(x-h)/(e*tx));}of+=1.-m/sqrt(1.+m*m);}
 o=vec4(s,hell*hell*(3.-2.*hell),of*.125);}`;

/* ---------- Luft von unten gesehen ---------- */
var LUFT = `
uniform vec3 uTau;uniform float uHl,uMie,uWarm;/* wie bei der Kugel, Höhe in Halbmessern */
float chap(float x,float m){float c=sqrt(1.5708*x);if(m>=0.)return c/((c-1.)*m+1.);float s=sqrt(max(0.,1.-m*m)),x0=s*x;return min(2.*sqrt(1.5708*x0)*exp(min(x-x0,30.))-c/((c-1.)*(-m)+1.),1e6);}
vec3 sonnenweg(float r,float m){float e=exp(-max(0.,r-1.)/uHl)*chap(r/uHl,m);return exp(-min((uTau+uMie*.35)*e,vec3(60.)));}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
`;
/* Himmel als kleine Tafel: quer der Winkel zur Sonne, hoch die Höhe über dem Horizont */
L.tafel = KOPF + LUFT + `in vec2 vP;out vec4 o;uniform float uHo,uEh;uniform vec2 uSe;uniform vec3 uSl;
void main(){vec2 q=vP*.5+.5;float az=q.x*3.14159265,t=abs(q.y*2.-1.),el;t=max(0.,(t-1./256.)/(1.-1./256.));if(q.y>.5)el=uEh+t*t*(1.5707-uEh);else el=uEh-t*t*(1.5707+uEh);
 vec3 rd=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)),ro=vec3(0.,1.+uHo,0.),s=vec3(uSe.x,uSe.y,0.);float vs=dot(rd,s),b=dot(ro,rd),c=dot(ro,ro);
 float Ra=1.+uHl*8.;float s0=0.,s1;float da=b*b-c+Ra*Ra;if(da<0.){o=vec4(0.,0.,0.,1.);return;}s1=-b+sqrt(da);s0=max(0.,-b-sqrt(da));float hh=uHo*(2.+uHo);/* c-1 genau */float dg=b*b-hh;if(q.y<.5)s1=min(s1,-b-sqrt(max(dg,0.)));
 vec3 od=vec3(0.),sum=vec3(0.);float ph=.75*(1.+vs*vs),pm=hg(vs,.76)*.33+hg(vs,.25)*.55;const int N=40;float l=max(0.,s1-s0),a0=s0;
 vec3 mf=uWarm>.5?vec3(1.,.80,.58):vec3(1.);
 for(int i=0;i<N;i++){float u=float(i+1)/float(N);float a1=s0+l*u*u*u;float dt=a1-a0;float m=(a0+a1)*.5;a0=a1;vec3 p=ro+rd*m;float r=length(p);float de=exp(-max(0.,r-1.)/uHl)*dt/uHl;vec3 dT=(uTau+uMie)*de,T=exp(-(od+dT*.5));float mu=dot(p,s)/r;vec3 li=sonnenweg(r,mu)*smoothstep(-.20,.02,mu+sqrt(2.*max(0.,r-1.)));
  /* mehrfach gestreut: weich, aus allen Richtungen */vec3 me=pow(max(sonnenweg(r,max(mu,.09)),vec3(0.)),vec3(.45))*smoothstep(-.16,.22,mu)*.42*vec3(1.03,.93,1.05);
  sum+=T*de*(li*(uTau*ph+uMie*mf*pm*.8)+me*(uTau+uMie*mf*.9));od+=dT;}
 /* Ozon und Verwandtes schluckt Gelbgrün */float gu=max(0.,sum.g-(sum.r+sum.b)*.5);sum.g-=gu*.8;o=vec4(sum*uSl*.42,1.);}`;
var HIMMEL = LUFT + `
uniform sampler2D uHT;uniform vec3 uOb,uSr,uSaz;uniform float uEh,uHo,uR,uLuftAn;
vec3 himmel(vec3 r){float s=clamp(dot(r,uOb),-1.,1.),el=asin(s);vec3 f=r-uOb*s;float c=dot(f,uSaz)/max(length(f),1e-5);float t,v;if(el>=uEh){t=sqrt((el-uEh)/(1.5707-uEh));v=.5+.5*(t*(1.-1./256.)+1./256.);}else{t=sqrt((uEh-el)/(1.5707+uEh));v=.5-.5*(t*(1.-1./256.)+1./256.);}return textureLod(uHT,vec2(acos(clamp(c,-1.,1.))/3.14159265,v),0.).rgb;}
/* Lichtweg bis zu einem Punkt in d Halbmessern, der h1 hoch liegt */
float mittel(float h0,float h1){float a=exp(-h0/uHl),b=exp(-max(h1,0.)/uHl),d=(h1-h0)/uHl;return abs(d)<.01?.5*(a+b):(a-b)/d;}
vec3 dunst(vec3 c,vec3 r,float d,float h1){if(uLuftAn<.5)return c;vec3 k=(uTau+uMie);vec3 od=k*mittel(uHo,h1)*d/uHl;float s=dot(r,uOb);float el=asin(clamp(s,-1.,1.));float x;if(el>=uEh)x=exp(-uHo/uHl)*chap((1.+uHo)/uHl,s);else{float b=(1.+uHo)*s;float t=-b-sqrt(max(0.,b*b-uHo*(2.+uHo)));x=mittel(uHo,0.)*t/uHl;}vec3 oi=k*min(x,80.);vec3 T=exp(-min(od,vec3(40.)));return c*T+himmel(r)*clamp((1.-T)/max(1.-exp(-oi),vec3(1e-4)),0.,1.);}
`;
L.luftV = KOPF + `out vec2 vP;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vP=p*2.-1.;gl_Position=vec4(vP,0.,1.);}`;
/* zweimal gezeichnet: erst was die Luft wegnimmt, dann was sie dazugibt */
L.luft = KOPF + HIMMEL + HASH + `in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uKA;uniform float uTeil,uAuf,uBl;
void main(){vec3 r=normalize(uKA*vec3(vP*uTan,-1.));float s=dot(r,uOb),el=asin(clamp(s,-1.,1.));if(uTeil<.5){float x=el>=uEh?exp(-uHo/uHl)*chap((1.+uHo)/uHl,s):60.;vec3 T=exp(-min((uTau+uMie)*x,vec3(60.)));o=vec4(mix(vec3(1.),T,uAuf),1.);return;}
 vec3 c=himmel(r)*uBl*uAuf;o=vec4(c,0.);}`;

/* ---------- Boden zeichnen ---------- */
L.bodenV = KOPF + LUFT + `
layout(location=0) in vec2 aG;layout(location=1) in vec2 aB;
uniform highp sampler2D uH0,uH1;uniform vec4 uL0,uL1;uniform float uR,uSee,uDa,uFar,uInnen,uTiefer;uniform vec3 uCam;uniform vec2 uCx;uniform mat3 uAK;uniform vec2 uTan;
out vec2 vU,vU1,vX;out vec3 vQ;out float vW,vH,vT;
float hol(sampler2D t,vec2 u){u=clamp(u,vec2(0.),vec2(510.999));ivec2 i=ivec2(u);vec2 f=fract(u);return mix(mix(texelFetch(t,i,0).x,texelFetch(t,i+ivec2(1,0),0).x,f.x),mix(texelFetch(t,i+ivec2(0,1),0).x,texelFetch(t,i+ivec2(1,1),0).x,f.x),f.y);}
void main(){vec2 i=min(aB+aG*2.,vec2(511.));vec2 p=uL0.xy+(i-255.5)*uL0.z;vec2 a=abs(p-uCx);float m=max(a.x,a.y)/uL0.z;float w=max(smoothstep(150.,205.,m),1.-uDa);vec2 u1=(p-uL1.xy)/uL1.z+255.5;float h=texelFetch(uH0,ivec2(i),0).x,h1=hol(uH1,u1);if(uL1.z>uL0.z*1.5)h=mix(h,h1,w);else w=0.;
 vT=h;if(uSee>.5)h=max(h,0.);float y=h;if(m<uInnen)y-=uTiefer;
 float r=length(p),th=r/uR,sn=th<1e-3?1.-th*th/6.:sin(th)/th,sh=sin(th*.5);vec3 q=vec3(p.x*sn,-2.*uR*sh*sh,p.y*sn),d=vec3(q.x/uR,1.+q.y/uR,q.z/uR);vec3 v=q+d*y-uCam;
 vU=(i+.5)/512.;vU1=(u1+.5)/512.;vX=p;vQ=v;vW=w;vH=h;vec3 c=uAK*v;float z=-c.z;gl_Position=vec4(c.xy/uTan,(log2(max(1e-6,1.+z*2000.))/log2(1.+uFar*2000.)*2.-1.)*z,z);}`;
var WOLKDICHTE = `
uniform sampler3D uWT;uniform sampler2DArray uMB;uniform vec3 uCv,uCx1,uCz1;uniform float uCw,uDeck,uWarmW,uUnten,uDick,uSkala,uZeit;uniform vec4 uLoch0;/* Ort und Stärke der Wolke, durch die man gerade geht */
float deckung(vec3 q){vec3 v=q+uCv;vec2 u=vec2(dot(v,uCx1),dot(v,uCz1))/uCw;return texture(uMB,vec3(clamp(u*.5+.5,0.,1.),3.)).z;}
`;
L.boden = KOPF + HASH + HIMMEL + WOLKDICHTE + `
in vec2 vU,vU1,vX;in vec3 vQ;in float vW,vH,vT;out vec4 o;
uniform sampler2D uC0,uC1,uN0,uN1;uniform sampler2DArray uKa;uniform vec3 uSl,uCam,uF0,uF1,uF2,uF3,uL2r,uL2f,uNebF,uNacht;uniform float uSee,uWeiss,uBl,uSwi,uPx,uNebel,uNebH,uZeitB,uGlut,uTx;uniform int uArt;
vec4 kachel(vec2 p,float l,float g){return texture(uKa,vec3(p/g,l));}
/* dieselbe Kachel, aber jede Gegend greift woanders hinein: nichts kehrt sichtbar wieder */
vec4 streu(vec2 p,float l,float g){vec2 u=p/g,a=dFdx(u),b=dFdy(u);float k=textureLod(uKa,vec3(u*.173+.31,0.),3.).z*18.,i=floor(k),f=k-i;vec2 oa=fract(sin(vec2(i*3.17+1.,i*7.31+2.))*43.7),ob=fract(sin(vec2(i*3.17+4.17,i*7.31+9.31))*43.7);vec4 x=textureGrad(uKa,vec3(u+oa,l),a,b),y=textureGrad(uKa,vec3(u+ob,l),a,b);return mix(x,y,smoothstep(.2,.8,f-.25*(x.z-y.z)));}
void main(){float d=length(vQ);vec3 r=vQ/d;vec4 C=mix(texture(uC0,vU),texture(uC1,vU1),vW),N=mix(texture(uN0,vU),texture(uN1,vU1),vW);vec3 q=vQ+uCam;vec3 ob=normalize(q+vec3(0.,uR,0.));vec3 tx=normalize(vec3(1.,0.,0.)-ob*ob.x),tz=normalize(vec3(0.,0.,1.)-ob*ob.z);
 vec3 alb=C.rgb*C.rgb;float we=C.a,st=length(N.xy);vec2 g=N.xy;float rauh=1.,stein=1.;bool wasser=uSee>.5&&vT<0.;
 float mu=dot(ob,uSr),r1=1.+max(vH,0.)/uR;vec3 T=uLuftAn>.5?sonnenweg(r1,mu):vec3(1.);T*=smoothstep(-uSwi-.012,uSwi,mu+sqrt(2.*max(vH,0.)/uR));float sch=N.z;
 if(uDeck>.0){vec3 w=q+uSr*min((uUnten+uDick*.4-vH)/max(mu,.10),40.);float c=deckung(w);float n=texture(uWT,vec3(w.xz/uSkala+vec2(uZeit*.0004,0.),.3)).r;sch*=1.-min(.8,uDeck)*smoothstep(.42,.75,c*.75+n*.5);}
 vec3 hz=himmel(normalize(ob+tx*.05)),hs=himmel(normalize(ob*.35+uSaz)),ha=himmel(normalize(ob*.45-uSaz));vec3 amb=(hz*.45+hs*.30+ha*.35);amb=mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.38);vec3 licht=uSl*T*sch;vec3 c;
 if(!wasser){
  /* feine Haut: Stein, Wellen im Sand, Körner */
  float glut=uArt==5?we:0.;float sand=uArt==5?0.:uArt==0?.25+we*.35:we;sand*=smoothstep(1.1,.45,st);vec2 x=vX*1000.;
  vec4 M0=vec4(.5,.5,.5,1.);vec2 xb=vec2(x.x*.809-x.y*.588,x.x*.588+x.y*.809),xc=vec2(x.x*.342+x.y*.940,-x.x*.940+x.y*.342);float f1=smoothstep(.25,1.5,d),f2=smoothstep(1.2,8.,d),f3=smoothstep(6.,34.,d);vec4 k1=mix(kachel(x,0.,9.),M0,f1),k2=streu(xb+37.,0.,71.),k3=mix(streu(xc,0.,620.),M0,f3);k2.xy=(k2.xy-.5)*mat2(.809,.588,-.588,.809)+.5;k3.xy=(k3.xy-.5)*mat2(.342,-.940,.940,.342)+.5;k2=mix(k2,M0,f2);if(st>.6){float hh=vT*1000.;vec2 y=vec2(abs(g.x)>abs(g.y)?x.y:x.x,hh*1.15);float sw=smoothstep(.6,1.3,st);k1=mix(k1,mix(kachel(y,0.,9.),M0,f1),sw);k2=mix(k2,mix(mix((kachel(y,0.,71.)+kachel(vec2(y.y*.6-y.x*.8,y.x*.6+y.y*.8)+19.,0.,163.))*.5,M0,.3),M0,f2),sw);if(uArt==3){k1=mix(k1,M0,sw*.75);k2=mix(k2,M0,sw*.9);}}
  vec2 gs=(k1.xy-.5)*1.5+(k2.xy-.5)*1.6+(k3.xy-.5)*.9;float hs1=(k1.z-.5)*.6+(k2.z-.5)*.8+(k3.z-.5)*.7;
  vec4 r0=mix(kachel(x,1.,2.6),M0,smoothstep(.03,.25,d)),r2=mix(kachel(x,1.,17.),M0,smoothstep(.2,1.6,d)),ko=mix(kachel(xb,2.,3.1),M0,smoothstep(.04,.3,d));vec2 ga=(r0.xy-.5)*.55+(r2.xy-.5)*.40+(ko.xy-.5)*(uArt==0?.9:.22);float hs2=(r0.z-.5)*.10+(r2.z-.5)*.12+(ko.z-.5)*(uArt==0?.4:.12);
  g+=mix(gs*(uArt==3?.28:.9),ga,sand);alb*=1.+mix(hs1*1.1,hs2,sand);
  /* Geröll, nur wo Stein ist */
  float ge=(1.-sand)*smoothstep(1.5,.7,st)*(uArt==1||uArt==6||uArt==5||uArt==2?1.:0.)*(1.-smoothstep(.5,2.6,d));if(ge>.01){vec4 s1=streu(xc+11.,2.,23.),s2=mix(kachel(xb+5.,2.,4.3),M0,smoothstep(.10,.5,d));float di=.45+1.1*smoothstep(.42,.62,k3.z);g+=((s1.xy-.5)*mat2(.342,-.940,.940,.342)*1.5*di+(s2.xy-.5)*mat2(.809,.588,-.588,.809)*.8)*ge;alb*=1.+((s1.z-.22)*.55*di+(s2.z-.25)*.3)*ge;}
  vec3 n=normalize(ob-tx*g.x-tz*g.y);float ln=dot(n,uSr);float dif=max(0.,ln);
  if(uArt==0){float nv=max(.05,-dot(n,r));dif=mix(dif,dif/(dif+nv)*1.25,.5);}
  float of=N.w;c=alb*(licht*dif+amb*of*(.55+.45*dot(n,ob))*1.15);
  /* Licht vom Boden gegenüber */c+=alb*alb*licht.g*uSl*.10*(1.-of*.6)*max(0.,mu+.1);
  c+=alb*(uL2f*max(0.,dot(n,uL2r)*.8+.2)+uNacht*(.4+.6*dot(n,ob)))*of;c+=alb*uSl*(uLuftAn>.5?.0011:uArt==3?.045:.0085)*of;
  if(uArt==3||(uArt==2&&sand>.4&&dot(alb,vec3(.333))>.26)){/* Eis: Licht dringt ein, dazu Glitzern */float blau=smoothstep(.75,.35,dot(alb,vec3(.333)))*(uArt==2?.20:1.);c+=vec3(.03,.20,.30)*blau*(amb+licht*.12)*1.2;c+=alb*vec3(.10,.22,.32)*licht*max(0.,.35-ln)*.35;vec3 h=normalize(uSr-r);float f=max(0.,dot(n,h));c+=licht*(pow(f,60.)*.22+pow(f,400.)*1.1)*(.35+.65*(1.-sand));float fk=h33(ivec3(floor(x*7.),3)).x;c+=licht*step(.9965,fk)*pow(f,8.)*2.2*smoothstep(.10,.02,d);}
  /* junges Eis ist blank: der Himmel spiegelt sich matt darin */
  if(uArt==2&&uWeiss>.5&&vH<.002){float j=smoothstep(.17,.07,dot(alb,vec3(.333)))*smoothstep(.002,.0005,vH);if(j>.01){vec3 nj=normalize(ob*2.2+n),rj=reflect(r,nj);rj=normalize(rj+ob*max(0.,.04-dot(rj,ob)));float F=.03+.80*pow(1.-max(.02,-dot(nj,r)),5.);c+=(himmel(rj)*(.55+.5*k3.z)+uNacht)*F*j;}}
  if(uArt==5||uGlut>0.){vec4 fl=kachel(x+vec2(uZeitB*.9,uZeitB*.25),0.,46.);float he=clamp(glut*(.72+.56*fl.z),0.,1.2);vec3 gf=mix(vec3(.50,.022,.002),vec3(4.6,1.45,.20),he*he*he)*he*1.25;c=mix(c,c*.3,smoothstep(.1,.5,glut))+gf*smoothstep(.04,.25,glut)/max(1.,uBl*.55);float um=textureLod(uC1,vU1,3.5).a;c+=alb*vec3(2.2,.38,.05)*um*um*2.4*(1.-glut)*(.4+.6*of);}
 }else{
  /* Meer */
  vec2 x=vX*1000.;vec2 xb=vec2(x.x*.809-x.y*.588,x.x*.588+x.y*.809),xc=vec2(x.x*.342+x.y*.940,-x.x*.940+x.y*.342);float z=uZeitB;vec4 w1=streu(xb+vec2(z*3.1,z*1.3),3.,58.),w2=kachel(vec2(x.x*.927+x.y*.375,-x.x*.375+x.y*.927)+vec2(-z*1.9,z*2.3),3.,23.),w3=streu(xc+vec2(-z*8.,z*5.),3.,410.),w4=kachel(x+vec2(z*.7,z*1.1),3.,6.1);float fern=smoothstep(.4,14.,d);w1=mix(w1,vec4(.5),smoothstep(.5,3.5,d));w2=mix(w2,vec4(.5),smoothstep(.2,1.4,d));w3=mix(w3,vec4(.5),smoothstep(3.,16.,d));w1.xy=(w1.xy-.5)*mat2(.809,.588,-.588,.809)+.5;w3.xy=(w3.xy-.5)*mat2(.342,-.940,.940,.342)+.5;
  w2.xy=(w2.xy-.5)*mat2(.927,-.375,.375,.927)+.5;vec2 s=(w1.xy-.5)*.34+(w2.xy-.5)*.26+(w3.xy-.5)*.30+(w4.xy-.5)*.20*smoothstep(.25,.02,d);s*=mix(1.,.55,fern)*(.45+1.1*smoothstep(.25,.75,texture(uKa,vec3(xb/2300.,0.)).z*.6+texture(uKa,vec3(xc/870.,0.)).z*.4));vec3 n=normalize(ob-tx*s.x-tz*s.y);float nv=max(.02,-dot(n,r));float F=.02+.98*pow(1.-nv,5.);F=mix(F,F*.62,fern);
  vec3 rf=reflect(r,n);float up=dot(rf,ob);if(up<.03)rf=normalize(rf+ob*(.03-up));vec3 sp=uLuftAn>.5?himmel(rf):vec3(0.);sp+=uNacht*1.1;
  float ti=-vT;vec3 k=exp(-ti*vec3(260.,62.,48.));vec3 lw=licht*max(mu,.0)*.95+amb;vec3 tb=uF0*1.3+uF1*.10;vec3 sb=alb*k*lw*.8+(mix(uF1*.55,vec3(.030,.105,.130),uWeiss)*(1.-exp(-ti*70.))*exp(-ti*16.)+tb*(1.-exp(-ti*16.)))*lw;
  vec3 h=normalize(uSr-r);float nh=max(0.,dot(n,h)),br=mix(520.,90.,fern);float gl=pow(nh,br)*br*.055+pow(nh,40.)*.05+pow(nh,14.)*.012*fern;gl/=1.+gl*mix(.05,.42,fern);
  c=sb*(1.-F)+sp*F+licht*gl*(.02+.98*pow(1.-max(0.,dot(h,-r)),5.))*2.6;c+=uL2f*pow(max(0.,dot(n,normalize(uL2r-r))),200.)*8.*F;
  float eis=uArt==6?0.:smoothstep(.02,.80,we);if(eis>.001){vec3 e=alb*(licht*(max(mu,0.)+vec3(.035,.077,.112)*max(0.,.35-mu))+amb*1.15+uNacht+uL2f*max(0.,dot(ob,uL2r)*.8+.2)+uSl*.0085);c=mix(c,e,eis);}
  float ufer=ti*1000.;float sa=sin(ufer*1.15-z*.9+w3.z*7.)*.5+.5;float schaum=smoothstep(5.,.2,ufer+w1.z*3.)*(.35+.65*sa)*smoothstep(.35,.62,w2.z*.5+w4.z*.3+w1.z*.35)+smoothstep(.985,1.,w3.z*w1.z*1.75)*.35;schaum*=smoothstep(9.,2.,d)*(1.-smoothstep(.0,.06,eis));c=mix(c,vec3(.80,.84,.86)*(licht*max(mu,.05)+amb),clamp(schaum,0.,.9));}
 /* Nebel in den Senken */
 if(uNebel>0.){float a=exp(-max(uCam.y*0.+uHo*uR,0.)/uNebH),b=exp(-max(vH,0.)/uNebH),dh=(vH-uHo*uR)/uNebH;float m=abs(dh)<.01?.5*(a+b):(a-b)/dh;float t=1.-exp(-uNebel*m*d);vec3 nf=uLuftAn>.5?himmel(normalize(r-ob*(dot(r,ob)-.06)))*.9+amb*.25:vec3(0.);c=mix(c,nf*uNebF,clamp(t,0.,1.));}
 c=dunst(c,r,d/uR,max(vH,0.)/uR);o=vec4(min(c*uBl,vec3(60.)),1.);}`;

/* ---------- Kacheln: Stein, Sandwellen, Körner, Wasser (nahtlos) ---------- */
L.kachel = KOPF + HASH + `in vec2 vP;out vec4 o;uniform int uSch;
float tn(vec2 p,int n,int s){vec2 g=floor(p),f=p-g,u=f*f*f*(f*(f*6.-15.)+10.);ivec2 i=ivec2(g);
#define TK(a,b) dot(h33(ivec3((i.x+a+n*8)%n,(i.y+b+n*8)%n,s)).xy*2.-1.,f-vec2(a,b))
 return mix(mix(TK(0,0),TK(1,0),u.x),mix(TK(0,1),TK(1,1),u.x),u.y);}
float hoe(vec2 u){float h=0.;
 if(uSch==0){float a=.5,g=1.;vec2 w=vec2(tn(u*4.,4,90),tn(u*4.,4,91))*.10;int n=3;for(int i=0;i<7;i++){float x=tn((u+w)*float(n),n,i);h+=a*(x*1.25+(i<3?.55*(.35-sqrt(x*x+.006)):0.));n*=2;a*=.53;}return clamp(h*.85+.5,0.,1.);}
 if(uSch==1){float w=tn(u*3.,3,3)*.55+tn(u*7.,7,4)*.20+tn(u*17.,17,5)*.05;float t=fract(u.y*13.+w*2.2);float x=t<.66?t/.66:(1.-t)/.34;x=x*x*(3.-2.*x);h=x*(.55+.35*tn(u*5.,5,8))+tn(u*128.,128,6)*.10+tn(u*61.,61,7)*.10;return h*.7+.1;}
 if(uSch==2){for(int k=0;k<3;k++){int n=k==0?11:k==1?26:61;vec2 p=u*float(n);ivec2 i=ivec2(floor(p));vec2 f=fract(p);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec3 z=h33(ivec3((i.x+x+n)%n,(i.y+y+n)%n,20+k));vec3 z2=h33(ivec3((i.x+x+n)%n,(i.y+y+n)%n,30+k));if(z.z>.45)continue;float r=.12+.30*z2.x;float d=length((vec2(x,y)+z.xy-f)*mix(vec2(1.),vec2(1.5,.8),z2.y))/r;h=max(h,sqrt(max(0.,1.-d*d))*r*2.2*(k==0?1.:k==1?.5:.25));}}return h*.8+.08*tn(u*90.,90,9)+.1;}
 float s=0.;for(int i=0;i<34;i++){vec3 z=h33(ivec3(i,50,7));float l=2.+22.*z.x*z.x;float a=(z.y-.5)*2.3;vec2 k=floor(vec2(cos(a),sin(a))*l+.5);if(k==vec2(0.))k=vec2(2.,1.);float ph=dot(k,u)*6.2831853+z.z*6.28;s+=(pow(.5+.5*sin(ph),2.2)-.4)/length(k);}return clamp(s*.62+.42,0.,1.);}
void main(){vec2 u=vP*.5+.5;float e=1./512.,h=hoe(u),sk=uSch==3?.060:uSch==1?.055:.045;vec2 g=vec2(hoe(u+vec2(e,0.))-hoe(u-vec2(e,0.)),hoe(u+vec2(0.,e))-hoe(u-vec2(0.,e)))/(2.*e)*sk;g=g/(1.+length(g)*.4);o=vec4(clamp(g*.5+.5,0.,1.),clamp(h,0.,1.),1.);}`;
/* ---------- Rauschwürfel für die Wolken ---------- */
L.wuerfel = KOPF + HASH + `in vec2 vP;out vec4 o;uniform float uSchicht;
float zl(vec3 p,int n,int s){vec3 g=floor(p),f=p-g;ivec3 c=ivec3(g);float m=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ivec3 q=c+ivec3(x,y,z);q=(q+n*4)%n;vec3 r=vec3(x,y,z)+h33(q+s*97)-f;m=min(m,dot(r,r));}return 1.-min(1.,sqrt(m));}
float pn(vec3 p,int n,int s){vec3 g=floor(p),f=p-g,u=f*f*f*(f*(f*6.-15.)+10.);ivec3 c=ivec3(g);float r=0.;for(int i=0;i<8;i++){ivec3 a=ivec3(i&1,(i>>1)&1,i>>2);vec3 w=mix(1.-u,u,vec3(a));r+=w.x*w.y*w.z*dot(h33((c+a+n*4)%n+s*53)*2.-1.,f-vec3(a));}return r;}
void main(){vec3 p=vec3(vP*.5+.5,uSchicht);float a=pn(p*4.,4,1)+.5*pn(p*8.,8,2)+.25*pn(p*16.,16,3);float w=zl(p*4.,4,4)*.6+zl(p*8.,8,5)*.28+zl(p*16.,16,6)*.12;float pw=clamp(mix(w,1.,clamp(a*.85+.45,0.,1.))*1.25-.42,0.,1.);float w2=zl(p*8.,8,7)*.55+zl(p*16.,16,8)*.3+zl(p*28.,28,9)*.15;o=vec4(pw,w2,clamp(a*.7+.5,0.,1.),w);}`;
/* ---------- Wolken als Raum, halbe Schärfe ---------- */
L.wolken = KOPF + HASH + HIMMEL + WOLKDICHTE + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uKA;uniform vec3 uCam,uSl,uF0,uF1,uF2,uF3,uL2f;uniform float uBl,uGas,uBildNr,uWeit;uniform sampler2DArray uMA;uniform vec3 uGv,uGx,uGz;uniform float uGw;
float hoch(vec3 q){return length(q+vec3(0.,uR,0.))-uR;}
float rema(float x,float a,float b){return clamp((x-a)/(b-a),0.,1.);}
/* Riese: ein Meer aus Wolken mit Türmen. Höhe der Wolkendecke über dem Ort */
float gipfel(vec3 q,float al){vec3 p=vec3(q.x,al*1.7,q.z);float n=textureLod(uWT,p/233.+vec3(0.,uZeit*.0002,0.),0.).r,n2=textureLod(uWT,p.zyx/71.+.37,0.).r,g=textureLod(uWT,vec3(q.x*.8-q.z*.6,31.,q.x*.6+q.z*.8)/870.,0.).b;return -15.+38.*smoothstep(.22,.78,n)*(.35+1.1*smoothstep(.3,.7,g))+10.*(n2-.4);}
float dichte(vec3 q,float al,float fern,bool fein){
 if(uGas>.5){float hoe=gipfel(q,al),d=smoothstep(-.3,6.,hoe-al);if(fein&&d>0.&&d<1.){vec3 p=vec3(q.x,al*1.4,q.z);float e=textureLod(uWT,p/21.,fern*2.).g*.42+textureLod(uWT,p.yzx/6.7,fern*2.5).g*.33+textureLod(uWT,p.zxy/2.1,fern*4.).g*.25;d=rema(d,(1.-e)*.92,1.);}return d;}
 float h=(al-uUnten)/uDick;if(h<=0.||h>=1.)return 0.;vec3 p=vec3(q.x+uZeit*.004,al,q.z);float dk=deckung(q);float loc=uLoch0.w*exp(-dot(q.xz-uLoch0.xy,q.xz-uLoch0.xy)/(uLoch0.z*uLoch0.z));dk=clamp(max(dk*1.05*uDeck+.10*uDeck,loc),0.,1.);
 float n=textureLod(uWT,p/uSkala,0.).r;float form=smoothstep(0.,.12,h)*smoothstep(1.,.35,h);float d=rema(n*form,1.-dk*.92,1.-dk*.92+.42);if(d<=0.)return 0.;if(fein){float e=textureLod(uWT,p/(uSkala*.17),fern*3.).g*.65+textureLod(uWT,p.yzx/(uSkala*.055),fern*4.).g*.35;d=rema(d,(1.-e)*.55*(1.-.6*loc),1.);}return d;}
void main(){vec3 r=normalize(uKA*vec3(vP*uTan,-1.));float s=dot(r,uOb),h0=uHo*uR,t0=0.,t1=uWeit;float ob=uUnten+uDick;
 /* Schnitt mit den beiden Schalen */
 float k=(1.-s*s)/(2.*uR);
#define SCHNITT(H,a,b) {float cc=h0-(H);float di=s*s-4.*k*cc;if(di<0.){a=-1.;b=-1.;}else{float w=sqrt(di);if(k<1e-9){a=b=-cc/s;}else{a=(-s-w)/(2.*k);b=(-s+w)/(2.*k);}}}
 float a,b,c,e;SCHNITT(ob,a,b)SCHNITT(uUnten,c,e)
 if(h0>ob){if(a<0.){o=vec4(0.);return;}t0=a;t1=c>0.?c:b;}else if(h0<uUnten){if(c>0.&&uGas<.5){o=vec4(0.);return;}t0=max(e,0.);t1=b;}else{t0=0.;t1=c>0.?c:b;}
 if(t1<=t0){o=vec4(0.);return;}t1=min(t1,t0+uWeit);if(t0>uWeit*6.){o=vec4(0.);return;}
 float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uBildNr*.61803);const int N=`+'${N}'+`;float len=t1-t0,T=1.,ti=0.,tg=0.;bool gas=uGas>.5;vec3 S=vec3(0.);float vs=dot(r,uSr);float ph=mix(hg(vs,.72),hg(vs,-.18),.45)*.5+.14;float mu0=dot(uOb,uSr);
 vec3 az=himmel(uOb),ah=himmel(normalize(uSaz+uOb*.25)),ag=himmel(normalize(-uSaz+uOb*.25));vec3 amb=az*.45+ah*.3+ag*.25;float sg=uGas>.5?.42:1.9;vec3 mf=vec3(1.);
 /* Riese: erst die Oberfläche suchen, dann nur dort fein rechnen; streift der Blick eine Kuppe, geht es dahinter weiter */
 bool hoch0=h0>ob+90.;int NN=gas?(hoch0?8:12):N;float ts=t0,te=t1;for(int se=0;se<(gas&&!hoch0?2:1);se++){
 if(gas){float ta=ts,tb=-1.;int M=hoch0?14:se==0?42:13;for(int i=0;i<M;i++){float x=(float(i)+jit)/float(M),t=ts+(te-ts)*pow(x,1.9);vec3 q=uCam+r*t;float al=hoch(q);if(al<gipfel(q,al)+.3){tb=t;break;}ta=t;}if(tb<0.)break;for(int i=0;i<6;i++){float m=.5*(ta+tb);vec3 q=uCam+r*m;float al=hoch(q);if(al<gipfel(q,al)+.3)tb=m;else ta=m;}len=min(te-ta,24.+.10*ta);t0=ta;ts=t0+len;}
 for(int i=0;i<NN;i++){float x0=float(i)/float(NN),x1=float(i+1)/float(NN);float e1=h0>ob+8.?1.:gas?1.7:1.5;float q0=pow(x0,e1)*len,q1=pow(x1,e1)*len,dt=q1-q0,t=t0+mix(q0,q1,jit);vec3 q=uCam+r*t;float al=hoch(q),fern=clamp(t/(uGas>.5?420.:60.),0.,1.);float d=dichte(q,al,fern,true);if(d>.002){
   float od=0.,sl=uGas>.5?1.0:.30;float w=sl;for(int j=0;j<4;j++){vec3 z=q+uSr*w;od+=dichte(z,hoch(z),fern,j<1)*sl;sl*=uGas>.5?2.15:1.95;w+=sl;}od*=uGas>.5?.24:sg;
   float r1=1.+max(0.,al)/uR;vec3 q1n=normalize(q+vec3(0.,uR,0.));float mu=dot(q1n,uSr);vec3 li=uSl*(uLuftAn>.5?sonnenweg(r1,mu):vec3(1.))*smoothstep(-.03,.03,mu+sqrt(2.*max(al,0.)/uR));
   float be=exp(-od)*.80+exp(-od*.24)*.26;float pu=1.-.55*exp(-d*5.);float hoeh=uGas>.5?smoothstep(-26.,16.,al):.45+.55*(al-uUnten)/uDick;
   vec3 fa=vec3(.90,.91,.92);if(uWarmW>.5)fa=vec3(.88,.70,.50);
   if(uGas>.5){vec3 v=q+uGv;vec2 u=vec2(dot(v,uGx),dot(v,uGz))/uGw;vec3 ma=texture(uMA,vec3(clamp(u*.5+.5,0.,1.),1.)).rgb;ma*=ma;float n=textureLod(uWT,vec3(q.x/260.,al/55.,q.z/90.),0.).b;fa=mix(ma,mix(uF1,uF2,n),.45);fa=mix(mix(uF0,uF3,.35)*.75,fa,hoeh);fa=mix(fa,uF2*1.08,smoothstep(4.,20.,al)*.45);fa=clamp(fa*1.10,0.,.96);}
   vec3 L=fa*(li*be*pu*ph*3.0+amb*(.22+.78*hoeh)*(uGas>.5?1.15:1.05)+uL2f*.4*hoeh);
   float dT=exp(-d*sg*dt);S+=T*(1.-dT)*L;ti+=T*(1.-dT)*t;tg+=T*(1.-dT);T*=dT;if(T<.012){T=0.;break;}}}


 if(!gas||T<.02)break;}
 if(gas&&T<.98&&s<-.02){float g=1.-T;S/=g;ti/=g;tg/=g;T=0.;}
 if(gas&&T>0.&&h0<200.&&s<-sqrt(2.*max(1.,h0+14.)/uR)){/* unter dem Wolkenhorizont gibt es kein Loch */S+=T*mix(uF1,uF2,.6)*(uSl*max(.03,mu0)*.5+amb*.8);ti+=T*(tg>.02?ti/tg:.6*t1);tg+=T;T=0.;}
 if(gas){/* dünner Schleier weit oben */float c0=h0-29.,di=s*s-4.*k*c0;if(di>0.){float w=sqrt(di),tv=c0<0.?(-s+w)/(2.*k):(-s-w)/(2.*k);if(tv>0.&&tv<900.){vec3 q=uCam+r*tv;float n=textureLod(uWT,vec3(q.x/420.,.7,q.z/110.),0.).r*.6+textureLod(uWT,vec3(q.x/97.,.2,q.z/31.),0.).r*.4;float a=.34*smoothstep(.42,.82,n)*exp(-tv/420.);vec3 v=mix(uF2,vec3(.9),.5)*(uSl*sonnenweg(1.+29./uR,mu0)*max(.05,mu0+.1)*ph*2.2+amb);if(c0<0.){S+=T*a*v;ti+=T*a*tv;tg+=T*a;T*=1.-a;}else{S=S*(1.-a)+a*v;ti=ti*(1.-a)+a*tv;tg=tg*(1.-a)+a;T*=1.-a;}}}}
 float A=1.-T;if(A<=.001){o=vec4(0.);return;}float td=ti/max(tg,1e-4);vec3 q=uCam+r*td;vec3 c2=dunst(S/A,r,td/uR,max(0.,hoch(q))/uR);float fe=smoothstep(uWeit*5.,uWeit*1.5,t0);A*=fe;o=vec4(c2*A*uBl,A);}`;
L.legV = L.luftV;
L.lege = KOPF + `in vec2 vP;out vec4 o;uniform sampler2D uT;uniform float uAuf;uniform vec2 uP;void main(){vec2 q=vP*.5+.5;o=uP.x>0.?(texture(uT,q+uP*vec2(.5,.25))+texture(uT,q+uP*vec2(-.25,.5))+texture(uT,q+uP*vec2(-.5,-.25))+texture(uT,q+uP*vec2(.25,-.5)))*.25*uAuf:texture(uT,q)*uAuf;}`;
/* ---------- Tiefenlot: Höhe und Schatten rund um das Schiff ---------- */
L.lot = KOPF + `out vec4 o;uniform highp sampler2D uH0,uN0;uniform vec4 uL0;uniform vec2 uMi,uV;uniform float uSch,uSee;
void main(){vec2 i=gl_FragCoord.xy-.5;vec2 s=vec2(-uV.y,uV.x);vec2 p=uMi+uV*(i.x-3.)*uSch+s*(i.y-3.5)*uSch;vec2 u=(p-uL0.xy)/uL0.z+255.5;u=clamp(u,vec2(0.),vec2(510.99));ivec2 k=ivec2(u);vec2 f=fract(u);float h=mix(mix(texelFetch(uH0,k,0).x,texelFetch(uH0,k+ivec2(1,0),0).x,f.x),mix(texelFetch(uH0,k+ivec2(0,1),0).x,texelFetch(uH0,k+ivec2(1,1),0).x,f.x),f.y);o=vec4(h,texelFetch(uN0,k,0).z,texelFetch(uN0,k,0).w,1.);}`;
})(window);
