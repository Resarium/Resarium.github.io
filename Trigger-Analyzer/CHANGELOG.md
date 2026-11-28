# Changelog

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
- Right-clicking the search box clears it, without opening the browser's right-click menu.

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

### Trigger actions
- Actions whose last value is a number were shown as a waypoint. They now show the number:
  - 131 Flash Buildings of Type and 115 Flash Cameo in frames (`CAOILR 80 frames`),
  - 132 Superweapon Set Recharge Time in in-game seconds (frames divided by 15),
  - 129 Set Superweapon Charge as a percentage (`50%`),
  - 106 Set Tech Level as a plain number,
  - 146 Add auxiliary power as a signed number, green when positive (`+50`), red when negative (`-30`) and uncolored at `0`.
- 129, 132 and 133 label the superweapon index (`Superweapon #0`), and 133 shows only the superweapon.
- 131 hides the building type when it is 0 (not set).
- 55 Create Radar Event shows the event type number in its radar color (magenta, gold or cyan) followed by its meaning, for example `3 (Base under attack)`.
- 142, 143 and 144 Retint Red, Green and Blue color the amount on a gradient from the normal text color at 0 to full red, green or blue at 100 (values above 100 count as 100), using shades that stay readable in dark and light mode.
- 108 Create Goodie Crate names the crate type from the [PowerUps] list, for example `0 (Money) @169`.
- Events Local is set / Local is clear and actions Local Set / Local Clear color the word "set" green and "clear" red.
- Actions Timer Extend / Timer Shorten color the word "extend" green and "shorten" red.

### fadata.json
- Removed every `...` from event and action names.
- Events and actions that show a parameter end their name with ` -`, for example `Reveal around Waypoint - 5`.
- `%1` placeholders in names and descriptions are now real commas (`Destroyed, Units, All -`), and action 45 is named `Stop Ion Storm`.

### Info box
- Event and action lines start with just their number (`0: Production begins - 3`), since the Events and Actions sections already name them.

### Documentation
- README has new sections on house colors and script actions.

### Known assumption
- Phobos actions 18000 to 18071 are assumed to be in blocks of 24 (literal value, local variable source, global variable source), with 12 operations on a local variable followed by 12 on a global variable in each block.
