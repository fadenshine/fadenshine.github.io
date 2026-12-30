/* Universum · Bild der Highlights: Eisfontänen von Enceladus, Saturns Ringe aus der Nähe (Eisbrocken, Daphnis), Bahnspuren um das leere Zentrum, rote Überriesen. Gerufen aus grafik.js, Rechnung in highlights.js */
(function (W) {
'use strict';
var U = W.U, K = U.kern, V = K.V, G = U.glsl, B = U.bild, HL = U.highlights, T = G.teile, X = U.highlightbild = {}, gl, H, pb, pa, pd;

/* ---------- Fontänen ----------
   Körperraum, Maß = Mondhalbmesser, Südpol bei (0,-1,0). Vier Risse mit unregelmäßigen Schleiern; hell wird nur, was Sonne hat und gegen das Licht steht. */
var FONT = T.KOPF + T.RAUSCH + T.LICHT + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uM;uniform vec3 uO,uS,uSl;uniform float uPx,uZeit,uSt;
const float RI[4]=float[4](-.225,-.080,.070,.215);const float LA[4]=float[4](.21,.31,.33,.23);
vec2 qp(vec3 n){vec2 q=n.xz/max(.2,-n.y);return vec2(q.x*0.309+q.y*0.951,q.y*0.309-q.x*0.951);}
float riss(vec2 q,int i){float k=float(i);return q.y-RI[i]-.022*sin(q.x*9.+k*2.1)-.010*sin(q.x*23.+k*4.7)-.05*q.x*(k-1.5)*.5;}
float dichte(vec3 p){float r=length(p),h=r-1.;if(h<0.||h>2.6)return 0.;vec3 n=p/r;if(n.y>-.42)return 0.;vec2 q=qp(n);
 float s=0.,w=.0060+.085*pow(h,.9)+.035*h,ww=w*w,ver=.0060/w;/* der Schleier wird breiter und dünner */
 float zug=gn(vec3(q*mix(17.,7.,min(1.,h*3.)),(h-uZeit*.0014)*8.)); /* 350 m/s in echter Zeit */
 float au=1.+.9*h,wj=.0062+.050*h,vj=pow(.0062/wj,1.15);
 for(int i=0;i<4;i++){float x=q.x/au,d=riss(vec2(x,q.y),i);if(abs(d)>2.7*w+.30*h)continue;
  float l=1.-smoothstep(LA[i]*.72,LA[i]*1.1,abs(x));if(l<=0.)continue;
  /* dünner Vorhang entlang des ganzen Risses */
  s+=ver*l*exp(-d*d/ww)*(.13*exp(-h/.09)+.060*exp(-h/.70))*(.45+1.1*smoothstep(-.4,.5,gn(vec3(x*19.,float(i)*6.,1.))));
  /* einzelne Strahlen, rund hundert: jeder mit eigener Stelle, Kraft, Höhe und Neigung */
  float c=floor(x/.026);for(float j=-1.;j<2.;j+=1.){ivec3 z=ivec3(int(c+j)+40,i,5);vec3 r=h33(z),t=h33(z+ivec3(0,0,4));float xj=(c+j+.5+.8*(r.x-.5)+(r.y-.5)*1.1*min(1.,h*3.))*.026,dx=(x-xj)*au,dy=d-(r.z-.5)*.50*h,e=(dx*dx+dy*dy)/(wj*wj);if(e>8.)continue;
   s+=l*vj*exp(-e)*(.10+3.1*t.x*t.x*t.x)*exp(-h/(.05+.50*t.y*t.y*t.y+.10*t.x));}}
 return s*(1.+.75*zug);}
float ash(float x){return sign(x)*log(abs(x)+sqrt(x*x+1.));}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 v=wahr(a,D);if(D<=0.){o=vec4(0.);return;}vec3 rd=normalize(uM*v),ro=uO;
 float b=dot(ro,rd),c=dot(ro,ro)-1.,di=b*b-c,ende=1e3;vec3 boden=vec3(0.);
 if(di>0.&&-b-sqrt(di)>0.){ende=-b-sqrt(di);vec3 P=ro+rd*ende;if(P.y<-.8){vec2 q=qp(P);float m=0.;for(int i=0;i<4;i++){float d=riss(q,i),l=1.-smoothstep(LA[i]*.8,LA[i]*1.1,abs(q.x));m+=l*exp(-d*d/(.00012+uPx*uPx*4.))*(.35+.65*smoothstep(-.35,.5,gn(vec3(q.x*26.,float(i)*5.,2.))));}boden=vec3(.55,.75,.86)*m*.030;}}
 /* die Schritte liegen dicht, wo der Strahl dem Pol am nächsten kommt */
 vec3 z=vec3(0.,-1.10,0.);float tc=-dot(ro-z,rd),nah=length(ro+rd*tc-z),e=max(.06,nah*.55),t0=max(0.,tc-2.3),t1=min(ende,tc+2.3);if(t1<=t0){o=vec4(boden,0.);return;}
 float u0=ash((t0-tc)/e),u1=ash((t1-tc)/e),w=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),I=0.,du=(u1-u0)/88.;
 for(int i=0;i<88;i++){float u=u0+(float(i)+w)*du;vec3 p=ro+rd*(tc+e*sinh(u));float f=dichte(p);if(f<=1e-5)continue;float x=dot(p,uS),li=x>0.?1.:smoothstep(.985,1.02,sqrt(max(0.,dot(p,p)-x*x)));I+=f*li*e*cosh(u)*du;}
 float ph=hg(dot(rd,uS),.70)*.16+.02;vec3 f=mix(vec3(.74,.88,1.),vec3(1.,.985,.95),smoothstep(0.,.05,I));{float q=sqrt(max(0.,dot(ro,ro)-b*b)),w1=uPx*length(ro)*1.6;if(b<0.&&ende>9e2)I*=smoothstep(-.2*w1,w1,q-1.);}I=I*ph*uSt;I=.62*log(1.+I*1.5);o=vec4(uSl*f*I+boden,min(.6,I*.35));}`;

/* ---------- Bahnspuren und Lichtpunkte ---------- */
var BANDV = T.KOPF + `layout(location=0) in vec4 aP;layout(location=1) in vec4 aF;out vec4 vF;out vec2 vQ;void main(){vF=aF;vQ=vec2(aP.z,aP.w);gl_Position=vec4(aP.xy,0.,1.);}`;
var BANDF = T.KOPF + `in vec4 vF;in vec2 vQ;out vec4 o;void main(){float d;if(vQ.y>.5){d=0.;float r=dot(vec2(vQ.x,vF.a),vec2(vQ.x,vF.a));float k=exp(-r*46.)*1.5+.045/(.02+r)*smoothstep(1.,.25,r);o=vec4(vF.rgb*k*.6,0.);}else{float k=exp(-vQ.x*vQ.x*4.2)-.015;o=vec4(vF.rgb*vF.a*max(0.,k),0.);}}`;

/* ---------- Roter Überriese ----------
   Wenige riesige Blasen, die aufsteigen, verlaufen und anderswo neu kommen; verbeulter Umriss, der in Dunst ausläuft. Keine Bögen, keine Flecken wie bei der Sonne.
   uZeit in Jahren, steht ohne Zeitraffer still. */
var RIESE = T.KOPF + T.RAUSCH + T.LICHT + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uM;uniform vec3 uO;uniform float uPx,uTs,uZeit,uSaat,uBel;
/* Weiche Blasen: x = Höhe (Mitte hoch, Gassen tief), y = Helle der Blase in ihrem eigenen Auf und Ab. Zellen auf schief gedrehtem Gitter, Grenzen glatt verschmolzen */
vec2 zelle(vec3 p,float t){p=vec3(dot(p,vec3(.64,.48,-.6)),dot(p,vec3(-.6,.8,0.)),dot(p,vec3(.48,.36,.8)));ivec3 c=ivec3(floor(p));vec3 f=fract(p);float s=0.,l=0.,m=9.,g2=0.;for(int i=0;i<27;i++){ivec3 g=ivec3(i%3,(i/3)%3,i/9)-1;vec3 h=h33(c+g+ivec3(7,int(uSaat*13.),3));vec3 r=vec3(g)+.5+.46*sin(t*(.45+.5*h.yzx)+h*6.283)-f;float am=.5+.5*sin(t*(1.+.8*h.x)+h.y*6.283),d=length(r)-.20*am;float w=exp(-d*10.);s+=w;l+=w*am;g2+=w*w;}return vec2(sqrt(g2)/s,l/s);}
float beule(vec3 n,float t){return .056*gn(n*1.35+vec3(t*.16,uSaat,-t*.12))+.045*gn(n*2.9+vec3(uSaat,t*.25,4.))+.016*gn(n*7.+vec3(t*.4,2.,uSaat));}
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 v=wahr(a,D);if(D<=0.){o=vec4(0.);return;}vec3 rd=normalize(uM*v),ro=uO;float b=dot(ro,rd);vec3 pp=ro-b*rd;float q=length(pp);if(b>=0.||q>1.62){o=vec4(0.);return;}
 float t=uZeit,px=max(length(ro)-1.,.02)*uPx;vec3 nr=pp/max(q,1e-4);float re=.985+beule(nr,t);
 /* Hülle: dünner, fleckiger Dunst weit über dem Rand */
 float h=max(0.,q-re),fl=.62+.9*gn(nr*2.3+vec3(uSaat,t*.10,q*1.5))+.5*gn(nr*6.5+vec3(q*4.,uSaat,t*.2));float dunst=(exp(-h/.020)*.34+exp(-h/.085)*.105*max(0.,fl)+exp(-h/.22)*.028*max(0.,fl))*smoothstep(1.62,1.25,q);
 vec4 t0=tab(uTs);vec3 hf=vec3(1.,.235,.045);
 float br=.022+.020*max(0.,fl),cov=1.-smoothstep(re-br-px,re+br*.9+px,q);vec3 aus=hf*dunst*(1.-cov)*uBel*.42;
 if(cov<=0.){o=vec4(aus,min(.9,dunst));return;}
 float qq=min(q/(re+br*.9+px),.9999);vec3 P=normalize(pp/max(q,1e-4)*qq-rd*sqrt(1.-qq*qq));float mu=sqrt(1.-qq*qq);
 vec3 s=P+.30*gn3(P*1.7+vec3(uSaat,t*.10,0.))+.13*gn3(P*4.3+vec3(0.,uSaat,t*.22))+.045*gn3(P*11.+vec3(t*.4,0.,uSaat));
 vec2 g=zelle(s*1.45+uSaat,t*2.1),k=zelle(s*4.6+uSaat*2.,t*4.6);
 float gasse=smoothstep(.46,.96,g.x),klein=smoothstep(.45,1.,k.x);
 float faser=fbm(P*9.+vec3(t*.9,uSaat,0.)+gn3(P*4.+uSaat)*2.2,5),gr=gn(P*.95+vec3(uSaat*3.,t*.12,1.))+.5*gn(P*2.3+vec3(t*.2,uSaat,2.));
 float e=.20+.42*gasse*(.25+1.05*g.y)+.17*klein*(.3+k.y)*(.35+.65*gasse)+.42*gr+.30*faser;
 e=clamp(e,.04,1.15);
 float rand=.10+.90*pow(mu,.80);float Tk=mix(.86,1.09,clamp(e,0.,1.));vec4 c0=tab(uTs*Tk*(.90+.10*mu)*D);
 float hell=e*rand;vec3 f=mix(vec3(.86,.075,.008),vec3(1.,.27,.045),smoothstep(.04,.46,hell));f=mix(f,vec3(1.,.55,.20),smoothstep(.46,1.05,hell));
 vec3 c=f*(.05+.80*hell)*uBel*exp2(clamp((c0.a-t0.a)*.16,-20.,6.));
 o=vec4(mix(aus,c,cov),max(cov,min(.9,dunst)));}`;

/* ---------- Heißer blauweißer Stern (S2) ----------
   Rund 26.000 Grad: außen kocht nichts, darum keine Körnung, keine Bögen, keine Flecken. Nur ein zum Rand hin dunkleres, ganz schwach wolkiges Leuchten und ein dünner Wind. */
var HEISS = T.KOPF + T.RAUSCH + T.LICHT + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uM;uniform vec3 uO;uniform float uPx,uTs,uZeit,uSaat,uBel;
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 v=wahr(a,D);if(D<=0.){o=vec4(0.);return;}vec3 rd=normalize(uM*v),ro=uO;float b=dot(ro,rd);if(b>=0.){o=vec4(0.);return;}vec3 pp=ro-b*rd;float q=length(pp),px=max(length(ro)-1.,.02)*uPx,cov=clamp((1.-q)/(px*1.6)+.5,0.,1.);
 vec3 nr=pp/max(q,1e-4);float h=max(0.,q-1.),wi=(exp(-h/.018)*.045+exp(-h/.11)*.030*(1.+.7*gn(nr*2.7+vec3(uSaat,uZeit*.02,h*3.))))*smoothstep(1.42,1.15,q);vec3 aus=vec3(.50,.68,1.)*wi*uBel;
 float qq=min(q,.99999),mu=sqrt(1.-qq*qq);vec3 P=pp-rd*mu;float wo=gn(P*1.6+vec3(uSaat,uZeit*.012,0.))+.5*gn(P*3.7+vec3(0.,uSaat,uZeit*.02))+.45*fbm(P*vec3(7.,11.,7.)+gn3(P*3.)*.9+vec3(uSaat,0.,uZeit*.015),4);
 float e=(.20+.80*pow(mu,.70))*(1.+.17*wo);vec3 f=mix(vec3(.30,.50,1.),vec3(.84,.92,1.),smoothstep(.30,1.05,e));o=vec4(mix(aus,f*e*uBel*.14,cov),max(cov,min(1.,wi)));}`;

/* ---------- Saturns Ringe aus der Nähe ----------
   Um das Schiff liegt ein flacher Ausschnitt des A-Rings in Metern: x nach außen, y aus der Ringebene zur Sonnenseite, z entlang der Bahn. Die Schicht ist rund 13 m dick (gemessen: etwa 10 m).
   Vier Größen von Brocken, je eine Lage in einem Gitter (Zellen 16, 4, 1, 0,25 m; Halbmesser 5 m bis 3,5 cm): in jeder Zelle höchstens einer, ganz in ihr, so genügt ein Gang durch die Zellen entlang des Sehstrahls.
   Verteilung nach Messungen: etwa gleich viel Fläche je Größenstufe, dazu Klumpen und Bahnen (rdicht in glsl.js). Form, Ort und Oberfläche jedes Brockens sind erfunden.
   Was zu klein oder zu fern ist, um einzeln im Bild zu stehen, liegt als Dunst in derselben Schicht, mit demselben Licht wie das glatte Ringbild (glsl.js), damit beides ohne Naht ineinander übergeht:
   jede Größe schrumpft mit dem Abstand weg und geht in den Dunst über, ab 900 m steht nur noch das glatte Bild.
   Licht: Sonne mit Schlagschatten der großen Brocken, die feinen dämpfen nach der Tiefe in der Schicht; das Eis lässt Licht ein Stück um die Schattengrenze greifen; dazu der Schein des Saturn und das Streulicht der Nachbarn.
   Maße mit dem Schiff verschoben (uCi) und mitgeschert (uKap), damit die Zahlen klein und die Brocken ruhig bleiben. */
var BROCKEN = T.KOPF + T.RAUSCH + T.LICHT + T.RINGNAH + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uM;uniform vec3 uS,uSl,uSa;uniform float uPx,uHc,uKap,uBel,uSch,uPro,uRu,uTauR;uniform ivec2 uCi;uniform vec2 uCf;uniform vec4 uRo[5];uniform sampler2D uRing;
const float HS=6.6;const float ZC[4]=float[4](16.,4.,1.,.25);const float DM[4]=float[4](900.,300.,80.,20.);const float YJ[4]=float[4](1.5,3.,4.,4.5);const float RA[4]=float[4](.10,.14,.14,.14);const float RB[4]=float[4](.20,.28,.28,.28);const float PO[4]=float[4](.5,.9,.95,.95);
vec3 gFa;float gDi,gTa;
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
/* der Brocken einer Zelle: Mitte, Halbmesser, Zufallszahlen */
bool teil(ivec2 ic,int k,out vec3 c,out float r,out vec3 hz){float cs=ZC[k];ivec2 g=ic+uCi*(1<<(2*k));vec3 h=h33(ivec3(g,11+k));c=vec3(0.);r=0.;hz=vec3(0.);
 if(h.x>PO[k]*gDi*.57*rdicht((vec2(ic)+.5)*cs+vec2(uCi)*16.,uPro,0.))return false;
 hz=h33(ivec3(g,31+k));r=cs*(RA[k]+RB[k]*h.y*h.y);c=vec3(float(ic.x)*cs+r+hz.x*(cs-2.*r),(h.z*2.-1.)*YJ[k],float(ic.y)*cs+r+hz.y*(cs-2.*r));
 r*=1.-smoothstep(.55*DM[k],DM[k],length(c-vec3(uCf.x,uHc,uCf.y)));if(r<=0.)return false;
 for(int i=0;i<4;i++){vec3 a=uRo[i].xyz,b=uRo[i+1].xyz-a,d=c-a;float q=clamp(dot(d,b)/dot(b,b),0.,1.);if(length(d-b*q)<r+uRo[0].w+(k>1?1.3:0.))return false;}
 return true;}
float bump(vec3 q,vec3 s){return sin(2.3*q.x+s.x*6.3)*sin(2.6*q.y+s.y*6.3)*sin(2.1*q.z+s.z*6.3)+.5*sin(4.7*q.y+q.x*1.7+s.z*9.)*sin(4.1*q.z+s.x*9.)*sin(5.3*q.x+s.y*9.);}
float gest(vec3 q,vec3 u,float fl,vec3 s,float amp){vec3 e=q+u*dot(q,u)*(1./fl-1.);return fl*(length(e)-1.)+amp*(.5+.3333*bump(q,s));}
/* ein Brocken: wie viel vom Bildpunkt er deckt, wo der Strahl ihn trifft, wohin die Fläche zeigt. Klein im Bild eine Kugel, groß ein abgeflachter, buckliger Klumpen */
float brocken(vec3 ro,vec3 rd,vec3 c,float r,vec3 hz,vec3 h4,out float th,out vec3 n){vec3 oc=ro-c;float b=dot(oc,rd),tc=-b;th=tc;n=vec3(0.,1.,0.);if(tc<=0.)return 0.;
 float d2=dot(oc,oc)-b*b,w=tc*uPx*.6,di=sqrt(max(d2,0.));if(di>r+w)return 0.;float pr=r/w;
 if(pr<2.2){float rs=r*.82,cov=clamp((rs-di)/(2.*w)+.5,0.,1.)*min(1.,rs*rs/(w*w));if(cov<=0.)return 0.;th=tc-sqrt(max(rs*rs-d2,0.));n=normalize(oc+rd*th);return cov;}
 vec3 u=normalize(h4*2.-1.+vec3(0.,.001,0.)),sd=h4.zxy+hz.zzx;float fl=.62+.38*hz.z,amp=.28*smoothstep(2.2,7.,pr),hh=sqrt(max(r*r-d2,0.)),t=tc-hh,te=tc+hh,mind=1e9;bool hit=false;vec3 q;
 for(int i=0;i<12;i++){q=(oc+rd*t)/r;float f=gest(q,u,fl,sd,amp)*r;mind=min(mind,f);if(f<max(.004*r,w*.3)){hit=true;break;}t+=f*.6;if(t>te)break;}
 float cov=hit?1.:clamp(.5-mind/(2.*w),0.,.5);if(cov<=0.)return 0.;th=t;q=(oc+rd*t)/r;vec2 e=vec2(.012,0.);float f0=gest(q,u,fl,sd,amp);
 n=normalize(vec3(gest(q+e.xyy,u,fl,sd,amp)-f0,gest(q+e.yxy,u,fl,sd,amp)-f0,gest(q+e.yyx,u,fl,sd,amp)-f0));
 if(pr>5.){float wd=smoothstep(5.,14.,pr);n=normalize(n+wd*(.30*gn3(q*3.1+sd*7.)+.16*gn3(q*8.3+sd*3.)));}
 return cov;}
/* Schlagschatten der beiden großen Stufen auf dem Weg zur Sonne, bis der Strahl oben aus der Schicht tritt */
float schatten(vec3 P,ivec2 ico,int ko){float L=min((HS-P.y)/max(uS.y,.03),170.),s=1.;if(L<=0.)return 1.;
 for(int k=0;k<2;k++){float cs=ZC[k];vec2 dr=vec2(abs(uS.x)<1e-5?1e-5:uS.x,abs(uS.z)<1e-5?1e-5:uS.z),p0=P.xz/cs;ivec2 ic=ivec2(floor(p0)),st=ivec2(sign(dr));vec2 dt=cs/abs(dr),tn=(vec2(ic)+step(0.,dr)-p0)*cs/dr;float t=0.;int nn=k==0?12:30;
  for(int i=0;i<nn;i++){if(!(k==ko&&ic==ico)){vec3 c,hz;float r;if(teil(ic,k,c,r,hz)){vec3 oc=P-c;float b=dot(oc,uS);if(b<0.){float di=sqrt(max(dot(oc,oc)-b*b,0.));r*=.8;s*=smoothstep(r*.86,r*1.04,di);if(s<.02)return 0.;}}}
   if(tn.x<tn.y){t=tn.x;tn.x+=dt.x;ic.x+=st.x;}else{t=tn.y;tn.y+=dt.y;ic.y+=st.y;}if(t>L)break;}}
 return s;}
/* wie viel Sonne in der Tiefe y der Schicht noch ankommt, wenn nur das Feine davor liegt */
float tiefe(float y,float fr){return exp(-gTa*fr*clamp(.5-y/9.6,0.,1.)/max(uS.y,.05));}
vec3 farbe(vec3 P,vec3 N,float var,ivec2 ic,int k){float nl=dot(N,uS),g=max((nl+.5)/1.5,0.),sh=g>0.?schatten(P+N*.01,ic,k)*tiefe(P.y,.65):0.;vec3 alb=gFa*var;
 return alb*uSl*uSch*(g*sh*1.7+.05*(.5+.5*N.y)*tiefe(P.y,1.)+.012)+alb*uSa*(.5-.5*N.x);}
/* eine Größenstufe entlang des Strahls von vorn nach hinten */
vec4 stufe(int k,vec3 ro,vec3 rd,float t0,float t1,out float tf,inout float td){float cs=ZC[k];vec4 A=vec4(0.);tf=1e9;if(t1<=t0)return A;
 vec2 dr=vec2(abs(rd.x)<1e-5?1e-5:rd.x,abs(rd.z)<1e-5?1e-5:rd.z),p0=(ro.xz+rd.xz*t0)/cs;ivec2 ic=ivec2(floor(p0)),st=ivec2(sign(dr));vec2 dt=cs/abs(dr),tn=t0+(vec2(ic)+step(0.,dr)-p0)*cs/dr;float t=t0;
 for(int i=0;i<110;i++){vec3 c,hz;float r;
  if(teil(ic,k,c,r,hz)){vec3 h4=h33(ivec3(ic+uCi*(1<<(2*k)),51+k)),n;float th,cov=brocken(ro,rd,c,r,hz,h4,th,n);
   if(cov>0.&&th<t1+cs){vec3 f=farbe(ro+rd*th,n,.78+.3*h4.x,ic,k);A.rgb+=(1.-A.a)*cov*f;A.a+=(1.-A.a)*cov;tf=min(tf,th);if(A.a>.97){td=min(td,th);break;}}}
  if(tn.x<tn.y){t=tn.x;tn.x+=dt.x;ic.x+=st.x;}else{t=tn.y;tn.y+=dt.y;ic.y+=st.y;}if(t>t1)break;}
 return A;}
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 v=wahr(a,D);if(D<=0.){o=vec4(0.);return;}
 vec3 rv=normalize(uM*v),rd=normalize(vec3(rv.x,rv.y,rv.z+uKap*rv.x)),ro=vec3(uCf.x,uHc,uCf.y);
 vec4 tb=texture(uRing,vec2(uRu,.5));gFa=tb.rgb*tb.rgb;gTa=tb.a*uTauR;gDi=clamp(gTa/.58,0.,1.15);if(gDi<.02){o=vec4(0.);return;}
 float t0=0.,t1=DM[0];if(abs(rd.y)>1e-6){float ta=(HS-ro.y)/rd.y,tc=(-HS-ro.y)/rd.y;t0=max(0.,min(ta,tc));t1=min(t1,max(ta,tc));}else if(abs(ro.y)>HS){o=vec4(0.);return;}
 if(t1<=t0){o=vec4(0.);return;}
 vec4 L[4];float tf[4];float td=t1;
 for(int k=0;k<4;k++){float f;L[k]=stufe(k,ro,rd,t0,min(td,DM[k]),f,td);tf[k]=f;}
 /* der Dunst: das Feine und Ferne zwischen den Brocken. Schritte nah dicht, fern weit */
 float Tk[4]=float[4](1.,1.,1.,1.),Th=1.,Lh=t1-t0,vs=dot(rv,uS),ph=.5*hg(vs,-.3)+.10*hg(vs,.55)+.035*hg(vs,.8),lit=smoothstep(-4.,4.,uHc),ms=max(uS.y,.05);vec3 hc=vec3(0.);
 for(int i=0;i<20;i++){float ea=t0+Lh*pow(float(i)/20.,2.2),eb=t0+Lh*pow(float(i+1)/20.,2.2),tm=.5*(ea+eb);vec3 P=ro+rd*tm;
  float f0=1.-smoothstep(495.,900.,tm);vec3 fk=1.-smoothstep(vec3(165.,44.,11.),vec3(300.,80.,20.),vec3(tm));float fr=max(f0*f0*.93-.243*dot(fk,fk),0.);
  float rn=rdicht(P.xz+vec2(uCi)*16.,uPro,max(tm*uPx/max(abs(rd.y),.03),(eb-ea)*1.6)),dl=gTa*rn,dt=dl*fr*(1.-smoothstep(3.,6.6,abs(P.y)))/9.6*(eb-ea),al=1.-exp(-dt);
  vec3 S=gFa*uSl*(.65+.35*rn)*(uSch*1.25*(mix(2.3,.78,lit)*ph*exp(-dl*clamp(.5-P.y/9.6,0.,1.)/ms)+(1.-lit)*.0045)+.0025);
  /* ein Brocken mitten im Schritt teilt ihn: davor zählt der Dunst voll, dahinter nur, soweit der Brocken ihn durchlässt (stufenlos, sonst gäbe es Streifen) */
  float V=1.;for(int k=0;k<4;k++){float fq=clamp((tf[k]-ea)/(eb-ea),0.,1.);V*=1.-L[k].a*(1.-fq);if(fq>0.)Tk[k]=Th*exp(-dt*fq);}
  hc+=Th*V*al*S;Th*=1.-al;}
 vec3 col=vec3(0.);float al=0.;
 for(int j=0;j<4;j++){int m=0;float tm=1e10;for(int k=0;k<4;k++)if(tf[k]<tm){tm=tf[k];m=k;}if(tm>9e8)break;col+=(1.-al)*L[m].rgb*Tk[m];al+=(1.-al)*L[m].a;tf[m]=2e10;}
 col+=hc;al=1.-(1.-al)*Th;
 o=vec4(col*uBel,al);}`;
/* ---------- Daphnis ----------
   Maße in km um den Mond: 8,6 x 8,2 x 6,4 km (gemessen), die lange Achse zum Saturn, ein schmaler Grat um den Äquator (Cassini, 16.1.2017). Buckel und Flecken sind gemalt. */
var DAPH = T.KOPF + T.RAUSCH + T.LICHT + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uM;uniform vec3 uO,uS,uSl,uSa;uniform float uPx,uBel,uSt;
float form(vec3 p){float l=length(p/vec3(4.3,3.2,4.1)),f=(l-1.)*3.1;f-=.50*fbm(p*.40+vec3(3.1,7.7,1.3),3);f-=.36*exp(-p.y*p.y/.11)*smoothstep(3.0,4.1,length(p.xz));return f;}
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 v=wahr(a,D);if(D<=0.){o=vec4(0.);return;}vec3 rd=normalize(uM*v),ro=uO;
 float b=dot(ro,rd),h=b*b-dot(ro,ro)+30.25;if(h<0.||b>0.){o=vec4(0.);return;}h=sqrt(h);float t=max(0.,-b-h),te=-b+h,mind=1e9,w=1e-3;bool hit=false;
 for(int i=0;i<56;i++){float f=form(ro+rd*t);w=t*uPx*.6;mind=min(mind,f);if(f<max(.003,w*.35)){hit=true;break;}t+=f*.7;if(t>te)break;}
 float cov=hit?1.:clamp(.5-mind/(2.*w),0.,.5);if(cov<=0.){o=vec4(0.);return;}
 vec3 P=ro+rd*t;vec2 e=vec2(max(.03,t*uPx),0.);vec3 N=normalize(vec3(form(P+e.xyy)-form(P-e.xyy),form(P+e.yxy)-form(P-e.yxy),form(P+e.yyx)-form(P-e.yyx)));
 float kn=clamp(1.5-t*uPx*9.,0.,1.);if(kn>0.)N=normalize(N+kn*(.20*gn3(P*2.3)+.10*gn3(P*6.1)));
 float nl=dot(N,uS),sh=1.;if(nl>0.){float s=.2;for(int i=0;i<16;i++){float f=form(P+N*.02+uS*s);sh=min(sh,clamp(6.*f/s,0.,1.));s+=max(f,.15);if(s>10.||sh<.02)break;}}
 vec3 alb=vec3(.50,.465,.41)*(.86+.3*fbm(P*1.3+vec3(9.),3));
 vec3 col=alb*uSl*(max(nl,0.)*sh*.78+.014)+alb*uSa*(.5-.5*N.x);
 o=vec4(col*uBel*cov*uSt,cov*uSt);}`;

X.baue = function (bau) { bau('heiss', G.kasten, HEISS); bau('fontaene', G.kasten, FONT); bau('band', BANDV, BANDF); bau('riese', G.kasten, RIESE); bau('brocken', G.kasten, BROCKEN); bau('daphnis', G.kasten, DAPH); };
X.start = function () {
  gl = B.gl; H = B.hilf; pd = new Float32Array(8 * 14000); pb = gl.createBuffer(); pa = gl.createVertexArray(); gl.bindVertexArray(pa); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, pd.byteLength, gl.DYNAMIC_DRAW);
  [0, 1].forEach(function (i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); });
};
/* Saturns Ringe: Stand der Fahrt. Nur solange die Szene läuft und das Schiff dort steht, wo sie es hinstellt, gibt es Brocken, Daphnis und die Wellen */
function ringZu(z, k) { var R = HL.ring; if (!R || k.p.key !== 'sol:5' || HL.T.key !== 'sol:5' || !z.sys) return null; var zu = R.stand(HL.T.t, z.sys, k.p), ab = V.len(V.sub(V.mal(k.n, -k.d), zu.v)); X.ringAb = ab; return ab < .05 + 1e-4 * k.d ? zu : null; }
/* was das Ringbild in glsl.js dazu braucht (uNa: nahe am Schiff weicht das glatte Bild den Brocken; uDa, uDb: Daphnis und die Keeler-Lücke) */
X.weltU = function (u, z, k, ax, f) {
  var zu = ringZu(z, k); if (!zu) { gl.uniform4f(u.uNa, 0, 0, 0, 0); gl.uniform4f(u.uDa, 1, 0, 1, 0); return; }
  var R = HL.ring, a = H.inKo(ax, zu.dD, f), l = Math.hypot(a[0], a[2]), b = H.inKo(ax, V.dreh(zu.dD, zu.auf, zu.pro * 1e-3), f), d = H.inKo(ax, zu.d, f), ta = H.inKo(ax, zu.tau, f), m = ringMass(zu);
  gl.uniform4f(u.uNa, 1, zu.R * 1000, m.x, m.w); gl.uniform4f(u.uNb, d[0], d[2], ta[0], ta[2]); gl.uniform4f(u.uNc, m.kap, zu.pro, (R.rT + zu.rho) * 1000, 0);
  gl.uniform4f(u.uDa, a[0] / l, a[2] / l, b[2] * a[0] - b[0] * a[2] > 0 ? 1 : -1, 1); gl.uniform4f(u.uDb, R.rD, R.rD / zu.R, zu.R, zu.tanB);
};
/* Ort des Schiffs in den mitscherenden Maßen der Brocken, Meter: nach außen und entlang der Bahn */
function ringMass(zu) { var kap = zu.pro * 1.5 * HL.ring.om * zu.t, x = zu.rho * 1000; return { kap: kap, x: x, w: zu.s * 1000 + kap * x }; }
function achsenM(u, z, x, y, w) { var m = []; [z.X, z.Y, z.Z].forEach(function (c) { m.push(V.dot(x, c), V.dot(y, c), V.dot(w, c)); }); gl.uniformMatrix3fv(u, false, m); }
function saturnschein(sl) { return [sl[0] * .016, sl[1] * .014, sl[2] * .0105]; }
function daphnisBild(z, zu, sl) {
  var rel = V.sub(zu.v, zu.pD), dist = V.len(rel), gr = 4.3 / dist / B.px; if (gr < 1.5 || dist < 6) return;
  /* flach über den Ringen läge Ringstoff vor dem Mond: dort wird er nicht gezeichnet */
  var st = Math.min(1, (gr - 1.5) / 3) * Math.min(1, Math.max(0, (Math.abs(V.dot(rel, zu.auf)) / dist - .16) / .1)); if (st <= 0) return;
  var q = H.kasten(z, V.mal(rel, -1 / dist), Math.asin(Math.min(1, 5.6 / dist))); if (!q) return; var u = H.nimm('daphnis'), tD = V.kreuz(zu.auf, zu.dD);
  H.himmelU(u, z); gl.uniform4fv(u.uK, q.k); achsenM(u.uM, z, zu.dD, zu.auf, tD); gl.uniform3f(u.uO, V.dot(rel, zu.dD), V.dot(rel, zu.auf), V.dot(rel, tD)); gl.uniform3f(u.uS, V.dot(zu.so, zu.dD), V.dot(zu.so, zu.auf), V.dot(zu.so, tD));
  gl.uniform3fv(u.uSl, sl); gl.uniform3fv(u.uSa, saturnschein(sl)); gl.uniform1f(u.uPx, B.px); gl.uniform1f(u.uBel, z.belW); gl.uniform1f(u.uSt, st); H.rechteck();
}
function brockenBild(z, k, zu, sl) {
  if (Math.abs(zu.h) > 1.5 || !k.v.r) return; var R = HL.ring, u = H.nimm('brocken'), m = ringMass(zu), ix = Math.floor(m.x / 16), iw = Math.floor(m.w / 16), ro = [];
  H.himmelU(u, z); gl.uniform4f(u.uK, -1, -1, 1, 1); achsenM(u.uM, z, zu.d, zu.auf, zu.tau); gl.uniform3f(u.uS, V.dot(zu.so, zu.d), V.dot(zu.so, zu.auf), V.dot(zu.so, zu.tau)); gl.uniform3fv(u.uSl, sl); gl.uniform3fv(u.uSa, saturnschein(sl));
  gl.uniform1f(u.uPx, B.px); gl.uniform1f(u.uHc, zu.h * 1000); gl.uniform1f(u.uKap, m.kap); gl.uniform1f(u.uBel, z.belW); gl.uniform1f(u.uSch, 1); gl.uniform1f(u.uPro, zu.pro); gl.uniform1f(u.uTauR, k.p.ring.dicht * 3.2); gl.uniform2i(u.uCi, ix, iw); gl.uniform2f(u.uCf, m.x - ix * 16, m.w - iw * 16);
  zu.gasse.forEach(function (p) { ro.push(p[0] - ix * 16, p[1], p[2] - iw * 16, 1.9); }); gl.uniform4fv(u['uRo[0]'], ro);
  H.bind(2, gl.TEXTURE_2D, k.v.r, u.uRing); gl.uniform1f(u.uRu, ((R.rT + zu.rho) / zu.R - k.p.ring.i) / (k.p.ring.a - k.p.ring.i)); H.rechteck();
}
/* nach Enceladus selbst; ax = seine Achsen, so wie weltdraw sie benutzt */
X.nachWelt = function (z, k, ax, sl) {
  if (k.p.key === 'sol:5') { var zu = ringZu(z, k); if (zu) { daphnisBild(z, zu, sl); brockenBild(z, k, zu, sl); } return; }
  if (k.p.key !== 'sol:5m0') return; var p = k.p, rpx = p.R / k.d / B.px; if (!(rpx > 12)) return; var ang = k.d > p.R * 3.3 ? Math.asin(p.R * 3.2 / k.d) : 3, q = H.kasten(z, k.n, ang); if (!q) return; var u = H.nimm('fontaene'); H.himmelU(u, z); gl.uniform4fv(u.uK, q.k); H.setzM(u.uM, z, ax, 0);
  gl.uniform3fv(u.uO, V.mal(H.inKo(ax, k.n, 0), -k.d / p.R)); gl.uniform3fv(u.uS, V.norm(H.inKo(ax, V.mal(p.pos, -1), 0))); gl.uniform3fv(u.uSl, sl); gl.uniform1f(u.uPx, B.px); gl.uniform1f(u.uZeit, HL.T.sek || 0); gl.uniform1f(u.uSt, X.fst || 12 * Math.min(1, (rpx - 12) / 40)); H.rechteck();
};
/* Bahnen und Sterne nahe Sagittarius A*. Alles in Kamerarichtungen gerechnet und als Band ins Bild gelegt */
var nv = 0;
function setze(x, y, a, b, f, w) { if (nv >= 14000) return; var i = nv++ * 8; pd[i] = x; pd[i + 1] = y; pd[i + 2] = a; pd[i + 3] = b; pd[i + 4] = f[0]; pd[i + 5] = f[1]; pd[i + 6] = f[2]; pd[i + 7] = w; }
X.vorKoerper = function (z) {
  if (!z.sys || !z.sys.highlight) return; var S = HL.s2(), T = S.T; nv = 0; var m = V.mal(K.weg(z.ort, z.sys.stern.ort), K.LJ), tx = B.tan[0], ty = B.tan[1], hb = B.w / 2, hh = B.h / 2, dk = Math.max(1, B.h / 1080);
  function bild(v) { var r = V.add(m, v), d = V.dot(r, z.Z); if (d > -1e-6 * V.len(r)) return null; var x = V.dot(r, z.X) / -d / tx, y = V.dot(r, z.Y) / -d / ty; return Math.abs(x) > 3 || Math.abs(y) > 3 ? null : [x, y]; }
  function punkt(c, g, f) { [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]].forEach(function (e) { setze(c[0] + e[0] * g / hb, c[1] + e[1] * g / hh, e[0], 1, f, e[1]); }); }
  if (!T.nah) S.bahnen.forEach(function (b, nr) {
    var haupt = nr === 0, E1 = HL.kepler(b, T.wann).E, n = haupt ? 420 : 150, lang = haupt ? 6.2 : 2.6, f = haupt ? [1.25, .92, .50] : [.40, .60, .62], alt = null, altn = null, i;
    for (i = 0; i <= n; i++) {
      var x = i / n, c = bild(HL.beiE(b, E1 - lang * x * x * (.6 + .4 * x)).v); if (!c) { alt = null; continue; }
      var st = haupt ? .17 + 1.1 * Math.pow(1 - x, 2.2) : .30 * Math.pow(1 - x, 1.7), br = (haupt ? 1.5 + 2.4 * Math.pow(1 - x, 3) : 1.4) * dk;
      if (alt) { var dx = (c[0] - alt.c[0]) * hb, dy = (c[1] - alt.c[1]) * hh, l = Math.hypot(dx, dy); if (l < .35 && i < n) continue; var nx = -dy / (l || 1), ny = dx / (l || 1); if (!altn) altn = [nx, ny]; var P = [alt.c[0] + altn[0] * alt.br / hb, alt.c[1] + altn[1] * alt.br / hh], Q = [alt.c[0] - altn[0] * alt.br / hb, alt.c[1] - altn[1] * alt.br / hh], R = [c[0] + nx * br / hb, c[1] + ny * br / hh], S1 = [c[0] - nx * br / hb, c[1] - ny * br / hh];
        setze(P[0], P[1], 1, 0, f, alt.st); setze(Q[0], Q[1], -1, 0, f, alt.st); setze(R[0], R[1], 1, 0, f, st); setze(Q[0], Q[1], -1, 0, f, alt.st); setze(S1[0], S1[1], -1, 0, f, st); setze(R[0], R[1], 1, 0, f, st); altn = [nx, ny]; }
      alt = { c: c, st: st, br: br };
    }
    var h = bild(HL.beiE(b, E1).v); if (h) punkt(h, (haupt ? 30 : 13) * dk, haupt ? [1.5, 1.62, 1.9] : [.55, .62, .74]);
  });
  if (!nv) return; var u = H.nimm('band'); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(pa); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pd, 0, nv * 8); gl.drawArrays(gl.TRIANGLES, 0, nv);
};
/* S2 als Kugel beim Mitflug */
X.stern = function (z) { if (!z.sys || !z.sys.highlight) return null; var S = HL.s2(); if (!S.T.nah || !S.T.o) return null; var r = V.add(V.mal(K.weg(z.ort, z.sys.stern.ort), K.LJ), S.T.o), d = V.len(r); return { stern: true, d: d, n: V.mal(r, 1 / d), ang: Math.asin(Math.min(.9999, S.sys.d.R / d)), sy: S.sys }; };
X.riese = function (sy) { return sy.d.R > 60 * K.RSONNE && sy.stern.T < 5200; };
})(window);
