/**
 * APP CORE — Navigation, State, UI Orchestration
 */
const App = (() => {
  let threatLevel = 'medium';
  let statIntervalId = null;
  let alertListeners = [];

  /* ---- Threat Badge ---- */
  function updateThreatBadge(level) {
    threatLevel = level;
    const badge = document.getElementById('threatBadge');
    if(!badge) return;
    badge.className = `threat-badge ${level}`;
    badge.innerHTML = `<span class="pulse-dot"></span>${level.toUpperCase()} THREAT`;
  }

  /* ---- Animated stat counters ---- */
  function animateCount(el, target, suffix='') {
    if(!el) return;
    const start = parseInt(el.textContent)||0;
    const dur = 800, steps = 30, inc = (target-start)/steps;
    let current = start, s = 0;
    const iv = setInterval(()=>{
      s++;
      current += inc;
      el.textContent = Math.round(current)+suffix;
      if(s>=steps){ el.textContent=target+suffix; clearInterval(iv); }
    },dur/steps);
  }

  /* ---- Live clock ---- */
  function startClock() {
    const el = document.getElementById('liveClock');
    if(!el) return;
    const update = ()=>{ el.textContent = new Date().toLocaleTimeString('en-GB',{hour12:false}); };
    update(); setInterval(update, 1000);
  }

  /* ---- Update nav alert count ---- */
  function updateNavBadge(count) {
    const badge = document.getElementById('navAlertCount');
    if(badge) { badge.textContent=count; badge.style.display=count?'inline-flex':'none'; }
  }

  /* ---- Render alert list ---- */
  function renderAlerts(containerId, alerts) {
    const el = document.getElementById(containerId);
    if(!el) return;
    const SEV_COLOR = { critical:'danger', high:'warn', medium:'warn', low:'info' };
    el.innerHTML = alerts.slice(0,8).map(a=>`
      <div class="alert-strip ${SEV_COLOR[a.severity]||'info'} anim-fade-up">
        <span style="font-size:1rem">${a.icon} ${a.typeIcon}</span>
        <div style="flex:1;min-width:0">
          <div class="fw-700 text-sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.message}</div>
          <div class="text-xs text-muted">${a.zone} · AI Confidence: ${(a.aiConfidence*100).toFixed(0)}%</div>
        </div>
        <span class="alert-time">${a.timeStr}</span>
      </div>`).join('');
  }

  /* ---- Render event stream ---- */
  function renderEventStream(containerId, alerts) {
    const el = document.getElementById(containerId);
    if(!el) return;
    const SEV_BG = { critical:'rgba(239,68,68,0.2)', high:'rgba(245,158,11,0.2)', medium:'rgba(0,212,255,0.1)', low:'rgba(255,255,255,0.05)' };
    const html = alerts.slice(0,12).map(a=>`
      <div class="event-item">
        <div class="event-icon" style="background:${SEV_BG[a.severity]}">${a.icon}</div>
        <div class="event-body">
          <div class="event-title">${a.message}</div>
          <div class="event-meta"><span>${a.zone}</span><span>${(a.aiConfidence*100).toFixed(0)}% confidence</span></div>
        </div>
        <span class="text-xs mono text-muted">${a.timeStr}</span>
      </div>`).join('');
    el.innerHTML = html;
  }

  /* ---- Render sensor tiles ---- */
  function renderSensors(containerId) {
    const el = document.getElementById(containerId);
    if(!el || typeof SensorFusion==='undefined') return;
    const rfid = SensorFusion.getRFIDTags().slice(0,6);
    const motion = SensorFusion.getMotionSensors().slice(0,2);
    el.innerHTML = [
      ...rfid.map(t=>`
        <div class="sensor-tile ${t.status==='missing'?'alert':t.status==='alert'?'warn':'active'}">
          <span class="sensor-icon">📡</span>
          <div class="sensor-info">
            <div class="sensor-name">${t.asset.length>16?t.asset.slice(0,16)+'…':t.asset}</div>
            <div class="sensor-val ${t.status==='present'?'ok':t.status==='alert'?'warn':'err'}">${t.status.toUpperCase()}</div>
          </div>
        </div>`),
      ...motion.map(m=>`
        <div class="sensor-tile ${m.active?'warn':'active'}">
          <span class="sensor-icon">🏃</span>
          <div class="sensor-info">
            <div class="sensor-name">${m.label}</div>
            <div class="sensor-val ${m.active?'warn':'ok'}">${m.active?'MOTION':'CLEAR'}</div>
          </div>
        </div>`)
    ].join('');
  }

  /* ---- Update stat cards ---- */
  function refreshStats() {
    if(typeof AlertSystem!=='undefined') {
      const c = AlertSystem.getCounts();
      animateCount(document.getElementById('statAlerts'), c.unacked);
      updateNavBadge(c.critical+c.high);
    }
    if(typeof RiskEngine!=='undefined') {
      const score = RiskEngine.getOverallThreat();
      const el = document.getElementById('statRisk');
      if(el) el.textContent = `${(score*100).toFixed(0)}%`;
      const lvl = score>0.8?'critical':score>0.6?'high':score>0.4?'medium':'low';
      updateThreatBadge(lvl);
    }
    if(typeof SensorFusion!=='undefined') {
      const s = SensorFusion.getSummary();
      const el = document.getElementById('statMissing');
      if(el) animateCount(el, s.rfidMissing+s.rfidAlert);
    }
  }

  return {
    init() {
      startClock();
      AlertSystem.requestNotificationPermission();
      AlertSystem.subscribe(evt => {
        if(evt.type==='new_alert') {
          renderAlerts('alertList', AlertSystem.getAlerts());
          renderEventStream('eventStream', AlertSystem.getAlerts());
          updateNavBadge(AlertSystem.getCounts().unacked);
        }
      });
      SensorFusion.subscribe(()=>renderSensors('sensorGrid'));
      statIntervalId = setInterval(refreshStats, 3000);
      refreshStats();
    },
    renderAlerts, renderEventStream, renderSensors,
    updateThreatBadge, animateCount
  };
})();
