/* ================= Intro de Mundo Quarks =================
   Un protón (u, u, d) en 3D: tres quarks de plasma unidos por cuerdas de gluones, dibujado con WebGL2 y sin librerías.
   Interacción: se arrastran los quarks (la cuerda se estira y tira), se gira la escena arrastrando el fondo,
   al tocar un quark intercambia su color con otro mediante un gluon, y un toque en el espacio produce una onda.
   Al pulsar «INGRESAR» el protón colapsa y se abre un portal que deja ver la portada.
   - Se muestra una vez por sesión del navegador; no aparece si la URL trae un ancla (#contacto, etc.).
   - Con «?intro» en la URL se fuerza (para probarla).
   - Sin JavaScript o si algo falla, la portada queda accesible: el telón tiene un tiempo límite.
   - Sin WebGL2 quedan el título y el botón sobre un fondo fijo. */
(function () {
  'use strict';
  var root = document.documentElement, KEY = 'mq-intro-vista';
  var forzar = /[?&]intro\b/.test(location.search);
  var vista = false;
  try { vista = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  if (!forzar && (vista || location.hash)) return;

  root.classList.add('mqi-on', 'mqi-wait');
  var failsafe = setTimeout(limpiar, 4000);
  function limpiar() { root.classList.remove('mqi-on', 'mqi-wait'); }
  var reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function armar() {
    try { montar(); clearTimeout(failsafe); }
    catch (e) {
      clearTimeout(failsafe);
      var o = document.getElementById('mq-intro'); if (o) o.remove();
      Array.prototype.forEach.call(document.querySelectorAll('[data-mqi-inerte]'), soltar);
      limpiar();
    }
  }
  function soltar(el) {
    var v = el.getAttribute('data-mqi-inerte'); el.removeAttribute('data-mqi-inerte'); el.removeAttribute('inert');
    if (v) el.setAttribute('aria-hidden', v); else el.removeAttribute('aria-hidden');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armar); else armar();

  // ==================================================== shaders
  var RUIDO = [
    'float h1(float n){return fract(sin(n*127.1)*43758.5453);}',
    'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float h3(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
    'float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}',
    'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);',
    ' return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),',
    '  mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}',
    'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}'
  ].join('\n');
  var CAB = '#version 300 es\nprecision highp float;precision highp int;\n';

  // geometría compartida: quarks, cuerdas y proyección en perspectiva (unidad = media altura de pantalla)
  var ESCENA = [
    'uniform float uAsp,uT,uAp,uCol,uPx;uniform vec3 uQ[3];uniform float uRad[3];uniform vec3 uC[3];uniform vec3 uTens;uniform vec2 uM;uniform vec3 uPul;uniform mat3 uR;',
    'const float TAU=6.2831853;',
    'vec2 proy(vec3 p){return p.xy*4./(4.-min(p.z,3.4));}',
    // el cursor aparta suavemente la luz
    'vec2 cursor(vec2 q){vec2 d=q-uM;float r=length(d)+1e-4;return q+d/r*.07*exp(-r*r*22.)*(1.-uCol);}',
    'void marco(int k,out vec3 A,out vec3 B,out vec3 o,out vec3 b){int j=(k+1)%3;A=uQ[k];B=uQ[j];vec3 c=(uQ[0]+uQ[1]+uQ[2])/3.;vec3 d=normalize(B-A+1e-5);o=(A+B)*.5-c;o=normalize(o-d*dot(o,d)+vec3(0,1e-4,0));b=cross(d,o);}',
    'vec3 cuerda(int k,float n,float s){vec3 A,B,o,b;marco(k,A,B,o,b);float L=length(B-A),e=sin(3.14159*s),T=uTens[k];',
    ' float gi=mod(n,2.)<.5?1.:-1.,vu=1.+mod(n,3.)*.5;float an=gi*(s*vu*TAU+uT*(.5+.5*h1(n+3.)))+n*2.399;',
    ' float am=n<2.?.012:(.03+.075*h1(n+9.));am*=(1.-.65*T)*(1.+.25*sin(uT*1.3+n));',
    ' return mix(A,B,s)+o*L*.17*(1.-.75*T)*e+(o*cos(an)+b*sin(an))*am*e+(o*sin(s*40.-uT*22.))*.012*T*e;}'
  ].join('\n');

  var VS_PLENO = CAB + 'out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}';

  // fondo: nebulosa, dos galaxias espirales y estrellas; se dibuja una sola vez en una textura
  var FS_FONDO = CAB + RUIDO + [
    'in vec2 uv;out vec4 o;uniform float uAsp;uniform vec2 uTam;',
    'vec3 galaxia(vec2 p,float R,float ang,float incl,vec3 frio,float sem){',
    ' float c=cos(ang),s=sin(ang);p=mat2(c,-s,s,c)*p;p.y/=incl;float r=length(p)/R;if(r>1.7)return vec3(0);float th=atan(p.y,p.x);',
    ' float w=th*2.-log(r+.04)*5.2;float nn=fbm(p/R*5.+sem),fino=fbm(p/R*17.+sem*2.);',
    ' float br=pow(.5+.5*cos(w+(nn-.5)*2.6),2.2);float polvo=smoothstep(.45,.8,.5+.5*cos(w+1.1+(nn-.5)*3.))*smoothstep(.1,.35,r);',
    ' float caida=exp(-r*2.5);float d=caida*(.42+1.5*br*(.35+1.3*fino))*(1.-.72*polvo);d*=smoothstep(1.7,.7,r);',
    ' vec3 col=mix(vec3(1.,.8,.62),frio,smoothstep(.03,.5,r));',
    ' vec3 g=col*d*1.35;float nud=smoothstep(.66,.8,n2(p/R*26.+sem))*br*caida*smoothstep(.15,.4,r);g+=vec3(1.,.35,.6)*nud*1.3;',
    ' float gr=h2(floor(p/R*150.));g+=mix(vec3(1),frio,.5)*step(.975,gr)*br*caida*1.4;',
    ' float bul=length(p*vec2(1.,incl*1.25))/R;g+=vec3(1.,.86,.68)*(exp(-bul*bul*170.)*1.5+exp(-bul*11.)*.65);return g;}',
    'void main(){vec2 p=(uv*2.-1.)*vec2(uAsp,1.)*1.12;float v=uAsp<1.?1.:0.;',
    ' vec2 q=p*.85+vec2(4.3,1.7);vec2 w=vec2(fbm(q),fbm(q+5.2));float f=fbm(q+2.6*w+1.3),f2=fbm(q*2.2+3.*w+8.);',
    // nubes: violeta a los lados, cálida abajo a la izquierda, azul al centro
    ' float e=max(uAsp,.6);float izq=exp(-pow((p.x+e*.82)/(.55*e*.7),2.))*(.55+.45*smoothstep(.9,-.6,p.y));float der=exp(-pow((p.x-e*.9)/(.45*e*.7),2.))*exp(-pow((p.y+.05)/.75,2.));',
    ' float ab=exp(-pow((p.y+.95)/.55,2.))*.6;float m=clamp(izq+der*.8+ab,0.,1.3);',
    ' float den=smoothstep(.36,.82,f)*m;float fil=pow(1.-abs(2.*f2-1.),5.)*smoothstep(.38,.7,f)*m;',
    ' vec3 c=vec3(.006,.010,.030)+vec3(.010,.022,.06)*exp(-dot(p,p)*.6);',
    ' vec3 tono=mix(vec3(.10,.10,.42),vec3(.32,.11,.44),smoothstep(.4,.65,w.x));tono=mix(tono,vec3(.62,.2,.22),smoothstep(.45,.7,w.y)*izq*smoothstep(.2,-.8,p.y));',
    ' c+=tono*den*.55+mix(vec3(.3,.35,1.),vec3(1.,.5,.6),w.y)*fil*.30;c*=1.-.55*smoothstep(.5,.72,fbm(q*1.7+20.))*m;',
    ' c+=galaxia(p-mix(vec2(uAsp*.66,.55),vec2(uAsp*.62,.60),v),mix(.50,.27,v),-.42,.52,vec3(.55,.6,1.),3.);',
    ' c+=galaxia(p-mix(vec2(-uAsp*.63,.63),vec2(-uAsp*.72,.50),v),mix(.27,.13,v),.5,.6,vec3(.32,.5,1.),11.)*.75;',
    // estrellas en tres capas
    ' for(int k=0;k<3;k++){float es=(k==0?95.:k==1?48.:15.);vec2 g=p*es+float(k)*17.,id=floor(g),r=vec2(h2(id+.5),h2(id+7.7));float z=h2(id+3.3);',
    '  vec2 dd=fract(g)-.2-.6*r;float dist=length(dd)/es;float px=2./uTam.y;float br=step(k==2?.82:k==1?.86:.90,z)*pow(h2(id+9.1),k==2?1.5:3.);',
    '  vec3 t=mix(vec3(.62,.76,1.),vec3(1.,.8,.66),step(.8,h2(id+1.9)));c+=t*br*(exp(-pow(dist/(px*(k==2?1.3:.8)),2.))*1.1+(k==2?.10*exp(-dist/(px*4.)):0.));}',
    ' o=vec4(c,1);}'
  ].join('\n');

  var FS_COPIA = CAB + 'in vec2 uv;out vec4 o;uniform sampler2D uS;uniform vec2 uD;uniform float uK;void main(){o=vec4(texture(uS,(uv-.5)*uK+.5+uD).rgb,1);}';

  // estrellas cercanas: titilan y tienen más paralaje que el fondo
  var VS_ESTR = CAB + RUIDO + ESCENA + [
    'uniform vec2 uPar;out float vA;out vec3 vC;void main(){float i=float(gl_VertexID);float z=.25+.75*h1(i+.7);vec2 p=vec2(h1(i)*2.-1.,h1(i+50.)*2.-1.)*vec2(uAsp,1.)*1.15;',
    ' p+=uPar*z*3.5;p*=1.+uCol*uCol*z*2.5;gl_Position=vec4(p.x/uAsp,p.y,0,1);float tw=.5+.5*sin(uT*(.5+2.*h1(i+9.))+i);vA=z*(.25+.75*tw)*uAp;vC=mix(vec3(.6,.75,1.),vec3(1.,.85,.75),step(.75,h1(i+4.)));gl_PointSize=(2.+z*5.*h1(i+2.))*uPx;}'
  ].join('\n');
  var FS_PUNTO = CAB + 'in float vA;in vec3 vC;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);o=vec4(vC*vA*(exp(-r*5.)+exp(-r*30.)*1.5)*smoothstep(1.,.6,r),0);}';

  // cintas de luz: uModo 0 = cuerdas de gluones, 1 = órbitas grandes, 2 = anillos de cada quark
  var VS_CINTA = CAB + RUIDO + ESCENA + [
    'uniform int uModo;uniform float uNS;out float vL;out float vA;out vec3 vC;',
    'vec3 anillo(int k,float n,float s,out float zr){float a=s*TAU;float R=uRad[k]*(1.22+.17*n);float ti=1.05+.75*h1(n+float(k)*7.),gi=n*1.9+float(k)*1.3+uT*(.25+.12*n)*(mod(n,2.)<.5?1.:-1.);',
    ' vec3 p=vec3(cos(a),sin(a),0.)*R;float c=cos(ti),q=sin(ti);p=vec3(p.x,p.y*c,p.y*q);c=cos(gi);q=sin(gi);p=vec3(p.x*c-p.y*q,p.x*q+p.y*c,p.z);p=uR*p;zr=p.z;return uQ[k]+p;}',
    'vec3 orbita(int k,float n,float s){int j=(k+1)%3;vec3 A=uQ[k],B=uQ[j],c=(A+B)*.5,d=(B-A)*.5;vec3 cc=(uQ[0]+uQ[1]+uQ[2])/3.;c=mix(c,cc,.38);float a=s*TAU+.4;',
    ' vec3 e=normalize(cross(normalize(d+1e-5),uR*normalize(vec3(.25,.35+.3*float(k),1.))));float L=length(d);float r=1.+.016*(n-2.)+.012*sin(a*3.+uT*.5+n);',
    ' return c+(d*1.42*cos(a)+e*L*(.62-.06*float(k))*sin(a))*r+(uR*vec3(0,0,1))*L*.45*sin(a+float(k)*2.);}',
    'vec3 punto(int id,float s,out float zr){zr=1.;if(uModo==0)return cuerda(id%3,float(id/3),s);if(uModo==1)return orbita(id%3,float(id/3),s);return anillo(id%3,float(id/3),s,zr);}',
    'void main(){int id=gl_InstanceID,k=id%3,j=(k+1)%3;float n=float(id/3),seg=float(gl_VertexID/2),lado=float(gl_VertexID%2)*2.-1.;float s=seg/uNS;float zr,z2;',
    ' vec3 P=punto(id,s,zr),P2=punto(id,s+.004,z2);vec2 a=cursor(proy(P)),b=cursor(proy(P2));vec2 t=normalize(b-a+1e-6);float w;float al;vec3 c;',
    ' if(uModo==0){float gr=smoothstep(0.,.25,uAp*1.25-abs(s-.5)*0.-s*1.);w=n<1.?.0075:(n<2.?.005:.0021+.0016*h1(n));c=mix(uC[k],uC[j],smoothstep(.12,.88,s));if(mod(n,5.)==3.)c=mix(c,vec3(1.,.78,.35),.75);c=mix(c,vec3(1),n<2.?.28:.08);',
    '  float fl=.55+.45*sin(s*18.-uT*(2.+n*.3)+n*3.);al=(n<1.?1.05:n<2.?.55:.42*fl)*gr;float p=uPul[k];al+=p>-.5?2.6*exp(-pow((s-p)/.055,2.)):0.;w*=1.+(p>-.5?1.6*exp(-pow((s-p)/.055,2.)):0.);al*=1.+.8*uTens[k];}',
    ' else if(uModo==1){w=n<1.?.0062:.0017;c=uC[k];float h=fract(s-uT*(.07+.012*float(k))-float(k)*.31);float col=exp(-(1.-h)*4.5);al=(n<1.?.10+1.0*col:.07+.42*col)*smoothstep(0.,.02,1.-h);c=mix(c,vec3(1),(n<1.?.6:.2)*col*col);al*=smoothstep(0.,.3,uAp*1.3-s);w*=.5+.9*col;}',
    ' else{w=.0024+.0016*h1(n);c=mix(uC[k],vec3(1),.3);float h=fract(s*1.-uT*(.35+.1*n)+n*.4);al=.22+.85*exp(-(1.-h)*3.5);al*=smoothstep(0.,.02,1.-h)*uAp;vec2 dd=proy(P)-proy(uQ[k]);float den=smoothstep(uRad[k]*1.02,uRad[k]*.9,length(dd));al*=mix(1.,.1,den*step(zr,0.));}',
    ' float pr=4./(4.-min(P.z,3.));w=max(w*pr*3.,uPx*.0032);al*=mix(.55,1.2,smoothstep(-.6,.5,P.z));a+=vec2(-t.y,t.x)*lado*w;vL=lado;vA=al*(1.-uCol*.4);vC=c;gl_Position=vec4(a.x/uAsp,a.y,0,1);}'
  ].join('\n');
  var FS_CINTA = CAB + 'in float vL;in float vA;in vec3 vC;out vec4 o;void main(){float d=vL*vL;float f=exp(-d*26.)+.22*exp(-d*4.)*(1.-d);o=vec4((vC*f+vec3(1)*exp(-d*60.)*.25)*vA,0);}';

  // chispas que viajan por las cuerdas y alrededor de los quarks
  var VS_CHISPA = CAB + RUIDO + ESCENA + [
    'out float vA;out vec3 vC;void main(){float i=float(gl_VertexID);int k=gl_VertexID%3,j=(k+1)%3;vec3 P;float a;float r=h1(i+.3);',
    ' if(gl_VertexID%5<3){float s=fract(h1(i)+uT*(.05+.12*r)*(r<.5?1.:-1.));P=cuerda(k,floor(2.+12.*h1(i+5.)),s)+(vec3(h1(i+6.),h1(i+7.),h1(i+8.))-.5)*.09*sin(s*3.14159);vC=mix(uC[k],uC[j],s);a=sin(3.14159*s);}',
    ' else{float v=fract(h1(i)+uT*(.12+.25*r));float th=h1(i+1.)*TAU+uT*.3,z=h1(i+2.)*2.-1.;float q=sqrt(1.-z*z);P=uQ[k]+vec3(q*cos(th),q*sin(th),z)*uRad[k]*(1.02+v*1.25);vC=uC[k];a=sin(3.14159*v)*.9;}',
    ' vec2 p=cursor(proy(P));gl_Position=vec4(p.x/uAsp,p.y,0,1);vC=mix(vC,vec3(1),.35);vA=a*uAp*(.35+.9*h1(i+3.));gl_PointSize=(2.+5.5*r*r)*uPx*4./(4.-min(P.z,3.));}'
  ].join('\n');

  // quark: esfera de plasma trazada en el fragment shader
  var VS_QUARK = CAB + RUIDO + ESCENA + 'out vec2 vP;flat out int vK;uniform int uK;void main(){vec2 e=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP=e*4.;vK=uK;vec2 c=proy(uQ[uK])+vP*uRad[uK]*4./(4.-uQ[uK].z);gl_Position=vec4(c.x/uAsp,c.y,0,1);}';
  var FS_QUARK = CAB + RUIDO + [
    'in vec2 vP;flat in int vK;out vec4 o;uniform float uT,uHov,uVis;uniform vec3 uCo;uniform mat3 uR;',
    'float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+1.7;a*=.5;}return s;}',
    'float venas(vec3 p){float w=fb(p*1.3+uT*.12);return pow(1.-abs(2.*fb(p*1.9+w*2.2-uT*.1)-.94),9.);}',
    'void main(){float r=length(vP);float t=uT;vec3 bl=mix(uCo,vec3(1),.30);',
    ' float ha=exp(-max(r-1.,0.)*2.1)*.30+exp(-max(r-1.,0.)*7.)*.42;ha*=smoothstep(4.,2.2,r);vec3 c=uCo*ha*(1.+.45*uHov);float a=0.;',
    ' if(r<1.02){float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(vP,z);float an=t*.35+float(vK)*2.;mat2 g=mat2(cos(an),-sin(an),sin(an),cos(an));',
    '  vec3 f=transpose(uR)*n;f.xz=g*f.xz;vec3 b=transpose(uR)*vec3(vP,-z);b.xz=g*b.xz;vec3 m=transpose(uR)*vec3(vP,z*.35);m.xz=g*m.xz;',
    '  float s=float(vK)*13.;float v=venas(f*1.15+s),vb=venas(b*1.15+s+4.),vm=venas(m*1.7+s+9.);float nu=fb(f*2.2+s+t*.15);',
    '  float fr=pow(1.-z,2.6);vec3 d=uCo*(.07+.42*nu*nu);d+=uCo*vb*.22*z;d+=bl*vm*.42*z;d+=bl*v*.52*(.35+.65*z);',
    '  d+=uCo*fr*1.0+bl*pow(1.-z,7.)*.5;float pu=.9+.1*sin(t*2.3+s);d+=mix(uCo,vec3(1),.75)*exp(-r*r*20.)*1.15*pu+uCo*exp(-r*r*3.6)*.55*pu;',
    // reflejos de vidrio
    '  vec3 l=normalize(vec3(-.45,.7,.55));float sp=pow(max(dot(n,l),0.),46.);d+=vec3(1)*sp*.75;float ar=smoothstep(.80,.88,r)*smoothstep(.97,.9,r)*smoothstep(.35,.95,dot(normalize(vP+1e-4),normalize(vec2(-.5,.85))));d+=bl*ar*.38;',
    '  float bo=smoothstep(1.02,.985,r);c=mix(c,d*(1.+.25*uHov),bo);a=bo*.80;}',
    ' o=vec4(c*uVis,a*uVis);}'
  ].join('\n');

  var FS_CLARO = CAB + 'in vec2 uv;out vec4 o;uniform sampler2D uS;uniform vec2 uP;void main(){vec3 c=(texture(uS,uv+uP*vec2(-1,-1)).rgb+texture(uS,uv+uP*vec2(1,-1)).rgb+texture(uS,uv+uP*vec2(-1,1)).rgb+texture(uS,uv+uP).rgb)*.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.28,1.,l),1);}';
  var FS_DESEN = CAB + 'in vec2 uv;out vec4 o;uniform sampler2D uS;uniform vec2 uP;void main(){vec3 c=texture(uS,uv).rgb*.227;c+=(texture(uS,uv+uP*1.385).rgb+texture(uS,uv-uP*1.385).rgb)*.316;c+=(texture(uS,uv+uP*3.231).rgb+texture(uS,uv-uP*3.231).rgb)*.0703;o=vec4(c,1);}';

  // composición: resplandor, ondas, estiramiento radial y portal de salida
  var FS_FINAL = CAB + RUIDO + [
    'in vec2 uv;out vec4 o;uniform sampler2D uS,uB1,uB2;uniform float uAsp,uT,uWarp,uPor,uEnt;uniform vec3 uW[3];',
    'void main(){vec2 as=vec2(uAsp,1.),p=(uv*2.-1.)*as,des=vec2(0);float br=0.;',
    ' for(int i=0;i<3;i++){if(uW[i].z<0.)continue;vec2 d=p-uW[i].xy;float r=length(d)+1e-4,x=(r-uW[i].z*1.25)/.09,f=exp(-x*x)*exp(-uW[i].z*2.1);des-=d/r*f*x*.055;br+=f;}',
    ' vec2 u=uv+des/as*.5;vec3 c;vec2 ce=u-.5;',
    ' if(uWarp>.001){c=vec3(0);float j=h2(gl_FragCoord.xy);for(int i=0;i<14;i++){float k=(float(i)+j)/14.;c+=texture(uS,.5+ce*(1.-uWarp*.55*k)).rgb*(1.-.45*k);}c/=10.6;c*=1.+uWarp*.9;}',
    ' else{float ca=dot(ce,ce)*.0045+br*.004;c=vec3(texture(uS,u+ce*ca).r,texture(uS,u).g,texture(uS,u-ce*ca).b);}',
    ' c+=texture(uB1,u).rgb*.55+texture(uB2,u).rgb*.75;c+=vec3(.35,.6,1.)*br*.10;',
    ' c*=1.-.42*smoothstep(.55,1.25,length(uv*2.-1.)*.8);c=1.-exp(-c*1.25);c*=uEnt;c+=(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)*.012;',
    ' if(uPor<=0.){o=vec4(c,1);return;}',
    ' float r=length(p),an=atan(p.y,p.x);float nz=n3(vec3(cos(an)*2.5,sin(an)*2.5,uT*2.))-.5;float R=uPor*(length(as)+.5);float e=r-R+nz*.22*min(1.,R*2.);',
    ' float al=smoothstep(0.,.05,e);vec3 t=.5+.5*cos(an+uT*1.5+vec3(0.,2.1,4.2));float an2=exp(-abs(e)*11.)*(1.-uPor*.7),an3=exp(-abs(e)*45.);vec3 g=mix(t,vec3(.5,.8,1.),.45)*an2*1.1+vec3(1)*an3*(1.-uPor*.6);',
    ' vec3 f=c*al+g;o=vec4(f,clamp(max(al,max(g.r,max(g.g,g.b))),0.,1.));}'
  ].join('\n');

  function montar() {
    // ==================================================== estructura
    var ov = document.createElement('div');
    ov.id = 'mq-intro';
    ov.tabIndex = -1;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Bienvenida a Mundo Quarks');
    var letras = 'MUNDO QUARKS'.split('').map(function (l, i) { return l === ' ' ? '<i class="mqi-esp"></i>' : '<i style="--i:' + i + '">' + l + '</i>'; }).join('');
    ov.innerHTML =
      '<canvas class="mqi-gl" aria-hidden="true"></canvas>' +
      '<svg class="mqi-lineas" aria-hidden="true"><g></g><g></g><g></g></svg>' +
      '<div class="mqi-hud" aria-hidden="true"><b class="mqi-letra">u</b><b class="mqi-letra">u</b><b class="mqi-letra">d</b>' +
      '<span class="mqi-rot">Espín 1/2</span><span class="mqi-rot">Carga de color</span><span class="mqi-rot">Cuerda de gluones</span></div>' +
      '<div class="mqi-cab"><p class="mqi-tit" role="img" aria-label="Mundo Quarks"><span aria-hidden="true">' + letras + '</span></p><p class="mqi-sub">El universo subatómico</p></div>' +
      '<div class="mqi-centro"><button type="button" class="mqi-enter"><span>INGRESAR</span>' +
      '<svg class="mqi-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 12h17M14 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
      '<p class="mqi-info" aria-hidden="true"></p>' +
      '<button type="button" class="mqi-skip">Omitir intro <span aria-hidden="true">✕</span></button>';
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el.tagName === 'SCRIPT' || el.hasAttribute('inert')) return;
      el.setAttribute('data-mqi-inerte', el.getAttribute('aria-hidden') || ''); el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true');
    });
    document.body.appendChild(ov);
    root.classList.remove('mqi-wait');
    function $(s) { return ov.querySelector(s); }
    var cv = $('canvas'), btn = $('.mqi-enter'), centro = $('.mqi-centro'), skip = $('.mqi-skip'), info = $('.mqi-info');
    var letrasQ = ov.querySelectorAll('.mqi-letra'), rotulos = ov.querySelectorAll('.mqi-rot'), lineas = ov.querySelectorAll('.mqi-lineas g');
    for (var li = 0; li < 3; li++) lineas[li].innerHTML = '<polyline/><circle r="6"/><circle r="1.8" class="p"/>';
    ov.focus({ preventScroll: true });

    var AYUDA = matchMedia('(pointer: coarse)').matches
      ? 'Arrastrá un quark · Tocalo para que cambie de color'
      : 'Arrastrá un quark · Hacé clic para que cambie de color · Girá la escena desde el fondo';
    var FICHA = ['Quark up · carga +2/3 · masa ≈ 2,2 MeV/c²', 'Quark up · carga +2/3 · masa ≈ 2,2 MeV/c²', 'Quark down · carga −1/3 · masa ≈ 4,7 MeV/c²'];
    var TXT = { tira: 'Confinamiento: cuanto más lo alejás, más energía guarda el campo de gluones',
                gluon: 'Dos quarks intercambiaron color mediante un gluon: el protón sigue siendo neutro de color' };
    var infoAct = '', infoFijo = 0;
    function decir(t, ms) { var n = performance.now(); if (!ms && n < infoFijo) return; if (ms) infoFijo = n + ms; if (t === infoAct) return; infoAct = t; info.classList.remove('v'); setTimeout(function () { info.textContent = infoAct; info.classList.add('v'); }, 130); }

    // ==================================================== WebGL
    var gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    var estado = 'idle', tGo = 0, raf = 0, listo = false;
    var G = null;
    if (gl) { try { G = preparar(gl); } catch (e) { G = null; if (window.console) console.warn('Intro: ' + e.message); } }
    if (!G) { ov.classList.add('mqi-plano', 'mqi-listo'); info.remove(); }

    function preparar(gl) {
      var flot = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
      gl.getExtension('OES_texture_float_linear');
      function sh(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }
      function prog(v, f) {
        var p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(p));
        var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm.replace('[0]', '')] = gl.getUniformLocation(p, nm); }
        return { p: p, u: u };
      }
      gl.bindVertexArray(gl.createVertexArray());
      return {
        fondo: prog(VS_PLENO, FS_FONDO), copia: prog(VS_PLENO, FS_COPIA), estr: prog(VS_ESTR, FS_PUNTO), cinta: prog(VS_CINTA, FS_CINTA), chispa: prog(VS_CHISPA, FS_PUNTO),
        quark: prog(VS_QUARK, FS_QUARK), claro: prog(VS_PLENO, FS_CLARO), desen: prog(VS_PLENO, FS_DESEN), fin: prog(VS_PLENO, FS_FINAL),
        crear: function (w, h, viejo, hdr) {
          if (viejo) { gl.deleteTexture(viejo.t); gl.deleteFramebuffer(viejo.f); }
          w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
          var t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t);
          if (hdr && flot) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); });
          [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
          gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
          return { t: t, f: f, w: w, h: h };
        }
      };
    }

    // ==================================================== escena
    var W = 1, H = 1, asp = 1, cal = 1, chica = false, R = {}, t0 = performance.now(), prev = t0, movil = matchMedia('(pointer: coarse)').matches;
    var COLOR = [[1, .16, .10], [.10, .42, 1], [.12, .95, .22]];      // rojo, azul, verde
    var Q = [0, 1, 2].map(function (i) { return { i: i, base: [0, 0, 0], pos: [0, 0, 0], vel: [0, 0, 0], rad: .1, col: COLOR[i].slice(), meta: i, w: [0, 0, 0], hov: 0 }; });
    var yaw = 0, pit = 0, vy = 0, vp = 0, M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    var raton = [9, 9], suaveM = [0, 0], par = [0, 0], tens = [0, 0, 0], pul = [-1, -1, -1], gluon = null, ondas = [], proxGluon = 5.5;
    var arr = null, sobre = -1;
    function suave(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

    function medir() {
      W = ov.clientWidth || innerWidth; H = ov.clientHeight || innerHeight; asp = W / H; chica = W < 900 || H < 560;
      var B, r;
      if (asp < 1) { var e = asp; B = [[-.56 * e, -.27, .12], [.30 * e, .34, -.25], [.52 * e, -.50, .2]]; r = [.235 * e, .19 * e, .23 * e]; }
      else { var k = Math.min(1.25, asp / 1.778); B = [[-.72 * k, -.17, .12], [.37 * k, .29, -.28], [.72 * k, -.53, .2]]; r = [.168, .135, .165]; if (k < .8) r = r.map(function (x) { return x * .85; }); }
      Q.forEach(function (q, i) { q.base = B[i]; q.rad = r[i]; });
      if (!G) return;
      var dpr = Math.min(window.devicePixelRatio || 1, movil ? 1.75 : 1.5) * cal;
      dpr = Math.min(dpr, 2560 / Math.max(W, H));
      var w = Math.round(W * dpr), h = Math.round(H * dpr); cv.width = w; cv.height = h;
      R.esc = G.crear(w, h, R.esc, true);
      R.a1 = G.crear(w / 4, h / 4, R.a1, true); R.b1 = G.crear(w / 4, h / 4, R.b1, true); R.a2 = G.crear(w / 12, h / 12, R.a2, true); R.b2 = G.crear(w / 12, h / 12, R.b2, true);
      var clave = W + 'x' + H;
      if (R.clave !== clave) {                          // el fondo solo se rehace si cambió la ventana
        R.clave = clave; var fk = Math.min(1.5, window.devicePixelRatio || 1, 1920 / Math.max(W, H)); fk = Math.max(fk, .6);
        R.fondo = G.crear(W * fk, H * fk, R.fondo, false);
        gl.viewport(0, 0, R.fondo.w, R.fondo.h); gl.disable(gl.BLEND); gl.useProgram(G.fondo.p); gl.uniform1f(G.fondo.u.uAsp, asp); gl.uniform2f(G.fondo.u.uTam, R.fondo.w, R.fondo.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }

    function rotar(p) { return [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]]; }
    function desrotar(p) { return [M[0] * p[0] + M[3] * p[1] + M[6] * p[2], M[1] * p[0] + M[4] * p[1] + M[7] * p[2], M[2] * p[0] + M[5] * p[1] + M[8] * p[2]]; }
    function proy(p) { var k = 4 / (4 - Math.min(p[2], 3.4)); return [p[0] * k, p[1] * k]; }
    function aPx(p) { return [(p[0] / asp * .5 + .5) * W, (.5 - p[1] * .5) * H]; }

    // un gluon viaja de un quark a otro y ambos intercambian color
    function intercambiar(i, avisar) {
      if (gluon) return; var j = (i + 1 + (Math.random() < .5 ? 0 : 1)) % 3;
      var k = (i + 1) % 3 === j ? i : j;
      gluon = { i: i, j: j, k: k, inv: k !== i, t: 0 };
      if (avisar) decir(TXT.gluon, 3600);
    }
    function onda(x, y) { ondas.unshift({ x: x, y: y, t: 0 }); ondas.length = Math.min(3, ondas.length); }

    function paso(dt, ts, t) {
      var go = estado === 'go' ? (performance.now() - tGo) / 1000 : 0, col = suave(0, .8, go);
      // giro: vaivén propio, seguimiento del cursor e inercia del arrastre
      if (!(arr && arr.q < 0)) { yaw += vy * dt; pit += vp * dt; vy *= Math.exp(-dt * 1.6); vp *= Math.exp(-dt * 2.4); var v = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI, k = 1 - Math.exp(-dt * (Math.abs(vy) < .5 ? .9 : .1)); yaw += (v - yaw) * k; pit += (0 - pit) * k; }
      pit = Math.max(-1.1, Math.min(1.1, pit));
      suaveM[0] += ((Math.abs(raton[0]) > 5 ? 0 : raton[0] / asp) - suaveM[0]) * (1 - Math.exp(-dt * 3)); suaveM[1] += ((Math.abs(raton[1]) > 5 ? 0 : raton[1]) - suaveM[1]) * (1 - Math.exp(-dt * 3));
      par[0] = -suaveM[0] * .012 + Math.sin(yaw) * .012; par[1] = -suaveM[1] * .012;
      var a = yaw + .20 * Math.sin(t * .33) + suaveM[0] * .20, b = pit + .10 * Math.sin(t * .27 + 1) - suaveM[1] * .14, c = .05 * Math.sin(t * .21) + col * col * 5;
      var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      // M = Rx(b)·Ry(a)·Rz(c)
      M = [ca * cc, -ca * sc, sa, cb * sc + sb * sa * cc, cb * cc - sb * sa * sc, -sb * ca, sb * sc - cb * sa * cc, sb * cc + cb * sa * sc, cb * ca];

      Q.forEach(function (q, i) {
        var ent = reducido ? 1 : suave(.15 + i * .16, 1.35 + i * .16, ts), f = 1 - col * .93, obj = [0, 0, 0];
        for (var e = 0; e < 3; e++) obj[e] = q.base[e] * f + Math.sin(t * (.55 + .1 * e) + i * 2.1 + e * 1.7) * .022 * f;
        if (arr && arr.q === i && arr.mueve) {           // resistencia creciente: el quark nunca se libera
          var m = proy(q.w), kz = 4 / (4 - q.w[2]), des = desrotar([(raton[0] + arr.dx) / kz, (raton[1] + arr.dy) / kz, q.w[2]]);
          var dx = [0, 1, 2].map(function (e) { return des[e] - obj[e]; }), L = Math.hypot(dx[0], dx[1], dx[2]) || 1, lim = 1.4 * L / (1.4 + L * .7);
          for (e = 0; e < 3; e++) { var n = obj[e] + dx[e] / L * lim; q.vel[e] = (n - q.pos[e]) * 14; }
          for (e = 0; e < 3; e++) q.pos[e] += q.vel[e] * Math.min(dt, .05);
        } else {
          var rig = col > 0 ? 160 : 58, am = col > 0 ? 22 : 5.2;
          for (e = 0; e < 3; e++) {
            var fz = (obj[e] - q.pos[e]) * rig - q.vel[e] * am;
            if (arr && arr.q >= 0 && arr.mueve) fz += (Q[arr.q].pos[e] - Q[arr.q].base[e]) * 7;   // los otros dos acompañan
            q.vel[e] += fz * dt; q.pos[e] += q.vel[e] * dt;
          }
        }
        var w = rotar(q.pos); w[0] *= 1 + (1 - ent) * 1.6; w[1] *= 1 + (1 - ent) * 1.6; w[2] -= (1 - ent) * 5; q.w = w; q.ent = ent;
        q.hov += ((sobre === i || (arr && arr.q === i) ? 1 : 0) - q.hov) * (1 - Math.exp(-dt * 9));
        for (e = 0; e < 3; e++) q.col[e] += (COLOR[q.meta][e] - q.col[e]) * (1 - Math.exp(-dt * 7));
      });
      for (var k2 = 0; k2 < 3; k2++) {
        var A = Q[k2], B = Q[(k2 + 1) % 3], l0 = Math.hypot(A.base[0] - B.base[0], A.base[1] - B.base[1], A.base[2] - B.base[2]), l = Math.hypot(A.pos[0] - B.pos[0], A.pos[1] - B.pos[1], A.pos[2] - B.pos[2]);
        tens[k2] = Math.max(0, Math.min(1, (l / l0 - 1.08) * 2.4));
      }
      if (estado === 'idle' && !reducido) { if (!arr) proxGluon -= dt; if (proxGluon < 0) { proxGluon = 4.5 + Math.random() * 2.5; intercambiar(Math.floor(Math.random() * 3)); } }
      pul = [-1, -1, -1];
      if (gluon) {
        gluon.t += dt / .75; var g = gluon, s = Math.min(1, g.t); pul[g.k] = g.inv ? 1 - s : s;
        if (!g.hecho && g.t > .92) { g.hecho = true; var x = Q[g.i].meta; Q[g.i].meta = Q[g.j].meta; Q[g.j].meta = x; }
        if (g.t >= 1) gluon = null;
      }
      ondas.forEach(function (o) { o.t += dt; });
      return { col: col, go: go };
    }

    function comunes(p, t, ap, col) {
      var u = p.u, px = R.esc.h / 900; gl.useProgram(p.p);
      if (u.uAsp) gl.uniform1f(u.uAsp, asp); if (u.uT) gl.uniform1f(u.uT, t); if (u.uAp) gl.uniform1f(u.uAp, ap); if (u.uCol) gl.uniform1f(u.uCol, col); if (u.uPx) gl.uniform1f(u.uPx, p === G.cinta ? 900 / R.esc.h : Math.max(.6, px));
      if (u.uQ) gl.uniform3fv(u.uQ, [].concat(Q[0].w, Q[1].w, Q[2].w)); if (u.uC) gl.uniform3fv(u.uC, [].concat(Q[0].col, Q[1].col, Q[2].col));
      if (u.uRad) gl.uniform1fv(u.uRad, Q.map(function (q) { return q.rad * (1 + .10 * q.hov) * (1 - .35 * col) * (.25 + .75 * q.ent); }));
      if (u.uTens) gl.uniform3fv(u.uTens, tens); if (u.uPul) gl.uniform3fv(u.uPul, pul); if (u.uM) gl.uniform2fv(u.uM, raton); if (u.uR) gl.uniformMatrix3fv(u.uR, true, M);
    }
    function a(d) { gl.bindFramebuffer(gl.FRAMEBUFFER, d ? d.f : null); gl.viewport(0, 0, d ? d.w : cv.width, d ? d.h : cv.height); }
    function tex(n, t, u) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }

    function dibujar(ts, t, col, go) {
      a(R.esc); gl.disable(gl.BLEND);
      gl.useProgram(G.copia.p); tex(0, R.fondo.t, G.copia.u.uS); gl.uniform2f(G.copia.u.uD, -par[0], -par[1]); gl.uniform1f(G.copia.u.uK, .95 - col * .25); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      comunes(G.estr, t, suave(.2, 1.4, ts), col); gl.uniform2fv(G.estr.u.uPar, par); gl.drawArrays(gl.POINTS, 0, 260);
      var NS = 128;
      comunes(G.cinta, t, suave(1.0, 2.3, ts), col); gl.uniform1f(G.cinta.u.uNS, NS);
      gl.uniform1i(G.cinta.u.uModo, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NS * 2 + 2, 15);
      gl.uniform1i(G.cinta.u.uModo, 0); gl.uniform1f(G.cinta.u.uAp, suave(.9, 1.9, ts)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NS * 2 + 2, movil ? 33 : 48);
      // quarks, de atrás hacia adelante
      Q.slice().sort(function (x, y) { return x.w[2] - y.w[2]; }).forEach(function (q) {
        comunes(G.quark, t, 1, col); gl.uniform1i(G.quark.u.uK, q.i); gl.uniform3fv(G.quark.u.uCo, q.col); gl.uniform1f(G.quark.u.uHov, q.hov + col); gl.uniform1f(G.quark.u.uVis, suave(0, .4, q.ent)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      comunes(G.cinta, t, suave(1.0, 2.0, ts), col); gl.uniform1f(G.cinta.u.uNS, NS); gl.uniform1i(G.cinta.u.uModo, 2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, NS * 2 + 2, 12);
      comunes(G.chispa, t, suave(1.2, 2.4, ts), col); gl.drawArrays(gl.POINTS, 0, movil ? 420 : 900);
      gl.disable(gl.BLEND);
      // resplandor en dos escalas
      gl.useProgram(G.claro.p); a(R.a1); tex(0, R.esc.t, G.claro.u.uS); gl.uniform2f(G.claro.u.uP, 1 / R.esc.w, 1 / R.esc.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(G.desen.p);
      function des(x, y) { a(y); tex(0, x.t, G.desen.u.uS); gl.uniform2f(G.desen.u.uP, 1 / x.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); a(x); tex(0, y.t, G.desen.u.uS); gl.uniform2f(G.desen.u.uP, 0, 1 / x.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      des(R.a1, R.b1);
      a(R.a2); tex(0, R.a1.t, G.desen.u.uS); gl.uniform2f(G.desen.u.uP, 1 / R.a1.w, 1 / R.a1.h); gl.drawArrays(gl.TRIANGLES, 0, 3); des(R.a2, R.b2); des(R.a2, R.b2);
      a(null); var u = G.fin.u; gl.useProgram(G.fin.p); tex(0, R.esc.t, u.uS); tex(1, R.a1.t, u.uB1); tex(2, R.a2.t, u.uB2);
      gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uT, t); gl.uniform1f(u.uWarp, col); gl.uniform1f(u.uPor, go > .62 ? Math.max(.0001, Math.pow(Math.min(1, (go - .62) / 1.0), 1.7)) : 0); gl.uniform1f(u.uEnt, suave(0, .9, ts));
      var w = []; for (var i = 0; i < 3; i++) { var o = ondas[i]; w.push(o ? o.x : 0, o ? o.y : 0, o && o.t < 2.5 ? o.t : -1); } gl.uniform3fv(u.uW, w);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // rótulos que siguen a la escena
    function mover(el, x, y) { el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; }
    function hud() {
      var c = [0, 1].map(function (e) { return (Q[0].w[e] + Q[1].w[e] + Q[2].w[e]) / 3; });
      Q.forEach(function (q, i) {
        var p = proy(q.w), dx = p[0] - c[0], dy = p[1] - c[1], L = Math.hypot(dx, dy) || 1, r = q.rad * 1.75, s = aPx([p[0] + dx / L * r, p[1] + dy / L * r]);
        mover(letrasQ[i], s[0], s[1]); letrasQ[i].style.color = 'rgb(' + q.col.map(function (v) { return Math.round(255 * Math.min(1, v * .75 + .25)); }).join(',') + ')';
      });
      if (chica) return;
      function medio(k) { var A = Q[k].w, B = Q[(k + 1) % 3].w, o = [0, 1, 2].map(function (e) { return (A[e] + B[e]) / 2 - (Q[0].w[e] + Q[1].w[e] + Q[2].w[e]) / 3; }), L = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), n = Math.hypot(o[0], o[1], o[2]) || 1, f = L * .17 * (1 - .75 * tens[k]);
        return aPx(proy([0, 1, 2].map(function (e) { return (A[e] + B[e]) / 2 + o[e] / n * f; }))); }
      var p0 = proy(Q[0].w), e0 = aPx([p0[0] - Q[0].rad * 1.02, p0[1] + Q[0].rad * .98]);
      [[e0, -1, -58], [medio(0), -1, -74], [medio(1), 1, 46]].forEach(function (d, i) {
        var x = d[0][0], y = d[0][1], s = d[1], el = rotulos[i], an = el.offsetWidth, qx = x + s * 46, qy = y + d[2], fx = qx + s * 16;
        var tx = s < 0 ? fx - an - 8 : fx + 8; tx = Math.max(16, Math.min(W - an - 16, tx)); mover(el, tx, qy - 11);
        var g = lineas[i].children; g[0].setAttribute('points', (x + s * 5) + ',' + (y + (d[2] < 0 ? -5 : 5)) + ' ' + qx + ',' + qy + ' ' + fx + ',' + qy);
        for (var j = 1; j < 3; j++) { g[j].setAttribute('cx', x); g[j].setAttribute('cy', y); }
      });
    }

    var acum = 0, cuadros = 0;
    function cuadro(now) {
      if (estado === 'fin') return;
      var bruto = (now - prev) / 1000, dt = Math.min(.034, Math.max(.001, bruto)); prev = now;
      var ts = reducido ? 99 : (now - t0) / 1000, t = reducido ? 6 : ts;
      var e = paso(dt, ts, t); dibujar(ts, t, e.col, e.go);
      if (estado !== 'go') hud();
      if (!listo && ts > 1.25) { listo = true; ov.classList.add('mqi-listo'); decir(AYUDA); }
      if (estado === 'idle') { if (arr && arr.q >= 0 && arr.mueve && Math.max(tens[0], tens[1], tens[2]) > .25) decir(TXT.tira, 1800); else if (listo) decir(sobre >= 0 ? FICHA[sobre] : AYUDA); }
      // si el equipo no llega, se baja la resolución
      if (ts > 1.5 && bruto < .5 && estado === 'idle') { acum += bruto; if (++cuadros === 40) { if (acum / 40 > .026 && cal > .45) { cal *= .75; medir(); } acum = 0; cuadros = 0; } }
      if (!reducido) raf = requestAnimationFrame(cuadro);
    }

    medir();
    Q.forEach(function (q) { q.pos = q.base.slice(); });
    if (G) { cuadro(performance.now()); if (reducido) hud(); }
    if (reducido) { ov.classList.add('mqi-listo'); info.remove(); }

    // ==================================================== puntero
    function leer(e) { raton[0] = (e.clientX / W * 2 - 1) * asp; raton[1] = 1 - e.clientY / H * 2; }
    function tocado(margen) { var m = -1, z = -9; Q.forEach(function (q, i) { var p = proy(q.w); if (Math.hypot(p[0] - raton[0], p[1] - raton[1]) < q.rad * margen && q.w[2] > z) { m = i; z = q.w[2]; } }); return m; }
    if (G && !reducido) {
      cv.addEventListener('pointerdown', function (e) {
        if (estado !== 'idle' || arr || (e.button && e.pointerType === 'mouse')) return;
        leer(e); var q = tocado(e.pointerType === 'mouse' ? 1.15 : 1.6), p = q >= 0 ? proy(Q[q].w) : [0, 0];
        arr = { q: q, id: e.pointerId, x: e.clientX, y: e.clientY, ux: e.clientX, uy: e.clientY, dx: p[0] - raton[0], dy: p[1] - raton[1], mueve: false, tt: performance.now() };
        sobre = q; vy = vp = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
        ov.classList.add('mqi-agarra');
      });
      ov.addEventListener('pointermove', function (e) {
        if (arr && e.pointerId !== arr.id) return; leer(e);
        // el botón se inclina hacia el cursor
        if (e.pointerType === 'mouse') { var bx = raton[0] * H / 2, by = -raton[1] * H / 2, k = Math.exp(-(bx * bx + by * by) / 42000) * .16; centro.style.setProperty('--mx', (bx * k).toFixed(1) + 'px'); centro.style.setProperty('--my', (by * k).toFixed(1) + 'px'); }
        if (!arr) { sobre = e.target === cv ? tocado(1.15) : -1; cv.style.cursor = sobre >= 0 ? 'grab' : ''; return; }
        if (!arr.mueve && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) > 6) arr.mueve = true;
        if (arr.mueve && arr.q < 0) { var n = performance.now(), d = Math.max(8, n - arr.tt) / 1000, ax = (e.clientX - arr.ux) / H * 3.2, ay = (e.clientY - arr.uy) / H * 2.6; yaw += ax; pit += ay; vy = vy * .6 + ax / d * .4; vp = vp * .6 + ay / d * .4; vy = Math.max(-9, Math.min(9, vy)); arr.tt = n; }
        arr.ux = e.clientX; arr.uy = e.clientY;
      });
      var fin = function (e) {
        if (!arr || e.pointerId !== arr.id) return; leer(e);
        if (e.type === 'pointerup' && estado === 'idle') {
          if (!arr.mueve) { onda(raton[0], raton[1]); if (arr.q >= 0) intercambiar(arr.q, true); }
          else if (arr.q >= 0) { var p = proy(Q[arr.q].w); if (Math.max(tens[0], tens[1], tens[2]) > .3) onda(p[0], p[1]); }
        }
        if (e.pointerType !== 'mouse') { raton = [9, 9]; sobre = -1; }
        arr = null; ov.classList.remove('mqi-agarra');
      };
      ov.addEventListener('pointerup', fin); ov.addEventListener('pointercancel', fin);
      ov.addEventListener('pointerleave', function () { if (!arr) { raton = [9, 9]; sobre = -1; } });
    }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(raf); G = null; ov.classList.add('mqi-plano', 'mqi-listo'); info.remove(); });

    var rz = 0; window.addEventListener('resize', onResize);
    function onResize() { clearTimeout(rz); rz = setTimeout(function () { if (estado !== 'idle') return; medir(); if (reducido && G) { Q.forEach(function (q) { q.pos = q.base.slice(); }); cuadro(performance.now()); } }, 120); }

    // ==================================================== entrada y salida
    function marcar() { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
    function terminar() {
      if (estado === 'fin') return; estado = 'fin';
      cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); document.removeEventListener('keydown', onKey);
      Array.prototype.forEach.call(document.querySelectorAll('[data-mqi-inerte]'), soltar);
      ov.remove(); limpiar(); marcar();
      if (gl) { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    }
    function ingresar() {
      if (estado !== 'idle') return;
      btn.disabled = true; skip.disabled = true; marcar(); arr = null; sobre = -1;
      if (reducido || !G) { estado = 'fade'; ov.classList.add('mqi-fade'); setTimeout(terminar, 400); return; }
      estado = 'go'; tGo = performance.now(); onda(0, 0); ov.classList.add('mqi-go');
      setTimeout(terminar, 1680);
    }
    function onKey(e) { if (e.key === 'Escape') terminar(); else if (e.key === 'Enter' && document.activeElement !== skip && document.activeElement !== btn) { e.preventDefault(); ingresar(); } }
    btn.addEventListener('click', ingresar);
    skip.addEventListener('click', terminar);
    document.addEventListener('keydown', onKey);
  }
})();
