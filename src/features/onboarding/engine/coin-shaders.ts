/*
 * The shaders of the coin show, see coin-toss.ts. A coin is lit by a room made
 * of a few lamps, warm from above, blue from the left and violet from the right,
 * like the pages around it. Every light in the air is one of nine shapes on a
 * card. The screen pass blurs what is brighter than white back over the picture.
 */

export const coinVertex = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 a;layout(location=3) in vec4 q;layout(location=4) in vec4 e;
uniform vec3 V;out vec3 lp;out vec3 ln;out vec3 wp;flat out vec4 vq;flat out vec4 ve;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){lp=p;ln=n;vq=q;ve=e;wp=rot(q,p*vec3(1.,1.,e.y))*a.w+a.xyz;float d=V.z-wp.z;
gl_Position=vec4(wp.x*V.z/V.x,wp.y*V.z/V.y,1.0408*d-122.4,d);}`;
export const coinFragment = `#version 300 es
precision highp float;in vec3 lp;in vec3 ln;in vec3 wp;flat in vec4 vq;flat in vec4 ve;
uniform vec3 V;uniform sampler2D T;uniform vec2 L;out vec4 o;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float lobe(vec3 d,vec3 k,float c,float s){return smoothstep(c-s,c+s,dot(d,normalize(k)));}
vec3 env(vec3 d){float u=d.y;
vec3 c=mix(vec3(.2,.13,.07),vec3(.34,.36,.46),smoothstep(-.7,.9,u));
c*=1.-.62*exp(-pow((u+.06)*4.2,2.))*smoothstep(1.,.35,d.z);
c+=vec3(1.,.96,.88)*(2.9+L.y*1.6)*lobe(d,vec3(-.42,.78,.5),.9,.07);
c+=vec3(1.,.92,.78)*(.62+L.x*.9)*lobe(d,vec3(.12,.3,1.),.8,.22);
c+=vec3(1.,.9,.72)*1.5*lobe(d,vec3(.62,.5,.55),.955,.04);
c+=vec3(.36,.78,1.)*1.5*lobe(d,vec3(-1.,.05,.12),.9,.09);
c+=vec3(.72,.46,1.)*1.2*lobe(d,vec3(1.,-.02,.1),.9,.09);
c+=vec3(1.,.6,.22)*.75*lobe(d,vec3(0.,-.9,.45),.72,.28);
return c;}
void main(){vec3 n=normalize(ln);float r=length(lp.xy),ink=0.,ao=1.,s=sign(ln.z);
if(ve.w>.5){if(abs(ln.z)>.9){if(r<.775){vec2 uv=vec2(lp.x*s,lp.y)/1.6+.5;float e=.005;ink=texture(T,uv).r;
vec2 g=vec2(texture(T,uv+vec2(e,0.)).g-texture(T,uv-vec2(e,0.)).g,texture(T,uv+vec2(0.,e)).g-texture(T,uv-vec2(0.,e)).g);
n.xy+=vec2(g.x*s,g.y)*1.5;ao=mix(.5,.84,smoothstep(.775,.69,r));}
n.xy+=lp.xy*.24;}
else if(ve.w<1.5&&abs(ln.z)<.3){float f=length(fwidth(lp.xy))*96./6.2832;float w=atan(lp.y,lp.x)*96.;n.xy+=vec2(-lp.y,lp.x)*sin(w)*.5*smoothstep(.55,.12,f);ao=.9;}}
else n.xy+=lp.xy*vec2(.12,.26)*step(.9,abs(ln.z));
n=normalize(rot(vq,n));vec3 v=normalize(wp-vec3(0.,0.,V.z)),R=reflect(v,n);float nv=max(dot(n,-v),0.);
vec3 F0=vec3(1.,.585,.125),F=F0+(1.-F0)*pow(1.-nv,5.),E=env(R);
vec3 c=E*F*ao+vec3(1.,.41,.02)*(.1+.3*max(n.y*.6+n.z*.62,0.))*ao;
vec3 k=vec3(.02,.015,.012)+E*.03;
c=mix(c,k,ink)+vec3(1.,.78,.36)*ve.z;
o=vec4(c,1.)*ve.x;}`;
export const lightVertex = `#version 300 es
layout(location=0) in vec2 p;layout(location=2) in vec4 a;layout(location=3) in vec4 b;layout(location=4) in vec4 c;uniform vec3 V;out vec2 u;flat out vec4 vc;flat out float ty;
void main(){u=p;vc=c;ty=a.w;vec2 s=p*b.xy;float k=cos(b.z),l=sin(b.z);vec2 w=a.xy+vec2(s.x*k-s.y*l,s.x*l+s.y*k);float d=V.z-a.z;gl_Position=vec4(w.x*V.z/V.x,w.y*V.z/V.y,0.,d);}`;
export const lightFragment = `#version 300 es
precision highp float;in vec2 u;flat in vec4 vc;flat in float ty;out vec4 o;
void main(){float r=length(u),i=0.,x=abs(u.x),y=abs(u.y);
if(ty<.5)i=exp(-r*r*4.5)*max(0.,1.-r*r);
else if(ty<1.5)i=pow(max(0.,1.-x),4.)/(1.+y*90.)+pow(max(0.,1.-y),4.)/(1.+x*90.)+exp(-r*r*60.);
else if(ty<2.5)i=exp(-pow((r-.84)*15.,2.))+.35*exp(-pow((r-.7)*7.,2.));
else if(ty<3.5){float a=atan(u.y,u.x);i=(pow(.5+.5*sin(a*7.+.6),5.)+.7*pow(.5+.5*sin(a*11.+2.1),7.)+.18)*exp(-r*2.3)*max(0.,1.-r)*smoothstep(.02,.2,r);}
else if(ty<4.5)i=exp(-x*x*9.)*(1.-y)*(1.-y);
else if(ty>7.5){float d=max(max(x,y),(x+y)*.70711);i=exp(-pow((d-.9)*64.,2.))+.3*exp(-max(0.,.9-d)*16.)*step(d,.9);}
else if(ty>6.5)i=exp(-pow((r-.9)*34.,2.));
else i=exp(-r*r*3.)*max(0.,1.-r*r);
o=ty>5.5&&ty<6.5?vec4(0.,0.,0.,i*vc.a):vec4(vc.rgb*vc.a*i,0.);}`;
export const screenVertex = `#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
export const screenFragment = `#version 300 es
precision highp float;in vec2 u;uniform sampler2D A;uniform sampler2D B;uniform vec2 h;uniform int m;out vec4 o;
void main(){if(m==0||m==1){vec3 c=texture(A,u).rgb*4.;c+=texture(A,u+h).rgb+texture(A,u-h).rgb+texture(A,u+vec2(h.x,-h.y)).rgb+texture(A,u-vec2(h.x,-h.y)).rgb;c*=.125;
if(m==0){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.1,2.8,l);}o=vec4(c,1.);}
else if(m==2){vec3 c=texture(A,u+vec2(-h.x*2.,0.)).rgb+texture(A,u+vec2(h.x*2.,0.)).rgb+texture(A,u+vec2(0.,h.y*2.)).rgb+texture(A,u-vec2(0.,h.y*2.)).rgb;
c+=2.*(texture(A,u+h).rgb+texture(A,u-h).rgb+texture(A,u+vec2(h.x,-h.y)).rgb+texture(A,u-vec2(h.x,-h.y)).rgb);o=vec4(c/12.,1.);}
else{vec4 s=texture(A,u);vec3 c=s.rgb*.86;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);vec3 b=texture(B,u).rgb;b=1.-exp(-b*.4);o=vec4(min(c+b*(1.-c*.6),1.),s.a);}}`;
