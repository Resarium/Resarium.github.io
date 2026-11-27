// ======================================
//  INI parsing - single source of truth
// ======================================
window.currentMapText = "";     // raw map text, newlines normalised to \n

const INI_COMMENT = /^\s*;/;
const INI_SECTION = /^\s*\[([^\]]+)\]\s*$/;
const INI_PAIR    = /^\s*([^=]+?)\s*=\s*(.*?)\s*$/;

function setMapText(mapText) {
    const text = String(mapText || "").replace(/\r\n?/g, "\n");
    if (text !== window.currentMapText) {
        window.currentMapText = text;
        window._sectionIndex  = null;
        window._iniConfig     = null;
        window._variableUsage = null;
    }
    return text;
}

function parseIni(text) {
    const sections = new Map();
    const lines = String(text || "").split("\n");
    let cur = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line || INI_COMMENT.test(line)) continue;

        const header = INI_SECTION.exec(line);
        if (header) {
            const name = header[1].trim();
            if (!sections.has(name)) {
                sections.set(name, { name: name, entries: [], obj: {}, occurrences: 0 });
            }
            cur = sections.get(name);
            cur.occurrences++;
            continue;
        }

        if (!cur) continue;

        const kv = INI_PAIR.exec(line);
        if (!kv) continue;

        const key   = kv[1].trim();
        const value = kv[2].trim();
        cur.entries.push({ key: key, value: value, line: i + 1 });
        cur.obj[key] = value;
    }
    return sections;
}

function getSectionIndex(text) {
    if (text !== undefined) setMapText(text);
    if (!window._sectionIndex) {
        window._sectionIndex = parseIni(window.currentMapText);
    }
    return window._sectionIndex;
}

function getSection(id) {
    if (id == null) return null;
    return getSectionIndex().get(String(id).trim()) || null;
}

const EMPTY_SECTION = { name: "", entries: [], obj: {}, occurrences: 0 };

function parseINIString(data) {
    setMapText(data);
    if (!window._iniConfig) {
        const config = {};
        getSectionIndex().forEach(function (sec, name) { config[name] = sec.obj; });
        window._iniConfig = config;
    }
    return window._iniConfig;
}

function getMergedEntriesForId(mapText, id) {
    if (mapText !== undefined) setMapText(mapText);
    return getSection(id) || EMPTY_SECTION;
}

function extractIdToken(maybeId) {
    if (maybeId == null) return null;
    const m = String(maybeId).match(/[^\s,;()]+/);
    return m ? m[0] : null;
}

function resolveTeamBundle(teamId) {
  const mapText = window.currentMapText;
  const team = getMergedEntriesForId(mapText, teamId);
  if (!team.entries.length) {
    return { team, script: null, taskforce: null };
  }

  const t = team.obj;
  const scriptId = extractIdToken(t.Script || t.ScriptTypeId || t.ScriptId);
  const tfId     = extractIdToken(t.TaskForce || t.TaskForceId || t.Taskforce);

  const script   = scriptId ? getMergedEntriesForId(mapText, scriptId) : null;
  const taskforce= tfId     ? getMergedEntriesForId(mapText, tfId)     : null;

  return { team, script, taskforce };
}

function waypointToNumber(value) {
  const s = String(value == null ? "" : value).trim().toUpperCase();
  if (!/^[A-Z]+$/.test(s)) return null;
  let r = 0;
  for (let i = 0; i < s.length; i++) {
    r = r * 26 + (s.charCodeAt(i) - 64); // 'A' is 1 here, the -1 below shifts it to 0
  }
  return r - 1;
}

const WAYPOINT_KEYS = /^(waypoint|transportwaypoint)$/i;

function isWaypointKey(key) {
  return WAYPOINT_KEYS.test(String(key == null ? "" : key).trim());
}

function colorizeVal(v) {
  const s = String(v).trim();
  if (/^(no|false|0)$/i.test(s)) {
    return `<span style="color:#f44336;">${s}</span>`;
  }
  if (/^(yes|true|1)$/i.test(s)) {
    return `<span style="color:#17cb49;">${s}</span>`;
  }
  return `<span>${s}</span>`;
}

function showteamInfoRaw(teamId, anchorEvent) {
  hideteamInfo();

  const el = document.createElement("div");
  el.id = "teamInfo";
  el.style.position = "absolute";
  el.style.zIndex = 9999;

  const cleanId = String(teamId).trim();
  const bundle = resolveTeamBundle(cleanId);

  const scriptId = bundle.team.obj
    ? extractIdToken(bundle.team.obj.Script || bundle.team.obj.ScriptTypeId || bundle.team.obj.ScriptId) || ""
    : "";
  const tfId = bundle.team.obj
    ? extractIdToken(bundle.team.obj.TaskForce || bundle.team.obj.TaskForceId || bundle.team.obj.Taskforce) || ""
    : "";

  const scriptEntries = (bundle.script && bundle.script.entries.length)
    ? bundle.script.entries
    : [{ key: "(not set)", value: "" }];

  const tfEntries = (bundle.taskforce && bundle.taskforce.entries.length)
    ? bundle.taskforce.entries
    : [{ key: "(not set)", value: "" }];

// Unified panel
  function renderPeekColumn(title, id, entries) {
    const safe = Array.isArray(entries) ? entries : [{ key: "(not set)", value: "" }];
    const idLabel = id ? `[${id}]` : `(not set)`;
  
    return `
      <div style="
        flex:1 1 320px; min-width:280px; display:flex; flex-direction:column;
        border-right:1px solid var(--input-border-dark);
      ">
        <div style="padding:6px 10px; font-weight:600; letter-spacing:.4px;
                    border-bottom:1px solid var(--input-border-dark);">
          ${title}
        </div>
        <div style="padding:6px 10px; font-family:var(--mono, 'Inter', sans-serif); font-size:10px;
                    font-weight:600; border-bottom:1px solid var(--input-border-dark);">
          ${idLabel}
        </div>
        <div style="flex:1; overflow:auto; padding:8px;
                    font-family:var(--mono, 'Inter', sans-serif); font-size:12px; line-height:1.35;">
          ${safe.map(e => {
            const wpNum = isWaypointKey(e.key) ? waypointToNumber(e.value) : null;
            if (wpNum === null) {
              return `
            <div style="display:flex; justify-content:space-between; gap:8px;">
              <span>${e.key}</span><span>${colorizeVal(e.value)}</span>
            </div>`;
            }
            const rawWp = escapeHtml(String(e.value).trim());
            return `
            <div style="display:flex; justify-content:space-between; gap:8px;"
                 title="Waypoint ${rawWp} = ${wpNum}">
              <span>${e.key}</span><span>${wpNum}&nbsp;<span style="opacity:.55;">(${rawWp})</span></span>
            </div>`;
          }).join("")}
        </div>
      </div>
    `;
  }
  
  el.innerHTML = `
    <div class="peek-header" style="
      display:flex; align-items:center; justify-content:space-between;
      font-weight:600; padding:6px 10px;
      border-bottom:1px solid var(--input-border-dark);
      cursor:move; user-select:none;">
      <div>TeamID: <span class="peek-val">${cleanId}</span></div>
      <button class="peek-close" aria-label="Close" title="Close" style="
        border:none; background:transparent; color:inherit; cursor:pointer; font-size:18px;">×</button>
    </div>
  
    <div style="
      display:flex; gap:0;
      max-width: calc(100vw - 32px);
      max-height: calc(100vh - 32px);
      width: 1080px; /* wider default so columns breathe */
      height: 64vh;  /* reasonable height; scrolls inside columns if needed */
      background: var(--canvas-bg);
      border:1px solid var(--input-border-dark);
      border-radius:6px;
      box-shadow: 0 8px 28px rgba(0,0,0,0.4);
      overflow:hidden;">
      ${renderPeekColumn("TeamType", cleanId, bundle.team.entries)}
      ${renderPeekColumn("ScriptType", scriptId, scriptEntries)}
      ${renderPeekColumn("TaskForce", tfId, tfEntries)}
    </div>
  `;

  document.body.appendChild(el);

  const closeBtn = el.querySelector('.peek-close');
  if (closeBtn) closeBtn.addEventListener('click', hideteamInfo);

  const rect = el.getBoundingClientRect();
  const pos = readTeamPanelPos() || centreTeamPanel(rect);
  const safe = clampPanelToViewport(pos.left, pos.top, rect);
  el.style.left = `${safe.left}px`;
  el.style.top = `${safe.top}px`;

  // Double click the header to reset its position to default
  const header = el.querySelector('.peek-header');
  if (header) header.addEventListener('dblclick', function (e) {
    if (e.target.closest('.peek-close')) return;
    const c = centreTeamPanel(el.getBoundingClientRect());
    el.style.left = `${c.left}px`;
    el.style.top = `${c.top}px`;
    clearTeamPanelPos();
  });

  makeDraggable(el, '.peek-header', saveTeamPanelPos);
}

const TEAM_PANEL_POS = 'teamPanelPos';

function centreTeamPanel(rect) {
  return {
    left: Math.max(0, (window.innerWidth - rect.width) / 2),
    top: Math.max(0, (window.innerHeight - rect.height) / 2)
  };
}

function clampPanelToViewport(left, top, rect) {
  return {
    left: Math.round(Math.max(0, Math.min(left, Math.max(0, window.innerWidth - rect.width)))),
    top: Math.round(Math.max(0, Math.min(top, Math.max(0, window.innerHeight - rect.height))))
  };
}

function readTeamPanelPos() {
  if (typeof readLayout !== 'function') return null;
  const p = readLayout()[TEAM_PANEL_POS];
  return (p && Number.isFinite(p.left) && Number.isFinite(p.top)) ? p : null;
}

function saveTeamPanelPos(left, top) {
  if (typeof writeLayout !== 'function') return;
  writeLayout({ [TEAM_PANEL_POS]: { left: Math.round(left), top: Math.round(top) } });
}

function clearTeamPanelPos() {
  if (typeof clearLayout === 'function') clearLayout([TEAM_PANEL_POS]);
}

function hideteamInfo() {
  const el = document.getElementById("teamInfo");
  if (el) el.remove();
}

function makeDraggable(containerEl, handleSelector, onDragEnd) {
  const handle = containerEl.querySelector(handleSelector) || containerEl;
  let sx = 0, sy = 0, ox = 0, oy = 0, down = false;

  const point = (e) => (e.touches && e.touches[0]) ? e.touches[0] : e;

  const onMove = (e) => {
    if (!down) return;
    const p = point(e);
    containerEl.style.left = (ox + (p.clientX - sx)) + "px";
    containerEl.style.top  = (oy + (p.clientY - sy)) + "px";
  };

  const onUp = () => {
    if (!down) return;
    down = false;
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onUp);
    if (typeof onDragEnd === 'function') {
      const r = containerEl.getBoundingClientRect();
      onDragEnd(r.left, r.top);
    }
  };

  const onDown = (e) => {
    if (e.target && e.target.closest && e.target.closest('.peek-close')) return;
    down = true;
    const rect = containerEl.getBoundingClientRect();
    ox = rect.left;
    oy = rect.top;
    const p = point(e);
    sx = p.clientX;
    sy = p.clientY;
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
    e.preventDefault();
  };

  handle.addEventListener('mousedown', onDown);
  handle.addEventListener('touchstart', onDown, { passive: false });
}

// Clickable IDs
function makeTeamIdSpan(id) {
  const clean = String(id).trim();
  const span = document.createElement("span");
  span.className = "team-link";
  span.dataset.teamId = clean;
  span.textContent = clean;
  span.style.color = "var(--color-accent)";
  span.style.cursor = "pointer";
  span.style.textDecoration = "underline";
  span.addEventListener("click", function (e) { showteamInfoRaw(clean, e); });
  return span;
}

// Customizable ScriptType actions that modify variables
const SCRIPT_VAR_ACTIONS = {
    39: { scope: 'local',  kind: 'set'   },
    40: { scope: 'local',  kind: 'clear' },
    12: { scope: 'global', kind: 'set'   },
    38: { scope: 'global', kind: 'clear' }
};

function getTeamIds(sections) {
    const ids = [];
    const list = sections.get('TeamTypes');
    if (list) {
        list.entries.forEach(e => {
            if (!/^\d+$/.test(e.key)) return;
            const id = extractIdToken(e.value);
            if (id) ids.push(id);
        });
    }
    if (!ids.length) {
        // A TeamType is a section containing a "Script=" and a "TaskForce="
        for (const [name, sec] of sections) {
            if (sec.obj.Script && (sec.obj.TaskForce || sec.obj.Taskforce)) ids.push(name);
        }
    }
    return Array.from(new Set(ids));
}

function buildVariableUsageIndex() {
    const sections = getSectionIndex();
    const usage = {
        local:  { set: {}, clear: {} },
        global: { set: {}, clear: {} }
    };

    getTeamIds(sections).forEach(teamId => {
        const team = sections.get(teamId);
        if (!team) return;

        const scriptId = extractIdToken(team.obj.Script || team.obj.ScriptTypeId || team.obj.ScriptId);
        if (!scriptId) return;

        const script = sections.get(scriptId);
        if (!script) return;

        script.entries.forEach(step => {
            if (!/^\d+$/.test(step.key)) return;	// Skip "Name="

            const parts  = String(step.value).split(',');
            const action = parseInt(parts[0], 10);
            const mapped = SCRIPT_VAR_ACTIONS[action];
            if (!mapped) return;

            const varId = parseInt(parts[1], 10);
            if (Number.isNaN(varId)) return;

            const bucket = usage[mapped.scope][mapped.kind];
            const key = String(varId);
            (bucket[key] = bucket[key] || []).push({
                teamId:     teamId,
                teamName:   team.obj.Name || '',
                scriptId:   scriptId,
                scriptName: script.obj.Name || '',
                step:       parseInt(step.key, 10)
            });
        });
    });

    return usage;
}

function getVariableUsageIndex() {
    const text = window.currentMapText || '';
    if (window._variableUsageSrc !== text || !window._variableUsage) {
        try {
            window._variableUsage = buildVariableUsageIndex();
        } catch (error) {
            console.log(error);
            window._variableUsage = { local: {set:{},clear:{}}, global: {set:{},clear:{}} };
        }
        window._variableUsageSrc = text;
    }
    return window._variableUsage;
}

function makeVariableUsageSection(title, records, emptyText) {
    const wrap = document.createElement('details');
    wrap.open = true;

    const groups = new Map();
    (records || []).forEach(r => {
        const key = r.teamId + '|' + r.scriptId;
        if (!groups.has(key)) groups.set(key, { ...r, steps: [] });
        groups.get(key).steps.push(r.step);
    });

    const summary = document.createElement('summary');
    summary.innerHTML = `${title}&nbsp;(${groups.size})`;
    wrap.appendChild(summary);

    if (!groups.size) {
        const d = document.createElement('div');
        d.className = 'listItem';
        d.innerHTML = `<span style="opacity:.6;font-style:italic;">${emptyText || 'None'}</span>`;
        wrap.appendChild(d);
        return wrap;
    }

    Array.from(groups.values()).forEach(g => {
        const d = document.createElement('div');
        d.className = 'listItem';
        const steps = g.steps.sort((a, b) => a - b);
        d.title = `TeamType ${g.teamId}${g.teamName ? ' (' + g.teamName + ')' : ''}`
                + ` uses ScriptType ${g.scriptId}${g.scriptName ? ' (' + g.scriptName + ')' : ''}`
                + ` at step${steps.length > 1 ? 's' : ''} ${steps.join(', ')}`;

        d.appendChild(document.createTextNode('Team '));
        d.appendChild(makeTeamIdSpan(g.teamId));
        if (g.teamName) d.appendChild(document.createTextNode(` ${g.teamName}`));

        const tail = document.createElement('span');
        tail.style.opacity = '.75';
        tail.innerHTML = `&nbsp;&rarr;&nbsp;Script ${g.scriptId}`
                       + `&nbsp;<span style="opacity:.7;">(step${steps.length > 1 ? 's' : ''} ${steps.join(', ')})</span>`;
        d.appendChild(tail);

        wrap.appendChild(d);
    });

    return wrap;
}

function displayVariableInfo(raw, info) {
    const idStr    = String(raw.id);
    const isGlobal = idStr.charAt(0) === 'G';
    const varId    = idStr.slice(1);
    const scope    = isGlobal ? 'global' : 'local';
    const kind     = isGlobal ? 'Global Variable' : 'Local Variable';
    const usage    = getVariableUsageIndex()[scope];

    // Locals have an initial value, display the node's state as a color
    const initHtml = raw.initValue === undefined
        ? '<span style="opacity:.6;">n/a (not stored in the map)</span>'
        : `<span style="color:${getVariableColor(raw.initValue)};font-weight:600;">`
          + `${raw.initValue}&nbsp;(${isVariableSet(raw.initValue) ? 'set' : 'clear'})</span>`;

    const head = document.createElement('div');
    head.innerHTML = `
        <div class='listItem'><b>${kind}</b></div>
        <div class='listItem'>Name:&nbsp;${raw.label}</div>
        <div class='listItem'>ID:&nbsp;${varId}</div>
        <div class='listItem'>Initial Value:&nbsp;${initHtml}</div>`;
    info.appendChild(head);

    info.appendChild(makeVariableUsageSection(
        'Set by Team(s)',
        usage.set[varId],
        'No team script sets this variable.'
    ));
    info.appendChild(makeVariableUsageSection(
        'Cleared by Team(s)',
        usage.clear[varId],
        isGlobal
            ? 'No script action clears global variables.'
            : 'No team script clears this variable.'
    ));
}

// =========================================================
//  Neighborhood focus on select
//  Fades every node and edge that is neither the current
//  selection nor one of its direct neighbours.
// =========================================================

const node_bold_font  = { size: 22, vadjust: 4 };
const edge_label_font = { size: 15, strokeWidth: 5, align: 'horizontal' };

var NeighborhoodFocus = (function () {
    const STORAGE_KEY = 'neighborhoodFocus';

    // Transparency settings
    const ALPHA = {
        node:  0.18,   // background and border
        pick:  0.45,   // hover / selection colours, keeps a faded node clickable
        font:  0.28,   // label text
        edge:  0.15
    };

    let enabled  = true;
    let net      = null;
    let nodesSet = null;
    let edgesSet = null;

    const snapNodes = new Map();
    const snapEdges = new Map();
    const dimNodes  = new Set();
    const dimEdges  = new Set();
    const hitNodes  = new Set();
    const hitEdges  = new Set();

    let listeners = [];
    let lastKey   = null;

    const rgbCache = new Map();
    let probe = null;

    function toRgb(color) {
        if (color == null) return null;
        const key = String(color).trim();
        if (!key) return null;
        if (rgbCache.has(key)) return rgbCache.get(key);

        if (!probe) probe = document.createElement('canvas').getContext('2d');
        probe.fillStyle = '#000000';
        try { probe.fillStyle = key; } catch (e) { /* leave the fallback */ }
        const resolved = String(probe.fillStyle);

        let out = null;
        const hex = /^#([0-9a-f]{6})$/i.exec(resolved);
        if (hex) {
            out = {
                r: parseInt(hex[1].slice(0, 2), 16),
                g: parseInt(hex[1].slice(2, 4), 16),
                b: parseInt(hex[1].slice(4, 6), 16)
            };
        } else {
            const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(resolved);
            if (m) out = { r: Math.round(+m[1]), g: Math.round(+m[2]), b: Math.round(+m[3]) };
        }
        rgbCache.set(key, out);
        return out;
    }

    function fade(color, alpha) {
        const c = toRgb(color);
        if (!c) return color;
        return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + alpha + ')';
    }

    // Read current theme values once
    function themeColors() {
        const css = getComputedStyle(document.body);
        const v = (name) => css.getPropertyValue(name).trim();
        return {
            node: {
                background: v('--node-bg'),
                border:     v('--node-border'),
                highlight: { background: v('--node-bg-highlight'), border: v('--node-border-highlight') },
                hover:     { background: v('--node-bg-hover'),     border: v('--node-border-hover') }
            },
            font:   v('--font-color'),
            bold:   v('--color-accent'),
            canvas: v('--canvas-bg'),
            edge: {
                color:     v('--edge-color-default'),
                highlight: v('--edge-color-highlight'),
                hover:     v('--edge-color-hover')
            }
        };
    }

    function part(value, key, fallback) {
        if (typeof value === 'string') return value;
        if (value && value[key]) return value[key];
        return fallback;
    }

    function baseNodeColor(original, T) {
        const d = T.node;
        if (!original) {
            return {
                background: d.background, border: d.border,
                highlight: { background: d.highlight.background, border: d.highlight.border },
                hover:     { background: d.hover.background,     border: d.hover.border }
            };
        }
        if (typeof original === 'string') {
            return {
                background: original, border: original,
                highlight: { background: original, border: original },
                hover:     { background: original, border: original }
            };
        }
        return {
            background: original.background || d.background,
            border:     original.border     || d.border,
            highlight: {
                background: part(original.highlight, 'background', d.highlight.background),
                border:     part(original.highlight, 'border',     d.highlight.border)
            },
            hover: {
                background: part(original.hover, 'background', d.hover.background),
                border:     part(original.hover, 'border',     d.hover.border)
            }
        };
    }

    function baseNodeFont(original, T) {
        const f = (original && typeof original === 'object') ? original : {};
        const b = (f.bold && typeof f.bold === 'object') ? f.bold : {};
        const out = Object.assign({}, f);
        out.multi = f.multi !== undefined ? f.multi : 'html';
        out.color = f.color || T.font;
        out.bold  = Object.assign({}, b, {
            color:   b.color || T.bold,
            size:    b.size    !== undefined ? b.size    : node_bold_font.size,
            vadjust: b.vadjust !== undefined ? b.vadjust : node_bold_font.vadjust
        });
        return out;
    }

    function baseEdgeColor(original, T) {
        if (typeof original === 'string') {
            return { color: original, highlight: original, hover: original, inherit: false };
        }
        if (original && typeof original === 'object') {
            return {
                color:     original.color     || T.edge.color,
                highlight: original.highlight || T.edge.highlight,
                hover:     original.hover     || T.edge.hover,
                inherit:   false
            };
        }
        return { color: T.edge.color, highlight: T.edge.highlight, hover: T.edge.hover, inherit: false };
    }

    function snapOf(map, item, pick) {
        let s = map.get(item.id);
        if (!s) { s = pick(item); map.set(item.id, s); }
        return s;
    }

    function nodeUpdate(node, T, dim) {
        const s = snapOf(snapNodes, node, (n) => ({ color: n.color, font: n.font }));
        const c = baseNodeColor(s.color, T);
        const f = baseNodeFont(s.font, T);

        if (!dim) return { id: node.id, color: c, font: f };

        return {
            id: node.id,
            color: {
                background: fade(c.background, ALPHA.node),
                border:     fade(c.border,     ALPHA.node),
                highlight: {
                    background: fade(c.highlight.background, ALPHA.pick),
                    border:     fade(c.highlight.border,     ALPHA.pick)
                },
                hover: {
                    background: fade(c.hover.background, ALPHA.pick),
                    border:     fade(c.hover.border,     ALPHA.pick)
                }
            },
            font: Object.assign({}, f, {
                color: fade(f.color, ALPHA.font),
                bold: Object.assign({}, f.bold, { color: fade(f.bold.color, ALPHA.font) })
            })
        };
    }

    function edgeUpdate(edge, T, dim) {
        const s = snapOf(snapEdges, edge, (e) => ({ color: e.color }));
        const c = baseEdgeColor(s.color, T);
        const labelled = edge.label !== undefined && edge.label !== '';

        if (!dim) {
            const up = { id: edge.id, color: c };
            if (labelled) {
                up.font = Object.assign({}, edge_label_font, { color: T.font, strokeColor: T.canvas });
            }
            return up;
        }

        const up = {
            id: edge.id,
            color: {
                color:     fade(c.color,     ALPHA.edge),
                highlight: fade(c.highlight, ALPHA.edge),
                hover:     fade(c.hover,     ALPHA.edge),
                inherit:   false
            }
        };
        if (labelled) {
            up.font = Object.assign({}, edge_label_font, {
                color:       fade(T.font,   ALPHA.font),
                strokeColor: fade(T.canvas, ALPHA.font)
            });
        }
        return up;
    }

    function focusSet(selected) {
        const set = new Set(selected);
        for (const id of selected) {
            let linked = [];
            try { linked = net.getConnectedNodes(id) || []; } catch (e) { linked = []; }
            for (const other of linked) set.add(other);
        }
        return set;
    }

    function apply(force) {
        if (!net || !nodesSet) return;

        let selected = [];
        if (enabled) {
            try { selected = net.getSelectedNodes() || []; } catch (e) { selected = []; }
        }

        const key = (enabled ? 'on' : 'off') + '|' + selected.slice().sort().join('\u0001');
        if (!force && key === lastKey) return;
        lastKey = key;

        const T     = themeColors();
        const focus = selected.length ? focusSet(selected) : null;

        const nodeChanges = [];
        nodesSet.forEach(function (node) {
            const id  = node.id;
            const dim = focus ? !focus.has(id) : false;
            if (dim) {
                if (!force && dimNodes.has(id)) return;
                nodeChanges.push(nodeUpdate(node, T, true));
                dimNodes.add(id);
                hitNodes.add(id);
            } else {
                if (!dimNodes.has(id) && !(force && hitNodes.has(id))) return;
                nodeChanges.push(nodeUpdate(node, T, false));
                dimNodes.delete(id);
                hitNodes.add(id);
            }
        });
        if (nodeChanges.length) nodesSet.update(nodeChanges);

        if (!edgesSet) return;
        const edgeChanges = [];
        edgesSet.forEach(function (edge) {
            const id = edge.id;
            const dim = focus ? !(focus.has(edge.from) && focus.has(edge.to)) : false;
            if (dim) {
                if (!force && dimEdges.has(id)) return;
                edgeChanges.push(edgeUpdate(edge, T, true));
                dimEdges.add(id);
                hitEdges.add(id);
            } else {
                if (!dimEdges.has(id) && !(force && hitEdges.has(id))) return;
                edgeChanges.push(edgeUpdate(edge, T, false));
                dimEdges.delete(id);
                hitEdges.add(id);
            }
        });
        if (edgeChanges.length) edgesSet.update(edgeChanges);
    }

    function on(event, fn) {
        net.on(event, fn);
        listeners.push({ event: event, fn: fn });
    }

    function detach() {
        if (net) {
            for (const l of listeners) {
                try { net.off(l.event, l.fn); } catch (e) { /* already gone */ }
            }
        }
        listeners = [];
        net = nodesSet = edgesSet = null;
        snapNodes.clear(); snapEdges.clear();
        dimNodes.clear();  dimEdges.clear();
        hitNodes.clear();  hitEdges.clear();
        lastKey = null;
    }

    function attach(network, nodes, edges) {
        detach();
        if (!network || !nodes) return;

        net = network;
        nodesSet = nodes;
        edgesSet = edges || null;

        nodesSet.forEach((n) => snapNodes.set(n.id, { color: n.color, font: n.font }));
        if (edgesSet) edgesSet.forEach((e) => snapEdges.set(e.id, { color: e.color }));

        const run = function () { apply(false); };
        on('click', run);
        on('selectNode', run);
        on('deselectNode', run);

        apply(true);
    }

    function syncButton() {
        const btn = document.getElementById('btnFocusMode');
        if (!btn) return;
        btn.classList.toggle('is-active', enabled);
        btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        btn.title = 'Neighborhood focus on select: ' + (enabled ? 'On' : 'Off');
    }

    function setEnabled(on) {
        enabled = !!on;
        try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch (e) { /* private mode */ }
        syncButton();
        apply(true);
    }

    function init() {
        // Default Focus to ON
        try { enabled = localStorage.getItem(STORAGE_KEY) !== '0'; } catch (e) { enabled = true; }
        syncButton();
        const btn = document.getElementById('btnFocusMode');
        if (btn) btn.addEventListener('click', function () { setEnabled(!enabled); });
    }

    if (document.getElementById('btnFocusMode') || document.readyState !== 'loading') {
        init();
    } else {
        document.addEventListener('DOMContentLoaded', init);
    }

    return {
        attach: attach,
        detach: detach,
        apply: function () { apply(false); },
        refresh: function () { apply(true); },
        setEnabled: setEnabled,
        isEnabled: function () { return enabled; }
    };
})();

window.NeighborhoodFocus = NeighborhoodFocus;

function getThemedNetworkOptions() {
    const css = getComputedStyle(document.body);

    return {
        interaction: {
            navigationButtons: false,
            keyboard: false
        },
        physics: {
            enabled: true,
            barnesHut: {
                springConstant: 0.05,
                centralGravity: 0.4
            }
        },
        layout: {
            hierarchical: {
                enabled: false
            }
        },
        edges: {
            width: 3,
            selectionWidth: w => w * 2,
            length: 150,
            color: {
                color: css.getPropertyValue('--edge-color-default').trim(),
                highlight: css.getPropertyValue('--edge-color-highlight').trim(),
                hover: css.getPropertyValue('--edge-color-hover').trim()
            }
        },
        nodes: {
            widthConstraint: { maximum: 200 },
            color: {
                background: css.getPropertyValue('--node-bg').trim(),
                border: css.getPropertyValue('--node-border').trim(),
                highlight: {
                    background: css.getPropertyValue('--node-bg-highlight').trim(),
                    border: css.getPropertyValue('--node-border-highlight').trim()
                },
                hover: {
                    background: css.getPropertyValue('--node-bg-hover').trim(),
                    border: css.getPropertyValue('--node-border-hover').trim()
                }
            },
            font: {
                color: css.getPropertyValue('--font-color').trim(),
                multi: 'html',
                bold: Object.assign(
                    { color: css.getPropertyValue('--color-accent').trim() },
                    node_bold_font
                )
            }
        }
    };
}

function getThemedTreeOptions() {
    const css = getComputedStyle(document.body);

    return {
        layout: {
            hierarchical: {
                enabled: true,
                direction: 'LR',
                sortMethod: 'hubsize',  // VisJS Hubsize
            }
        },
        physics: {
            enabled: true,
            hierarchicalRepulsion: {
                avoidOverlap: 0.5
            }
        },
        edges: {
            width: 3,
            selectionWidth: w => w * 2,
            length: 150,
            color: {
                color: css.getPropertyValue('--edge-color-default').trim(),
                highlight: css.getPropertyValue('--edge-color-highlight').trim(),
                hover: css.getPropertyValue('--edge-color-hover').trim(),
            }
        },
        nodes: {
            widthConstraint: { maximum: 200 },
            color: {
                background: css.getPropertyValue('--node-bg').trim(),
                border: css.getPropertyValue('--node-border').trim(),
                highlight: {
                    background: css.getPropertyValue('--node-bg-highlight').trim(),
                    border: css.getPropertyValue('--node-border-highlight').trim()
                },
                hover: {
                    background: css.getPropertyValue('--node-bg-hover').trim(),
                    border: css.getPropertyValue('--node-border-hover').trim()
                }
            },
            font: {
                color: css.getPropertyValue('--font-color').trim(),
                multi: 'html',
                bold: Object.assign(
                    { color: css.getPropertyValue('--color-accent').trim() },
                    node_bold_font
                )
            }
        },
        background: {
            color: css.getPropertyValue('--canvas-bg').trim()
        }
    };
}

var container = document.getElementById('nodeGraph');
var focusOptions = {
    scale: 1,
    offset: {x: 0, y: 0},
    animation: {duration: 1000,easingFunction: "easeInOutQuad"},
};

// Assign colors depending on the active theme
const getTriggerColor = (type) => {
    const root = getComputedStyle(document.body);
    switch (type) {
        case 'enable': return root.getPropertyValue('--trigger-enable').trim();
        case 'disable': return root.getPropertyValue('--trigger-disable').trim();
        case 'destroy': return root.getPropertyValue('--trigger-destroy').trim();
        case 'force': return root.getPropertyValue('--trigger-force').trim();
        case 'link': return root.getPropertyValue('--trigger-link').trim();
        case 'global': return root.getPropertyValue('--variable-global').trim();
        default: return '#cccccc'; // Falls back to a neutral color if the type is unrecognized
    }
};

// A local variable is a fixed value of either clear (0) or set (1)
// Node color is decided once and never has to be recalculated
const isVariableSet = (initValue) => {
    const n = parseInt(initValue, 10);
    return !isNaN(n) && n !== 0;
};

const getVariableColor = (initValue) => {
    const root = getComputedStyle(document.body);
    const name = isVariableSet(initValue) ? '--variable-set' : '--variable-clear';
    return root.getPropertyValue(name).trim();
};

//  Replace the old createWelcomeNetworkData
function createWelcomeNetworkData() {
    const css = getComputedStyle(document.body);
    const accent = css.getPropertyValue('--color-accent').trim();

    const C = {
        enable:  getTriggerColor('enable'),
        disable: getTriggerColor('disable'),
        destroy: getTriggerColor('destroy'),
        force:   getTriggerColor('force'),
        link:    getTriggerColor('link'),
        global:  getTriggerColor('global'),
        varClear: getVariableColor(0)
    };

    const ONCE   = '\u2609'; // persistence 1 - one time / AND
    const REPEAT = '\u267E'; // persistence 2 - repeating / OR

    const node = (id, x, y, label, extra) => Object.assign({
        id: id, x: x, y: y, label: label,
        shape: 'box', physics: false
    }, extra || {});

    const caption = (id, x, y, text) => ({
        id: id, x: x, y: y, label: text,
        shape: 'text', physics: false,
        font: { size: 20, color: accent }
    });

    const edge = (from, to, color, label, extra) => Object.assign({
        from: from, to: to, label: label, arrows: 'to', color: color
    }, extra || {});

    // Trigger acting on itself
    const selfLoop = (id, color) => ({
        from: id, to: id, arrows: 'to', color: color,
        smooth: { enabled: true, type: 'curvedCW', roundness: 0.5 },
        selfReference: {
            size: 42,
            angle: Math.PI / 4,
            renderBehindTheNode: false
        }
    });

    const dashed = { dashes: true };

    const nodes = [
        node('cta', 610, -620,
            'Load a Red Alert 2 map file to begin\nDrag and drop works too\n\nEverything below is a legend',
            {
                widthConstraint: { maximum: 480 },
                        borderWidth: 3,
                        color: { border: accent, highlight: { border: accent } },
                        font: {
                            size: 22,
						}			
            }),

        // What one trigger does to a mf
        caption('capA', 0, -450, 'Trigger to trigger'),
        node('a_src', 0, 0, 'Trigger <b>' + ONCE + '</b>'),
        node('a_en',  400, -300, 'Trigger'),
        node('a_dis', 400, -100, 'Trigger'),
        node('a_des', 400,  100, 'Trigger'),
        node('a_for', 400,  300, 'Trigger'),
        node('a_lnk', -420,   0, 'Trigger <b>' + REPEAT + '</b>'),

        // Variables
        caption('capB', 1240, -450, 'Triggers through variables'),
        node('b_t1',  860, -240, 'Trigger'),
        node('b_lv', 1240, -240, 'Local Variable', {
            shape: 'diamond',
            color: {
                border: C.varClear,
                highlight: { border: C.varClear },
                hover:     { border: C.varClear }
            }
        }),
        node('b_t2', 1620, -240, 'Trigger'),
        node('b_t3',  860,  200, 'Trigger'),
        node('b_gv', 1240,  200, 'Global Variable', {
            shape: 'triangle',
            color: { border: C.global, highlight: { border: C.global } }
        }),
        node('b_t4', 1620,  200, 'Trigger'),

        // Styles and self-referencing
        caption('capC', 660, 500, 'Node styles'),
        node('c_and',  -300, 640, '<b>' + ONCE + '</b> Persistence 1 - One Time AND'),
        node('c_or',     20, 640, '<b>' + REPEAT + '</b> Persistence 2 - Repeating OR'),
        node('c_off',   340, 640, 'Disabled by Default', {
            color: { border: '#ff0000', highlight: { border: '#ff0000' } }
        }),
        node('c_self_en',  660, 640, 'Enables itself'),
        node('c_self_dis', 980, 640, 'Disables itself'),
        node('c_self_des', 1300, 640, 'Destroys itself'),
        node('c_self_for', 1620, 640, 'Forces itself')
    ];

    const edges = [
        // Trigger interactions
        edge('a_src', 'a_en',  C.enable,  'Enable'),
        edge('a_src', 'a_dis', C.disable, 'Disable'),
        edge('a_src', 'a_des', C.destroy, 'Destroy'),
        edge('a_src', 'a_for', C.force,   'Force'),
        edge('a_src', 'a_lnk', C.link,    'Attached Triggers', { arrows: 'to;from' }),

        // Variable interactions
        edge('b_t1', 'b_lv', C.enable,  'Set Variable',             dashed),
        edge('b_lv', 'b_t2', C.enable,  'Variable is set',   dashed),
        edge('b_t3', 'b_gv', C.disable, 'Clear Variable',           dashed),
        edge('b_gv', 'b_t4', C.disable, 'Variable is clear', dashed),

        // Self-referencing
        selfLoop('c_self_en',  C.enable),
        selfLoop('c_self_dis', C.disable),
        selfLoop('c_self_des', C.destroy),
        selfLoop('c_self_for', C.force)
    ];

    return { nodes: nodes, edges: edges };
}

function getWelcomeNetworkOptions() {
    const css = getComputedStyle(document.body);
    const opts = getThemedNetworkOptions();

    opts.physics = { enabled: false };
    opts.layout = { hierarchical: { enabled: false } };
    opts.interaction = Object.assign({}, opts.interaction, {
        dragNodes: true,
        hover: true
    });
    opts.edges = Object.assign({}, opts.edges, {
        smooth: false,
        font: Object.assign({}, edge_label_font, {
            color: css.getPropertyValue('--font-color').trim(),
            strokeColor: css.getPropertyValue('--canvas-bg').trim()
        })
    });

    return opts;
}

function renderWelcomeNetwork() {
    if (typeof vis === 'undefined') return;
    const container = document.getElementById('nodeGraph');
    if (!container) return;

    destroyNetwork();

    const welcome = createWelcomeNetworkData();
    const welcomeNodes = new vis.DataSet(welcome.nodes);
    const welcomeEdges = new vis.DataSet(welcome.edges);

    window.network = new vis.Network(
        container,
        { nodes: welcomeNodes, edges: welcomeEdges },
        getWelcomeNetworkOptions()
    );
    NeighborhoodFocus.attach(window.network, welcomeNodes, welcomeEdges);
    window.network.fit();
}

window.createWelcomeNetworkData = createWelcomeNetworkData;
window.getWelcomeNetworkOptions = getWelcomeNetworkOptions;
window.renderWelcomeNetwork = renderWelcomeNetwork;

// Global options for filters
var nodeFilterOptions = {
    triggers: true,
    variables: true,
    easy: true,
    normal: true,
    hard: true
};

// Easy/Normal/Hard checkbox
document.getElementById('toggleEasy').onchange = quickFilter('easy');
document.getElementById('toggleNormal').onchange = quickFilter('normal');
document.getElementById('toggleHard').onchange = quickFilter('hard');
function quickFilter(str){
    return function (e){
        nodeFilterOptions[str] = e.target.checked;
        nodesView.refresh();
    };
}

// Global physics
var pc = document.getElementById("togglePhysics");
pc.addEventListener("change", (e) =>{
    network.setOptions({physics:{enabled:e.target.checked}});
});
var sb = document.getElementById('btnAbort');
sb.addEventListener("click",(e)=>{
    network.stopSimulation();
});
var tree = document.getElementById('toggleTree');
tree.addEventListener('change', (e) => {
    const themedOptions = e.target.checked ? getThemedTreeOptions() : getThemedNetworkOptions();
    network.setOptions(themedOptions);

    document.getElementById('togglePhysics').checked = true;
    network.fit();
});

document.getElementById("btnCenterView").addEventListener("click", function () {
    network.fit();
});

var fadata = new XMLHttpRequest();

fadata.onreadystatechange = function () {
    if (this.readyState == 4 && this.status == 200) {
        fadata = JSON.parse(fadata.responseText);
        // fadata.json keys each event/action by its type ID ({"0": {...}, "1": {...}}).
        // Convert to an array indexed by type ID; older array-format files pass through unchanged.
        const byTypeId = function(section){
            if (Array.isArray(section)) return section;
            var arr = [];
            for (var id in section) arr[parseInt(id)] = section[id];
            return arr;
        };
        events = byTypeId(fadata.events);
        actions = byTypeId(fadata.actions);
    }
};
fadata.open('GET','./fadata.json',true);
fadata.send();
var events = [];
var actions = [];

function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, function(c){
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
}

function destroyNetwork(){
    if(typeof NeighborhoodFocus !== 'undefined') NeighborhoodFocus.detach();
    if(window.network && typeof window.network.destroy === 'function'){
        try{ window.network.destroy(); }catch(e){ /* already torn down */ }
    }
    window.network = undefined;
}

function resetMapFileInput(){
    var el = document.getElementById('mapFileInput');
    if(el) el.value = '';
}

function loadMapFile(file){
    if(!file) return;

    var info = document.getElementById('info');
    var reader = new FileReader();

    reader.onerror = function(error){
        console.log(error);
        IssuesPanel.clear();
        info.innerHTML = "<div class='yellow'>Could not read that file.</div>";
        resetMapFileInput();
    };

    reader.onload = function(e){
        document.getElementById('searchMenu').value = '';
        info.innerHTML = 'File detected, attempting to load...';
        IssuesPanel.clear();

        var stage = 'parse';
        try{
            destroyNetwork();
            raw = parseText(e.target.result);
            stage = 'graph';
            generateNetwork(raw);
        }catch(error){
            console.log(error);
            raw = undefined;
            IssuesPanel.clear();
            info.innerHTML = `
                <div class='yellow'>${stage === 'parse'
                    ? 'Could not parse that map file.'
                    : 'Could not generate the network graph.'}</div>
                <div>${escapeHtml(error && error.message ? error.message : error)}</div>
                <div>See the browser console for the full error.</div>`;
            if(typeof renderWelcomeNetwork === 'function') renderWelcomeNetwork();
        }finally{
            resetMapFileInput();
        }
    };

    reader.readAsText(file, 'UTF-8');
}

window.onload = function() {
    document.getElementById('searchMenu').value = '';
    var mapFileInput = document.getElementById('mapFileInput');

    mapFileInput.addEventListener('change', function(e) {
        loadMapFile(mapFileInput.files[0]);
    });
}

// Drag and drop
var dragDepth = 0;

function setDropHighlight(on){
    if(container) container.classList.toggle('drag-over', on);
}

window.addEventListener('dragenter', function(e){
    e.preventDefault();
    dragDepth++;
    setDropHighlight(true);
});
window.addEventListener('dragover', function(e){
    e.preventDefault();
});
window.addEventListener('dragleave', function(e){
    if(--dragDepth <= 0){
        dragDepth = 0;
        setDropHighlight(false);
    }
});
window.addEventListener('drop', function(e){
    e.preventDefault();
    dragDepth = 0;
    setDropHighlight(false);
    if(!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    loadMapFile(e.dataTransfer.files[0]);
});

// Search filter function
function searchFilterFunc(){
    var input = document.getElementById('searchMenu');
    var filter = input.value.toLowerCase();
    var info = document.getElementById('info');
    
    var nl = document.getElementById('triggerList')
    nl = nl.getElementsByTagName('div');
    var info = document.getElementById('info');
    for(i=0;i<nl.length;i++){
        
        if((nl[i].innerHTML + nl[i].inner_id).toLowerCase().indexOf(filter)>-1){
            nl[i].style.display = "";
        }else{
            nl[i].style.display = "none";
        }
    }
}

function displayInfo(raw){
    var info = document.getElementById('info');
    while(info.hasChildNodes()){
        info.removeChild(info.childNodes[0]);
    }
    if(typeof(raw)=='string'){
        info.innerHTML = raw;
        return;
    }

    // Triggers
    if(raw.house){
        const evDef = function(t){
            return (typeof events !== 'undefined' && events && events[t]) ? events[t] : {
                name: 'Unknown event ' + t,
                description: 'Not present in fadata.json',
                p: [0, 0]
            };
        };
        const acDef = function(t){
            return (typeof actions !== 'undefined' && actions && actions[t]) ? actions[t] : {
                name: 'Unknown action ' + t,
                description: 'Not present in fadata.json',
                p: [0, 0, 0, 0, 0, 0, 0]
            };
        };

        // Warn if fadata is missing
        if (typeof events === 'undefined' || !events || events.length === 0) {
            var warn = document.createElement('div');
            warn.className = 'listItem';
            warn.innerHTML = "<span class='yellow'>fadata.json did not load, so event and "
                           + "action names are unavailable. Serve the page over http rather "
                           + "than opening the file directly, and check that fadata.json sits "
                           + "next to main.js.</span>";
            info.appendChild(warn);
        }

        // ID and label
        var d0 = document.createElement('div');
        d0.innerHTML = `
            <div class='listItem'>Name:&nbsp;${raw.label}</div>
            <div class='listItem'>ID:&nbsp;${raw.id}</div>
            `;
        info.appendChild(d0);

        var d1 = document.createElement('details');
        var s1 = document.createElement('summary');
        s1.innerHTML = 'Basic Info';
        d1.appendChild(s1);
        d1.open = true;
        const tags = raw.tags.join(',&nbsp')
        var repeatType = raw.repeat==0 ? 'one time OR' : raw.repeat==1 ? 'one time AND' : 'repeating OR' ;
        d1.innerHTML +=  `
            <div class='listItem'>House: ${raw.house}</div> 
            <div class='listItem'>Repeat: ${raw.repeat} (${repeatType})</div>
            <div class='listItem'>Tags: ${tags} </div>`
        if(raw.link.trim() != '<none>'){
            d1.innerHTML +=  `
            <div class='listItem'>Link Trigger: ${raw.link}</div>`
        }
        var easy = raw.easy?'green':'red';
        var normal = raw.normal?'green':'red';
        var hard = raw.hard?'green':'red';
        var disabled = raw.disabled?'red':'green';
        d1.innerHTML += `<div class='listItem'>Difficulty:&nbsp;<span class='${easy}'>Easy</span>&nbsp;&nbsp;<span class='${normal}'>Normal</span>&nbsp;&nbsp;<span class='${hard}'>Hard</span></div>`;
        d1.innerHTML += `<div class='listItem'>Disabled:&nbsp;<span class='${disabled}'>${raw.disabled?"True":"False"}</span></div>`;
        info.appendChild(d1);

        // Events
        var d2 = document.createElement('details');
        var s2 = document.createElement('summary');
        s2.innerHTML = `Events`;
        d2.appendChild(s2);
        d2.open = true;
        info.appendChild(d2);

        for(var i=0;i<(raw.events||[]).length;i++){
            var t = raw.events[i].type;
            var def = evDef(t);
            var d = document.createElement('div');
            d.className = 'listItem';
            d.innerHTML += `Event ${i}: ${def.name}`;
            d.title = `${t}: ${def.description}`;
            // Check if the event type has more than 2 variables in its parameter
            if(def.p[0] > 0){
                d.innerHTML += ` ${raw.events[i].p[0]} ${raw.events[i].p[1]}`;
            }else if(raw.events[i].p.length > 1){
                // Two-value event whose first value is unused (e.g. Phobos 606): show the second
                d.innerHTML += ` ${raw.events[i].p[1]}`;
            }else{
                d.innerHTML += ` ${raw.events[i].p[0]}`
            }
            d2.appendChild(d);
        }

        // Actions
        var d3 = document.createElement('details');
        var s3 = document.createElement('summary');
        s3.innerHTML = `Actions`;
        d3.appendChild(s3);
        d3.open = true;
        info.appendChild(d3);

        var clickableActionIds = new Set([4, 5, 7, 80, 104, 107]);
        for (var i = 0; i < (raw.actions||[]).length; i++) {
            var tRaw = raw.actions[i].type;
            var tNum = Number(tRaw);
            var aDef = acDef(tRaw);
            var d = document.createElement('div');
            d.className = 'listItem';
            d.title = `${tRaw}: ${aDef.description}`;

            var labelSpan = document.createElement('span');
            labelSpan.textContent = `Action ${i}: ${aDef.name}`;
            d.appendChild(labelSpan);

            for (var j = 0; j < 7; j++) {
                if (aDef.p[j] > 0) {
                    d.appendChild(document.createTextNode(' '));
                    if (j == 6) {
                        var wpVal = raw.actions[i].p[j];
                        d.appendChild(document.createTextNode(`@${wp(wpVal)}`));
                        continue;
                    }

                    var val = String(raw.actions[i].p[j]);

                    if (clickableActionIds.has(tNum)) {
                        d.appendChild(makeTeamIdSpan(val));
                    } else {
                        d.appendChild(document.createTextNode(val));
                    }
                }
            }
            d3.appendChild(d);
        }
    }else{
        // Local / global variable
        displayVariableInfo(raw, info);
    }
}

// Receive nodes/edge object and generate network
function generateNetwork(raw) {
    var info = document.getElementById('info');
    IssuesPanel.set(raw.warning);
    var warningText = IssuesPanel.summaryHtml();
    info.innerHTML = `Parse complete, generating network graph.<br>${warningText}`;
    var nodes = raw.nodes;
    var edges = raw.edges;
    const nodes_index = {};
    var L = document.getElementById('triggerList');
    L.innerHTML = '';
    nodesData = new vis.DataSet(nodes);

    // Render arrow even if trigger is disabled on all difficulties
    const matchesDifficulty = (node) => {
        if(!node.easy && !node.normal && !node.hard) return true;
        return (node.easy && nodeFilterOptions.easy)
            || (node.normal && nodeFilterOptions.normal)
            || (node.hard && nodeFilterOptions.hard);
    };

    const nodesFilter = (node) => {
        // Triggers
        if(node.house != undefined){
            if(!nodeFilterOptions.triggers){
                var flag = true;
                for(var item of node.neighbour){
                    const nb = nodesData.get(item);
                    if(nb && nb.house == undefined){
                        flag = false;
                        break;
                    }
                }
                if(flag) return false;
            }
            return matchesDifficulty(node);
        }else{
            return nodeFilterOptions.variables;
        }
    };
    nodesView = new vis.DataView(nodesData,{filter:nodesFilter});
    edgesData = new vis.DataSet(edges);

    var data = {
        nodes: nodesView,
        edges: edgesData
    };  
    
    document.getElementById('togglePhysics').checked = true;
    document.getElementById('toggleTree').checked = false;

    network = new vis.Network(container, data, getThemedNetworkOptions());
    NeighborhoodFocus.attach(network, nodesData, edgesData);

    const overviewHtml = () =>
        `Assets:<br>Triggers &amp; Variables: ${nodes.length}<br>Links: ${edges.length}`
        + (warningText ? `<br>${warningText}` : '');

    network.on("click", function (params) {
        if(params.nodes.length > 0){
            const n_id = params.nodes[0];
            displayInfo(nodesView.get(n_id));
        }else if(params.nodes.length == 0){
            displayInfo(overviewHtml());
        }
    });

    network.on("doubleClick", function (params) {
        if(params.nodes.length > 0){
            network.focus(params.nodes[0],focusOptions);
        }
    });

    // Loading progress and info display
    network.on("stabilizationProgress", function (params) {
        info.innerText = "Loading: " + Math.round(params.iterations / params.total * 100) + '%\n';
        info.innerText += `Assets: \nTriggers & Variables: ${nodes.length} \nLinks: ${edges.length}`
        if(warningText) info.innerHTML += `<br>${warningText}`;
    });

    network.once("stabilizationIterationsDone", function () {
        
        // Info box
        info.innerText = `100% Loaded. \nAssets: \nTriggers & Variables: ${nodes.length} \nLinks: ${edges.length} `;
        if(warningText) info.innerHTML += `<br>${warningText}`;
        // Populate node list
        var nl = document.getElementById('triggerList');
        for(var i=0;i<nodes.length;i++){
            var d = document.createElement('div');
            d.className = "listItem";
            d.title = "Trigger ID: " + nodes[i].id;
            d.inner_id = nodes[i].id;
            d.innerHTML = nodes[i].label;
            d.addEventListener("click",function (e){
                displayInfo(nodesData.get(this.inner_id));
                // Only focus and select when the node is in current view
                if(nodesFilter(nodesData.get(this.inner_id))){
                    network.focus(this.inner_id,focusOptions);
                    network.setSelection({nodes:[this.inner_id]});
                    // setSelection fires no event, so run the focus pass by hand
                    NeighborhoodFocus.apply();
                }
                
            });
            nl.appendChild(d); 
        }
    });
};

// =========================================================
//  Issues
//  Record every problem found during parsing
// =========================================================

const ISSUE_TYPES = {
    'dangling-ref':        { severity: 'error', group: 'Broken references' },
    'duplicate-id':        { severity: 'error', group: 'Duplicate trigger IDs' },
    'parse-error':         { severity: 'error', group: 'Malformed events or actions' },
    'orphan-tag':          { severity: 'warning', group: 'Tags without a trigger' },
    'undeclared-variable': { severity: 'warning', group: 'Undeclared local variables' },
	'no-triggers':         { severity: 'warning', group: 'Map structure' },
    'no-tags':             { severity: 'warning', group: 'Triggers without a tag' }
};

var issueSeq = 0;

function makeIssue(kind, message, target, note){
    const def = ISSUE_TYPES[kind] || { severity: 'warning', group: 'Other' };
    return {
        uid:      'issue-' + (++issueSeq),
        kind:     kind,
        severity: def.severity,
        group:    def.group,
        message:  String(message),
        target:   target || null,
        note:     note || ''
    };
}

// =========================================================
//  Issues panel
//  Collapsible list with a counter badge
// =========================================================
var IssuesPanel = (function () {

    var issues = [];
    var currentUid = null;
    var statusTimer = null;

    const el      = (id) => document.getElementById(id);
    const panel   = () => el('issuesPanel');
    const button  = () => el('btnIssues');
    const badge   = () => el('issuesBadge');
    const listEl  = () => el('issuesList');
    const countEl = () => el('issuesCount');
    const footEl  = () => el('issuesStatus');

    const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

    function rememberOpen(on){
        try { if (typeof writeLayout === 'function') writeLayout({ issuesOpen: !!on }); } catch (e) {}
    }
    function wasOpen(){
        try { return typeof readLayout === 'function' && readLayout().issuesOpen === true; }
        catch (e) { return false; }
    }

    function normalise(w){
        if (!w) return null;
        if (typeof w === 'string') return makeIssue('other', w, null);
        return w;
    }

    function tally(){
        var errors = 0, warnings = 0;
        for (var i = 0; i < issues.length; i++){
            if (issues[i].severity === 'error') errors++; else warnings++;
        }
        return { errors: errors, warnings: warnings, total: issues.length };
    }

    function describe(t){
        if (!t.total) return 'No issues';
        var parts = [];
        if (t.errors)   parts.push(plural(t.errors, 'error'));
        if (t.warnings) parts.push(plural(t.warnings, 'warning'));
        return parts.join(', ');
    }

    function updateBadge(){
        var b = badge(), btn = button();
        if (!b || !btn) return;
        var t = tally();
        b.textContent = t.total > 99 ? '99+' : String(t.total);
        b.hidden = t.total === 0;
        btn.classList.toggle('has-errors', t.errors > 0);
        btn.classList.toggle('has-warnings', t.errors === 0 && t.warnings > 0);
        btn.setAttribute('title', t.total ? 'Issues: ' + describe(t) : 'Issues: none found');
    }

    function say(msg){
        var f = footEl();
        if (!f) return;
        clearTimeout(statusTimer);
        f.textContent = msg || '';
        if (msg) statusTimer = setTimeout(function(){ f.textContent = ''; }, 6000);
    }

    function markCurrent(uid){
        currentUid = uid;
        var rows = listEl() ? listEl().querySelectorAll('.issue-row') : [];
        for (var i = 0; i < rows.length; i++){
            rows[i].classList.toggle('is-current', rows[i].dataset.uid === uid);
        }
    }

    // Select and center the trigger an issue points at, if possible
    function reveal(issue){
        markCurrent(issue.uid);
        var id = issue.target;
        if (!id) return;

        if (typeof nodesData === 'undefined' || !nodesData){ say('No graph is loaded.'); return; }
        var node = nodesData.get(id);
        if (!node){ say(id + ' is no longer in the graph.'); return; }

        if (typeof displayInfo === 'function') displayInfo(node);

        var visible = (typeof nodesView !== 'undefined' && nodesView) ? !!nodesView.get(id) : true;
        if (!visible){
            say(id + ' is hidden by the current filters, so only its details are shown.');
            return;
        }
        if (window.network){
            window.network.focus(id, focusOptions);
            window.network.setSelection({ nodes: [id] });
            // setSelection fires no event, so run the focus pass by hand
            if (window.NeighborhoodFocus) window.NeighborhoodFocus.apply();
        }
        say('');
    }

    function row(issue){
        var r = document.createElement('div');
        r.className = 'issue-row ' + (issue.severity === 'error' ? 'is-error' : 'is-warning');
        r.dataset.uid = issue.uid;
        if (issue.uid === currentUid) r.classList.add('is-current');

        var text = document.createElement('span');
        text.className = 'issue-text';
        text.textContent = issue.message;
        r.appendChild(text);

        if (issue.target){
            var go = document.createElement('span');
            go.className = 'issue-goto';
            go.textContent = '\u2192 ' + issue.target;
            r.appendChild(go);

            r.classList.add('is-clickable');
            r.tabIndex = 0;
            r.setAttribute('role', 'button');
            r.setAttribute('title', 'Show trigger ' + issue.target);
            r.addEventListener('click', function(){ reveal(issue); });
            r.addEventListener('keydown', function(e){
                if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); reveal(issue); }
            });
        } else {
            r.classList.add('is-inert');
            if (issue.note) r.setAttribute('title', issue.note);
        }
        return r;
    }

    function render(){
        var body = listEl();
        if (!body) return;
        body.innerHTML = '';

        var t = tally();
        if (countEl()) countEl().textContent = describe(t);

        if (!issues.length){
            var empty = document.createElement('div');
            empty.className = 'issues-empty';
            empty.textContent = window.raw
                ? 'Everything is fine :)'
                : 'Load a map to check it for problems.';
            body.appendChild(empty);
            return;
        }

        // One collapsible group per problem type, errors first
        var groups = new Map();
        for (var i = 0; i < issues.length; i++){
            var g = issues[i].group;
            if (!groups.has(g)) groups.set(g, []);
            groups.get(g).push(issues[i]);
        }
        var ordered = Array.from(groups.entries()).sort(function(a, b){
            var sev = function(entry){ return entry[1][0].severity === 'error' ? 0 : 1; };
            return sev(a) - sev(b);
        });

        for (var j = 0; j < ordered.length; j++){
            var name = ordered[j][0], items = ordered[j][1];
            var group = document.createElement('details');
            group.className = 'issues-group';
            group.open = items.length <= 20;   // keep very long groups folded

            var head = document.createElement('summary');
            head.textContent = name + ' ';
            var badgeSpan = document.createElement('span');
            badgeSpan.className = 'issues-group-count';
            badgeSpan.textContent = items.length;
            head.appendChild(badgeSpan);
            group.appendChild(head);

            for (var k = 0; k < items.length; k++) group.appendChild(row(items[k]));
            body.appendChild(group);
        }
    }

    // Keep the panel pinned under its toolbar button
    function anchor(){
        var p = panel(), btn = button();
        if (!p || !btn || p.hidden) return;
        var r = btn.getBoundingClientRect();
        var w = p.offsetWidth;
        p.style.left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) + 'px';
        p.style.top  = (r.bottom + 6) + 'px';
        p.style.maxHeight = Math.max(160, window.innerHeight - r.bottom - 24) + 'px';
    }

    function open(){
        var p = panel(), btn = button();
        if (!p) return;
        p.hidden = false;
        anchor();
        if (btn){ btn.classList.add('is-active'); btn.setAttribute('aria-expanded', 'true'); }
        rememberOpen(true);
    }

    function close(){
        var p = panel(), btn = button();
        if (!p) return;
        p.hidden = true;
        if (btn){ btn.classList.remove('is-active'); btn.setAttribute('aria-expanded', 'false'); }
        rememberOpen(false);
    }

    function toggle(){
        var p = panel();
        if (!p) return;
        if (p.hidden) open(); else close();
    }

    function set(list){
        issues = (list || []).map(normalise).filter(Boolean);
        currentUid = null;
        say('');
        updateBadge();
        render();
        anchor();
    }

    function clear(){ set([]); }

    function summaryHtml(){
        var t = tally();
        if (!t.total) return '';
        return '<div class="issues-summary" data-open-issues role="button" tabindex="0"'
             + ' title="Open the Issues panel">&#9888; ' + describe(t)
             + ' &mdash; open the Issues panel</div>';
    }

    function init(){
        var btn = button(), p = panel();
        if (!btn || !p) return;

        btn.addEventListener('click', toggle);

        var closeBtn = el('issuesClose');
        if (closeBtn) closeBtn.addEventListener('click', close);

        document.addEventListener('keydown', function(e){
            if (e.key === 'Escape' && !p.hidden) close();
        });
        window.addEventListener('resize', anchor);

        // The summary line in the info box reopens the panel
        var info = el('info');
        if (info){
            info.addEventListener('click', function(e){
                if (e.target.closest && e.target.closest('[data-open-issues]')) open();
            });
            info.addEventListener('keydown', function(e){
                if ((e.key === 'Enter' || e.key === ' ')
                    && e.target.closest && e.target.closest('[data-open-issues]')){
                    e.preventDefault();
                    open();
                }
            });
        }

        updateBadge();
        render();
        if (wasOpen()) open();
    }

    return {
        init: init,
        set: set,
        clear: clear,
        open: open,
        close: close,
        toggle: toggle,
        reveal: reveal,
        summaryHtml: summaryHtml,
        count: function(){ return tally(); },
        all: function(){ return issues.slice(); }
    };
})();

window.IssuesPanel = IssuesPanel;

if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', IssuesPanel.init);
} else {
    IssuesPanel.init();
}

// Legend panel
var LegendPanel = (function () {

    const ONCE   = '\u2609'; // persistence 1 - one time / AND
    const REPEAT = '\u267E'; // persistence 2 - repeating / OR

    const el      = (id) => document.getElementById(id);
    const panel   = () => el('legendPanel');
    const button  = () => el('btnLegend');
    const head    = () => el('legendHead');
    const bodyEl  = () => el('legendBody');

    var built = false;
    var drag  = null;
    var pos   = null;

    const pin = (n, lo, hi) => Math.max(lo, Math.min(n, hi));

    function remember(patch){
        try { if (typeof writeLayout === 'function') writeLayout(patch); } catch (e) {}
    }
    function saved(){
        try { return (typeof readLayout === 'function' ? readLayout() : {}) || {}; }
        catch (e) { return {}; }
    }

    const W = 36, H = 23, MID = 12;

    function svg(inner){
        return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H
             + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
    }

    // Trigger box
    function boxSwatch(border){
        return svg('<rect x="2" y="4" width="32" height="15" rx="2" stroke-width="2"'
                 + ' style="fill:var(--node-bg);stroke:' + border + '"/>');
    }

    // Variables
    function polySwatch(points, border){
        return svg('<polygon points="' + points + '" stroke-width="2" stroke-linejoin="round"'
                 + ' style="fill:var(--node-bg);stroke:' + border + '"/>');
    }

    // Straight connection, optionally dashed and/or double headed
    function edgeSwatch(color, opts){
        opts = opts || {};
        const dash = opts.dashed ? ' stroke-dasharray="5 4"' : '';
        const x1 = opts.both ? 11 : 2;
        var out = '<line x1="' + x1 + '" y1="' + MID + '" x2="25" y2="' + MID + '"'
                + ' stroke-width="3" stroke-linecap="round"' + dash
                + ' style="stroke:' + color + '"/>'
                + '<polygon points="25,6 34,' + MID + ' 25,18" style="fill:' + color + '"/>';
        if (opts.both){
            out += '<polygon points="11,6 2,' + MID + ' 11,18" style="fill:' + color + '"/>';
        }
        return svg(out);
    }

    // Trigger acting on itself
    function loopSwatch(color){
        return svg('<circle cx="18" cy="13" r="7" fill="none" stroke-width="2.5"'
                 + ' style="stroke:' + color + '"/>'
                 + '<polygon points="13,4 22,4 17,10" style="fill:' + color + '"/>');
    }

    function glyphSwatch(ch){
        return '<span class="legend-glyph">' + ch + '</span>';
    }

    const NODE_BORDER = 'var(--node-border)';
    const DISABLED    = '#ff0000';

    function sections(){
        return [
            { title: 'Nodes', rows: [
                [boxSwatch(NODE_BORDER), 'Trigger that is <b>enabled by default</b>'],
                [boxSwatch(DISABLED),    'Trigger that is <b>disabled by default</b>'],
                [polySwatch('18,2 33,' + MID + ' 18,21 3,' + MID, 'var(--variable-clear)'), 'Local variable that is <b>clear</b> by default (0)'],
                [polySwatch('18,2 33,' + MID + ' 18,21 3,' + MID, 'var(--variable-set)'),   'Local variable that is <b>set</b> by default  (1)'],
                [polySwatch('18,3 33,20 3,20', 'var(--variable-global)'),       'Global variable'],
                [glyphSwatch(ONCE),   'Persistence 1, can loop in specific cases. Every event on all tagged objects must be satisfied'],
                [glyphSwatch(REPEAT), 'Persistence 2, can loop forever. Can be used as a pulse if it disables itself']
            ]},
            { title: 'Connections', rows: [
                [edgeSwatch('var(--trigger-enable)'),  'Enables the target trigger'],
                [edgeSwatch('var(--trigger-disable)'), 'Disables the target trigger'],
                [edgeSwatch('var(--trigger-destroy)'), 'Destroys the target trigger'],
                [edgeSwatch('var(--trigger-force)'),   'Enables the target trigger regardless of conditions'],
                [edgeSwatch('var(--trigger-link)', { both: true }), 'Triggers are attached and share a common tagged object in most cases'],
                [edgeSwatch('var(--trigger-enable)',  { dashed: true }), 'Sets a variable, or fires while it is set'],
                [edgeSwatch('var(--trigger-disable)', { dashed: true }), 'Clears a variable, or fires while it is clear'],
                [loopSwatch('var(--trigger-disable)'), 'Trigger acting on itself']
            ]}
        ];
    }

    function build(){
        const body = bodyEl();
        if (!body || built) return;
        body.innerHTML = '';

        sections().forEach(function (section, i) {
            const group = document.createElement('details');
            group.className = 'legend-section';
            group.open = true;

            const title = document.createElement('summary');
            title.textContent = section.title;
            group.appendChild(title);

            section.rows.forEach(function (entry) {
                const row = document.createElement('div');
                row.className = 'legend-row';

                const swatch = document.createElement('span');
                swatch.className = 'legend-swatch';
                swatch.innerHTML = entry[0];

                const label = document.createElement('span');
                label.className = 'legend-label';
                label.innerHTML = entry[1];

                row.appendChild(swatch);
                row.appendChild(label);
                group.appendChild(row);
            });

            body.appendChild(group);
        });

        built = true;
    }

    // Placement
    function defaultPos(){
        const p = panel(), btn = button();
        if (!p || !btn) return { left: 8, top: 48 };
        const r = btn.getBoundingClientRect();
        const w = p.offsetWidth || 320;
        return {
            left: Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)),
            top:  r.bottom + 6
        };
    }

    function place(next, store){
        const p = panel();
        if (!p || p.hidden) return;

        const w = p.offsetWidth || 320;
        const left = pin(next.left, 8, Math.max(8, window.innerWidth - w - 8));
        const top  = pin(next.top,  8, Math.max(8, window.innerHeight - 60));

        p.style.left = left + 'px';
        p.style.top  = top + 'px';
        p.style.maxHeight = Math.max(160, window.innerHeight - top - 16) + 'px';

        pos = { left: left, top: top };
        if (store) remember({ legendPos: pos });
    }

    function reposition(){
        if (!pos) return;
        place(pos, false);
    }

    function reset(){
        place(defaultPos(), false);
        try { if (typeof clearLayout === 'function') clearLayout(['legendPos']); } catch (e) {}
    }

    // Opening and closing

    function open(){
        const p = panel(), btn = button();
        if (!p) return;
        build();
        p.hidden = false;
        const stored = saved().legendPos;
        place(stored && Number.isFinite(stored.left) && Number.isFinite(stored.top)
                ? stored
                : defaultPos(), false);
        if (btn){
            btn.classList.add('is-active');
            btn.setAttribute('aria-pressed', 'true');
            btn.setAttribute('aria-expanded', 'true');
            btn.setAttribute('title', 'Legend');
        }
        remember({ legendOpen: true });
    }

    function close(){
        const p = panel(), btn = button();
        if (!p) return;
        p.hidden = true;
        if (btn){
            btn.classList.remove('is-active');
            btn.setAttribute('aria-pressed', 'false');
            btn.setAttribute('aria-expanded', 'false');
            btn.setAttribute('title', 'Legend');
        }
        remember({ legendOpen: false });
    }

    function toggle(){
        const p = panel();
        if (!p) return;
        if (p.hidden) open(); else close();
    }

    // Dragging

    function startDrag(e){
        const p = panel();
        if (!p || e.button !== 0) return;
        if (e.target.closest && e.target.closest('.legend-close')) return;

        const r = p.getBoundingClientRect();
        drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
        p.classList.add('is-dragging');
        document.body.classList.add('dragging');
        e.preventDefault();
    }

    function moveDrag(e){
        if (!drag) return;
        place({ left: e.clientX - drag.dx, top: e.clientY - drag.dy }, false);
    }

    function endDrag(){
        if (!drag) return;
        drag = null;
        const p = panel();
        if (p) p.classList.remove('is-dragging');
        document.body.classList.remove('dragging');
        if (pos) remember({ legendPos: pos });
    }

    // Wiring

    function init(){
        const btn = button(), p = panel(), h = head();
        if (!btn || !p) return;

        btn.addEventListener('click', toggle);

        const closeBtn = el('legendClose');
        if (closeBtn) closeBtn.addEventListener('click', close);

        if (h){
            h.addEventListener('mousedown', startDrag);
            h.addEventListener('dblclick', reset);
        }
        document.addEventListener('mousemove', moveDrag);
        document.addEventListener('mouseup', endDrag);
        window.addEventListener('blur', endDrag);

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !p.hidden) close();
        });
        window.addEventListener('resize', reposition);

        if (saved().legendOpen === true) open(); else close();
    }

    return {
        init: init,
        open: open,
        close: close,
        toggle: toggle,
        reset: reset,
        isOpen: function () { const p = panel(); return !!p && !p.hidden; }
    };
})();

window.LegendPanel = LegendPanel;

if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', LegendPanel.init);
} else {
    LegendPanel.init();
}

function parseWarning(data){
    return (data || []).map(function(w){
        return escapeHtml(typeof w === 'string' ? w : (w && w.message) || '');
    }).join('<br>');
}

function parseText(data){
    // Store raw text for case sensitive lookups
    setMapText(data);
    config = parseINIString(data);
	
    // Nodes are treated as a map for easy access, will be converted to array during output
    var nodes = new Map();
    var edges = [];
    var warning = [];
    var unique_id = new Set();

    // Pre-processing
    disjointTrigger = {};
    triggerRef = {};

    // Initialize the disjoint set
    for(var item in config.Triggers){
        const arr = config.Triggers[item].split(',');
        if(arr[1] == '<none>'){
            disjointTrigger[item] = item;
        }else{
            disjointTrigger[item] = arr[1];
        }
        triggerRef[item] = [];
    }
    
    // Update the triggers reference using the disjoint set
    for(var item in config.Tags){
        const arr = config.Tags[item].split(',');
        const rep = findRep(arr[2]);
        if(triggerRef[rep] == undefined){
            warning.push(makeIssue(
                'orphan-tag',
                `Tag ${item} points at trigger ${arr[2]}, which does not exist.`,
                null,
                'That trigger is missing from [Triggers], so there is no node to jump to.'
            ));
        }else{
            triggerRef[rep].push(item);
        }
    }

    // Read trigger
    for(var item in config.Triggers){
        const arr = config.Triggers[item].split(',');
        var obj = {};

        // Trigger property
        obj.id = item;
        obj.label = arr[2];
        obj.house = arr[0];             
        obj.easy = parseInt(arr[4]);
        obj.normal = parseInt(arr[5]);
        obj.hard = parseInt(arr[6]);
        obj.disabled = parseInt(arr[3]);
        obj.neighbour = new Set();
        // Check if the trigger has any associated tags
        const rep = findRep(item);
        if(triggerRef[rep].length == 0){
            warning.push(makeIssue(
                'no-tags',
                `Trigger ${item} (${arr[2]}) has no tags, so it can never fire.`,
                null,
                'Untagged triggers are left out of the graph, so there is no node to jump to.'
            ));
            continue;
        }
        // Associated the persistence type with the first tag
        obj.tags = triggerRef[rep];
        obj.repeat = parseInt(config.Tags[obj.tags[0]].split(',')[0]);
        if(obj.repeat == 1){
            obj.label += ' <b>\u2609</b>'; // Persistence 1 - One Time AND
        }else if(obj.repeat >= 2){
            obj.label += ' <b>\u267E</b>'; // Persistence 2 - Repeating OR
        }
        obj.link = arr[1];
        if(obj.link.trim() != '<none>'){
            edges.push({from: obj.id, to: obj.link, arrows: "to;from", color: getTriggerColor('link')});
        }

        // Parse objects and events
        try{
            obj.events = parseEvents(config.Events[obj.id],obj.id);
            obj.actions = parseActions(config.Actions[obj.id],obj.id);
        }catch(error){
            warning.push(makeIssue(
                'parse-error',
                `Trigger ${item} (${arr[2]}) has malformed events or actions.`,
                item
            ));
            console.log(error);
        }

        // Customized nodes property
        obj.shape = "box";
        obj.mass = 2;
        if(obj.disabled){
            obj.color = {border:'#ff0000',highlight:{border:'#ff0000'}};
        }

        if(unique_id.has(item)){
            warning.push(makeIssue(
                'duplicate-id',
                `Trigger ID ${item} is declared more than once. Only the first one is drawn.`,
                item
            ));
        }else{
            nodes.set(obj.id,obj);
            unique_id.add(obj.id)
        }
    }

    for(var item in config.VariableNames){
        var temp = config.VariableNames[item].split(',');
        const initValue = temp[1];
        const varColor   = getVariableColor(initValue);
        nodes.set(
            'L'+item, 
            {
                id: 'L'+item,
                label: temp[0],
                initValue: initValue,
                shape:"diamond", 
                mass: 4,
                neighbour: new Set(),
                color: {
                    border: varColor,
                    highlight: { border: varColor },
                    hover:     { border: varColor }
                }
            }
        );
    }

    // Only link IDs that actually resolve to a node. An edge (arrow) can point at something that never made it into a node
    // Remember who pointed at the missing id, so the Issues panel can jump to the trigger at fault
    const danglingRefs = new Map();
    const noteDangling = (missing, other) => {
        if(!danglingRefs.has(missing)) danglingRefs.set(missing, new Set());
        if(nodes.get(other)) danglingRefs.get(missing).add(other);
    };
    for(var i=0;i<edges.length;i++){
        const from = nodes.get(edges[i].from);
        const to   = nodes.get(edges[i].to);
        if(!from) noteDangling(edges[i].from, edges[i].to);
        if(!to)   noteDangling(edges[i].to, edges[i].from);
        if(!from || !to) continue;
        from.neighbour.add(edges[i].to);
        to.neighbour.add(edges[i].from);
    }
    for(const [id, referrers] of danglingRefs){
        const refs   = Array.from(referrers);
        const target = refs.length ? refs[0] : null;
        const by = refs.length === 0 ? ''
                 : refs.length === 1 ? ` It is referenced by trigger ${refs[0]}.`
                 : ` It is referenced by trigger ${refs[0]} and ${refs.length - 1} other${refs.length === 2 ? '' : 's'}.`;
        if(/^L\d+$/.test(id)){
            warning.push(makeIssue(
                'undeclared-variable',
                `Local variable ${id.slice(1)} is used but never declared in [VariableNames].` + by,
                target,
                target ? '' : 'Nothing that survived parsing references it, so there is no node to jump to.'
            ));
        }else{
            warning.push(makeIssue(
                'dangling-ref',
                `${id} is referenced but is not a trigger in this map.` + by,
                target,
                target ? '' : 'The referencing trigger is not in the graph either.'
            ));
        }
    }
    nodes = Array.from(nodes.values());
    if(config.Triggers == undefined){
        warning.push(makeIssue(
            'no-triggers',
            'This map has no [Triggers] section, so there is nothing to graph.',
            null
        ));
    }
    result = {nodes, edges, warning};
    return result;
    
    // Disjoint set find representative for element
    function findRep(id){
        if(disjointTrigger[id]!=id){
            disjointTrigger[id] = disjointTrigger[disjointTrigger[id]];
            return findRep(disjointTrigger[id]);
        }else{
            return id;
        }
    }
	
    // Parse Actions
    function parseActions(str,parent_id){
        var arr = str.split(',');
        var actions = [];
        const n = arr[0];
        for(var i=1;i<arr.length;i+=8){
            var obj = {};
            obj.type = parseInt(arr[i]);
            obj.p = [];
            for(var j=1;j<8;j++){
                obj.p.push(arr[i+j]);
            }
            actions.push(obj);
            switch(obj.type){
                case 12:
                    edges.push({from: parent_id, to: obj.p[1], arrows: "to", color: getTriggerColor('destroy')});
                    break;
                case 22:
                    edges.push({from: parent_id, to: obj.p[1], arrows: "to", color: getTriggerColor('force')});
                    break;
                case 53:
                    edges.push({from: parent_id, to: obj.p[1], arrows: "to", color: getTriggerColor('enable')});
                    break;
                case 54:
                    edges.push({from: parent_id, to: obj.p[1], arrows: "to", color: getTriggerColor('disable')});
                    break;
                case 56:
                    edges.push({from: parent_id, to: 'L' + obj.p[1], arrows: "to", color: getTriggerColor('enable'), dashes: true});
                    break;
                case 57:
                    edges.push({from: parent_id, to: 'L' + obj.p[1], arrows: "to", color: getTriggerColor('disable'), dashes: true});
                    break;
                case 28:
                    edges.push({from: parent_id, to: 'G' + obj.p[1], arrows: "to", color: getTriggerColor('enable'), dashes: true});
                    addGV(obj.p[1]);
                    break;
                case 29:
                    edges.push({from: parent_id, to: 'G' + obj.p[1], arrows: "to", color: getTriggerColor('disable'), dashes: true});
                    addGV(obj.p[1]);
                    break;
                // Phobos: Edit Variable, Generate Random Number (p1 = variable, p4 = is global)
                case 501:
                case 502:
                    writeVar(parent_id, obj.p[1], obj.p[4]);
                    break;
                // Phobos: Print Variable Value (p1 = variable, p2 = is global)
                case 503:
                    readVar(parent_id, obj.p[1], obj.p[2]);
                    break;
                // Phobos: Binary Operation (p1 = target, p4 = target is global, p3 = operand, p5 = operand is global)
                case 504:
                    writeVar(parent_id, obj.p[1], obj.p[4]);
                    readVar(parent_id, obj.p[3], obj.p[5]);
                    break;
                // Phobos: Set Mission Timer Properties, modes 3/4 display a local/global variable (p3)
                case 513:
                    if(parseInt(obj.p[2]) == 3) readVar(parent_id, obj.p[3], 0);
                    if(parseInt(obj.p[2]) == 4) readVar(parent_id, obj.p[3], 1);
                    break;
            }
            // Break the loop before those can be parsed as different actions
            if(actions.length == n) break;
        }
        return actions;
    }

    // Parse Events
    function parseEvents(str,parent_id){
        var arr = str.split(',');
        var events = [];
        for(var i=1;i<arr.length;i+=3){
            var obj = {};
            obj.type = parseInt(arr[i]);
            flag = parseInt(arr[i+1]);
            
            if(flag == 2){
                obj.p = [arr[i+2],arr[i+3]];
                i++;
            }else{
                obj.p = [arr[i+2]];
            }
            switch(obj.type){
                // Local Variable: SET
                case 36:
                    edges.push({from: 'L' + obj.p[0], to: parent_id, arrows: "to", color: getTriggerColor('enable'), dashes: true});
                    break;
                // Local Variable: SET
                case 37:
                    edges.push({from: 'L' + obj.p[0], to: parent_id, arrows: "to", color: getTriggerColor('disable'), dashes: true});
                    break;
                // Global Variable: CLEAR
                case 27:
                    edges.push({from: 'G' + obj.p[0], to: parent_id, arrows: "to", color: getTriggerColor('enable'), dashes: true});
                    addGV(obj.p[0]);
                    break;
                // Global Variable: CLEAR
                case 28:
                    edges.push({from: 'G' + obj.p[0], to: parent_id, arrows: "to", color: getTriggerColor('disable'), dashes: true});
                    addGV(obj.p[0]);
                    break;
            }
            // Phobos variable comparisons 500-535: p0 is the compared variable, p1 a number or another variable
            if(obj.type >= 500 && obj.type <= 535){
                const block = Math.floor((obj.type - 500) / 12); // 0 number, 1 local variable, 2 global variable
                const isGlobal = ((obj.type - 500) % 12) >= 6;
                readVar(parent_id, obj.p[0], isGlobal);
                if(block == 1) readVar(parent_id, obj.p[1], false);
                if(block == 2) readVar(parent_id, obj.p[1], true);
            }
            events.push(obj);
        }
        return events;
    }

    // Phobos variable links, drawn like the vanilla Set links: a trigger changing a variable points at it,
    // a variable being compared or read points at the trigger that uses it
    function varId(num, isGlobal) {
        const g = (typeof isGlobal === 'boolean') ? isGlobal : parseInt(isGlobal) == 1;
        if (g) addGV(num);
        return (g ? 'G' : 'L') + num;
    }
    function writeVar(parent_id, num, isGlobal) {
        edges.push({from: parent_id, to: varId(num, isGlobal), arrows: "to", color: getTriggerColor('enable'), dashes: true});
    }
    function readVar(parent_id, num, isGlobal) {
        edges.push({from: varId(num, isGlobal), to: parent_id, arrows: "to", color: getTriggerColor('enable'), dashes: true});
    }

    // Global Variable helper function
    function addGV(num) {
        if (!unique_id.has('G' + num)) {
            const localColor = getTriggerColor('global');
            nodes.set(
                'G' + num,
                {
                    id: 'G' + num,
                    label: `Global Variable ${num}`,
                    shape: "triangle",
                    mass: 4,
                    neighbour: new Set(),
                    color: {
                        border: localColor,
                        highlight: { border: localColor }
                    }
                }
            );
            unique_id.add('G' + num);
        }
    }
}

// Convert base-26 alphabetic waypoint values to numbers
function wp(str){
    const alp = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var r = 0;
    for(var i=0;i<str.length;i++){
        
        r = r*26 + alp.indexOf(str[i]) + 1;
    }
    return (r - 1);
}

window.createWelcomeNetworkData = createWelcomeNetworkData;
window.getThemedNetworkOptions = getThemedNetworkOptions;

document.addEventListener('click', function(e){
  var link = e.target && e.target.classList && e.target.classList.contains('team-link') ? e.target : (e.target.closest ? e.target.closest('.team-link') : null);
  if (!link) return;
  var id = link.dataset ? link.dataset.teamId : link.getAttribute('data-team-id');
  if (id) showteamInfoRaw(id, e);
});
