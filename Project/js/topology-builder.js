(function () {
  'use strict';

  const STORAGE_KEY = 'subnetlab-topology-builder-v1';
  const DEVICE_LABELS = {
    router: 'Router', switch: 'Switch', pc: 'PC', server: 'Server', cloud: 'Internet'
  };

  const state = {
    nodes: [],
    links: [],
    tool: 'select',
    selectedType: 'router',
    linkStart: null,
    selectedNode: null,
    drag: null,
    nextId: 1
  };

  function escapeHTML(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildShell() {
    const page = document.getElementById('page-topology-builder');
    if (!page) return;

    page.innerHTML = `
      <div class="page-header">
        <div class="page-title">Topology Builder <span class="tag tag-e">Interactive</span></div>
        <div class="page-desc">Create drag-and-drop network diagrams with routers, switches, PCs, servers, and links.</div>
      </div>

      <div class="topology-builder">
        <div class="tb-toolbar">
          <div class="tb-tool-group" aria-label="Topology tools">
            <button type="button" class="tb-tool active" data-tb-tool="select">↖ Select</button>
            <button type="button" class="tb-tool" data-tb-tool="router">Router</button>
            <button type="button" class="tb-tool" data-tb-tool="switch">Switch</button>
            <button type="button" class="tb-tool" data-tb-tool="pc">PC</button>
            <button type="button" class="tb-tool" data-tb-tool="server">Server</button>
            <button type="button" class="tb-tool" data-tb-tool="cloud">Internet</button>
            <button type="button" class="tb-tool" data-tb-tool="link">↗ Link</button>
          </div>
          <div class="tb-action-group">
            <button type="button" class="tb-action" id="tb-save">Save</button>
            <button type="button" class="tb-action" id="tb-load">Load</button>
            <button type="button" class="tb-action" id="tb-export">Export JSON</button>
            <button type="button" class="tb-action" id="tb-import">Import</button>
            <button type="button" class="tb-action danger" id="tb-clear">Clear</button>
          </div>
        </div>

        <div class="tb-layout">
          <aside class="tb-properties">
            <div class="tb-panel-title">Selected Device</div>
            <div id="tb-properties-empty" class="tb-empty">Select a device to edit it.</div>
            <div id="tb-properties-form" hidden>
              <label class="tb-label" for="tb-node-name">Name</label>
              <input class="tb-input" id="tb-node-name" type="text" maxlength="24">
              <label class="tb-label" for="tb-node-ip">IP address</label>
              <input class="tb-input" id="tb-node-ip" type="text" placeholder="192.168.1.1">
              <button type="button" class="tb-action danger" id="tb-delete-node">Delete device</button>
            </div>
          </aside>

          <div class="tb-canvas-wrap">
            <svg id="tb-canvas" class="tb-canvas" viewBox="0 0 900 520" role="application" aria-label="Network topology canvas">
              <defs>
                <pattern id="tb-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(91,156,246,0.08)" stroke-width="1"/>
                </pattern>
              </defs>
              <rect width="900" height="520" fill="url(#tb-grid)"/>
              <g id="tb-links"></g>
              <g id="tb-nodes"></g>
            </svg>
            <div id="tb-status" class="tb-status" role="status" aria-live="polite">Select a tool, then click the canvas.</div>
          </div>
        </div>
      </div>

      <input id="tb-import-file" type="file" accept="application/json,.json" hidden>
    `;

    bindEvents();
    loadSaved(false);
  }

  function setStatus(message) {
    const status = document.getElementById('tb-status');
    if (status) status.textContent = message;
  }

  function bindEvents() {
    document.querySelectorAll('[data-tb-tool]').forEach(button => {
      button.addEventListener('click', () => setTool(button.dataset.tbTool));
    });

    document.getElementById('tb-save').addEventListener('click', saveTopology);
    document.getElementById('tb-load').addEventListener('click', () => loadSaved(true));
    document.getElementById('tb-export').addEventListener('click', exportTopology);
    document.getElementById('tb-import').addEventListener('click', () => document.getElementById('tb-import-file').click());
    document.getElementById('tb-clear').addEventListener('click', clearTopology);
    document.getElementById('tb-delete-node').addEventListener('click', deleteSelectedNode);

    document.getElementById('tb-node-name').addEventListener('input', event => {
      if (!state.selectedNode) return;
      state.selectedNode.name = event.target.value;
      render();
    });

    document.getElementById('tb-node-ip').addEventListener('input', event => {
      if (!state.selectedNode) return;
      state.selectedNode.ip = event.target.value;
      render();
    });

    document.getElementById('tb-import-file').addEventListener('change', importTopology);

    const canvas = document.getElementById('tb-canvas');
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    canvas.addEventListener('pointermove', onCanvasPointerMove);
    canvas.addEventListener('pointerup', onCanvasPointerUp);
    canvas.addEventListener('pointerleave', onCanvasPointerUp);

    document.addEventListener('keydown', handleKeydown);
  }

  function setTool(tool) {
    state.tool = tool;
    state.linkStart = null;
    state.selectedNode = null;
    updateProperties();

    document.querySelectorAll('[data-tb-tool]').forEach(button => {
      button.classList.toggle('active', button.dataset.tbTool === tool);
    });

    if (['router', 'switch', 'pc', 'server', 'cloud'].includes(tool)) {
      state.selectedType = tool;
      setStatus(`Click the canvas to add a ${DEVICE_LABELS[tool].toLowerCase()}.`);
    } else if (tool === 'link') {
      setStatus('Select the first device, then the second device.');
    } else {
      setStatus('Select or drag a device.');
    }
  }

  function canvasPoint(event) {
    const canvas = document.getElementById('tb-canvas');
    const point = canvas.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(canvas.getScreenCTM().inverse());
  }

  function onCanvasPointerDown(event) {
    const nodeElement = event.target.closest('[data-node-id]');
    const point = canvasPoint(event);

    if (nodeElement) {
      const id = Number(nodeElement.dataset.nodeId);
      const node = state.nodes.find(item => item.id === id);
      if (!node) return;

      if (state.tool === 'link') {
        if (!state.linkStart) {
          state.linkStart = node;
          setStatus(`Link from ${node.name}. Select another device.`);
        } else if (state.linkStart.id !== node.id) {
          const exists = state.links.some(link =>
            (link.a === state.linkStart.id && link.b === node.id) ||
            (link.b === state.linkStart.id && link.a === node.id)
          );
          if (!exists) state.links.push({ a: state.linkStart.id, b: node.id });
          state.linkStart = null;
          setStatus('Link created.');
          render();
        }
        event.preventDefault();
        return;
      }

      state.selectedNode = node;
      updateProperties();
      if (state.tool === 'select') {
        state.drag = {
          node,
          offsetX: point.x - node.x,
          offsetY: point.y - node.y
        };
        nodeElement.setPointerCapture?.(event.pointerId);
      }
      render();
      event.preventDefault();
      return;
    }

    if (['router', 'switch', 'pc', 'server', 'cloud'].includes(state.tool)) {
      const id = state.nextId++;
      const name = `${DEVICE_LABELS[state.selectedType]} ${id}`;
      state.nodes.push({ id, type: state.selectedType, name, ip: '', x: point.x, y: point.y });
      state.selectedNode = state.nodes[state.nodes.length - 1];
      setStatus(`${DEVICE_LABELS[state.selectedType]} added.`);
      updateProperties();
      render();
    } else {
      state.selectedNode = null;
      updateProperties();
      render();
    }
  }

  function onCanvasPointerMove(event) {
    if (!state.drag) return;
    const point = canvasPoint(event);
    state.drag.node.x = Math.max(40, Math.min(860, point.x - state.drag.offsetX));
    state.drag.node.y = Math.max(40, Math.min(480, point.y - state.drag.offsetY));
    render();
  }

  function onCanvasPointerUp() {
    if (state.drag) {
      state.drag = null;
    }
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') {
      state.linkStart = null;
      setTool('select');
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && state.selectedNode) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') deleteSelectedNode();
    }
  }

  function updateProperties() {
    const empty = document.getElementById('tb-properties-empty');
    const form = document.getElementById('tb-properties-form');
    const nameInput = document.getElementById('tb-node-name');
    const ipInput = document.getElementById('tb-node-ip');
    if (!empty || !form || !nameInput || !ipInput) return;

    if (!state.selectedNode) {
      empty.hidden = false;
      form.hidden = true;
      return;
    }

    empty.hidden = true;
    form.hidden = false;
    nameInput.value = state.selectedNode.name || '';
    ipInput.value = state.selectedNode.ip || '';
  }

  function deleteSelectedNode() {
    if (!state.selectedNode) return;
    const id = state.selectedNode.id;
    state.nodes = state.nodes.filter(node => node.id !== id);
    state.links = state.links.filter(link => link.a !== id && link.b !== id);
    state.selectedNode = null;
    updateProperties();
    setStatus('Device deleted.');
    render();
  }

  function nodeSVG(node) {
    const selected = state.selectedNode && state.selectedNode.id === node.id;
    const stroke = selected ? '#fbbf24' : '#5b9cf6';
    const fill = selected ? '#1f2a46' : '#111827';
    const label = escapeHTML(node.name);
    const ip = escapeHTML(node.ip);

    const shapes = {
      router: `<circle cx="0" cy="-4" r="24" fill="${fill}" stroke="${stroke}" stroke-width="2"/><path d="M-13,-4H13M-13,-4l7,-7M13,-4l-7,-7M-13,-4l7,7M13,-4l-7,7" fill="none" stroke="${stroke}" stroke-width="2"/>`,
      switch: `<rect x="-30" y="-18" width="60" height="36" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="2"/><g fill="${stroke}"><rect x="-22" y="-10" width="8" height="6" rx="1"/><rect x="-10" y="-10" width="8" height="6" rx="1"/><rect x="2" y="-10" width="8" height="6" rx="1"/><rect x="-22" y="2" width="8" height="6" rx="1"/><rect x="-10" y="2" width="8" height="6" rx="1"/><rect x="2" y="2" width="8" height="6" rx="1"/></g>`,
      pc: `<rect x="-26" y="-24" width="52" height="36" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/><rect x="-18" y="-16" width="36" height="20" rx="2" fill="#1e293b"/><rect x="-7" y="14" width="14" height="4" rx="2" fill="${stroke}"/><rect x="-15" y="20" width="30" height="3" rx="2" fill="${stroke}"/>`,
      server: `<rect x="-28" y="-26" width="56" height="52" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="2"/><rect x="-20" y="-18" width="40" height="8" rx="2" fill="#1e293b"/><rect x="-20" y="-6" width="40" height="8" rx="2" fill="#1e293b"/><rect x="-20" y="6" width="40" height="8" rx="2" fill="#1e293b"/><circle cx="14" cy="-14" r="2" fill="${stroke}"/><circle cx="14" cy="-2" r="2" fill="${stroke}"/><circle cx="14" cy="10" r="2" fill="${stroke}"/>`,
      cloud: `<path d="M-24,-8C-31,-24 -8,-31 0,-20C16,-30 34,-12 24,-2C34,12 14,20 4,14C-10,24-34,12-24,-8Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
    };

    return `<g class="tb-node" data-node-id="${node.id}" transform="translate(${node.x},${node.y})">
      ${shapes[node.type] || shapes.router}
      <text x="0" y="38" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="11" font-weight="700" fill="#e8eaf0">${label}</text>
      ${ip ? `<text x="0" y="52" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9" fill="#8892b0">${ip}</text>` : ''}
    </g>`;
  }

  function render() {
    const nodesGroup = document.getElementById('tb-nodes');
    const linksGroup = document.getElementById('tb-links');
    if (!nodesGroup || !linksGroup) return;

    linksGroup.innerHTML = state.links.map(link => {
      const a = state.nodes.find(node => node.id === link.a);
      const b = state.nodes.find(node => node.id === link.b);
      if (!a || !b) return '';
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#38d9c0" stroke-width="2.5" stroke-opacity="0.75"/><circle cx="${a.x}" cy="${a.y}" r="3" fill="#38d9c0"/><circle cx="${b.x}" cy="${b.y}" r="3" fill="#38d9c0"/>`;
    }).join('');

    nodesGroup.innerHTML = state.nodes.map(nodeSVG).join('');
  }

  function serialize() {
    return {
      version: 1,
      name: 'SubnetLab Topology',
      nodes: state.nodes,
      links: state.links
    };
  }

  function saveTopology() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize()));
      setStatus('Topology saved in this browser.');
    } catch (_) {
      setStatus('Unable to save topology.');
    }
  }

  function loadSaved(showStatus) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        if (showStatus) setStatus('No saved topology found.');
        render();
        return;
      }
      const data = JSON.parse(raw);
      if (!Array.isArray(data.nodes) || !Array.isArray(data.links)) throw new Error('Invalid topology');
      state.nodes = data.nodes;
      state.links = data.links;
      state.nextId = state.nodes.reduce((max, node) => Math.max(max, node.id), 0) + 1;
      state.selectedNode = null;
      updateProperties();
      render();
      if (showStatus) setStatus('Saved topology loaded.');
    } catch (_) {
      if (showStatus) setStatus('Unable to load saved topology.');
    }
  }

  function exportTopology() {
    const blob = new Blob([JSON.stringify(serialize(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'subnetlab-topology.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus('Topology exported as JSON.');
  }

  function importTopology(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.nodes) || !Array.isArray(data.links)) throw new Error('Invalid topology');
        state.nodes = data.nodes;
        state.links = data.links;
        state.nextId = state.nodes.reduce((max, node) => Math.max(max, node.id), 0) + 1;
        state.selectedNode = null;
        updateProperties();
        render();
        setStatus('Topology imported.');
      } catch (_) {
        setStatus('Invalid topology JSON file.');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  }

  function clearTopology() {
    state.nodes = [];
    state.links = [];
    state.nextId = 1;
    state.selectedNode = null;
    state.linkStart = null;
    updateProperties();
    render();
    setStatus('Canvas cleared.');
  }

  window.topologyBuilderInit = function () {
    buildShell();
  };

  const topologyPage = document.getElementById('page-topology-builder');
  if (topologyPage && topologyPage.classList.contains('active')) {
    window.setTimeout(window.topologyBuilderInit, 0);
  }

  window.registerPageCleanup?.('topology-builder', () => {
    state.drag = null;
  });
})();
