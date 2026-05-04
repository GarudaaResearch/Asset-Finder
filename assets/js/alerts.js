/**
 * ALERT MANAGEMENT SYSTEM
 * Real-time alert generation, deduplication, and notification pipeline
 */
const AlertSystem = (() => {
  let alerts = [];
  let alertCount = 0;
  let subscribers = [];
  let intervalId = null;

  const TEMPLATES = [
    { sev:'critical', zone:'Z003', msg:'Biometric bypass attempt at Server Room door', type:'intrusion' },
    { sev:'critical', zone:'Z005', msg:'RFID tag offline — iPad Pro missing from Hostel C', type:'theft' },
    { sev:'high',     zone:'Z001', msg:'Suspicious person loitering near laptop storage for 18 min', type:'behavioral' },
    { sev:'high',     zone:'Z002', msg:'Asset movement detected without authorization — Library Laptop Zone', type:'rfid' },
    { sev:'high',     zone:'Z006', msg:'Motion detected in Parking Area — possible vehicle break-in', type:'motion' },
    { sev:'medium',   zone:'Z001', msg:'Smart card cloning suspected — rapid re-entry at CS Lab A', type:'access' },
    { sev:'medium',   zone:'Z004', msg:'Person re-identified entering restricted Electronics Lab zone', type:'reid' },
    { sev:'medium',   zone:'Z002', msg:'Bag size anomaly detected — object concealment suspected', type:'behavioral' },
    { sev:'low',      zone:'Z001', msg:'Camera CAM-02 signal intermittent — possible obstruction', type:'system' },
    { sev:'low',      zone:'Z005', msg:'After-hours access at Hostel C — verification required', type:'access' },
  ];

  const ICONS = { critical:'🚨', high:'⚠️', medium:'🔶', low:'ℹ️' };
  const TYPE_ICONS = { intrusion:'🚪', theft:'💻', behavioral:'👁️', rfid:'📡', motion:'🏃', access:'🔑', reid:'👤', system:'📷' };

  function createAlert(template, override={}) {
    alertCount++;
    return {
      id: `ALT-${Date.now()}-${alertCount}`,
      severity: override.severity || template.sev,
      zone: override.zone || template.zone,
      message: override.msg || template.msg,
      type: override.type || template.type,
      timestamp: new Date().toISOString(),
      timeStr: new Date().toLocaleTimeString('en-GB',{hour12:false}),
      acknowledged: false,
      icon: ICONS[override.severity||template.sev],
      typeIcon: TYPE_ICONS[override.type||template.type] || '🔔',
      aiConfidence: 0.65 + Math.random()*0.34,
    };
  }

  function push(alert) {
    alerts.unshift(alert);
    if(alerts.length > 100) alerts.pop();
    subscribers.forEach(fn => fn({ type:'new_alert', alert }));
    // Browser notification (if permission granted)
    if(Notification.permission === 'granted' && alert.severity === 'critical') {
      new Notification(`🚨 THEFT ALERT — ${alert.zone}`, {
        body: alert.message,
        icon: 'assets/img/icon.png'
      });
    }
  }

  // Subscribe to other engine events
  function wireEngines() {
    if(typeof AIEngine !== 'undefined') {
      AIEngine.subscribe(evt => {
        if(evt.type === 'detection') {
          const cam = evt.cam;
          const hasSuspect = evt.detections.some(d=>d.cls==='suspicious'||d.cls==='loitering');
          if(hasSuspect) {
            const sev = cam.risk > 0.8 ? 'critical' : 'high';
            push(createAlert({sev,zone:cam.zone,msg:`AI detected ${hasSuspect?'suspicious person':'loitering'} on ${cam.name}`,type:'behavioral'}));
          }
        }
      });
    }
    if(typeof SensorFusion !== 'undefined') {
      SensorFusion.subscribe(evt => {
        if(evt.type === 'sensor_event') {
          evt.events.forEach(e => {
            if(e.severity === 'critical' || e.severity === 'high') {
              push(createAlert({sev:e.severity,zone:e.zone,msg:e.detail,type:'rfid'},{severity:e.severity,zone:e.zone,msg:e.detail,type:'rfid'}));
            }
          });
        }
      });
    }
    if(typeof BehavioralEngine !== 'undefined') {
      BehavioralEngine.subscribe(evt => {
        if(evt.type === 'behavioral_anomaly' && evt.anomaly.severity !== 'low') {
          const a = evt.anomaly;
          push(createAlert({},{severity:a.severity,zone:a.zone,msg:`Behavioral anomaly [${a.behavior}] — Score: ${(a.score*100).toFixed(0)}%`,type:'behavioral'}));
        }
      });
    }
  }

  function autoGenerate() {
    // Occasionally push a random alert for demo vibrancy
    if(Math.random() < 0.4) {
      const tmpl = TEMPLATES[Math.floor(Math.random()*TEMPLATES.length)];
      push(createAlert(tmpl));
    }
  }

  return {
    start(ms=6000) {
      wireEngines();
      // Push 2 initial alerts
      push(createAlert(TEMPLATES[0]));
      push(createAlert(TEMPLATES[4]));
      intervalId = setInterval(autoGenerate, ms);
    },
    stop() { clearInterval(intervalId); },
    subscribe(fn) { subscribers.push(fn); },
    getAlerts(n=20) { return alerts.slice(0,n); },
    acknowledge(id) {
      const a = alerts.find(x=>x.id===id);
      if(a) a.acknowledged = true;
    },
    getCounts() {
      return {
        total:    alerts.length,
        critical: alerts.filter(a=>a.severity==='critical'&&!a.acknowledged).length,
        high:     alerts.filter(a=>a.severity==='high'&&!a.acknowledged).length,
        medium:   alerts.filter(a=>a.severity==='medium'&&!a.acknowledged).length,
        low:      alerts.filter(a=>a.severity==='low'&&!a.acknowledged).length,
        unacked:  alerts.filter(a=>!a.acknowledged).length,
      };
    },
    requestNotificationPermission() {
      if('Notification' in window && Notification.permission === 'default')
        Notification.requestPermission();
    }
  };
})();
