document.addEventListener('DOMContentLoaded', () => {
    const startBtn = document.getElementById('startBtn');
    const resetBtn = document.getElementById('resetBtn');
    const flowchartBtn = document.getElementById('flowchartBtn');
    const colabBtn = document.getElementById('colabBtn');
    const flowchartModal = document.getElementById('flowchartModal');
    const colabModal = document.getElementById('colabModal');
    const copySnippetBtn = document.getElementById('copySnippetBtn');
    const closeColabBtn = document.getElementById('closeColabBtn');

    startBtn.addEventListener('click', startAnimation);
    resetBtn.addEventListener('click', resetAll);

    // Flowchart modal handlers
    flowchartBtn.addEventListener('click', () => {
        openModal(flowchartModal);
    });

    flowchartModal.querySelector('.modal-close').addEventListener('click', () => {
        closeModal(flowchartModal);
    });

    flowchartModal.querySelector('.modal-overlay').addEventListener('click', () => {
        closeModal(flowchartModal);
    });

    // Colab modal handlers
    colabBtn.addEventListener('click', () => {
        openModal(colabModal);
    });

    colabModal.querySelector('.modal-close').addEventListener('click', () => {
        closeModal(colabModal);
    });

    colabModal.querySelector('.modal-overlay').addEventListener('click', () => {
        closeModal(colabModal);
    });

    closeColabBtn.addEventListener('click', () => {
        closeModal(colabModal);
    });

    // Copy IPython snippet
    copySnippetBtn.addEventListener('click', () => {
        const snippet = `# Smith-Waterman Algorithm Notebooks
# OpenMP Implementation
# MPI Implementation
# MPI Visualization
# CUDA (Hardcoded Demo)`;

        navigator.clipboard.writeText(snippet).then(() => {
            const originalText = copySnippetBtn.textContent;
            copySnippetBtn.textContent = '✓ Copied!';
            copySnippetBtn.style.background = 'linear-gradient(135deg, #059669, #047857)';
            setTimeout(() => {
                copySnippetBtn.textContent = originalText;
                copySnippetBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            }, 2000);
        }).catch(err => {
            alert('Failed to copy snippet');
        });
    });

    function openModal(modal) {
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('active'), 10);
    }

    function closeModal(modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.style.display = 'none', 300);
    }

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (flowchartModal.classList.contains('active')) {
                closeModal(flowchartModal);
            }
            if (colabModal.classList.contains('active')) {
                closeModal(colabModal);
            }
        }
    });

    const ex1 = document.getElementById('example1');
    if (ex1) ex1.addEventListener('click', () => {
        document.getElementById('seqA').value = 'GCT';
        document.getElementById('seqB').value = 'ATGCT';
        document.getElementById('match').value = 2;
        document.getElementById('mismatch').value = -1;
        document.getElementById('gap').value = -2;
    });

    const ex2 = document.getElementById('example2');
    if (ex2) ex2.addEventListener('click', () => {
        document.getElementById('seqA').value = 'AGTACGCA';
        document.getElementById('seqB').value = 'TATGC';
        document.getElementById('match').value = 2;
        document.getElementById('mismatch').value = -1;
        document.getElementById('gap').value = -2;
    });
});

function resetAll() {
    document.getElementById('matrixContainer').innerHTML = '<div class="empty-state"><div class="empty-state-icon">Click "Start Animation" to begin visualization</div></div>';
    document.getElementById('traceInfo').textContent = 'Waiting for alignment to start...';
    document.getElementById('alignmentResult').innerHTML = '';
}

function startAnimation() {
    resetAll();
    const seqA = (document.getElementById('seqA').value || '').trim().toUpperCase();
    const seqB = (document.getElementById('seqB').value || '').trim().toUpperCase();
    const match = Number(document.getElementById('match').value) || 2;
    const mismatch = Number(document.getElementById('mismatch').value) || -1;
    const gap = Number(document.getElementById('gap').value) || -2;
    if (!seqA || !seqB) {
        alert('Please enter both sequences');
        return;
    }
    const res = smithWaterman(seqA, seqB, match, mismatch, gap);
    renderMatrix(res.H, seqA, seqB, res.dirMatrix, res.maxPos, match, mismatch, gap);
}

function smithWaterman(A, B, match, mismatch, gap) {
    const m = A.length, n = B.length;
    const H = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    const dir = Array.from({ length: m + 1 }, () => Array(n + 1).fill('0'));
    let max = 0, maxPos = [0, 0];
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            const score = (A[i - 1] === B[j - 1]) ? match : mismatch;
            const mdiag = H[i - 1][j - 1] + score;
            const del = H[i - 1][j] + gap;
            const ins = H[i][j - 1] + gap;
            const val = Math.max(0, mdiag, del, ins);
            H[i][j] = val;
            if (val === 0) dir[i][j] = '0';
            else if (val === mdiag) dir[i][j] = 'M';
            else if (val === del) dir[i][j] = 'U';
            else dir[i][j] = 'L';
            if (val > max) {
                max = val;
                maxPos = [i, j];
            }
        }
    }
    return { H, dirMatrix: dir, maxPos };
}

function renderMatrix(H, A, B, dir, maxPos, match, mismatch, gap) {
    const m = H.length - 1, n = H[0].length - 1;
    const container = document.getElementById('matrixContainer');
    container.innerHTML = '';
    const table = document.createElement('table');
    table.className = 'sw-table';
    const headerRow = document.createElement('tr');
    headerRow.appendChild(document.createElement('th'));
    for (let j = 0; j <= n; j++) {
        const th = document.createElement('th');
        th.textContent = (j === 0 ? '∅' : B[j - 1]);
        headerRow.appendChild(th);
    }
    table.appendChild(headerRow);

    for (let i = 0; i <= m; i++) {
        const tr = document.createElement('tr');
        const left = document.createElement('th');
        left.textContent = (i === 0 ? '∅' : A[i - 1]);
        tr.appendChild(left);
        for (let j = 0; j <= n; j++) {
            const td = document.createElement('td');
            td.dataset.i = i;
            td.dataset.j = j;
            const valSpan = document.createElement('div');
            valSpan.className = 'cell-val';
            valSpan.textContent = (H[i][j] || 0);
            const lbl = document.createElement('div');
            lbl.className = 'cell-label';
            lbl.textContent = '';
            td.appendChild(valSpan);
            td.appendChild(lbl);
            tr.appendChild(td);
        }
        table.appendChild(tr);
    }
    container.appendChild(table);

    const maxVal = Math.max(...H.flat());
    const cells = [];
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            cells.push([i, j]);
        }
    }

    let idx = 0;
    function stepFill() {
        if (idx >= cells.length) {
            setTimeout(() => animateTraceback(H, dir, maxPos, A, B), 400);
            return;
        }
        const [i, j] = cells[idx++];
        const td = container.querySelector(`td[data-i='${i}'][data-j='${j}']`);
        const v = H[i][j];
        const tip = td.querySelector('.cell-label');
        const score = (A[i - 1] === B[j - 1]) ? match : mismatch;
        const diag = H[i - 1][j - 1] + score;
        const up = H[i - 1][j] + gap;
        const left = H[i][j - 1] + gap;
        let chosen = '0';
        if (v === 0) chosen = '0';
        else if (v === diag) chosen = 'M';
        else if (v === up) chosen = 'D';
        else chosen = 'I';
        tip.textContent = chosen === '0' ? '0' : (chosen === 'M' ? 'M' : (chosen === 'D' ? 'D' : 'I'));
        const t = maxVal ? (v / maxVal) : 0;
        td.style.background = t ? ylOrRd(t) : 'var(--bg-primary)';
        td.style.transition = 'all 0.3s ease';
        td.style.transform = 'scale(1.08)';
        setTimeout(() => td.style.transform = 'scale(1)', 200);
        setTimeout(stepFill, 80);
    }
    stepFill();
}

function animateTraceback(H, dir, maxPos, A, B) {
    const [mi, mj] = maxPos;
    let i = mi, j = mj;
    const path = [];
    while (i > 0 && j > 0 && H[i][j] > 0) {
        path.push([i, j]);
        const d = dir[i][j];
        if (d === 'M') { i--; j--; }
        else if (d === 'U') { i--; }
        else if (d === 'L') { j--; }
        else break;
    }
    const container = document.getElementById('matrixContainer');
    document.getElementById('traceInfo').textContent = `Traceback complete!\n\nPath length: ${path.length} cells\nAlignment score: ${H[mi][mj]}`;
    let k = 0;
    function step() {
        if (k >= path.length) {
            showAlignment(path.reverse(), A, B);
            return;
        }
        const [ii, jj] = path[k++];
        const td = container.querySelector(`td[data-i='${ii}'][data-j='${jj}']`);
        td.classList.add('cell-trace');
        if (k < path.length) {
            const [ni, nj] = path[k];
            drawArrowBetween(ii, jj, ni, nj);
        }
        setTimeout(step, 300);
    }
    step();
}

function drawArrowBetween(i, j, ni, nj) {
    const container = document.getElementById('matrixContainer');
    const td1 = container.querySelector(`td[data-i='${i}'][data-j='${j}']`);
    const td2 = container.querySelector(`td[data-i='${ni}'][data-j='${nj}']`);
    if (!td1 || !td2) return;
    const r1 = td1.getBoundingClientRect();
    const r2 = td2.getBoundingClientRect();
    const parentRect = container.getBoundingClientRect();
    const x1 = r1.left + r1.width / 2 - parentRect.left;
    const y1 = r1.top + r1.height / 2 - parentRect.top;
    const x2 = r2.left + r2.width / 2 - parentRect.left;
    const y2 = r2.top + r2.height / 2 - parentRect.top;

    const padding = 2;
    const left = Math.min(x1, x2) - padding;
    const top = Math.min(y1, y2) - padding;
    const w = Math.abs(x2 - x1) + padding * 2;
    const h = Math.abs(y2 - y1) + padding * 2;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'arrow');
    svg.style.position = 'absolute';
    svg.style.pointerEvents = 'none';
    svg.style.left = left + 'px';
    svg.style.top = top + 'px';
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.style.zIndex = 9999;

    const lx1 = x1 - left;
    const ly1 = y1 - top;
    const lx2 = x2 - left;
    const ly2 = y2 - top;
    const nud = 2;
    const dirX = lx2 > lx1 ? nud : -nud;
    const dirY = ly2 > ly1 ? nud : -nud;
    const sx = lx1 + dirX * 0.35, sy = ly1 + dirY * 0.35;
    const ex = lx2 - dirX * 0.35, ey = ly2 - dirY * 0.35;

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', sx);
    line.setAttribute('y1', sy);
    line.setAttribute('x2', ex);
    line.setAttribute('y2', ey);
    line.setAttribute('stroke', 'white');
    line.setAttribute('stroke-width', '1.5');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');

    const markerId = 'arrowhead-' + Math.floor(Math.random() * 1e9);
    const filterId = 'shadow-' + Math.floor(Math.random() * 1e9);

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

    const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    filter.setAttribute('id', filterId);
    const feDropShadow = document.createElementNS('http://www.w3.org/2000/svg', 'feDropShadow');
    feDropShadow.setAttribute('dx', '0');
    feDropShadow.setAttribute('dy', '1');
    feDropShadow.setAttribute('stdDeviation', '1');
    feDropShadow.setAttribute('flood-opacity', '0.3');
    filter.appendChild(feDropShadow);
    defs.appendChild(filter);

    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', markerId);
    marker.setAttribute('markerWidth', '4');
    marker.setAttribute('markerHeight', '4');
    marker.setAttribute('refX', '0');
    marker.setAttribute('refY', '2');
    marker.setAttribute('orient', 'auto');
    const arrowPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    arrowPath.setAttribute('d', 'M0,0 L4,2 L0,4 z');
    arrowPath.setAttribute('fill', 'white');
    marker.appendChild(arrowPath);
    defs.appendChild(marker);
    svg.appendChild(defs);

    line.setAttribute('marker-end', `url(#${markerId})`);
    line.setAttribute('filter', `url(#${filterId})`);
    svg.appendChild(line);
    svg.style.transition = 'opacity 0.3s ease';
    svg.style.opacity = '0';
    container.appendChild(svg);
    setTimeout(() => { svg.style.opacity = '1'; }, 50);
}

function showAlignment(path, A, B) {
    const alignedA = [];
    const alignedB = [];
    for (let k = 0; k < path.length; k++) {
        const [ii, jj] = path[k];
        if (k > 0 && path[k - 1][0] + 1 === ii && path[k - 1][1] + 1 === jj) {
            alignedA.push(A[ii - 1]);
            alignedB.push(B[jj - 1]);
        }
        else if (k > 0 && path[k - 1][0] + 1 === ii) {
            alignedA.push(A[ii - 1]);
            alignedB.push('-');
        }
        else if (k > 0 && path[k - 1][1] + 1 === jj) {
            alignedA.push('-');
            alignedB.push(B[jj - 1]);
        }
        else {
            alignedA.push(A[ii - 1] || '-');
            alignedB.push(B[jj - 1] || '-');
        }
    }
    const outA = alignedA.join('');
    const outB = alignedB.join('');
    const el = document.getElementById('alignmentResult');
    el.innerHTML = `<div style="margin-bottom:0.75rem; font-weight:600;">Sequence 1 Alignment:</div><div class="bases">${colorBases(outA)}</div>`;
    el.innerHTML += `<div style="margin-bottom:0.75rem; font-weight:600;">Sequence 2 Alignment:</div><div class="bases">${colorBases(outB)}</div>`;
    document.getElementById('traceInfo').textContent = `Alignment completed!\nLength: ${outA.length} positions`;
}

function colorBases(s) {
    const colors = {
        A: '#fca5a5',
        T: '#a5d8ff',
        G: '#c4f1be',
        C: '#ffd43b',
        '-': '#e9ecef'
    };
    return s.split('').map(c =>
        `<span class="base" style="background:${colors[c] || '#f8f9fa'};color:${c === '-' ? '#adb5bd' : '#000'}">${c}</span>`
    ).join('');
}

function ylOrRd(t) {
    const stops = [
        { pos: 0, col: '#ffffcc' },
        { pos: 0.25, col: '#ffeda0' },
        { pos: 0.5, col: '#fed976' },
        { pos: 0.75, col: '#feb24c' },
        { pos: 1, col: '#f03b20' }
    ];
    let i = 0;
    while (i < stops.length - 1 && t > stops[i + 1].pos) i++;
    const s1 = stops[i], s2 = stops[i + 1];
    const localT = (t - s1.pos) / (s2.pos - s1.pos);
    const c1 = hexToRgb(s1.col), c2 = hexToRgb(s2.col);
    const r = Math.round(c1.r + (c2.r - c1.r) * localT);
    const g = Math.round(c1.g + (c2.g - c1.g) * localT);
    const b = Math.round(c1.b + (c2.b - c1.b) * localT);
    return `rgb(${r},${g},${b})`;
}

function hexToRgb(hex) {
    const bigint = parseInt(hex.slice(1), 16);
    return {
        r: (bigint >> 16) & 255,
        g: (bigint >> 8) & 255,
        b: bigint & 255
    };
}
