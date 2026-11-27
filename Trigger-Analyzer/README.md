# Trigger-Analyzer

A visualization tool for *Command & Conquer* maps (*Tiberian Sun*, *Red Alert 2* and others). It draws a map's triggers as a network graph, so you can see how they connect and interact.

Originally created by [WhensonZWS](https://github.com/whensonZWS).

**[Open Trigger-Analyzer](https://resarium.github.io/Trigger-Analyzer/)**

![Preview](./analyzer-demo.png)

## Features

- Shows every trigger in a map as a node and the links between triggers (enable, disable, destroy, force and shared tags) as arrows.
- Shows local and global variables as nodes linked to the triggers that set, clear or check them.
- Lists each trigger's events and actions with their names, descriptions and parameters.
- Supports vanilla, [Ares](#ares-support) and [Phobos](#phobos-support) trigger events and actions.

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

The tool is a static page and needs no backend, so it can be saved and used offline. Browsers block `fadata.json` from loading when `index.html` is opened directly from disk, so serve the folder with any static file server instead, for example:

```sh
npx serve .
# or
python -m http.server
```

## Trigger data

Event and action definitions live in `fadata.json`, which has two sections, `events` and `actions`. Each entry is keyed by its type ID:

```json
{
  "events": {
    "0": {
      "name": "-No Event-",
      "description": "This is a null event. There is no need to ever use this in a real trigger.",
      "p": [0, 0, 0]
    }
  },
  "actions": {
    "0": { "name": "-No Action-", "description": "...", "p": [0, 0, 0, 0, 0, 0, 0] }
  }
}
```

- `name` and `description` are shown in the trigger info panel.
- `p` holds the parameter types, using the `[ParamTypes]` codes from the map editor's `fadata.ini`. For events these are P1, P2 and "tag needed". For actions they are P1–P6 and "uses waypoint". A value above 0 means that parameter is shown.

`fadata.json` is the main source of trigger data and can be manually edited. The vanilla and Ares definitions were originally generated from the `fadata.ini` of version 3.3.6 of the [Mental Omega](https://mentalomega.com) mod, which adds trigger types through [Ares 3.0](https://ares-developers.github.io/Ares-docs/index.html). The Phobos entries were managed by hand.

`fadata.ini` isn't included in this repository. If you want to regenerate the definitions, take `fadata.ini` from a compatible map editor (for example FinalAlert 2, FA2SP or FA2SP HDM), place it next to `ini_parse.js` and run `node ini_parse.js`.

> **Note:** `ini_parse.js` overwrites `fadata.json` with only what is in `fadata.ini`. That removes the Phobos entries and any wording edits made directly in `fadata.json`, so keep a backup first.

## Built with

- [vis.js Network](https://visjs.github.io/vis-network/docs/network/) for rendering the graph.
