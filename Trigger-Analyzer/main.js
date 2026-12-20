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

// =========================================================
//  House colors: a house's Color= looked up in colors.ini
// =========================================================
var HouseColors = (function () {
    let colors = null;     // lower-case name -> { name, label, rgb }
    let aliases = {};      // lower-case word -> color name

    // colors.ini: [Colors] holds ColorName=#RRGGBB ; comment, [Aliases] holds word=ColorName
    function parseColorsIni(text) {
        let section = '';
        text.split(/\r?\n/).forEach(line => {
            const clean = line.replace(/;.*$/, '').trim();
            if (!clean) return;
            const sec = /^\[([^\]]+)\]$/.exec(clean);
            if (sec) { section = sec[1].trim().toLowerCase(); return; }
            const eq = clean.indexOf('=');
            if (eq < 1) return;
            const key = clean.slice(0, eq).trim();
            const value = clean.slice(eq + 1).trim();
            if (section === 'colors') {
                const hex = /^#?([0-9a-f]{6})$/i.exec(value);
                if (hex) colors[key.toLowerCase()] = { name: key, label: key, rgb: '#' + hex[1].toLowerCase() };
                else console.log('colors.ini: ignoring ' + key + '=' + value + ' (expected #RRGGBB)');
            } else if (section === 'aliases') {
                aliases[key.toLowerCase()] = value;
            }
        });
    }

    fetch('./colors.ini')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(text => { colors = {}; parseColorsIni(text); })
        .catch(err => console.log('colors.ini did not load, houses keep the default text color.', err));

    // Exact name, then an approximation, then nothing (caller keeps the baseline color)
    function resolve(colorName) {
        if (!colors || !colorName) return null;
        const raw = String(colorName).trim();
        const key = raw.toLowerCase();
        if (colors[key]) return { ...colors[key], exact: true };

        // 1. Numbered variant of a known color: "Purple4" -> "Purple"
        const base = key.replace(/[\s_\-]*\d+$/, '');
        if (base !== key && colors[base]) return { ...colors[base], exact: false };

        // 2. Longest known color name inside the name: "MyDarkRed" -> "DarkRed"
        let best = null;
        Object.keys(colors).forEach(k => {
            if (k.length >= 3 && key.indexOf(k) > -1 && (!best || k.length > best.length)) best = k;
        });
        if (best) return { ...colors[best], exact: false };

        // 3. A plain color word: "Blue" -> NeonBlue
        const word = Object.keys(aliases).find(w => key.indexOf(w) > -1);
        if (word && colors[String(aliases[word]).toLowerCase()]) {
            return { ...colors[String(aliases[word]).toLowerCase()], exact: false };
        }
        return null;
    }

    // ---- Theme-aware shades ------------------------------------------------
    // A house color is drawn as two shades: one for the dark theme and one for the light theme.
    // Each keeps the original hue and is only made lighter (dark theme) or darker (light theme)
    // until it reaches a readable contrast against that theme's background.
    const MIN_CONTRAST = 4.5;   // WCAG AA for normal text
    const shadeCache = new Map();

    function hexToRgb(hex) {
        const n = parseInt(hex.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgbToHex(rgb) {
        return '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
    }
    function rgbToHsl([r, g, b]) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const l = (max + min) / 2;
        if (max === min) return [0, 0, l];
        const d = max - min;
        const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        let h;
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        return [h / 6, s, l];
    }
    function hslToRgb([h, s, l]) {
        if (s === 0) return [l * 255, l * 255, l * 255];
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        const f = t => {
            if (t < 0) t += 1; if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
    }
    function contrast(a, b) {
        const la = relativeLuminance(a), lb = relativeLuminance(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }
    function themeBackground(varName, fallback) {
        const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
        return /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
    }
    // Lighten (towards the light background's opposite) or darken a color until it reads well on bg
    function readableOn(hex, bg) {
        if (contrast(hex, bg) >= MIN_CONTRAST) return hex;
        const lighten = relativeLuminance(bg) < 0.5;
        const [h, s, l0] = rgbToHsl(hexToRgb(hex));
        let best = hex;
        for (let i = 1; i <= 50; i++) {
            const l = lighten ? l0 + (1 - l0) * i / 50 : l0 * (1 - i / 50);
            best = rgbToHex(hslToRgb([h, s, l]));
            if (contrast(best, bg) >= MIN_CONTRAST) break;
        }
        return best;
    }
    function shades(hex) {
        if (!shadeCache.has(hex)) {
            shadeCache.set(hex, {
                dark:  readableOn(hex, themeBackground('--bg-dark', '#212121')),
                light: readableOn(hex, themeBackground('--bg-light', '#f0f0f0'))
            });
        }
        return shadeCache.get(hex);
    }
    // Inline style carrying both shades; CSS picks the one for the active theme
    function shadeStyle(hex) {
        const sh = shades(hex);
        return `--house-color-dark:${sh.dark};--house-color-light:${sh.light}`;
    }

    function relativeLuminance(hex) {
        const n = parseInt(hex.slice(1), 16);
        const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }

    // The house section to read Color= from. Only houses listed under [Houses] count, not
    // [Countries]: first a house with exactly this name, then a house whose Country= is this name.
    function findHouse(name) {
        const list = getSection('Houses');
        if (!list) return null;
        const houses = list.entries
            .filter(e => /^\d+$/.test(e.key))
            .map(e => String(e.value).trim())
            .filter(Boolean);
        const key = name.toLowerCase();
        let match = houses.find(h => h.toLowerCase() === key);
        if (!match) {
            match = houses.find(h => {
                const sec = getSection(h);
                return sec && sec.obj && String(sec.obj.Country || '').trim().toLowerCase() === key;
            });
        }
        if (!match) return null;
        const sec = getSection(match);
        return sec ? { name: match, sec } : null;
    }

    // Color info for a house value (trigger owner, TeamType House=): { rgb, exact, style, adjusted, title }
    // when a color was found, otherwise { rgb: null, title } explaining why.
    function colorFor(house) {
        const name = String(house == null ? '' : house).trim();
        const found = name ? findHouse(name) : null;
        const sec = found && found.sec;
        const colorName = sec && sec.obj ? String(sec.obj.Color || '').trim() : '';
        const c = resolve(colorName);
        const via = found && found.name.toLowerCase() !== name.toLowerCase() ? ' (house ' + found.name + ')' : '';
        if (!c) {
            const why = !name ? 'No house set.'
                      : !found ? name + ' is not listed under [Houses], so its color is unknown.'
                      : !colorName ? 'House ' + found.name + ' has no Color= set.'
                      : 'Color=' + colorName + via + ' is not in colors.ini.';
            return { rgb: null, title: why };
        }
        const sh = shades(c.rgb);
        const adjusted = (sh.dark !== c.rgb || sh.light !== c.rgb)
            ? ` Shown as ${sh.dark} on the dark theme and ${sh.light} on the light theme for readability.` : '';
        return {
            rgb: c.rgb,
            exact: c.exact,
            style: shadeStyle(c.rgb),
            adjusted: adjusted,
            title: c.exact
                ? `Color=${colorName}${via} (${c.label}, ${c.rgb})`
                : `Color=${colorName}${via} is not in colors.ini; shown as the closest match, ${c.name} (${c.rgb})`
        };
    }

    // House name in the house's color
    function html(house) {
        const safe = escapeHtml(String(house == null ? '' : house).trim());
        const c = colorFor(house);
        if (!c.rgb) return `<span class="house-name" title="${escapeHtml(c.title)}">${safe}</span>`;
        return `<span class="house-name has-color" style="${c.style}" title="${escapeHtml(c.title + c.adjusted)}">`
             + `${safe}${c.exact ? '' : '<span class="house-approx">~</span>'}</span>`;
    }

    // Theme-aware style for a colors.ini color name (EVA voice sides): { rgb, style } or null
    function styleForColor(colorName) {
        const c = resolve(colorName);
        return c ? { rgb: c.rgb, style: shadeStyle(c.rgb) } : null;
    }

    return { resolve, colorFor, html, shades, styleForColor };
})();
window.HouseColors = HouseColors;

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

// TeamType VeteranLevel: number followed by the rank name, colored by rank
const VETERAN_LEVELS = { 1: 'Rookie', 2: 'Veteran', 3: 'Elite' };
function veteranHtml(v) {
  const s = String(v).trim();
  const name = VETERAN_LEVELS[parseInt(s, 10)];
  if (!name || !/^\d+$/.test(s)) return `<span>${escapeHtml(s)}</span>`;
  return `<span class="vet vet-${name.toLowerCase()}">${s} (${name})</span>`;
}

// =========================================================
//  Script actions (scripts.ini): names and descriptions for ScriptType lines
// =========================================================
var ScriptActions = (function () {
    let actions = null;          // id -> { name, ptype, desc }
    let targetTypes = {};        // Phobos target type# -> name
    // Value-name lists from scripts.ini, by ParamType
    const LIST_SECTIONS = {
        attacktargettypes: 1, unloadtypes: 4, facingtypes: 15,
        structurechoices: 16, talkbubbletypes: 18, missiontypes: 19
    };
    let valueLists = {};         // ParamType -> { value -> name }

    function parse(text) {
        actions = {};
        let section = '';
        text.split(/\r?\n/).forEach(line => {
            const t = line.trim();
            if (!t || t.charAt(0) === ';') return;
            const sec = /^\[([^\]]+)\]$/.exec(t);
            if (sec) { section = sec[1].trim().toLowerCase(); return; }
            const eq = t.indexOf('=');
            if (eq < 1) return;
            const key = t.slice(0, eq).trim();
            const value = t.slice(eq + 1).trim();
            if (section === 'scriptactions') {
                // Name,ParamType,0,1,Description (the description may contain commas)
                const parts = value.split(',');
                if (parts.length < 2) return;
                const name = parts[0].trim().replace(/^\d+\s+/, '');
                actions[key] = {
                    name: name,
                    ptype: parseInt(parts[1], 10) || 0,
                    desc: parts.slice(4).join(',').trim()
                };
            } else if (section === 'phobostargettypes') {
                targetTypes[key] = value;
            } else if (LIST_SECTIONS[section] != null) {
                const pt = LIST_SECTIONS[section];
                (valueLists[pt] = valueLists[pt] || {})[key] = value;
            }
        });
    }

    fetch('./scripts.ini')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(parse)
        .catch(err => console.log('scripts.ini did not load, ScriptType lines are shown raw.', err));

    // N-th entry of a numbered list section such as [ScriptTypes] or [TeamTypes]
    function listEntry(section, index) {
        const sec = getSection(section);
        if (!sec || !sec.obj) return null;
        const id = extractIdToken(sec.obj[String(index)]);
        return id || null;
    }
    function sectionName(id) {
        const sec = id ? getSection(id) : null;
        return sec && sec.obj && sec.obj.Name ? String(sec.obj.Name) : '';
    }
    function localName(index) {
        const sec = getSection('VariableNames');
        const v = sec && sec.obj ? sec.obj[String(index)] : null;
        return v ? String(v).split(',')[0] : '';
    }
    const withName = (label, name) => name ? `${label} (${name})` : label;

    // Readable text for a parameter value
    function describeParam(id, ptype, raw) {
        const value = String(raw == null ? '' : raw).trim();
        const n = parseInt(value, 10);
        if (!Number.isFinite(n)) return value;
        switch (ptype) {
            case 1: case 4: case 15: case 18: case 19: {
                // Number followed by its name from the matching scripts.ini list
                const name = (valueLists[ptype] || {})[String(n)];
                return name ? `${n} (${name})` : String(n);
            }
            case 2:  return String(n);   // waypoint, shown as the bare number
            case 3:  return 'Line ' + n;
            case 5:  return String(n);   // global variable number (the action name says which kind)
            case 14: return withName(String(n), localName(n));   // local variable number and name
            case 6: {
                const sid = listEntry('ScriptTypes', n);
                return withName('Script #' + n, sid ? sid + (sectionName(sid) ? ' ' + sectionName(sid) : '') : '');
            }
            case 7: {
                const tid = listEntry('TeamTypes', n);
                return withName('Team #' + n, tid ? tid + (sectionName(tid) ? ' ' + sectionName(tid) : '') : '');
            }
            case 100: return withName('Target type ' + n, targetTypes[String(n)]);
            case 101: return 'AITargetTypes #' + n;
            case 110: {
                // Phobos 18000-18071: low 16 bits = variable, high 16 bits = value or source variable
                const block = Math.floor((id - 18000) / 24);
                const global = ((id - 18000) % 24) >= 12;
                const varIndex = n & 0xFFFF;
                let high = (n >>> 16) & 0xFFFF;
                if (high > 32767) high -= 65536;
                const target = global ? String(varIndex) : withName(String(varIndex), localName(varIndex));
                const source = block === 0 ? 'value ' + high
                             : block === 1 ? 'from ' + withName(String(high), localName(high))
                             : 'from ' + high;
                return target + ', ' + source;
            }
            case 16: {
                // Building index (low 16 bits) + target choice (high 16 bits)
                const pick = (valueLists[16] || {})[String((n >>> 16) & 0xFFFF)];
                return 'Building #' + (n & 0xFFFF) + (pick ? ' (' + pick + ')' : '');
            }
            case 22: return n === 0 ? '' : String(n);
            default: return String(n);
        }
    }

    // One ScriptType line "action,argument" -> { name, param, title, known }
    function describe(lineValue) {
        const parts = String(lineValue).split(',');
        const id = parseInt(parts[0], 10);
        const arg = parts.slice(1).join(',');
        const a = actions ? actions[String(id)] : null;
        if (!a) {
            return {
                id, known: false,
                name: actions ? 'Unknown action ' + id : 'Action ' + id,
                param: arg.trim(),
                title: actions ? 'Action ' + id + ' is not in scripts.ini.' : 'scripts.ini did not load.'
            };
        }
        return { id, known: true, name: a.name, param: describeParam(id, a.ptype, arg), title: id + ': ' + a.desc + '\nRaw: ' + lineValue };
    }

    return { describe, isLoaded: () => !!actions };
})();
window.ScriptActions = ScriptActions;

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
  // ScriptType column: each numbered line as "action name  parameter", long description on hover
  function renderScriptColumn(id, entries) {
    const safe = Array.isArray(entries) ? entries : [];
    const lines = safe.filter(e => /^\d+$/.test(e.key)).sort((a, b) => a.key - b.key);
    const other = safe.filter(e => !/^\d+$/.test(e.key));
    const idLabel = id ? `[${escapeHtml(id)}]` : `(not set)`;
    const rows = lines.map(e => {
      const d = ScriptActions.describe(e.value);
      return `
        <div class="script-line${d.known ? '' : ' is-unknown'}" title="${escapeHtml(d.title)}">
          <span class="script-no">${Number(e.key) + 1}</span>
          <span class="script-name">${escapeHtml(d.name)}</span>
          <span class="script-param">${escapeHtml(d.param)}</span>
        </div>`;
    }).join('');
    const head = other.map(e => `
        <div style="display:flex; justify-content:space-between; gap:8px;">
          <span>${escapeHtml(e.key)}</span><span>${escapeHtml(e.value)}</span>
        </div>`).join('');
    return `
      <div style="
        flex:1 1 320px; min-width:280px; display:flex; flex-direction:column;
        border-right:1px solid var(--input-border-dark);
      ">
        <div style="padding:6px 10px; font-weight:600; letter-spacing:.4px;
                    border-bottom:1px solid var(--input-border-dark);">
          ScriptType
        </div>
        <div style="padding:6px 10px; font-family:var(--mono, 'Inter', sans-serif); font-size:10px;
                    font-weight:600; border-bottom:1px solid var(--input-border-dark);">
          ${idLabel}
        </div>
        <div style="flex:1; overflow:auto; padding:8px;
                    font-family:var(--mono, 'Inter', sans-serif); font-size:12px; line-height:1.35;">
          ${head}
          ${rows ? '<div class="script-lines">' + rows + '</div>' : '<div style="opacity:.6;font-style:italic;">No script lines</div>'}
        </div>
      </div>
    `;
  }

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
              const shown = /^house$/i.test(e.key) ? HouseColors.html(e.value)
                          : /^veteranlevel$/i.test(e.key) ? veteranHtml(e.value)
                          : colorizeVal(e.value);
              return `
            <div style="display:flex; justify-content:space-between; gap:8px;">
              <span>${e.key}</span><span>${shown}</span>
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
      ${bundle.script && bundle.script.entries.length
          ? renderScriptColumn(scriptId, bundle.script.entries)
          : renderPeekColumn("ScriptType", scriptId, scriptEntries)}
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
// A TeamType reference, drawn like the trigger chips: its Name= followed by the ID.
// Clicking it opens the team panel (handled by the document click listener at the end of this file).
function makeTeamIdSpan(id) {
  const clean = String(id).trim();
  const team = getSection(clean);
  const teamName = team && team.obj ? String(team.obj.Name || '').trim() : '';

  const span = document.createElement("span");
  span.className = "team-link ref-chip ref-team";
  span.dataset.teamId = clean;
  span.setAttribute('role', 'button');
  span.tabIndex = 0;
  span.title = team ? 'Show TeamType ' + clean : 'TeamType ' + clean + ' is not in this map';
  if (!team) span.classList.add('is-missing');

  // Drawn in the color of the team's House=, like house names
  if (team && team.obj) {
    const c = HouseColors.colorFor(team.obj.House);
    if (c.rgb) {
      span.classList.add('has-color');
      span.setAttribute('style', c.style);
    }
    span.title += ' (House: ' + (team.obj.House || 'not set') + '). ' + c.title + (c.adjusted || '');
  }

  const name = document.createElement('span');
  name.className = 'ref-name';
  name.textContent = teamName || clean;
  span.appendChild(name);
  if (teamName) {
    const idEl = document.createElement('span');
    idEl.className = 'ref-id';
    idEl.textContent = clean;
    span.appendChild(idEl);
  }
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

        const tail = document.createElement('span');
        tail.style.opacity = '.75';
        tail.innerHTML = `&nbsp;&rarr;&nbsp;Script ${g.scriptId}`
                       + `&nbsp;<span style="opacity:.7;">(step${steps.length > 1 ? 's' : ''} ${steps.join(', ')})</span>`;
        d.appendChild(tail);

        wrap.appendChild(d);
    });

    return wrap;
}

// Triggers on the other end of a variable's links. side 'from': triggers pointing at the variable
// (they change it); side 'to': triggers the variable points at (they check it).
function triggersLinkedToVariable(nodeId, side) {
    const ids = new Set();
    if (typeof edgesData === 'undefined' || !edgesData) return [];
    edgesData.forEach(e => {
        if (side === 'from' && e.to === nodeId) ids.add(e.from);
        if (side === 'to' && e.from === nodeId) ids.add(e.to);
    });
    return Array.from(ids).filter(id => { const n = getNode(id); return n && n.house != undefined; });
}

function makeTriggerRefSection(title, ids, emptyText) {
    const wrap = document.createElement('details');
    wrap.open = true;
    const summary = document.createElement('summary');
    summary.innerHTML = `${title}&nbsp;(${ids.length})`;
    wrap.appendChild(summary);
    if (!ids.length) {
        const d = document.createElement('div');
        d.className = 'listItem';
        d.innerHTML = `<span style="opacity:.6;font-style:italic;">${emptyText}</span>`;
        wrap.appendChild(d);
        return wrap;
    }
    ids.forEach(id => {
        const d = document.createElement('div');
        d.className = 'listItem';
        d.appendChild(makeRefChip(id));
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

    info.appendChild(makeTriggerRefSection('Changed by trigger(s)', triggersLinkedToVariable(raw.id, 'from'),
        'No trigger changes this variable.'));
    info.appendChild(makeTriggerRefSection('Checked by trigger(s)', triggersLinkedToVariable(raw.id, 'to'),
        'No trigger checks this variable.'));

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

function physicsWanted() {
    const t = document.getElementById('togglePhysics');
    return !!(t && t.checked);
}

function getThemedNetworkOptions() {
    const css = getComputedStyle(document.body);

    return {
        interaction: {
            navigationButtons: false,
            keyboard: false
        },
        // Positions come from the layout worker; physics then carries on live from there,
        // without vis's own blocking stabilization pass
        physics: {
            enabled: physicsWanted(),
            stabilization: false,
            barnesHut: {
                springConstant: 0.05,
                centralGravity: 0.4
            }
        },
        layout: {
            improvedLayout: false,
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

// vis-network rescales the view when its container changes size, so dragging a divider
// or resizing the window would zoom the graph. Undo that: keep the zoom level and the
// point at the centre of the view, so resizing only shows more or less of the graph.
function keepZoomOnResize(net) {
    if (!net || typeof net.on !== 'function') return;
    net.on('resize', function () {
        // Fires inside setSize before vis applies its own rescale, so this is still the old zoom
        const scale = net.getScale();
        Promise.resolve().then(function () {
            if (window.network !== net) return;
            net.moveTo({ position: net.getViewPosition(), scale: scale, animation: false });
        });
    });
}

// vis-network can end up running several render loops at once. When a camera animation is cut
// short by a new one (clicking another trigger while the graph is still zooming), it marks its
// pending animation frame as gone without cancelling it, and the new animation then schedules a
// second loop next to the first. Every quick click adds one more loop, so each frame is drawn
// several times over until the last animation ends and all the loops stop together.
// Keep track of the pending frame here instead, so only one loop ever runs.
function keepSingleRenderLoop(net) {
    const r = net && net.renderer;
    if (!r || r._singleLoop) return;
    if (typeof r._startRendering !== 'function' || typeof r._redraw !== 'function') return;
    let pending = 0;
    const step = function () {
        pending = 0;
        r.requestAnimationFrameRequestId = undefined;
        if (r.renderingActive !== true) return;
        r._startRendering();
        r._redraw();
    };
    r._startRendering = function () {
        if (r.renderingActive === true && !pending) {
            pending = window.requestAnimationFrame(step);
            r.requestAnimationFrameRequestId = pending;   // still cancelled by vis on destroy
        }
    };
    r._renderStep = step;
    r._singleLoop = true;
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
    keepZoomOnResize(window.network);
    keepSingleRenderLoop(window.network);
    window.network.fit();
}

window.createWelcomeNetworkData = createWelcomeNetworkData;
window.getWelcomeNetworkOptions = getWelcomeNetworkOptions;
window.renderWelcomeNetwork = renderWelcomeNetwork;

// =========================================================
//  Status bar: load state, progress, counts and issues
// =========================================================
var StatusBar = (function () {
    const el = (id) => document.getElementById(id);
    let msgTimer = null;

    function setState(text, kind) {
        const s = el('statusState');
        if (!s) return;
        s.textContent = text || '';
        s.classList.toggle('is-busy',  kind === 'busy');
        s.classList.toggle('is-error', kind === 'error');
    }

    // pct: 0-100 shows the bar, null hides it
    function setProgress(pct) {
        const bar = el('statusProgress');
        if (!bar) return;
        if (pct == null) { bar.hidden = true; return; }
        bar.hidden = false;
        bar.firstElementChild.style.width = Math.max(0, Math.min(100, pct)) + '%';
    }

    function setCounts(c) {
        const out = el('statusCounts');
        if (!out) return;
        if (!c) { out.textContent = ''; return; }
        const part = (n, word, shown) =>
            n + ' ' + word + (n === 1 ? '' : 's')
            + (shown != null && shown !== n ? ' (' + shown + ' shown)' : '');
        out.textContent = [
            part(c.triggers, 'trigger', c.triggersShown),
            part(c.variables, 'variable', c.variablesShown),
            part(c.links, 'link')
        ].join(' \u00b7 ');
    }

    // Short-lived note next to the counts. kind: 'warning' | 'error' | undefined
    function message(text, kind, ms) {
        const m = el('statusMessage');
        if (!m) return;
        clearTimeout(msgTimer);
        m.textContent = text || '';
        m.title = text || '';
        m.classList.toggle('is-warning', kind === 'warning');
        m.classList.toggle('is-error',   kind === 'error');
        if (text && ms) msgTimer = setTimeout(function () { message(''); }, ms);
    }

    // t: { errors, warnings, total } from IssuesPanel
    function setIssues(t, text) {
        const b = el('statusIssues');
        if (!b) return;
        b.hidden = !t || !t.total;
        if (b.hidden) return;
        b.textContent = '\u26A0 ' + text;
        b.classList.toggle('has-errors', t.errors > 0);
    }

    function init() {
        const b = el('statusIssues');
        if (b) b.addEventListener('click', function () {
            if (window.IssuesPanel) window.IssuesPanel.open();
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    return { setState, setProgress, setCounts, message, setIssues };
})();
window.StatusBar = StatusBar;

// Recount nodes after a load or a filter change
function updateStatusCounts() {
    if (typeof nodesData === 'undefined' || !nodesData || typeof raw === 'undefined' || !raw) {
        StatusBar.setCounts(null);
        return;
    }
    let triggers = 0, variables = 0, triggersShown = 0, variablesShown = 0;
    nodesData.forEach(function (n) { if (n.house != undefined) triggers++; else variables++; });
    if (typeof nodesView !== 'undefined' && nodesView) {
        nodesView.forEach(function (n) { if (n.house != undefined) triggersShown++; else variablesShown++; });
    }
    StatusBar.setCounts({
        triggers, variables, triggersShown, variablesShown,
        links: edgesData ? edgesData.length : 0
    });
}

const TREE_WARN_NODES = 300;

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
        if (typeof nodesView !== 'undefined' && nodesView) nodesView.refresh();
        updateStatusCounts();
    };
}

// Global physics
var pc = document.getElementById("togglePhysics");
pc.addEventListener("change", (e) =>{
    if (!window.network) return;
    network.setOptions({physics:{enabled:e.target.checked}});
    StatusBar.message(e.target.checked ? 'Physics on' : 'Physics off: the graph stays where it is', null, 3000);
});
var sb = document.getElementById('btnAbort');
sb.addEventListener("click",(e)=>{
    if (LayoutWorker.isRunning()) { LayoutWorker.stop(); return; }
    if (!window.network) return;
    network.stopSimulation();
    StatusBar.setProgress(null);
    if (typeof raw !== 'undefined' && raw) StatusBar.setState('Layout stopped');
    StatusBar.message('Layout stopped. Turn Physics off to keep nodes where they are.', null, 5000);
});
var tree = document.getElementById('toggleTree');
tree.addEventListener('change', (e) => {
    if (!window.network) return;
    if (e.target.checked) {
        document.getElementById('togglePhysics').checked = true;
        network.setOptions(getThemedTreeOptions());
    } else {
        // Back to the worker layout, with physics carrying on from there
        document.getElementById('togglePhysics').checked = true;
        network.setOptions(getThemedNetworkOptions());
        LayoutWorker.restorePositions();
    }
    network.fit();

    const count = (typeof nodesView !== 'undefined' && nodesView) ? nodesView.length : 0;
    if (e.target.checked && count > TREE_WARN_NODES) {
        StatusBar.message(`Tree layout on ${count} nodes can be slow. Press Stop if the page stops responding.`, 'warning', 10000);
    } else {
        StatusBar.message(e.target.checked ? 'Tree layout on' : 'Tree layout off', null, 3000);
    }
});

document.getElementById("btnCenterView").addEventListener("click", function () {
    if (window.network) network.fit();
});

// Trigger event and action definitions (triggers.ini, map editor format)
//   [EventsRA2]  ID=Name,P1,P2,TagNeeded,0,Description,1,1,ID
//   [ActionsRA2] ID=Name,P1,P2,P3,P4,P5,P6,UsesWaypoint,0,0,Description,1,1,ID
// Commas inside a name or description are written as %1.
function parseFadataIni(text){
    const out = { events: [], actions: [] };
    const fromIni = s => String(s == null ? '' : s).replace(/%1/g, ',');
    let section = '';
    text.split(/\r?\n/).forEach(function(line){
        const t = line.trim();
        if (!t || t.charAt(0) === ';') return;
        const sec = /^\[([^\]]+)\]$/.exec(t);
        if (sec) { section = sec[1].trim().toLowerCase(); return; }
        const eq = t.indexOf('=');
        if (eq < 1) return;
        const id = parseInt(t.slice(0, eq), 10);
        if (!Number.isFinite(id)) return;
        const f = t.slice(eq + 1).split(',');
        if (section === 'eventsra2') {
            out.events[id] = { name: fromIni(f[0]), description: fromIni(f[5]),
                               p: [1, 2, 3].map(i => parseInt(f[i], 10) || 0) };
        } else if (section === 'actionsra2') {
            out.actions[id] = { name: fromIni(f[0]), description: fromIni(f[10]),
                                p: [1, 2, 3, 4, 5, 6, 7].map(i => parseInt(f[i], 10) || 0) };
        }
    });
    return out;
}
fetch('./triggers.ini')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function(text){
        const data = parseFadataIni(text);
        events = data.events;
        actions = data.actions;
    })
    .catch(err => console.log('triggers.ini did not load, events and actions are shown by number only.', err));
var events = [];
var actions = [];

function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, function(c){
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
}

function destroyNetwork(){
    if(typeof LayoutWorker !== 'undefined') LayoutWorker.cancel();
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
    var nameEl = document.getElementById('mapFileName');
    if(nameEl){
        nameEl.textContent = file.name;
        nameEl.title = file.name;
        nameEl.classList.add('is-loaded');
    }
    StatusBar.message('');
    StatusBar.setCounts(null);
    StatusBar.setState('Reading ' + file.name + '\u2026', 'busy');

    reader.onerror = function(error){
        console.log(error);
        IssuesPanel.clear();
        info.innerHTML = "<div class='yellow'>Could not read that file.</div>";
        StatusBar.setState('Could not read ' + file.name, 'error');
        StatusBar.setProgress(null);
        resetMapFileInput();
    };

    reader.onload = function(e){
        document.getElementById('searchMenu').value = '';
        info.innerHTML = 'Loading map\u2026';
        StatusBar.setState('Parsing ' + file.name + '\u2026', 'busy');
        IssuesPanel.clear();

        var stage = 'parse';
        try{
            destroyNetwork();
            LoadTimer.start(file.name);
            raw = parseText(e.target.result);
            LoadTimer.mark('parse');
            stage = 'graph';
            generateNetwork(raw);
        }catch(error){
            console.log(error);
            raw = undefined;
            IssuesPanel.clear();
            StatusBar.setProgress(null);
            StatusBar.setCounts(null);
            StatusBar.setState(stage === 'parse'
                ? 'Could not parse ' + file.name
                : 'Could not draw the graph for ' + file.name, 'error');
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

// =========================================================
//  Trigger / variable list: sections, flags, selection, search
// =========================================================
var TriggerList = (function(){
    const SECTIONS = [
        { key: 'triggers', title: 'Triggers' },
        { key: 'locals',   title: 'Local variables' },
        { key: 'globals',  title: 'Global variables' }
    ];

    let sections = {};          // key -> { details, countEl, rows: [], total }
    let selectedId = null;
    let searchTimer = null;
    let applyingSearch = false;
    let filterKey = '';         // '' or 'e:61' / 'a:114': only triggers using that event or action

    const listEl = () => document.getElementById('triggerList');
    const searchEl = () => document.getElementById('searchMenu');
    const filterEl = () => document.getElementById('listFilterSelect');
    const isFiltering = () => !!filterKey || !!(searchEl() && searchEl().value.trim());

    function savedOpen(){
        try { return (typeof readLayout === 'function' && readLayout().listOpen) || {}; }
        catch (e) { return {}; }
    }
    function saveOpen(key, open){
        if (applyingSearch || isFiltering()) return;   // search and the filter open/close sections on their own
        const state = savedOpen();
        state[key] = open;
        try { if (typeof writeLayout === 'function') writeLayout({ listOpen: state }); } catch (e) {}
    }

    function sectionOf(node){
        if (node.house != undefined) return 'triggers';
        return String(node.id).charAt(0) === 'G' ? 'globals' : 'locals';
    }

    function flag(cls, title){
        const el = document.createElement('span');
        el.className = cls;
        el.title = title;
        return el;
    }

    function makeRow(node, key){
        const row = document.createElement('div');
        row.className = 'listItem list-row';
        row.dataset.id = node.id;

        const name = document.createElement('span');
        name.className = 'row-name';
        name.innerHTML = node.label;   // labels carry the persistence glyph markup
        row.appendChild(name);

        if (key === 'triggers'){
            row.title = 'Trigger ID: ' + node.id;
            const flags = document.createElement('span');
            flags.className = 'row-flags';
            flags.appendChild(flag('diff-dot diff-easy'   + (node.easy   ? ' is-on' : ''), 'Easy: '   + (node.easy   ? 'on' : 'off')));
            flags.appendChild(flag('diff-dot diff-normal' + (node.normal ? ' is-on' : ''), 'Normal: ' + (node.normal ? 'on' : 'off')));
            flags.appendChild(flag('diff-dot diff-hard'   + (node.hard   ? ' is-on' : ''), 'Hard: '   + (node.hard   ? 'on' : 'off')));
            flags.appendChild(flag('state-square ' + (node.disabled ? 'is-disabled' : 'is-enabled'),
                node.disabled ? 'Disabled by default' : 'Enabled by default'));
            row.appendChild(flags);
        }else{
            const num = String(node.id).slice(1);
            row.title = (key === 'globals' ? 'Global' : 'Local') + ' variable ' + num;
            const idEl = document.createElement('span');
            idEl.className = 'row-id';
            idEl.textContent = num;
            row.appendChild(idEl);
        }
        row._search = (plainLabel(node.label) + ' ' + node.id + ' ' + String(node.id).slice(1)).toLowerCase();
        row._uses = new Set();
        (node.events  || []).forEach(ev => { if (Number.isFinite(ev.type)) row._uses.add('e:' + ev.type); });
        (node.actions || []).forEach(ac => { if (Number.isFinite(ac.type)) row._uses.add('a:' + ac.type); });
        return row;
    }

    function build(nodes){
        const list = listEl();
        if (!list) return;
        list.innerHTML = '';
        sections = {};
        selectedId = null;

        const buckets = { triggers: [], locals: [], globals: [] };
        nodes.forEach(n => buckets[sectionOf(n)].push(n));
        const byNumber = (a, b) => parseInt(String(a.id).slice(1)) - parseInt(String(b.id).slice(1));
        buckets.locals.sort(byNumber);
        buckets.globals.sort(byNumber);

        const open = savedOpen();
        SECTIONS.forEach(sec => {
            const items = buckets[sec.key];
            const details = document.createElement('details');
            details.className = 'list-section';
            details.dataset.section = sec.key;
            details.open = open[sec.key] !== false;

            const summary = document.createElement('summary');
            summary.appendChild(document.createTextNode(sec.title + ' '));
            const countEl = document.createElement('span');
            countEl.className = 'list-count';
            summary.appendChild(countEl);
            details.appendChild(summary);

            const body = document.createElement('div');
            body.className = 'list-rows';
            const rows = items.map(n => makeRow(n, sec.key));
            if (!rows.length){
                const empty = document.createElement('div');
                empty.className = 'list-placeholder';
                empty.textContent = 'None in this map.';
                body.appendChild(empty);
            }
            rows.forEach(r => body.appendChild(r));
            details.appendChild(body);
            details.addEventListener('toggle', () => saveOpen(sec.key, details.open));
            list.appendChild(details);

            sections[sec.key] = { details, countEl, rows, total: rows.length };
            countEl.textContent = '(' + rows.length + ')';
        });

        buildFilter(sections.triggers ? sections.triggers.rows : []);
        const q = searchEl() ? searchEl().value : '';
        if (q.trim()) search(q);
    }

    // ---- Event/action filter ----
    function defName(kind, type){
        const defs = kind === 'e' ? (typeof events !== 'undefined' ? events : null)
                                  : (typeof actions !== 'undefined' ? actions : null);
        const d = defs && defs[type];
        const name = d && d.name ? String(d.name).replace(/[\s\-\u2013:]+$/, '') : '';   // names like 'Elapsed Time -' lose the trailing dash
        return name || (kind === 'e' ? 'Unknown event' : 'Unknown action');
    }
    function filterLabel(key){
        const kind = key.charAt(0), type = parseInt(key.slice(2), 10);
        return (kind === 'e' ? 'Event ' : 'Action ') + type + ' (' + defName(kind, type) + ')';
    }

    // Lists only the events and actions used by this map's triggers, by number, with how many triggers use each
    function buildFilter(rows){
        const sel = filterEl();
        filterKey = '';
        if (!sel) return;
        sel.innerHTML = '';
        sel.classList.remove('is-active');
        const all = document.createElement('option');
        all.value = '';
        all.textContent = 'Filter triggers by events and actions. Right click to clear the box';
        sel.appendChild(all);

        const counts = new Map();
        rows.forEach(r => r._uses.forEach(k => counts.set(k, (counts.get(k) || 0) + 1)));
        [['e', 'Events'], ['a', 'Actions']].forEach(([kind, title]) => {
            const keys = Array.from(counts.keys()).filter(k => k.charAt(0) === kind)
                .sort((a, b) => parseInt(a.slice(2), 10) - parseInt(b.slice(2), 10));
            if (!keys.length) return;
            const group = document.createElement('optgroup');
            group.label = title + ' used in this map (' + keys.length + ')';
            keys.forEach(k => {
                const type = parseInt(k.slice(2), 10);
                const n = counts.get(k);
                const opt = document.createElement('option');
                opt.value = k;
                opt.textContent = type + ' \u2013 ' + defName(kind, type) + '  (' + n + ' trigger' + (n === 1 ? '' : 's') + ')';
                group.appendChild(opt);
            });
            sel.appendChild(group);
        });
        sel.value = '';
        sel.disabled = counts.size === 0;
    }

    function setFilter(key){
        const sel = filterEl();
        filterKey = key || '';
        if (sel){
            sel.value = filterKey;
            sel.classList.toggle('is-active', !!filterKey);
        }
        search(searchEl() ? searchEl().value : '');
    }

    function markSelected(id){
        const list = listEl();
        if (!list) return;
        const prev = list.querySelector('.list-row.is-selected');
        if (prev) prev.classList.remove('is-selected');
        selectedId = id == null ? null : String(id);
        if (selectedId == null) return;
        const row = list.querySelector('.list-row[data-id="' + CSS.escape(selectedId) + '"]');
        if (!row) return;
        row.classList.add('is-selected');
        const details = row.closest('details');
        if (details && !details.open){
            applyingSearch = true;
            details.open = true;
            setTimeout(() => { applyingSearch = false; }, 0);
        }
        if (row.style.display !== 'none') row.scrollIntoView({ block: 'nearest' });
    }

    function search(value){
        const q = String(value || '').trim().toLowerCase();
        const filtering = !!q || !!filterKey;
        applyingSearch = true;
        const open = savedOpen();
        Object.keys(sections).forEach(key => {
            const sec = sections[key];
            let shown = 0;
            sec.rows.forEach(r => {
                // Variables use no events or actions, so the filter hides them
                const hit = (!q || r._search.indexOf(q) > -1) && (!filterKey || r._uses.has(filterKey));
                r.style.display = hit ? '' : 'none';
                if (hit) shown++;
            });
            sec.countEl.textContent = filtering ? '(' + shown + ' of ' + sec.total + ')' : '(' + sec.total + ')';
            sec.details.open = filtering ? shown > 0 : open[key] !== false;
        });
        setTimeout(() => { applyingSearch = false; }, 0);
        if (window.StatusBar){
            if (filtering){
                let hits = 0; Object.keys(sections).forEach(k => sections[k].rows.forEach(r => { if (r.style.display !== 'none') hits++; }));
                let msg;
                if (filterKey){
                    msg = hits + ' trigger' + (hits === 1 ? '' : 's') + ' use' + (hits === 1 ? 's ' : ' ') + filterLabel(filterKey);
                    if (q) msg += ' and match "' + value.trim() + '"';
                }else{
                    msg = hits + ' match' + (hits === 1 ? '' : 'es') + ' for "' + value.trim() + '"';
                }
                StatusBar.message(msg, hits ? null : 'warning');
            }else{
                StatusBar.message('');
            }
        }
    }

    function init(){
        const list = listEl();
        if (list) list.addEventListener('click', function(e){
            const row = e.target.closest && e.target.closest('.list-row');
            if (row) selectNodeById(row.dataset.id);
        });
        const box = searchEl();
        if (box){
            box.addEventListener('input', function(){
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => search(box.value), 120);
            });
            box.addEventListener('keydown', function(e){
                if (e.key === 'Escape' && box.value){ box.value = ''; search(''); }
            });
            // Right-click clears the text and never opens the browser's context menu
            box.addEventListener('contextmenu', function(e){
                e.preventDefault();
                if (!box.value) return;
                clearTimeout(searchTimer);
                box.value = '';
                search('');
                box.focus();
            });
        }
        const sel = filterEl();
        if (sel){
            sel.addEventListener('change', () => setFilter(sel.value));
            sel.addEventListener('keydown', function(e){
                if (e.key === 'Escape' && filterKey){ e.preventDefault(); setFilter(''); }
            });
            // Right-click resets the filter, like the search box
            sel.addEventListener('contextmenu', function(e){
                e.preventDefault();
                if (filterKey) setFilter('');
            });
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    return { build, markSelected, search, setFilter };
})();
window.TriggerList = TriggerList;

// Kept for compatibility with any old inline handler
function searchFilterFunc(){
    TriggerList.search(document.getElementById('searchMenu').value);
}

// =========================================================
//  Clickable references and selection history
// =========================================================

function getNode(id){
    return (typeof nodesData !== 'undefined' && nodesData) ? nodesData.get(String(id)) : null;
}

// Node labels can carry markup (persistence glyphs), so read them as plain text
function plainLabel(label){
    var tmp = document.createElement('div');
    tmp.innerHTML = String(label == null ? '' : label);
    return tmp.textContent.trim();
}

function nodeKind(node){
    if (!node) return '';
    if (node.house != undefined) return 'trigger';
    return String(node.id).charAt(0) === 'G' ? 'global' : 'local';
}

const KIND_NAMES = { trigger: 'Trigger', local: 'Local variable', global: 'Global variable' };

// A clickable chip naming a trigger or variable. Falls back to plain text when the id has no node.
function makeRefChip(id, fallbackText){
    var node = getNode(id);
    if (!node){
        var plain = document.createElement('span');
        plain.textContent = fallbackText != null ? fallbackText : id;
        return plain;
    }
    var kind = nodeKind(node);
    var shownId = kind === 'trigger' ? node.id : String(node.id).slice(1);
    var chip = document.createElement('span');
    chip.className = 'ref-chip ref-' + kind;
    chip.dataset.ref = node.id;
    chip.setAttribute('role', 'button');
    chip.tabIndex = 0;
    chip.title = 'Go to ' + KIND_NAMES[kind].toLowerCase() + ' ' + shownId;

    var name = document.createElement('span');
    name.className = 'ref-name';
    name.textContent = plainLabel(node.label) || shownId;
    var idEl = document.createElement('span');
    idEl.className = 'ref-id';
    idEl.textContent = shownId;
    chip.appendChild(name);
    chip.appendChild(idEl);
    return chip;
}

// Which displayed parameters point at variables, by event/action type.
// Returns { paramIndex: nodeId }. Trigger IDs are matched against the node list instead.
function varId(num, isGlobal){
    var g = (typeof isGlobal === 'boolean') ? isGlobal : parseInt(isGlobal) == 1;
    return (g ? 'G' : 'L') + String(num).trim();
}
function eventVarRefs(type, p){
    var out = {};
    if (type == 36 || type == 37) out[0] = varId(p[0], false);
    if (type == 27 || type == 28) out[0] = varId(p[0], true);
    if (type >= 500 && type <= 535){
        var block = Math.floor((type - 500) / 12);
        out[0] = varId(p[0], ((type - 500) % 12) >= 6);
        if (block == 1) out[1] = varId(p[1], false);
        if (block == 2) out[1] = varId(p[1], true);
    }
    return out;
}
function actionVarRefs(type, p){
    var out = {};
    switch (Number(type)){
        case 56: case 57: out[1] = varId(p[1], false); break;
        case 28: case 29: out[1] = varId(p[1], true); break;
        case 501: case 502: out[1] = varId(p[1], p[4]); break;
        case 503: out[1] = varId(p[1], p[2]); break;
        case 504: out[1] = varId(p[1], p[4]); out[3] = varId(p[3], p[5]); break;
        case 513:
            if (parseInt(p[2]) == 3) out[3] = varId(p[3], false);
            if (parseInt(p[2]) == 4) out[3] = varId(p[3], true);
            break;
    }
    return out;
}

// A parameter value as a chip when it names a trigger or variable, otherwise as text
// triggers.ini [ParamTypes] code for a TeamType parameter
const TEAM_PARAM_TYPE = 7;

function makeParamNode(value, refId){
    var v = String(value == null ? '' : value).trim();
    if (refId && getNode(refId)) return makeRefChip(refId, v);
    var asTrigger = getNode(v);
    if (asTrigger && asTrigger.house != undefined) return makeRefChip(v, v);
    return document.createTextNode(v);
}

var SelectionHistory = (function(){
    var stack = [];
    var index = -1;
    var onCurrent = false;   // false while the info panel shows something that is not stack[index]
    const MAX = 200;

    function push(id){
        if (onCurrent && stack[index] === id) return;
        stack = stack.slice(0, index + 1);
        stack.push(id);
        if (stack.length > MAX) stack.shift();
        index = stack.length - 1;
        onCurrent = true;
    }
    function canBack(){ return index > 0 || (!onCurrent && index >= 0); }
    function canForward(){ return index < stack.length - 1; }
    function back(){
        if (!canBack()) return;
        if (onCurrent) index--;
        selectNodeById(stack[index], { push: false });
    }
    function forward(){
        if (!canForward()) return;
        index++;
        selectNodeById(stack[index], { push: false });
    }
    function left(){ onCurrent = false; }
    function arrived(){ onCurrent = true; }
    function reset(){ stack = []; index = -1; onCurrent = false; }
    function previousLabel(){
        var id = onCurrent ? stack[index - 1] : stack[index];
        var n = getNode(id);
        return n ? plainLabel(n.label) : '';
    }
    function nextLabel(){
        var n = getNode(stack[index + 1]);
        return n ? plainLabel(n.label) : '';
    }
    return { push, back, forward, left, arrived, reset, canBack, canForward, previousLabel, nextLabel };
})();

// Show a trigger or variable in the info panel, and select it in the graph when it is visible.
// opts.push: add to history (default true). opts.focus: move the camera to it (default true).
function selectNodeById(id, opts){
    opts = opts || {};
    var node = getNode(id);
    if (!node) return;
    if (opts.push === false) SelectionHistory.arrived(); else SelectionHistory.push(node.id);
    displayInfo(node);

    var visible = typeof nodesView !== 'undefined' && nodesView && nodesView.get(node.id);
    if (!window.network) return;
    if (visible){
        if (opts.focus !== false) network.focus(node.id, focusOptions);
        network.setSelection({ nodes: [node.id] });
        NeighborhoodFocus.apply();
    }else{
        network.unselectAll();
        NeighborhoodFocus.apply();
        StatusBar.message('This one is hidden by the difficulty filter, so it is not selected in the graph.', 'warning', 5000);
    }
}

function makeInfoNav(node){
    var nav = document.createElement('div');
    nav.className = 'info-nav';

    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'info-nav-btn';
    back.dataset.nav = 'back';
    back.innerHTML = '&larr; Back';
    back.disabled = !SelectionHistory.canBack();
    back.title = back.disabled ? 'Nothing to go back to'
        : 'Back to ' + SelectionHistory.previousLabel() + ' (Alt+Left)';

    var fwd = document.createElement('button');
    fwd.type = 'button';
    fwd.className = 'info-nav-btn';
    fwd.dataset.nav = 'forward';
    fwd.innerHTML = 'Forward &rarr;';
    fwd.disabled = !SelectionHistory.canForward();
    fwd.title = fwd.disabled ? 'Nothing to go forward to'
        : 'Forward to ' + SelectionHistory.nextLabel() + ' (Alt+Right)';

    nav.appendChild(back);
    nav.appendChild(fwd);
    if (node){
        var kind = document.createElement('span');
        kind.className = 'info-nav-kind';
        kind.textContent = KIND_NAMES[nodeKind(node)] || '';
        nav.appendChild(kind);
    }
    return nav;
}

(function wireReferences(){
    function init(){
        var info = document.getElementById('info');
        if (!info) return;
        info.addEventListener('click', function(e){
            var t = e.target.closest ? e.target : null;
            if (!t) return;
            var chip = t.closest('[data-ref]');
            if (chip){ selectNodeById(chip.dataset.ref); return; }
            var nav = t.closest('[data-nav]');
            if (nav && !nav.disabled){
                if (nav.dataset.nav === 'back') SelectionHistory.back(); else SelectionHistory.forward();
            }
        });
        info.addEventListener('keydown', function(e){
            var team = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.team-link');
            if (team){ e.preventDefault(); showteamInfoRaw(team.dataset.teamId, e); return; }
            if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-ref]')){
                e.preventDefault();
                selectNodeById(e.target.closest('[data-ref]').dataset.ref);
            }
        });
        // Alt+Left / Alt+Right, and the mouse's back / forward buttons
        document.addEventListener('keydown', function(e){
            if (!e.altKey || e.ctrlKey || e.metaKey) return;
            if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
            if (e.key === 'ArrowLeft'){ e.preventDefault(); SelectionHistory.back(); }
            if (e.key === 'ArrowRight'){ e.preventDefault(); SelectionHistory.forward(); }
        });
        document.addEventListener('mouseup', function(e){
            if (e.button === 3){ e.preventDefault(); SelectionHistory.back(); }
            if (e.button === 4){ e.preventDefault(); SelectionHistory.forward(); }
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

function displayInfo(raw){
    var info = document.getElementById('info');
    while(info.hasChildNodes()){
        info.removeChild(info.childNodes[0]);
    }
    if(typeof(raw)=='string'){
        SelectionHistory.left();
        TriggerList.markSelected(null);
        info.innerHTML = raw;
        if (SelectionHistory.canBack()) info.insertBefore(makeInfoNav(null), info.firstChild);
        return;
    }
    info.appendChild(makeInfoNav(raw));
    TriggerList.markSelected(raw.id);

    // Triggers
    if(raw.house){
        const evDef = function(t){
            return (typeof events !== 'undefined' && events && events[t]) ? events[t] : {
                name: 'Unknown event ' + t,
                description: 'Not present in triggers.ini',
                p: [0, 0]
            };
        };
        const acDef = function(t){
            return (typeof actions !== 'undefined' && actions && actions[t]) ? actions[t] : {
                name: 'Unknown action ' + t,
                description: 'Not present in triggers.ini',
                p: [0, 0, 0, 0, 0, 0, 0]
            };
        };

        // Warn if triggers.ini is missing
        if (typeof events === 'undefined' || !events || events.length === 0) {
            var warn = document.createElement('div');
            warn.className = 'listItem';
            warn.innerHTML = "<span class='yellow'>triggers.ini did not load, so event and "
                           + "action names are unavailable. Serve the page over http rather "
                           + "than opening the file directly, and check that triggers.ini sits "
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
            <div class='listItem'>House: ${HouseColors.html(raw.house)}</div> 
            <div class='listItem'>Repeat: ${raw.repeat} (${repeatType})</div>
            <div class='listItem'>Tags: ${tags} </div>`
        var linkRow = null;
        if(raw.link.trim() != '<none>'){
            linkRow = document.createElement('div');
            linkRow.className = 'listItem';
            linkRow.appendChild(document.createTextNode('Link Trigger: '));
            linkRow.appendChild(makeParamNode(raw.link.trim()));
        }
        var easy = raw.easy?'green':'red';
        var normal = raw.normal?'green':'red';
        var hard = raw.hard?'green':'red';
        var disabled = raw.disabled?'red':'green';
        d1.innerHTML += `<div class='listItem'>Difficulty: <span class='${easy}' style='margin-right:.4em'>Easy</span> <span class='${normal}' style='margin-right:.4em'>Normal</span> <span class='${hard}'>Hard</span></div>`;
        d1.innerHTML += `<div class='listItem'>Disabled:&nbsp;<span class='${disabled}'>${raw.disabled?"True":"False"}</span></div>`;
        if (linkRow) d1.insertBefore(linkRow, d1.children[3] || null);   // after Tags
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
            var ev = raw.events[i];
            var d = document.createElement('div');
            d.className = 'listItem';
            d.title = `${t}: ${def.description}`;
            var evLabel = document.createElement('span');
            setLabelWithSetClear(evLabel, `${i}: ${def.name}`, [36, 37].includes(Number(t)));
            d.appendChild(evLabel);
            // Which values to show: both when the type uses P1, otherwise only the meaningful one
            var shown;
            var knownDef = typeof events !== 'undefined' && events && events[t];
            if(def.p[0] > 0) shown = [0, 1];
            else if(knownDef && !def.p.some(x => x > 0)) {
                // No parameter at all (e.g. 0 -No Event-, Spied upon); flag any non-zero leftover value
                shown = [];
                var stray = (ev.p || []).filter(v => String(v).trim() !== '' && Number(v) !== 0);
                if(stray.length){
                    var bad = document.createElement('span');
                    bad.className = 'param-stray';
                    bad.textContent = stray.join(', ') + ' (should be 0)';
                    bad.title = 'This event takes no parameter, so the game ignores this value.';
                    d.appendChild(document.createTextNode(' '));
                    d.appendChild(bad);
                }
            }
            else if(ev.p.length > 1) shown = [1];   // Two-value event whose first value is unused (e.g. Phobos 606)
            else shown = [0];
            var evRefs = eventVarRefs(t, ev.p);
            if(Number(t) === 61){
                // 61 TechType does not exist: only the TechType (second value) matters, the number is unused
                evLabel.textContent = i + ': Techtype ';
                d.appendChild(makeTechTypeNode(ev.p.length > 1 ? ev.p[1] : ev.p[0]));
                d.appendChild(document.createTextNode(" doesn't exist"));
                d2.appendChild(d);
                continue;
            }
            if((Number(t) === 82 || Number(t) === 86) && ev.p.length > 1){
                // 82 House owns TechType / 86 TechType exists (Ares), at most N: first value is the count, second the TechType
                d.appendChild(document.createTextNode(' '));
                d.appendChild(makeTechTypeNode(ev.p[1]));
                d.appendChild(document.createTextNode(' \u2264 ' + String(ev.p[0]).trim()));
                shown = [];
            }
            shown.forEach(function(k){
                if(ev.p[k] === undefined) return;
                d.appendChild(document.createTextNode(' '));
                // A single value is described by the P2 type; with two values, each has its own type
                var pType = ev.p.length === 1 ? def.p[1] : def.p[k];
                if(pType == TEAM_PARAM_TYPE) d.appendChild(makeTeamIdSpan(ev.p[k]));
                else if(WAYPOINT_PARAM_TYPES.has(pType)) d.appendChild(makeWaypointNode(String(ev.p[k]).trim()));
                else if(pType == 6 && AMBIENT_LIGHT_EVENTS.has(Number(t))) d.appendChild(makeAmbientNode(ev.p[k]));
                else if(pType == TECHTYPE_PARAM_TYPE && TECHTYPE_COLOR_EVENTS.has(Number(t))) d.appendChild(makeTechTypeNode(ev.p[k]));
                else d.appendChild(makeTypedParamNode(ev.p[k], pType) || makeParamNode(ev.p[k], evRefs[k]));
            });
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
        // Actions whose last value is a number rather than a waypoint, and how to show it
        var fmtSeconds = n => { var sec = Number(n) / 15; return (Number.isFinite(sec) ? +sec.toFixed(1) : n) + ' seconds'; };
        // Retint actions 142/143/144: color the amount toward red, green or blue
        // (theme-aware shades from index.html, readable on dark and light backgrounds)
        var RETINT_COLORS = { 142: 'var(--retint-red)', 143: 'var(--retint-green)', 144: 'var(--retint-blue)' };
        // Action 55 radar event types: [color, meaning]
        var RADAR_EVENTS = {
            0: ['Magenta', 'Combat'], 1: ['Gold', 'Non-combat'], 2: ['Gold', 'Drop zone'],
            3: ['Magenta', 'Base under attack'], 4: ['Magenta', 'Harvester under attack'], 5: ['Cyan', 'Enemy sighted']
        };
        var P6_NUMBER_ACTIONS = {
            106: n => n,                    // tech level
            115: n => n + ' frames',        // flash cameo duration
            129: n => n + '%',              // superweapon charge, 0-100%
            131: n => n + ' frames',        // flash buildings duration
            132: fmtSeconds,                // recharge time, 15 frames = 1 in-game second
            133: null,                      // only the superweapon is used
            146: n => {                      // auxiliary power amount: +50 green, -30 red, 0 plain
                var v = Number(n);
                if (!v) return n;
                var span = document.createElement('span');
                span.className = v > 0 ? 'power-pos' : 'power-neg';
                span.textContent = v > 0 ? '+' + String(n).trim().replace(/^\+/, '') : n;
                return span;
            }
        };
        // Actions shown as a sentence: "Flash CAOILR Cameo for 80 frames (5.3 ingame seconds)"
        var fmtFrames = n => {
            var v = String(n == null ? '' : n).trim();
            var sec = Number(v) / 15;
            return v + (v !== '' && Number.isFinite(sec) ? ' frames (' + (+sec.toFixed(1)) + ' ingame seconds)' : '');
        };
        var SIDEBAR_TABS = ['Buildings', 'Defenses', 'Infantry', 'Units/Aircraft'];   // action 114
        var SENTENCE_ACTIONS = {
            115: (p, refs) => ['Flash ', makeParamNode(p[1], refs[1]), ' Cameo for ' + fmtFrames(p[6])],
            131: (p, refs) => String(p[1]).trim() === '0'
                ? ['Flash Building for ' + fmtFrames(p[6])]                 // no building type set
                : ['Flash Building ', makeParamNode(p[1], refs[1]), ' for ' + fmtFrames(p[6])],
            132: p => ['Set Superweapon ', makeSuperweaponNode(p[1]), ' recharge time to ' + fmtFrames(p[6])],
            139: p => ['Blackout Radar for ' + fmtFrames(p[1])],
            114: p => {                                                    // sidebar tab, 0-3
                var v = String(p[1]).trim();
                var tab = /^\d+$/.test(v) ? SIDEBAR_TABS[Number(v)] : undefined;
                if (tab) return ['Set Tab to ' + v + ' (' + tab + ')'];
                var bad = document.createElement('span');
                bad.className = 'param-stray';
                bad.textContent = v + ' (should be 0-3)';
                bad.title = SIDEBAR_TABS.map((t, k) => k + ' = ' + t).join(', ');
                return ['Set Tab to ', bad];
            }
        };
        for (var i = 0; i < (raw.actions||[]).length; i++) {
            var tRaw = raw.actions[i].type;
            var tNum = Number(tRaw);
            var aDef = acDef(tRaw);
            var d = document.createElement('div');
            d.className = 'listItem';
            d.title = `${tRaw}: ${aDef.description}`;

            var labelSpan = document.createElement('span');
            setLabelWithSetClear(labelSpan, `${i}: ${aDef.name}`, [25, 26, 56, 57, 61, 62].includes(tNum));
            d.appendChild(labelSpan);
            var acRefs = actionVarRefs(tNum, raw.actions[i].p);

            if (SENTENCE_ACTIONS[tNum]) {
                // Shown as a sentence instead of the name followed by its values
                labelSpan.textContent = i + ': ';
                SENTENCE_ACTIONS[tNum](raw.actions[i].p, acRefs).forEach(part => {
                    d.appendChild(part instanceof Node ? part : document.createTextNode(part));
                });
                d3.appendChild(d);
                continue;
            }

            for (var j = 0; j < 7; j++) {
                if (aDef.p[j] > 0) {
                    d.appendChild(document.createTextNode(' '));
                    if (j == 6 && tNum in P6_NUMBER_ACTIONS) {
                        // Last value is a number here, not a waypoint (or unused)
                        var fmt = P6_NUMBER_ACTIONS[tNum];
                        if (fmt) {
                            var shownVal = fmt(String(raw.actions[i].p[j]));
                            d.appendChild(shownVal instanceof Node ? shownVal : document.createTextNode(shownVal));
                        }
                        continue;
                    }
                    if (j == 6) {
                        var wpVal = raw.actions[i].p[j];
                        d.appendChild(makeWaypointNode(wp(wpVal)));
                        continue;
                    }

                    var val = String(raw.actions[i].p[j]);

                    if (j == 1 && (tNum === 129 || tNum === 132 || tNum === 133)) {
                        // Index into [SuperWeaponTypes]; 0 is the first superweapon
                        d.appendChild(makeSuperweaponNode(val));
                        continue;
                    }
                    if (j == 1 && tNum === 55 && RADAR_EVENTS[val.trim()]) {
                        // Radar event type, colored like the event on the radar
                        var re = RADAR_EVENTS[val.trim()];
                        var reSpan = document.createElement('span');
                        reSpan.className = 'radar-' + re[0].toLowerCase();
                        reSpan.textContent = val.trim();          // the number carries the color
                        reSpan.title = re[0];
                        d.appendChild(reSpan);
                        var reDesc = document.createElement('span');
                        reDesc.className = reSpan.className;
                        reDesc.textContent = ' (' + re[1] + ')';
                        d.appendChild(reDesc);
                        continue;
                    }
                    if (j == 1 && RANGED_ACTION_PARAMS[tNum]) {
                        // Value from a fixed list (48 camera speed, 52 light behavior); out-of-range values in yellow
                        var rp = RANGED_ACTION_PARAMS[tNum];
                        var idxVal = rangedParamIndex(rp, val);
                        if (idxVal >= 0) {
                            d.appendChild(document.createTextNode(val.trim() + ' (' + rp.names[idxVal] + ')'));
                        } else {
                            var badVal = document.createElement('span');
                            badVal.className = 'param-stray';
                            badVal.textContent = val.trim() + ' (should be 0-' + (rp.names.length - 1) + ')';
                            badVal.title = rangedParamHint(rp);
                            d.appendChild(badVal);
                        }
                        continue;
                    }
                    if (j == 1 && aDef.p[1] == 30 && aDef.p[6] > 0) {
                        // Waypoint actions that store the waypoint in the last value (112, 116, 128); this one is unused
                        d.lastChild.remove();
                        continue;
                    }
                    if (j == 1 && AMBIENT_LIGHT_ACTIONS.has(tNum)) {
                        // Set ambient light: night color at 0 to sunlight at 100
                        d.appendChild(makeAmbientNode(val));
                        continue;
                    }
                    if (j == 1 && RETINT_COLORS[tNum]) {
                        // Retint Red/Green/Blue: blend from the normal text color (0) to the full color (100+)
                        var pct = Math.max(0, Math.min(100, Number(val) || 0));
                        var tint = document.createElement('span');
                        tint.textContent = val;
                        tint.style.color = 'color-mix(in srgb, ' + RETINT_COLORS[tNum] + ' ' + pct + '%, currentColor)';
                        d.appendChild(tint);
                        continue;
                    }
                    if (j == 1 && tNum === 131 && val.trim() === '0') {
                        // No building type set
                        d.lastChild.remove();
                        continue;
                    }

                    if (WAYPOINT_PARAM_TYPES.has(aDef.p[j])) {
                        // Waypoint number: shown as @N, like the waypoint stored in the last value
                        d.appendChild(makeWaypointNode(val.trim()));
                        continue;
                    }
                    if (clickableActionIds.has(tNum) || aDef.p[j] == TEAM_PARAM_TYPE) {
                        d.appendChild(makeTeamIdSpan(val));
                    } else {
                        // Houses, superweapons, crates, EVA voices and movie/text/sound names have their own color
                        var typed = makeTypedParamNode(val, aDef.p[j], (tNum === 505 || tNum === 506) ? PHOBOS_SW_HOUSES : null);
                        d.appendChild(typed || makeParamNode(val, acRefs[j]));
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

// triggers.ini parameter types that hold a waypoint number (shown as @N)
const WAYPOINT_PARAM_TYPES = new Set([30, 49]);   // 49: event 77, first value

// triggers.ini parameter type for a TechType name, and the events that show it colored
const TECHTYPE_PARAM_TYPE = 46;
const TECHTYPE_COLOR_EVENTS = new Set([60, 61, 78, 80, 81, 82, 86, 601, 602, 604]);
// TechType name shown in the TechType color (lime, darker green in light mode)
function makeTechTypeNode(value){
    const span = document.createElement('span');
    span.className = 'techtype-ref';
    span.textContent = String(value == null ? '' : value).trim();
    return span;
}

// Waypoint shown as a colored "@N"
function makeWaypointNode(n){
    const span = document.createElement('span');
    span.className = 'waypoint-ref';
    span.textContent = '@' + n;
    return span;
}

// ---- Colored parameter values ------------------------------------------------
// Each kind has its own class in index.html, with one shade for the dark theme and one for the light theme.

// triggers.ini parameter types
const HOUSE_PARAM_TYPE = 2;
const SUPERWEAPON_INDEX_TYPES = new Set([20, 36, 52]);   // [SuperWeaponTypes] index (52: event 77, second value)
const CRATE_PARAM_TYPE = 31;                              // 108 Create Goodie Crate, Phobos 600
const EVA_PARAM_TYPE = 50;                                // Ares 148 Set EVA voice
// Names: movie, CSF text label, sound, theme, speech
const ASSET_PARAM_TYPES = {
    12: { cls: 'asset-movie', kind: 'Movie' },
    13: { cls: 'asset-text',  kind: 'CSF text label' },
    16: { cls: 'asset-audio', kind: 'Sound effect' },
    17: { cls: 'asset-audio', kind: 'Music theme' },
    18: { cls: 'asset-audio', kind: 'EVA speech' }
};
// Events and actions whose number is an ambient light level (0-100)
const AMBIENT_LIGHT_EVENTS = new Set([45, 46]);
const AMBIENT_LIGHT_ACTIONS = new Set([73]);

function makeSpan(cls, text, title){
    const span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    if (title) span.title = title;
    return span;
}

// House value of an event or action, all in one color: an index into the map's [Houses] list (the game
// appends map houses to the rules houses, and maps list them in the same order), 4475-4482 for multiplayer
// spawns, a negative special value, or a name.
// specials: meanings of negative values for this event/action
const SPAWN_HOUSE_FIRST = 4475;
function makeHouseParamNode(value, specials){
    const v = String(value == null ? '' : value).trim();
    if (/^-\d+$/.test(v)) {
        const meaning = (specials && specials[v]) || (v === '-1' ? 'any house' : null);
        return makeSpan('house-param', v + (meaning ? ' (' + meaning + ')' : ''),
            meaning ? 'House ' + v + ' means ' + meaning + '.' : 'House ' + v + ' has no known meaning here.');
    }
    if (/^\d+$/.test(v)) {
        const n = Number(v);
        if (n >= SPAWN_HOUSE_FIRST && n < SPAWN_HOUSE_FIRST + 8) {
            const slot = String.fromCharCode(65 + n - SPAWN_HOUSE_FIRST);
            return makeSpan('house-param', v + ' (<Player @' + slot + '>)', 'Multiplayer spawn ' + slot + '.');
        }
        const list = getSection('Houses');
        const entry = list && list.entries.find(e => String(e.key).trim() === String(n));
        const name = entry ? String(entry.value).trim() : '';
        return name
            ? makeSpan('house-param', v + ' (' + name + ')', 'House #' + v + ' in [Houses]: ' + name)
            : makeSpan('house-param', v, 'House #' + v + ' is not listed under [Houses] in this map.');
    }
    return makeSpan('house-param', v, 'House ' + v);
}

// Superweapon index, shown as "#N" (every event and action that takes one already says Superweapon)
function makeSuperweaponNode(n){
    const v = String(n == null ? '' : n).trim();
    return makeSpan('superweapon-ref', '#' + v, 'Index ' + v + ' in [SuperWeaponTypes] (0 is the first superweapon).');
}

// Ambient light level: from a night color at 0 to a sunlight color at 100 (values above 100 count as 100)
function makeAmbientNode(value){
    const v = String(value == null ? '' : value).trim();
    const pct = Math.max(0, Math.min(100, Number(v) || 0));
    const span = makeSpan('ambient-level', v, 'Ambient light ' + v + ' (0 is dark, 100 is full light).');
    span.style.color = 'color-mix(in srgb, var(--ambient-bright) ' + pct + '%, var(--ambient-dark))';
    return span;
}

// Crate type ([PowerUps] order), colored by what it does to whoever picks it up
const POWERUP_TYPES = ['Money', 'Unit', 'HealBase', 'Cloak', 'Explosion', 'Explosion', 'Money', 'Darkness', 'Reveal',
    'Armor', 'Speed', 'Firepower', 'ICBM', 'Invulnerability', 'Veteran', 'IonStorm', 'Gas', 'Tiberium', 'Pod'];
const CRATE_GROUPS = {
    Money: 'money', Tiberium: 'money',
    Explosion: 'harmful', Darkness: 'harmful', IonStorm: 'harmful', Gas: 'harmful'
};
const CRATE_GROUP_NAMES = { money: 'Money crate', good: 'Helpful crate', harmful: 'Harmful crate' };
function makeCrateNode(value){
    const v = String(value == null ? '' : value).trim();
    const name = /^\d+$/.test(v) ? POWERUP_TYPES[Number(v)] : null;
    if (!name) return document.createTextNode(v);
    const group = CRATE_GROUPS[name] || 'good';
    return makeSpan('crate-' + group, v + ' (' + name + ')', CRATE_GROUP_NAMES[group] + ' (' + name + ').');
}

// Movie, text, sound, theme or speech name
function makeAssetNode(value, pType){
    const a = ASSET_PARAM_TYPES[pType];
    const v = String(value == null ? '' : value).trim();
    return makeSpan(a.cls, v, a.kind + ': ' + v);
}

// Ares 148 EVA voice: the side's name in its loading screen color (colors.ini), shaded per theme
const EVA_VOICES = {
    '-1': { name: 'EVA disabled' },
    '0':  { name: 'GDI/Allies',     color: 'AlliedLoad' },
    '1':  { name: 'Nod/Soviet',     color: 'SovietLoad' },
    '2':  { name: 'Yuri/Thirdside', color: 'ThirdLoad' },
    '3':  { name: 'Fourthside',     color: 'Teal' }
};
function makeEvaVoiceNode(value){
    const v = String(value == null ? '' : value).trim();
    const eva = EVA_VOICES[v];
    if (!eva) return makeSpan('param-stray', v + ' (should be -1 to 3)',
        'Valid values are -1 EVA disabled, 0 GDI/Allies, 1 Nod/Soviet, 2 Yuri/Thirdside and 3 Fourthside.');
    const span = makeSpan('eva-voice', v + ' (' + eva.name + ')', 'EVA voice ' + v + ': ' + eva.name);
    const c = eva.color ? HouseColors.styleForColor(eva.color) : null;
    if (c) { span.classList.add('has-color'); span.setAttribute('style', c.style); }
    else span.classList.add('eva-off');
    return span;
}

// One parameter value, colored by its triggers.ini type when that type has a color. Returns a Node or null.
function makeTypedParamNode(value, pType, specials){
    if (pType == HOUSE_PARAM_TYPE) return makeHouseParamNode(value, specials);
    if (SUPERWEAPON_INDEX_TYPES.has(pType)) return makeSuperweaponNode(value);
    if (pType == CRATE_PARAM_TYPE) return makeCrateNode(value);
    if (pType == EVA_PARAM_TYPE) return makeEvaVoiceNode(value);
    if (ASSET_PARAM_TYPES[pType]) return makeAssetNode(value, pType);
    return null;
}
// Phobos 505/506: negative house values
const PHOBOS_SW_HOUSES = { '-1': 'random non-neutral house', '-2': 'first neutral house', '-3': 'random human player' };

// Trigger actions whose first value is picked from a fixed list
const RANGED_ACTION_PARAMS = {
    48: { action: 'Center Camera at Waypoint', label: 'camera speed',
          names: ['Very Slow', 'Slow', 'Normal', 'Fast', 'Very Fast'] },
    52: { action: 'Change Light Behavior', label: 'light behavior',
          names: ['None', 'Use rules.ini setting', 'Circle', 'Follow enemy'] }
};
// Index into rp.names, or -1 when the value is not a whole number in range
function rangedParamIndex(rp, value){
    const v = String(value).trim();
    if(!/^\d+$/.test(v)) return -1;
    const n = Number(v);
    return n < rp.names.length ? n : -1;
}
function rangedParamHint(rp){
    const list = rp.names.map((n, i) => i + ' ' + n);
    return 'Valid values are ' + list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] + '.';
}

// Event/action label; for the local set/clear and timer extend/shorten types the word
// "set"/"extend"/"on" is green and "clear"/"shorten"/"off" red
function setLabelWithSetClear(el, text, colorWord){
    const m = colorWord ? /\b(set|clear|extend|shorten|on|off)\b/i.exec(text) : null;
    if (!m) { el.textContent = text; return; }
    el.textContent = '';
    el.appendChild(document.createTextNode(text.slice(0, m.index)));
    const w = document.createElement('span');
    w.className = /^(set|extend|on)$/i.test(m[1]) ? 'word-set' : 'word-clear';
    w.textContent = m[1];
    el.appendChild(w);
    el.appendChild(document.createTextNode(text.slice(m.index + m[1].length)));
}

// Receive nodes/edge object and generate network
function generateNetwork(raw) {
    var info = document.getElementById('info');
    IssuesPanel.set(raw.warning);
    const selectHint = '<div class="list-placeholder">Click a trigger or variable in the graph or the list to see its details here.</div>';
    info.innerHTML = selectHint;
    StatusBar.setState('Laying out graph\u2026', 'busy');
    StatusBar.setProgress(0);
    var nodes = raw.nodes;
    var edges = raw.edges;
    const nodes_index = {};
    var L = document.getElementById('triggerList');
    L.innerHTML = '';
    nodesData = new vis.DataSet(nodes);
    SelectionHistory.reset();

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
    
    document.getElementById('toggleTree').checked = false;
    TriggerList.build(nodes);
    updateStatusCounts();

    // Lay the graph out in a web worker, then draw it once with physics off.
    // Without worker support (a page opened from file://), fall back to vis physics.
    const started = LayoutWorker.run(nodes, edges, {
        progress: function (pct) {
            StatusBar.setState('Laying out graph\u2026 ' + pct + '%', 'busy');
            StatusBar.setProgress(pct);
        },
        done: function (positions, info) {
            LoadTimer.mark('layout');
            StatusBar.setState('Drawing graph\u2026', 'busy');
            StatusBar.setProgress(100);
            nodesData.update(positions);
            document.getElementById('togglePhysics').checked = true;
            // Let the status bar paint before the (blocking) first draw
            requestAnimationFrame(function () { setTimeout(function () {
                if (nodesData !== data.nodes.getDataSet()) return;   // another map was loaded meanwhile
                createGraph(data, selectHint);
                LoadTimer.mark('draw');
                StatusBar.setProgress(null);
                const t = LoadTimer.finish();
                StatusBar.setState(info.stopped ? 'Layout stopped early' : 'Loaded');
                StatusBar.message('Loaded in ' + (t.total / 1000).toFixed(1) + ' s (layout '
                    + (t.layout / 1000).toFixed(1) + ' s, drawing ' + (t.draw / 1000).toFixed(1) + ' s)', null, 8000);
            }, 0); });
        },
        error: function (message) {
            console.log('Layout worker failed, using vis physics instead.', message);
            fallbackPhysics();
        }
    });
    if (!started) fallbackPhysics();

    function fallbackPhysics() {
        document.getElementById('togglePhysics').checked = true;
        createGraph(data, selectHint);
        network.setOptions({ physics: { enabled: true, stabilization: { enabled: true } } });
        network.on("stabilizationProgress", function (params) {
            const pct = Math.round(params.iterations / params.total * 100);
            StatusBar.setState('Laying out graph\u2026 ' + pct + '%', 'busy');
            StatusBar.setProgress(pct);
        });
        network.once("stabilizationIterationsDone", function () {
            StatusBar.setState('Loaded');
            StatusBar.setProgress(null);
        });
        network.stabilize();
    }
};

function createGraph(data, selectHint) {
    network = new vis.Network(container, data, getThemedNetworkOptions());
    NeighborhoodFocus.attach(network, nodesData, edgesData);
    keepZoomOnResize(network);
    keepSingleRenderLoop(network);
    updateStatusCounts();

    network.on("click", function (params) {
        if(params.nodes.length > 0){
            selectNodeById(params.nodes[0], { focus: false });
        }else if(params.nodes.length == 0){
            displayInfo(selectHint);
        }
    });

    network.on("doubleClick", function (params) {
        if(params.nodes.length > 0){
            network.focus(params.nodes[0],focusOptions);
        }
    });
}

// =========================================================
//  Load timing, shown in the status bar and kept in window.lastLoadTimings
// =========================================================
var LoadTimer = (function () {
    let t0 = 0, last = 0, parts = {};
    function start(name) { t0 = last = performance.now(); parts = { file: name }; }
    function mark(name) { const now = performance.now(); parts[name] = Math.round(now - last); last = now; }
    function finish() {
        parts.total = Math.round(performance.now() - t0);
        window.lastLoadTimings = Object.assign({}, parts);
        console.log('Load timings (ms)', window.lastLoadTimings);
        return parts;
    }
    return { start, mark, finish };
})();

// =========================================================
//  Layout worker: ForceAtlas2 in layout-worker.js, off the main thread
// =========================================================
var LayoutWorker = (function () {
    let worker = null;
    let saved = null;   // last positions, to come back to after the Tree layout

    // Rough box size of a node as vis-network draws it, so the worker can keep boxes apart
    const measureCtx = document.createElement('canvas').getContext('2d');
    function boxSize(node) {
        const text = plainLabel(node.label);
        measureCtx.font = '14px arial';
        const textW = measureCtx.measureText(text).width;
        if (node.shape === 'box') {
            const lines = Math.max(1, Math.ceil(textW / 190));
            return [Math.min(200, textW + 12), 14 * lines + 12];
        }
        // Diamonds and triangles draw their label below the shape
        return [Math.max(50, Math.min(textW, 300)), 70];
    }

    function cancel() {
        if (worker) { worker.terminate(); worker = null; }
    }

    function run(nodes, edges, cb) {
        cancel();
        saved = null;
        if (typeof Worker === 'undefined') return false;
        try {
            worker = new Worker('layout-worker.js');
        } catch (e) {
            console.log('Could not start the layout worker.', e);
            worker = null;
            return false;
        }
        const index = new Map();
        const ids = [], widths = [], heights = [];
        nodes.forEach(function (n, i) {
            index.set(n.id, i);
            ids.push(n.id);
            const [w, h] = boxSize(n);
            widths.push(w); heights.push(h);
        });
        const pairs = [];
        edges.forEach(function (e) {
            const a = index.get(e.from), b = index.get(e.to);
            if (a != null && b != null) pairs.push([a, b]);
        });
        const me = worker;
        worker.onmessage = function (ev) {
            if (worker !== me) return;
            const m = ev.data;
            if (m.type === 'progress') cb.progress(m.pct);
            else if (m.type === 'done') {
                worker.terminate(); worker = null;
                const xy = m.xy;
                saved = ids.map(function (id, i) { return { id: id, x: xy[2 * i], y: xy[2 * i + 1] }; });
                cb.done(saved, m);
            } else if (m.type === 'error') {
                worker.terminate(); worker = null;
                cb.error(m.message);
            }
        };
        worker.onerror = function (ev) {
            if (worker !== me) return;
            ev.preventDefault();
            worker.terminate(); worker = null;
            cb.error(ev.message || 'worker error');
        };
        worker.postMessage({ type: 'start', ids: ids, edges: pairs, widths: widths, heights: heights });
        return true;
    }

    function stop() {
        if (worker) {
            worker.postMessage({ type: 'stop' });
            StatusBar.message('Stopping the layout: drawing what it has so far.', null, 4000);
        }
    }

    function restorePositions() {
        if (saved && typeof nodesData !== 'undefined' && nodesData) nodesData.update(saved);
    }

    return { run, stop, cancel, restorePositions, isRunning: function () { return !!worker; } };
})();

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
    'no-tags':             { severity: 'warning', group: 'Triggers without a tag' },
    'redundant-entry':     { severity: 'warning', group: 'Redundant events or actions' },
    'repeated-trigger-action': { severity: 'warning', group: 'Triggers enabled, disabled, destroyed or forced more than once' },
    'unused-parameter':    { severity: 'warning', group: 'Parameters on events that take none' },
    'out-of-range':        { severity: 'warning', group: 'Parameters out of range' }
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
        if (window.StatusBar) window.StatusBar.setIssues(t, describe(t));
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

        // Event 0 (-No Event-) and action 0 (-No Action-) do nothing
        const countZero = list => (list || []).filter(e => Number(e.type) === 0).length;
        const noEvents  = countZero(obj.events);
        const noActions = countZero(obj.actions);
        if(noEvents || noActions){
            const parts = [];
            if(noEvents)  parts.push(noEvents  === 1 ? 'a redundant event'  : `${noEvents} redundant events`);
            if(noActions) parts.push(noActions === 1 ? 'a redundant action' : `${noActions} redundant actions`);
            warning.push(makeIssue(
                'redundant-entry',
                `Trigger ${item} (${arr[2]}) has ${parts.join(' and ')} (type 0).`,
                item,
                'Event 0 (-No Event-) and action 0 (-No Action-) do nothing and can be removed.'
            ));
        }

        // The same trigger destroyed (12), forced (22), enabled (53) or disabled (54) more than once by this trigger
        const TRIGGER_ACTION_VERBS = { 12: 'destroys', 22: 'forces', 53: 'enables', 54: 'disables' };
        const repeatCounts = new Map();
        (obj.actions || []).forEach(function(ac){
            const verb = TRIGGER_ACTION_VERBS[Number(ac.type)];
            if(!verb) return;
            const key = Number(ac.type) + '|' + String(ac.p[1]).trim();
            repeatCounts.set(key, (repeatCounts.get(key) || 0) + 1);
        });
        repeatCounts.forEach(function(count, key){
            if(count < 2) return;
            const [type, target] = key.split('|');
            const targetName = config.Triggers[target] ? ` (${config.Triggers[target].split(',')[2]})` : '';
            warning.push(makeIssue(
                'repeated-trigger-action',
                `Trigger ${item} (${arr[2]}) ${TRIGGER_ACTION_VERBS[type]} trigger ${target}${targetName} ${count} times.`,
                item,
                'All actions of a trigger run at once, so the extra ones do nothing and can be removed.'
            ));
        });

        // Actions whose value comes from a fixed list (48 camera speed, 52 light behavior)
        (obj.actions || []).forEach(function(ac, idx){
            const rp = RANGED_ACTION_PARAMS[Number(ac.type)];
            if(!rp || rangedParamIndex(rp, ac.p[1]) >= 0) return;
            const max = rp.names.length - 1;
            warning.push(makeIssue(
                'out-of-range',
                `Trigger ${item} (${arr[2]}) action ${idx} (${rp.action}) has ${rp.label} ${String(ac.p[1]).trim()}, which is outside 0-${max}.`,
                item,
                rangedParamHint(rp)
            ));
        });

        // Events that take no parameter but have a non-zero value set
        const evDefs = (typeof events !== 'undefined' && events) ? events : null;
        if(evDefs){
            (obj.events || []).forEach(function(ev, idx){
                const def = evDefs[ev.type];
                if(!def || def.p.some(x => x > 0)) return;
                const extra = (ev.p || []).filter(v => String(v).trim() !== '' && Number(v) !== 0);
                if(!extra.length) return;
                warning.push(makeIssue(
                    'unused-parameter',
                    `Trigger ${item} (${arr[2]}) event ${idx} (${def.name}) takes no parameter but has ${extra.join(', ')} set.`,
                    item,
                    'The game ignores this value. It is usually left over from a different event type.'
                ));
            });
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
