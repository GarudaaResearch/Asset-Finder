/**
 * AI ENGINE — YOLOv8-class Detection Simulator
 * Simulates real-time object detection on canvas camera feeds
 */
const AIEngine = (() => {
  const CLASSES = {
    person:     { color: '#00d4ff', label: 'Person' },
    laptop:     { color: '#10b981', label: 'Laptop' },
    bag:        { color: '#f59e0b', label: 'Bag' },
    suspicious: { color: '#ef4444', label: 'SUSPICIOUS' },
    loitering:  { color: '#ff2d55', label: 'LOITERING' },
  };

  const cameras = [
    { id:'CAM-01', zone:'Z001', name:'CS Lab A — Entry',       risk:0.82, fps:25 },
    { id:'CAM-02', zone:'Z001', name:'CS Lab A — Interior',    risk:0.78, fps:25 },
    { id:'CAM-03', zone:'Z002', name:'Library — Main Floor',   risk:0.65, fps:20 },
    { id:'CAM-04', zone:'Z002', name:'Library — Laptop Zone',  risk:0.71, fps:20 },
    { id:'CAM-05', zone:'Z003', name:'Server Room Corridor',   risk:0.91, fps:30 },
    { id:'CAM-06', zone:'Z005', name:'Hostel C — Entrance',    risk:0.58, fps:15 },
  ];

  let detections = {};
  let subscribers = [];
  let running = false;
  let frameId = null;
  let tick = 0;

  function drawBackground(ctx, w, h, idx) {
    const tints = ['#030d03','#030808','#03040d','#06030d','#0d0303','#03050d'];
    const grad = ctx.createLinearGradient(0,0,w,h);
    grad.addColorStop(0, tints[idx] || '#030408');
    grad.addColorStop(1, '#000');
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let x=0;x<w;x+=50){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for (let y=0;y<h;y+=50){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    const vig=ctx.createRadialGradient(w/2,h/2,h*0.2,w/2,h/2,h*0.85);
    vig.addColorStop(0,'transparent');vig.addColorStop(1,'rgba(0,0,0,0.6)');
    ctx.fillStyle=vig;ctx.fillRect(0,0,w,h);
  }

  function drawBox(ctx, det) {
    const {x,y,w,h,cls,conf} = det;
    const c = CLASSES[cls] || CLASSES.person;
    const isAlert = cls==='suspicious'||cls==='loitering';
    ctx.save();
    ctx.strokeStyle=c.color; ctx.lineWidth=isAlert?2.5:1.5;
    ctx.shadowColor=c.color; ctx.shadowBlur=isAlert?14:6;
    ctx.strokeRect(x,y,w,h);
    const cs=8;
    ctx.lineWidth=2.5;
    [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(([px,py,sx,sy])=>{
      ctx.beginPath();ctx.moveTo(px,py+sy*cs);ctx.lineTo(px,py);ctx.lineTo(px+sx*cs,py);ctx.stroke();
    });
    const label=`${c.label} ${(conf*100).toFixed(0)}%`;
    ctx.font='bold 8px monospace';
    const tw=ctx.measureText(label).width;
    ctx.shadowBlur=0;
    ctx.fillStyle=isAlert?'rgba(239,68,68,0.92)':'rgba(0,0,0,0.82)';
    ctx.fillRect(x,y-15,tw+10,15);
    ctx.fillStyle=isAlert?'#fff':c.color;
    ctx.fillText(label,x+5,y-4);
    ctx.restore();
  }

  function drawScan(ctx,w,h,t) {
    const y=((t*1.2)%(h+10))-5;
    const g=ctx.createLinearGradient(0,y-3,0,y+3);
    g.addColorStop(0,'transparent');g.addColorStop(0.5,'rgba(0,212,255,0.25)');g.addColorStop(1,'transparent');
    ctx.fillStyle=g; ctx.fillRect(0,y-3,w,6);
  }

  function drawTimestamp(ctx,w,h) {
    const ts=new Date().toLocaleTimeString('en-GB',{hour12:false});
    ctx.save();ctx.font='8px monospace';ctx.fillStyle='rgba(255,255,255,0.5)';
    ctx.fillText(ts,5,h-5);ctx.restore();
  }

  function genDetections(cam,w,h) {
    if (Math.random() > cam.risk * 0.6) return [];
    const count = Math.floor(Math.random()*2)+1;
    return Array.from({length:count},(_,i)=>{
      const bw=38+Math.random()*45, bh=70+Math.random()*55;
      const bx=8+Math.random()*(w-bw-16), by=8+Math.random()*(h-bh-16);
      const r=Math.random();
      let cls='person';
      if(r<0.08&&cam.risk>0.7) cls='suspicious';
      else if(r<0.15&&cam.risk>0.6) cls='loitering';
      else if(r<0.28) cls='bag';
      else if(r<0.38) cls='laptop';
      return {id:`D${Date.now()}${i}`,x:bx,y:by,w:bw,h:bh,cls,conf:0.71+Math.random()*0.28};
    });
  }

  function render(canvas,cam,idx) {
    if(!canvas) return;
    const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
    drawBackground(ctx,w,h,idx);
    drawScan(ctx,w,h,tick);
    (detections[cam.id]||[]).forEach(d=>drawBox(ctx,d));
    drawTimestamp(ctx,w,h);
  }

  function loop() {
    if(!running) return;
    tick++;
    if(tick%10===0) {
      cameras.forEach((cam,idx)=>{
        const canvas=document.getElementById(`canvas-${cam.id}`);
        if(!canvas) return;
        const nd=genDetections(cam,canvas.width,canvas.height);
        detections[cam.id]=nd;
        if(nd.some(d=>d.cls==='suspicious'||d.cls==='loitering'))
          subscribers.forEach(fn=>fn({type:'detection',cam,detections:nd}));
      });
    }
    cameras.forEach((cam,idx)=>render(document.getElementById(`canvas-${cam.id}`),cam,idx));
    frameId=requestAnimationFrame(loop);
  }

  return {
    cameras,
    start(){ running=true; loop(); },
    stop() { running=false; cancelAnimationFrame(frameId); },
    subscribe(fn){ subscribers.push(fn); },
    getDetections(id){ return detections[id]||[]; },
    getThreatLevel(){
      let a=0;
      Object.values(detections).forEach(ds=>ds.forEach(d=>{if(d.cls==='suspicious'||d.cls==='loitering')a++;}));
      if(a===0) return 'low';
      if(a<=1)  return 'medium';
      if(a<=3)  return 'high';
      return 'critical';
    }
  };
})();
