# Trigger-Analyzer

A visualization tool for *Command & Conquer* maps (*Tiberian Sun*, *Red Alert 2* and others). It draws a map's triggers as a network graph, so you can see how they connect and interact.

Originally created by [WhensonZWS](https://github.com/whensonZWS).

**[Open Trigger-Analyzer](https://resarium.github.io/Trigger-Analyzer/)**

![Preview](./analyzer-demo.png)

## Features

- Shows every trigger in a map as a node and the links between triggers (enable, disable, destroy, force and shared tags) as arrows.
- Shows local and global variables as nodes linked to the triggers that set, clear or check them.
- Lists each trigger's events and actions with their names, descriptions and readable parameters (waypoints as `@N`, team names, house colors, named values such as radar events, crate types or EVA voices), with houses, superweapons, crates, ambient light levels and text, sound and movie names each in their own color.
- Filters the trigger list by an event or action picked from a dropdown, listed by number and name with how many triggers use each, alongside the name and ID search.
- Click a trigger, variable or team reference to jump to it, and use Back and Forward to return.
- Opens a team panel with the TeamType, its ScriptType lines in plain words and its TaskForce.
- Lists problems in an Issues panel: broken references, undeclared variables, untagged triggers, redundant events or actions, and parameters that are out of range or set where none is taken.
- Supports vanilla, [Ares](#ares-support) and [Phobos](#phobos-support) trigger events and actions, and vanilla, Ares and Phobos script actions.
- Works in dark and light mode, with resizable panels.
- Opens maps with thousands of triggers in seconds: the starting layout is computed in a web worker (see [Worker layout](#worker-layout)).

## Ares support

Trigger-Analyzer recognizes the trigger events and actions added by [Ares 3.0](https://ares-developers.github.io/Ares-docs/index.html), so they show up with their names, descriptions and parameters.

- **[Events](https://ares-developers.github.io/Ares-docs/new/triggerevents.html):** 62–65 (under EMP or EMP removed, optionally by house), 66 (enemy in spotlight), 67–70 (driver killed or vehicle taken, optionally by house), 71–74 (abducted or abducts something), 75–77 (super weapon activated or deactivated), 78–80 (reverse engineering), 81–82 (house owns or doesn't own a TechnoType), 83–85 (attacked or destroyed by anybody or by a house), 86 (TechnoType doesn't exist more than) and 87–88 (all KeepAlives destroyed).
- **[Actions](https://ares-developers.github.io/Ares-docs/new/triggeractions.html):** 92–93 (activate or deactivate Firestorm), 146 (auxiliary power), 147 (kill drivers), 148 (set EVA voice) and 149 (set group).

## Phobos support

Trigger-Analyzer recognizes the trigger events and actions added by [Phobos](https://phobos.readthedocs.io/en/latest/AI-Scripting-and-Mapping.html).

- **[Events](https://phobos.readthedocs.io/en/latest/AI-Scripting-and-Mapping.html#trigger-events):** 500–535 (variable comparisons), 600 (shield broken), 601–602 (house owns or doesn't own a TechnoType), 604–605 (techno enters a cell) and 606 (AttachEffect attached).
- **[Actions](https://phobos.readthedocs.io/en/latest/AI-Scripting-and-Mapping.html#trigger-actions):** 500–506 (save game, variable operations, fire super weapons), 510–513, 600, 606–611 and 800–802 (banners).
- **Variable links:** Phobos variable triggers are linked in the graph the same way as vanilla ones. A trigger that changes a variable points to it, and a variable that is compared or read points to the trigger that uses it.

| Phobos trigger | Linked variable |
|---|---|
| Events 500–535 | The compared variable, plus the second variable when two variables are compared |
| Actions 501, 502 | The variable being changed |
| Action 503 | The variable being printed |
| Action 504 | The target and the operand variable |
| Action 513 | The variable shown by the mission timer, when the timer is set to show one |

## Running locally

The tool is a static page and needs no backend, so it can be saved and used offline. Browsers block `triggers.ini`, `scripts.ini` and `colors.ini` from loading when `index.html` is opened directly from disk, so serve the folder with any static file server instead, for example:

```sh
npx serve .
# or
python -m http.server
```

## Trigger data

Event and action definitions live in `triggers.ini`, in the map editor's `fadata.ini` format, and can be edited by hand. The definitions are maintained in this repository: vanilla *Red Alert 2* and *Yuri's Revenge*, [Ares](#ares-support) and [Phobos](#phobos-support) events and actions.

```ini
[EventsRA2]
; ID=Name,P1,P2,TagNeeded,0,Description,1,1,ID
13=Elapsed Time -,0,6,0,0,Triggers when the elapsed time has expired. ...,1,1,13

[ActionsRA2]
; ID=Name,P1,P2,P3,P4,P5,P6,UsesWaypoint,0,0,Description,1,1,ID
27=Timer Set -,0,6,0,0,0,0,0,0,0,Set the Global Mission Timer to the value specified. ...,1,1,27
```

- The name and description are shown in the trigger info panel. A name ends with ` -` when the event or action shows a parameter.
- Commas inside a name or description are written as `%1`, as the map editor does.
- P1, P2 and so on are `[ParamTypes]` codes. A value above 0 means that parameter is shown. For actions, `UsesWaypoint` set to 1 means the last value is a waypoint.
- Entries are keyed by their type ID, so Ares and Phobos IDs (500 and up) can be listed in any order.
- Ares entries end their name with `(Ares)` and Phobos entries with `(Phobos)`, and comment lines (`; Ares 3.0`, `; Phobos`) mark where each group starts. `scripts.ini` marks Ares and Phobos script actions the same way.

## House colors

Trigger owners and TeamType owners are shown in their house color in the info panel and the team panel. The color comes from `Color=` of the matching house listed under `[Houses]` in the map (a house with the same name, or one whose `Country=` is that name), looked up in `colors.ini`. Country sections under `[Countries]` are not used.

`colors.ini` lists the color names from the game's `[Colors]` section, one per line, and can be edited by hand:

```ini
[Colors]
Gold=#ffd100            ; Yellow MP06*
```

The values are the true colors. On screen each one is lightened on the dark theme or darkened on the light theme, keeping its hue, until it is readable against that background. When a `Color=` is not in the list, the analyzer tries an approximation, in this order:

1. A numbered variant of a known color, for example `Purple4` is shown as `Purple`.
2. A known color name inside the name, for example `MyDarkRed` is shown as `DarkRed`.
3. A plain color word from the `[Aliases]` section, for example `Blue` is shown as `NeonBlue`.

Approximated colors are marked with `~`. If nothing matches, or no house under `[Houses]` matches or it has no `Color=`, the name keeps the normal text color. Hover the house name to see which case applies.

## Script actions

The team panel lists the lines of the team's ScriptType. Each line shows the action's short name and its parameter in readable form, for example a waypoint, a local variable with its name, or the team a "Change team" line switches to. Hover a line to see the long description.

Action names and descriptions live in `scripts.ini`, under `[ScriptActions]`, in the map editor's format:

```ini
[ScriptActions]
3=3 Move to waypoint,2,0,1,Orders the team to move to the given waypoint. ...
```

The second value is the parameter type, which decides how the parameter is shown. The header of `scripts.ini` lists the supported types. The file covers Red Alert 2 and Yuri's Revenge (0–64), Ares (53–55 improved, 65–70) and Phobos (10000–10104, 12000–12002, 14000–14004, 16000–16005, 18000–18071). Actions that are not in the file are shown as "Unknown action".

## Worker layout

Trigger-Analyzer computes the starting positions off the main thread, then draws the graph and lets vis-network physics carry on from there, as before.

- **How it works:** `layout-worker.js` runs [ForceAtlas2](https://github.com/graphology/graphology/tree/master/src/layout-forceatlas2) from [graphology](https://graphology.github.io/) (MIT) in a web worker. It then scales the result to screen pixels, spreads dense maps out so labels have room, and pushes overlapping boxes apart. The status bar shows the progress, and the page stays usable while it runs.
- **Stop** ends the layout early and draws the positions reached so far.
- **Physics** is on after loading, for every map size, with the same node and link settings as before. On maps with thousands of triggers the live simulation keeps the page slow until you turn Physics off.
- **Tree** works as before. Turning it off goes back to the worker layout, and physics carries on from there.
- The status bar shows how long the load took, for example `Loaded in 3.9 s (layout 3.0 s, drawing 0.5 s)`.
- The worker needs the page to be served over http(s), as on GitHub Pages. Opened straight from disk (`file://`), the browser blocks workers, and the page falls back to vis-network physics.

### Load times

Measured on the dense benchmark maps (the worst case) in headless Chrome on a 4-core Linux machine with software rendering, from picking the file to the graph being drawn. "Frozen" is the longest time the page did not respond.

On a desktop with a Ryzen 7 9700X, a real 3000-trigger map went from 96 s to 1.2 s.

| Map | Before the worker layout | With the worker layout |
|---|---|---|
| 500 triggers | 37 s, frozen up to 1.9 s | 0.7 s, frozen up to 0.15 s |
| 1500 triggers | 2.5 min, frozen up to 7.9 s | 2.0 s, frozen up to 0.5 s |
| 3000 triggers | 6.0 min, frozen up to 19.5 s | 4.1 s, frozen up to 1.4 s |
| 5000 triggers | 11.7 min, frozen up to 37.5 s | 7.0 s, frozen up to 2.4 s |

The worker layout times are to the first drawing, with Physics on and curved links. Most of the remaining freeze is vis-network setting up the curved links. After that the live simulation ran at about 2 frames per second at 3000 triggers and 1 at 5000 here, the same as before once loading finished, and it had not settled after 5 minutes. Turning Physics off makes the graph responsive again.

### Test maps and tools

- `test-maps/` has benchmark maps: `clustered-3000.map` and `clustered-5000.map` (sections that mostly link among themselves, like a real mission) and `dense-5000.map` (links and variables spread across the whole map, a worst case).
- `tools/make-map.js` makes more: `node tools/make-map.js 4000 my-test.map 12345 mixed` (use `random` instead of `mixed` for the dense kind).
- `tools/layout-worker-src.js` is the readable source of `layout-worker.js`. To rebuild it after a change, run `npm install` and then `npm run build` in `tools/`.

## Map data and privacy

Trigger-Analyzer has no telemetry, and nothing is taken from your map.

- **Your map stays on your computer.** The map file is read locally by your browser and is never uploaded or sent anywhere. The tool has no server, no analytics and no tracking.
- **Your map is only read, never changed.** The tool reads the file to build the graph and does not write to it or save a copy of it.
- **Only display settings are saved.** Your theme, your panel sizes and the neighborhood focus setting are kept in your browser's local storage, so they are still there next time. Nothing from the map itself is stored.
- **What the page downloads.** Only its own files. vis-network (pinned to 10.3.0), the Lucide icons and the Inter font are stored in the `vendor` folder next to the page, and the page reads its `triggers.ini`, `scripts.ini` and `colors.ini` from the same place. Nothing is fetched from another website, and no map data goes anywhere.

## Credits

- **[WhensonZWS](https://github.com/whensonZWS)** created the original Trigger-Analyzer.
- **[Resarium](https://github.com/Resarium/)** maintains and develops this version.
- **[stefanaonx](https://github.com/stefanaonx/)** assisted with code.
- **[vis.js Network](https://visjs.github.io/vis-network/docs/network/)** (Apache-2.0 or MIT) draws the graph.
- **[graphology](https://graphology.github.io/)** and **[graphology-layout-forceatlas2](https://github.com/graphology/graphology/tree/master/src/layout-forceatlas2)** by Guillaume Plique (MIT) compute the layout in `layout-worker.js`. ForceAtlas2 was designed by Mathieu Jacomy, Tommaso Venturini, Sebastien Heymann and Mathieu Bastian ([PLoS ONE, 2014](https://doi.org/10.1371/journal.pone.0098679)).
- **[Lucide](https://lucide.dev/)** (ISC) provides the toolbar icons.
- **[Inter](https://rsms.me/inter/)** by Rasmus Andersson (SIL Open Font License) is the interface font.
- The **[Ares](https://ares-developers.github.io/Ares-docs/)** and **[Phobos](https://phobos.readthedocs.io/)** documentation is the source for their trigger events, actions and script actions.
