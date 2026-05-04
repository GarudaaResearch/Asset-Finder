/**
 * RISK HEATMAP RENDERER
 * Canvas-based campus zone heatmap with animated risk overlays
 */
const HeatmapRenderer = (() => {
  const ZONES = [
    { id:'Z001', name:'CS Lab A',       x:30,  y:30,  w:170, h:110, baseRisk:0.82 },
    { id:'Z002', name:'Library',         x:220, y:30,  w:200, h:110, baseRisk:0.65 },
    { id:'Z003', name:'Server Room',     x:440, y:30,  w:130, h:110, baseRisk:0.91 },
    { id:'Z004', name:'Electronics Lab', x:30,  y:165, w:170, h:100, baseRisk:0.78 },
    { id:'Z005', name:'Hostel C',        x:220, y:165, w:170, h:100, baseRisk:0.58 },
    { id:'Z006', name:'Parking North',   x:410, y:165, w:165, h:100, baseRisk:0.72 },
  ];

  let animId = null;
  let tick = 0;
  let currentScores = {};
  ZONES.forEach(z => { currentScores[z.id] = z.baseRisk; });

  function riskToColor(risk, alpha=0.55) {
    // Safe(green) → Warn(amber) → Danger(red) → Critical(magenta)
    let r,g,b;
    if(risk < 0.4) { r=16; g=185; b=129; }
    else if(risk < 0.6) {
      const t=(risk-0.4)/0.2;
      r=Math.round(16+(245-16)*t); g=Math.round(185+(158-185)*t); b=Math.round(129+(11-129)*t);
    } else if(risk < 0.8) {
      const t=(risk-0.6)/0.2;
      r=Math.round(245+(239-245)*t); g=Math.round(158+(68-158)*t); b=Math.round(11+(68-11)*t);
    } else {
      const t=(risk-0.8)/0.2;
      r=Math.round(239+(255-239)*t); g=Math.round(68+(45-68)*t); b=Math.round(68+(85-68)*t);
    }
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function drawZone(ctx, zone, score, t) {
    const {x,y,w,h,name} = zone;
    const pulse = 0.06 * Math.sin(t*0.04 + zone.x);

    // Shadow glow
    ctx.save();
    ctx.shadowColor = riskToColor(score, 1);
    ctx.shadowBlur = 20 + 10*Math.sin(t*0.05);

    // Fill
    ctx.fillStyle = riskToColor(score, 0.45 + pulse);
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,8);
    ctx.fill();

    // Stroke
    ctx.strokeStyle = riskToColor(score, 0.85);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // Zone label
    ctx.save();
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.textAlign = 'center';
    ctx.fillText(name, x+w/2, y+h/2-8);

    // Risk percentage
    ctx.font = 'bold 16px JetBrains Mono, monospace';
    ctx.fillStyle = riskToColor(score, 1);
    ctx.fillText(`${(score*100).toFixed(0)}%`, x+w/2, y+h/2+12);

    // Risk label
    ctx.font = '9px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    const lbl = score>0.8?'CRITICAL':score>0.65?'HIGH':score>0.45?'MEDIUM':'LOW';
    ctx.fillText(lbl, x+w/2, y+h/2+28);
    ctx.restore();
  }

  function drawGrid(ctx, cw, ch) {
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for(let x=0;x<cw;x+=30){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,ch);ctx.stroke();}
    for(let y=0;y<ch;y+=30){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(cw,y);ctx.stroke();}
  }

  function drawConnectors(ctx) {
    // Draw corridors between zones
    ctx.save();
    ctx.strokeStyle='rgba(0,212,255,0.1)';
    ctx.lineWidth=8;
    ctx.setLineDash([6,8]);
    ctx.beginPath(); ctx.moveTo(200,85); ctx.lineTo(220,85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(420,85); ctx.lineTo(440,85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(115,140);ctx.lineTo(115,165);ctx.stroke();
    ctx.beginPath(); ctx.moveTo(320,140);ctx.lineTo(320,165);ctx.stroke();
    ctx.beginPath(); ctx.moveTo(200,215);ctx.lineTo(220,215);ctx.stroke();
    ctx.beginPath(); ctx.moveTo(390,215);ctx.lineTo(410,215);ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function frame(canvasId) {
    const canvas = document.getElementById(canvasId);
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    const cw = canvas.width, ch = canvas.height;
    ctx.clearRect(0,0,cw,ch);

    // Background
    ctx.fillStyle='#0a0e1a'; ctx.fillRect(0,0,cw,ch);
    drawGrid(ctx,cw,ch);
    drawConnectors(ctx);

    ZONES.forEach(z => drawZone(ctx, z, currentScores[z.id]||z.baseRisk, tick));

    // Timestamp
    ctx.save();
    ctx.font='9px JetBrains Mono,monospace';
    ctx.fillStyle='rgba(255,255,255,0.3)';
    ctx.fillText(`LIVE — ${new Date().toLocaleTimeString('en-GB',{hour12:false})}`, 8, ch-8);
    ctx.restore();

    tick++;
    animId = requestAnimationFrame(() => frame(canvasId));
  }

  return {
    render(canvasId) { frame(canvasId); },
    stop() { cancelAnimationFrame(animId); },
    updateScores(scores) {
      Object.assign(currentScores, scores);
    },
    getZones() { return ZONES; }
  };
})();
