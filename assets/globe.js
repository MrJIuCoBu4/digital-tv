(function(){
const R=Math.PI/180, TAU=2*Math.PI;
const wrap=a=>((a+180)%360+360)%360-180;
const centers={GB:[-2,54],FR:[2,46],DE:[10,51],US:[-96,38],MX:[-102,23],AU:[134,-25],CN:[104,35],QA:[51,25],AE:[54,24],SA:[45,24],TR:[35,39],KR:[128,36],ID:[118,-3],PL:[19,52],JP:[138,36],RU:[100,59],BR:[-52,-13],CA:[-105,56],IN:[78,23],ZA:[25,-30],EG:[30,27],NZ:[172,-42],ES:[-4,40],IT:[12,43]};
const world=(window.WORLD_GEOMETRY||[]).map(([code,name,polys])=>({code,name,polys:polys.map(r=>r.map(([x,y])=>{let lon=x*R,lat=y*R;return [Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)]}))}));
class Globe{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.lon=17;this.lat=26;this.targetLon=17;this.targetLat=26;this.selected='';this.frame=0;this.resize=()=>this.draw();if(window.ResizeObserver)new ResizeObserver(this.resize).observe(canvas);else window.addEventListener('resize',this.resize);this.draw()}
 select(code){this.selected=code;let t=centers[code];if(!t&&code){let f=world.find(f=>f.code===code);if(f){let a=f.polys.reduce((a,b)=>a.length>b.length?a:b,[]);let v=a.reduce((s,p)=>s.map((x,i)=>x+p[i]),[0,0,0]);t=[Math.atan2(v[2],v[0])/R,Math.atan2(v[1],Math.hypot(v[0],v[2]))/R]}}this.targetLon=t?t[0]:17;this.targetLat=t?t[1]:26;clearTimeout(this.pending);cancelAnimationFrame(this.frame);
 this.pending=setTimeout(()=>{
   const x=this.lon,y=this.lat,dx=wrap(this.targetLon-x),dy=this.targetLat-y;
   const start=performance.now();
   const step=now=>{
     if(document.hidden)return;
     const t=Math.min(1,Math.max(0,(now-start)/330)),ease=1-(1-t)**3;
     this.lon=x+dx*ease;this.lat=y+dy*ease;
     this.moving=t<1;this.draw();
     if(t<1)this.frame=requestAnimationFrame(step);
   };
   this.frame=requestAnimationFrame(step)
 },115)}
 draw(){
  const cn=this.canvas,w=cn.clientWidth,h=cn.clientHeight;if(!w||!h)return;let dpr=Math.min(devicePixelRatio||1,1,680/w);if(cn.width!==Math.round(w*dpr)||cn.height!==Math.round(h*dpr)){cn.width=Math.round(w*dpr);cn.height=Math.round(h*dpr)}let c=this.ctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  let cx=w*.65,cy=h*.54,r=Math.min(h*.67,w*.405),cl=Math.cos(this.lon*R),sl=Math.sin(this.lon*R),cp=Math.cos(this.lat*R),sp=Math.sin(this.lat*R);
  const projection=p=>{let z0=p[0]*cl+p[2]*sl;return [p[2]*cl-p[0]*sl,p[1]*cp-z0*sp,z0*cp+p[1]*sp]};
  const xy=p=>[cx+p[0]*r,cy-p[1]*r];
  // Deterministic star background and atmosphere.
  for(let i=0;i<95;i++){let x=((i*173.37+51)%w),y=((i*83.21+17)%h);c.fillStyle=i%8===0?'#b4e7fc88':'#6793ae50';c.fillRect(x,y,i%8===0?1.5:.8,i%8===0?1.5:.8)}
  let glow=c.createRadialGradient(cx,cy,r*.80,cx,cy,r*1.17);glow.addColorStop(0,'#1db1e500');glow.addColorStop(.63,'#35c7ff38');glow.addColorStop(.84,'#1a78c220');glow.addColorStop(1,'#0d427a00');c.fillStyle=glow;c.beginPath();c.arc(cx,cy,r*1.17,0,TAU);c.fill();
  c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip();let sea=c.createRadialGradient(cx-r*.38,cy-r*.58,r*.09,cx,cy,r*1.12);sea.addColorStop(0,'#1b5778');sea.addColorStop(.58,'#10314a');sea.addColorStop(.92,'#091c30');sea.addColorStop(1,'#071323');c.fillStyle=sea;c.fillRect(cx-r,cy-r,2*r,2*r);
  function trace(points,close){
   let prev=false,drawn=false,px=0,py=0,pz=0;
   for(let j=0;j<points.length+(close?1:0);j++){
     const v=points[j%points.length],d=v[0]*cl+v[2]*sl;
     const x=cx+(v[2]*cl-v[0]*sl)*r,y=cy-(v[1]*cp-d*sp)*r,z=d*cp+v[1]*sp;
     if(j&&prev!==(z>=0)){
       const t=pz/(pz-z),a=px+t*(x-px),b=py+t*(y-py);
       if(prev||(close&&drawn))c.lineTo(a,b);else c.moveTo(a,b);
       drawn=true;
     }
     if(z>=0){if(drawn)c.lineTo(x,y);else c.moveTo(x,y);drawn=true}
     px=x;py=y;pz=z;prev=z>=0;
   }
   if(close&&drawn)c.closePath()
  }
  const v=(lon,lat)=>[Math.cos(lat*R)*Math.cos(lon*R),Math.sin(lat*R),Math.cos(lat*R)*Math.sin(lon*R)];
  if(!this.grid){
    this.grid=[];
    for(let y=-60;y<=60;y+=30)this.grid.push(Array.from({length:61},(_,i)=>v(i*6-180,y)));
    for(let x=-180;x<180;x+=30)this.grid.push(Array.from({length:31},(_,i)=>v(x,i*6-90)));
    for(const f of world)f.low=f.polys.filter(p=>p.length>6).map(p=>p.filter((_,i)=>i%Math.min(4,Math.ceil(p.length/18))===0));
  }
  c.beginPath();for(const line of this.grid)trace(line,false);
  c.lineWidth=.6;c.strokeStyle='#8fd5ea28';c.stroke();
  for(const active of [false,true]){
   c.beginPath();
   for(const f of world){
    if((f.code===this.selected)!==active)continue;
    for(const p of this.moving&&!active?f.low:f.polys)trace(p,true)
   }
   c.fillStyle=active?'#51e4d7':'#316076';c.fill();
   c.strokeStyle=active?'#adfff7':'#93ccde66';c.lineWidth=active?1:.6;c.stroke()
  }
  // Light variation overlays the geographical geometry, keeping borders legible.
  let shade=c.createRadialGradient(cx-r*.45,cy-r*.52,r*.14,cx+r*.17,cy+r*.13,r*1.17);shade.addColorStop(0,'#a5eaff12');shade.addColorStop(.55,'#02112600');shade.addColorStop(1,'#010817bd');c.fillStyle=shade;c.fillRect(cx-r,cy-r,2*r,2*r);
  if(this.selected){let target=centers[this.selected];if(target){let p=projection(v(target[0],target[1]));if(p[2]>.05){let [x,y]=xy(p);c.strokeStyle='#9cfaffb0';c.lineWidth=1;c.beginPath();c.arc(x,y,10,0,TAU);c.stroke();c.fillStyle='#b8ffff';c.beginPath();c.arc(x,y,3,0,TAU);c.fill()}}}
  c.restore();c.beginPath();c.arc(cx,cy,r-.5,0,TAU);c.strokeStyle='#55c6f4a8';c.lineWidth=1.5;c.stroke();c.beginPath();c.arc(cx,cy,r+2,Math.PI*.93,Math.PI*1.87);c.strokeStyle='#9ceeffc0';c.lineWidth=2;c.stroke();
 }
}
window.Globe=Globe;
})();
