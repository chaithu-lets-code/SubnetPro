const QOS_DSCP = [
  {name:'Default', dscp:'CS0', decimal:0, binary:'000000', note:'Best effort'},
  {name:'Priority', dscp:'CS1', decimal:8, binary:'001000', note:'Low-priority data'},
  {name:'Immediate', dscp:'CS2', decimal:16, binary:'010000', note:'OAM / management'},
  {name:'Critical', dscp:'CS3', decimal:24, binary:'011000', note:'Call signaling'},
  {name:'Streaming', dscp:'AF31', decimal:26, binary:'011010', note:'Medium drop; high priority'},
  {name:'Multimedia', dscp:'AF41', decimal:34, binary:'100010', note:'Video / conferencing'},
  {name:'High priority', dscp:'EF', decimal:46, binary:'101110', note:'Voice bearer / strict priority'},
  {name:'Network control', dscp:'CS6', decimal:48, binary:'110000', note:'Routing and control traffic'},
  {name:'Internetwork control', dscp:'CS7', decimal:56, binary:'111000', note:'Reserved control traffic'}
];

window.qosInit = function() {
  const page = document.getElementById('page-qos');
  if(!page || page.dataset.initialized === 'true') return;
  page.dataset.initialized = 'true';
  page.innerHTML = `
    <div class="page-header">
      <div class="page-title">QoS — DSCP Reference</div>
      <div class="page-desc">Class Selector · DSCP Values · Binary Markings · MPLS EXP Mapping</div>
    </div>
    <div class="card">
      <div class="card-hdr">🔎 Search DSCP Classes</div>
      <input id="qos-search" class="field" type="text" placeholder="Search EF, voice, AF41, 46…">
      <div id="qos-results" class="tbl-wrap" style="margin-top:12px"></div>
    </div>
    <div class="card" style="margin-top:12px">
      <div class="card-hdr">📦 Per-Hop Marking</div>
      <div class="results-grid">
        <div class="r-card"><div class="r-label">IP Precedence</div><div class="r-val blue" id="qos-precedence">0</div></div>
        <div class="r-card"><div class="r-label">DSCP Value</div><div class="r-val cyan" id="qos-dscp-dec">0</div></div>
        <div class="r-card"><div class="r-label">Binary</div><div class="r-val green" id="qos-dscp-bin">000000</div></div>
        <div class="r-card"><div class="r-label">MPLS EXP</div><div class="r-val amber" id="qos-exp">0</div></div>
      </div>
      <label class="field-label" style="display:block;margin-top:12px">DSCP decimal value</label>
      <input id="qos-dscp-input" class="field" type="number" min="0" max="63" value="46">
    </div>`;

  function renderRows(filter='') {
    const q = filter.trim().toLowerCase();
    const rows = QOS_DSCP.filter(x => [x.name,x.dscp,x.decimal,x.binary,x.note].join(' ').toLowerCase().includes(q));
    document.getElementById('qos-results').innerHTML = rows.length ? `
      <table class="tbl">
        <tr><th>Class</th><th>DSCP</th><th>Decimal</th><th>Binary</th><th>Usage</th></tr>
        ${rows.map(x => `<tr><td>${x.name}</td><td style="color:var(--cyan)">${x.dscp}</td><td>${x.decimal}</td><td>${x.binary}</td><td>${x.note}</td></tr>`).join('')}
      </table>` : '<div class="callout callout-warn">No matching DSCP class.</div>';
  }

  function renderMarking() {
    const input = document.getElementById('qos-dscp-input');
    let value = Number(input.value);
    if(!Number.isInteger(value) || value < 0 || value > 63) {
      input.className = 'field error';
      return;
    }
    input.className = 'field ok';
    document.getElementById('qos-dscp-dec').textContent = String(value);
    document.getElementById('qos-dscp-bin').textContent = value.toString(2).padStart(6,'0');
    document.getElementById('qos-precedence').textContent = String(value >>> 3);
    document.getElementById('qos-exp').textContent = String((value >>> 3));
  }

  renderRows();
  renderMarking();
  document.getElementById('qos-search').addEventListener('input', e => renderRows(e.target.value));
  document.getElementById('qos-dscp-input').addEventListener('input', renderMarking);
};
