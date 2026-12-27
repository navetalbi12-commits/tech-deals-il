// Original display models. Units are shared by the studio camera and all three subjects.
import * as T from './assets/three.module.min.js';

const pi=Math.PI, tau=pi*2, {sin,cos,pow,abs}=Math;
function add(parent,o,x=0,y=0,z=0) {
  parent.add(o); o.position.set(x,y,z); return o;
}
const group=(p,...xyz)=>add(p,new T.Group(),...xyz);
const mesh=(p,g,m,...xyz)=>add(p,new T.Mesh(g,m),...xyz);
const lit=(color,metalness=.55,roughness=.32,options={})=>new T.MeshStandardMaterial({color,metalness,roughness,...options});
const flat=color=>new T.MeshBasicMaterial({color});
const dark=lit(0x151524,.38,.38), steel=lit(0x85849b,.91,.24),
  rim=lit(0xc6c5da,.95,.17), black=lit(0x070711,.25,.48), shell=lit(0x333345,.76,.29),
  violet=flat(0xb99dff), ice=flat(0xe9ffff), blue=flat(0x60dfff);
function texture(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4; return tex;
}
const grain=texture(512,128,c=>{
  let seed=47;
  for(let y=0;y<128;y++) for(let x=0;x<512;x++) {
    seed=seed*16807%2147483647;
    c.fillStyle='hsl(0 0% '+(25+seed/42949673)+'%)';c.fillRect(x,y,1,1);
  }
});
grain.colorSpace=T.NoColorSpace;
grain.wrapS=grain.wrapT=T.RepeatWrapping;
grain.repeat.set(2,2);
const leather=lit(0x252331,.08,.55,{bumpMap:grain,bumpScale:.09});
function cylinder(p,r,h,x,y,z,m,n=64) {
  const o=mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);o.rotation.x=pi/2;return o;
}
function ring(p,r,t,z,m,sy=1) {
  const o=mesh(p,new T.TorusGeometry(r,t,8,96),m,0,0,z);o.scale.y=sy;return o;
}
function rounded(w,h,r) {
  const s=new T.Shape(), a=w/2,b=h/2;
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-pi/2,0);
  s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,pi/2);
  s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,pi/2,pi);
  s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,pi,pi*1.5);return s;
}
function block(p,w,h,d,r,m,x,y,z,b=.015) {
  const geo=new T.ExtrudeGeometry(rounded(w,h,r),{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:9});
  return mesh(p,geo,m,x,y,z-d/2);
}
function bolt(p,x,y,z,scale,m) {
  const s=new T.Shape();
  s.moveTo(.12,.29);s.lineTo(-.19,-.04);s.lineTo(-.02,-.04);s.lineTo(-.12,-.29);
  s.lineTo(.19,.05);s.lineTo(.02,.05);s.closePath();
  const o=mesh(p,new T.ShapeGeometry(s),m,x,y,z);o.scale.setScalar(scale);
}
// Sweep a rounded section around a curved path without seams at the poles.
function band(p,rx,ry,cy,start,end,width,depth,m,z=0,steps=72) {
  const vertices=[],uv=[],idx=[],sides=24;
  const shape=n=>Math.sign(n)*pow(abs(n),.49);
  for(let i=0;i<=steps;i++) {
    const t=i/steps, a=start+(end-start)*t;
    for(let j=0;j<=sides;j++) {
      const b=tau*j/sides, dr=depth*.5*shape(cos(b));
      vertices.push((rx+dr)*sin(a),cy+(ry+dr)*cos(a),z+width*.5*shape(sin(b)));
      uv.push(t,j/sides);
      const k=i*(sides+1)+j;
      if(i<steps && j<sides)idx.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  return mesh(p,geo,m);
}
function lathe(p,points,m,stretch=1,wrinkle=0) {
  const geo=new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),128);
  const pos=geo.attributes.position;
  if(wrinkle) {
    for(let i=0;i<pos.count;i++) {
      const a=tau*Math.floor(i/points.length)/128;
      const wave=1+wrinkle*(sin(49*a+pos.getY(i)*3)+.5*sin(36*a));
      pos.setXYZ(i,pos.getX(i)*wave,pos.getY(i),pos.getZ(i)*wave);
    }
    geo.computeVertexNormals();
  }
  const o=mesh(p,geo,m);o.rotation.x=pi/2;o.scale.z=stretch;return o;
}
function headphones(p) {
  band(p,1.34,1.34,.33,-1.65,1.65,.558,.146,shell);
  band(p,1.24,1.23,.33,-1.31,1.31,.494,.198,leather);
  for(const z of [-.245,.245]) {
    band(p,1.389,1.389,.33,-1.47,1.47,.022,.018,steel,z);
    band(p,1.366,1.366,.33,-1.55,1.55,.021,.014,black,z);
  }
  for(const side of [-1,1]) {
    const rail=group(p);rail.rotation.y=side*pi/2;
    block(rail,.29,.61,.067,.05,rim,0,.044,1.324);
    block(rail,.19,.56,.02,.03,dark,0,.038,1.36);
    for(let i=0;i<6;i++)block(rail,.095,.009,.01,.004,steel,0,.11-i*.044,1.38,.001);
    block(rail,.56,.29,.166,.033,shell,0,.367,1.336,.02);
    block(rail,.56,.029,.18,.012,rim,0,.248,1.338,.005);
    block(rail,.56,.021,.17,.009,black,0,.48,1.34,.005);
    const ear=group(rail,0,-.765,1.146);ear.rotation.x=-.185;
    // Layered memory foam, machined shell, illuminated inlay and brushed dial.
    lathe(ear,[[.31,-.16],[.30,-.33],[.31,-.45],[.35,-.51],[.42,-.54],[.5,-.542],[.57,-.519],[.62,-.46],[.634,-.37],[.628,-.27],[.60,-.2],[.53,-.15],[.31,-.16]],leather,1.24,.008);
    cylinder(ear,.405,.05,0,0,-.22,lit(0x020205,.18,.82)).scale.z=1.25;
    ring(ear,.632,.007,-.338,dark,1.24);
    ring(ear,.587,.035,-.19,black,1.24);
    lathe(ear,[[0,-.19],[.53,-.19],[.588,-.17],[.63,-.127],[.644,-.06],[.637,.072],[.61,.146],[.56,.203],[.51,.23],[0,.231]],shell,1.25);
    ring(ear,.641,.011,-.056,steel,1.245);
    ring(ear,.637,.009,.061,black,1.244);
    ring(ear,.57,.016,.194,rim,1.235);
    ring(ear,.53,.039,.216,black,1.23);
    ring(ear,.522,.016,.249,violet,1.23);
    ring(ear,.52,.007,.263,ice,1.23);
    lathe(ear,[[.52,.22],[.502,.268],[.472,.292],[.403,.31],[0,.323]],steel,1.232);
    ring(ear,.458,.006,.298,black,1.23);
    lathe(ear,[[.442,.302],[.423,.32],[.38,.333],[0,.348]],shell,1.22);
    bolt(ear,0,0,.351,.81,ice);
    for(let i=-4;i<=4;i++) cylinder(ear,.009,.014,.046*i,-.483+.003*i*i,.328,black,9);
    for(const s of [-1,1]) {
      const hinge=group(ear,s*.596,.11,0);hinge.rotation.y=s*pi/2;
      cylinder(hinge,.109,.083,0,0,.015,steel);
      cylinder(hinge,.076,.014,0,0,.062,dark);
    }
    // Bridge from the telescoping arms to the cups.
    block(rail,.32,.23,.142,.07,dark,0,-.168,1.34,.035);
    block(rail,.26,.095,.05,.04,steel,0,-.123,1.397,.01);
  }
}


export const poses=[
  [-.19,.824,-.34,1.065],
  [.17,-.52,.32,1.09],
  [-.38,.38,-.28,1.02]
];
export function model(id) {
  const p=new T.Group();
  [headphones,watch,controller][id](p);
  const [x,y,z,s]=poses[id];
  p.rotation.set(x,y,z,'ZXY');p.scale.setScalar(s);return p;
}
export function studio(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  const camera=new T.PerspectiveCamera(31,1,.1,35);
  camera.position.z=8.4;
  const scene=new T.Scene();
  // Procedural softbox reflections. The environment stays off the transparent backdrop.
  const w=256,h=128, data=new Float32Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const u=x/w,v=y/h, k=4*(x+w*y);
    const spot=(a,b,l,d)=>Math.exp(-pow((u-a)/l,6)-pow((v-b)/d,6));
    const white=spot(.74,.75,.14,.09)*5+spot(.35,.64,.032,.32)*3+spot(.62,.22,.06,.014)*2;
    const purple=spot(.16,.49,.066,.23)*6+spot(.82,.23,.17,.048)*2.8;
    const cyan=spot(.48,.51,.036,.38)*4;
    data[k]=.05+white+purple*.43+cyan*.1;
    data[k+1]=.05+white+purple*.14+cyan*.65;
    data[k+2]=.12+white*1.05+purple+cyan;
    data[k+3]=1;
  }
  const env=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
  scene.environment=env;
  const light=(hex,n,x,y,z)=>add(scene,new T.DirectionalLight(hex,n),x,y,z);
  light(0xe9ecff,2.65,-3,6,3);
  light(0x7f5bff,6,-4,0,-2);
  light(0x51cfff,4.4,4,1,-2);
  light(0x8843ff,3,0,-5,0);
  return {renderer,camera,scene,draw:()=>renderer.render(scene,camera)};
}


function watch(p) {
  const strap=lit(0x212933,.13,.61,{bumpMap:grain,bumpScale:.045});
  const body=lit(0x92949d,.84,.27);
  const orange=lit(0xff5822,.21,.43);
  // Strap curves around the wrist past the rear sensor.
  const loop=group(p,0,0,-.28);loop.rotation.y=pi/2;
  band(loop,1.07,1.57,0,-pi,pi,1.08,.15,strap);
  for(let i=-1;i<=1;i+=2) {
    band(loop,1.142,1.642,0,-pi,pi,.032,.02,dark,i*.43);
    block(p,1.2,.19,.39,.085,body,0,i*.992,.68,.029);
    block(p,1.06,.105,.353,.03,dark,0,i*1.076,.7);
    for(let k=0;k<7;k++){
      const a=.79+k*.12;
      block(p,.57,.044,.024,.021,black,0,i*1.644*sin(a),1.144*cos(a)-.28,.004).rotation.x=-i*Math.atan(1.144*Math.tan(a)/1.644);
    }
  }
  block(p,1.71,1.88,.37,.422,body,0,0,.745,.096);
  block(p,1.72,1.89,.082,.42,dark,0,0,.982,.036);
  block(p,1.66,1.83,.09,.395,black,0,0,1.025,.036);
  const wheel=group(p,.942,.324,.779);wheel.rotation.y=pi/2;
  cylinder(wheel,.208,.15,0,0,0,rim);
  ring(wheel,.131,.018,.077,orange);
  for(let k=0;k<32;k++){
    const a=k*tau/32;
    cylinder(wheel,.012,.113,.204*cos(a),.204*sin(a),0,steel,6);
  }
  block(p,.084,.44,.16,.041,shell,.926,-.29,.727);
  block(p,.084,.51,.174,.041,orange,-.925,0,.73);
  const display=texture(512,570,c=>{
    c.fillStyle='#070912';c.fillRect(0,0,512,570);
    c.textAlign='center';c.fillStyle='#93faf8';c.font='bold 29px sans-serif';c.fillText('T U E   2 4',256,80);
    c.fillStyle='#fff';c.font='bold 135px sans-serif';c.fillText('10:08',256,211);
    for(let k=0;k<3;k++){
      c.beginPath();c.strokeStyle=['#815aff','#39ccff','#53fede'][k];c.lineCap='round';c.lineWidth=27;
      c.arc(256,379,126-34*k,-pi/2,pi*(1.22-.32*k));c.stroke();
    }
    c.fillStyle='white';c.font='bold 24px sans-serif';c.fillText('TD',256,388);
  });
  const geo=new T.ShapeGeometry(rounded(1.616,1.79,.362),20);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)geo.attributes.uv.setXY(i,pos.getX(i)/1.616+.5,pos.getY(i)/1.79+.5);
  mesh(p,geo,new T.MeshBasicMaterial({map:display}),0,0,1.109);
  p.children.forEach(o=>o.position.z-=.21);
}
function controller(p) {
  const grips=new T.Shape();
  grips.moveTo(-.84,.85);grips.lineTo(.84,.85);
  for(const side of [1,-1]){
    const s=side;
    if(s===1){
      grips.bezierCurveTo(1.47,.87,1.51,.32,1.65,-.17);
      grips.bezierCurveTo(1.98,-1.43,1.43,-1.42,1.15,-1.04);
      grips.lineTo(.61,-.33);grips.lineTo(-.61,-.33);
    }else{
      grips.lineTo(-1.15,-1.04);
      grips.bezierCurveTo(-1.43,-1.42,-1.98,-1.43,-1.65,-.17);
      grips.bezierCurveTo(-1.51,.32,-1.47,.87,-.84,.85);
    }
  }
  function layer(z,d,b,mat) {
    mesh(p,new T.ExtrudeGeometry(grips,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:7,curveSegments:24}),mat,0,0,z);
  }
  layer(-.215,.13,.15,dark);layer(-.046,.06,.107,violet);layer(.07,.073,.15,lit(0x40415b,.52,.33));
  const key=lit(0x161321,.12,.43);
  for(const i of [1,-1]) {
    block(p,.79,.22,.33,.105,black,i*.99,.92,0,.04);
    block(p,.72,.09,.28,.04,steel,i*.99,.971,.012,.015);
    const stick=group(p,i*.51,-.15,.31);
    cylinder(stick,.325,.095,0,0,0,key);
    ring(stick,.297,.018,.042,steel);
    cylinder(stick,.155,.19,0,0,.114,shell);
    cylinder(stick,.238,.093,0,0,.228,black);
    ring(stick,.214,.031,.27,key);
    ring(stick,.18,.009,.275,dark);
    block(p,.128,.05,.03,.024,key,i*.474,.55,.313,.01);
  }
  const dpad=group(p,-1.09,.373,.306);
  cylinder(dpad,.408,.029,0,0,0,shell);
  for(let i=0;i<2;i++)block(dpad,.66,.203,.126,.026,key,0,0,.066,.016).rotation.z=i*pi/2;
  const lights=[violet,blue,flat(0xff78b8),flat(0x6cffe1)];
  for(let i=0;i<4;i++) {
    const a=i*pi/2,btn=group(p,1.097+.284*cos(a),.362+.284*sin(a),.334);
    cylinder(btn,.149,.111,0,0,0,black);
    cylinder(btn,.123,.057,0,0,.066,lights[i]);cylinder(btn,.101,.052,0,0,.071,dark);
  }
  cylinder(p,.204,.045,0,.421,.319,shell);
  bolt(p,0,.421,.344,.5,ice);
  for(let i=-3;i<=3;i++)cylinder(p,.014,.024,i*.064,.097,.302,black,8);
}
