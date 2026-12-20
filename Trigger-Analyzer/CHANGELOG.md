# Changelog

## 2026-12-20

### Graph
- The layout is computed once in a web worker with ForceAtlas2 (graphology) instead of by vis-network physics, so big maps open in seconds and the page stays responsive meanwhile. A benchmark 5000-trigger map is drawn in about 7 s instead of about 12 minutes.
- The status bar shows layout progress, then how long the load took.
- Physics is on after loading and carries on from the computed layout, with the same node and link settings as before. vis-network's own blocking stabilization pass is skipped.
- Turning Tree off goes back to the computed layout, with physics on.
- Stop ends the layout early and draws what it has so far.

## 2026-12-19

### Graph
- Clicking several triggers in the list in quick succession no longer slows the page down until the last zoom ends. Each interrupted zoom used to leave an extra render loop running, so the graph was drawn up to once per click every frame; now it is drawn once per frame, and the last zoom takes its full second again instead of rushing.

### Trigger list
- New dropdown under the search box shows only the triggers that use a chosen event or action. It lists the events and actions used in the map by number and name, for example `61 – TechType does not exist (2 triggers)`, so there is no need to look up what a number means first. Type a number to jump to it in the list.
- The filter works together with the search box: both have to match. Variables are hidden while it is set.
- Right-click or Esc resets the filter. It resets when another map is opened.

### Toolbar
- New Code button (next to the theme toggle) opens the Trigger-Analyzer source on GitHub in a new tab.

### Issues
- New warning when a trigger enables, disables, destroys or forces the same trigger more than once, for example `Trigger 01000000 (Intro) enables trigger 01000001 (Wave 1) 2 times.`

### Info box
- Action 115 reads `Flash CAOILR Cameo for 80 frames (5.3 ingame seconds)`.
- Action 131 reads `Flash Building GAPOWR for 45 frames (3 ingame seconds)` (the building is left out when it is 0).
- Action 132 reads `Set Superweapon #2 recharge time to 150 frames (10 ingame seconds)`.
- Action 139 reads `Blackout Radar for 300 frames (20 ingame seconds)`.
- Event 61 reads `Techtype YAPPET doesn't exist`, with the TechType name in lime green (darker green in light mode); its unused number is no longer shown.
- Events 60, 78, 80, 81, 82, 86, 601, 602 and 604 show their TechType name in the same color.
- Superweapon events and actions (33, 34, 75-77, 129, 132-134, 505, 506) show the superweapon index as `#2` instead of `Superweapon #2`, since their name already says Superweapon.
- Action 114 reads `Set Tab to 2 (Infantry)` (0 Buildings, 1 Defenses, 2 Infantry, 3 Units/Aircraft); other values show in yellow as `5 (should be 0-3)`.
- House values of events and actions are shown in one orange color with the house name from `[Houses]`, for example `Thieved by - 0 (Americans)`. `-1` reads `(any house)`, 4475-4482 read `(<Player @A>)` to `(<Player @H>)`, and Phobos 505/506 name their -1/-2/-3 values.
- Superweapons are shown as `Superweapon #N` in rose, also for 33/34/134 and Ares events 75/76, which used to show a bare number.
- Ambient light levels (events 45/46, action 73) are colored on a gradient from a night blue at 0 to sunlight yellow at 100.
- Crate types (108, Phobos 600) are colored by what they do: gold for Money and Tiberium, red for Explosion, Darkness, IonStorm and Gas, green for the rest. Phobos 600 now names the crate too.
- Text labels (lavender), sounds, themes and speech (teal) and movies (olive) each have their own color.
- Ares 148 Set EVA voice names the side in its loading screen color: `-1 (EVA disabled)`, `0 (GDI/Allies)`, `1 (Nod/Soviet)`, `2 (Yuri/Thirdside)`, `3 (Fourthside)`. Other values are shown in yellow with "(should be -1 to 3)".
- All of these colors have a dark theme and a light theme shade.

## 2026-12-05

### Info box
- Event 86 is renamed `TechType exists (Ares)` and shows its values as `YAPPET ≤ 5`.
- Event 82 is renamed `House owns TechType (Ares)` and shows its values the same way (`YAPPET ≤ 5`).

## 2026-11-28: Trigger details and warnings

### Trigger actions
- Actions whose last value is a number were shown as a waypoint. They now show the number:
  - 131 Flash Buildings of Type and 115 Flash Cameo in frames (`CAOILR 80 frames`),
  - 132 Superweapon Set Recharge Time in in-game seconds (frames divided by 15),
  - 129 Set Superweapon Charge as a percentage (`50%`),
  - 106 Set Tech Level as a plain number,
  - 146 Add auxiliary power as a signed number, green when positive (`+50`), red when negative (`-30`) and uncolored at `0`.
- 129, 132 and 133 label the superweapon index (`Superweapon #0`), and 133 shows only the superweapon.
- 131 hides the building type when it is 0 (not set).
- 112 Jump Camera at Waypoint, 116 Stop Sounds at and 128 Teleport All to no longer show their unused first value, only the waypoint (`Jump Camera at Waypoint - @25`).
- 48 Center Camera at Waypoint names the camera speed (Very Slow, Slow, Normal, Fast, Very Fast) before the waypoint, for example `Center Camera at Waypoint - 2 (Normal) @338`.
- 52 Change Light Behavior names the behavior: `0 (None)`, `1 (Use rules.ini setting)`, `2 (Circle)`, `3 (Follow enemy)`.
- 55 Create Radar Event shows the event type number and its meaning in the event's radar color (magenta, gold or cyan), for example `3 (Base under attack)`.
- 142, 143 and 144 Retint Red, Green and Blue color the amount on a gradient from the normal text color at 0 to full red, green or blue at 100 (values above 100 count as 100), using shades that stay readable in dark and light mode.
- 108 Create Goodie Crate names the crate type from the [PowerUps] list, for example `0 (Money) @169`.
- Events Local is set / Local is clear and actions Local Set / Local Clear color the word "set" green and "clear" red.
- Actions Timer Extend / Timer Shorten color the word "extend" green and "shorten" red.
- Actions Turn on building / Turn off building color the word "on" green and "off" red.

### Trigger definitions (fadata)
- Removed every `...` from event and action names.
- Events and actions that show a parameter end their name with ` -`, for example `Reveal around Waypoint - 5`.
- `%1` placeholders in names and descriptions are shown as real commas (`Destroyed, Units, All -`), and action 45 is named `Stop Ion Storm`.
- The analyzer now loads its event and action definitions from `fadata.ini` (map editor format, `[EventsRA2]` and `[ActionsRA2]`, commas written as `%1`) instead of `fadata.json`. `fadata.json` and the `ini_parse.js` converter are no longer used.
- `fadata.ini` definitions are now maintained here rather than relying on obtaining one from a Final Alert 2 map editor.
- The definitions file is renamed from `fadata.ini` to `triggers.ini`.
- Ares events (62-88) and actions (92, 93, 146-149) end their name with `(Ares)`, like Phobos entries end with `(Phobos)`, and `; Ares 3.0` / `; Phobos` comment lines mark each group in `triggers.ini`.

### Info box
- Waypoints are always shown as `@N`, whether the event or action stores the waypoint as a number (`Reveal around Waypoint - @7`, `Comes near Waypoint - @12`) or in its last value (`Jump Camera at Waypoint - @25`). They are colored light blue (darker blue in light mode), @ included.
- Event 77 Superweapon activated near Waypoint shows the waypoint and the superweapon index, for example `@12 Superweapon #3`.
- Events without a parameter (such as `0: -No Event-` or `Spied upon`) no longer show a stray `0`. If one has a non-zero value set anyway, it is shown in yellow with a note, for example `2: Spied upon 5 (should be 0)`.
- Event and action lines start with just their number (`0: Production begins - 3`), since the Events and Actions sections already name them.

### Issues panel warnings
- New warning for triggers that contain event 0 (-No Event-) or action 0 (-No Action-), for example "Trigger 01000000 (Name) has a redundant action (type 0)." Clicking it jumps to the trigger.
- New warning for events that take no parameter but have a non-zero value set, for example "Trigger 01000001 (Name) event 2 (Spied upon) takes no parameter but has 5 set."
- New warning when action 48 Center Camera at Waypoint has a camera speed outside 0-4. The info box shows the value in yellow with "(should be 0-4)".
- Same for action 52 Change Light Behavior, whose value must be 0-3.

### Trigger list
- Right-clicking the search box clears it, without opening the browser's right-click menu.

## 2026-11-27: UI rework

### Toolbar and status bar
- The toolbar is split into labelled groups.
- A new status bar at the bottom shows what the analyzer is doing (loading, laying out the graph), with a progress bar.

### Issues panel
- The warnings panel no longer opens with an unneeded horizontal scrollbar.

### Clickable references and Back button
- Trigger, local variable and global variable references in the info panel can be clicked to jump to that item.
- A Back button returns you to the trigger or variable you had selected before.
- Reference chips no longer make their line taller than the lines without references.

### Trigger list
- The list is split into sections: Triggers, Local variables and Global variables.
- Each trigger row reads `TRIGGER NAME ●●● ■`:
  - three dots for Easy, Normal and Hard (green, yellow and red when the trigger is on for that difficulty),
  - a green empty square when the trigger is enabled by default, or a red ■ when it is disabled by default.
- Clicking in the search box no longer draws a thin white line into the list below it.

### Resizable panels
- All resizing bars were fixed. Panels respect their minimum and maximum sizes, the bars work with mouse, touch and keyboard, and the graph keeps its zoom level when a panel is resized.
- Long text in the info panel no longer overflows when the panel is narrow.

### Teams
- Trigger events and actions that use a TeamType show the team's `Name=` next to its ID, as triggers already did.

### House colors
- Trigger and TeamType owners are colored by their house's `Color=`. The house is looked up in `[Houses]`.
- Colors come from the new `colors.ini` file (`ColorName=#rrggbb ; comment`, grouped by color family), with an `[Aliases]` section for alternative names.
- A color not in the list is approximated from its name. If that fails too, the text keeps the normal text color.
- Team references in the info panel use their house color instead of the fixed orange.
- Each color is adjusted to stay readable in both dark and light mode.
- `colors.json` was replaced by `colors.ini`.

### ScriptType info in the team panel
- Each script line shows its line number, a short action name and a readable parameter. Hovering the line shows the long description and the raw value.
- The action list lives in the new `scripts.ini` file and covers vanilla Red Alert 2 and Yuri's Revenge (0 to 70), Ares, and Phobos actions.
- Parameters are shown by type:
  - waypoints as the bare number (`83`),
  - local variables as the number and name (`0 (Bridge down)`), global variables as the number,
  - ScriptType and TeamType references by ID and name,
  - Phobos variable operations as variable, value or source variable (`5 (Bridge down), value 3`, `4, from 2`),
  - structure targets as building number and target choice (`Building #3 (Nearest)`).
- Number lists from `scripts.ini` name the parameter value, for example `6 (Production Buildings)`:
  - `[AttackTargetTypes]` for actions 0 and 57,
  - `[UnloadTypes]` for action 8,
  - `[MissionTypes]` for action 11,
  - `[FacingTypes]` for action 42,
  - `[StructureChoices]` for actions 46, 47 and other structure actions,
  - `[TalkBubbleTypes]` for action 52,
  - `[PhobosTargetTypes]` for Phobos target type actions.
- Script lines line up with the TeamType and TaskForce columns.

### TeamType veterancy
- `VeteranLevel` shows the rank name and a rank color: `1 (Rookie)` gray, `2 (Veteran)` amber, `3 (Elite)` red. Each color has a darker version for light mode.

### Documentation
- README has new sections on house colors and script actions.

### Known assumption
- Phobos actions 18000 to 18071 are assumed to be in blocks of 24 (literal value, local variable source, global variable source), with 12 operations on a local variable followed by 12 on a global variable in each block.
