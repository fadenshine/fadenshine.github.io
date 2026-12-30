/* Universum · Schattierer für das schwarze Loch und die Nebel. Lädt vor glsl.js: LINSE wird dort in Himmel und Sterne eingesetzt. */
(function (W) {
'use strict';
var U = W.U, X = U.wglsl = {}, L = U.wunder.linse;
/* Licht am Loch vorbei. uLoch: Richtung (Kameraraum), halber Winkel des Dunkels. Tabelle aus wunder.js: Zeile 0 Blick -> Himmel, Zeile 1 Stern -> zwei Bilder */
X.LINSE = `
uniform vec4 uLoch;uniform sampler2D uLin;
vec4 lz(float x,int y){x=clamp(x,0.,1.)*${(L.N - 1).toFixed(1)};float i=min(floor(x),${(L.N - 2).toFixed(1)});return mix(texelFetch(uLin,ivec2(int(i),y),0),texelFetch(uLin,ivec2(int(i)+1,y),0),x-i);}
vec2 blickL(float w){return lz(1.+log(max(1e-9,(w-uLoch.w)/(3.14159265-uLoch.w)))/${L.LOG.toFixed(1)},0).xy;}
float winkelL(vec3 n,out vec3 q){float c=dot(n,uLoch.xyz);q=n-uLoch.xyz*c;float s=length(q);if(s<1e-6){q=normalize(cross(uLoch.xyz,vec3(.31,.87,.38)));}else q/=s;return atan(s,c);}
`;
X.fertig = function () {
var G = U.glsl, t = G.teile, KOPF = t.KOPF, RAUSCH = t.RAUSCH, LICHT = t.LICHT;
/* feines Rauschen, nahtlos wiederholbar */
G.nebelfein = KOPF + RAUSCH + `
in vec2 vP;out vec4 o;uniform float uZ;
float pk(ivec3 i,vec3 f,int n){return gk(((i%n)+n)%n+n*7,f);}
float pn(vec3 p,int n){p*=float(n);ivec3 i=ivec3(floor(p));vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(pk(i,f,n),pk(i+ivec3(1,0,0),f-vec3(1,0,0),n),u.x),mix(pk(i+ivec3(0,1,0),f-vec3(0,1,0),n),pk(i+ivec3(1,1,0),f-vec3(1,1,0),n),u.x),u.y),
            mix(mix(pk(i+ivec3(0,0,1),f-vec3(0,0,1),n),pk(i+ivec3(1,0,1),f-vec3(1,0,1),n),u.x),mix(pk(i+ivec3(0,1,1),f-vec3(0,1,1),n),pk(i+ivec3(1,1,1),f-vec3(1,1,1),n),u.x),u.y),u.z);}
void main(){vec3 p=vec3(vP*.5+.5,uZ);float a=pn(p,4)+.55*pn(p,8)+.3*pn(p,16);float r=0.,w=.5;for(int n=5;n<40;n*=2){float g=1.-2.*abs(pn(p,n));r+=g*g*w;w*=.5;}
 o=vec4(clamp(a*.75+.5,0.,1.),clamp(r,0.,1.),0.,1.);}`;
/* Gestalt eines Nebels in ein Raumbild rechnen: r Wasserstoff, g Sauerstoff, b Streulicht, a Staub (alle als Wurzel) */
G.nebelbau = KOPF + RAUSCH + `
in vec2 vP;out vec4 o;uniform float uZ;uniform int uTyp;uniform vec3 uS,uK;uniform vec4 uZz;
float sm(float a,float b,float x){return smoothstep(a,b,x);}
/* Gas und Staub an einem Ort; okt spart beim Schattenwurf */
vec2 stoff(vec3 p,int okt){
 vec3 s=uS,e0=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60)*p;float l=length(p);
 if(uTyp==1){/* abgelegte Hülle: zwei Lappen, ein dichter Ring, Knoten mit Schweif nach außen */
  float th=abs(p.y)/max(l,1e-3);vec3 w=p+.06*gn3(e0*1.7+s)+.045*gn3(p*4.1-s);float lw=length(w);
  float r1=mix(.34,.60,pow(th,1.5)*(.35+.65*uZz.x))*(1.+.10*gn(p/max(l,.05)*2.2+s));
  float sch=exp(-pow((lw-r1)/.055,2.))*(1.25-1.12*sm(.15,.9,th))*max(.12,1.+1.1*gn(p*2.1+s*1.7))+.05*sm(r1+.02,r1-.12,lw)*sm(.02,.22,lw);
  vec3 d=p/max(l,1e-3);float strahl=grat(d*5.5+s,okt)*.75+.35*gn(vec3(d*13.)+s);
  float hof=sm(.98,.55,lw+.06*gn(d*4.+s))*sm(r1,r1+.05,lw)*pow(max(0.,strahl-.18),1.6)*.42*(1.1-th)*sm(-.35,.45,gn(p*1.6-s));
  float kn=pow(max(0.,gn(vec3(d*15.)+s*2.)-.18),1.2)*sm(r1-.09,r1-.02,lw)*sm(r1+.22,r1+.02,lw)*3.;
  float g=sch*(.16+1.5*max(0.,.15+fbm(w*4.+s,okt)*1.2+(grat(w*3.+s,okt)-.4)*.9))+hof+kn*.5;return vec2(g,kn*1.4+sch*.10);}
 vec3 w=p+.20*gn3(p*1.6+s)+.075*gn3(p*4.3-s);
 /* Umriss: gedrehtes, mehrstufiges Rauschen, sonst schimmert das Rechengitter als Kasten durch */
 vec3 e=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60)*(p+.22*gn3(p.yzx*2.1-s)+.4*(w-p));
 float env=sm(1.,.34,l*(1.+.42*gn(e*1.15+s*1.3)+.30*gn(e.zxy*2.6-s)+.16*gn(e*5.7+s))+.12);env*=mix(1.,sm(1.,.3,l+.10*gn(e.yzx*3.3-s)),.85);float zaus=.34*gn(e*1.05+s*1.3)+.24*gn(e.zxy*2.3-s)+.15*gn(e.yzx*4.9+s);float rn=l*1.35-.60-zaus*2.5;
 if(uTyp==2){w=e0+.15*gn3(e0.zxy*1.9+s.zxy)+.07*gn3(e0.yzx*4.7-s);env=sm(.97,.12,l+.22*gn(e.zxy*1.9+s.yzx)+.12*gn(e0*4.1-s));/* Staub: lange Fahnen, vom Licht gekämmt */
  vec3 k=vec3(w.x*1.1,w.y*3.6+.9*gn(w*1.4+s),w.z*2.1);float g=grat(k*1.5+s,okt),b=fbm(w*2.1+s,okt);
  float st=env*pow(max(0.,.05+g*.72+b*1.25-.22),1.7)*1.6;return vec2(st,st);}
 vec3 z=p-uK;float r=length(z);vec3 d=z/max(r,1e-3);
 float g=grat(w*2.2+s,okt),b=fbm(w*1.9+s,okt);
 /* der heiße Stern hat eine Höhle freigeblasen, zu einer Seite ist sie aufgerissen */
 float off=sm(.1,.95,dot(d,normalize(uS+vec3(0,.01,0))));float rc=.27+.16*gn(d*1.5+s)+.09*gn(d*4.+s)+.42*off;
 float wand=sm(rc-.035,rc+.05,r+.05*b);
 float roh=max(0.,.30+b*1.35+(g-.42)*1.15-max(0.,rn)*1.5);env=sm(1.,.80,l+.08*zaus);
 float gas=env*wand*pow(roh,1.9)*1.9+env*sm(.35,-.1,rn)*.022*(1.-wand)*sm(.02,.1,r);
 /* Finger aus dichtem Staub, die zum Stern zeigen */
 float fi=max(0.,grat(d*3.1+s*1.7+.35*w,min(okt,4))-.50)*sm(rc-.13,rc+.10,r)*sm(rc+.42,rc+.16,r)*4.2;
 float st=env*(pow(max(0.,b*1.5+g*.8-.33),1.5)*1.5*sm(rc-.05,rc+.22,r)*sm(.55,.0,rn)+fi*sm(-.1,.25,b+.12)*sm(.6,.1,rn));
 return vec2(gas+st*.35,st);}
void main(){vec3 p=vec3(vP,uZ*2.-1.);float l=length(p);if(l>1.){o=vec4(0.);return;}
 vec2 q=stoff(p,6);vec3 z=p-uK;float r=length(z);
 /* wie viel Licht des Sterns kommt hier noch an */
 float tau=0.;const int N=16;for(int i=0;i<N;i++){vec2 k=stoff(uK+z*(float(i)+.5)/float(N),3);tau+=(k.y*9.+k.x*(uTyp==2?0.:1.6))*r/float(N);}
 float li=exp(-tau);float ha=0.,ox=0.,re=0.,st=q.y;
 if(uTyp==1){float io=exp(-pow(r/.42,3.));ox=pow(q.x,1.25)*io*2.1;ha=pow(q.x,1.35)*(1.-.88*io)*(.35+.65*li)*1.35;re=0.;st*=.8;}
 else if(uTyp==2){re=pow(q.x,1.5)*li/(r*r*7.+.10)*1.35;st*=.9;}
 else{float s=li/(r*r*3.2+.22);float fr=max(0.,stoff(p,4).x-stoff(p-z/max(r,.01)*.030,4).x);float in0=exp(-pow(r/.36,2.));ha=(pow(q.x,1.8)*1.25+fr*(.8+2.2*q.x)*1.6)*s*1.5*(1.-.80*in0);ox=(pow(q.x,1.3)+fr*.7)*s*in0*1.9;re=(q.y*.8+.10*q.x)*s*.40;}
 float rand=smoothstep(1.,.9,l);o=sqrt(clamp(vec4(ha,ox,re,st)*rand/vec4(3.,3.,3.,3.),0.,1.));}`;
/* Lichtweg durch das Raumbild */
G.nebel = KOPF + LICHT + X.LINSE + `
in vec2 vP;out vec4 o;uniform highp sampler3D uV,uF;uniform sampler2D uLi;uniform mat3 uKam,uN;uniform vec3 uO;uniform vec2 uTan;uniform float uT,uHell,uDicht,uPx;uniform int uTyp;
void main(){vec3 a=normalize(vec3(vP*uTan,-1.));float D;vec3 n=wahr(a,D);o=vec4(0.);if(D<=0.)return;
 if(uLoch.w>0.){vec3 q;float w=winkelL(n,q);if(w<=uLoch.w)return;vec2 e=blickL(w);n=uLoch.xyz*cos(e.x)+q*sin(e.x);D*=e.y;}
 vec3 d=uN*(uKam*n);float b=dot(uO,d),c=dot(uO,uO)-1.,h=b*b-c;if(h<=0.)return;h=sqrt(h);float t0=max(0.,-b-h),t1=-b+h;if(t1<=0.)return;
 float x=clamp(log(D/.1)/log(100.),0.,1.);vec3 cH=texture(uLi,vec2(x,.25)).rgb,cO=texture(uLi,vec2(x,.75)).rgb;
 vec4 k=tab(uT*D);vec3 cS=pow(k.rgb,vec3(1.7))*exp2(clamp((k.a-tab(uT).a)*.3,-20.,5.));
 float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 const int N=52;vec3 L=vec3(0.),T=vec3(1.);float e=t0>0.?1.05:1.75,l=t1-t0,vor=t0;
 for(int i=0;i<N;i++){float t2=t0+l*pow((float(i)+1.)/float(N),e),dt=t2-vor,t=vor+dt*ig;vor=t2;vec3 p=uO+d*t;
  vec4 v=texture(uV,p*.5+.5);v*=v*3.;if(v.x+v.y+v.z+v.w<.002)continue;
  /* nah dran kommt feine Zeichnung dazu, fern mittelt sie sich weg */
  float fo=max(dt*.35,t*uPx);vec2 f=textureLod(uF,p*2.3+.1,log2(max(1.,fo*2.3*64.))).xy,f2=textureLod(uF,p*8.7,log2(max(1.,fo*8.7*64.))).xy,f3=textureLod(uF,p*29.+.3,log2(max(1.,fo*29.*64.))).xy;
  float g=exp((1.+.8*exp(-t*2.5))*((f.x-.5)*2.8+(f.y-.42)*4.2+(f2.x-.5)*2.2+(f2.y-.42)*4.0+(f3.x-.5)*1.5+(f3.y-.42)*2.6));v*=vec4(g,mix(1.,g,.6),g,pow(g,1.35));
  vec3 em=cH*v.x*1.25+cO*v.y*1.15+cS*v.z*(uTyp==2?1.7:.9);
  vec3 ta=vec3(.78,1.,1.28)*(v.w*uDicht)*dt;vec3 s=exp(-ta);
  L+=T*em*dt*(.5+.5*s);T*=s;if(T.g<.01)break;}
 /* zurückhaltend wie auf lange belichteten Platten: Helles wird gestaucht, Farbe bleibt gedämpft */
 L*=uHell;float y=dot(L,vec3(.3,.59,.11));L=max(vec3(0.),mix(vec3(y),L,1.28))*vec3(1.04,1.,.86);L/=1.+.55*y;
 o=vec4(L,1.-T.g);}`;
G.nebelauf = KOPF + `in vec2 vP;out vec4 o;uniform sampler2D uT;uniform vec2 uP;void main(){vec2 q=vP*.5+.5;o=(texture(uT,q)*4.+2.*(texture(uT,q+uP*vec2(1.4,.5))+texture(uT,q+uP*vec2(-.5,1.4))+texture(uT,q+uP*vec2(-1.4,-.5))+texture(uT,q+uP*vec2(.5,-1.4)))+texture(uT,q+uP*vec2(2.,-2.))+texture(uT,q+uP*vec2(2.,2.))+texture(uT,q+uP*vec2(-2.,2.))+texture(uT,q+uP*vec2(-2.,-2.)))/16.;}`;
};
})(window);
