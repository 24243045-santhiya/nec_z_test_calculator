function switchTest() {
  const t = document.getElementById('testType').value;
  const oneSampleForm = document.getElementById('oneSampleForm');
  const twoSampleForm = document.getElementById('twoSampleForm');

  if (oneSampleForm) {
    oneSampleForm.style.display = t === 'one_sample' ? '' : 'none';
  }

  if (twoSampleForm) {
    twoSampleForm.style.display = t === 'two_sample' ? '' : 'none';
  }
}

function loadExample(type) {
  if (type === 'one') {
    document.getElementById('testType').value = 'one_sample';
    switchTest();

    document.getElementById('x_bar').value = 52;
    document.getElementById('mu').value = 50;
    document.getElementById('sigma').value = 10;
    document.getElementById('n').value = 25;
    document.getElementById('alpha').value = '0.05';
    document.getElementById('tail').value = 'two';
  } else {
    document.getElementById('testType').value = 'two_sample';
    switchTest();

    document.getElementById('x1').value = 72;
    document.getElementById('x2').value = 68;
    document.getElementById('s1').value = 10;
    document.getElementById('s2').value = 12;
    document.getElementById('n1').value = 40;
    document.getElementById('n2').value = 35;
    document.getElementById('alpha').value = '0.05';
    document.getElementById('tail').value = 'two';
  }

  showError('');
}

function resetForm() {
  [
    'x_bar', 'mu', 'sigma', 'n',
    'x1', 'x2', 's1', 's2', 'n1', 'n2'
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  const alpha = document.getElementById('alpha');
  const tail = document.getElementById('tail');
  const testType = document.getElementById('testType');

  if (alpha) alpha.value = '0.05';
  if (tail) tail.value = 'two';
  if (testType) testType.value = 'one_sample';

  switchTest();

  const rp = document.getElementById('resultsPanel');
  if (rp) rp.style.display = 'none';

  const plotDiv = document.getElementById('plotDiv');
  if (plotDiv) plotDiv.innerHTML = '';

  showError('');
}

function validate(data) {
  if (!data.alpha || !data.tail || !data.test_type) {
    return 'Please fill all required fields.';
  }

  if (Number(data.alpha) <= 0 || Number(data.alpha) >= 1) {
    return 'Alpha must be between 0 and 1.';
  }

  if (data.test_type === 'one_sample') {
    if (!data.x_bar || !data.mu || !data.sigma || !data.n) {
      return 'All one-sample test fields are required.';
    }
    if (Number(data.sigma) <= 0) {
      return 'Population standard deviation must be positive.';
    }
    if (Number(data.n) < 1) {
      return 'Sample size must be at least 1.';
    }
  } else if (data.test_type === 'two_sample') {
    if (!data.x1 || !data.x2 || !data.s1 || !data.s2 || !data.n1 || !data.n2) {
      return 'All two-sample test fields are required.';
    }
    if (Number(data.s1) <= 0 || Number(data.s2) <= 0) {
      return 'Standard deviations must be positive.';
    }
    if (Number(data.n1) < 1 || Number(data.n2) < 1) {
      return 'Sample sizes must be at least 1.';
    }
  } else {
    return 'Invalid test type selected.';
  }

  return null;
}

function showError(msg) {
  const el = document.getElementById('errorMsg');
  if (!el) return;

  if (msg) {
    el.textContent = '⚠️ ' + msg;
    el.style.display = 'block';
  } else {
    el.textContent = '';
    el.style.display = 'none';
  }
}

async function calculate() {
  const testType = document.getElementById('testType').value;
  const alpha = document.getElementById('alpha').value;
  const tail = document.getElementById('tail').value;

  const data = {
    test_type: testType,
    alpha: alpha,
    tail: tail,

    x_bar: document.getElementById('x_bar') ? document.getElementById('x_bar').value : '',
    mu: document.getElementById('mu') ? document.getElementById('mu').value : '',
    sigma: document.getElementById('sigma') ? document.getElementById('sigma').value : '',
    n: document.getElementById('n') ? document.getElementById('n').value : '',

    x1: document.getElementById('x1') ? document.getElementById('x1').value : '',
    x2: document.getElementById('x2') ? document.getElementById('x2').value : '',
    s1: document.getElementById('s1') ? document.getElementById('s1').value : '',
    s2: document.getElementById('s2') ? document.getElementById('s2').value : '',
    n1: document.getElementById('n1') ? document.getElementById('n1').value : '',
    n2: document.getElementById('n2') ? document.getElementById('n2').value : ''
  };

  const err = validate(data);
  if (err) {
    showError(err);
    return;
  }

  showError('');

  try {
    const res = await fetch('/calculate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });

    const result = await res.json();
    console.log('Backend response:', result);

    if (!res.ok) {
      showError(result.error || ('Server error: ' + res.status));
      return;
    }

    renderResults(result, tail, alpha);

  } catch (e) {
    console.error('Fetch error:', e);
    showError('Connection failed. Make sure Flask is running on http://127.0.0.1:5000');
  }
}

let lastResult = null;

function renderResults(r, tail, alpha) {
  lastResult = { r, tail, alpha };

  const panel = document.getElementById('resultsPanel');
  if (!panel) {
    alert('resultsPanel div not found in HTML!');
    return;
  }

  panel.style.display = 'block';

  const card = document.getElementById('decisionCard');
  if (card) {
    card.className = 'glass-card decision-card ' + (r.reject ? 'red' : 'green');
  }

  const decisionIcon = document.getElementById('decisionIcon');
  const decisionText = document.getElementById('decisionText');
  const interpretText = document.getElementById('interpretText');

  if (decisionIcon) decisionIcon.textContent = r.reject ? '❌' : '✅';
  if (decisionText) decisionText.textContent = r.decision || '';
  if (interpretText) interpretText.textContent = r.interpretation || '';

  const zVal = document.getElementById('zVal');
  const pVal = document.getElementById('pVal');
  const critVal = document.getElementById('critVal');
  const seVal = document.getElementById('seVal');
  const stepsDiv = document.getElementById('stepsDiv');

  if (zVal) zVal.textContent = r.z ?? '';
  if (pVal) pVal.textContent = r.p_value ?? '';
  if (critVal) critVal.textContent = Array.isArray(r.critical) ? r.critical.join(', ') : '';
  if (seVal) seVal.textContent = r.se ?? '';

  if (stepsDiv && Array.isArray(r.steps)) {
    stepsDiv.innerHTML = r.steps
      .map(step => `<div class="step-item">📌 ${step}</div>`)
      .join('');
  }

  plotGraph(r.z, r.critical, tail);

  panel.scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}

function normalPDF(x) {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x);
}

function rejectShade(from, to, color, name) {
  const fx = [];
  const fy = [];

  for (let v = from; v <= to; v += 0.05) {
    fx.push(parseFloat(v.toFixed(3)));
    fy.push(normalPDF(v));
  }

  return {
    x: fx,
    y: fy,
    type: 'scatter',
    mode: 'none',
    fill: 'tozeroy',
    fillcolor: color,
    name: name,
    showlegend: true
  };
}

function plotGraph(zVal, criticals, tail) {
  const plotDiv = document.getElementById('plotDiv');
  if (!plotDiv || typeof Plotly === 'undefined') return;

  const x = [];
  const y = [];

  for (let v = -4; v <= 4; v += 0.05) {
    x.push(parseFloat(v.toFixed(3)));
    y.push(normalPDF(v));
  }

  const traces = [
    {
      x: x,
      y: y,
      type: 'scatter',
      mode: 'lines',
      name: 'Normal Curve',
      line: { color: '#6c63ff', width: 3 },
      fill: 'tozeroy',
      fillcolor: 'rgba(108,99,255,0.1)'
    }
  ];

  if (Array.isArray(criticals) && criticals.length > 0) {
    if (tail === 'two' && criticals.length >= 2) {
      traces.push(rejectShade(-4, criticals[0], 'rgba(255,82,82,0.4)', 'Left Rejection'));
      traces.push(rejectShade(criticals[1], 4, 'rgba(255,82,82,0.4)', 'Right Rejection'));
    } else if (tail === 'left') {
      traces.push(rejectShade(-4, criticals[0], 'rgba(255,82,82,0.4)', 'Rejection'));
    } else if (tail === 'right') {
      traces.push(rejectShade(criticals[0], 4, 'rgba(255,82,82,0.4)', 'Rejection'));
    }
  }

  const shapes = [];
  const annotations = [];

  if (typeof zVal === 'number') {
    shapes.push({
      type: 'line',
      x0: zVal,
      x1: zVal,
      y0: 0,
      y1: normalPDF(0),
      line: { color: '#ff6584', width: 3, dash: 'dash' }
    });

    annotations.push({
      x: zVal,
      y: normalPDF(Math.max(-3.9, Math.min(3.9, zVal))) + 0.02,
      text: 'Z = ' + zVal,
      showarrow: false,
      font: { color: '#ff6584', size: 12 }
    });
  }

  if (Array.isArray(criticals)) {
    criticals.forEach(cv => {
      shapes.push({
        type: 'line',
        x0: cv,
        x1: cv,
        y0: 0,
        y1: normalPDF(0),
        line: { color: '#ffd700', width: 2, dash: 'dot' }
      });

      annotations.push({
        x: cv,
        y: normalPDF(Math.max(-3.9, Math.min(3.9, cv))) + 0.02,
        text: 'C = ' + cv,
        showarrow: false,
        font: { color: '#ffd700', size: 12 }
      });
    });
  }

  const layout = {
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    font: { color: '#f0f0f0', family: 'Inter' },
    xaxis: {
      title: 'Z Score',
      gridcolor: 'rgba(255,255,255,0.1)',
      zerolinecolor: 'rgba(255,255,255,0.3)'
    },
    yaxis: {
      title: 'Density',
      gridcolor: 'rgba(255,255,255,0.1)'
    },
    shapes: shapes,
    annotations: annotations,
    legend: { bgcolor: 'rgba(0,0,0,0.3)' },
    margin: { t: 20, b: 50 }
  };

  Plotly.newPlot('plotDiv', traces, layout, {
    responsive: true,
    displayModeBar: false
  });
}

function exportPDF() {
  if (!lastResult) return;
  if (!window.jspdf) {
    alert('jsPDF library not loaded.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const r = lastResult.r;
  let yPos = 20;

  doc.setFontSize(20);
  doc.setTextColor(108, 99, 255);
  doc.text('ZTest Pro - Analysis Report', 20, yPos);
  yPos += 12;

  doc.setFontSize(11);
  doc.setTextColor(50, 50, 50);
  doc.text('Date     : ' + new Date().toLocaleString(), 20, yPos);
  yPos += 8;
  doc.text('Decision : ' + (r.decision || ''), 20, yPos);
  yPos += 8;
  doc.text('Z Value  : ' + (r.z ?? ''), 20, yPos);
  yPos += 6;
  doc.text('P-Value  : ' + (r.p_value ?? ''), 20, yPos);
  yPos += 6;
  doc.text('Critical : ' + (Array.isArray(r.critical) ? r.critical.join(', ') : ''), 20, yPos);
  yPos += 6;
  doc.text('Std Error: ' + (r.se ?? ''), 20, yPos);
  yPos += 12;

  doc.setFontSize(13);
  doc.setTextColor(108, 99, 255);
  doc.text('Step-by-Step Solution:', 20, yPos);
  yPos += 8;

  doc.setFontSize(10);
  doc.setTextColor(50, 50, 50);

  if (Array.isArray(r.steps)) {
    r.steps.forEach(step => {
      doc.text(step, 22, yPos, { maxWidth: 166 });
      yPos += 7;
    });
  }

  yPos += 5;
  doc.text('Interpretation: ' + (r.interpretation || ''), 20, yPos, { maxWidth: 170 });

  const plotDiv = document.getElementById('plotDiv');
  if (!plotDiv || typeof Plotly === 'undefined') {
    doc.save('ztest_report.pdf');
    return;
  }

  Plotly.toImage(plotDiv, {
    format: 'png',
    width: 550,
    height: 320
  }).then(img => {
    doc.addPage();
    doc.setFontSize(14);
    doc.setTextColor(108, 99, 255);
    doc.text('Normal Distribution Curve', 20, 15);
    doc.addImage(img, 'PNG', 20, 25, 170, 100);
    doc.save('ztest_report.pdf');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  switchTest();
});
