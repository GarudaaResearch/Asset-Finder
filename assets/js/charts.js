/**
 * CHARTS ENGINE — Analytics Visualizations
 * Wraps Chart.js for all dashboard charts
 */
const ChartsEngine = (() => {
  const CYAN   = 'rgba(0,212,255,';
  const PURPLE = 'rgba(139,92,246,';
  const GREEN  = 'rgba(16,185,129,';
  const AMBER  = 'rgba(245,158,11,';
  const RED    = 'rgba(239,68,68,';

  const defaults = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color:'#94a3b8', font:{ family:'Inter',size:11 }, boxWidth:12 } },
      tooltip: {
        backgroundColor:'rgba(17,24,39,0.95)',
        titleColor:'#f1f5f9', bodyColor:'#94a3b8',
        borderColor:'rgba(0,212,255,0.3)', borderWidth:1,
        cornerRadius:8
      }
    },
    scales: {
      x: { ticks:{color:'#475569',font:{size:10}}, grid:{color:'rgba(255,255,255,0.04)'} },
      y: { ticks:{color:'#475569',font:{size:10}}, grid:{color:'rgba(255,255,255,0.06)'}, beginAtZero:true }
    }
  };

  const chartInstances = {};

  function mkLine(id, labels, datasets, extra={}) {
    const canvas = document.getElementById(id);
    if(!canvas) return null;
    if(chartInstances[id]) chartInstances[id].destroy();
    const chart = new Chart(canvas, {
      type:'line',
      data:{ labels, datasets },
      options: { ...defaults, ...extra }
    });
    chartInstances[id] = chart;
    return chart;
  }

  function mkBar(id, labels, datasets, extra={}) {
    const canvas = document.getElementById(id);
    if(!canvas) return null;
    if(chartInstances[id]) chartInstances[id].destroy();
    const chart = new Chart(canvas, {
      type:'bar',
      data:{ labels, datasets },
      options: { ...defaults, ...extra }
    });
    chartInstances[id] = chart;
    return chart;
  }

  function mkDoughnut(id, labels, data, colors) {
    const canvas = document.getElementById(id);
    if(!canvas) return null;
    if(chartInstances[id]) chartInstances[id].destroy();
    const chart = new Chart(canvas, {
      type:'doughnut',
      data:{ labels, datasets:[{ data, backgroundColor:colors, borderWidth:2, borderColor:'#111827', hoverOffset:6 }] },
      options:{ responsive:true, maintainAspectRatio:false,
        plugins:{ legend:{position:'right',labels:{color:'#94a3b8',font:{family:'Inter',size:11},boxWidth:12}},
          tooltip:defaults.plugins.tooltip }
      }
    });
    chartInstances[id] = chart;
    return chart;
  }

  function hourlyRiskChart(id, forecast) {
    const hours = Array.from({length:24},(_,i)=>`${String(i).padStart(2,'0')}:00`);
    return mkLine(id, hours,
      [{ label:'Theft Risk %', data: forecast.map(v=>+(v*100).toFixed(1)),
         borderColor:`${CYAN}1)`, backgroundColor:`${CYAN}0.1)`,
         fill:true, tension:0.4, pointRadius:3, pointHoverRadius:6,
         pointBackgroundColor:`${CYAN}1)` }],
      { plugins:{ ...defaults.plugins, legend:{display:false} } }
    );
  }

  function incidentTrendChart(id, monthlyData) {
    const labels = Array.from({length:30},(_,i)=>`Day ${i+1}`);
    return mkLine(id, labels,
      [{ label:'Incidents', data: monthlyData.slice(0,30),
         borderColor:`${RED}1)`, backgroundColor:`${RED}0.1)`,
         fill:true, tension:0.4, pointRadius:2 },
       { label:'Prevented', data: monthlyData.slice(0,30).map(v=>Math.max(0,v-Math.floor(Math.random()*2))),
         borderColor:`${GREEN}1)`, backgroundColor:`${GREEN}0.05)`,
         fill:true, tension:0.4, pointRadius:2 }]
    );
  }

  function zoneRiskBarChart(id, scores) {
    const labels = Object.values(scores).map ? Object.keys(scores) : ['Z001','Z002','Z003','Z004','Z005','Z006'];
    const vals   = Object.values(scores).map(v=>+(v*100).toFixed(1));
    const colors = vals.map(v=> v>80?`${RED}0.8)`: v>60?`${AMBER}0.8)`: v>40?`${CYAN}0.7)`:`${GREEN}0.7)`);
    return mkBar(id, labels,
      [{ label:'Risk Score (%)', data:vals, backgroundColor:colors, borderRadius:6, borderSkipped:false }]
    );
  }

  function alertTypeChart(id) {
    return mkDoughnut(id,
      ['Behavioral','RFID Missing','Intrusion','Access Violation','False Alarm'],
      [32,24,14,18,12],
      [`${RED}0.85)`,`${AMBER}0.85)`,`${PURPLE}0.85)`,`${CYAN}0.85)`,`rgba(100,116,139,0.7)`]
    );
  }

  function behavioralScoreChart(id, scoreHistory) {
    const labels = scoreHistory.map((_,i)=>`-${scoreHistory.length-i}s`);
    return mkLine(id, labels,
      [{ label:'LSTM Anomaly Score', data: scoreHistory.map(v=>+(v*100).toFixed(1)),
         borderColor:`${PURPLE}1)`, backgroundColor:`${PURPLE}0.12)`,
         fill:true, tension:0.5, pointRadius:2 }],
      { plugins:{ ...defaults.plugins, legend:{display:false} },
        scales:{...defaults.scales, y:{...defaults.scales.y, max:100}} }
    );
  }

  function update(id, newData) {
    const chart = chartInstances[id];
    if(!chart) return;
    if(Array.isArray(newData)) {
      chart.data.datasets[0].data = newData;
    } else {
      Object.assign(chart.data, newData);
    }
    chart.update('none');
  }

  return {
    hourlyRiskChart, incidentTrendChart, zoneRiskBarChart,
    alertTypeChart, behavioralScoreChart, update,
    destroy(id) { if(chartInstances[id]) chartInstances[id].destroy(); }
  };
})();
