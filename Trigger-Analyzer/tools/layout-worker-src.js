// Trigger Analyzer layout worker
// Runs ForceAtlas2 (graphology-layout-forceatlas2, MIT) off the main thread, then spreads the
// result to screen pixels and pushes overlapping boxes apart, so the page can draw it with
// vis-network physics switched off.
//
// in:  { type: 'start', ids: [id], edges: [[fromIndex, toIndex]], widths: [px], heights: [px] }
//      { type: 'stop' }   finish early with the positions reached so far
// out: { type: 'progress', pct, phase }
//      { type: 'done', xy: Float64Array (x0, y0, x1, y1, ...), iterations, ms, stopped }
//      { type: 'error', message }

import Graph from 'graphology';
import iterate from 'graphology-layout-forceatlas2/iterate.js';
import helpers from 'graphology-layout-forceatlas2/helpers.js';
import defaults from 'graphology-layout-forceatlas2/defaults.js';

const PPN = 10;               // values per node in the FA2 node matrix
const TARGET_EDGE_PX = 230;   // median link length on screen
const GAP_PX = 14;            // free space kept between boxes
const SPACE_FACTOR = 3;       // room per node, in multiples of its box area

let stopRequested = false;

self.onmessage = function (e) {
    const msg = e.data || {};
    if (msg.type === 'stop') { stopRequested = true; return; }
    if (msg.type === 'start') {
        stopRequested = false;
        run(msg).catch(function (err) {
            self.postMessage({ type: 'error', message: String(err && err.message || err) });
        });
    }
};

// Small seeded random, so the same map always gets the same picture
function rng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
        s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
        return (s >>> 0) / 4294967296;
    };
}

// FA2 adapts its own speed, so a few hundred iterations are enough to settle trigger maps.
// Measured on benchmark 5000-trigger maps: past these counts the picture barely changes.
function iterationsFor(n) {
    if (n <= 500) return 300;
    if (n <= 2000) return 250;
    return 200;
}

const yieldNow = () => new Promise(r => setTimeout(r, 0));

async function run(msg) {
    const t0 = performance.now();
    const ids = msg.ids || [];
    const n = ids.length;
    const widths = msg.widths || [];
    const heights = msg.heights || [];
    const xy = new Float64Array(n * 2);
    if (n === 0) {
        self.postMessage({ type: 'done', xy, iterations: 0, ms: 0, stopped: false }, [xy.buffer]);
        return;
    }

    // Undirected, links between the same two nodes are merged into one heavier link
    const graph = new Graph({ type: 'undirected', multi: false, allowSelfLoops: false });
    const rand = rng(n * 2654435761);
    const spread = Math.sqrt(n) * 10;
    for (let i = 0; i < n; i++) {
        graph.addNode(i, { x: (rand() - 0.5) * spread, y: (rand() - 0.5) * spread });
    }
    for (const [a, b] of (msg.edges || [])) {
        if (a === b || a == null || b == null || a >= n || b >= n) continue;
        graph.updateEdge(a, b, attr => ({ weight: (attr.weight || 0) + 1 }));
    }

    const settings = Object.assign({}, defaults, {
        barnesHutOptimize: n > 400,
        // A coarser Barnes-Hut approximation halves the time per iteration at 5000 nodes
        // with no visible change in the result
        barnesHutTheta: 1.2,
        strongGravityMode: true,
        gravity: 0.05,
        scalingRatio: 10,
        slowDown: 1,
        // Link weight only matters a little: two triggers that enable each other twice
        // should not be glued together much tighter than ones that do it once
        edgeWeightInfluence: 0.5
    });
    const matrices = helpers.graphToByteArrays(graph, (edge, attr) => attr.weight || 1);
    // graphToByteArrays keys nodes by insertion order, which is the index order used here
    const nodes = matrices.nodes;

    const total = iterationsFor(n);
    // Run in slices of about 50 ms so progress and Stop messages get through
    let done = 0, slice = 5, lastPost = 0;
    while (done < total && !stopRequested) {
        const s0 = performance.now();
        const steps = Math.min(slice, total - done);
        for (let k = 0; k < steps; k++) iterate(settings, nodes, matrices.edges);
        done += steps;
        const took = performance.now() - s0;
        slice = Math.max(1, Math.min(200, Math.round(steps * 50 / Math.max(1, took))));
        const now = performance.now();
        if (now - lastPost > 80) {
            lastPost = now;
            self.postMessage({ type: 'progress', pct: Math.round(done / total * 90), phase: 'layout' });
        }
        await yieldNow();
    }

    for (let i = 0; i < n; i++) {
        xy[2 * i] = nodes[i * PPN];
        xy[2 * i + 1] = nodes[i * PPN + 1];
    }

    // FA2 coordinates have no fixed unit: scale so the median link is TARGET_EDGE_PX long
    const lengths = [];
    graph.forEachEdge(function (edge, attr, s, t) {
        const a = +s, b = +t;
        const dx = xy[2 * a] - xy[2 * b], dy = xy[2 * a + 1] - xy[2 * b + 1];
        lengths.push(Math.sqrt(dx * dx + dy * dy));
    });
    let scale = 1;
    if (lengths.length) {
        lengths.sort((p, q) => p - q);
        const med = lengths[lengths.length >> 1];
        if (med > 0) scale = TARGET_EDGE_PX / med;
    } else {
        scale = 40;
    }
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { cx += xy[2 * i]; cy += xy[2 * i + 1]; }
    cx /= n; cy /= n;
    for (let i = 0; i < n; i++) {
        xy[2 * i] = (xy[2 * i] - cx) * scale;
        xy[2 * i + 1] = (xy[2 * i + 1] - cy) * scale;
    }

    // Dense maps (lots of links per trigger) can still come out packed edge to edge.
    // Give every node about SPACE_FACTOR times its own box area of room on average.
    let r2 = 0, boxArea = 0;
    for (let i = 0; i < n; i++) {
        r2 += xy[2 * i] * xy[2 * i] + xy[2 * i + 1] * xy[2 * i + 1];
        boxArea += ((widths[i] || 80) + GAP_PX) * ((heights[i] || 30) + GAP_PX);
    }
    const area = 2 * Math.PI * (r2 / n);           // area of a uniform disc with this spread
    const wanted = boxArea * SPACE_FACTOR;
    if (area > 0 && area < wanted) {
        const grow = Math.sqrt(wanted / area);
        for (let i = 0; i < 2 * n; i++) xy[i] *= grow;
    }

    self.postMessage({ type: 'progress', pct: 92, phase: 'overlap' });
    await yieldNow();
    removeOverlaps(xy, n, widths, heights);

    const ms = Math.round(performance.now() - t0);
    self.postMessage({ type: 'done', xy, iterations: done, ms, stopped: stopRequested }, [xy.buffer]);
}

// Push apart boxes that overlap, using a uniform grid so each pass is close to linear
function removeOverlaps(xy, n, widths, heights) {
    let maxW = 0, maxH = 0;
    for (let i = 0; i < n; i++) {
        widths[i] = (widths[i] || 80) + GAP_PX;
        heights[i] = (heights[i] || 30) + GAP_PX;
        if (widths[i] > maxW) maxW = widths[i];
        if (heights[i] > maxH) maxH = heights[i];
    }
    const cell = Math.max(maxW, maxH);
    for (let pass = 0; pass < 40; pass++) {
        const grid = new Map();
        for (let i = 0; i < n; i++) {
            const key = Math.floor(xy[2 * i] / cell) + ',' + Math.floor(xy[2 * i + 1] / cell);
            let list = grid.get(key);
            if (!list) grid.set(key, list = []);
            list.push(i);
        }
        let moved = 0;
        for (let i = 0; i < n; i++) {
            const gx = Math.floor(xy[2 * i] / cell), gy = Math.floor(xy[2 * i + 1] / cell);
            for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
                const list = grid.get((gx + ox) + ',' + (gy + oy));
                if (!list) continue;
                for (const j of list) {
                    if (j <= i) continue;
                    let dx = xy[2 * j] - xy[2 * i], dy = xy[2 * j + 1] - xy[2 * i + 1];
                    const ovx = (widths[i] + widths[j]) / 2 - Math.abs(dx);
                    const ovy = (heights[i] + heights[j]) / 2 - Math.abs(dy);
                    if (ovx <= 0 || ovy <= 0) continue;
                    moved++;
                    if (dx === 0 && dy === 0) { dx = (i % 2 ? 1 : -1); dy = 0.5; }
                    // Separate along the axis that needs the smaller move
                    if (ovx < ovy) {
                        const m = ovx / 2 * (dx < 0 ? -1 : 1);
                        xy[2 * i] -= m; xy[2 * j] += m;
                    } else {
                        const m = ovy / 2 * (dy < 0 ? -1 : 1);
                        xy[2 * i + 1] -= m; xy[2 * j + 1] += m;
                    }
                }
            }
        }
        if (!moved) break;
    }
}
