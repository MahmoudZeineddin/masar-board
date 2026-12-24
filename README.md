# Masar

An Arabic task board inside an Obsidian note. Capture an idea, set the next step, and follow a task from the inbox to done. Tasks, categories and history stay in your vault. The interface is Arabic and right to left, with 0-9 digits.

**Version 1.9.1** · [Download](https://github.com/MahmoudZeineddin/masar-board/releases/latest) · [BRAT](https://github.com/TfTHacker/obsidian42-brat)

## Install (phone or desktop)

1. In your vault, open **Settings → Community plugins → Browse**, search for **BRAT**, install and enable it if you trust it. Masar is distributed through GitHub.
2. In BRAT's settings choose **Add beta plugin**.
3. Paste the address below, pick the latest release and enable **Masar** in the installed plugins list.
4. Run the Masar "open the task board" command from the command palette. In a new vault it creates the inbox note with an empty board; if a synced board exists it opens it. Use **Reading view** to see the interface.

```text
https://github.com/MahmoudZeineddin/masar-board
```

If the board already exists on another device, let the vault and the audio folder sync before the first open, so two files with the same name are not created. If you already have an ordinary note with the inbox note's name, rename it first.

### Manual install

Download **main.js**, **styles.css** and **manifest.json** from the [latest release](https://github.com/MahmoudZeineddin/masar-board/releases/latest) into `.obsidian/plugins/masar-board/` in your vault, then reopen Obsidian and enable the plugin. To update, replace those three files and reopen Obsidian.

## Show a board over your own Markdown task list

A board can read and write a plain task list directly, so editing the file and editing the board give the same result. There is no copy and no sync step. Put this block in any other note, with the path of your list inside the vault:

````markdown
---
cssclasses:
  - masar-page
---

```masar-board
file: folder/tasks.md
```
````

The block can also sit at the top of the task file itself (`file:` pointing at that same file), so one file is both the list and the board.

Quick capture on a task list asks for the category, and each category offers to create a new sub-category (a `###` heading).

The map tab opens a full-screen mind map: one map of everything, or one per category. Zoom with the buttons or two fingers, tap a category to fold it, tap a task to edit it (the same task file).

Urgent: tap the flag on a task, a category or a sub-category (list, board, drawer or map). A heading carries it as `#أولوية/عاجلة`, and everything under it counts as urgent. A third level uses `####` headings. In the add dialog the first line is the title and the rest are the details.

How the list is read:

| In the file | On the board |
|---|---|
| `## Heading` | Category |
| `### Heading` | Sub-section inside the category |
| `1. [ ] Title` or `- [ ] Title` | Task |
| `[x]` | Done |
| `[جاهز]` `[شغال]` `[مستني]` `[موقوفة]` before the title | Ready, doing, waiting, later |
| `[ملغاة]` before the title | Archived |
| `#أولوية/عادية` `#أولوية/مهمة` `#أولوية/عاجلة` | Priority |
| `📅 2026-01-31` or `📅 2026-01-31 14:30` | Due date and time |
| Other `#tags` | Tags |
| Indented `- [ ]` lines | Subtasks |
| Other indented lines | Notes |

- The board rewrites only the lines of the task you change.
- A new task gets the next number and goes into the chosen category, or into the `## أفكار عابرة` (passing ideas) section as uncategorised.
- Categories are the headings: add or rename them in the file.
- Choosing a category shows its sub-sections as a second row of small tabs with short names: a closing `(…)` and a `Prefix: ` shared by several of them are left out. Choosing one narrows every view except the map to it, and a new task goes into it.
- Alerts, repeats and habits are not available for a task list, and it keeps no status history.

## Quick access

After you have opened a task-list board once, the capture commands, the ribbon button and the links below write into that list. The capture window lets you pick a category and sub-section, or leave the idea uncategorised. The open command then opens that board. Without such a board they use the inbox note.

| You want | Obsidian command |
|---|---|
| Write or record a line without opening the board | Capture an idea (`masar-board:capture`) |
| Start with voice after allowing the microphone | Record a voice idea (`masar-board:record`) |
| Tasks and statistics | Open the task board (`masar-board:open`) |

You can bind the capture command to **Settings → Interface → Configure mobile Quick Action** or **Pull-down command**. After the board exists, `obsidian://masar?mode=capture` opens the capture window and `obsidian://masar?mode=board` opens the board. Capture links do not start recording by themselves.

## Using it

- The microphone saves a local audio clip after you stop it. With the speech files below it also writes what you said; without them, use your keyboard's dictation to get text. If recording is not available you can attach an audio file. Leaving the window while recording saves the clip; use cancel to discard it.
- A new task inherits the selected category. Categories can be created, renamed and removed while keeping their tasks.
- **Arabic speech to text (optional, on your device, desktop and Android).** Create the folder `.obsidian/plugins/masar-board/asr/` and put these four files from [tinyasr](https://github.com/dkaraush/tinyasr/tree/39021c5372df3d311c9968583c60331e03ab097b) in it, about 35 MB in all: `models/ar.tzf.gz`, `models/silero_vad.onnx.gz`, `web/tinyasr.wasm`, `web/tinyasr-relaxed.wasm`. In the add window the words land in the text box for you to check; from the board they are filed at once. tinyasr is the engine inside [Mumli](https://github.com/yshalsager/mumli), is licensed GPL-3.0-or-later and is not part of this plugin.
- Tap a status badge to move a task, or drag cards between columns with a mouse. In a board note, "doing" holds one task. In the details you set the next step, due date, alerts, repeat, tags and subtasks. Archiving can be undone. **Delete**, in the task details, asks for a second tap and removes the task for good; in a task list it removes the task's line and the indented lines under it. Audio files are kept.
- Lists and columns show 50 tasks at a time, with a button for more.
- Planning views: today, next seven days, month, alerts, priority matrix, habits and a focus timer. The timer runs while the board is open.
- Daily, weekly, monthly or yearly repeat creates the next task when you finish the current one.
- The summary covers 7, 30 and 90 days; tapping a number opens its tasks.

## Sync

- The board updates when its file changes, including when a sync service replaces it.
- If a sync service leaves a `name (conflict ...).md` copy next to the file, the board shows a warning. Check that copy for tasks you are missing.
- If a task changes while you are editing it, saving keeps both: only the fields you changed are applied.

## Reminder limits

A date and a time are required. Two alerts and a ten-minute snooze are available. Masar checks about every 15 seconds while Obsidian is running, and on return looks for reminders missed in the last 24 hours. Desktop notifications can be turned on from the planning alerts view.

**Do not rely on the plugin alone for an Android alert when Obsidian is closed or restricted in the background.** Export the task from its details to get a 30-minute calendar event in `Masar Calendar/`, import it into your calendar and check its alert. There is no two-way calendar sync.

## Privacy and backup

- Data stays in your vault: the board note (or your task list), audio in `Masar Audio/`, calendar exports in `Masar Calendar/`. The plugin asks for no account or API key and sends nothing anywhere.
- Your sync service may move notes and attachments. Keep a backup. Avoid editing the record lines of a board note by hand; if the plugin is missing you can write a line under the inbox heading.
- Community plugins run with Obsidian's permissions. See the [security guide](https://obsidian.md/help/Extending%2BObsidian/Plugin%2Bsecurity) and review the release files before enabling.
- Icons are from Lucide; the license notice is at the top of `main.js` and in `LICENSE-lucide.txt`.
