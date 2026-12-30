/* Universum · alle Schattierer. Reihenfolge und Zweck stehen in grafik.js */
(function (W) {
'use strict';
var U = W.U, G = U.glsl = {}, K = U.kern;
var KOPF = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n';
var RAUSCH = `
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h33(ivec3 p){return vec3(pcg(uvec3(p))>>8u)/16777216.;}
float gk(ivec3 i,vec3 f){return dot(h33(i)*2.-1.,f);}
float gn(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(gk(i,f),gk(i+ivec3(1,0,0),f-vec3(1,0,0)),u.x),mix(gk(i+ivec3(0,1,0),f-vec3(0,1,0)),gk(i+ivec3(1,1,0),f-vec3(1,1,0)),u.x),u.y),
            mix(mix(gk(i+ivec3(0,0,1),f-vec3(0,0,1)),gk(i+ivec3(1,0,1),f-vec3(1,0,1)),u.x),mix(gk(i+ivec3(0,1,1),f-vec3(0,1,1)),gk(i+ivec3(1,1,1),f-vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*gn(p);p=p*2.03+vec3(17.3,9.1,4.7);a*=.5;}return s;}
float grat(vec3 p,int o){float a=.5,s=0.,w=1.;for(int i=0;i<o;i++){float n=1.-abs(gn(p))*2.;n*=n;s+=a*n*w;w=clamp(n*1.4,0.,1.);p=p*2.07+vec3(5.2,13.7,8.3);a*=.5;}return s;}
vec3 gn3(vec3 p){return vec3(gn(p),gn(p+31.7),gn(p-57.3));}
vec3 dreh(vec3 v,vec3 k,float w){float c=cos(w),s=sin(w);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
`;
/* Farbtabelle heißer Körper und der verschobene Himmel */
var LICHT = `
uniform sampler2D uTab;
vec4 tab(float T){float x=(log(max(T,1.))-${K.LT0.toFixed(6)})/${K.LTS.toFixed(6)}*${(K.TN - 1).toFixed(1)};if(x<0.)return vec4(1.,.05,0.,-200.);x=min(x,${(K.TN - 1.001).toFixed(3)});int i=int(x);return mix(texelFetch(uTab,ivec2(i,0),0),texelFetch(uTab,ivec2(i+1,0),0),fract(x));}
uniform vec3 uE;uniform float uWg,uWarp;
/* gesehene Richtung -> wahre Richtung, D = Farbverschiebung; ungültig: D<=0 */
vec3 wahr(vec3 a,out float D){float c=dot(a,uE);
 if(uWarp>0.){float q=1.-uWarp*uWarp*(1.-c*c);if(q<=0.||(uWarp>1.&&c<=0.)){D=0.;return a;}float s=uWarp*c+sqrt(q);vec3 n=a*s-uE*uWarp;D=1.+uWarp*dot(n,uE);return n;}
 float g=sqrt(1.+uWg*uWg);D=1./(g-uWg*c);/* D=1/(g(1-b c')) */ return normalize(a*D+uE*((g-1.)*c-uWg)*D);}
`;
/* Saturns Ringe aus der Nähe, gemeinsam für das glatte Ringbild (G.welt) und die Eisbrocken (highlightglsl.js): wie dicht der Ringstoff an einem Ort liegt, um 1 herum.
   p in Metern (nach außen, entlang der Bahn), fp = Breite eines Bildpunkts dort: was feiner wäre als das Bild, bleibt glatt, damit nichts flimmert.
   Schräge Verdichtungen von rund 60 m Abstand, die die eigene Schwere zieht (gemessen: Abstand rund 60 m; Schräglage hier 22 Grad, nicht nachgeprüft), dazu Bahnen von einigen hundert Metern (gemalt) */
var RINGNAH = `
float rdicht(vec2 p,float pro,float fp){float d=1.,k=clamp(1.5-fp/700.,0.,1.);if(k>0.){d+=.40*gn(vec3(p.x/1100.,2.,5.))*k+.30*gn(vec3(p.x/260.,7.,5.))*clamp(1.5-fp/170.,0.,1.);
 k=clamp(1.5-fp/20.,0.,1.);if(k>0.){float w=p.y*pro;vec2 q=vec2(p.x*.927+w*.375,w*.927-p.x*.375);d*=mix(1.,mix(.14,1.,smoothstep(-.5,.5,gn(vec3(q.x/30.,q.y/150.,3.7))+.4*gn(vec3(q.x/11.,q.y/45.,9.1))))/.57,k);}}return d;}
`;
var LINSE = U.wglsl.LINSE; G.teile = { KOPF: KOPF, RAUSCH: RAUSCH, LICHT: LICHT, RINGNAH: RINGNAH };
G.voll = KOPF + `out vec2 vP;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vP=p*2.-1.;gl_Position=vec4(vP,0.,1.);}`;

/* ---------- Gestalt einer Galaxie: dieselben Regeln für den Himmel von innen (milch) und das Bild von außen (galaxie) ---------- */
var GALAXIE = `
uniform vec4 uArm,uArt;uniform vec3 uGs;
/* Abstand von der Mitte; kleine unordentliche Galaxien sind verzogen */
float rad(vec3 p){vec2 q=p.xz;if(uArt.x>0.){q.y*=1.+.35*uArt.x;q+=uArt.x*vec2(3600.*sin(q.y/11000.+1.)+900.*sin(q.x/5200.+uGs.x),3100.*sin(q.x/9500.+2.)+800.*sin(q.y/4700.));}return length(q);}
float arme(vec3 p,float R){float ph=atan(p.z,p.x),lr=log(max(R,900.)/3000.)/uArm.x;
 float arm=pow(.5+.5*cos(2.*(ph+lr)),2.5)*.7+pow(.5+.5*cos(4.*(ph+lr)+1.1),3.)*.4;arm*=smoothstep(3000.,9000.,R)*uArm.y;if(uArm.w>0.)arm=arm*.75+uArm.w*.9*exp(-pow((R-21500.)/2300.,2.));return arm;}
float ball(vec3 p){float bu=length(vec3(p.x*.93,p.y*1.55,p.z*1.05));return (5.*exp(-bu/1500.)+26.*exp(-bu/420.))*uArm.z;}
`;
/* aus Lichtmengen (alte Sterne, junge Sterne, Wasserstoff, Staub) wird Farbe; D = Farbverschiebung */
var FARBE = `
vec3 farbe(vec4 g,float D){vec4 w0=tab(4300.*D),k0=tab(9000.*D);float lw=w0.a-(${K.licht(4300).l2.toFixed(4)}),lk=k0.a-(${K.licht(9000).l2.toFixed(4)});lw*=lw>0.?.20:.27;lk*=lk>0.?.20:.27;
 vec3 f=w0.rgb*g.x*exp2(clamp(lw,-60.,14.))+k0.rgb*g.y*.62*exp2(clamp(lk,-60.,14.))+vec3(1.,.22,.3)*g.z*.10*exp(-8.*abs(D-1.));
 f*=mix(vec3(1.),vec3(1.05,.86,.68),clamp(g.a*.35,0.,1.));if(uWarp>0.){float r=smoothstep(.0,.85,D/(1.+uWarp));f*=r*r*1.5;}return f;}
`;
/* ---------- Himmel im Inneren einer Galaxie in einen Würfel rechnen. uLeer: nur die fernen Flecken ---------- */
G.milch = KOPF + RAUSCH + GALAXIE + `
in vec2 vP;out vec4 o;uniform int uFl,uLeer;uniform vec3 uOrt;uniform mat3 uG;
vec3 ri(vec2 q){return normalize(uFl==0?vec3(1,-q.y,-q.x):uFl==1?vec3(-1,-q.y,q.x):uFl==2?vec3(q.x,1,q.y):uFl==3?vec3(q.x,-1,-q.y):uFl==4?vec3(q.x,-q.y,1):vec3(-q.x,-q.y,-1));}
void main(){vec3 d=ri(vP),dg=uG*d;float warm=0.,kalt=0.,rosa=0.,tau=0.;if(uLeer==0){
 float t0=30.,t=t0;const int N=110;float k=pow(90000./t0,1./float(N));
 for(int i=0;i<N;i++){float t1=t*k,dt=t1-t,m=(t+t1)*.5;vec3 p=uOrt+dg*m;float R=rad(p),y=abs(p.y);
  float sch=exp(-R/8800.);
  if(y<9000.&&R<60000.){
   float arm=arme(p,R);
   vec3 q=p/1000.+uGs;
   float wl=gn(q*.55)*.9+gn(q*1.7+9.)*.55;
   float alt=sch*exp(-y/950.)*1.0+ .55*sch*exp(-y/330.);
   float jung=sch*exp(-y/230.)*(.18+arm*1.5)*max(0.,1.+1.5*wl);
   float bulge=ball(p);
   /* Staub: Fäden und Wolken dicht an der Ebene */
   float e=exp(-pow(y/230.,1.2))*exp(-R/11000.)*smoothstep(1500.,5200.,R+600.)*1.25*uArt.y;
   float st=0.;
   if(e>.004){float f=gn(q*1.1+3.)*.8+gn(q*vec3(2.7,3.4,2.7))*.6+gn(q*vec3(6.5,8.,6.5))*.42;if(m<9000.)f+=gn(q*vec3(16.,19.,16.))*.3+gn(q*vec3(41.,46.,41.))*.2*smoothstep(4000.,600.,m);
     st=e*pow(max(0.,.32+f*1.35+arm*.22),1.9)*7.;}
   float hii=smoothstep(.52,.8,gn(q*2.9+40.)*1.5+arm*.28)*exp(-y/110.)*sch*6.*uArt.z;
   float a=exp(-tau);
   warm+=(alt+bulge)*a*dt;kalt+=jung*a*dt;rosa+=hii*a*dt;
   tau+=st*dt*4.6e-4;
  } t=t1;}}
 /* unaufgelöste Sterne: Körnung statt Nebel */
 float korn=0.;vec3 g=d*420.;for(int j=0;j<2;j++){ivec3 c=ivec3(floor(g));vec3 h=h33(c),f=fract(g)-.5-(h-.5)*.6;korn+=pow(h.x,9.)*exp(-dot(f,f)*9.)*4.2;g=dreh(d,normalize(vec3(1,2,3)),.7)*250.;}
 /* im Gedränge der Mitte fließen die Punkte zusammen */float ruh=1.;if(uLeer==0){ruh=1./(1.+.12*ball(uOrt));korn*=ruh;}float mott=.87+(.5*fbm(d*46.,4)-.25)*max(ruh,.3)+korn*.9;
 float s=1./26000.;vec3 e=vec3(warm,kalt,rosa)*s;e.xy*=max(.15,mott);{float l=e.x+e.y;e.xy*=clamp(pow(l/.30,.75),.12,2.6)*1.5;}
 /* ferne Galaxien: winzige matte Flecken fernab der Ebene */
 float fern=0.;vec3 q=d*17.;ivec3 c=ivec3(floor(q));vec3 h=h33(c+77);if(h.x>.80){vec3 z=normalize(vec3(c)+.5+(h33(c+5)-.5)*.5),v=d-z*dot(d,z);vec3 ax=normalize(h33(c+9)-.5);float l1=dot(v,ax);float r=length(v-ax*l1*(.35+.6*h.y))/(.0016+.0035*h.z*h.z);fern=exp(-r*1.9)*(.15+.5*h.y)*step(0.,dot(d,z));}
 e.x+=fern*.018*exp(-tau*1.5);
 o=vec4(e,tau);}`;

/* ---------- Hintergrund ---------- */
G.grund = KOPF + LICHT + LINSE + FARBE + `
in vec2 vP;out vec4 o;uniform samplerCube uA,uB;uniform float uMix,uHell;uniform mat3 uKam;uniform vec2 uTan;
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;
 vec3 n=wahr(a,D);if(D<=0.){o=vec4(0,0,0,1);return;}vec4 g;float rand=1.;
 if(uLoch.w>0.){vec3 q;float w=winkelL(n,q),f=fwidth(w);rand=clamp((w-uLoch.w)/f+.5,0.,1.);if(rand<=0.){o=vec4(0,0,0,1);return;}
  /* dicht am Dunkel drängt sich der ganze Himmel auf wenige Punkte: dort mitteln statt flimmern */
  vec2 e=blickL(w),e2=blickL(w+f*.5);D*=e.y;g=vec4(0.);int k=abs(e2.x-e.x)>.004?7:1;for(int i=0;i<k;i++){float x=k>1?blickL(max(w+f*((float(i)+.5)/float(k)-.5),uLoch.w+1e-7)).x:e.x;vec3 m=uKam*(uLoch.xyz*cos(x)+q*sin(x));g+=mix(textureLod(uA,m,0.),textureLod(uB,m,0.),uMix);}g/=float(k);/* der haarfeine dritte Umlauf bleibt weg, sonst stünde ein Strich um das Dunkel */g*=smoothstep(-3.6,-2.9,e.x);}
 else{vec3 m=uKam*n;g=mix(texture(uA,m),texture(uB,m),uMix);}
 o=vec4(farbe(g,D)*uHell*rand,1.);}`;

/* ---------- Eine Galaxie als Ganzes ----------
   galkarte: Arme, Staub und Sternwiegen einmal von oben in ein Bild gerechnet (Wurzelwerte). galaxie: Lichtweg hindurch, für jedes Bild neu, darum stetig bei jedem Tempo. */
G.galkarte = KOPF + RAUSCH + GALAXIE + `
in vec2 vP;out vec4 o;void main(){vec3 p=vec3(vP.x,0.,vP.y)*60000.;float R=rad(p),arm=arme(p,R);vec3 q=p/1000.+uGs;
 float wl=gn(q*.55)*.9+gn(q*1.7+9.)*.55,f=gn(q*1.1+3.)*.8+gn(q*2.7)*.6+gn(q*6.5)*.42+gn(q*16.)*.3,k=1.+.8*gn(q*4.3+5.)+.7*gn(q*9.7);
 o=sqrt(clamp(vec4((1.+.5*wl)*mix(1.,k,.5)/2.,(.18+arm*1.5)*max(0.,1.+1.5*wl)*k*k/6.,smoothstep(.52,.8,gn(q*2.9+40.)*1.5+arm*.28),pow(max(0.,.32+f*1.35+arm*.22),1.9)*7./24.),0.,1.));}`;
G.galaxie = KOPF + LICHT + LINSE + GALAXIE + FARBE + `
in vec2 vP;out vec4 o;uniform sampler2D uKarte;uniform samplerCube uA,uB;uniform mat3 uKam,uG;uniform vec3 uO;uniform vec2 uTan;uniform float uHell,uPx,uDa,uAuf,uMix,uRuh;
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 n=wahr(a,D);o=vec4(0.);if(D<=0.)return;
 if(uLoch.w>0.){vec3 q;float w=winkelL(n,q);if(w<=uLoch.w)return;vec2 e=blickL(w);n=uLoch.xyz*cos(e.x)+q*sin(e.x);D*=e.y;}
 vec3 m=uKam*n,d=uG*m;float tc=-dot(uO,d);vec3 c=uO+d*tc; /* von der Stelle nächst der Mitte aus rechnen, sonst reicht die Genauigkeit über Millionen Lichtjahre nicht */
 float A=max(1e-7,dot(d.xz,d.xz)),b=dot(c.xz,d.xz),h=b*b-A*(dot(c.xz,c.xz)-3.6e9);if(h<=0.)return;h=sqrt(h);
 float dy=abs(d.y)<1e-6?1e-6:d.y,y0=(-9000.-c.y)/dy,y1=(9000.-c.y)/dy,s=max(max((-b-h)/A,min(y0,y1)),30.-tc),s1=min((-b+h)/A,max(y0,y1));if(s1<=s)return;
 float aus=clamp((uAuf-1.)/3.,0.,1.),ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),warm=0.,kalt=0.,rosa=0.,tau=0.;const int N=84;
 for(int i=0;i<N;i++){float t=s+tc,yy=abs(c.y+d.y*s);float dt=min(min((yy*.26+42.)/abs(dy),length(c+d*s)*.2+110.),t*.10+22.);dt=max(dt,(s1-s)/float(N-i)*.55);if(i==N-1)dt=s1-s;dt=min(dt,s1-s);
  vec3 p=c+d*(s+dt*(.25+.5*ig));s+=dt;float R=rad(p),y=abs(p.y),sch=exp(-R/8800.)*smoothstep(60000.,42000.,R);
  /* im schnellen Flug gröber: sonst pochte das Licht mit jeder Staubwolke, durch die es geht */float fuss=max(max((t+dt)*uPx,dt*.12),uRuh)/120000.*float(textureSize(uKarte,0).x);vec4 k=textureLod(uKarte,p.xz/120000.+.5,log2(max(1.,fuss)));k*=k;
  float st=k.w*24.*exp(-pow(y/230.,1.2))*exp(-R/11000.)*smoothstep(1500.,5200.,R+600.)*1.25*uArt.y,l=exp(-tau)*dt;
  warm+=(sch*(exp(-y/950.)+.55*exp(-y/330.))*k.x*2.*mix(1.,.42,aus)+ball(p)*mix(1.,.5,aus))*l;kalt+=sch*exp(-y/230.)*k.y*6.*l;rosa+=k.z*exp(-y/110.)*sch*6.*uArt.z*l;tau+=st*dt*4.6e-4*mix(1.,2.1,aus);if(s>=s1-1.||tau>9.)break;}
 vec3 e=vec3(warm,kalt,rosa)/26000.;e.xy*=.66;/* im Bild von außen treten die jungen Sterne der Arme hervor, wie auf langen Aufnahmen */e*=mix(vec3(1.),vec3(1.3,4.4,2.9),aus);float l=e.x+e.y;
 /* uAuf: von außen, weit weg vom hellen Band, hat sich das Auge an das Dunkel gewöhnt */
 /* fremde Galaxien am Nachthimmel etwas kräftiger, sonst gingen sie zwischen den Sternen unter */float nacht=1.+1.4*smoothstep(6e4,1.1e5,length(uO))*(1.-aus);e*=uAuf*nacht;l*=uAuf*nacht;e.xy*=clamp(pow(l/.30,mix(.75,.12,aus)),.12,2.6)*1.5;e/=1.+max(0.,uAuf-1.)*.22*l;
 float vor=mix(textureLod(uA,m,0.).a,textureLod(uB,m,0.).a,uMix);
 o=vec4(farbe(vec4(e,tau),D)*uHell*exp(-vor*1.5),1.-exp(-tau*1.2))*uDa;}`;

/* ---------- Sterne als Punkte ---------- */
var PUNKT = LINSE + `
uniform int uBildNr;uniform mat3 uKamT;uniform vec2 uTan;uniform float uFluss,uDpr,uPix,uStaf;out vec3 vF;out float vG,vR;
vec3 seh(vec3 n,out float D){float c=dot(n,uE);if(uWarp>0.){D=1.+uWarp*c;return normalize(n+uE*uWarp);}float g=sqrt(1.+uWg*uWg);D=g+uWg*c;return (n+uE*(uWg+(g-1.)*c))/D;}
vec2 ort2;
void setze(vec3 rel,float d,float T,float L,float blend){
 vec3 n=uKamT*(rel/d);float D,DL=1.,mu=1.;
 gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=1.;vF=vec3(0.);vG=1.;vR=1.;
 /* am Loch hat jeder Stern zwei Bilder, eins auf jeder Seite */
 if(uLoch.w>0.){vec3 q;float be=winkelL(n,q);vec4 t=lz(pow(be/3.14159265,1./3.),1);if(uBildNr==1){t.xy=t.zw;q=-q;}mu=clamp(abs(sin(t.x)*t.y)/max(sin(be),1e-4),0.,14.);if(uBildNr==1){mu=min(mu,2.)*smoothstep(.0,.02,(t.x-uLoch.w)/max(.1,uLoch.w));if(mu<.0015)return;}n=uLoch.xyz*cos(t.x)+q*sin(t.x);DL=blickL(t.x).y;}else if(uBildNr==1)return;
 vec3 a=seh(n,D);if(D<=0.)return;
 if(a.z>-1e-3)return;vec2 p=a.xy/(-a.z)/uTan;if(any(greaterThan(abs(p),vec2(1.06))))return;
 vec4 t=tab(D*DL*T);float l=t.a-tab(T).a;if(l<-60.)return;
 /* Das Fenster dämpft: Ort und Farbe sind wahr, die Helligkeit ist zusammengeschoben, sonst wäre vorn nur Gleißen und am Rand nichts */
 l*=l>0.?.80:.33;float Dm=max(D,.45);
 float F=L*1063.8/(d*d)*exp2(l)/(Dm*Dm)*pow(max(D,1.),-.55)*uFluss*blend*mu; /* 1 = Größe 4,83 bei uFluss 1 */
 if(uWarp>0.){float r=smoothstep(.0,.85,D/(1.+uWarp));F*=r*r;}
 /* Staffelung: wenige helle, viele kaum sichtbare */
 F*=pow(clamp(F/3.6,.002,3.),.55*max(uStaf,1.15*(1.-1./max(1.,DL))));
 if(F<.012)return;
 /* sehr helle Sterne: Helligkeit wächst gedämpft, der Kern etwas breiter */
 float E=F<6.?F:6.*pow(F/6.,.62);
 vR=uDpr*(.62+.23*log2(1.+E*.35));vG=clamp(vR*7.,4.,64.);gl_PointSize=vG;
 vec3 f=pow(t.rgb,vec3(mix(.85,1.5,uStaf)));f/=dot(f,vec3(.2126,.7152,.0722));
 vF=f*E*.62/(vR*vR)*uDpr*uDpr;gl_Position=vec4(p,0.,1.);ort2=p;}`;
G.sternV = KOPF + LICHT + PUNKT + `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aB;layout(location=2) in vec2 aL;uniform vec3 uSz,uSf;uniform float uN,uZ,uWeit;
void main(){if(aL.y<=0.){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=1.;return;}float h=(uN-1.)*.5;vec3 r=(mod(aP-uSz+h+uN,uN)-h+(aB-uSf))*uZ;float d=length(r);setze(r,max(d,1e-6),aL.x,aL.y,smoothstep(uWeit,uWeit*.8,d));}`;
/* nahe Sterne als kurze Spur: so weit wandern sie in 1/6 Sekunde am Schirm wirklich */
G.spurV = KOPF + LICHT + PUNKT + `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aB;layout(location=2) in vec2 aL;uniform vec3 uSz,uSf,uWeg;uniform vec2 uBild;uniform float uN,uZ,uWeit;out vec2 vQ;out float vL;
void main(){vQ=vec2(0.);vL=0.;gl_Position=vec4(9.,9.,9.,1.);if(aL.y<=0.)return;float h=(uN-1.)*.5;vec3 r=(mod(aP-uSz+h+uN,uN)-h+(aB-uSf))*uZ;float d=length(r);if(d>uWeit)return;setze(r,max(d,1e-6),aL.x,aL.y,smoothstep(uWeit,uWeit*.8,d));if(vF==vec3(0.))return;
 float D;vec3 z=r+uWeg,a=seh(uKamT*normalize(z),D);vec2 p0=ort2*uBild*.5,s=vec2(0.);if(D>0.&&a.z<-.02)s=a.xy/(-a.z)/uTan*uBild*.5-p0;float l=length(s);if(l>uBild.y*.5){s*=uBild.y*.5/l;l=uBild.y*.5;}
 vec2 t=l>.01?s/l:vec2(1.,0.),n=vec2(-t.y,t.x);vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);float g=vG*.5;vQ=vec2(mix(-g,l+g,k.x),mix(-g,g,k.y));vL=l;vR*=mix(1.,.62,min(1.,l/60.));vF*=pow(1.+l/(2.2*vR),-.5);gl_Position=vec4((p0+t*vQ.x+n*vQ.y)/uBild*2.,0.,1.);}`;
G.spurF = KOPF + `in vec3 vF;in float vG,vR,vL;in vec2 vQ;out vec4 o;void main(){float x=clamp(vQ.x,0.,vL);vec2 q=vec2(vQ.x-x,vQ.y);float r2=dot(q,q)/(vR*vR),z=vL>1.?pow(1.-.97*x/vL,1.4):1.;float k=exp(-r2*.9)+.016/(1.+r2*.55)*max(0.,1.-r2*4./(vG*vG/(vR*vR)));o=vec4(vF*k*z,0.);}`;
G.einzelV = KOPF + LICHT + PUNKT + `
layout(location=0) in vec4 aP;layout(location=1) in vec2 aL;void main(){if(aL.y<=0.){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=1.;return;}setze(aP.xyz,aP.w,aL.x,aL.y,1.);}`;
G.sternF = KOPF + `in vec3 vF;in float vG,vR;out vec4 o;void main(){vec2 q=(gl_PointCoord-.5)*vG;float r2=dot(q,q)/(vR*vR);float k=exp(-r2*.9)+.016/(1.+r2*.55)*max(0.,1.-r2*4./(vG*vG/(vR*vR)));o=vec4(vF*k,0.);}`;

/* ---------- Oberfläche einer Welt in zwei Würfel rechnen ---------- */
G.back = KOPF + RAUSCH + `
in vec2 vP;layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;
uniform int uFl,uArt;uniform vec3 uSaat,uF0,uF1,uF2,uF3;uniform vec4 uZ0,uZ1;uniform float uMeer,uEis,uAuge,uWolken,uEps,uIo;uniform sampler2D uKarte;
vec3 ri(vec2 q){return normalize(uFl==0?vec3(1,-q.y,-q.x):uFl==1?vec3(-1,-q.y,q.x):uFl==2?vec3(q.x,1,q.y):uFl==3?vec3(q.x,-1,-q.y):uFl==4?vec3(q.x,-q.y,1):vec3(-q.x,-q.y,-1));}
/* Eisschollen: Zellen mit Rissen dazwischen; je offener das Meer, desto weniger bleiben */
float scholle(vec3 p,float f,float an){vec3 q=p*f+uSaat;q+=gn3(q*.9)*.35+gn3(q*3.1)*.10;ivec3 c=ivec3(floor(q));vec3 r0=fract(q);float a=9.,b=9.,k=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ivec3 g=ivec3(x,y,z);vec3 h=h33(c+g);vec3 r=vec3(g)+h-r0;float d=dot(r,r);if(d<a){b=a;a=d;k=h.y;}else if(d<b)b=d;}float w=mix(.30,.015,an);return step(k,an*1.02)*smoothstep(w,w+.05,sqrt(b)-sqrt(a));}
/* Krater: jeder ganz in seiner Zelle, mehrere Größen, verdrehte Gitter */
float krater(vec3 p,float f0,int n,float dicht){float s=0.;float a=1.;for(int i=0;i<n;i++){for(int k=0;k<2;k++){vec3 q=dreh(p,normalize(vec3(1.+float(i),2.-float(k)*3.,.7)),1.3*float(i)+2.1*float(k))*f0+uSaat+float(i*7+k*3);ivec3 c=ivec3(floor(q));vec3 h=h33(c);if(h.x<dicht){float r=.12+.24*h.y*h.y;vec3 m=vec3(.5)+(h33(c+91)-.5)*(1.-2.*r*1.35);float d=length(fract(q)-m)/r;if(d<1.35){float b=d<1.?(d*d-1.)*.85+.12*smoothstep(.25,0.,d)*step(.2,h.y):0.;b+=.36*exp(-pow((d-1.)/.13,2.));s+=b*a*r*3.*smoothstep(1.35,1.15,d);}}}f0*=2.15;a*=.52;}return s;}
float erde(vec3 p){vec3 q=normalize(p+gn3(p*9.)*.022+gn3(p*27.)*.009+gn3(p*80.)*.004);vec2 uv=vec2(atan(-q.z,q.x)/6.2831853+.5,.5-asin(clamp(q.y,-1.,1.))/3.14159265);return textureLod(uKarte,uv,0.).r-.5;}
uniform int uEcht;uniform sampler2D uKh,uKl,uKw;
/* echte Karten (karten.js): uEcht 1 Erde, 2 Mond. Höhe weich zwischen den Punkten, sonst stünden Facetten im Streiflicht */
vec2 uvk(vec3 q){return vec2(atan(-q.z,q.x)/6.2831853+.5,.5-asin(clamp(q.y,-1.,1.))/3.14159265);}
vec2 kh(vec3 q){vec2 g=vec2(textureSize(uKh,0)),x=uvk(q)*g-.5,f=fract(x);x-=f;vec2 f2=f*f,f3=f2*f,w0=1.-3.*f+3.*f2-f3,w1=4.-6.*f2+3.*f3,w3=f3,w2=6.-w0-w1-w3,s0=w0+w1,s1=w2+w3,a=(x-.5+w1/s0)/g,b=(x+1.5+w3/s1)/g;s0/=6.;s1/=6.;
 return (textureLod(uKh,a,0.).xy*s0.x+textureLod(uKh,vec2(b.x,a.y),0.).xy*s1.x)*s0.y+(textureLod(uKh,vec2(a.x,b.y),0.).xy*s0.x+textureLod(uKh,b,0.).xy*s1.x)*s1.y;}
float bik(sampler2D t,vec2 u){vec2 g=vec2(textureSize(t,0)),x=u*g-.5,f=fract(x);x-=f;vec2 f2=f*f,f3=f2*f,w0=1.-3.*f+3.*f2-f3,w1=4.-6.*f2+3.*f3,w3=f3,w2=6.-w0-w1-w3,s0=w0+w1,s1=w2+w3,a=(x-.5+w1/s0)/g,b=(x+1.5+w3/s1)/g;s0/=6.;s1/=6.;
 return (textureLod(t,a,0.).r*s0.x+textureLod(t,vec2(b.x,a.y),0.).r*s1.x)*s0.y+(textureLod(t,vec2(a.x,b.y),0.).r*s0.x+textureLod(t,b,0.).r*s1.x)*s1.y;}
float klod(sampler2D t,vec3 q){return max(0.,log2(uEps*1.05/6.2831853*float(textureSize(t,0).x)/sqrt(max(.03,1.-q.y*q.y))));}
float hoehe(vec3 p){vec3 s=p+uSaat;
 if(uEcht>0){vec2 k=kh(p);return uEcht==1?mix(max(k.x,0.)/2.55+.012,-.1,smoothstep(.3,.7,k.y)):k.x/3.2;}
 if(uArt==8){float e=erde(p);float g=grat(p*5.+3.,7);return e>0.?.02+e*.12+smoothstep(.02,.4,e)*pow(g,2.2)*.42:e*.5;}
 if(uArt==2){float fq=mix(.9,2.1,uZ0.x);vec3 w=s*fq+gn3(s*1.3)*mix(.25,.8,uZ0.y);float k=fbm(w,9);float g=grat(s*fq*2.6,8);k+=(g-.45)*.26*smoothstep(-.06,.12,k);if(uAuge>.5)k-=.42*smoothstep(.42,.80,p.x+.10*gn(p*3.+uSaat));return k*1.25-(uMeer-.6)*.75;}
 if(uArt==0){float k=fbm(s*1.7,8)*.45;k+=krater(p,2.2,6,mix(.35,.85,uZ0.x))*.42;k+=(grat(s*2.3+4.,6)-.4)*.22*uZ0.y;return k;}
 if(uArt==1){vec3 w=s*mix(1.1,2.2,uZ0.x)+gn3(s*2.1)*.45;float k=fbm(w,9)*1.1;float c=1.-smoothstep(0.,.05+.05*uZ0.z,abs(gn(w*1.25+7.)+.12*gn(w*5.)));k-=c*.32*uZ0.y*smoothstep(-.2,.2,k+.1);float t=k*7.;/* Stufen nur stellenweise und unregelmäßig, sonst sieht es nach Höhenlinien aus */k=mix(k,(floor(t)+smoothstep(.15,.85,fract(t)))/7.,.20*uZ0.w*smoothstep(-.05,.35,gn(s*2.7+31.)));
  /* Dünenfelder: klein, in Flecken, jedes in seiner Richtung */float df=smoothstep(.10,.40,gn(s*2.3+17.)+.35*gn(s*7.))*smoothstep(.02,-.16,k);if(df>0.){vec3 dr=normalize(vec3(1.,.25,.55)+1.3*gn3(s*1.1+9.));float du=sin((dot(p,dr)*46.+4.*gn(s*6.)+2.4*gn(s*15.))*mix(2.4,4.2,uZ1.x));k+=du*du*.0030*df;}k+=krater(p,3.1,4,.22*uZ1.y)*.26;return k;}
 if(uArt==3){vec3 w=s*mix(1.2,2.6,uZ0.x)+gn3(s*1.9)*.35;float k=fbm(w*1.6,8)*.3;float r=0.;float f=1.;for(int i=0;i<4;i++){float l=abs(gn(w*f*1.4+float(i)*11.)+.05*gn(w*f*9.));r+=(smoothstep(.05,.02,l)*.7-smoothstep(.02,.0,l)*1.1)*.24/f;f*=1.9;}k+=r*(.3+uZ0.y);k+=krater(p,3.3,4,.3*uZ0.z)*.22;return k*.24;}
 if(uArt==5){vec3 w=s*mix(1.4,2.6,uZ0.x)+gn3(s*2.4)*.4;float k=fbm(w,9);float c=1.-smoothstep(0.,.09,abs(gn(w*2.3+3.)+.25*gn(w*7.)));k=k*.9-c*.17;if(uIo>.5)k=fbm(w*1.4,8)*.16;return k;}
 return 0.;}
/* Wirbel: um einen Mittelpunkt mitdrehen */
vec3 wirbel(vec3 p,vec3 c,float r,float st){float d=length(p-c);return dreh(p,c,st*exp(-d*d/(r*r)));}
float wolke(vec3 p){if(uEcht==1){float lw=klod(uKw,p);vec3 pv=normalize(p+(gn3(p*70.+uSaat)*.0052+gn3(p*170.)*.0030+gn3(p*430.)*.0013)*smoothstep(1.5,.2,lw));/* die Wolkenkarte hat nur 20 km je Punkt: Ränder ausfransen, sonst stehen Klötze da */float c=smoothstep(.05,.92,lw<.6?bik(uKw,uvk(pv)):textureLod(uKw,uvk(p),lw).r),a=fbm(p*31.+uSaat,5),b=fbm(p*vec3(120.,150.,120.)+gn3(p*40.)*.8,5);return clamp(c+(a*.55+b*.45)*sqrt(c)*(1.25-c)-.03,0.,1.);}
 vec3 s=p+uSaat*1.7;vec3 q=p;for(int i=0;i<7;i++){vec3 h=h33(ivec3(i,3,int(uSaat.x*9.)));float la=mix(-1.05,1.05,h.x),lo=h.y*6.283;vec3 c=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));q=wirbel(q,c,mix(.10,.32,h.z),(c.y>0.?1.:-1.)*mix(1.2,3.2,h.z));}
 vec3 w=q*vec3(1.,1.7,1.)*2.7+uSaat;w+=gn3(w*1.1)*.6;w+=gn3(w*3.1)*.2;float n=fbm(w,8)*1.5;float z=.16*cos(q.y*9.4)-.10*cos(q.y*3.2+uZ0.z*3.);float sch=mix(.38,-.36,uWolken);n+=z;float a=smoothstep(sch,sch+.44,n);float fein=fbm(q*19.+uSaat,5);a=clamp(a*(.72+fein*1.5),0.,1.);return a;}
void main(){vec3 d=ri(vP),t1=normalize(cross(vec3(1e-4,1.,2e-4),d)),t2=cross(d,t1);vec3 s=d+uSaat;float gl=0.,wo=0.,was=0.;vec2 gr=vec2(0.);vec3 f;
 float br=abs(d.y);
 if(uArt==4||uArt==7){
  bool eisr=uArt==7;vec3 q=d;for(int i=0;i<9;i++){vec3 h=h33(ivec3(i,8,int(uSaat.y*7.)));float la=mix(-1.,1.,h.x),lo=h.y*6.283;vec3 c=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));float r=i==0?mix(.08,.2,uZ0.x):mix(.02,.075,h.z*h.z);q=wirbel(q,c,r,(c.y>0.?1.:-1.)*(i==0?5.:4.)*(eisr?.5:1.));}
  float nb=mix(5.,15.,uZ0.y),tu=(eisr?.35:1.)*mix(.4,1.5,uZ0.z);
  vec3 z=vec3(q.x,q.y*3.2,q.z);float la=asin(clamp(q.y,-1.,1.));
  /* Bänder scheren gegeneinander: die Verwirbelung wächst an den Grenzen */
  float sch=gn(vec3(uSaat.z,la*nb*.7,1.))*2.;vec3 zz=dreh(z,vec3(0,1,0),sch*.9);
  float w1=fbm(zz*3.1+uSaat,6),w2=fbm(vec3(zz.x*4.,zz.y*11.,zz.z*4.)+gn3(zz*5.)*.5+uSaat.zxy,7);
  float l2=la+(w1*.075+w2*.06)*tu;
  float b1=gn(vec3(uSaat.x,l2*nb,3.))*1.35,b2=gn(vec3(uSaat.y,l2*nb*2.7,8.)),b3=gn(vec3(uSaat.z,l2*nb*8.,5.));
  float b=.5+(b1*.95+b2*.42+b3*.16)*(eisr?.42:1.)+w2*.34*tu;
  f=b<.5?mix(uF0,uF1,smoothstep(0.,.5,b)):mix(uF1,uF2,smoothstep(.5,1.,b));
  f=mix(f,uF3,smoothstep(.12,.55,b2+w1*.5)*(eisr?.12:.5));
  float fein=fbm(vec3(zz.x*9.,zz.y*30.,zz.z*9.)+gn3(zz*9.)*.8,6);f*=1.+fein*.55*(eisr?.4:1.);
  vec3 h=h33(ivec3(0,8,int(uSaat.y*7.)));float la0=mix(-1.,1.,h.x),lo0=h.y*6.283;vec3 c0=vec3(cos(la0)*cos(lo0),sin(la0),cos(la0)*sin(lo0));float r0=mix(.08,.2,uZ0.x);vec3 v0=d-c0;v0.y*=1.7;float sd=length(v0)/r0;float ar=fbm(q*22.+uSaat,5);
  f=mix(f,mix(uF3,uF2,smoothstep(.2,.9,sd+ar*.7)),smoothstep(1.05,.55,sd+ar*.35)*step(.35,uZ0.w)*.8);
  if(uIo>1.5){/* Jupiter: Gürtel und Zonen an ihren wirklichen Breiten, dazu der Große Rote Fleck; Wirbel und Farben gemalt */
   vec3 vw=vec3(zz.x*7.,zz.y*7.5,zz.z*7.);float w3=fbm(vw+gn3(vw*.8+uSaat)*1.1+gn3(vw*2.3)*.45,7);float g=57.29578*la,ed=w1*2.2+w2*2.2+w3*6.5*smoothstep(46.,20.,abs(57.29578*la));float y=g+ed;
   #define GUE(a,b,k) (smoothstep(a-1.1,a+1.1,y)*smoothstep(b+1.1,b-1.1,y)*k)
   vec3 cr=mix(vec3(.80,.70,.56),vec3(.93,.87,.76),smoothstep(-.35,.45,w2+b3*.4)),br1=mix(vec3(.37,.25,.17),vec3(.66,.46,.31),smoothstep(-.45,.45,w3*1.5+w2*.7+fein*.5)),br2=vec3(.55,.42,.30);
   float neb=GUE(7.,17.5,1.),seb=GUE(-20.,-7.5,.92),ntb=GUE(23.5,27.5,.7),stb=GUE(-33.,-28.5,.5),n3=GUE(33.,37.,.45),s3=GUE(-43.,-39.,.45);
   seb*=1.-.5*exp(-pow((y+13.5)/1.6,2.));f=mix(cr,br1,clamp(neb+seb,0.,1.));f=mix(f,br2,clamp(ntb+stb+n3+s3,0.,1.));
   f=mix(f,vec3(.86,.74,.52),.45*exp(-pow(y/6.,2.)));/* die Äquatorzone ist gelblich */
   float fl=smoothstep(.05,.5,gn(vec3(zz.x*5.,4.,zz.z*5.)+uSaat)+.4*w2)*exp(-pow((g-6.5)/1.7,2.));f=mix(f,vec3(.34,.40,.48),fl*.55);/* blaugraue Fahnen am Südrand des Nordgürtels */
   float pol=smoothstep(42.,62.,abs(y));f=mix(f,vec3(.50,.47,.45),pol*.8);
   f*=1.+fein*.45+w2*.12+w3*.34;
   vec3 cg=vec3(cos(-22.*.01745),sin(-22.*.01745),0.);vec2 e=vec2(atan(-d.z,d.x)*cos(la),la+22.*.01745)/vec2(.128,.090);float rr=length(e),ww=atan(e.y,e.x);
   if(rr<3.2&&d.x>0.){float sp=fbm(vec3(cos(ww+rr*3.4)*rr*1.4,sin(ww+rr*3.4)*rr*1.4,3.),5);float hof=smoothstep(1.75,1.15,rr+sp*.25);f=mix(f,vec3(.90,.82,.70)*(1.+sp*.25),hof*.85);float fk=smoothstep(1.06,.86,rr+sp*.18);f=mix(f,mix(vec3(.64,.36,.25),vec3(.76,.50,.36),smoothstep(.2,1.,rr))*(1.+sp*.55),fk);}
   f=pow(clamp(f,0.,1.),vec3(2.35))*1.05;}
  if(eisr){float hell=smoothstep(.22,.5,fbm(vec3(zz.x*3.,zz.y*17.,zz.z*3.)+uSaat,6))*.8;f=mix(f,vec3(.85,.9,.93),hell*.5);}
  f*=mix(1.,.72,smoothstep(.6,1.,br));
  gr=vec2(0.);
 } else if(uArt==6){
  vec3 q=d;for(int i=0;i<4;i++){vec3 h=h33(ivec3(i,5,int(uSaat.y*5.)));float la=mix(-.9,.9,h.x),lo=h.y*6.283;vec3 c=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));q=wirbel(q,c,.45,1.6*(h.z-.5));}
  q=dreh(q,vec3(0,1,0),1.1*q.y*q.y*(uZ0.x>.5?1.:-1.)*2.);vec3 z=vec3(q.x,q.y*2.6,q.z)*1.7+uSaat;z+=gn3(z)*.5;float n=fbm(z,8)*1.5+.5;float n2=fbm(z*vec3(3.,7.,3.),6);
  f=n<.5?mix(uF0,uF1,smoothstep(.1,.5,n)):mix(uF1,uF2,smoothstep(.5,.95,n));f=mix(f,uF3,smoothstep(.1,.5,n2-n*.3)*.5);f*=1.+n2*.3;
 } else {
  float h=hoehe(d),e=uEps,h1=hoehe(normalize(d+t1*e)),h2=hoehe(normalize(d+t2*e));gr=vec2(h1-h,h2-h)/e;float st=length(gr);
  if(uEcht>0){/* Farbe, Relief, Wasser, Wolken und Lichter aus Messungen */
   vec2 uv=uvk(d),k0=kh(d);float R=uEcht==1?6371.:1737.4,e2=max(uEps*.6,4.4/float(textureSize(uKh,0).x));
   gr=vec2(kh(normalize(d+t1*e2)).x-kh(normalize(d-t1*e2)).x,kh(normalize(d+t2*e2)).x-kh(normalize(d-t2*e2)).x)/(2.*e2*R)*(uEcht==1?15.:2.75);f=textureLod(uKarte,uv,klod(uKarte,d)).rgb;
   if(uEcht==1){was=smoothstep(.35,.65,k0.y);/* Schnee und Eis sind kein Wasser */was*=1.-smoothstep(.12,.35,f.r);{float mx=max(f.r,max(f.g,f.b)),mn=min(f.r,min(f.g,f.b)),eis=smoothstep(.10,.32,mn)*max(smoothstep(.42,.20,(mx-mn)/max(mx,.01)),smoothstep(-.80,-.88,d.y));f=mix(f,mx*vec3(.90,.945,.985),eis*.92);}/* Eis ist weiß, die Vorlage zeigt es im Winterlicht gelblich */f=mix(f,vec3(dot(f,vec3(.3,.6,.1))),.10)*1.18;f=mix(f*.94,f*vec3(.8,.9,1.)+vec3(.004,.014,.034),was);gr*=1.-was;gr/=1.+length(gr)*.3;
    float l=textureLod(uKl,uv,klod(uKl,d)).r;gl=l*l*.35+l*.65;gl*=1.-smoothstep(.45,.7,f.b);wo=wolke(d);}
   else {f=pow(f,vec3(1.22))*.80;gr/=1.+length(gr)*.06;}
  }else{
  float n1=fbm(s*3.1+20.,6),n2=fbm(s*11.+5.,5);
  if(uArt==2||uArt==8){
   bool er=uArt==8;float mond=dot(d,vec3(1,0,0));
   float tief=clamp(-h*(er?2.6:3.2),0.,1.);was=smoothstep(.004,-.004,h);
   vec3 see=mix(uF1,uF0,smoothstep(0.,.3,tief+n2*.05));
   float hh=clamp(h*2.2,0.,1.);
   vec3 land=mix(uF2,uF3,smoothstep(.12,.75,hh+n1*.55+st*.02));land*=.78+.5*n2+.35*n1;land=mix(land,uF2*.45,smoothstep(.5,2.6,st)*.5);
   if(er){float lat=abs(asin(d.y))*57.3;float feu=smoothstep(.35,-.25,abs(lat-27.)/22.-.55-n1*.9)*smoothstep(62.,50.,lat);float gr1=1.-feu;vec3 wald=vec3(.018,.045,.012),steppe=vec3(.11,.105,.04),sand=vec3(.40,.28,.155);land=mix(mix(wald,steppe,smoothstep(-.1,.3,n1+hh*.5+(lat>45.?-.1:0.))),sand,feu);land=mix(land,vec3(.13,.10,.075),smoothstep(.25,.6,hh));land=mix(land,vec3(.10,.095,.06),smoothstep(54.,70.,lat));land*=.8+.5*n2;}
   else {land=mix(land,uF1*.6+uF2*.3,smoothstep(.05,0.,hh)*.35);}
   f=mix(land,see,was);
   float eisl=er?smoothstep(.0,.05,br+n1*.10+hh*.12-(d.y<0.?.905:.955)+(was>.5?0.:.02)):smoothstep(0.,.07,br+n1*.22+n2*.05+hh*.18-mix(1.12,.12,uEis));
   if(er&&d.y<-.86)eisl=max(eisl,1.-was);
   if(er)eisl=max(eisl,smoothstep(.62,.8,hh+n2*.2+.25*smoothstep(25.,60.,abs(asin(d.y))*57.3))*smoothstep(.12,.24,erde(d))*.9);else eisl=max(eisl,smoothstep(.55,.8,hh+n2*.3)*step(.15,uEis));
   if(uAuge>.5){float a=mond+n1*.16+n2*.04;eisl=smoothstep(.70,.60,a);float an=1.-smoothstep(.56,.84,a);eisl=1.-smoothstep(.50,.57,a);if(a>.48&&a<.86){eisl=max(eisl,scholle(d,17.,an));eisl=max(eisl,scholle(d+3.,41.,an*.85)*.96);eisl=max(eisl,scholle(d+7.,97.,an*.7)*.9);}eisl=max(eisl,smoothstep(.60,.52,a)*(1.-was));}
   vec3 ei=mix(vec3(.72,.80,.86),vec3(.90,.92,.93),.5+n2);ei*=1.-.25*smoothstep(.03,.0,abs(gn(s*7.+gn3(s*4.)*.4)))*was;
   f=mix(f,ei,eisl);was*=1.-eisl;if(was>.5)gr=vec2(0.);else gr*=mix(1.,.28,eisl);
   wo=wolke(d);
   if(er){float st2=smoothstep(.12,.42,fbm(d*14.+3.,4)*1.2+.1)*smoothstep(.35,.75,h33(ivec3(floor(d*170.))).x)*smoothstep(.55,.0,br-.35);gl=(1.-was)*(1.-eisl)*st2*smoothstep(.16,.0,h)*.8;}
  }
  if(uArt==0){float hh=smoothstep(-.35,.4,h+n1*.25);f=hh<.5?mix(uF0,uF1,hh*2.):mix(uF1,uF2,hh*2.-1.);f=mix(f,uF3,smoothstep(.75,1.6,krater(d,2.2,2,.9)*2.2+n2*.8)*.35);f*=.86+n2*.6;f=mix(f,uF0,smoothstep(.12,.32,fbm(s*1.1+50.,5))*.75);
   /* helle Strahlen junger Einschläge */for(int i=0;i<3;i++){vec3 c=normalize(h33(ivec3(i,17,int(uSaat.x*5.)))-.5);float w=acos(clamp(dot(c,d),-1.,1.));vec3 v=normalize(d-c*dot(c,d));vec3 a1=normalize(cross(c,vec3(.3,.9,.1))),a2=cross(c,a1);float an=atan(dot(v,a2),dot(v,a1));float r=smoothstep(.1,.6,gn(vec3(cos(an)*5.,sin(an)*5.,float(i)*9.+w*1.5))+.15*gn(vec3(cos(an)*19.,sin(an)*19.,w*4.)));f+=uF3*r*exp(-w*4.5)*.55;}}
  if(uArt==1){float hh=clamp(h*1.1+.5+n1*.3,0.,1.);f=hh<.5?mix(uF0,uF1,smoothstep(.12,.5,hh)):mix(uF1,uF2,smoothstep(.5,.9,hh));f=mix(f,uF3,smoothstep(.15,.45,n1-h*.6)*.5);f*=.9+n2*.45;f=mix(f,f*.55,smoothstep(.6,3.,st)*.6);f=mix(f,uF0*1.1,smoothstep(.08,.35,fbm(s*1.35+70.,6))*.6*uZ1.z);float ei=smoothstep(0.,.05,br+n1*.13+n2*.03-mix(1.02,.72,uEis))*step(.01,uEis);f=mix(f,vec3(.86,.85,.83),ei);if(uWolken>.01)wo=wolke(d)*.6;}
  if(uArt==3){vec3 w=s*mix(1.2,2.6,uZ0.x)+gn3(s*1.9)*.35;float hh=clamp(.5+h*5.8+n1*.4,0.,1.);f=mix(uF1,uF2,smoothstep(.2,.8,hh));f=mix(f,uF0,smoothstep(.05,.4,fbm(s*1.2+30.,6))*mix(.2,.75,uZ1.x));float r=0.,g=1.;for(int i=0;i<4;i++){float l=abs(gn(w*g*1.4+float(i)*11.)+.05*gn(w*g*9.));r=max(r,smoothstep(.05,.008,l)*(1.-float(i)*.2)*smoothstep(-.25,.15,gn(w*.8+float(i)*5.)));g*=1.9;}f=mix(f,mix(uF3,vec3(.07,.20,.31),.55),r*mix(.45,.9,uZ1.y));f=mix(f,f*vec3(.62,.80,.95),smoothstep(.01,-.05,h)*.8);f*=(.94+n2*.3)*.72*vec3(.84,.98,1.10);}
  if(uArt==5){float hh=clamp(h*1.2+.5,0.,1.);f=mix(uF0,uF1,smoothstep(.2,.6,hh));f=mix(f,uF2,smoothstep(.6,.95,hh+n2*.3));f*=.8+n2*.7;
   if(uIo>.5){/* Io: Schwefel, Reif, dunkle Vulkankessel mit Höfen, keine Einschlagkrater. Verteilung gemalt */
    float q1=fbm(s*2.3+9.,7),q2=fbm(s*6.1+3.,7);f=mix(vec3(.50,.36,.10),vec3(.74,.60,.27),smoothstep(-.3,.35,q1+q2*.5));f=mix(f,vec3(.78,.73,.56),smoothstep(.05,.42,fbm(s*1.9+40.,7)+.3*q2)*smoothstep(.75,.25,br));f=mix(f,vec3(.34,.20,.085),smoothstep(.45,.9,br+q1*.35)*.75);f=mix(f,vec3(.42,.36,.13),smoothstep(.12,.4,fbm(s*3.7+70.,6))*.5);
    float ge=0.;for(int i=0;i<34;i++){vec3 h=h33(ivec3(i,31,5)),k=h33(ivec3(i,47,9));float la=(h.x*2.-1.)*.92,lo=h.y*6.283,cl=sqrt(1.-la*la);vec3 c=vec3(cl*cos(lo),la,cl*sin(lo));float r=mix(.014,.05,k.x*k.x),e=length(d-c)/r*(1.+.55*gn(d*17./sqrt(r*20.)+float(i)*3.));
     if(i<5){/* roter Hof aus Schwefelregen: weich, fleckig, nie ein sauberer Kreis */float R=length(d-c)*(1.+.20*gn(d*4.+float(i)*7.)+.07*gn(d*15.))/mix(.13,.30,k.y);f=mix(f,vec3(.50,.20,.070),smoothstep(1.25,.90,R)*smoothstep(.35,.88,R)*(.34+.5*smoothstep(-.35,.35,gn(d*5.+float(i)*9.)+.5*gn(d*17.))));f=mix(f,vec3(.40,.27,.10),smoothstep(.55,.1,R)*.35);}
     else if(k.y>.55)f=mix(f,mix(f,vec3(.80,.74,.55),.8),smoothstep(4.2,1.4,e)*.7);
     float ke=smoothstep(1.15,.8,e);f=mix(f,vec3(.045,.034,.026),ke*.93);ge=max(ge,ke*step(.8,k.z)*.10);}
    f*=.86+q2*.75;gl=ge;}
   else {vec3 w=s*mix(1.4,2.6,uZ0.x)+gn3(s*2.4)*.4;float br1=mix(.006,.075,pow(smoothstep(-.35,.45,gn(w*1.7+21.)+.4*gn(w*6.)),2.)),wk=smoothstep(-.18,.22,fbm(s*2.2+44.,6));float c=1.-smoothstep(0.,br1,abs(gn(w*2.3+3.)+.25*gn(w*7.)+.10*gn(w*21.))+.012*n2);c*=mix(.10,1.,wk)*(.55+.9*smoothstep(-.25,.35,gn(w*19.)));float c2=(1.-smoothstep(0.,br1*.35+.004,abs(gn(w*6.1+3.)+.25*gn(w*17.))))*wk*wk;float see=smoothstep(-.16,-.30,h+n2*.06);gl=clamp(c*.7*smoothstep(.25,-.15,h)+c2*.35*smoothstep(.12,-.2,h)+see*(.45+.75*smoothstep(.06,.0,abs(gn(s*9.+gn3(s*6.)*.5)))),0.,1.);if(see>.5)gr*=.2;}}
 }}
 if(uEcht==0)gr=gr/(1.+length(gr)*.35);vec2 ko=uEcht>0?(h33(ivec3(gl_FragCoord.xy,uFl+3)).xy-.5)/255.:vec2(0.);
 oA=vec4(sqrt(clamp(f,0.,1.)),was);oB=vec4(gr*.16+.5+ko,wo,gl);}`;

/* ---------- eine Welt zeichnen ---------- */
G.kasten = KOPF + `uniform vec4 uK;out vec2 vP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vP=mix(uK.xy,uK.zw,q);gl_Position=vec4(vP,0.,1.);}`;
G.welt = KOPF + RAUSCH + LICHT + RINGNAH + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uM;uniform vec3 uO,uS,uSl;uniform float uPx,uFl2,uTs,uSw,uTex,uZeit,uWinkelW,uBel,uNurR;
uniform samplerCube uA,uB;uniform sampler2D uRing;uniform vec4 uRi;/* innen, außen, Dichte, an */uniform vec3 uTau;uniform float uH,uMie,uWarm,uRauh;uniform int uArt;uniform vec3 uRf;uniform int uEcht;uniform sampler2D uKh;uniform vec4 uMo;/* Mond, der seinen Schatten wirft: Ort in Halbmessern, Größe */uniform vec2 uMa;/* Abplattung, halbe Breite der Sonne */uniform vec4 uEs;/* Richtung zur Erde und wie voll sie scheint */uniform vec4 uNa,uNb,uNc,uDa,uDb;/* Saturns Ringe aus der Nähe (highlightglsl.js). uNa: an, Meter je Halbmesser, Ort des Schiffs in Metern (nach außen, entlang der Bahn); uNb: die beiden Richtungen dazu; uNc: Scherung, Umlaufsinn, Bahnhalbmesser in Metern. Daphnis: uDa Richtung, Umlaufsinn, an; uDb km je Bogenmaß, Bahn in Halbmessern, km je Halbmesser, Tangens der Sonnenhöhe */
/* Schlagschatten auf dem Mond: vom Punkt zur Sonne über die gemessenen Höhen; die Sonnenscheibe macht die Kante weich */
float mh(vec3 q,float l){vec2 u=vec2(atan(-q.z,q.x)/6.2831853+.5,.5-asin(clamp(q.y,-1.,1.))/3.14159265);if(l>.35)return textureLod(uKh,u,l).x;vec2 g=vec2(textureSize(uKh,0)),x=u*g-.5,f=fract(x);x-=f;vec2 f2=f*f,f3=f2*f,w0=1.-3.*f+3.*f2-f3,w1=4.-6.*f2+3.*f3,w3=f3,w2=6.-w0-w1-w3,s0=w0+w1,s1=w2+w3,a=(x-.5+w1/s0)/g,b=(x+1.5+w3/s1)/g;s0/=6.;s1/=6.;
 return (textureLod(uKh,a,0.).x*s0.x+textureLod(uKh,vec2(b.x,a.y),0.).x*s1.x)*s0.y+(textureLod(uKh,vec2(a.x,b.y),0.).x*s0.x+textureLod(uKh,b,0.).x*s1.x)*s1.y;}
float berge(vec3 p,float fp,float ls){if(ls>.5)return 1.;if(ls<-.09)return 0.;float n=float(textureSize(uKh,0).x)/6.2831853,l0=max(0.,log2(fp*n));vec2 u=vec2(atan(-p.z,p.x)/6.2831853+.5,.5-asin(clamp(p.y,-1.,1.))/3.14159265);float r0=1.+mh(p,l0)/1737.4+.00006,s=max(1.1/n,fp*1.2),fr=1.;
 for(int i=0;i<26;i++){vec3 q=p*r0+uS*s;float r=length(q);if(r>1.0066)break;q/=r;float h=mh(q,max(l0,log2(s*n*.10)))/1737.4;fr=min(fr,smoothstep(-.0055,.0055,(r-1.-h)/s));if(fr<=0.)break;s=s*1.17+.0006;}return fr;}
/* kleine Krater, feiner als die Karte (erfunden): liefert die Neigung */
vec3 kneig(vec3 p,float f,float dicht,int nr){vec3 q=dreh(p,normalize(vec3(1.+float(nr),2.-float(nr)*1.7,.7)),1.3*float(nr)+.4)*f+float(nr*13);ivec3 c=ivec3(floor(q));vec3 h=h33(c);if(h.x>dicht)return vec3(0.);float r=.10+.26*h.y*h.y;vec3 m=vec3(.5)+(h33(c+91)-.5)*(1.-2.7*r),v=(fract(q)-m)/r;float d=length(v);if(d>1.4||d<.001)return vec3(0.);float x=(d-1.)/.15,s=(d<1.?1.5*d*smoothstep(1.,.85,d):0.)-.30*2.*x/.15*exp(-x*x)*.55;return dreh(v/d*s*mix(.25,1.,h.z*h.z)*smoothstep(1.4,1.2,d),normalize(vec3(1.+float(nr),2.-float(nr)*1.7,.7)),-1.3*float(nr)-.4);}
const float PI=3.14159265;
float chap(float x,float m){float c=sqrt(1.5708*x);if(m>=0.)return c/((c-1.)*m+1.);float s=sqrt(max(0.,1.-m*m)),x0=s*x;return min(2.*sqrt(1.5708*x0)*exp(min(x-x0,30.))-c/((c-1.)*(-m)+1.),1e6);}
vec3 lichtweg(vec3 p){float r=length(p),m=dot(p,uS)/r;float e=exp(-max(0.,r-1.)/uH)*chap(r/uH,m);return exp(-min(uTau*e,vec3(60.)));}
vec4 vd(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*w*(w*(w*6.-15.)+10.),du=30.*w*w*(w*(w-2.)+1.);ivec3 q=ivec3(i);float a=h33(q).x,b=h33(q+ivec3(1,0,0)).x,c=h33(q+ivec3(0,1,0)).x,d=h33(q+ivec3(1,1,0)).x,e=h33(q+ivec3(0,0,1)).x,f=h33(q+ivec3(1,0,1)).x,g=h33(q+ivec3(0,1,1)).x,h=h33(q+ivec3(1,1,1)).x;float k0=a,k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;return vec4(-1.+2.*(k0+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z),2.*du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
/* Ring: Dichte und Farbe aus einer schmalen Tabelle über den Abstand */
vec4 ringt(float r,float fw){float b=uRi.y-uRi.x,u=(r-uRi.x)/b;float k=clamp((r-uRi.x)/fw+.5,0.,1.)*clamp((uRi.y-r)/fw+.5,0.,1.);if(k<=0.)return vec4(0.);float l=log2(max(1.,fw/b*8192.));vec4 t=textureLod(uRing,vec2(clamp(u,0.,1.),.5),l);t.a*=k;/* noch feiner als die Tabelle, erfunden: Rillen von rund 14 und 5 km */float w=clamp(1.5-fw*4300.,0.,1.),w2=clamp(1.5-fw*12000.,0.,1.);if(w>0.){float n=.5*gn(vec3(r*4300.,3.,1.))*w+.4*gn(vec3(r*12000.,8.,1.))*w2;t.a*=1.+n;t.rgb*=1.+n*.35;}return t;}
float hg(float c,float g){float k=1.+g*g-2.*g*c;return (1.-g*g)/(k*sqrt(k));}
/* Keeler-Lücke aus der Nähe: scharfe Ränder (42 km breit) und die Wellen, die der Mond Daphnis hineinzieht. x = km nach außen ab Lückenmitte, s = km entlang der Bahn ab Daphnis in Umlaufrichtung.
   Gemessen: Wellen am inneren Rand laufen voraus, am äußeren hinterher; sie ragen 0,5 bis 1,5 km aus der Ringebene (Cassini 2009, aus den Schattenlängen). Wellenlänge 3 Pi mal Abstand zum Mond = 198 km. Ausschlag und Abklingen geschätzt. */
float kw(float s){return s<=0.?0.:sin(s*.0317)*smoothstep(0.,70.,s)*exp(-s/1000.);}
vec2 krand(float s){return vec2(-21.+3.4*kw(s),21.-3.4*kw(-s));}
float khoch(float x,float s){vec2 e=krand(s);float hi=max(0.,sin(s*.0317-.6))*smoothstep(0.,70.,s)*exp(-s/800.),ha=max(0.,sin(-s*.0317-.6))*smoothstep(0.,70.,-s)*exp(s/800.);return 1.4*(hi*(x<e.x?exp((x-e.x)/3.5):0.)+ha*(x>e.y?exp((e.y-x)/3.5):0.));}
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 v=wahr(a,D);if(D<=0.){o=vec4(0.);return;}
 vec3 rd=normalize(uM*v),ro=uO;float b=dot(ro,rd);vec3 pp=ro-b*rd;float q=length(pp),dm=length(ro);float px=max(dm-1.,.02)*uPx;
 float cov=b<0.&&uNurR<.5?clamp((1.-q)/(px*1.4)+.5,0.,1.):0.;float qq=min(q,.99999);float t=-b-sqrt(1.-qq*qq);
 vec3 col=vec3(0.);float alp=0.;vec3 sl=uSl;float vs=dot(rd,uS);
 float wok=0.,mond=1.;vec3 trans=vec3(1.),scat=vec3(0.);bool luft=uNurR<.5&&max(uTau.x,max(uTau.y,uTau.z))>.0005;
 vec3 P=ro+rd*t;if(cov>0.&&q>=.99999)P=normalize(pp);P=normalize(P);
 if(cov>0.){float nv=max(.02,-dot(P,rd));float fp=max(t,.0)*uPx/max(nv,.12);float lod=log2(max(fp*uTex*.637,.0001));lod=max(lod,0.);
  vec3 Pa=P;if(uEcht==1){float w=clamp(1.5-fp*450.,0.,1.);if(w>0.)Pa+=(vd(P*900.).yzw*.00050+vd(P*2300.+4.).yzw*.00024)*w;}/* aus der Nähe Farbkanten und Küsten fein gebrochen statt verwaschen */vec4 A=textureLod(uA,Pa,lod),B=textureLod(uB,P,lod);vec3 alb=A.rgb*A.rgb;vec3 N=P;vec3 t1=normalize(cross(vec3(1e-4,1.,2e-4),P)),t2=cross(P,t1);
  vec2 g=(B.xy-.5)/.16;vec3 fein=vec3(0.);float fa=0.;
  if(uRauh>0.){float f=uTex*.55;float am=1.;for(int i=0;i<5;i++){float w=clamp(1.6-fp*f*1.7,0.,1.);if(w<=0.)break;vec4 n=vd(P*f+float(i)*3.7);fein+=n.yzw*w*am*.30;fa+=n.x*w*am*.20;f*=2.17;am*=.72;}}
  float fest=1.-A.a;if(uEcht>0){float nah=smoothstep(1.1,.35,fp*uTex*.637),st=smoothstep(.04,.55,length(g));
   /* aus der Nähe die Neigung ohne Umweg aus den Höhen: im Würfel hat sie nur 8 Bit */
   if(nah>0.){float R=uEcht==1?6371.:1737.4,e2=4.4/float(textureSize(uKh,0).x)*(uEcht==1?.75:.62);vec2 k=vec2(mh(normalize(P+t1*e2),0.)-mh(normalize(P-t1*e2),0.),mh(normalize(P+t2*e2),0.)-mh(normalize(P-t2*e2),0.))/(2.*e2*R)*(uEcht==1?15.:2.75);k/=1.+length(k)*(uEcht==1?.3:.06);g=mix(g,k*(uEcht==1?fest:1.),nah);}
   /* Grate nur im Gebirge, Ebenen bleiben ruhig */
   if(uRauh>0.&&nah>0.){float f=uTex*(uEcht==1?.30:.42),am=1.;vec3 gz=vec3(0.);float ga=0.;for(int i=0;i<5;i++){float w=clamp(1.6-fp*f*1.7,0.,1.);if(w<=0.)break;vec3 ka=normalize(vec3(.6+float(i),1.3-float(i)*.8,.9));float kw=.7+1.9*float(i);vec4 n=vd(dreh(P,ka,kw)*f+float(i)*7.3);n.yzw=dreh(n.yzw,ka,-kw);gz-=clamp(n.x*7.,-1.,1.)*n.yzw*w*am*.42;ga+=(.5-abs(n.x))*w*am;f*=2.05;am*=.66;}fein=mix(fein,gz*mix(uEcht==1?.25:.16,uEcht==1?3.0:1.3,st),nah);fa=mix(fa,ga*mix(.35,1.,st)*.75,nah);}
   if(uEcht==2){float w0=clamp(1.6-fp*300.,0.,1.);if(w0>0.){float hell=dot(alb,vec3(.333)),di=mix(.14,.50,smoothstep(.06,.22,hell)),f=70.;vec3 kz=vec3(0.);for(int i=0;i<6;i++){float w=clamp(1.7-fp*f*5.,0.,1.);if(w<=0.)break;w*=smoothstep(120.,420.,f);if(w>0.)kz+=kneig(P,f,di,i)*w;f*=1.95;}fein+=kz*2.3;}}
   fein*=uEcht==2?.30:.22;}fein-=P*dot(fein,P);
  N=normalize(P-(t1*g.x+t2*g.y)*uRauh*.42*fest-fein*uRauh*.33*fest);alb*=1.+fa*(uRauh>0.?mix(.25,1.,fest):0.);
  float ls=dot(P,uS),ln=dot(N,uS);float sw=uSw+.006;float tag=smoothstep(-sw,sw,ls);
  float dif=max(0.,ln)*smoothstep(-.02,.09+sw,ls);
  if(uArt==4||uArt==7||uArt==6)dif=pow(max(0.,(ls+.03)/1.03),.9);
  /* Io: ebenfalls Boden ohne Luft, bei hoher Sonne flach und hell bis zum Rand */
  if(uArt==5&&!luft&&uEcht==0){float m0=max(0.,ln),m1=max(.05,-dot(N,rd));dif=mix(dif,1.75*m0/(m0+m1)*min(1.,m0*7.),.68);}
  /* Mond: staubiger Boden wirft das Licht zurück, statt wie Kreide zum Rand hin dunkel zu werden; Vollmond ist flach und hell */
  if(uEcht==2){float m0=max(0.,ln),m1=max(.04,-dot(N,rd)),al=acos(clamp(dot(uS,-rd),-1.,1.));dif=mix(m0,2.*m0/(m0+m1)*min(1.,m0*9.),.72)*mix(.80,1.06,exp(-al*2.6))*mix(.80,1.,smoothstep(0.,.55,nv));dif*=berge(P,fp,ls);}
  vec3 L=luft?lichtweg(P*1.0005)*1.:vec3(1.);L=mix(L,pow(L,vec3(.35)),smoothstep(.0,.5,ls));if(uArt==4||uArt==7)L=mix(L,vec3(1.),.35);
  float rs=1.;if(uRi.w>.5&&abs(uS.y)>.001){float k=-P.y/uS.y;if(k>0.){vec3 z=P+uS*k;float r=length(z);vec4 rg=ringt(r,px*1.1/max(nv,.25)/clamp(abs(uS.y),.25,1.)+uSw*k);rs=exp(-rg.a*uRi.z*3.2/max(abs(uS.y),.12));}}
  float ms_=1.;if(uMo.w>0.){vec3 ab=vec3(1.,1.-uMa.x,1.),sr=normalize(uS*ab),m=uMo.xyz-P*ab;float am=dot(m,sr);if(am>0.){float hs=am*uMa.y,q=length(m-am*sr);/* Kernschatten und weicher Rand nach der wirklichen Breite der Sonne */rs*=1.-.985*(1.-smoothstep(uMo.w-hs-px*.7,uMo.w+hs+px*.7,q))*min(1.,uMo.w*uMo.w/hs/hs);ms_=rs;}mond=ms_;}
  /* Wolken */
  float wo=0.;vec3 wf=vec3(0.);if(uWinkelW>-9.){float c=cos(uWinkelW),s=sin(uWinkelW);mat3 R=mat3(c,0,-s,0,1,0,s,0,c);vec3 pw=R*P;wo=textureLod(uB,pw,lod).z;vec3 so=normalize(P+uS*.012);float wsch=textureLod(uB,R*so,lod+.7).z;
   if(fp<.004){float w=clamp(1.5-fp*260.,0.,1.);float w3=clamp(1.5-fp*650.,0.,1.),w4=clamp(1.5-fp*1500.,0.,1.),fz=(vd(pw*170.).x*.16+vd(pw*390.).x*.10)*w;if(uEcht==1&&w3>0.){vec3 pz=pw*900.+vd(pw*330.).yzw*.35;fz+=vd(pz).x*.17*w3;if(w4>0.)fz+=(vd(pz*2.3+5.).x*.12+vd(pz*5.1+9.).x*.07*clamp(1.5-fp*3600.,0.,1.))*w4;}wo=clamp(wo+fz*smoothstep(.02,.4,wo)*(1.2-wo),0.,1.);if(uEcht==1)wo=mix(wo,smoothstep(.10,.80,wo),.75*w3);}
   dif*=1.-.55*wsch*(1.-wo);float d2=textureLod(uB,R*normalize(P+uS*.02),lod).z;float wl=pow(max(0.,(ls+.02)/1.02),.8)*clamp(1.+(wo-d2)*1.1,.45,1.35);wf=vec3(.86,.87,.88)*wl*(uWarm>.5&&uArt==1?vec3(.9,.7,.5):vec3(1.));}
  vec3 lit=alb*dif,gla=vec3(0.);
  /* Meer: die Sonne spiegelt sich */
  if(A.a>.02&&(uArt==2||uArt==8)){vec3 h=normalize(uS-rd);vec3 nw=normalize(P+(vd(P*260.).yzw*.006+vd(P*900.).yzw*.005)*clamp(1.4-fp*300.,0.,1.));float nh=max(0.,dot(nw,h));float fr=.02+.98*pow(1.-max(0.,dot(h,-rd)),5.);float sp;if(uEcht==1){/* flach gesehen glänzt das Meer breit und matt, nicht als harter Fleck */float fl=max(smoothstep(.45,.06,nv),smoothstep(.62,.22,ls));sp=(pow(nh,mix(90.,60.,fl))*2.2+pow(nh,mix(700.,220.,fl))*mix(14.,2.,fl))*min(fr,.16)*3.*mix(1.,.10,fl);sp/=1.+sp*.45;float gw=mix(A.a,textureLod(uA,P,lod+4.5).a*.8,fl);gla=vec3(1.,.95,.88)*sp*gw*tag*mix(pow(L,vec3(.6)),vec3(dot(L,vec3(.3,.5,.2))),.75*fl);sp=0.;}else sp=(pow(nh,90.)*2.2+pow(nh,700.)*14.)*fr*3.;lit+=A.a*sp*tag*vec3(1.,.95,.88);lit+=A.a*vec3(.10,.17,.26)*pow(1.-nv,4.)*max(0.,ls)*.8;}
  lit=mix(lit*(uEcht==1?pow(L,vec3(mix(1.,.38,smoothstep(.22,.55,min(alb.r,alb.b))))):L),wf*vec3(.97,1.,1.05)*pow(L,vec3(uArt==8||uArt==2?.3:.8)),wo*.93)*rs;lit+=gla*(1.-wo*.93)*rs;wok=wo;
  if(uArt==4||uArt==7||uArt==6)lit*=mix(.55,1.,pow(nv,.45));if(uMo.w>0.)lit*=.62*mix(.36,1.,pow(nv,.8));
  /* Nachtseite: Sternenlicht, Ringschein, Glut */
  vec3 nacht=alb*(.0016+(uRi.w>.5?.010*(1.-smoothstep(.0,.5,abs(P.y)))*smoothstep(.15,-.1,ls):0.));
  if(uEcht==2)nacht=alb*(.0006+vec3(.62,.80,1.)*.019*uEs.w*max(0.,dot(N,uEs.xyz)));
  col=(lit*sl+nacht*sl);
  float gl=B.a*(1.-wo*.92);if(uArt==5){float he=gl;col+=mix(vec3(.55,.035,.003),vec3(3.2,1.10,.20),he*he)*he*mix(.75,1.45,he);}
  if(uArt==8)col+=uEcht==1?mix(vec3(1.,.50,.17),vec3(1.,.74,.44),gl)*gl*.62*smoothstep(.05,-.14,ls):vec3(1.,.62,.28)*gl*.22*smoothstep(.06,-.12,ls);
 }
 if(luft){float Ra=1.+uH*7.;if(q<Ra&&dm>1.){float hh=sqrt(Ra*Ra-q*q);float s0=max(0.,-b-hh),s1=-b+hh;bool tr=q<1.&&b<0.;if(tr)s1=t;if(s1>s0){const int N=12;vec3 od=vec3(0.);float al=0.;float ph=.75*(1.+vs*vs),pm=hg(vs,.78)*.55+hg(vs,.2)*.45;float sm=-b,l=s1-s0;
   for(int i=0;i<N;i++){float u0=float(i)/float(N),u1=float(i+1)/float(N),sa,sb;if(tr){sa=s1-l*(1.-u0)*(1.-u0);sb=s1-l*(1.-u1)*(1.-u1);}else{float x0=u0*2.-1.,x1=u1*2.-1.;sa=sm+hh*sign(x0)*x0*x0;sb=sm+hh*sign(x1)*x1*x1;sa=max(sa,s0);sb=max(sb,s0);}
    float dt=sb-sa;if(dt<=0.)continue;vec3 p=ro+rd*(sa+sb)*.5;float r=length(p),de=exp(-max(0.,r-1.)/uH)*dt/uH;vec3 dT=(uTau+uMie)*de;vec3 T=exp(-(od+dT*.5));vec3 li=lichtweg(p)*smoothstep(-.17,.10,dot(p,uS)/r);if(r<1.)li*=0.;
    scat+=T*de*li*(uTau*ph+uMie*pm*(uWarm>.5?vec3(1.,.8,.6):vec3(1.)));od+=dT;}
   trans=exp(-od);scat*=sl*.22*mix(1.,mond,cov*.93);}}}
 float innen=cov;if(cov>0.)trans=mix(trans,pow(trans,vec3(mix(.5,.3,wok))),cov);/* Himmelslicht gleicht das Gelb der Luft aus */
 vec3 vor=col*trans*innen+scat;float av=max(innen,1.-dot(trans,vec3(.33334)));
 col=vor;alp=av;
 /* Ring davor oder dahinter */
 /* fast von der Kante gesehen ist der Ring schmaler als ein Bildpunkt: dann neun feine Strahlen übereinander, sonst zerfällt er in Striche */
 float rny=max(.05,length(ro)-uRi.y);bool rkant=uRi.w>.5&&length(ro)>uRi.y*1.02&&abs(ro.y)<14.*uPx*rny&&abs(rd.y)<24.*uPx;int rN=rkant?9:1;float roy=rkant?(ro.y<0.?-1.:1.)*max(abs(ro.y),.9*uPx*rny):ro.y;vec3 colA=vec3(0.),col0=col;float alpA=0.,alp0=alp;
 if(uRi.w>.5)for(int ri_=0;ri_<rN;ri_++){col=col0;alp=alp0;vec3 rd2=rd;if(rkant)rd2.y+=((float(ri_)+.5)/9.-.5)*1.5*uPx;if(abs(rd2.y)>1e-6){float tr=-roy/rd2.y;if(tr>0.){vec3 z=ro+rd2*tr;float r=length(z);float ri=abs(dot(normalize(z.xz),normalize(rd.xz+1e-6)));float fw=tr*uPx*mix(1.,1./max(abs(rd2.y),.004),ri)*1.2;if(r>uRi.x-fw&&r<uRi.y+fw){vec4 rg=ringt(r,fw);float ksh=1.;if(uDa.w>.5){vec2 c2=z.xz/r,xs=vec2((r-uDb.y)*uDb.z,atan(c2.y*uDa.x-c2.x*uDa.y,dot(c2,uDa.xy))*uDb.x*uDa.z);float fk=fw*uDb.z,wk=(1.-smoothstep(40.,55.,abs(xs.x)))*clamp(2.-fk/5.,0.,1.)*step(abs(xs.y),6000.);if(wk>0.){
    vec4 rk=mix(ringt(uDb.y-50./uDb.z,fw),ringt(uDb.y+50./uDb.z,fw),smoothstep(-50.,50.,xs.x));vec2 e=krand(xs.y);float ek=max(fk*.7,.03);rk.a*=1.-smoothstep(e.x-ek,e.x+ek,xs.x)*(1.-smoothstep(e.y-ek,e.y+ek,xs.x));rg=mix(rg,rk,wk);
    /* Schatten der aufgeworfenen Ränder und des Mondes selbst (Kugel von 3,7 km) */
    vec2 hs=normalize(uS.xz+1e-6),su=vec2(dot(hs,c2),uDa.z*dot(hs,vec2(-c2.y,c2.x)));float sch=1.;for(int i=1;i<=10;i++){float l=float(i)*.9;sch=min(sch,1.-smoothstep(-.06,.10,khoch(xs.x+su.x*l,xs.y+su.y*l)-l*uDb.w));}
    vec3 qd=vec3(xs.x,0.,xs.y),sd=normalize(vec3(su.x,uDb.w,su.y));float bq=dot(qd,sd);if(bq<0.)sch*=smoothstep(3.3,4.1,length(qd-bq*sd));ksh=mix(1.,sch,wk);}}/* Durchgang durch die Ebene: die Lücke öffnet sich entlang der Rillen um das Schiff, sonst spränge der Ring in einem Bild von unten nach oben */float dn=.16*exp(-ro.y*ro.y/3.6e-5),auf=dn>.001?mix(1.,smoothstep(dn*.25,dn,abs(r-length(ro.xz))),smoothstep(1.6,.9,tr)):1.,ta=rg.a*uRi.z*3.2,mu=max(abs(rd2.y),.03),ms=max(abs(uS.y),.05);/* nah am Schiff: der Ringstoff liegt in Klumpen und Bahnen (rdicht), und innerhalb von 900 m weicht das glatte Bild ganz den einzelnen Brocken und ihrem Dunst (highlightglsl.js) */float rdn_=1.;if(uNa.x>.5){vec3 dl_=rd2*tr;float xl=dot(dl_.xz,uNb.xy)*uNa.y,zl=dot(dl_.xz,uNb.zw)*uNa.y,dm_=tr*uNa.y,f0_=1.-smoothstep(495.,900.,dm_);xl+=zl*zl/(2.*uNc.z);rdn_=rdicht(vec2(uNa.z+xl,uNa.w+zl+uNc.x*xl),uNc.y,dm_*uPx/max(abs(rd2.y),.03));ta*=rdn_*(1.-f0_*f0_);auf=1.;}
   float op=(1.-exp(-ta/mu))*auf;bool gleich=(ro.y>0.)==(uS.y>0.);
   float bs=dot(z,uS),im=length(z-bs*uS);float sh=bs<0.?smoothstep(1.-max(uSw*(-bs),.012)-.012,1.+max(uSw*(-bs),.02)+.03,im):1.;sh*=ksh;
   float ph=.5*hg(vs,-.3)+.10*hg(vs,.55)+.035*hg(vs,.8);
   float br=gleich?ms/(ms+mu)*(1.-exp(-ta*(1./ms+1./mu))):(abs(mu-ms)<.01?ta/ms*exp(-ta/ms):ms/(mu-ms)*(exp(-ta/mu)-exp(-ta/ms)));br*=auf;
   vec3 rc=rg.rgb*rg.rgb*(max(br,0.)*ph*(gleich?.78:2.3)+(gleich?.0:.0045*op))*sh*sl*1.25;rc+=rg.rgb*rg.rgb*op*.0025*sl;rc*=.65+.35*rdn_;float kn=clamp(1.4-fw*260.,0.,1.);if(kn>0.)rc*=1.+kn*(.16*gn(vec3(r*420.,z.xz/r*9.))+.12*gn(vec3(r*1300.,z.xz/r*21.)));float opa=1.-pow(1.-op,2.4);
   bool vorn=cov>0.?tr<t:(tr<-b||b>=0.);
   if(vorn){col=rc+col*(1.-op);alp=opa+alp*(1.-opa);}else{col+=rc*(1.-alp);alp+=opa*(1.-alp);}
  }}}colA+=col;alpA+=alp;}
 if(uRi.w>.5){col=colA/float(rN);alp=alpA/float(rN);}
 if(uWg>.02||uWarp>0.){vec4 t1=tab(uTs*D),t0=tab(uTs);col*=t1.rgb/t0.rgb*exp2(clamp(t1.a-t0.a,-40.,8.));}
 o=vec4(col*uBel,alp);}`;

/* ---------- Sternscheibe ---------- */
G.sonne = KOPF + RAUSCH + LICHT + `
in vec2 vP;out vec4 o;uniform vec2 uTan;uniform mat3 uM;uniform vec3 uO;uniform float uPx,uTs,uZeit,uFleck,uSaat,uBel,uNah;
/* Zellen: Abstand zur Grenze und Kennzahl */
vec2 zelle(vec3 p){p-=.5;ivec3 c=ivec3(floor(p));vec3 f=fract(p);float a=9.,b=9.,k=0.;for(int i=0;i<8;i++){ivec3 g=ivec3(i&1,(i>>1)&1,i>>2);vec3 h=h33(c+g);vec3 r=vec3(g)+.36*sin(uZeit*.10*(.5+h)+h*6.283)-f;float d=dot(r,r);if(d<a){b=a;a=d;k=h.x;}else if(d<b)b=d;}return vec2(sqrt(b)-sqrt(a),k);}
float strecke(vec2 p,vec2 a,vec2 b){vec2 u=b-a,v=p-a;return length(v-u*clamp(dot(v,u)/max(dot(u,u),1e-9),0.,1.));}
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 v=wahr(a,D);if(D<=0.){o=vec4(0.);return;}vec3 rd=normalize(uM*v),ro=uO;float b=dot(ro,rd);vec3 pp=ro-b*rd;float q=length(pp),px=max(length(ro)-1.,.02)*uPx;if(b>=0.){o=vec4(0.);return;}
 float cov=clamp((1.-q)/(px*1.5)+.5,0.,1.);vec4 t0=tab(uTs);vec3 aus=vec3(0.);
 if(uNah>0.&&cov<1.&&q<1.42){ /* Bögen und Flammen am Rand */
  float h=max(0.,q-1.);vec3 n=pp/q;vec3 x1=normalize(cross(rd,abs(rd.y)<.9?vec3(0,1,0):vec3(1,0,0))),x2=cross(rd,x1);vec2 w=vec2(dot(pp,x1),dot(pp,x2));
  float gl=exp(-h/.005)*.22;
  float m=smoothstep(.05,.45,gn(n*4.1+uSaat)),hh=.006+.030*m;vec3 s=n*52.+uSaat;s+=gn3(n*11.+uSaat+h*9.)*2.2;float fa=.5+gn(s+uZeit*.03)*.9;gl+=max(0.,fa)*exp(-h/hh)*(.25+m)*.8;
  for(int i=0;i<9;i++){vec3 z=h33(ivec3(i,41,int(uSaat*13.)));float la=mix(-.75,.75,z.x),lo=z.y*6.283+float(i)*2.4;vec3 c=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));if(abs(dot(c,rd))>.55)continue;vec3 ta=normalize(cross(c,h33(ivec3(i,42,7))-.5));float br=mix(.05,.17,z.z),hoch=br*mix(.8,1.9,h33(ivec3(i,43,7)).x);if(length(w-vec2(dot(c,x1),dot(c,x2)))>max(hoch,br)*1.25+.05)continue;
   for(int k=0;k<3;k++){vec3 kz=h33(ivec3(i,44,k));float fk=1.-.42*kz.x*float(min(k,1));vec2 alt=vec2(0.);float d=9.,am=0.;for(int j=0;j<=12;j++){float u=float(j)/12.,sn=sin(3.14159*u);vec3 p=c*(.985+hoch*fk*pow(sn,.7))+ta*(-cos(3.14159*u))*br*fk;p+=br*.08*sn*sin(vec3(5.,8.,11.)*u+kz*6.283+uZeit*.02);vec2 y=vec2(dot(p,x1),dot(p,x2));if(j>0){float e=strecke(w,alt,y);if(e<d){d=e;am=u;}}alt=y;}
    float di=max(.0036,px*1.1)*(1.+1.2*gn(vec3(am*9.,float(i),float(k)+uZeit*.03)));gl+=(exp(-d*d/(di*di))*1.5+exp(-d/.013)*.2)*(.45+.55*smoothstep(-.3,.4,gn(vec3(am*7.-uZeit*.06,float(i)*3.,float(k)))))*mix(.25,1.,kz.y);}}
  vec3 fb=mix(uTs>7600.?vec3(.45,.40,1.):vec3(1.,.20,.05),pow(t0.rgb,vec3(1.8)),.35);aus=fb*gl*uNah*1.15*(1.-cov)*smoothstep(1.42,1.3,q);}
 if(cov<=0.){o=vec4(aus,min(1.,max(aus.r,aus.g)*.6));return;}
 float qq=min(q,.99999);vec3 P=normalize(ro+rd*(-b-sqrt(1.-qq*qq)));float mu=max(.0,-dot(P,rd));float z=uZeit*.03,fp=px/max(mu,.15);
 float hell=1.,Tk=1.;
 if(uNah>0.){vec3 s=P+gn3(P*5.+uSaat)*.05;
  float gross=fbm(P*3.3+uSaat-z*.1,5);float netz=0.;
  float w1=clamp(1.4-fp*30.,0.,1.),w2=clamp(1.4-fp*90.,0.,1.);
  if(w1>0.){vec2 c=zelle(s*38.+uSaat);netz+=w1*(smoothstep(.0,.35,c.x)-.62+.35*(c.y-.5));}
  if(w2>0.){vec2 c=zelle((s+gn3(P*40.)*.006)*96.+uSaat);netz+=w2*.95*(smoothstep(.0,.4,c.x)-.62+.4*(c.y-.5));}
  hell=max(.12,1.+(netz*.30+gross*.62)*uNah);Tk=1.+(netz*.045+gross*.07)*uNah;
  /* helle Fackeln, am Rand besser zu sehen */
  float fak=smoothstep(.25,.62,grat(P*3.6+uSaat+5.,5))*smoothstep(-.05,.3,gross);hell+=fak*.55*(1.-.55*mu)*uNah;}
 /* Flecken: Kern, Hof mit Fasern, in Gruppen nahe zwei Gürteln */
 float kern=0.,hof=0.;if(uFleck>0.&&uTs<7600.)for(int i=0;i<14;i++){vec3 y=h33(ivec3(i,51,int(uSaat*17.)));if(y.z>.25+uFleck*1.1)continue;vec3 g=h33(ivec3(i/3,52,int(uSaat*17.)));float la=(g.x<.5?-1.:1.)*mix(.12,.5,g.y)+(y.x-.5)*.12,lo=g.z*6.283+(y.y-.5)*.36;vec3 c=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));float r=mix(.012,.055,y.x*y.x)*(1.+uFleck),d=length(P-c)/r;if(d>2.6)continue;vec3 e=normalize(P-c+1e-5);d+=.22*gn((P-c)/r*1.6+y*9.)+.10*gn((P-c)/r*4.+y*9.)+.07*gn(e*11.+y*20.)*smoothstep(.4,1.2,d);kern=max(kern,smoothstep(.62,.46,d));hof=max(hof,smoothstep(1.12,.94,d)*(.8+.5*gn(e*15.+y*20.)));}
 hell*=mix(1.,.40,hof);hell=mix(hell,.05,kern);Tk*=1.-.09*hof-.14*kern;
 vec4 t=tab(uTs*Tk*(.84+.16*pow(mu,.5))*D);float r=.10+.90*pow(mu,.8);vec3 f=pow(t.rgb,vec3(mix(1.5,mix(3.4,.6,smoothstep(6600.,9500.,uTs)),uNah)))*exp2(clamp((t.a-t0.a)*.35,-40.,8.));float heiss=smoothstep(6600.,9500.,uTs),e=r*max(hell,.03)*mix(1.,.72,heiss*uNah);/* wie durch einen Filter: hell ist hellgelb, dunkel wird Glut */f*=mix(vec3(1.),mix(mix(vec3(1.,.22,.035),vec3(.10,.26,1.),heiss),mix(vec3(1.,.74,.36),vec3(.74,.88,1.),heiss),smoothstep(.05,1.05,e)),uNah);
 vec3 c=f*e*uBel*cov+aus;o=vec4(c,max(cov,min(1.,max(aus.r,aus.g)*.6)));}`;
/* Schein um einen nahen Stern: weich, ohne Strahlen, ohne Ring */
G.schein = KOPF + LICHT + `in vec2 vP;out vec4 o;uniform vec2 uTan;uniform vec3 uZ,uFb;uniform float uAng,uSt;void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float w=max(0.,acos(clamp(dot(a,uZ),-1.,1.))-uAng*.9);float s=uAng+.0022;float k=pow(s/(s+w),2.4)*.9+.035*exp(-w*13.);o=vec4(uFb*k*uSt,0.);}`;

/* ---------- Ring-Tabelle ---------- */
G.ring = KOPF + RAUSCH + `in vec2 vP;out vec4 o;uniform float uSaat,uSat,uLu;uniform vec3 uRf;
float fl(float x,int n,float f){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*gn(vec3(x*f,uSaat,float(i)*3.1));f*=2.1;a*=.62;}return s;}
float welle(float r,float r0,float w){float x=(r-r0)/w;return x<0.?0.:sin(x*x/900.+x/60.)*smoothstep(0.,40.,x)*exp(-x/170.);}
void main(){float u=vP.x*.5+.5,d;vec3 c=uRf;
 if(uSat>.5){float r=mix(74500.,136775.,u);float C=smoothstep(74500.,76500.,r)*smoothstep(92200.,91800.,r),B=smoothstep(91900.,92300.,r)*smoothstep(117700.,117450.,r),A=smoothstep(122050.,122250.,r)*smoothstep(136800.,136700.,r),Ca=smoothstep(117500.,117700.,r)*smoothstep(122300.,122100.,r);
  float n=fl(u,7,46.),n2=fl(u,5,240.);d=C*(.045+.07*max(0.,n+.25)+.05*smoothstep(.25,.4,n2))+B*clamp(.62+n*.55+n2*.32+.25*smoothstep(99000.,107000.,r),.2,1.25)+A*(.26+n*.09+n2*.06)+Ca*(.045+.05*max(0.,n2));
  /* Lücken und Dichtewellen an ihren wirklichen Abständen: Colombo, Maxwell, Huygens, Encke, Keeler; die Wellen laufen von der Störstelle nach außen und werden enger */
  float n3=fl(u,3,900.);d*=1.+n3*.42;d*=1.-.95*(1.-smoothstep(140.,180.,abs(r-133589.)));d*=1.-.9*(1.-smoothstep(14.,30.,abs(r-136505.)));d*=1.-.93*(1.-smoothstep(170.,220.,abs(r-117715.)));d*=1.-.93*(1.-smoothstep(105.,150.,abs(r-87491.)));d*=1.-.9*(1.-smoothstep(60.,95.,abs(r-77870.)));
  d+=B*0.+.55*(1.-smoothstep(25.,45.,abs(r-87510.)));
  {float w0=0.;w0+=welle(r,125270.,1.);w0+=welle(r,130700.,1.);w0+=welle(r,131900.,1.6);w0+=welle(r,134270.,1.);w0+=welle(r,96250.,1.2)*.6;d*=1.+w0*.55;}c=mix(c*vec3(.72,.66,.62),c,clamp(B+A*.7,0.,1.));c*=1.+n*.8+n2*.75+n3*.8;c=pow(max(c,0.),vec3(1.4));c=mix(c,vec3(dot(c,vec3(.34,.45,.21)))*vec3(1.04,.99,.95),.38);c=mix(c,c*vec3(1.05,.93,.8),B*smoothstep(-.1,.3,n));}
 else {float n=fl(u,6,9.),n2=fl(u,6,60.);d=.36+n*1.5+n2*.6+.35*fl(u+3.,4,22.);d*=smoothstep(0.,.05,u)*smoothstep(1.,.93,u);d*=mix(1.,smoothstep(.012,.03,abs(u-uLu)),.96);d*=smoothstep(-.42,-.12,fl(u+7.,3,5.));d=clamp(d,0.,1.2);c*=.9+n*.9+n2*.5;c=mix(c,c.zyx*vec3(.9,.95,1.05),clamp(.3+n*.9,0.,1.)*.4);}
 o=vec4(sqrt(clamp(c,0.,1.)),clamp(d*.7,0.,1.));}`;

/* ---------- Bildkette ---------- */
G.klein = KOPF + `in vec2 vP;out vec4 o;uniform sampler2D uT;uniform vec2 uP;uniform float uErst;void main(){vec2 q=vP*.5+.5;vec3 s=texture(uT,q).rgb*4.;s+=texture(uT,q+uP*vec2(1,1)).rgb+texture(uT,q+uP*vec2(-1,1)).rgb+texture(uT,q+uP*vec2(1,-1)).rgb+texture(uT,q+uP*vec2(-1,-1)).rgb;s/=8.;if(uErst>.5){s=min(s,vec3(24.));float l=max(s.r,max(s.g,s.b));/* unter einem hellen Himmel darf der Schein nirgends plötzlich beginnen */s*=mix(smoothstep(.55,1.6,l),.72*l*l/(l*l+2.6),clamp(uErst-1.,0.,1.));}o=vec4(s,1.);}`;
G.gross = KOPF + `in vec2 vP;out vec4 o;uniform sampler2D uT;uniform vec2 uP;uniform float uSt;void main(){vec2 q=vP*.5+.5;vec3 s=vec3(0.);s+=texture(uT,q+uP*vec2(-1,0)).rgb+texture(uT,q+uP*vec2(1,0)).rgb+texture(uT,q+uP*vec2(0,1)).rgb+texture(uT,q+uP*vec2(0,-1)).rgb;s+=2.*(texture(uT,q+uP*vec2(-.5,.5)).rgb+texture(uT,q+uP*vec2(.5,.5)).rgb+texture(uT,q+uP*vec2(.5,-.5)).rgb+texture(uT,q+uP*vec2(-.5,-.5)).rgb);o=vec4(s/12.*uSt,1.);}`;
G.schluss = KOPF + RAUSCH + `in vec2 vP;out vec4 o;uniform sampler2D uT,uG;uniform float uZeit,uSchw,uKorn;
void main(){vec2 q=vP*.5+.5;vec3 c=texture(uT,q).rgb+texture(uG,q).rgb*.32;c*=1.-.16*dot(vP,vP)*.5;
 /* Helles läuft weich ins Weiße, der Farbton bleibt lange stehen */
 float l=max(c.r,max(c.g,c.b));if(l>0.){float m=1.-exp(-l*1.05);vec3 h=c/l;h=mix(h,vec3(1.),smoothstep(1.2,14.,l)*.82);c=h*m;}
 c*=uSchw;c=mix(c*12.92,1.055*pow(max(c,vec3(0.0031308)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
 vec3 n=h33(ivec3(gl_FragCoord.xy,int(uZeit*24.)));c+=(n.x-n.y)*(uKorn*(.35+.65*sqrt(max(c.g,0.))))+(n.z-.5)/255.;o=vec4(c,1.);}`;
U.wglsl.fertig();
})(typeof window !== 'undefined' ? window : globalThis);
