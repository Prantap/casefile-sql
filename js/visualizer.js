(function (root) {
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isNumeric(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function renderResultChart(container, res, activeCase) {
    if (!container) return;
    if (!res || !res.ok || !res.columns || !res.columns.length || !res.values.length) {
      container.innerHTML = `<div class="empty-state">Run a SQL query returning rows first to visualize the data.</div>`;
      return;
    }

    const cols = res.columns;
    const rows = res.values;
    const lowerCols = cols.map(c => c.toLowerCase());

    // 1. Directed Network Graph Mode (if from_entity & to_entity present)
    const fromIdx = lowerCols.findIndex(c => c === 'from_entity' || c === 'source');
    const toIdx = lowerCols.findIndex(c => c === 'to_entity' || c === 'target');
    if (fromIdx !== -1 && toIdx !== -1) {
      const amtIdx = lowerCols.findIndex(c => c.includes('amount') || c.includes('amt') || c.includes('inflow'));
      renderDirectedGraph(container, rows.slice(0, 60), fromIdx, toIdx, amtIdx);
      return;
    }

    // 2. Find label + numeric columns for Bar / Scatter-Timeline charts
    const numericIndices = [];
    const labelIndices = [];
    cols.forEach((c, idx) => {
      const sample = rows.slice(0, 20).map(r => r[idx]).filter(v => v !== null && v !== undefined);
      const numCount = sample.filter(isNumeric).length;
      if (sample.length && numCount / sample.length >= 0.7) numericIndices.push(idx);
      else labelIndices.push(idx);
    });

    const tsIdx = labelIndices.find(i => /time|date|month|logged|opened|verified/i.test(cols[i]));
    if (tsIdx !== undefined && numericIndices.length >= 1 && rows.length >= 2) {
      renderBarOrTimeline(container, cols, rows.slice(0, 30), tsIdx, numericIndices[0], 'timeline');
      return;
    }

    if (numericIndices.length >= 1) {
      const labelIdx = labelIndices.length ? labelIndices[0] : -1;
      const valIdx = numericIndices[numericIndices.length - 1];
      renderBarOrTimeline(container, cols, rows.slice(0, 25), labelIdx, valIdx, 'bar');
      return;
    }

    container.innerHTML = `<div class="empty-state">No numeric column found to plot. Try returning a count, sum, ratio, or amount alongside a label!</div>`;
  }

  function renderBarOrTimeline(container, cols, rows, labelIdx, valIdx, kind) {
    const W = 680;
    const BAR_H = 26;
    const GAP = 8;
    const PAD_L = 156;
    const PAD_R = 68;
    const PAD_T = 36;
    const values = rows.map(r => (isNumeric(r[valIdx]) ? r[valIdx] : 0));
    const maxVal = Math.max(1, ...values.map(v => Math.abs(v)));
    const H = Math.max(140, PAD_T + rows.length * (BAR_H + GAP) + 20);
    const barArea = W - PAD_L - PAD_R;

    const bars = rows
      .map((r, i) => {
        const y = PAD_T + i * (BAR_H + GAP);
        const rawLbl = labelIdx === -1 ? `Row ${i + 1}` : r[labelIdx] === null ? 'NULL' : String(r[labelIdx]);
        const lbl = rawLbl.length > 21 ? rawLbl.slice(0, 19) + '…' : rawLbl;
        const val = values[i];
        const bw = Math.max(3, Math.round((Math.abs(val) / maxVal) * barArea));
        const formatted = Number.isInteger(val) ? val.toLocaleString() : val.toFixed(2);
        const isTop = val === maxVal;
        return `
          <g class="viz-bar-row">
            <text x="${PAD_L - 10}" y="${y + 17}" text-anchor="end" class="viz-lbl">${esc(lbl)}</text>
            <rect x="${PAD_L}" y="${y}" width="${barArea}" height="${BAR_H}" rx="4" class="viz-track" />
            <rect x="${PAD_L}" y="${y}" width="${bw}" height="${BAR_H}" rx="4" class="${isTop ? 'viz-bar-top' : 'viz-bar'}">
              <title>${esc(rawLbl)}: ${esc(formatted)}</title>
            </rect>
            <text x="${PAD_L + bw + 8}" y="${y + 17}" class="viz-val">${esc(formatted)}</text>
          </g>`;
      })
      .join('');

    const title = kind === 'timeline'
      ? `Timeline Distribution · ${cols[valIdx]} by ${cols[labelIdx]}`
      : `${cols[valIdx]}${labelIdx !== -1 ? ` by ${cols[labelIdx]}` : ''}`;

    container.innerHTML = `
      <div class="viz-wrap">
        <div class="viz-head">
          <span>${esc(title)}</span>
          <span class="mono" style="font-size:11px;color:var(--text-dim);">Showing ${rows.length} row(s) · Peak highlighted</span>
        </div>
        <svg viewBox="0 0 ${W} ${H}" class="viz-svg">${bars}</svg>
      </div>`;
  }

  function renderDirectedGraph(container, rows, fromIdx, toIdx, amtIdx) {
    // Layered BFS layout from root nodes (nodes with no incoming edge)
    const nodesSet = new Set();
    const outMap = new Map();
    const inDeg = new Map();
    const edges = [];

    rows.forEach(r => {
      const u = String(r[fromIdx]);
      const v = String(r[toIdx]);
      const w = amtIdx !== -1 && isNumeric(r[amtIdx]) ? r[amtIdx] : null;
      nodesSet.add(u);
      nodesSet.add(v);
      if (!outMap.has(u)) outMap.set(u, []);
      outMap.get(u).push(v);
      inDeg.set(v, (inDeg.get(v) || 0) + 1);
      if (!inDeg.has(u)) inDeg.set(u, 0);
      edges.push({ u, v, w });
    });

    const roots = [...nodesSet].filter(n => (inDeg.get(n) || 0) === 0);
    const depth = new Map();
    const queue = (roots.length ? roots : [[...nodesSet][0]]).map(n => [n, 0]);
    queue.forEach(([n, d]) => depth.set(n, d));

    let qi = 0;
    while (qi < queue.length && qi < 200) {
      const [u, d] = queue[qi++];
      for (const v of outMap.get(u) || []) {
        if (!depth.has(v)) {
          depth.set(v, d + 1);
          queue.push([v, d + 1]);
        }
      }
    }
    for (const n of nodesSet) if (!depth.has(n)) depth.set(n, 0);

    const layers = new Map();
    for (const [n, d] of depth.entries()) {
      if (!layers.has(d)) layers.set(d, []);
      layers.get(d).push(n);
    }

    const maxDepth = Math.max(...layers.keys());
    const W = Math.max(660, (maxDepth + 1) * 145);
    const maxLayerLen = Math.max(...[...layers.values()].map(a => a.length));
    const H = Math.max(250, maxLayerLen * 70 + 60);
    const pos = {};

    for (const [d, list] of layers.entries()) {
      const x = 75 + (maxDepth === 0 ? 0 : (d / maxDepth) * (W - 150));
      list.forEach((n, idx) => {
        const y = ((idx + 1) / (list.length + 1)) * (H - 40) + 20;
        pos[n] = { x, y, sink: !(outMap.get(n) || []).length };
      });
    }

    const edgeSvg = edges
      .map(e => {
        const a = pos[e.u];
        const b = pos[e.v];
        if (!a || !b) return '';
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 6;
        return `
          <g>
            <path d="M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}" class="viz-edge" fill="none" marker-end="url(#viz-arr)" />
            ${e.w !== null ? `<text x="${mx}" y="${my}" text-anchor="middle" class="viz-edge-lbl">$${esc(e.w)}K</text>` : ''}
          </g>`;
      })
      .join('');

    const nodeSvg = [...nodesSet]
      .map(n => {
        const p = pos[n];
        const isRoot = (inDeg.get(n) || 0) === 0;
        const cls = p.sink ? 'viz-node-sink' : isRoot ? 'viz-node-root' : 'viz-node';
        return `
          <g>
            <circle cx="${p.x}" cy="${p.y}" r="22" class="${cls}" />
            <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" class="viz-node-lbl">${esc(n)}</text>
          </g>`;
      })
      .join('');

    container.innerHTML = `
      <div class="viz-wrap">
        <div class="viz-head">
          <span>Directed Network Graph · ${nodesSet.size} nodes, ${edges.length} edges</span>
          <span style="font-size:11px;color:var(--text-dim);">Amber = Source · Sage = Terminal Sink</span>
        </div>
        <div style="overflow-x:auto;">
          <svg viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 640)}px;width:100%;height:auto;">
            <defs>
              <marker id="viz-arr" viewBox="0 0 10 10" refX="26" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" class="erd-arrow-head"></path>
              </marker>
            </defs>
            ${edgeSvg}
            ${nodeSvg}
          </svg>
        </div>
      </div>`;
  }

  root.CASEFILE_VIZ = { renderResultChart };
})(typeof window !== 'undefined' ? window : globalThis);
