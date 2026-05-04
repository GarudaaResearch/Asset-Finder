/**
 * BEHAVIORAL INTELLIGENCE — LSTM-inspired Anomaly Scoring
 * Tracks movement patterns, loitering, repeated zone presence
 */
const BehavioralEngine = (() => {
  const zones = ['Z001','Z002','Z003','Z004','Z005','Z006'];
  const zoneNames = {
    Z001:'CS Lab A', Z002:'Library', Z003:'Server Room',
    Z004:'Electronics Lab', Z005:'Hostel C', Z006:'Parking North'
  };

  // Simulated person tracks
  let tracks = {};
  let anomalies = [];
  let subscribers = [];
  let intervalId = null;

  const BEHAVIORS = [
    'Loitering near asset storage',
    'Repeated entry/exit within 5 min',
    'Presence in restricted zone',
    'Unusual movement trajectory',
    'Bag size inconsistency',
    'Face obscured by clothing',
    'Slow walk near laptop area',
    'Multiple zone transitions',
    'Access outside permitted hours',
    'Person re-identified from watchlist',
  ];

  function lstmScore(history) {
    // Simplified LSTM-like scoring: exponential weighting of recent events
    if (!history || history.length === 0) return 0;
    let score = 0;
    history.forEach((h,i) => {
      const weight = Math.exp((i - history.length) * 0.3);
      score += h.anomalyWeight * weight;
    });
    return Math.min(1, score / history.length * 2.5);
  }

  function generateTrack() {
    const id = `PERSON-${Math.floor(Math.random()*9000)+1000}`;
    const zone = zones[Math.floor(Math.random()*zones.length)];
    const isAnomaly = Math.random() < 0.35;
    const history = Array.from({length:6},(_,i)=>({
      t: Date.now() - (6-i)*60000,
      zone: zones[Math.floor(Math.random()*zones.length)],
      anomalyWeight: isAnomaly ? 0.4+Math.random()*0.5 : Math.random()*0.15
    }));
    const score = lstmScore(history);
    return { id, zone, zoneName:zoneNames[zone], score, isAnomaly,
      behavior: isAnomaly ? BEHAVIORS[Math.floor(Math.random()*BEHAVIORS.length)] : 'Normal movement',
      duration: Math.floor(Math.random()*25)+1,
      history };
  }

  function tick() {
    // Refresh 2-3 tracks per interval
    const count = 2 + Math.floor(Math.random()*2);
    for(let i=0;i<count;i++) {
      const t = generateTrack();
      tracks[t.id] = t;
      if(t.score > 0.65) {
        const anomaly = {
          id: `ANOM-${Date.now()}-${i}`,
          personId: t.id,
          zone: t.zone,
          zoneName: t.zoneName,
          score: t.score,
          behavior: t.behavior,
          timestamp: new Date().toISOString(),
          severity: t.score > 0.85 ? 'critical' : t.score > 0.7 ? 'high' : 'medium'
        };
        anomalies.unshift(anomaly);
        if(anomalies.length > 50) anomalies.pop();
        subscribers.forEach(fn => fn({ type:'behavioral_anomaly', anomaly }));
      }
    }
    // Prune old tracks
    const keys = Object.keys(tracks);
    if(keys.length > 20) delete tracks[keys[0]];
  }

  return {
    start(intervalMs=3000) { intervalId = setInterval(tick, intervalMs); tick(); },
    stop() { clearInterval(intervalId); },
    subscribe(fn) { subscribers.push(fn); },
    getTracks() { return Object.values(tracks); },
    getAnomalies() { return anomalies.slice(0,10); },
    getOverallScore() {
      const vals = Object.values(tracks).map(t=>t.score);
      if(!vals.length) return 0;
      return vals.reduce((a,b)=>a+b,0)/vals.length;
    },
    getZoneScores() {
      const zs = {};
      zones.forEach(z => { zs[z]=[]; });
      Object.values(tracks).forEach(t => { if(zs[t.zone]) zs[t.zone].push(t.score); });
      const result = {};
      zones.forEach(z => {
        const arr = zs[z];
        result[z] = arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : Math.random()*0.3;
      });
      return result;
    }
  };
})();
