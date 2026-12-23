/* 오른쪽 위 입체 우체통. 학교 로고(logo3d.js)와 같은 빛으로 비춘다. 안 되는 기기에서는 원래 그림이 보인다. */
(function(){
"use strict";
var box=document.getElementById("mail3d"),cv=box&&box.querySelector("canvas");if(!cv)return;
var gl=cv.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true});if(!gl)return;
/* 색과 반짝임 */
var YEL=[1,.72,.04,.34],EDGE=[.93,.94,.97,.85],RED=[.80,.06,.08,.22],INK=[.09,.12,.11,.12],WHITE=[.97,.97,.96,.10],POST=[.30,.33,.33,.45];
var V=[];
function v(p,n,c){V.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],c[3])}
function quad(a,b,c,d,n,k){[a,b,c,a,c,d].forEach(function(p){v(p,n,k)})}
function block(x0,x1,y0,y1,z0,z1,k){
  quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],k);quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1],k);
  quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0],k);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],k);
  quad([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[0,1,0],k);quad([x0,y0,z0],[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[0,-1,0],k);
}
/* 위가 둥근 단면: [z, y, 바깥 방향 z, 바깥 방향 y] */
function arch(r,low){
  var P=[[r,low,1,0],[r,0,1,0]],i,t;
  for(i=1;i<28;i++){t=Math.PI*i/28;P.push([r*Math.cos(t),r*Math.sin(t),Math.cos(t),Math.sin(t)])}
  P.push([-r,0,-1,0],[-r,low,-1,0]);return P;
}
function tunnel(x0,x1,r,low,k){
  var P=arch(r,low),i,a,b;
  for(i=0;i<P.length-1;i++){a=P[i];b=P[i+1];
    [[x0,a],[x1,a],[x1,b],[x0,a],[x1,b],[x0,b]].forEach(function(q){v([q[0],q[1][1],q[1][0]],[0,q[1][3],q[1][2]],k)});
    [[x0,-1],[x1,1]].forEach(function(e){v([e[0],-.1,0],[e[1],0,0],k);v([e[0],a[1],a[0]],[e[1],a[3]*.25,a[2]*.25],k);v([e[0],b[1],b[0]],[e[1],b[3]*.25,b[2]*.25],k)});
  }
  [[x0,-1],[x1,1]].forEach(function(e){v([e[0],-.1,0],[e[1],0,0],k);v([e[0],low,-r],[e[1],0,-.25],k);v([e[0],low,r],[e[1],0,.25],k)});   /* 앞뒤 면의 아래쪽 */
  quad([x0,low,-r],[x0,low,r],[x1,low,r],[x1,low,-r],[0,-1,0],k);
}
/* 옆면의 편지 봉투. 양쪽에 같은 모양 */
function bar(x0,y0,x1,y1,w,z,s,k){
  var l=Math.hypot(x1-x0,y1-y0),a=-(y1-y0)/l*w,b=(x1-x0)/l*w;
  quad([x0-a,y0-b,z],[x1-a,y1-b,z],[x1+a,y1+b,z],[x0+a,y0+b,z],[0,0,s],k);
}
tunnel(-.76,.76,.44,-.44,YEL);
tunnel(.72,.80,.48,-.48,EDGE);tunnel(-.80,-.72,.48,-.48,EDGE);
tunnel(.78,.83,.41,-.41,YEL);tunnel(-.83,-.78,.41,-.41,YEL);
[1,-1].forEach(function(s){
  var x=s*.835;
  block(Math.min(x,x+s*.02),Math.max(x,x+s*.02),.02,.12,-.25,.25,INK);          /* 편지 넣는 틈 */
  block(Math.min(x,x+s*.06),Math.max(x,x+s*.06),-.24,-.17,-.10,.10,EDGE);      /* 손잡이 */
  var z=s*.455,o=s*.464;
  block(-.34,.34,-.34,.08,Math.min(s*.43,z),Math.max(s*.43,z),WHITE);
  bar(-.33,.07,0,-.14,.020,o,s,RED);bar(.33,.07,0,-.14,.020,o,s,RED);
});
block(-.62,-.55,-.10,.74,.47,.53,EDGE);block(-.62,-.22,.50,.76,.475,.525,RED);   /* 깃발 */
block(-.10,.10,-1.0,-.44,-.10,.10,POST);block(-.34,.34,-1.08,-.98,-.28,.28,POST);
function sh(t,c){var s=gl.createShader(t);gl.shaderSource(s,c);gl.compileShader(s);return s}
var pg=gl.createProgram();
gl.attachShader(pg,sh(gl.VERTEX_SHADER,"attribute vec3 p,n;attribute vec4 c;uniform vec4 r;uniform float a;varying vec3 N,W;varying vec4 C;"+
"vec3 t(vec3 q){q=vec3(r.x*q.x+r.y*q.z,q.y,r.x*q.z-r.y*q.x);return vec3(q.x,r.z*q.y-r.w*q.z,r.w*q.y+r.z*q.z);}"+
"void main(){N=t(n);W=t(p+vec3(0.,.16,0.));C=c;float d=5.2-W.z,z=4.9*min(1.,a/1.0);gl_Position=vec4(W.x*z/a,W.y*z,(11.*d-48.)/5.,d);}"));
gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,"precision highp float;varying vec3 N,W;varying vec4 C;"+
"float st(float x,float c,float w,float s){return 1.-smoothstep(w,w+s,abs(x-c));}"+
"float ev(vec3 d){float x=d.x*.92+d.y*.42+.10*sin(d.y*3.);float v=mix(.16,.50,smoothstep(-.7,.8,d.y));v+=.95*st(x,-.42,.20,.05);v-=.42*st(x,-.10,.035,.03);v+=.80*st(x,.03,.045,.03);v+=.85*st(x,.78,.16,.07);v+=.30*smoothstep(.55,1.,d.y);return max(v,.05);}"+
"void main(){vec3 n=normalize(N),e=normalize(vec3(0,0,5.2)-W),r=reflect(-e,n),l=normalize(vec3(-.5,.75,.8));float f=pow(1.-max(dot(n,e),0.),5.),df=max(dot(n,l),0.),R=ev(r),h=pow(max(dot(r,l),0.),24.);"+
"vec3 c=C.rgb*(.56+.52*df)*(1.-C.a*.55)+mix(C.rgb,vec3(1.),.45)*R*C.a+vec3(1.)*(h*.35+f*.12);gl_FragColor=vec4(min(c,1.),1.);}"));
gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))return;gl.useProgram(pg);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
[["p",3,0],["n",3,12],["c",4,24]].forEach(function(a){var i=gl.getAttribLocation(pg,a[0]);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,a[1],gl.FLOAT,false,40,a[2])});
var uR=gl.getUniformLocation(pg,"r"),uA=gl.getUniformLocation(pg,"a"),cnt=V.length/10;V=null;
gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
function draw(y){
  var q=Math.min((window.devicePixelRatio||1)*1.5,3),w=Math.round(cv.clientWidth*q),h=Math.round(cv.clientHeight*q);if(!w||!h)return;
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(uR,Math.cos(y),Math.sin(y),Math.cos(.24),Math.sin(.24));gl.uniform1f(uA,w/h);gl.drawArrays(gl.TRIANGLES,0,cnt);
}
/* 로고처럼 천천히 돈다. 1초에 30번 안팎만 그려 기기에 부담을 덜 준다 */
var TURN=12000,ang=-.55,last=0,raf=0,live=true;
function loop(t){raf=0;if(last&&t-last<30){go();return}if(last)ang+=Math.min(t-last,60)/TURN*2*Math.PI;last=t;draw(ang);go()}
function go(){if(!raf&&live&&!document.hidden)raf=requestAnimationFrame(loop)}
function wake(){last=0;draw(ang);go()}
cv.addEventListener("webglcontextlost",function(){live=false;box.classList.remove("on")});
document.addEventListener("visibilitychange",wake);window.addEventListener("resize",wake);
box.classList.add("on");wake();
})();
