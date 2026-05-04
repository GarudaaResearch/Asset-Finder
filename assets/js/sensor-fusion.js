/**
 * IoT SENSOR FUSION ENGINE
 * Bayesian fusion of RFID, motion sensors, and smart lock events
 */
const SensorFusion = (() => {
  const RFID_TAGS = [
    { id:'RFID-TAG-A001', asset:'Dell XPS 15',       zone:'Z001', status:'present' },
    { id:'RFID-TAG-A002', asset:'HP Elitebook 840',  zone:'Z001', status:'present' },
    { id:'RFID-TAG-B001', asset:'Lenovo ThinkPad',   zone:'Z002', status:'present' },
    { id:'RFID-TAG-B002', asset:'Apple MacBook Pro', zone:'Z002', status:'alert'   },
    { id:'RFID-TAG-D001', asset:'Asus ROG Strix',    zone:'Z004', status:'present' },
    { id:'RFID-TAG-C001', asset:'Dell PowerEdge',    zone:'Z003', status:'present' },
    { id:'RFID-TAG-E001', asset:'iPad Pro 12.9',     zone:'Z005', status:'missing' },
    { id:'RFID-TAG-F001', asset:'MSI Creator Pro',   zone:'Z006', status:'alert'   },
  ];

  const MOTION_SENSORS = [
    { id:'MS-01', zone:'Z001', label:'Lab A Entry',        active:false },
    { id:'MS-02', zone:'Z001', label:'Lab A Rear',         active:false },
    { id:'MS-03', zone:'Z002', label:'Library Main',       active:false },
    { id:'MS-04', zone:'Z002', label:'Library Laptop Row', active:false },
    { id:'MS-05', zone:'Z003', label:'Server Corridor',    active:false },
    { id:'MS-06', zone:'Z003', label:'Server Inner',       active:false },
    { id:'MS-07', zone:'Z005', label:'Hostel C Hall',      active:false },
    { id:'MS-08', zone:'Z006', label:'Parking North A',    active:false },
  ];

  const SMART_LOCKS = [
    { id:'SL-01', zone:'Z001', label:'CS Lab A Main Door', state:'locked'   },
    { id:'SL-02', zone:'Z003', label:'Server Room Door',   state:'locked'   },
    { id:'SL-03', zone:'Z004', label:'Electronics Lab',    state:'unlocked' },
  ];

  let rfidTags     = JSON.parse(JSON.stringify(RFID_TAGS));
  let motionSensors= JSON.parse(JSON.stringify(MOTION_SENSORS));
  let smartLocks   = JSON.parse(JSON.stringify(SMART_LOCKS));
  let fusedEvents  = [];
  let subscribers  = [];
  let intervalId   = null;

  // Bayesian fusion: combine RFID absence + motion + lock state
  function fuseSignals() {
    const events = [];
    rfidTags.forEach(tag => {
      if(tag.status === 'missing') {
        // Check if motion sensor in same zone is active
        const motion = motionSensors.find(m => m.zone === tag.zone && m.active);
        const prob = motion ? 0.92 : 0.65;
        events.push({
          type:'rfid_missing',
          asset: tag.asset,
          zone: tag.zone,
          tagId: tag.id,
          probability: prob,
          severity: prob > 0.85 ? 'critical' : 'high',
          timestamp: new Date().toISOString(),
          detail: `RFID tag offline. ${motion?'Motion detected in zone.':'No motion detected.'}`
        });
      }
      if(tag.status === 'alert') {
        events.push({
          type:'rfid_alert',
          asset: tag.asset,
          zone: tag.zone,
          tagId: tag.id,
          probability: 0.78,
          severity: 'high',
          timestamp: new Date().toISOString(),
          detail: 'Asset RFID signal weakening — possible unauthorized movement'
        });
      }
    });
    return events;
  }

  function tick() {
    // Randomly toggle motion sensors
    motionSensors.forEach(ms => {
      ms.active = Math.random() < 0.3;
    });

    // Occasionally flip RFID status for simulation
    rfidTags.forEach(tag => {
      const r = Math.random();
      if(tag.status === 'present' && r < 0.03) tag.status = 'alert';
      else if(tag.status === 'alert'   && r < 0.25) tag.status = 'present';
    });

    // Occasionally toggle smart lock
    smartLocks.forEach(lock => {
      if(Math.random() < 0.05)
        lock.state = lock.state==='locked'?'unlocked':'locked';
    });

    const events = fuseSignals();
    fusedEvents = [...events, ...fusedEvents].slice(0,30);
    if(events.length>0)
      subscribers.forEach(fn => fn({ type:'sensor_event', events }));
  }

  return {
    start(ms=2500) { tick(); intervalId=setInterval(tick,ms); },
    stop() { clearInterval(intervalId); },
    subscribe(fn) { subscribers.push(fn); },
    getRFIDTags()     { return rfidTags; },
    getMotionSensors(){ return motionSensors; },
    getSmartLocks()   { return smartLocks; },
    getFusedEvents()  { return fusedEvents.slice(0,10); },
    getMissing()      { return rfidTags.filter(t=>t.status==='missing'); },
    getAlerts()       { return rfidTags.filter(t=>t.status==='alert'); },
    getSummary() {
      return {
        rfidOnline:  rfidTags.filter(t=>t.status==='present').length,
        rfidMissing: rfidTags.filter(t=>t.status==='missing').length,
        rfidAlert:   rfidTags.filter(t=>t.status==='alert').length,
        motionActive:motionSensors.filter(m=>m.active).length,
        locksLocked: smartLocks.filter(l=>l.state==='locked').length,
      };
    }
  };
})();
