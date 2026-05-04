/**
 * PREDICTIVE RISK ENGINE
 * Temporal + spatial theft probability modeling
 */
const RiskEngine = (() => {
  // Hour-of-day base risk weights (0-23)
  const hourWeights = [
    0.85,0.90,0.88,0.82,0.70,0.55, // 0-5 AM: late night high risk
    0.40,0.35,0.25,0.22,0.20,0.22, // 6-11 AM: low risk
    0.28,0.30,0.35,0.38,0.42,0.48, // 12-5 PM: afternoon moderate
    0.55,0.62,0.70,0.75,0.80,0.84  // 6-11 PM: evening rising
  ];

  // Day-of-week weights (0=Sun, 6=Sat)
  const dayWeights = [0.75, 0.30, 0.28, 0.30, 0.32, 0.55, 0.72];

  // Zone base risk
  const zoneBaseRisk = {
    Z001:0.82, Z002:0.65, Z003:0.91,
    Z004:0.78, Z005:0.58, Z006:0.72
  };

  const zoneNames = {
    Z001:'CS Lab A', Z002:'Library', Z003:'Server Room',
    Z004:'Electronics Lab', Z005:'Hostel C', Z006:'Parking North'
  };

  // Event calendar modifiers
  const eventModifiers = {
    'exam_week':    1.45,
    'holiday':      1.35,
    'after_hours':  1.55,
    'maintenance':  1.25,
    'normal':       1.0
  };

  let currentEvent = 'normal';
  let cachedScores = {};
  let subscribers = [];
  let intervalId = null;

  function computeZoneRisk(zoneId) {
    const now = new Date();
    const hour = now.getHours();
    const day  = now.getDay();
    const base  = zoneBaseRisk[zoneId] || 0.5;
    const hFactor = hourWeights[hour];
    const dFactor = dayWeights[day];
    const eFactor = eventModifiers[currentEvent] || 1.0;
    const noise = (Math.random() - 0.5) * 0.06;
    return Math.min(0.99, Math.max(0.01, base * hFactor * dFactor * eFactor + noise));
  }

  function computeAllZones() {
    const scores = {};
    Object.keys(zoneBaseRisk).forEach(z => { scores[z] = computeZoneRisk(z); });
    cachedScores = scores;
    return scores;
  }

  function getHourlyForecast(zoneId) {
    // 24-hour probability forecast
    const base = zoneBaseRisk[zoneId] || 0.5;
    const now = new Date();
    const day = now.getDay();
    return hourWeights.map((hw, h) =>
      Math.min(0.99, base * hw * dayWeights[day] * (eventModifiers[currentEvent]||1.0))
    );
  }

  function getWeeklyHeatmap() {
    // 7 days x 24 hours risk matrix for heatmap
    const matrix = [];
    for(let d=0;d<7;d++) {
      const row = [];
      for(let h=0;h<24;h++) {
        const base = 0.55;
        row.push(Math.min(0.99, base * hourWeights[h] * dayWeights[d]));
      }
      matrix.push(row);
    }
    return matrix;
  }

  function getTopRiskZones() {
    return Object.entries(cachedScores)
      .sort((a,b)=>b[1]-a[1])
      .map(([id,score])=>({ id, name:zoneNames[id], score }));
  }

  function tick() {
    const scores = computeAllZones();
    subscribers.forEach(fn => fn({ type:'risk_update', scores }));
  }

  return {
    start(ms=5000) { computeAllZones(); intervalId=setInterval(tick,ms); },
    stop() { clearInterval(intervalId); },
    subscribe(fn) { subscribers.push(fn); },
    setEvent(evt) { currentEvent=evt; computeAllZones(); },
    getZoneRisks() { return Object.keys(zoneBaseRisk).length?cachedScores:computeAllZones(); },
    getTopRiskZones,
    getHourlyForecast,
    getWeeklyHeatmap,
    getOverallThreat() {
      const vals = Object.values(cachedScores);
      if(!vals.length) return 0;
      return vals.reduce((a,b)=>a+b,0)/vals.length;
    },
    getCurrentEvent(){ return currentEvent; },
    zoneNames
  };
})();
