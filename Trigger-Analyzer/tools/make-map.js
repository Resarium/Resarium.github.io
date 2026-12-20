// Benchmark trigger map generator: node make-map.js <triggers> <out.map> [seed] [mixed|random]
// Triggers come in mission "sections" that enable, disable, force and destroy each other,
// with local and global variables shared between sections and some cross-section links.
const fs = require('fs');
const N = parseInt(process.argv[2] || '3000', 10);
const out = process.argv[3] || `benchmark-${N}.map`;
const MODE = process.argv[5] || 'mixed';   // 'mixed': sections keep to their own variables, 'random': any variable anywhere
let s = parseInt(process.argv[4] || '12345', 10) >>> 0;
const rand = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rand() * a.length)];
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));

const houses = ['Americans', 'Soviet', 'Allied', 'GDI', 'Nod', 'Neutral', 'Special', 'Yuri'];
const words = ['Attack', 'Reinforce', 'Base', 'Wave', 'Patrol', 'Ambush', 'Timer', 'Objective', 'Cutscene',
    'Spawn', 'Bridge', 'Convoy', 'Radar', 'Defend', 'Escape', 'Hunt', 'Alarm', 'Init', 'Check', 'Win'];
const tid = i => '01' + String(100000 + i).padStart(6, '0');
const gid = i => '02' + String(100000 + i).padStart(6, '0');

const nLocals = Math.min(Math.max(10, Math.round(N / 25)), 300);
const nGlobals = Math.max(3, Math.round(N / 300));
const triggers = [], tags = [], events = [], actions = [];

let i = 0, section = 0;
while (i < N) {
    const size = Math.min(N - i, ri(15, 60));
    const start = i;
    const house = pick(houses);
    // Each section mostly uses a few variables of its own
    const own = [ri(0, nLocals - 1), ri(0, nLocals - 1), ri(0, nLocals - 1)];
    const lv = () => (MODE === 'mixed' && rand() < 0.85) ? pick(own) : ri(0, nLocals - 1);
    for (let k = 0; k < size; k++, i++) {
        const id = tid(i);
        const name = `S${section} ${pick(words)} ${k}`;
        const link = (rand() < 0.02 && i + 1 < N) ? tid(i + 1) : '<none>';
        const disabled = k === 0 ? 0 : (rand() < 0.6 ? 1 : 0);
        const diff = rand() < 0.15 ? [rand() < 0.5 ? 1 : 0, 1, rand() < 0.5 ? 1 : 0] : [1, 1, 1];
        triggers.push(`${id}=${house},${link},${name},${disabled},${diff.join(',')},0`);
        const repeat = rand() < 0.1 ? 2 : (rand() < 0.3 ? 1 : 0);
        tags.push(`${gid(i)}=${repeat},${name} 1,${id}`);

        // Events
        const ev = [];
        const nEv = ri(1, 3);
        for (let e = 0; e < nEv; e++) {
            const r = rand();
            if (r < 0.15) ev.push(`36,0,${lv()}`);
            else if (r < 0.2) ev.push(`37,0,${lv()}`);
            else if (r < 0.23) ev.push(`27,0,${ri(0, nGlobals - 1)}`);
            else if (r < 0.5) ev.push(`13,0,${ri(10, 600)}`);
            else ev.push(`${pick([1, 2, 7, 8, 14, 23, 24, 51])},0,${ri(0, 5)}`);
        }
        events.push(`${id}=${ev.length},${ev.join(',')}`);

        // Actions
        const ac = [];
        const nAc = ri(1, 5);
        for (let a = 0; a < nAc; a++) {
            const r = rand();
            // Mostly the next few triggers of the same section, sometimes anywhere in the map
            const local = start + ri(0, size - 1);
            const target = rand() < (MODE === 'mixed' ? 0.03 : 0.06) ? ri(0, N - 1) : local;
            if (r < 0.35) ac.push(`53,2,${tid(target)},0,0,0,0,A`);
            else if (r < 0.5) ac.push(`54,2,${tid(target)},0,0,0,0,A`);
            else if (r < 0.55) ac.push(`22,2,${tid(target)},0,0,0,0,A`);
            else if (r < 0.6) ac.push(`12,2,${tid(target)},0,0,0,0,A`);
            else if (r < 0.7) ac.push(`56,0,${lv()},0,0,0,0,A`);
            else if (r < 0.75) ac.push(`57,0,${lv()},0,0,0,0,A`);
            else if (r < 0.77) ac.push(`28,0,${ri(0, nGlobals - 1)},0,0,0,0,A`);
            else ac.push(`${pick([4, 7, 11, 19, 21, 27, 46, 80])},0,${ri(0, 20)},0,0,0,0,A`);
        }
        actions.push(`${id}=${ac.length},${ac.join(',')}`);
    }
    section++;
}

const vars = [];
for (let v = 0; v < nLocals; v++) vars.push(`${v}=Local ${v},${rand() < 0.2 ? 1 : 0}`);

const text = [
    '[Basic]', 'Name=Benchmark ' + N, '',
    '[Triggers]', ...triggers, '',
    '[Tags]', ...tags, '',
    '[Events]', ...events, '',
    '[Actions]', ...actions, '',
    '[VariableNames]', ...vars, ''
].join('\r\n');
fs.writeFileSync(out, text);
console.log(`${out}: ${N} triggers, ${nLocals} locals, ${nGlobals} globals, ${(text.length / 1024).toFixed(0)} KB`);
