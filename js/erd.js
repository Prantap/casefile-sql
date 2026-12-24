(function (root) {
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderErd(container, caseData, schema, options = {}) {
    if (!container) return;
    const onInsert = options.onInsert || (() => {});
    const onPreview = options.onPreview || (() => {});

    const TABLE_W = 216;
    const HEADER_H = 34;
    const ROW_H = 22;
    const PAD_BOTTOM = 10;

    // Position tables cleanly using tablesMeta or fallback grid
    const layouts = {};
    let maxX = 560;
    let maxY = 380;

    schema.forEach((tbl, idx) => {
      const meta = (caseData.tablesMeta && caseData.tablesMeta[tbl.name]) || {};
      const x = typeof meta.x === 'number' ? meta.x : 30 + (idx % 2) * 280;
      const y = typeof meta.y === 'number' ? meta.y : 30 + Math.floor(idx / 2) * 210;
      const h = HEADER_H + tbl.columns.length * ROW_H + PAD_BOTTOM;
      layouts[tbl.name] = { x, y, w: TABLE_W, h, tbl };
      maxX = Math.max(maxX, x + TABLE_W + 40);
      maxY = Math.max(maxY, y + h + 36);
    });

    const relations = caseData.relations || [];

    // Build SVG paths between FK and PK anchors
    const pathMarkup = relations
      .map((rel, i) => {
        const [fromTbl, fromCol] = rel.from.split('.');
        const [toTbl, toCol] = rel.to.split('.');
        const A = layouts[fromTbl];
        const B = layouts[toTbl];
        if (!A || !B) return '';

        const fromIdx = A.tbl.columns.findIndex(c => c.name === fromCol);
        const toIdx = B.tbl.columns.findIndex(c => c.name === toCol);
        const ay = A.y + HEADER_H + Math.max(0, fromIdx) * ROW_H + ROW_H / 2;
        const by = B.y + HEADER_H + Math.max(0, toIdx) * ROW_H + ROW_H / 2;

        if (fromTbl === toTbl) {
          // Self-referencing loop on the left edge!
          const ax = A.x;
          const loopX = Math.max(6, ax - 32);
          return `
            <path class="erd-edge" data-from="${esc(fromTbl)}" data-to="${esc(toTbl)}"
              d="M ${ax} ${ay} C ${loopX} ${ay}, ${loopX} ${by}, ${ax} ${by}"
              fill="none" marker-end="url(#erd-arrow)" />
          `;
        }

        const aRight = A.x + A.w;
        const bRight = B.x + B.w;
        let x1, x2, cx1, cx2;
        if (Math.abs(A.x - B.x) < 40) {
          // Stacked vertically: connect via right side curve
          x1 = aRight;
          x2 = bRight;
          const curve = Math.max(aRight, bRight) + 34;
          cx1 = curve;
          cx2 = curve;
        } else if (A.x < B.x) {
          x1 = aRight;
          x2 = B.x;
          const mid = (x1 + x2) / 2;
          cx1 = mid;
          cx2 = mid;
        } else {
          x1 = A.x;
          x2 = bRight;
          const mid = (x1 + x2) / 2;
          cx1 = mid;
          cx2 = mid;
        }
        return `
          <path class="erd-edge" data-from="${esc(fromTbl)}" data-to="${esc(toTbl)}"
            d="M ${x1} ${ay} C ${cx1} ${ay}, ${cx2} ${by}, ${x2} ${by}"
            fill="none" marker-end="url(#erd-arrow)" />
        `;
      })
      .join('');

    const nodesMarkup = schema
      .map(tbl => {
        const { x, y, w, h } = layouts[tbl.name];
        const rows = tbl.columns
          .map((col, idx) => {
            const ry = y + HEADER_H + idx * ROW_H;
            const badge = col.pk
              ? `<span class="erd-key pk">PK</span>`
              : col.fk
              ? `<span class="erd-key fk">FK</span>`
              : `<span class="erd-key dot">·</span>`;
            return `
              <button type="button" class="erd-col-row" data-insert="${esc(tbl.name)}.${esc(col.name)}" data-col="${esc(col.name)}"
                title="Click to insert ${esc(col.name)} into editor">
                ${badge}
                <span class="erd-col-name">${esc(col.name)}</span>
                <span class="erd-col-type">${esc(col.type)}</span>
              </button>`;
          })
          .join('');
        return `
          <div class="erd-table" data-table="${esc(tbl.name)}" style="left:${x}px; top:${y}px; width:${w}px;">
            <div class="erd-table-head">
              <span class="erd-table-name" data-insert-tbl="${esc(tbl.name)}" title="Click to insert table name">${esc(tbl.name)}</span>
              <button type="button" class="erd-peek-btn" data-preview="${esc(tbl.name)}" title="Preview sample rows">${tbl.rowCount}</button>
            </div>
            <div class="erd-table-body">${rows}</div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="erd-canvas-wrap">
        <div class="erd-canvas" style="width:${maxX}px; height:${maxY}px;">
          <svg class="erd-svg" width="${maxX}" height="${maxY}" viewBox="0 0 ${maxX} ${maxY}">
            <defs>
              <marker id="erd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" class="erd-arrow-head"></path>
              </marker>
            </defs>
            ${pathMarkup}
          </svg>
          ${nodesMarkup}
        </div>
      </div>
      <div class="erd-legend">
        <span><b class="erd-key pk">PK</b> Primary Key</span>
        <span><b class="erd-key fk">FK</b> Foreign Key</span>
        <span>Click any column to insert · Click row count to peek</span>
      </div>
    `;

    // Hover relation highlighting
    const tables = container.querySelectorAll('.erd-table');
    const edges = container.querySelectorAll('.erd-edge');
    tables.forEach(node => {
      node.addEventListener('mouseenter', () => {
        const t = node.dataset.table;
        edges.forEach(e => {
          const hit = e.dataset.from === t || e.dataset.to === t;
          e.classList.toggle('is-active', hit);
          e.classList.toggle('is-dim', !hit);
        });
      });
      node.addEventListener('mouseleave', () => {
        edges.forEach(e => e.classList.remove('is-active', 'is-dim'));
      });
    });

    // Click handlers
    container.querySelectorAll('[data-insert]').forEach(btn => {
      btn.addEventListener('click', () => onInsert(btn.dataset.col));
    });
    container.querySelectorAll('[data-insert-tbl]').forEach(el => {
      el.addEventListener('click', () => onInsert(el.dataset.insertTbl));
    });
    container.querySelectorAll('[data-preview]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        onPreview(btn.dataset.preview);
      });
    });
  }

  root.CASEFILE_ERD = { renderErd };
})(typeof window !== 'undefined' ? window : globalThis);
