/* the size of the sheet, and how many folds pack it into a ball */
export const W = 1.6
export const H = 0.96
export const N = 14

const LIGHT = 'uniform vec3 L;const float ZW=-.4;'

/* every crease is a true fold: a mirror across a plane that sweeps in */
const FOLD = `
uniform vec4 P[${N}];uniform float c,t,curl,pl;uniform vec3 ptr;uniform mat4 model;uniform float asp;
float tri(float x){return abs(fract(x)-.5)*2.;}
vec3 hinge(vec3 p,vec2 o,vec2 d,float a){vec3 v=p-vec3(o,0.),k=vec3(d,0.);return vec3(o,0.)+v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
float part(float a,float b){float x=clamp((pl-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
/* a classic dart, folded in order: corners, edges, wings, keel */
vec3 dart(vec2 q){
  float sy=q.y<0.?-1.:1.;vec3 p=vec3(q.x,abs(q.y),0.);vec2 nose=vec2(.8,0.);
  vec2 d=vec2(-.70711,.70711),v=p.xy-nose;if(d.x*v.y-d.y*v.x<0.)p=hinge(p,nose,d,-3.09*part(0.,.38));
  d=vec2(-.92388,.38268);v=p.xy-nose;if(pl>.3&&d.x*v.y-d.y*v.x<0.)p=hinge(p,nose,d,-3.05*part(.3,.66));
  if(p.y>.11)p=hinge(p,vec2(0.,.11),vec2(1.,0.),-1.28*part(.6,1.));
  p=hinge(p,vec2(0.),vec2(1.,0.),1.4*part(.6,1.));p.y*=sy;p.z-=.1*part(.6,1.);return p;}
vec3 at(vec2 q){
  if(pl>0.)return dart(q);
  vec2 d=vec2(.8,-.6);float k=.928-curl,s=dot(q,d)-k,R=.13;vec3 p=vec3(q,0.);
  if(s>0.){float a=s/R;p.xy=q-d*s+d*R*sin(a);p.z=R*(1.-cos(a));}
  p.z+=min(1.,curl*7.)*(.02*sin(q.x*3.1+t*.8)*(.6+q.y)+.014*sin(q.y*4.-q.x*2.+t*.6));
  vec2 m=q-ptr.xy;p.z-=ptr.z*.075*exp(-dot(m,m)*16.);
  /* small facets, so the ball has no smooth face */
  float cr=smoothstep(.22,.95,c);if(cr>0.){vec2 g=q+.13*vec2(tri(q.y*2.3+P[4].w*9.),tri(q.x*1.7+q.y+P[5].w*7.));
    p.z+=cr*(.042*tri(dot(g,P[4].yx)*3.1+P[4].w*9.)+.034*tri(dot(g,P[5].xy)*4.3+P[5].w*7.)+.022*tri(dot(g,P[6].yz)*7.+P[6].w*5.)+.02*tri(dot(g,P[7].zx+P[7].xy)*8.)-.06);}
  for(int i=0;i<${N};i++){float e=clamp(c*1.55-float(i)*.55/${N-1}.,0.,1.);e=e*e*(3.-2.*e);
    float o=dot(p,P[i].xyz)-mix(1.02,P[i].w,e);if(o>0.)p-=2.*o*P[i].xyz;}
  return p;}
`

export const paperVertex = `${FOLD}
varying vec2 q;varying vec3 nrm,tan1,wp;varying float rad;
void main(){q=position.xy;float e=.004;vec3 p=at(q),a=at(q+vec2(e,0.))-p,b=at(q+vec2(0.,e))-p;
  nrm=mat3(model)*cross(a,b)/(e*e);tan1=mat3(model)*a/e;rad=length(p);vec4 w=model*vec4(p,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`

export const paperFragment = `${LIGHT}
uniform vec4 P[${N}];uniform float c,ratio,soak,dim,clean,prog;uniform sampler2D map;
varying vec2 q;varying vec3 nrm,tan1,wp;varying float rad;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec3 fl=cross(dFdx(wp),dFdy(wp));fl*=dot(fl,nrm)<0.?-1.:1.;
  vec3 n=normalize(normalize(nrm+vec3(0.,0.,1e-6))+c*1.5*fl/max(length(fl),1e-9)),T=normalize(tan1),B=normalize(cross(n,T));
  /* refold the flat sheet to find which facet this point belonged to, so old creases stay visible */
  vec3 p=vec3(q,0.),f=vec3(0.,0.,1.);float line=1.;
  for(int i=0;i<${N};i++){float o=dot(p,P[i].xyz)-P[i].w,g=length(P[i].xyz-f*dot(P[i].xyz,f));line=min(line,abs(o)/max(g,.15));
    if(o>0.){p-=2.*o*P[i].xyz;f-=2.*dot(f,P[i].xyz)*P[i].xyz;}}
  f*=sign(f.z+1e-5);n=normalize(n+.085*(1.-c*.5)*(1.-.9*clean)*(T*f.x+B*f.y));
  vec3 V=normalize(cameraPosition-wp);if(dot(n,V)<0.)n=-n;
  float l=dot(n,L)/L.z;l=l>1.?1.+(l-1.)*.2:mix(1.,l,.55);
  l=clamp(l,.56,1.06)*mix(1.,.84+.16*smoothstep(.08,.3,rad),smoothstep(.45,1.,c));
  vec3 paper=vec3(.945,.947,.94),col=paper;
  vec2 u=q/vec2(${W},${H})+.5,a=vec2(${W},${H})-.08,s=q/a+.5;float r=a.x/a.y/max(ratio,.1);
  vec2 z=(s-.5)*(r<1.?vec2(1.,1./r):vec2(r,1.))+.5,w=max(fwidth(z),vec2(1e-5));
  float fwy=max(fwidth(q.y),1e-5);
  vec3 v=texture2D(map,ratio>0.?z:u).rgb;
  if(gl_FrontFacing){
    if(ratio>0.){vec2 g=.5-abs(z-.5);float in1=clamp(g.x/w.x+.5,0.,1.)*clamp(g.y/w.y+.5,0.,1.);
      float so=smoothstep(0.,.35,soak*1.5-length(q)-.1*h(floor(q*340.)));
      float ln=(1.-smoothstep(.0014,.0014+fwy,abs(q.y+.4605)))*step(abs(q.x),.76)*(1.-clean);
      col=mix(paper,mix(vec3(dot(v,vec3(.3,.59,.11))),v,so)*.97,in1);col=mix(col,vec3(.09),ln*mix(.14,.85,step(q.x,-.76+1.52*prog)));
    }else col*=v;
    col=mix(col,paper,(1.-smoothstep(.0006,.0032,line))*(ratio>0.?.12:.24)*(1.-clean));
  }
  col+=(h(floor(q*900.))-.5)*.014;
  gl_FragColor=vec4(col*l*dim,1.);}`

export const shadowVertex = `${LIGHT}${FOLD}void main(){vec3 w=(model*vec4(at(position.xy),1.)).xyz;w.xy-=L.xy/L.z*(w.z-ZW);gl_Position=vec4(w.x/(asp*1.5),w.y/1.5,0.,1.);}`

export const shadowFragment = 'void main(){gl_FragColor=vec4(1.);}'

export const wallVertex = 'varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}'

export const wallFragment = `uniform sampler2D sh;uniform vec3 bg;uniform float asp,deep,taps;varying vec2 w;
  void main(){float s=0.;for(int i=0;i<30;i++){if(float(i)>=taps)break;float r=sqrt((float(i)+.5)/taps)*.17,a=float(i)*2.39996;vec2 o=w+r*vec2(cos(a),sin(a));s+=textureLod(sh,vec2(o.x/(asp*1.5),o.y/1.5)*.5+.5,3.5).r;}
  s/=taps;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5;
  gl_FragColor=vec4(bg*(1.-deep*s*s*(3.-2.*s))+n*.008,1.);}`
