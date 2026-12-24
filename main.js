/*
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
"use strict";
const states = {
  inbox: ["الوارد", "Inbox", "#536685"],
  ready: ["جاهز", "CircleDashed", "#356BC2"],
  doing: ["الآن", "CircleDot", "#087866"],
  waiting: ["بانتظار", "Clock3", "#AA5C13"],
  later: ["لاحقًا", "Bookmark", "#845ABB"],
  done: ["تمّ", "CircleCheck", "#288050"],
};
const order = ["inbox", "ready", "doing", "waiting", "done", "later"];
const levels = ["بلا أولوية", "عادية", "مهمّة", "عاجلة"];
const newId = () =>
  globalThis.crypto?.randomUUID?.() || "m" + Date.now().toString(36) + Math.random().toString(36).slice(2);
const stamp = () => new Date().toISOString();
function makeTask(title, props = {}, at = stamp(), kind = "new") {
  const task = {
    id: newId(),
    title,
    area: "",
    status: "inbox",
    next: "",
    note: "",
    priority: 0,
    due: "",
    owner: "",
    follow: "",
    archived: false,
    ...props,
  };
  task.history = [{ to: task.status, at, kind }];
  return task;
}
const serial = (x) =>
  JSON.stringify(x).replaceAll("%", "\\u0025").replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");
const tidy = (t) =>
  t
    .replace(/[\r\n]+/g, " ")
    .replace(/[\[\]*%#<>|_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
function taskLine(task) {
  const clean = { ...task };
  delete clean.raw;
  const lead = task.archived ? "مؤرشفة" : states[task.status][0];
  const words = [lead, tidy(task.title), tidy(task.area), task.due].filter(Boolean);
  return (
    "- " +
    words.join(" · ") +
    (audioPath(task.audio) ? " [[" + task.audio + "|تسجيل صوتي]]" : "") +
    " %%masar:" +
    serial(clean) +
    "%%"
  );
}
const BEGIN = "%% مسار | بداية السجل %%",
  END = "%% مسار | نهاية السجل %%";
function noteText(tasks) {
  return [
    "---",
    "cssclasses:",
    "  - masar-page",
    "---",
    "",
    "```masar-board",
    "v1",
    "```",
    "",
    "## الوارد",
    "",
    "## سجل المهام",
    "",
    BEGIN,
    ...tasks.map(taskLine),
    END,
    "",
  ].join("\n");
}
function readBoard(data) {
  const lines = data.split(/\r?\n/),
    start = lines.indexOf(BEGIN),
    end = lines.indexOf(END);
  if (
    start < 0 ||
    end <= start ||
    lines.lastIndexOf(BEGIN) !== start ||
    lines.lastIndexOf(END) !== end ||
    !lines.includes("```masar-board")
  )
    throw Error("علامات اللوحة غير مكتملة. احتفظ بنسخة من الملاحظة قبل متابعة التحرير.");
  const entries = new Map(),
    pending = [];
  for (let n = start + 1; n < end; n++) {
    const line = lines[n];
    if (!line.trim()) continue;
    const tag = line.match(/ %%masar:(\{.*\})%%\s*$/);
    if (!tag) throw Error("سطر غير معروف داخل السجل. انقله إلى الوارد. لم يُعدَّل الملف.");
    let t;
    try {
      t = JSON.parse(tag[1]);
    } catch {
      throw Error("تعذّرت قراءة بيانات إحدى المهام. لم يُعدّل الملف.");
    }
    if (
      !/^[a-z0-9-]+$/i.test(t.id) ||
      entries.has(t.id) ||
      !Object.hasOwn(states, t.status) ||
      !Array.isArray(t.history) ||
      typeof t.title !== "string" ||
      !t.history.every((h) => Object.hasOwn(states, h.to) && (!h.from || Object.hasOwn(states, h.from)))
    )
      throw Error("بيانات متعارضة. راجع نسخ المزامنة قبل الحفظ.");
    entries.set(t.id, { n, t });
  }
  const section = lines.indexOf("## الوارد");
  if (section >= 0)
    for (let n = section + 1; n < start; n++) {
      if (/^#{1,6} /.test(lines[n])) break;
      const line = lines[n],
        v = line
          .trim()
          .replace(/^[-*+]($|\s+)(?:\[ \]\s+)?/, "")
          .trim();
      if (!v) continue;
      let hash = 2166136261;
      for (const ch of line) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
      let id = "raw-" + (hash >>> 0).toString(36);
      while (entries.has(id)) id += "a";
      const m = v.match(/^(\d{4}-\d\d-\d\d \d\d:\d\d) · (.+)$/);
      const t = makeTask(m ? m[2] : v, { id, raw: line }, m ? m[1].replace(" ", "T") : null, "capture");
      pending.push(t);
      entries.set(id, { n, t });
    }
  return {
    lines,
    start,
    end,
    entries,
    areas: readAreas(
      lines,
      Array.from(entries.values(), (e) => e.t),
      start,
    ),
    tasks: pending.concat(
      Array.from(entries.values())
        .filter((e) => !e.t.raw)
        .map((e) => e.t),
    ),
  };
}
// The task may have changed (sync, typing in the note) since the user opened it:
// keep the current one and apply only what the user changed (previous -> next).
function rebase(previous, next, current) {
  const t = { ...current };
  for (const k of new Set([...Object.keys(previous), ...Object.keys(next)]))
    if (k !== "history" && k !== "id" && JSON.stringify(previous[k]) !== JSON.stringify(next[k]))
      t[k] = next[k];
  t.history = current.history.concat(next.history.slice(previous.history.length));
  return t;
}
function updateNote(text, previous, next) {
  if (next?.type === "area-operation") return updateAreas(text, next);
  const { entries, lines, start } = readBoard(text);
  const row = entries.get(next.id);
  if (next.type === "delete") {
    if (!row) throw Error("انحذفت المهمة من قبل.");
    lines.splice(row.n, 1);
    return lines.join(text.includes("\r\n") ? "\r\n" : "\n");
  }
  if (previous ? !row : row)
    throw Error("انحذفت المهمة أو تغيّرت هويتها. انسخ نصك قبل إغلاق التفاصيل.");
  if (previous) next = rebase(previous, next, row.t);
  if (!next.title.trim() || !Object.hasOwn(states, next.status)) throw Error("اكتب عنوانًا للمهمة.");
  if (next.status === "doing" && !next.archived) {
    const busy = Array.from(entries.values()).find(
      (e) => !e.t.archived && e.t.status === "doing" && e.t.id !== next.id,
    );
    if (busy)
      throw Error(
        "تعمل الآن على «" + busy.t.title + "». سجّل أين توقفت وانقلها إلى جاهز أو انتظار قبل البدء بأخرى.",
      );
  }
  const successor = previous ? followUp(previous, next, Array.from(entries.values())) : null;
  if (previous && !row.t.raw) {
    if (lines[row.n] !== taskLine(row.t))
      throw Error("عُدّل سطر المهمة يدويًا. احفظ التعديل في الوارد قبل استعادة سطر السجل.");
    lines[row.n] = taskLine(next);
  } else {
    lines.splice(start + 1, 0, taskLine(next));
    if (row) lines.splice(row.n, 1);
  }
  if (successor) lines.splice(lines.indexOf(BEGIN) + 1, 0, taskLine(successor));
  return lines.join(text.includes("\r\n") ? "\r\n" : "\n");
}
// ---------- A plain Markdown task list as the board's data: one file, no copy ----------
// "## section" is the area, "N. [ ] title" is a task, indented lines under it are its
// subtasks and notes. The board rewrites only the lines of the task the user changed.
const marks = { ready: "جاهز", doing: "شغال", waiting: "مستني", later: "موقوفة" };
const CANCELLED = "ملغاة",
  DONE_SECTION = "خلصت أو انلغت",
  INBOX_SECTION = "أفكار عابرة";
const priorities = ["", "عادية", "مهمة", "عاجلة"];
const extras = { next: "التالي", owner: "بانتظار", follow: "متابعة" };
const TASK = /^(\d+\.|[-*]) \[([ xX])\] (.*)$/;
const SUB = /^\s+(?:[-*]|\d+\.) \[([ xX])\] (.*)$/;
const EXTRA = /^\s+- (التالي|بانتظار|متابعة): (.*)$/;
const AUDIO = /^\s+- \[\[(Masar Audio\/[^|\]]+)(?:\|[^\]]*)?\]\]\s*$/;
const META = /\s+(#[^\s#]+|📅\s*\d{4}-\d\d-\d\d(?:\s+\d\d:\d\d)?|✅\s*\d{4}-\d\d-\d\d)\s*$/;
const plain = (s) =>
  s
    .replace(/\*\*|`/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim();
function parseTask([, marker, box, rest], children, section) {
  let status = box === " " ? "inbox" : "done",
    archived = false;
  const mark = rest.match(/^\[(جاهز|شغال|مستني|موقوفة|خلصت|ملغاة)\]\s*/);
  if (mark) {
    rest = rest.slice(mark[0].length);
    if (mark[1] === CANCELLED) archived = true;
    else if (box === " ")
      status = Object.keys(marks).find((k) => marks[k] === mark[1]) || "done";
  }
  let priority = 0,
    due = "",
    time = "",
    doneAt = "",
    m;
  const tags = [];
  while ((m = rest.match(META))) {
    const x = m[1];
    rest = rest.slice(0, m.index);
    if (x[0] === "#") {
      const p = x.startsWith("#أولوية/") ? priorities.indexOf(x.slice(8).replace(/\u0651/g, "")) : -1;
      if (p > 0) priority = p;
      else tags.unshift(x.slice(1));
    } else {
      const d = x.match(/\d{4}-\d\d-\d\d/)[0];
      if (x.startsWith("✅")) doneAt = d;
      else {
        due = d;
        time = x.match(/\d\d:\d\d$/)?.[0] || "";
      }
    }
  }
  const t = {
    id: "",
    num: parseInt(marker) || 0,
    file: true,
    md: rest.trim(),
    title: plain(rest),
    area: section === INBOX_SECTION || section === DONE_SECTION ? "" : section,
    status,
    archived,
    priority,
    due,
    time,
    doneAt,
    tags: tags.join(" "),
    next: "",
    owner: "",
    follow: "",
    note: "",
    repeat: "none",
    subtasks: [],
  };
  const notes = [];
  for (const line of children) {
    let c;
    if ((c = line.match(SUB))) t.subtasks.push({ title: c[2].trim(), done: c[1] !== " " });
    else if ((c = line.match(EXTRA))) t[Object.keys(extras).find((k) => extras[k] === c[1])] = c[2].trim();
    else if ((c = line.match(AUDIO))) t.audio = c[1];
    else notes.push(line.replace(/^ {1,5}/, ""));
  }
  t.note = notes.join("\n");
  // No history in a plain list: only the completion date, when the line carries one.
  t.history = [{ to: status, at: doneAt ? doneAt + "T12:00:00" : null, kind: doneAt ? "move" : "initial" }];
  return t;
}
function readTasks(data) {
  const lines = data.split(/\r?\n/),
    rows = [],
    seen = new Map(),
    areas = [],
    urgent = new Set();
  const marked = [false, false, false];
  let section = "",
    sub = "",
    group = "",
    groupAt = 0;
  for (let n = 0; n < lines.length; n++) {
    const heading = lines[n].match(/^(##|###|####) (.+)$/);
    if (heading) {
      const level = heading[1].length - 2,
        name = headName(heading[2]);
      if (!level) {
        section = name;
        sub = group = "";
      } else if (level === 1) sub = group = plain(name);
      else group = sub ? sub + SEP + plain(name) : plain(name);
      marked[level] = /#أولوية\/عاجلة\s*$/.test(heading[2]) && section !== INBOX_SECTION && section !== DONE_SECTION;
      marked.fill(false, level + 1);
      if (marked[level]) urgent.add(pathKey(section, group));
      groupAt = n;
    }
    const m = lines[n].match(TASK);
    if (!m) continue;
    let end = n + 1;
    while (end < lines.length && /^\s+\S/.test(lines[end])) end++;
    const t = parseTask(m, lines.slice(n + 1, end), section);
    // under: urgent because one of its categories is, not by its own line.
    Object.assign(t, { group, groupAt, under: marked.includes(true) });
    if (t.title) {
      let hash = 2166136261;
      for (const ch of t.title) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619);
      const key = "f-" + (hash >>> 0).toString(36),
        k = seen.get(key) || 0;
      seen.set(key, k + 1);
      t.id = k ? key + "-" + k : key;
      rows.push({ n, end, section, t });
      if (t.area && !areas.includes(t.area)) areas.push(t.area);
    }
    n = end - 1;
  }
  return { lines, rows, areas, urgent: [...urgent], tasks: rows.map((r) => r.t) };
}
const oneLine = (s) => String(s).replace(/[\r\n]+/g, " ").trim();
// A category path is "sub" or "sub › sub-sub" (### and #### headings).
const SEP = " › ",
  URGENT = " #أولوية/عاجلة";
const headName = (s) => s.replace(/\s+#أولوية\/\S+\s*$/, "").trim();
const headLevel = (l) => l.match(/^(#{1,4}) /)?.[1].length || 9;
const pathKey = (area, group) => (group ? area + SEP + group : area);
const isHot = (t) => t.priority === 3 || !!t.under;
function headEnd(lines, at) {
  let j = at + 1;
  while (j < lines.length && headLevel(lines[j]) > headLevel(lines[at])) j++;
  return j;
}
// The heading of a category path, as far as it exists: [its line, sub-levels found].
function findHead(lines, area, path) {
  let at = lines.findIndex((l) => headLevel(l) === 2 && headName(l.slice(3)) === (area || INBOX_SECTION)),
    found = 0;
  while (at >= 0 && found < path.length) {
    const end = headEnd(lines, at);
    let j = at + 1;
    while (j < end && !(headLevel(lines[j]) === found + 3 && plain(headName(lines[j].slice(found + 4))) === path[found])) j++;
    if (j === end) break;
    at = j;
    found++;
  }
  return [at, found];
}
// Every category and sub-category that holds tasks, parents before children.
function categoryPaths(tasks) {
  const seen = new Map();
  for (const t of tasks) {
    if (!t.area) continue;
    if (!seen.has(t.area)) seen.set(t.area, new Set());
    const parts = t.group ? t.group.split(SEP) : [];
    for (let i = 1; i <= parts.length; i++) seen.get(t.area).add(parts.slice(0, i).join(SEP));
  }
  return seen;
}
// The options of a category picker, for the add dialog and the edit form.
// A value is [area, group, isNew]; a new one takes its name from the field beside it.
function pickerOptions(doc, select, tasks, area = "", group = "") {
  const option = (value, text) =>
    Object.assign(doc.createElement("option"), { value: JSON.stringify(value), textContent: text });
  select.replaceChildren(option(["", "", false], INBOX_SECTION + " (بدون تصنيف)"), option([null, "", true], "＋ تصنيف جديد"));
  for (const [name, groups] of categoryPaths(tasks)) {
    const box = Object.assign(doc.createElement("optgroup"), { label: name });
    box.append(option([name, "", false], name + " (عام)"));
    const all = [...groups];
    for (const top of all.filter((g) => !g.includes(SEP))) {
      box.append(option([name, top, false], name + SEP + top));
      for (const g of all.filter((g) => g.startsWith(top + SEP))) box.append(option([name, g, false], name + SEP + g));
      box.append(option([name, top, true], "＋ فرعي فرعي جديد تحت " + top));
    }
    box.append(option([name, "", true], "＋ تصنيف فرعي جديد في " + name));
    select.append(box);
  }
  const wanted = JSON.stringify([area, group, false]);
  if ([...select.options].some((o) => o.value === wanted)) select.value = wanted;
}
// The chosen category, or null when a new one still needs its name.
function resolvePath(value, typed) {
  const [area, group, isNew] = JSON.parse(value);
  if (!isNew) return { area, group };
  const name = plain(oneLine(typed).replace(/[›#]/g, " ")).replace(/\s+/g, " ").trim();
  if (!name) return null;
  return area === null ? { area: name, group: "" } : { area, group: group ? group + SEP + name : name };
}
function headLine(marker, t, title) {
  const mark = t.archived ? CANCELLED : marks[t.status];
  return [
    marker,
    t.status === "done" ? "[x]" : "[ ]",
    mark && "[" + mark + "]",
    title,
    t.priority && "#أولوية/" + priorities[t.priority],
    ...String(t.tags || "")
      .split(/[\s,،#]+/)
      .filter(Boolean)
      .map((x) => "#" + x),
    t.due && "📅 " + t.due + (t.time ? " " + t.time : ""),
    t.status === "done" && t.doneAt && "✅ " + t.doneAt,
  ]
    .filter(Boolean)
    .join(" ");
}
const noteLines = (note) =>
  String(note || "")
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => "     " + (/^\s|^([-*+]|\d+\.) /.test(l) ? l : "- " + l));
const subLine = (s) => "     - [" + (s.done ? "x" : " ") + "] " + oneLine(s.title);
// Where a new or moved task goes: the top of a section that has sub-headings, else its end.
function placeTask(lines, area, block, group = "") {
  const name = area || INBOX_SECTION,
    path = group ? group.split(SEP) : [];
  let [at, found] = findHead(lines, area, path);
  if (at < 0) {
    const firstTask = lines.findIndex((l) => TASK.test(l));
    let spot = area ? lines.findIndex((l) => l.trim() === "## " + DONE_SECTION) : firstTask;
    if (!area) while (spot > 0 && !lines[spot].startsWith("## ")) spot--;
    if (spot < 0) spot = lines.length;
    lines.splice(spot, 0, "## " + name, "");
    at = spot;
    found = 0;
  }
  const stop = headEnd(lines, at);
  if (found < path.length) {
    // Headings that do not exist yet go at the end of their parent.
    let e = stop;
    while (e > at + 1 && !lines[e - 1].trim()) e--;
    const heads = path.slice(found).flatMap((part, k) => ["", "#".repeat(found + k + 3) + " " + part]);
    lines.splice(e, 0, ...heads, "", ...block);
    return;
  }
  // A task goes after the category's own tasks, before its sub-categories.
  let child = at + 1;
  while (child < stop && headLevel(lines[child]) === 9) child++;
  if (!path.length && child < stop) {
    lines.splice(child, 0, ...block, "");
    return;
  }
  let e = child;
  while (e > at + 1 && !lines[e - 1].trim()) e--;
  lines.splice(e, 0, ...(e === at + 1 ? [""] : []), ...block);
}
function updateTasks(text, previous, next) {
  if (next?.type === "area-operation") throw Error("التصنيفات هي عناوين الأقسام: عدّلها من الملف نفسه.");
  const { lines, rows } = readTasks(text);
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  if (next.type === "delete") {
    // Exact id only: matching by number could remove a different task after a sync.
    const row = rows.find((r) => r.t.id === next.id);
    if (!row) throw Error("تغيّرت المهمة أو انحذفت. افتحها من جديد.");
    lines.splice(row.n, row.end - row.n);
    return lines.join(eol);
  }
  if (next.type === "urgent-head") {
    const path = next.group ? next.group.split(SEP) : [];
    const [at, found] = findHead(lines, next.area, path);
    if (!next.area || at < 0 || found < path.length) throw Error("تغيّر التصنيف في الملف. حاول مرة ثانية.");
    lines[at] = "#".repeat(headLevel(lines[at])) + " " + headName(lines[at].replace(/^#+ /, "")) + (next.urgent ? URGENT : "");
    return lines.join(eol);
  }
  if (!next.title.trim() || !Object.hasOwn(states, next.status)) throw Error("اكتب عنوانًا للمهمة.");
  if (!previous) {
    const marker = Math.max(0, ...rows.map((r) => r.t.num)) + 1 + ".";
    const t = { ...next, doneAt: next.status === "done" ? today() : "" };
    placeTask(lines, t.area, [
      headLine(marker, t, oneLine(t.title)),
      ...noteLines(t.note),
      ...(t.subtasks || []).map(subLine),
      ...(audioPath(t.audio) ? ["     - [[" + t.audio + "|تسجيل صوتي]]"] : []),
    ], t.group);
    const saved = readTasks(lines.join(eol)).rows.filter((r) => r.t.title === plain(oneLine(t.title)));
    if (saved.length) next.id = saved.at(-1).t.id;
    return lines.join(eol);
  }
  // Same title first; a title changed elsewhere is still found by its number.
  const row =
    rows.find((r) => r.t.id === previous.id) ||
    rows.find((r) => previous.num && r.t.num === previous.num && r.t.area === previous.area);
  if (!row) throw Error("انحذفت المهمة من الملف. انسخ نصك قبل إغلاق التفاصيل.");
  const old = row.t,
    t = rebase(previous, next, old);
  if (t.status === "done" && old.status !== "done") t.doneAt = today();
  if (row.section === DONE_SECTION && old.archived && !t.archived) t.area = old.area;
  const block = lines.slice(row.n, row.end);
  const headKeys = ["title", "status", "archived", "priority", "due", "time", "tags"];
  if (headKeys.some((k) => (t[k] || "") !== (old[k] || "")))
    block[0] = headLine(block[0].match(TASK)[1], t, t.title === old.title ? old.md : oneLine(t.title));
  // Subtasks are matched by title, so lines added elsewhere in the meantime survive.
  const before = previous.subtasks || [],
    after = next.subtasks || [];
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    const at = (title) => block.findIndex((l, i) => i && l.match(SUB)?.[2].trim() === title);
    for (const s of before) {
      const i = at(s.title),
        now = after.find((a) => a.title === s.title);
      if (i < 0) continue;
      if (!now) block.splice(i, 1);
      else if (now.done !== s.done) block[i] = block[i].replace(/\[[ xX]\]/, now.done ? "[x]" : "[ ]");
    }
    for (const s of after) if (!before.some((b) => b.title === s.title) && at(s.title) < 0) block.push(subLine(s));
  }
  const isNote = (l, i) => i && !SUB.test(l) && !EXTRA.test(l) && !AUDIO.test(l);
  if ((t.note || "") !== (old.note || "")) {
    let at = block.findIndex(isNote);
    for (let i = block.length - 1; i > 0; i--) if (isNote(block[i], i)) block.splice(i, 1);
    block.splice(at < 0 ? block.length : at, 0, ...noteLines(t.note));
  }
  for (const [key, label] of Object.entries(extras)) {
    if ((t[key] || "") === (old[key] || "")) continue;
    const i = block.findIndex((l, j) => j && l.match(EXTRA)?.[1] === label),
      line = t[key] ? ["     - " + label + ": " + oneLine(t[key])] : [];
    if (i < 0) block.push(...line);
    else block.splice(i, 1, ...line);
  }
  if (t.area !== old.area || (t.group || "") !== (old.group || "")) {
    lines.splice(row.n, row.end - row.n);
    placeTask(lines, t.area, block, t.group);
  } else lines.splice(row.n, row.end - row.n, ...block);
  const result = lines.join(eol);
  const saved = readTasks(result).rows.filter((r) => r.t.title === plain(oneLine(t.title)));
  next.id = (saved.find((r) => r.t.num === old.num) || saved[0])?.t.id || next.id;
  return result;
}
function change(t, patch, at = stamp()) {
  const n = { ...t, ...patch, history: [...t.history] };
  if (t.status !== n.status)
    n.history.push({
      from: t.status,
      to: n.status,
      at,
      kind: "move",
      memo: n.status === "waiting" ? n.owner : n.next,
    });
  if (t.archived !== n.archived)
    n.history.push({ to: n.status, at, kind: n.archived ? "archive" : "restore" });
  if (n.id.startsWith("raw-")) delete n.raw;
  return n;
}
const esc = (x) =>
  latinDigits(x).replace(
    /[<>&"']/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c],
  );
const fmt = (date, opts) =>
  new Intl.DateTimeFormat("ar-EG-u-nu-latn", { ...opts, numberingSystem: "latn" }).format(date);
const clockText = (at) =>
  at && !isNaN(Date.parse(at))
    ? fmt(new Date(at), {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "وقت غير محدد";
const today = () => {
  let d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const dateText = (x) =>
  x === today()
    ? "اليوم"
    : !isNaN(Date.parse(x))
      ? fmt(new Date(x + "T12:00"), { month: "short", day: "numeric" })
      : "";
const count = (x) => Number(x).toLocaleString("en-US");
const icon = (k, size = 17) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k] || ""}</svg>`;
const btn = (act, name, svg, klass = "square", more = "") =>
  `<button type="button" data-a="${act}" class="${klass}" title="${name}" aria-label="${name}" ${more}>${icon(svg, 18)}</button>`;
const swatch = (s) => `style="--hue:${states[s][2]}"`;
const badge = (s) => `<span class="badge" ${swatch(s)}>${icon(states[s][1], 15)}${states[s][0]}</span>`;
const options = (values, sel) =>
  values
    .map(
      ([v, k]) =>
        `<option value="${esc(v)}" ${String(sel) === String(v) ? "selected" : ""}>${esc(k)}</option>`,
    )
    .join("");
const choices = (s, short = false) =>
  options(
    order.map((k) => [k, states[k][0]]),
    s,
  );
const actionText = {
  inbox: ["ready", "جهّز المهمة"],
  ready: ["doing", "ابدأ الآن"],
  doing: ["done", "إنهاء المهمة"],
  waiting: ["ready", "انتهى الانتظار"],
  done: ["ready", "إعادة فتح"],
  later: ["ready", "انقل إلى جاهز"],
};
const eventName = (h) =>
  ({
    initial: "أُضيفت من قائمتك",
    new: "أُضيفت المهمة",
    capture: "التقاط سريع",
    archive: "أُرشفت",
    restore: "استُعيدت",
  })[h.kind] || "تغيّرت الحالة";
function journey(h) {
  if (h.kind === "archive" || h.kind === "restore")
    return `${badge(h.to)} <span class="small">${eventName(h)}</span>`;
  return `${h.from ? badge(h.from) : `<span class="small">${eventName(h)}</span>`}${icon("ArrowLeft", 14)}${badge(h.to)}`;
}
function timeline(events, global = false) {
  return `<div class="timeline">${events
    .map(
      ({ h, t }) => `<div class="event" ${swatch(h.to)}>
  <i></i><div>${global ? `<button class="event-title" data-a="open" data-id="${t.id}">${esc(t.title)}</button>` : ""}
  <div class="journey">${journey(h)}</div>
  ${h.memo ? `<div class="memo">${esc(h.memo)}</div>` : ""}
  <time>${clockText(h.at)}</time></div></div>`,
    )
    .join("")}</div>`;
}
function nextDate(t) {
  return [t.due, t.status === "waiting" ? t.follow : ""].filter(Boolean).sort()[0] || "";
}
// the trial import's "number in my task file" line is noise in the list
const subsText = (t) =>
  [
    ...(t.file ? t.subtasks.map((s) => (s.done ? "☑ " : "☐ ") + s.title) : []),
    (t.note || "").replace(/^رقمها بمهامي: \d+\n?/, ""),
  ]
    .join("\n")
    .replace(/\*\*/g, "")
    .trim();
function row(t, card = false, isSelected = false, draggable = card) {
  let d = nextDate(t),
    late = overdue(t) || (d && d < today() && t.status !== "done");
  const last = t.history.filter((h) => h.from).at(-1);
  return `<article class="task ${card ? "card" : ""} ${isSelected ? "chosen" : ""} ${isHot(t) ? "urgent" : ""}" data-id="${t.id}" ${draggable ? 'draggable="true"' : ""}>
 <button type="button" class="row-body" data-a="open">
 <span class="maincopy"><span class="title">${t.priority >= 2 ? `<span class="flag p${t.priority}" title="${levels[t.priority]}">${icon("Flag", 15)}</span>` : ""}${esc(t.title)}</span>
 ${t.next || (t.status === "waiting" && t.owner) ? `<span class="summary">${esc(t.status === "waiting" && t.owner ? "بانتظار " + t.owner : t.next)}</span>` : ""}
 <span class="meta">${audioPath(t.audio) ? `<span class="audio-label">${icon("AudioLines", 15)} صوت</span>` : ""}${t.area ? `<span class="where">${icon("Folder", 13)}${esc(t.area)}${t.group ? " · " + esc(t.group) : ""}</span>` : ""}
 ${d ? `<span class="${late ? "late" : ""}">${icon("CalendarDays", 13)}${d === t.follow ? "متابعة " : ""}${dateText(d)} ${d === t.due ? esc(t.time) : ""}${offsets(t).length ? icon("Bell", 13) : ""}</span>` : ""}
 ${last ? `<span>${icon("History", 13)}من ${states[last.from][0]}</span>` : ""}
 ${t.archived ? "مؤرشفة" : ""}</span>
 ${subsText(t) ? `<span class="notes subs">${esc(subsText(t))}</span>` : ""}</span>
 </button>
 <button type="button" class="flagbtn" data-a="hot" aria-pressed="${t.priority === 3}" aria-label="عاجل" title="عاجل">${icon("Flag", 15)}</button>
 <div class="inline-state">${badge(t.status)}${icon("ChevronDown", 13)}<select aria-label="تغيير حالة ${esc(t.title)}" data-switch="${t.id}">${choices(t.status)}</select></div>
 </article>`;
}
function detail(t, drawer = false, edit = false, media = null) {
  if (!t) return "";
  const [next, action] = actionText[t.status],
    hist = t.history.slice().reverse();
  const close = drawer ? btn("close", "إغلاق", "X") : "";
  const header = `<div class="panehead"><span>${icon("Route", 19)}${edit ? "تعديل المهمة" : "مسار المهمة"}</span><span>${!edit ? btn("edit", "تعديل", "Pencil") + btn("archive", t.archived ? "استعادة" : "أرشفة", t.archived ? "ArchiveRestore" : "Archive") : ""}${close}</span></div>`;
  if (edit)
    return (
      header +
      `<form id="edit" class="edit">
  <label>المهمة<textarea required name="title" rows="2">${esc(t.title)}</textarea></label>
  <div class="pair"><label>الحالة<select name="status">${choices(t.status)}</select></label><label>الأولوية<select name="priority">${options(
    levels.map((x, i) => [i, x]),
    t.priority,
  )}</select></label></div>
  <label>الخطوة التالية أو نقطة الرجوع<textarea name="next" placeholder="وين وقفت؟ شو أول إشي رح تعمله؟" rows="2">${esc(t.next)}</textarea></label>
  <div class="pair">${t.file ? `<label>التصنيف<select name="path" data-area="${esc(t.area)}" data-group="${esc(t.group)}"></select><input type="text" name="newGroup" maxlength="64" placeholder="اسم التصنيف الجديد" aria-label="اسم التصنيف الجديد" hidden></label>` : `<label>التصنيف<input list="areas" name="area" value="${esc(t.area)}" placeholder="اختياري"></label>`}<label>الموعد<input type="date" lang="en-GB" dir="ltr" name="due" value="${esc(t.due)}"></label></div>
  ${scheduleForm(t)}<div class="pair"><label>بانتظار<input name="owner" value="${esc(t.owner)}" placeholder="شخص أو شرط"></label><label>موعد المتابعة<input type="date" lang="en-GB" dir="ltr" name="follow" value="${esc(t.follow)}"></label></div>
  <label>ملاحظات<textarea name="note" rows="3">${esc(t.note)}</textarea></label>
  <div class="actions"><button class="primary" type="submit">${icon("Check")}حفظ التعديلات</button><button type="button" data-a="cancel" class="outline">إلغاء</button></div>
 </form>`
    );
  return (
    header +
    `<div class="viewdetail">
 <div class="breadcrumb">${t.area ? esc(t.area) + (t.group ? SEP + esc(t.group) : "") : "غير مصنّف"} ${t.archived ? " · مؤرشفة" : ""}</div>
 <h2>${esc(t.title)}</h2>
 ${player(t, media)}<div class="props"><div class="inline-state">${badge(t.status)}${icon("ChevronDown", 14)}<select aria-label="الحالة الحالية" data-switch="${t.id}">${choices(t.status)}</select></div>
 <button type="button" class="flagbtn wide" data-a="hot" aria-pressed="${t.priority === 3}">${icon("Flag", 15)}عاجل</button>
 ${t.priority && t.priority !== 3 ? `<span class="flag p${t.priority}">${icon("Flag", 15)}${levels[t.priority]}</span>` : ""}
 </div>${scheduleDetail(t)}
 ${t.owner || t.follow ? `<div class="waitline">${icon("Clock3", 16)} ${esc([t.owner, t.follow].filter(Boolean).join(" · "))}</div>` : ""}
 <button class="step" data-a="edit-next"><small>${icon("CornerDownLeft", 15)} الخطوة التالية</small><span>${esc(t.next) || "أضف خطوة أو سجّل أين توقفت"}</span></button>
 ${t.note ? `<p class="notes">${esc(t.note)}</p>` : ""}
 <div class="actions">${
   t.archived
     ? `<button class="primary" data-a="archive">استعادة المهمة</button>`
     : `<button class="primary" data-a="move" data-to="${next}">${icon(next === "done" ? "Check" : next === "doing" ? "Play" : "ArrowLeft")}${action}</button>
 ${t.status !== "done" && t.status !== "doing" ? '<button class="outline" data-a="move" data-to="done">تمّ</button>' : ""}`
 }<button class="outline" data-a="delete" style="color:#b3261e">حذف</button></div>
 <div class="histtitle">${icon("History", 17)} سجل الحالة <span>${count(hist.length)}</span></div>
 ${timeline(hist.map((h) => ({ h, t })))}</div>`
  );
}

const defaultAreas = ["العمل"];
const latinDigits = (s) =>
  String(s ?? "").replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (x) => String(x.charCodeAt(0) & 15));
const areaKey = (s) => latinDigits(s).normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
const areaMatch = (t, key) => key === null || areaKey(t.area) === areaKey(key);
const uniqueAreas = (names) => {
  const seen = new Set();
  return names.filter((name) => {
    const key = areaKey(name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
const AREA_TAG = "%%masar-areas:";
function readAreas(lines, tasks, start) {
  const before = lines.slice(0, start);
  const markers = before.filter((line) => line.startsWith(AREA_TAG));
  let names = defaultAreas;
  if (markers.length) {
    try {
      if (markers.length > 1 || !markers[0].endsWith("%%")) throw Error();
      names = JSON.parse(markers[0].slice(AREA_TAG.length, -2));
      if (!Array.isArray(names) || !names.every((n) => typeof n === "string" && n.trim())) throw Error();
    } catch {
      throw Error("تعارضت بيانات التصنيفات. راجع نسخة المزامنة قبل الحفظ.");
    }
  }
  return uniqueAreas(names.concat(tasks.map((t) => t.area).filter(Boolean)));
}
function updateAreas(text, operation) {
  const parsed = readBoard(text),
    { lines, start, entries, areas } = parsed;
  const { before, after } = operation;
  const name = latinDigits(after).trim().replace(/\s+/g, " ");
  if (before === null && !name) throw Error("اكتب اسم التصنيف أولًا.");
  if (before !== null && !areas.includes(before)) throw Error("تغيّر التصنيف. حدّث اللوحة ثم أعد المحاولة.");
  if (
    name &&
    (["الكل", "كل التصنيفات", "غير مصنّف", "بدون تصنيف"].includes(name) ||
      areas.some((a) => a !== before && areaKey(a) === areaKey(name)))
  )
    throw Error("اختر اسمًا مختلفًا للتصنيف.");
  const names =
    before === null ? [...areas, name] : areas.map((a) => (a === before ? name : a)).filter(Boolean);
  if (before !== null) {
    const rows = [...entries.values()].filter((r) => areaMatch(r.t, before));
    if (JSON.stringify(rows.map((r) => r.t.id).sort()) !== JSON.stringify(operation.members.slice().sort()))
      throw Error("تغيّرت مهام التصنيف. راجعها قبل تكرار العملية.");
    for (const { n, t } of rows) {
      if (t.raw || lines[n] !== taskLine(t)) throw Error("تغيّر أحد الأسطر يدويًا. لم يتم تعديل التصنيفات.");
      lines[n] = taskLine({ ...t, area: name });
    }
  }
  const pos = lines.slice(0, start).findIndex((line) => line.startsWith(AREA_TAG));
  const line = AREA_TAG + serial(names) + "%%";
  if (pos === -1) lines.splice(start, 0, line);
  else lines[pos] = line;
  return lines.join(text.includes("\r\n") ? "\r\n" : "\n");
}
const areaStyles = new Map([
  [null, ["LayoutGrid", "#248176"]],
  ["", ["Inbox", "#637987"]],
  ["العمل", ["BriefcaseBusiness", "#4467b2"]],
]);
const palettes = [
  ["Folder", "#227961"],
  ["CodeXml", "#8163cc"],
  ["MoonStar", "#97712b"],
  ["LibraryBig", "#097d92"],
  ["BookOpen", "#227961"],
  ["GraduationCap", "#9a60b5"],
];
const flagCSS = "\n.flagbtn { flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-width: 36px; height: 36px; border: 1px solid var(--line); border-radius: 9px; background: var(--surface); color: var(--muted); cursor: pointer; font: inherit; font-size: 13px; }\n.flagbtn.wide { padding: 0 10px; }\n.flagbtn[aria-pressed=true], .hotchip[aria-pressed=true] { background: #b03a2e !important; border-color: #b03a2e !important; color: #fff !important; }\n.flagbtn[hidden] { display: none; }\n.task.urgent { border-inline-start: 4px solid #c0392b; }\n#capture .more-add { background: #e4f4ef; color: #095d50; }\n.hotmark { color: #c0392b; display: inline-flex; }\n.subhead { display: flex; align-items: center; gap: 8px; }\n";
const mapCSS = "\n.mindmap { position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--page); color: var(--ink); font-family: var(--ui); padding-top: env(safe-area-inset-top); }\n.mapbar, .mapsecs { display: flex; gap: 6px; padding: 6px 10px; overflow-x: auto; flex: none; }\n.mapbar button, .mapsecs button { flex: none; white-space: nowrap; min-height: 40px; min-width: 40px; padding: 4px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--ink); font: inherit; font-size: 13px; cursor: pointer; }\n.mapsecs button[aria-pressed=true] { background: var(--brand); border-color: var(--brand); color: #fff; }\n.canvas { flex: 1; min-height: 0; overflow: auto; touch-action: pan-x pan-y; overscroll-behavior: contain; padding: 20px; border-top: 1px solid var(--line); }\n.canvas > .branch { width: max-content; margin-inline: auto; }\n.leaves { display: grid; grid-template-columns: repeat(var(--cols), 220px); gap: 6px; padding: 6px; border: 1px dashed var(--accent, var(--brand)); border-radius: 12px; }\n.branch { display: flex; align-items: center; position: relative; }\n.kids { display: flex; flex-direction: column; position: relative; margin-inline-start: 24px; }\n.kids::before { content: \"\"; position: absolute; top: 50%; inset-inline-start: -24px; width: 24px; border-top: 2px solid var(--accent, var(--brand)); }\n.kids > .branch { padding-block: 3px; padding-inline-start: 18px; }\n.kids > .branch::before { content: \"\"; position: absolute; inset-inline-start: 0; top: 0; bottom: 0; border-inline-start: 2px solid var(--accent, var(--brand)); }\n.kids > .branch:first-child::before { top: 50%; }\n.kids > .branch:last-child::before { bottom: 50%; }\n.kids > .branch::after { content: \"\"; position: absolute; inset-inline-start: 0; top: 50%; width: 18px; border-top: 2px solid var(--accent, var(--brand)); }\n.canvas:focus, .canvas:focus-visible { outline: none; }\n.node { direction: rtl; flex: none; box-sizing: border-box; font: inherit; font-size: 14px; line-height: 1.5; text-align: right; white-space: nowrap; padding: 7px 12px; border: 2px solid var(--accent, var(--brand)); border-radius: 10px; background: var(--surface); color: var(--ink); cursor: pointer; }\n.node.root { background: var(--brand); color: #fff; font-size: 22px; font-weight: 700; cursor: default; }\n.node.cat { background: var(--accent); color: #fff; font-size: 17px; font-weight: 700; }\n.node.sub { font-weight: 700; }\n.node.leaf { width: 100%; white-space: normal; border-width: 1px; font-size: 13px; }\n.node.leaf.doing { border-width: 3px; }\n.node.hot { border-color: #c0392b; box-shadow: 0 0 0 2px #c0392b; }\n.nodebox, .leafbox { display: flex; align-items: center; gap: 4px; flex: none; }\n.leafbox .node { flex: 1; min-width: 0; }\n.pin { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: var(--muted); cursor: pointer; font: inherit; }\n.pin[aria-pressed=true] { background: #b03a2e; border-color: #b03a2e; color: #fff; }\n.mapbar button[aria-pressed=true] { background: #b03a2e; border-color: #b03a2e; color: #fff; }\n.node.leaf.done { opacity: .55; text-decoration: line-through; }\n";
function areaTabs(names, tasks, chosen, archived, urgent = new Set()) {
  const rows = tasks.filter((t) => !!t.archived === archived);
  return [null, ...names, ""]
    .map((name, index) => {
      const n = rows.filter((t) => areaMatch(t, name)).length;
      const [svg, tint] = areaStyles.get(name) || palettes[(index - 1) % palettes.length];
      const title = name === null ? "الكل" : name || "غير مصنّف";
      return `<button type="button" class="category" data-a="area" data-offset="${index}" aria-pressed="${chosen === name}" title="${esc(title)}" style="--accent:${tint}">${icon(svg, 16)}<span>${esc(title)}</span>${urgent.has(name) ? `<i class="hotmark">${icon("Flag", 13)}</i>` : ""}<b>${count(n)}</b></button>`;
    })
    .join("");
}

// The second row of tabs: the sub-categories of the chosen category. null shows all of it and "" the
// tasks that sit directly under it. A third level appears once its parent is chosen.
const groupMatch = (t, key) => key === null || t.group === key || (!!key && !!t.group?.startsWith(key + SEP));
// A tab's short name: no closing "(…)" and no "Prefix: " that a sibling repeats, unless two tabs would then read the same.
function shortGroup(group, groups) {
  const last = (g) => g.split(SEP).at(-1);
  const short = (g) => {
    const name = last(g).replace(/\s*\([^()]*\)$/, "") || last(g),
      prefix = name.match(/^[^:]+:\s*(?=\S)/)?.[0];
    return prefix && groups.some((o) => o !== g && last(o).startsWith(prefix)) ? name.slice(prefix.length) : name;
  };
  return groups.some((o) => o !== group && short(o) === short(group)) ? last(group) : short(group);
}
function groupTabs(area, tasks, chosen, archived, urgent) {
  const members = tasks.filter((t) => areaMatch(t, area)),
    rows = members.filter((t) => !!t.archived === archived),
    paths = [...(categoryPaths(members).get(area) || [])],
    top = chosen?.split(SEP)[0];
  if (!paths.length) return "";
  return [null, ...paths.filter((g) => !g.includes(SEP) || g.startsWith(top + SEP)), ...(members.some((t) => !t.group) ? [""] : [])]
    .map((key) => {
      const title = key === null ? "الكل" : key || "بدون فرعي";
      return `<button type="button" class="category" data-a="group" ${key === null ? "" : `data-group="${esc(key)}"`} aria-pressed="${chosen === key}" title="${esc(title)}"><span>${esc(key ? (key.includes(SEP) ? "› " : "") + shortGroup(key, paths) : title)}</span>${key && urgent.has(pathKey(area, key)) ? `<i class="hotmark">${icon("Flag", 13)}</i>` : ""}<b>${count(rows.filter((t) => groupMatch(t, key)).length)}</b></button>`;
    })
    .join("");
}

// Record only after a deliberate tap. The adapter stores the file in this vault.
const audioPath = (path) =>
  typeof path === "string" &&
  /^Masar Audio\/masar-[a-z0-9-]+\.(webm|mp4|m4a|ogg|wav|mp3|aac|3gp|opus|flac)$/i.test(path);
function audioExt(blob) {
  const mime = blob.type.split(";")[0].toLowerCase();
  return (
    {
      "audio/mp4": "m4a",
      "audio/x-m4a": "m4a",
      "audio/webm": "webm",
      "audio/ogg": "ogg",
      "audio/opus": "opus",
      "audio/wav": "wav",
      "audio/x-wav": "wav",
      "audio/mpeg": "mp3",
      "audio/aac": "aac",
      "audio/3gpp": "3gp",
      "audio/flac": "flac",
    }[mime] ||
    String(blob.name || "")
      .split(".")
      .at(-1)
      .toLowerCase()
  );
}
function player(task, media) {
  if (!audioPath(task.audio)) return "";
  const url = media?.url(task.audio);
  return `<div class="voicePlayer"><b>${icon("AudioLines", 17)} التسجيل الصوتي</b>${url ? `<audio controls dir="ltr" lang="en" preload="metadata" aria-label="تشغيل التسجيل" src="${url.replace(/[&"<>]/g, (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c])}"></audio>` : "<small>ملف الصوت غير متاح على هذا الجهاز بعد. تحقّق من مزامنة مجلد Masar Audio.</small>"}</div>`;
}
const micButton = () =>
  `<button type="button" class="voiceStart" title="تسجيل صوتي" aria-label="تسجيل صوتي">${icon("Mic", 20)}</button>`;
const voicePanel = () => `<div class="voicePanel" hidden>
 <span class="voiceStatus" role="status"></span>
 <button type="button" class="stopVoice">${icon("Square", 14)} إيقاف وحفظ</button>
 <button type="button" class="cancelVoice">إلغاء</button>
 <button type="button" class="pickVoice">${icon("Paperclip", 15)} إرفاق تسجيل</button>
 <button type="button" class="retryVoice">إعادة الحفظ</button>
 <input type="file" class="audioFile" accept="audio/*" hidden>
</div>`;
function bindVoice(root, media, { create, store, report, lock, heard }) {
  const $ = (s) => root.querySelector(s),
    mic = $(".voiceStart"),
    panel = $(".voicePanel"),
    file = $(".audioFile");
  const win = mic.ownerDocument.defaultView;
  let recorder = null,
    stream = null,
    watch = null,
    current = null,
    blob = null,
    session = 0,
    mode = "idle",
    disposed = false,
    transcribed = null;
  const stopTracks = () => {
    win.clearInterval(watch);
    watch = null;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  };
  function display(next, msg = "") {
    mode = next;
    if (disposed) return;
    panel.hidden = next === "idle";
    mic.disabled = next !== "idle";
    mic.setAttribute("aria-pressed", String(next === "recording"));
    $(".voiceStatus").textContent = msg;
    $(".stopVoice").hidden = next !== "recording";
    $(".cancelVoice").hidden = next === "saving";
    $(".pickVoice").hidden = next !== "fallback";
    $(".retryVoice").hidden = next !== "error";
    lock?.(next !== "idle" && next !== "fallback");
  }
  function cancel() {
    if (mode === "saving") return;
    ++session;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    stopTracks();
    current = null;
    recorder = null;
    blob = null;
    display("idle");
  }
  function unsupported(reason) {
    stopTracks();
    display("fallback", reason || "التسجيل المباشر غير متاح. أرفق ملفًا صوتيًا من جهازك.");
  }
  async function persist() {
    if (mode === "saving" || !current || !blob) return;
    if (!blob.size) {
      unsupported("التسجيل فارغ. تأكد من إذن الميكروفون.");
      return;
    }
    const ext = audioExt(blob);
    const path = "Masar Audio/masar-" + current.id + "." + ext;
    if (!audioPath(path)) {
      unsupported("صيغة الصوت غير مدعومة. اختر ملفًا بصيغة WebM أو M4A أو MP3.");
      return;
    }
    display("saving", "جارٍ حفظ التسجيل…");
    try {
      if (!current.audio) {
        await media.write(path, blob);
        current.audio = path;
      }
      if (media.transcribe && transcribed !== current) {
        transcribed = current;
        display("saving", "جارٍ تفريغ الكلام…");
        const text = await media.transcribe(blob).catch((e) => {
          report("تعذّر التفريغ، وانحفظ الصوت كما هو. " + (e.message || ""), true);
          return "";
        });
        // An open add window takes the text for review; otherwise it is filed straight away.
        if (text && heard && !disposed) {
          heard(text, current);
          current = null;
          blob = null;
          display("idle");
          return;
        }
        if (text) fillSpoken(current, text);
      }
      await store(current);
      current = null;
      blob = null;
      display("idle");
    } catch (e) {
      const text =
        "تعذّر حفظ " +
        (current.audio ? "المهمة. التسجيل محفوظ في Masar Audio." : "الصوت. ") +
        (e.message || "");
      display("error", text);
      report(text, true);
    }
  }
  function finish() {
    if (recorder?.state === "recording") {
      display("saving", "جارٍ إنهاء التسجيل…");
      recorder.stop();
      stopTracks();
    }
  }
  async function start() {
    if (mode !== "idle" || disposed) return;
    const run = ++session;
    if (!win.MediaRecorder || !win.navigator.mediaDevices?.getUserMedia) return unsupported();
    display("permission", "بانتظار إذن الميكروفون…");
    try {
      const input = await win.navigator.mediaDevices.getUserMedia({ audio: true });
      if (disposed || run !== session) {
        input.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = input;
      const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find((m) =>
        win.MediaRecorder.isTypeSupported?.(m),
      );
      const rec = new win.MediaRecorder(stream, mime ? { mimeType: mime } : undefined),
        parts = [];
      current = create();
      recorder = rec;
      rec.ondataavailable = (e) => {
        if (e.data.size && run === session) parts.push(e.data);
      };
      rec.onerror = () => {
        if (run === session) {
          ++session;
          stopTracks();
          unsupported("تعذّر إتمام التسجيل. جرّب مسجّل أوبسيديان أو أرفق ملفًا.");
        }
      };
      rec.onstop = () => {
        if (run !== session) return;
        stopTracks();
        recorder = null;
        blob = new win.Blob(parts, { type: rec.mimeType || parts[0]?.type || mime || "audio/webm" });
        mode = "ready";
        persist();
      };
      rec.start(1000);
      const at = Date.now();
      const tick = () => {
        const seconds = Math.floor((Date.now() - at) / 1000);
        display(
          "recording",
          "● تسجيل " +
            String(Math.floor(seconds / 60)).padStart(2, "0") +
            ":" +
            String(seconds % 60).padStart(2, "0"),
        );
      };
      tick();
      watch = win.setInterval(tick, 1000);
    } catch (e) {
      if (run === session)
        unsupported(
          e.name === "NotAllowedError"
            ? "اسمح لأوبسيديان باستخدام الميكروفون من إعدادات الجهاز، أو أرفق تسجيلًا."
            : "الميكروفون غير متاح حاليًا. أرفق تسجيلًا أو جرّب مسجّل أوبسيديان.",
        );
    }
  }
  mic.onclick = start;
  $(".stopVoice").onclick = finish;
  $(".cancelVoice").onclick = cancel;
  $(".pickVoice").onclick = () => file.click();
  $(".retryVoice").onclick = persist;
  file.onchange = () => {
    const f = file.files?.[0];
    file.value = "";
    if (!f || disposed || mode !== "fallback") return;
    current = create();
    blob = f;
    persist();
  };
  display("idle");
  return {
    start,
    dispose() {
      disposed = true;
      if (mode === "recording") finish();
      else if (mode !== "saving") cancel();
    },
  };
}
// Speech to text with tinyasr (the engine inside Mumli, GPL-3.0). Its files sit in the plugin's "asr"
// folder and are not part of the plugin; without them a recording is saved untranscribed, as before.
const ASR_FILES = ["tinyasr-relaxed.wasm", "tinyasr.wasm", "ar.tzf.gz", "silero_vad.onnx.gz"];
// Runs in a Worker so the screen never freezes; nothing leaves the device.
function asrWorker() {
  self.onmessage = async ({ data: { wasm, model, vad, pcm } }) => {
    try {
      const unzip = async (gz) =>
        new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      const [asr, voice] = await Promise.all([unzip(model), unzip(vad)]);
      const code = wasm.find((w) => WebAssembly.validate(w));
      const x = (await WebAssembly.instantiate(code, { env: { now: () => performance.now() / 1000 } })).instance.exports;
      const mem = () => new Uint8Array(x.memory.buffer);
      const str = (p) => {
        if (!p) return "";
        let e = p;
        while (mem()[e]) e++;
        return new TextDecoder().decode(mem().slice(p, e));
      };
      const put = (bytes) => {
        const p = x.tinyasr_alloc(bytes.length);
        mem().set(bytes, p);
        return [p, bytes.length];
      };
      const err = x.tinyasr_alloc(512);
      mem()[err] = 0;
      const models = x.tinyasr_load(...put(asr), ...put(voice), err, 512);
      if (!models) throw new Error(str(err) || "load failed");
      const file = x.tinyasr_file_new(models, put(new TextEncoder().encode("ar\0"))[0], 4, err, 512);
      if (!file) throw new Error(str(err) || "start failed");
      let text = "";
      const drain = () => {
        for (let r; (r = x.tinyasr_file_next(file)); )
          for (const w of JSON.parse(str(r))) text += (w.join || !text ? "" : " ") + w.text;
      };
      // Five seconds at a time, so memory stays flat for long recordings.
      for (let off = 0; off < pcm.length; off += 80000) {
        const chunk = pcm.subarray(off, off + 80000);
        const p = x.tinyasr_alloc(chunk.length * 4);
        new Float32Array(x.memory.buffer, p, chunk.length).set(chunk);
        x.tinyasr_file_push(file, p, chunk.length);
        x.tinyasr_dealloc(p, chunk.length * 4);
        drain();
      }
      x.tinyasr_file_finish(file);
      drain();
      self.postMessage({ text: text.trim() });
    } catch (e) {
      self.postMessage({ error: String(e?.message || e) });
    }
  };
}
async function transcribe(adapter, dir, blob) {
  for (const f of ASR_FILES) if (!(await adapter.exists(dir + f))) return "";
  const [a, b, model, vad] = await Promise.all(ASR_FILES.map((f) => adapter.readBinary(dir + f)));
  const audio = new AudioContext({ sampleRate: 16000 });
  let pcm;
  try {
    pcm = (await audio.decodeAudioData(await blob.arrayBuffer())).getChannelData(0).slice();
  } finally {
    audio.close();
  }
  const url = URL.createObjectURL(new Blob([`(${asrWorker})()`], { type: "text/javascript" }));
  let worker;
  try {
    worker = new Worker(url);
    const out = await new Promise((resolve) => {
      worker.onmessage = (e) => resolve(e.data);
      worker.onerror = (e) => resolve({ error: e.message });
      worker.postMessage({ wasm: [a, b], model, vad, pcm });
    });
    if (out.error) throw Error(out.error);
    return out.text;
  } finally {
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}
const VOICE_TITLE = "تسجيل صوتي · ";
// First sentence is the title and the rest the details, like a message with a subject line.
const sentences = (text) => latinDigits(text).replace(/([.؟!])\s+/, "$1\n").split("\n");
function fillSpoken(task, text) {
  const lines = sentences(text);
  if (task.title.startsWith(VOICE_TITLE)) task.title = lines.shift();
  task.note = [task.note, ...lines].filter(Boolean).join("\n");
}
function voiceTask(text, area = "") {
  const when = stamp(),
    title =
      latinDigits(text).trim() ||
      VOICE_TITLE +
        fmt(new Date(when), {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
  return makeTask(title, { area: area || "" }, when);
}

const cycles = {
  none: "بدون تكرار",
  daily: "يوميًا",
  weekly: "أسبوعيًا",
  monthly: "شهريًا",
  yearly: "سنويًا",
};
const leadTimes = [
  ["", "بدون تنبيه"],
  ["0", "وقت المهمة"],
  ["5", "قبل 5 دقائق"],
  ["10", "قبل 10 دقائق"],
  ["15", "قبل 15 دقيقة"],
  ["30", "قبل 30 دقيقة"],
  ["60", "قبل ساعة"],
  ["120", "قبل ساعتين"],
  ["1440", "قبل يوم"],
  ["10080", "قبل أسبوع"],
];
function offsets(t) {
  return [
    ...new Set(
      [t.alert, t.otherAlert]
        .filter((x) => x !== "" && x != null && leadTimes.some(([v]) => v === String(x)))
        .map(Number),
    ),
  ];
}
function dueValue(t) {
  return t.due ? new Date(t.due + "T" + (t.time || "23:59") + ":00").getTime() : NaN;
}
const overdue = (t) => !t.archived && t.status !== "done" && dueValue(t) < Date.now();
function dueAlerts(tasks, now, sent) {
  const seen = new Set(sent),
    out = [];
  for (const task of tasks) {
    if (task.archived || task.status === "done" || !task.due || !task.time) continue;
    const due = dueValue(task),
      times = offsets(task).map((n) => due - n * 60000);
    if (task.snooze) times.push(Date.parse(task.snooze));
    const keys = times
      .filter((n) => Number.isFinite(n) && n <= now && n > now - 86400000)
      .map((n) => task.id + ":" + n)
      .filter((k) => !seen.has(k));
    if (keys.length) out.push({ task, keys });
  }
  return out;
}
function nextDue(t, now = today()) {
  if (!cycles[t.repeat] || t.repeat === "none" || !t.due) return "";
  const original = new Date(t.due + "T12:00");
  if (isNaN(original.getTime())) return "";
  let date = t.due,
    anchor = t.anchor || original.getDate();
  if (t.repeat === "daily") return addDay(date >= now ? date : now, date >= now ? 1 : 0);
  if (t.repeat === "weekly") {
    const dist = Math.ceil((Date.parse(now) - Date.parse(date)) / 604800000);
    return addDay(date, 7 * Math.max(1, dist));
  }
  let month = original.getMonth(),
    y = original.getFullYear();
  do {
    month += t.repeat === "yearly" ? 12 : 1;
    const last = new Date(y, month + 1, 0).getDate();
    date = localDay(new Date(y, month, Math.min(anchor, last), 12).toISOString());
  } while (date < now);
  return date;
}
function followUp(t, next, items) {
  if (t.status === "done" || next.status !== "done" || next.archived || next.successor) return null;
  let due = nextDue(next);
  if (!due) return null;
  if (due === today() && next.time && dueValue({ ...next, due }) < Date.now())
    due = nextDue({ ...next, due }, today());
  const series = next.series || next.id;
  if (items.some((i) => i.t.series === series && i.t.due === due)) return null;
  const fresh = makeTask(next.title, {
    status: "ready",
    due,
    area: next.area,
    priority: next.priority,
    next: next.next,
    note: next.note,
    series,
    anchor: next.anchor || Number(next.due.slice(-2)),
    repeat: next.repeat,
    time: next.time,
    alert: next.alert,
    otherAlert: next.otherAlert,
    habit: next.habit,
    subtasks: (next.subtasks || []).map((s) => ({ ...s, done: false })),
    tags: next.tags || "",
  });
  next.successor = fresh.id;
  next.series = series;
  return fresh;
}
function makeCalendar(t) {
  if (!Number.isFinite(dueValue(t)) || !t.time) throw Error("حدّد التاريخ والوقت أولًا");
  const escape = (s) =>
    String(s)
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/([;,])/g, "\\$1");
  const z = (date) =>
    date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Masar//Task//AR",
    "BEGIN:VEVENT",
    "UID:" + t.id + "@masar.local",
    "DTSTAMP:" + z(new Date()),
    "DTSTART:" + z(new Date(dueValue(t))),
    "DURATION:PT30M",
    "SUMMARY:" + escape(latinDigits(t.title)),
  ];
  for (const n of offsets(t))
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + escape(latinDigits(t.title)),
      "TRIGGER:" + (n ? "-PT" + n + "M" : "PT0S"),
      "END:VALARM",
    );
  lines.push("END:VEVENT", "END:VCALENDAR");
  const encoder = new TextEncoder();
  return (
    lines
      .map((line) => {
        let bytes = 0,
          r = "";
        for (const c of line) {
          const n = encoder.encode(c).length;
          if (bytes + n > 74) {
            r += "\r\n ";
            bytes = 1;
          }
          bytes += n;
          r += c;
        }
        return r;
      })
      .join("\r\n") + "\r\n"
  );
}
function scheduleForm(t) {
  if (t.file)
    return `<label>الوقت<input name="time" type="time" lang="en-GB" dir="ltr" value="${esc(t.time)}"></label><input type="hidden" name="repeat" value="none">
 <label>المهام الفرعية<textarea name="steps" rows="4" placeholder="كل خطوة في سطر">${esc(t.subtasks.map((s) => s.title).join("\n"))}</textarea></label>
 <label>وسوم<input name="tags" value="${esc(t.tags)}" placeholder="مثلاً توكنز"></label>`;
  return `<div class="pair"><label>الوقت<input name="time" type="time" lang="en-GB" dir="ltr" value="${esc(t.time)}"></label>
 <label>التنبيه<select name="alert">${options(leadTimes, t.alert ?? "")}</select></label></div>
 <div class="pair"><label>تنبيه إضافي<select name="otherAlert">${options(leadTimes, t.otherAlert ?? "")}</select></label>
 <label>التكرار<select name="repeat">${options(Object.entries(cycles), t.repeat || "none")}</select></label></div>
 <small class="helper">التنبيه داخل أوبسيديان أثناء تشغيله. للمنبّه الخارجي صدّر الموعد من التفاصيل بعد الحفظ.</small>
 <label class="checkline"><input type="checkbox" name="habit" ${t.habit ? "checked" : ""}> متابعة كعادة متكررة</label>
 <label>المهام الفرعية<textarea name="steps" rows="2" placeholder="كل خطوة في سطر">${esc((t.subtasks || []).map((s) => s.title).join("\n"))}</textarea></label>
 <label>وسوم<input name="tags" value="${esc(t.tags)}" placeholder="مثلاً اتصال، دراسة، قراءة"></label>`;
}
function scheduleValues(obj, prior) {
  if (obj.time && !obj.due) throw Error("حدّد تاريخ المهمة مع الوقت.");
  if (offsets(obj).length && (!obj.due || !obj.time)) throw Error("حدّد التاريخ والوقت حتى يعمل التنبيه.");
  obj.habit = !!obj.habit;
  if (obj.habit && obj.repeat === "none") obj.repeat = "daily";
  if (obj.repeat !== "none" && !obj.due) throw Error("حدّد تاريخًا لبدء التكرار.");
  if (obj.due !== prior.due || obj.repeat !== prior.repeat)
    obj.anchor = obj.due ? Number(obj.due.slice(-2)) : null;
  if (obj.due !== prior.due || obj.time !== prior.time || offsets(obj).join() != offsets(prior).join())
    obj.snooze = "";
  const old = [...(prior.subtasks || [])];
  obj.subtasks = obj.steps
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean)
    .map((title) => {
      const idx = old.findIndex((s) => latinDigits(s.title) === title);
      return idx === -1 ? { title, done: false } : old.splice(idx, 1)[0];
    });
  delete obj.steps;
  return obj;
}
function scheduleDetail(t) {
  const steps = t.subtasks || [];
  return `<div class="datebox">
 <button data-a="schedule">${icon("CalendarClock", 16)} ${t.due ? esc(t.due) + " " + esc(t.time) : t.file ? "تحديد موعد" : "تحديد موعد وتنبيه"} ${offsets(t).length ? icon("Bell", 15) : ""}</button>
 ${t.due && t.time && t.status !== "done" && !t.archived ? `<button data-a="calendar-export" title="تصدير موعد واحد للتقويم">${icon("CalendarPlus", 16)}تصدير</button>` : ""}
 </div>
 ${
   offsets(t).length
     ? `<div class="memo">تنبيه · ${offsets(t)
         .map((n) => leadTimes.find(([k]) => k === String(n))[1])
         .join(
           "، ",
         )} ${t.snooze && Date.parse(t.snooze) > Date.now() ? "· مؤجل إلى " + clockText(t.snooze) : ""}</div>`
     : ""
 }
 ${t.repeat && cycles[t.repeat] && t.repeat !== "none" ? `<div class="memo">${icon("Repeat2", 14)} ${t.habit ? "عادة · " : ""}${cycles[t.repeat]} · ${t.successor ? "أُنشئت المرة التالية" : "عند الإنجاز تُضاف المرة التالية"}</div>` : ""}
 ${t.tags ? `<small class="breadcrumb">${icon("Tag", 13)} ${esc(t.tags)}</small>` : ""}
 ${steps.length ? `<section class="subtasks"><b>الخطوات · ${steps.filter((s) => s.done).length}/${steps.length}</b>${steps.map((s, i) => `<label class="checkline"><input type="checkbox" data-step="${i}" ${s.done ? "checked" : ""}><span>${esc(s.title)}</span></label>`).join("")}</section>` : ""}`;
}
const views = [
  ["today", "اليوم"],
  ["week", "7 أيام"],
  ["month", "الشهر"],
  ["alarm", "التنبيهات"],
  ["matrix", "الأولويات"],
  ["habits", "العادات"],
  ["timer", "التركيز"],
];
function planMarkup(rows, ui, media) {
  const current = today(),
    open = rows
      .filter((t) => t.status !== "done" && !t.archived)
      .sort((a, b) => (dueValue(a) || Infinity) - (dueValue(b) || Infinity));
  const tasks = (list) =>
    list.length ? list.map((t) => row(t)).join("") : '<div class="noitems">لا مهام هنا</div>';
  const group = (name, list) =>
    `<div class="planGroup"><h3>${esc(name)} <small>${count(list.length)}</small></h3>${tasks(list)}</div>`;
  const mode = ui.plan || "today";
  let html = "";
  if (mode === "today") {
    const late = open.filter(overdue),
      day = open.filter((t) => !overdue(t) && t.due === current);
    html = (late.length ? group("متأخرة", late) : "") + group("اليوم", day);
  } else if (mode === "week") {
    html = Array.from({ length: 7 }, (_, i) => {
      const day = addDay(current, i);
      return group(
        fmt(new Date(day + "T12:00"), { weekday: "long", month: "short", day: "numeric" }),
        open.filter((t) => t.due === day),
      );
    }).join("");
  } else if (mode === "month") {
    const day = ui.calendar || current,
      ref = new Date(day + "T12:00"),
      y = ref.getFullYear(),
      m = ref.getMonth(),
      start = new Date(y, m, 1),
      total = new Date(y, m + 1, 0).getDate();
    html =
      `<div class="month"><div class="monthhead">${btn("month-prev", "الشهر السابق", "ChevronRight")}<strong>${fmt(ref, { month: "long", year: "numeric" })}</strong>${btn("month-next", "الشهر التالي", "ChevronLeft")}</div>
  <div class="monthgrid">${["سبت", "أحد", "إثن", "ثلا", "أرب", "خمي", "جمع"].map((d) => `<small>${d}</small>`).join("")}${"<span></span>".repeat((start.getDay() + 1) % 7)}
  ${Array.from({ length: total }, (_, i) => {
    const dt = day.slice(0, 8) + String(i + 1).padStart(2, "0"),
      n = open.filter((t) => t.due === dt).length;
    return `<button data-a="day" data-day="${dt}" aria-pressed="${day === dt}" class="${dt === current ? "isToday" : ""}">${i + 1}${n ? `<small>${n}</small>` : ""}</button>`;
  }).join("")}</div></div>` +
      group(
        day,
        open.filter((t) => t.due === day),
      );
  } else if (mode === "alarm") {
    const alarms = open.filter((t) => offsets(t).length || Date.parse(t.snooze) > Date.now());
    html = `<div class="planGroup"><p class="helper">تعمل التذكيرات داخل أوبسيديان. إذا كان مغلقًا على الجوال، صدّر الموعد إلى تقويم الجهاز وتحقّق من إعداداته. التصدير لموعد واحد.</p>
  ${media?.system?.() ? '<button class="outline" data-a="system">' + icon("Bell") + " تشغيل أو إيقاف إشعارات الكمبيوتر</button>" : ""}
  ${alarms.map((t) => `<div class="alarm">${row(t)}<button class="more" data-id="${t.id}" data-a="snooze">${Date.parse(t.snooze) > Date.now() ? "تذكير " + clockText(t.snooze) : "ذكّرني بعد 10 دقائق"}</button></div>`).join("") || '<div class="noitems">حدّد تنبيهًا من تفاصيل أي مهمة</div>'}</div>`;
  } else if (mode === "matrix") {
    const sets = [[], [], [], []];
    for (const t of open) {
      const urgent = t.priority === 3 || (t.due && t.due <= current);
      const important = t.priority >= 2;
      sets[(important ? 0 : 2) + (urgent ? 0 : 1)].push(t);
    }
    html = `<div class="matrix">${["مهم وعاجل", "مهم وغير عاجل", "عاجل وغير مهم", "لاحقًا"].map((n, i) => group(n, sets[i])).join("")}</div>`;
  } else if (mode === "habits") {
    const habits = rows.filter((t) => t.habit);
    const groups = Array.from(new Set(habits.map((t) => t.series || t.id)));
    html =
      groups
        .map((k) => {
          const series = habits.filter((t) => (t.series || t.id) === k),
            item = series.find((t) => t.status !== "done") || series[0],
            hits = series.map((t) => localDay(completed(t))).filter(Boolean);
          return `<div class="planGroup">${row(item)}<div class="heat">${Array.from(
            { length: 14 },
            (_, i) => {
              const day = addDay(current, i - 13);
              return `<i title="${day}" class="${hits.includes(day) ? "hit" : ""}"></i>`;
            },
          ).join(
            "",
          )}</div><small>${new Set(hits.filter((d) => d >= addDay(current, -13))).size} من آخر 14 يومًا</small></div>`;
        })
        .join("") || '<div class="planGroup noitems">فعّل «متابعة كعادة متكررة» في تعديل المهمة.</div>';
  } else {
    const currentTask = open.find((t) => t.status === "doing");
    html = `<div class="planGroup pom"><h3>${esc(currentTask?.title || "جلسة تركيز")}</h3><strong id="remaining" dir="ltr"></strong>
  <div class="actions"><button class="primary" data-a="timer-toggle">${ui.timerEnd ? "إيقاف مؤقت" : "ابدأ"}</button><button class="outline" data-a="timer-reset">25 دقيقة</button><button class="outline" data-a="timer-break">استراحة 5 دقائق</button></div><small>يعمل المؤقّت ما دامت اللوحة مفتوحة.</small></div>`;
  }
  return `<div class="planTabs">${views.map(([k, label]) => `<button data-a="plan" data-plan="${k}" aria-pressed="${mode === k}">${label}</button>`).join("")}</div><section class="planning">${html}</section>`;
}

const icons = {
  Inbox:
    '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  CircleDashed:
    '<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/>',
  CircleDot: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
  Clock3: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6h4"/>',
  Bookmark:
    '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>',
  CircleCheck: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  ArrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  Flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
  Folder:
    '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  CalendarDays:
    '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/>',
  History:
    '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  ChevronDown: '<path d="m6 9 6 6 6-6"/>',
  Route:
    '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  X: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  Pencil:
    '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  ArchiveRestore:
    '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h2"/><path d="M20 8v11a2 2 0 0 1-2 2h-2"/><path d="m9 15 3-3 3 3"/><path d="M12 12v9"/>',
  Archive:
    '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  CornerDownLeft: '<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>',
  Check: '<path d="M20 6 9 17l-5-5"/>',
  Play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  ChevronLeft: '<path d="m15 18-6-6 6-6"/>',
  Plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  Search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  SlidersHorizontal:
    '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
  List: '<path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/>',
  Columns3: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/>',
  ChartNoAxesCombined:
    '<path d="M12 16v5"/><path d="M16 14v7"/><path d="M20 10v11"/><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"/><path d="M4 18v3"/><path d="M8 14v7"/>',
  Layers:
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  CalendarClock:
    '<path d="M16 14v2.2l1.6 1"/><path d="M16 2v4"/><path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M3 10h5"/><path d="M8 2v4"/><circle cx="16" cy="16" r="6"/>',
  ArrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  LayoutGrid:
    '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  BriefcaseBusiness:
    '<path d="M12 12h.01"/><path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M22 13a18.15 18.15 0 0 1-20 0"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  GraduationCap:
    '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  BookOpen:
    '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  MoonStar:
    '<path d="M18 5h4"/><path d="M20 3v4"/><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
  LibraryBig:
    '<rect width="8" height="18" x="3" y="3" rx="1"/><path d="M7 3v18"/><path d="M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z"/>',
  CodeXml: '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
  Mic: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
  Square: '<rect width="18" height="18" x="3" y="3" rx="2"/>',
  AudioLines:
    '<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>',
  FileAudio:
    '<path d="M4 6.835V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2h-.343"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M2 19a2 2 0 0 1 4 0v1a2 2 0 0 1-4 0v-4a6 6 0 0 1 12 0v4a2 2 0 0 1-4 0v-1a2 2 0 0 1 4 0"/>',
  PlusCircle: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
  Tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  Paperclip:
    '<path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/>',
  Bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  CalendarPlus:
    '<path d="M16 19h6"/><path d="M16 2v4"/><path d="M19 16v6"/><path d="M21 12.598V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.5"/><path d="M3 10h18"/><path d="M8 2v4"/>',
  ChevronRight: '<path d="m9 18 6-6-6-6"/>',
  Repeat2:
    '<path d="m2 9 3-3 3 3"/><path d="M13 18H7a2 2 0 0 1-2-2V6"/><path d="m22 15-3 3-3-3"/><path d="M11 6h6a2 2 0 0 1 2 2v10"/>',
};
const boardCSS =
  '\n:host{display:block;min-width:0;color-scheme:light;--page:#f4f7f8;--surface:#fff;--soft:#f5f7fa;--line:#e2e9ed;--ink:#193138;--muted:#60737b;--brand:#087568;--pale:#e8f5f1;--shadow:0 2px 4px #143d4405;--radius:15px;--ui:"DIN Next LT Arabic",system-ui,"Noto Sans Arabic",Tahoma,sans-serif;--title:"Cairo",system-ui,"Noto Sans Arabic",Tahoma,sans-serif;font:15px/1.6 var(--ui);color:var(--ink);text-align:right;letter-spacing:normal;cursor:default}\n:host-context(.theme-dark){color-scheme:dark;--page:#172026;--surface:#202b32;--soft:#28353e;--ink:#e2eeeb;--line:#33444c;--muted:#adc1c5;--brand:#74d5bd;--pale:#193f3d;--shadow:none}\n*{box-sizing:border-box}svg{display:inline-block;vertical-align:middle;flex:none}h1,h2,p,form{margin:0;padding:0}button,select,textarea,input{margin:0;font:inherit;color:inherit;box-shadow:none;letter-spacing:0;min-width:0;outline:none}button,select{cursor:pointer}button{padding:0;background:transparent;border:none;display:inline-flex;gap:7px;justify-content:center;align-items:center;border-radius:9px;min-height:35px;transition:background .15s,color .15s}button:focus-visible,.inline-state:focus-within{outline:3px solid #45bca6;outline-offset:2px}input:focus,textarea:focus,select:focus{border-color:var(--brand)}button:active{transform:translateY(1px)}[hidden]{display:none!important}button:hover{color:var(--brand)}input,select,textarea{border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:8px 10px}input::placeholder,textarea::placeholder{color:var(--muted);opacity:1}input,select{height:41px}textarea{resize:vertical}button,input,textarea{-webkit-tap-highlight-color:transparent}textarea,input{cursor:text;user-select:text;-webkit-user-select:text}\nmain{container-type:inline-size;background:var(--page);width:100%;max-width:1540px;margin:0 auto;border-radius:20px;padding:clamp(10px,2vw,25px);position:relative}\n.mast,.brand,.brand i,.day,.hero-label,.nav,.tabs,.tools,#capture,.focus-title,.task,.meta,.meta span,.badge,.inline-state,.lanehead,.panehead,.panehead>span,.props,.props>span,.step small,.actions,.histtitle,.journey,.waitline,#filters,.hint,.flag{display:flex;align-items:center}\n.mast,.nav,.panehead,.lanehead{justify-content:space-between}.mast{margin:0 2px 18px}.brand{font:800 27px/1.25 var(--title);gap:10px;color:var(--ink)}.brand i{width:40px;height:40px;justify-content:center;background:#10675e;color:#c2f8e6;border-radius:13px}.brand b{font:500 15px var(--ui);color:var(--muted);border-right:1px solid var(--line);padding-right:13px;margin-right:4px}.day{color:var(--muted);gap:8px;font-size:14px}\n.hero{position:relative;isolation:isolate;background:#13484b;color:#fff;border-radius:19px;overflow:hidden}.land{height:100%;width:49%;position:absolute;left:0;top:0;z-index:-1;mask-image:linear-gradient(to right,#000 62%,transparent)}.hero-content{padding:22px 26px;width:68%}.hero-label{gap:7px;font-weight:500;font-size:14px;color:#bde3da}.focus-title{font:700 25px/1.55 var(--title);min-height:40px;gap:6px;margin:1px 0 14px;text-align:right;justify-content:start;overflow-wrap:anywhere;max-width:100%}button.focus-title:hover{color:#caf7e1}#capture{border:1px solid #fff9;border-radius:13px;background:#fff;color:#678086;gap:8px;padding:5px 11px 5px 5px;box-shadow:0 3px 12px #0525231b}#capture:focus-within{box-shadow:0 0 0 3px #82e2ca99}#quick{font-size:16px;flex:1;border:none;color:#122f35;background:white;padding:1px;height:39px;border-radius:0;outline:none}#quick::placeholder{color:#6b7a80}#capture button{height:39px;width:41px;background:#0c7768;color:white;border-radius:9px}#capture button:hover,.primary:hover{background:#075e55;color:white}\n.nav{gap:7px;margin:13px 0 14px;padding-bottom:1px;border-bottom:1px solid var(--line)}.tabs,.tools{gap:6px}.tabs button,.tools button,.square{color:var(--muted)}.tabs button{font-size:15px;white-space:nowrap;padding:0 12px 4px;position:relative;height:47px;border-radius:0}.tabs button[aria-pressed=true]{font-weight:700;color:var(--brand)}.tabs button[aria-pressed=true]::after{content:"";height:3px;background:var(--brand);bottom:-2px;inset-inline:5px;position:absolute;border-radius:5px}.tools{margin-bottom:5px}.square{width:36px;height:36px}.square:hover,.tabs button:hover,.tools.on button{background:var(--pale);color:var(--brand)}#filters{flex-wrap:wrap;gap:9px;margin-bottom:12px;font-size:14px}#filters>*{flex:1}#filters>input{flex:3;min-width:190px}#filters>button{flex:0 0 45px;color:var(--brand)}\n#chips{display:flex;gap:7px;overflow:auto;padding:3px 1px 13px;scrollbar-width:thin}#chips button{font-size:14px;white-space:nowrap;padding:4px 12px;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:20px;color:var(--muted);font-weight:500}#chips button:hover{border-color:var(--brand)}#chips b,.lanehead b,.histtitle span{display:inline-flex;justify-content:center;align-items:center;background:var(--soft);min-width:22px;height:22px;padding:0 4px;border-radius:12px;font:600 12px var(--ui);color:var(--muted)}#chips button[aria-pressed=true]{background:#184b4a;color:white;border-color:#184b4a}#chips button[aria-pressed=true] b{color:white;background:#ffffff23}\n.columns{display:grid;gap:16px;align-items:start;grid-template-columns:minmax(0,1fr)}.columns.split{grid-template-columns:minmax(0,1.45fr) minmax(333px,1fr)}.list,aside,.feed,.empty{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden}.list{max-height:max(460px,60vh);overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain}.task{gap:10px;padding:0 16px;justify-content:space-between;transition:background .17s}.task+.task{border-top:1px solid var(--line)}.task:hover{background:var(--soft)}.task.chosen{background:var(--pale);box-shadow:inset -4px 0 var(--brand)}.row-body{flex:1;justify-content:flex-start;text-align:right;padding:14px 0;min-width:0}.row-body:focus-visible{outline-offset:-2px}.maincopy{display:flex;flex-direction:column;gap:4px;min-width:0}.title,.event-title{font:650 16px/1.6 var(--title);overflow-wrap:anywhere}.flag{font-weight:600;display:inline-flex;gap:5px}.title .flag{margin-left:6px;vertical-align:middle}.p2{color:#bd761f}.late,.p3,.meta .late{color:#cf4a44}.meta,.props,.summary,.muted,.small,.memo,time,.breadcrumb{font-size:13px;color:var(--muted)}.summary{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meta{flex-wrap:wrap;gap:2px 15px}.meta:empty{display:none}.meta span,.muted{gap:5px}\n.badge{display:inline-flex;padding:4px 10px;gap:6px;white-space:nowrap;border-radius:8px;color:var(--hue);background:color-mix(in srgb,var(--hue) 10%,var(--surface));font-size:13px;line-height:1.6;font-weight:600}:host-context(.theme-dark) .badge{color:color-mix(in srgb,var(--hue) 46%,#fff);background:color-mix(in srgb,var(--hue) 25%,var(--surface))}\n.inline-state{min-height:41px;position:relative;color:var(--muted);gap:4px;border-radius:8px;flex:none}.inline-state:hover .badge{outline:1px solid currentColor}.inline-state select{cursor:pointer;opacity:0;position:absolute;inset:0;height:100%;width:100%;padding:0;font-size:16px}.panehead{border-bottom:1px solid var(--line);font:700 16px/1.45 var(--title);padding:10px 16px}.panehead>span{gap:7px}.panehead>span:first-child svg{color:var(--brand)}.panehead>span+span{gap:2px}.viewdetail,.edit,.feed{padding:19px}.viewdetail h2{font:750 21px/1.6 var(--title);margin:4px 0;overflow-wrap:anywhere}.props{gap:8px 17px;flex-wrap:wrap}.step{border-radius:11px;background:var(--soft);display:grid;justify-content:stretch;gap:5px;min-height:65px;width:100%;padding:11px 13px;margin:13px 0 0;text-align:right;overflow-wrap:anywhere;white-space:pre-wrap}.step small,.waitline{gap:6px;color:var(--brand);font-size:13px;font-weight:650}.waitline{overflow-wrap:anywhere}.notes{white-space:pre-wrap;overflow-wrap:anywhere;margin:11px 0;color:var(--muted)}.actions{gap:8px;margin-top:15px}.primary,.outline{font-weight:650;padding:8px 17px;min-height:42px;border-radius:10px}.primary{color:#fff;background:#087568;flex:1}.outline{border:1px solid var(--line);color:var(--ink);min-width:76px}.outline:hover{background:var(--soft)}.histtitle{border-top:1px solid var(--line);padding-top:17px;margin:20px 0 13px;gap:7px;font-weight:700}.histtitle>span{margin-right:auto}\n.event{display:flex;gap:13px;position:relative;padding-bottom:19px;align-items:flex-start}.event:last-child{padding-bottom:0}.event i{width:10px;height:10px;flex:none;border-radius:50%;background:var(--hue);box-shadow:0 0 0 4px color-mix(in srgb,var(--hue) 13%,var(--surface));margin:10px 4px 0 0}.event:not(:last-child)::after{content:"";position:absolute;right:8px;top:25px;height:calc(100% - 18px);width:1px;background:var(--line)}.journey{gap:7px;flex-wrap:wrap;color:var(--muted)}.event>div{min-width:0}.event-title{text-align:right;min-height:0;margin-bottom:6px}.event .memo{overflow-wrap:anywhere;margin-top:5px}time{display:block;font-size:12px;margin-top:5px;font-variant-numeric:tabular-nums}\n.lanes{display:grid;grid-auto-columns:max(218px,calc((100% - 44px)/5));grid-auto-flow:column;overflow:auto;gap:11px;scroll-snap-type:x proximity;padding-bottom:15px}.lane{border-radius:13px;background:color-mix(in srgb,var(--hue) 6%,var(--page));padding:0 9px 12px;min-height:280px;scroll-snap-align:start;border-top:3px solid var(--hue)}.lanehead{padding:10px 3px}.lanehead .badge{background:transparent;padding:3px;font-size:15px}.lanehead b{background:var(--surface)}.lane.over{box-shadow:inset 0 0 0 2px var(--hue)}.card{display:block;padding:0 12px 7px;border:1px solid var(--line);background:var(--surface);border-radius:11px;margin-bottom:9px;box-shadow:var(--shadow);cursor:grab}.card .row-body{width:100%;padding:12px 0 6px;cursor:grab}.card .inline-state{justify-content:space-between}.dropzone,.empty{min-height:126px;display:flex;align-items:center;justify-content:center;gap:8px;flex-direction:column;color:var(--muted);font-size:14px}.dropzone{border-radius:11px;border:1px dashed var(--line)}.empty{padding:25px}.empty button{color:var(--brand)}\n.overlay{position:fixed;inset:0;z-index:10000;display:grid;background:#0a242c55;align-items:center;justify-items:center;padding:16px;backdrop-filter:blur(3px)}.sheet{width:min(465px,100%);max-height:calc(100dvh - 50px);overflow:auto;overscroll-behavior:contain;background:var(--surface);border-radius:20px;box-shadow:0 24px 120px #102e4140;outline:none;min-width:0}.sheet .panehead{position:sticky;top:0;background:var(--surface);z-index:2}.edit{display:grid;gap:12px}.edit label{display:grid;gap:4px;color:var(--muted);font:500 14px/1.5 var(--ui);min-width:0}.edit input,.edit textarea,.edit select{width:100%;color:var(--ink);font-size:16px;background:var(--soft)}.edit .actions{margin-top:3px}.pair{display:grid;gap:11px;grid-template-columns:repeat(2,minmax(0,1fr))}\n.hint{position:fixed;pointer-events:none;z-index:20000;left:50%;bottom:calc(35px + env(safe-area-inset-bottom));transform:translate(-50%,10px);background:#103f3e;color:white;border-radius:13px;padding:12px 17px;max-width:440px;width:max-content;max-width:min(440px,86vw);opacity:0;box-shadow:0 6px 35px #0002;transition:opacity .16s,transform .16s}.hint.show{opacity:1;transform:translate(-50%,0)}.hint.error{background:#913d36}\n@media(max-width:570px){.overlay{align-items:end;padding:0}.sheet{width:100%;max-height:90dvh;border-radius:22px 22px 0 0;padding-bottom:env(safe-area-inset-bottom)}}\n@container(max-width:680px){.hero-content{width:100%;padding:17px 15px}.land{height:115px;width:53%;top:0;mask-image:linear-gradient(to right,#000 40%,transparent)}.focus-title{font-size:20px;min-height:33px;width:76%;margin-bottom:11px}.tabs,.tools{gap:1px}.tabs button{padding-inline:8px;font-size:14px}.tabs button[data-view=archive] span{display:none}.nav{margin:9px 0 10px}.task{padding:0 11px;gap:6px}.row-body{padding:12px 0}.title{font-size:15px}.mast{margin-bottom:13px}.brand{font-size:24px}.brand i{width:34px;height:34px}.brand b{display:none}.meta{gap:2px 9px;font-size:12px}.badge{font-size:12px;padding:4px 7px;gap:4px}.list{max-height:none}.lanes{grid-auto-columns:min(245px,82%)}.card{padding-bottom:5px}#chips{padding-bottom:11px}#chips button{min-height:36px;padding:3px 10px}.day{font-size:12px}.square{width:35px}}\n@container(max-width:450px){.tabs button{padding-inline:6px;gap:4px}.tabs button:not([aria-pressed=true]) span{display:none}.tabs button{min-width:37px}.tabs button[aria-pressed=true] span{display:inline}.inline-state>svg{display:none}.day svg{display:none}.focus-title{font-size:19px}.hero-label{font-size:12px}#quick::placeholder{font-size:13px}#capture{padding:4px 8px 4px 4px;gap:4px}.tools button{width:34px}.meta span{gap:4px}.land{opacity:.83}.nav{gap:2px}.hero-content{padding:14px 12px}.row-body{min-height:62px}.hero{border-radius:14px}}\n@container(max-width:325px){#capture>svg,.tabs button[aria-pressed=true] svg{display:none}.tabs button{min-width:31px}.tools button{width:32px}.badge svg{display:none}.hero-content{padding:12px 9px}.hero .land{width:45%;mask-image:linear-gradient(to right,#000 20%,transparent)}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n\n\n.range,.range>div,.metric>span,.panel-title,.dist,.legend button,.short,.progress>span,.key,.key span,.caption{display:flex;align-items:center}.range,.panel-title,.short,.progress>span,.caption{justify-content:space-between}.range{margin:15px 0}.range h2{font:750 21px var(--title)}.range>div{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:3px;gap:3px}.range button{min-height:30px;font-size:13px;padding-inline:10px;color:var(--muted)}.range button[aria-pressed=true]{color:var(--brand);background:var(--pale);font-weight:700}.metrics,.panels{display:grid;gap:13px;margin-bottom:14px}.metrics{grid-template-columns:repeat(4,minmax(0,1fr))}.metric,.panel,.drillhead{border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);padding:16px 19px;box-shadow:var(--shadow);min-width:0}.metric{display:flex;flex-direction:column;gap:4px;align-items:start}.metric:hover,.progress:hover,.short:hover,.bars:hover,.legend button:hover{background:var(--pale)}.metric span{gap:7px;font-size:14px;color:var(--muted);font-weight:600}.metric span svg{color:var(--k)}.metric strong{font:700 32px/1.25 var(--title)}.metric small,.panel small,.caption,.stats details{color:var(--muted);font-size:13px;font-weight:400}.panels{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}.panel-title{font-weight:700;font-size:17px;gap:6px;margin-bottom:12px}.panel-title.second{border-top:1px solid var(--line);padding-top:14px;margin-top:15px}.key{gap:17px;font-size:13px;color:var(--muted)}.key span{gap:6px}.key span:before,.legend i{content:"";width:9px;height:9px;border-radius:3px;background:var(--hue,#83a7df)}.key span+span:before{background:#188879}.plot{display:flex;direction:ltr;height:135px;margin:13px 0 11px;background:repeating-linear-gradient(to top,transparent 0 30px,var(--line) 30px 31px)}.bars{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}.barset{display:flex;justify-content:center;align-items:flex-end;gap:3px;width:100%;height:calc(100% - 45px);margin-top:auto;border-bottom:1px solid var(--line)}.barset i{width:min(32%,22px);min-height:0;background:#83a7df;border-radius:4px 4px 0 0;position:relative;font:500 12px var(--ui)}.barset i+i{background:#188879}.barset b{position:absolute;bottom:100%;left:50%;transform:translateX(-50%)}.bars small{font-size:12px;height:21px;white-space:nowrap}.caption{gap:10px;padding:10px 0 0}.caption b{font-size:16px;color:var(--ink)}.dist{gap:7%;justify-content:center;min-height:190px}.donut{position:relative;width:44%;max-width:168px;aspect-ratio:1;flex:none;border-radius:50%;display:grid;place-items:center}.donut b{width:76%;aspect-ratio:1;border-radius:50%;background:var(--surface);font-size:29px;line-height:1.25;display:flex;align-items:center;justify-content:center;flex-direction:column}.legend{flex:1}.legend button{width:100%;padding:3px 6px;min-height:30px;gap:8px;font-size:14px}.legend button b{margin-right:auto}.progress,.short{width:100%;text-align:right;display:block;padding:7px 5px}.progress b{font-size:13px;color:var(--muted);font-weight:500}.progress i,.progress em{display:block;background:var(--line);height:7px;width:100%;border-radius:4px;margin-top:6px}.progress em{background:var(--brand);margin:0}.short{display:flex;overflow-wrap:anywhere}.short small{display:block}.stats summary{cursor:pointer;color:var(--brand)}.stats details{line-height:2}.drillhead{margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;padding:9px 13px;font-weight:700}.more{color:var(--brand);padding-inline:6px}.tabs button{padding-inline:9px}\n@container(max-width:790px){.panels{grid-template-columns:minmax(0,1fr)}.metrics,.panels{gap:9px}.metric,.panel{padding:13px}.tabs button{padding-inline:6px}.metric strong{font-size:27px}}\n@container(max-width:570px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.metric{padding:11px 13px;gap:1px}.metric small{font-size:12px}.range h2{font-size:17px}.range button{padding-inline:6px;font-size:12px}.tabs button:not([aria-pressed=true]) span{display:none}.tabs button{min-width:36px;gap:5px}.tabs button[aria-pressed=true] span{display:inline}.day{gap:4px}.bars small{font-size:10px}.panel-title{font-size:16px}}\n@container(max-width:345px){.range{flex-wrap:wrap;gap:8px}.tabs button[aria-pressed=true] svg{display:none}.tabs button{min-width:28px;padding:0 4px;font-size:13px}.tools button{min-width:27px;width:29px}.metric span{font-size:13px}.metric{padding:9px}.legend button{padding:2px;gap:6px}}\n\n\n:host{font-size:16px}\n.brand{line-height:1.55}\n.metric strong{font:700 31px/1.3 var(--ui)}\n.metric>span{font-size:15px}\n.donut b{font-family:var(--ui)}\n.plot{position:relative}.plot .none{position:absolute;top:24%;left:10%;right:10%;text-align:center;pointer-events:none;background:var(--surface);font-size:14px;color:var(--muted);padding:7px 3px}\n.progress i{background:var(--soft)}\n.progress em{background:linear-gradient(to left,var(--brand) var(--finished),#9bbcd887 var(--finished));min-width:3px}\n.progress b{white-space:nowrap}\n.pkey{display:flex;gap:18px;font-size:12px;color:var(--muted);align-items:center}\n.pkey span:before{display:inline-block;content:"";width:9px;height:9px;border-radius:2px;background:#9bbcd887;margin-inline-end:5px}\n.pkey span:first-child:before{background:var(--brand)}\n.stepsign{font-size:13px;color:var(--muted);overflow-wrap:anywhere}\n@container(max-width:570px){.metric>span{font-size:14px}.metric strong{font-size:26px}.tabs button{flex-direction:column;gap:2px;font-size:11px;min-height:49px;line-height:1.2;padding:0 4px 5px}.tabs button:not([aria-pressed=true]) span,.tabs button[aria-pressed=true] span{display:inline}.tabs button[aria-pressed=true] svg{display:block}.nav{gap:2px}.tabs{gap:3px;flex:1;justify-content:space-between;max-width:285px}.tools{gap:0}.tools button{width:31px}}\n@container(max-width:330px){.tools button{width:27px}.tabs{gap:0}.tabs button{min-width:25px;padding-inline:2px;font-size:10px}.brand{font-size:21px}.day{font-size:11px}}\n\n.areaNav{margin-top:14px;min-width:0}.areaHead,.areaHead>div,.areaHead strong,#areaTabs,.planTabs,.datebox,.monthhead,.voicePanel,.voicePlayer b,.alarm,.heat,#categoryForm{display:flex;align-items:center;gap:8px}.areaHead,.monthhead{justify-content:space-between}.areaHead button,.areaHead strong{font-size:14px}.areaHead button{color:var(--brand);padding-inline:5px}.areaHead strong{color:var(--muted)}#areaTabs,.planTabs{overflow-x:auto;padding:4px 0 7px;scrollbar-width:thin;scroll-snap-type:x proximity}.category,.planTabs button{background:var(--surface);border:1px solid var(--line);height:40px;white-space:nowrap;padding:5px 11px;font-size:14px;font-weight:600;scroll-snap-align:start;flex-shrink:0}.category span{overflow:hidden;text-overflow:ellipsis;max-width:22ch}.category svg{color:var(--accent)}.category b{font-size:12px;color:var(--muted);font-weight:500}.category[aria-pressed=true],.planTabs button[aria-pressed=true]{background:#15544e;color:#fff;border-color:#15544e}.category[aria-pressed=true] svg,.category[aria-pressed=true] b{color:#d5f9f2}.category:hover,.planTabs button:hover{border-color:var(--brand)}#categoryForm{padding:10px 0;flex-wrap:wrap}#categoryForm input{flex:2;min-width:140px}#categoryForm button{min-width:52px;flex:none;padding:6px 12px}.remove,#areaConfirm{color:#c64840}.nav{margin-top:4px}\n#capture .voiceStart,.captureDialog .voiceStart{background:#e4f4ef;color:#095d50;width:40px;height:40px}#capture .voiceStart:hover,.captureDialog .voiceStart:hover{background:#b7ebdc}#capture .voiceStart[aria-pressed=true],.captureDialog .voiceStart[aria-pressed=true]{background:#a54232;color:white}.voicePanel{flex-wrap:wrap;background:var(--surface);color:var(--ink);padding:9px 12px;border-radius:12px;margin-top:8px;font-size:14px}.voicePanel button{color:var(--brand);padding:5px 10px}.voicePanel .stopVoice{background:#a13b34;color:white}.voiceStatus{margin-left:auto;font-weight:600}.captureDialog textarea{margin-top:16px;width:100%}.voicePlayer{border:1px solid var(--line);padding:13px;border-radius:12px;margin:13px 0}.voicePlayer audio{width:100%;margin-top:10px;max-height:45px}.audio-label,.voicePlayer b{color:var(--brand)}.helper,.planGroup>small{font-size:13px;color:var(--muted)}.datebox{justify-content:space-between;font-size:14px;flex-wrap:wrap;color:var(--brand)}.edit .checkline,.checkline{display:flex;align-items:center;gap:9px;cursor:pointer;min-height:34px;overflow-wrap:anywhere}.checkline input,.edit .checkline input{width:18px;height:18px;flex:none;accent-color:var(--brand)}.checkline input:checked+span{text-decoration:line-through;color:var(--muted)}.subtasks{border-top:1px solid var(--line);padding:10px 0;margin-top:9px;font-size:15px}.planTabs{margin-bottom:10px}.planTabs button{border-radius:20px;height:37px;padding-inline:15px}.planning{display:grid;gap:11px;grid-template-columns:minmax(0,1fr)}.planGroup,.month{min-width:0;background:var(--surface);box-shadow:var(--shadow);border:1px solid var(--line);border-radius:14px;padding:14px 17px}.planGroup h3{margin:0 0 8px;font-size:17px;color:var(--brand)}.planGroup h3 small{color:var(--muted)}.planGroup .task{padding-inline:2px;flex:1;min-width:0}.noitems{color:var(--muted);font-size:14px;padding:12px}.alarm{flex-wrap:wrap;justify-content:space-between}.monthgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.monthgrid small{text-align:center;color:var(--muted)}.monthgrid button{font-variant-numeric:tabular-nums;min-height:44px;background:var(--soft)}.monthgrid button small{background:var(--pale);color:var(--brand);border-radius:10px;min-width:16px}.monthgrid .isToday{outline:1px solid var(--brand)}.monthgrid button[aria-pressed=true]{background:#15544e;color:white}.monthhead{margin-bottom:12px}.matrix{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}.heat{margin:7px 0;gap:4px}.heat i{border-radius:5px;height:14px;background:var(--line);flex:1}.heat .hit{background:var(--brand)}.pom{text-align:center;padding:28px}.pom strong{font:650 52px/1.3 system-ui,sans-serif;color:var(--brand);font-variant-numeric:tabular-nums}.pom .actions{justify-content:center;flex-wrap:wrap;margin-bottom:20px}.pom .primary{flex:none}\n.range h2{overflow-wrap:anywhere}.edit .actions{position:sticky;bottom:0;padding:8px 0;background:var(--surface)}\n@container(max-width:740px){.matrix{grid-template-columns:minmax(0,1fr)}.tabs button{padding-inline:6px;font-size:13px}.tabs button:not([aria-pressed=true]) span{display:none}.tabs button{min-width:40px}.monthgrid button{flex-direction:column;gap:1px;font-size:14px;line-height:1.2}.tabs button[aria-pressed=true] span{display:inline}.category{font-size:14px}.alarm>.task{min-width:100%}.planGroup,.month{padding:11px}}\n@container(max-width:570px){.tabs button:not([aria-pressed=true]) span,.tabs button[aria-pressed=true] span{display:inline}.tabs button{font-size:11px;padding-inline:2px;min-width:34px}.tabs{max-width:335px}.nav{gap:3px}.areaHead button,.areaHead strong{font-size:13px}.areaHead>div{gap:2px}.areaNav{margin-top:6px}.category{padding:4px 9px;height:37px}.hero-content{max-width:100%}.hero:has(.voicePanel:not([hidden])) .land{height:105px}.range{flex-wrap:wrap;gap:8px}.pom .actions button{padding-inline:10px}#capture>svg{display:none}#quick::placeholder{font-size:12px}.hero-content{padding:12px}.monthgrid{gap:3px}.areaHead{flex-wrap:wrap;gap:3px}}\n@container(max-width:362px){.tabs button{font-size:10px;min-width:26px}.tabs{gap:1px}.tools button{width:27px}.areaHead>strong{font-size:12px}.areaHead button{padding-inline:1px;font-size:12px}.areaHead button svg{width:13px}}\n@container(max-width:305px){.tabs button:not([aria-pressed=true]) span{display:none}.nav,.tabs{flex-wrap:wrap}.monthgrid small{font-size:10px}}\n@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}button:active{transform:none}}\n\n' +
  "\n\n/* Fit the dashboard to the note pane, including when Obsidian has a sidebar open. */\n#quick { width: 0; }\n.progress > span { flex-wrap: wrap; gap: 4px 12px; overflow-wrap: anywhere; }\n.pkey, .actions { flex-wrap: wrap; }\n.step > span { min-inline-size: 0; }\n.sheet { max-block-size: calc(var(--masar-visible-height, 100dvh) - 32px); }\n.overlay {\n  inset-block-start: var(--masar-visible-top, 0px);\n  inset-block-end: auto;\n  block-size: var(--masar-visible-height, 100dvh);\n}\n\n@container (max-width: 680px) {\n  .nav {\n    display: grid;\n    grid-template-columns: minmax(0, 1fr);\n    gap: 4px;\n  }\n  .tabs {\n    display: grid;\n    grid-template-columns: repeat(7, minmax(0, 1fr));\n    max-width: none;\n    gap: 0;\n  }\n  .tabs button {\n    flex-direction: column;\n    gap: 4px;\n    min-width: 0;\n    min-height: 48px;\n    height: auto;\n    padding: 3px 2px 7px;\n    font-size: clamp(11px, 2.8cqi, 14px);\n    line-height: 1.35;\n    white-space: normal;\n    overflow-wrap: anywhere;\n  }\n  .tabs button[data-view] span,\n  .tabs button[data-view] svg { display: block; }\n  .tools { justify-content: flex-end; margin: 0; }\n  .tools button, #capture button, #capture .voiceStart {\n    width: 44px;\n    height: 44px;\n    flex-shrink: 0;\n  }\n  #filters { display: grid; grid-template-columns: minmax(0, 1fr) auto; }\n  #filters > input { grid-column: 1 / -1; min-width: 0; width: 100%; }\n  #filters > button { min-width: 44px; min-height: 44px; }\n  #filters > select[hidden] + button { grid-column: 2; }\n  #areaTabs, #chips, .planTabs, .lanes {\n    min-width: 0;\n    max-width: 100%;\n    overscroll-behavior-inline: contain;\n  }\n  #chips button { flex-shrink: 0; }\n  .category, #chips button, .planTabs button { min-height: 44px; }\n  #categoryForm input { flex: 1 0 100%; min-width: 0; }\n  #categoryForm #areaConfirm { flex-basis: 100%; }\n  .focus-title { width: 100%; }\n  .range > div { max-width: 100%; }\n  .range button { min-height: 40px; }\n  .panel-title, .caption, .key { flex-wrap: wrap; }\n}\n@container (max-width: 400px) {\n  .dist { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }\n  .donut { width: min(128px, 70%); justify-self: center; }\n  .legend button { min-height: 38px; }\n  .plot { overflow-x: auto; }\n  .bars { flex: 1 0 30px; }\n  .bars small { font-size: 11px; }\n  .monthgrid button { min-width: 0; gap: 0; padding: 2px; }\n}\n@container (max-width: 285px) {\n  .tabs { grid-template-columns: repeat(4, minmax(0, 1fr)); row-gap: 5px; }\n  .mast { flex-wrap: wrap; gap: 5px; }\n  .task:not(.card) { flex-wrap: wrap; gap: 0 6px; }\n  .task:not(.card) .row-body { flex-basis: 100%; }\n  .task:not(.card) .inline-state { margin-inline-start: auto; }\n}\n@media (max-width: 680px), (max-height: 480px) and (pointer: coarse) {\n  .overlay { align-items: end; padding: 0; }\n  .sheet {\n    width: 100%;\n    max-block-size: calc(var(--masar-visible-height, 100dvh) - 12px);\n    border-radius: 18px 18px 0 0;\n    padding-block-end: env(safe-area-inset-bottom);\n    scroll-padding-block: 58px 68px;\n  }\n  .sheet .panehead { padding: 6px 12px; }\n  .sheet .panehead button, .captureDialog .voiceStart { width: 44px; height: 44px; }\n  .sheet .edit, .sheet .viewdetail { padding: 13px; }\n  .sheet .actions > button, .captureDialog .actions > button { min-height: 44px; }\n}\n@media (max-width: 390px) {\n  .sheet .pair { grid-template-columns: minmax(0, 1fr); }\n}\n" +
  "\n/* Keep touch swipes in the dashboard while letting the web view scroll natively. */\n@media (any-pointer: coarse) {\n  main, .sheet { touch-action: pan-x pan-y pinch-zoom; }\n  .list { max-height: none; overflow: visible; overscroll-behavior: auto; }\n  .lanes, #chips, #areaTabs, .planTabs, .plot {\n    touch-action: pan-x pan-y pinch-zoom;\n    overscroll-behavior-inline: contain;\n    overscroll-behavior-block: auto;\n  }\n  .lanes { overflow-x: auto; overflow-y: hidden; scroll-snap-type: none; }\n  .lanes .card, .lanes .row-body {\n    cursor: pointer;\n    user-select: none;\n    -webkit-user-select: none;\n    -webkit-user-drag: none;\n  }\n}\n" +
  "\n#capture ::slotted(input.masar-entry) {\n  box-sizing: border-box;\n  flex: 1 1 0;\n  width: 0;\n  min-width: 0;\n  height: 39px;\n  margin: 0;\n  padding: 1px;\n  border: 0;\n  border-radius: 0;\n  background: #fff;\n  color: #122f35;\n  box-shadow: none;\n  font: 16px var(--ui);\n}\n.captureDialog ::slotted(textarea.masar-entry) {\n  box-sizing: border-box;\n  display: block;\n  width: 100%;\n  margin: 16px 0 0;\n  padding: 8px 10px;\n  border: 1px solid var(--line);\n  border-radius: 10px;\n  color: var(--ink);\n  background: var(--surface);\n  font: 16px/1.6 var(--ui);\n  resize: vertical;\n}\n" +
  "\n@media (any-pointer: coarse) {\n  .overlay { backdrop-filter: none; }\n  .sheet {\n    color: var(--ink);\n    overflow-y: auto;\n    scroll-padding-block: 52px 12px;\n  }\n  .sheet .edit .actions { position: static; }\n}\n" +
  "\n.capture-entrypoints {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  gap: 8px;\n}\n.capture-entrypoints button {\n  min-height: 46px;\n  border: 1px solid #fff8;\n  border-radius: 8px;\n  background: #f8faf9;\n  color: #193138;\n  font-weight: 650;\n}\n.capture-entrypoints button:first-child {\n  justify-content: space-between;\n  padding: 8px 12px;\n  white-space: normal;\n  overflow-wrap: anywhere;\n  text-align: start;\n}\n.capture-entrypoints button:last-child { width: 46px; background: #e6f0eb; }\n.capture-entrypoints button:focus-visible { outline-color: #a0e6d6; }\n" +
  // Snapping pulls the scrollbar back while the user drags it.
  ".lanes,#areaTabs,.planTabs{scroll-snap-type:none}" +
  "#groupTabs{display:flex;flex-wrap:wrap;gap:4px;padding:0 0 7px}#groupTabs[hidden]{display:none}" +
  "#groupTabs .category{position:relative;height:26px;min-height:0;padding:0 9px;font-size:12px;font-weight:500;gap:5px;border-color:transparent;border-radius:999px;background:none;color:var(--muted)}#groupTabs .category b{font-size:11px}" +
  "#groupTabs .category:hover{border-color:var(--line)}#groupTabs .category[aria-pressed=true]{background:var(--pale);color:var(--brand);font-weight:700}#groupTabs .category[aria-pressed=true] b{color:var(--brand)}" +
  // Small to look at, still easy to tap.
  "@media (any-pointer:coarse){#groupTabs{row-gap:12px;padding:4px 0 12px}#groupTabs .category{height:30px;font-size:13px}#groupTabs .category:after{content:'';position:absolute;inset:-6px -2px}}" +
  ".incategory .where{display:none}" +
  ".subhead{margin:0;padding:14px 14px 6px;font-size:14px;color:var(--brand);border-bottom:1px solid var(--line)}" +
  ".notes.subs{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;margin:6px 0 0;font-size:.92em}" +
  "#conflicts{margin:10px 0;padding:10px 12px;border-radius:10px;border:1px solid #c98a2b;background:#fff4df;color:#6b4300;overflow-wrap:anywhere}";
const landscape = `<svg class="land" viewBox="0 0 450 200" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
 <circle cx="103" cy="81" r="39" fill="#efc682"/><path d="M0 98Q43 32 132 91T278 86Q323 71 363 116L410 200H0Z" fill="#46847e"/><path d="M0 108Q73 111 148 67Q179 48 227 101T360 145L405 200H0Z" fill="#316e69"/><path d="M0 125Q58 63 161 123T356 109L450 200H0Z" fill="#205a59"/><path d="M0 139Q149 209 245 136T460 200H0Z" fill="#113f43"/>
 <path d="M241 206C293 154 57 175 95 128S211 126 179 69" fill="none" stroke="#b0eee0" stroke-width="2.3" stroke-dasharray="4 6" stroke-linecap="round"/><g fill="#fff7d7"><circle cx="179" cy="69" r="4"/><circle cx="106" cy="119" r="4"/><circle cx="150" cy="166" r="4"/><path d="M178 69V37h2v32z"/><path d="M180 38l23 6-23 8z"/></g><path d="M37 44q7-4 12 2q3-6 11-5m-5 19q5-4 9 1q2-5 9-5" fill="none" stroke="#bedad0" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;
function keepKeyboardFieldVisible(root, win) {
  const viewport = win.visualViewport;
  const textFieldSelector = "textarea, input:not([type]), input[type=text], input[type=search], input[type=number]";
  let field = null;
  let timer;
  const reveal = () => {
    if (!field?.isConnected || !field.matches(":focus")) return;
    const top = viewport?.offsetTop ?? 0;
    const height = viewport?.height ?? win.innerHeight;
    if (height <= 0) return;
    const rect = field.getBoundingClientRect();
    const visibleHeight = Math.min(rect.height, Math.max(0, height - 20));
    if (rect.top < top + 8 || rect.top + visibleHeight > top + height - 8) {
      field.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    }
  };
  const scheduleReveal = (delay) => {
    win.clearTimeout(timer);
    if (field) timer = win.setTimeout(reveal, delay);
  };
  const onFocus = (event) => {
    const target = event.target;
    if (target.matches?.(textFieldSelector)) {
      field = target;
      // Some Android keyboards scroll the WebView as their opening animation finishes.
      scheduleReveal(350);
    }
  };
  const onBlur = (event) => {
    if (field !== event.target) return;
    field = null;
    win.clearTimeout(timer);
  };
  const onResize = () => scheduleReveal(120);
  root.addEventListener("focusin", onFocus);
  root.addEventListener("focusout", onBlur);
  viewport?.addEventListener("resize", onResize);
  win.addEventListener("resize", onResize);
  return () => {
    win.clearTimeout(timer);
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("focusout", onBlur);
    viewport?.removeEventListener("resize", onResize);
    win.removeEventListener("resize", onResize);
  };
}
function attachBoard(
  host,
  load,
  save,
  notify,
  startState = {},
  media = null,
  openCapture = null,
  format = { read: readBoard },
) {
  const doc = host.ownerDocument,
    win = doc.defaultView;
  // openCapture replaces the quick field (phones); format.add only adds buttons (desktop).
  const addAt = openCapture || format.add;
  const touchInput = win.matchMedia("(any-pointer: coarse)");
  const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>${boardCSS}${flagCSS}</style><main dir="rtl" lang="ar-u-nu-latn">
  <div class="mast"><div class="brand"><i>${icon("Route", 24)}</i>مسار <b>مهامي</b></div>
  <div class="day"></div></div>
  <div id="conflicts" role="alert" hidden></div>
  <section class="hero">${landscape}<div class="hero-content"><div id="focus"></div>
   ${openCapture ? `<div class="capture-entrypoints">
     <button type="button" data-a="capture-text"><span>اكتب فكرة أو أملِها</span><span aria-hidden="true">+</span></button>
     <button type="button" data-a="capture-audio" aria-label="ابدأ تسجيلًا صوتيًا">${icon("Mic", 20)}</button>
   </div>` : ""}
   <form id="capture" ${openCapture ? "hidden" : ""}>${icon("Plus", 21)}<slot name="quick"></slot>${addAt && !openCapture ? `<button type="button" data-a="capture-full" class="more-add" aria-label="مهمة بتصنيف وتفاصيل" title="مهمة بتصنيف وتفاصيل">${icon("Tag", 18)}</button>` : ""}${micButton()}<button type="submit" aria-label="أضف للوارد">${icon("ArrowLeft", 20)}</button></form>${voicePanel()}</div></section>
  <section class="areaNav" aria-label="التصنيفات">
  <div class="areaHead"><strong>${icon("Tag", 15)} التصنيفات</strong><div><button data-a="hothead" data-group="" id="hotarea" class="flagbtn wide" hidden>${icon("Flag", 14)}تصنيف عاجل</button><button data-a="area-edit" hidden>${icon("Pencil", 14)}تعديل التصنيف</button><button data-a="area-new">${icon("Plus", 16)}تصنيف جديد</button></div></div>
  <div id="areaTabs" role="group" aria-label="تصفية حسب التصنيف"></div>
  <div id="groupTabs" role="group" aria-label="تصفية حسب التصنيف الفرعي" hidden></div>
  <form id="categoryForm" hidden>
   <input aria-label="اسم التصنيف" id="categoryName" placeholder="اسم التصنيف" maxlength="64" required autocomplete="off">
   <button type="submit" class="primary">حفظ</button><button type="button" data-a="area-cancel" class="outline">إلغاء</button>
   <button type="button" data-a="area-remove" class="remove">إزالة التصنيف</button>
   <small hidden id="areaConfirm">ستبقى المهام وسجلّاتها في «غير مصنّف». اضغط «تأكيد الإزالة» للمتابعة.</small>
  </form>
  </section>
  <div class="nav"><div class="tabs"></div><div class="tools">${btn("search", "بحث", "Search") + btn("filters", "تصفية وترتيب", "SlidersHorizontal")}</div></div>
  <div id="filters" hidden><input type="search" id="q" placeholder="ابحث في العناوين والخطوات والملاحظات" aria-label="بحث">
  <select id="sort" aria-label="الترتيب"><option value="auto">ترتيب تلقائي</option><option value="fresh">الأحدث</option><option value="priority">الأولوية</option><option value="due">أقرب موعد</option></select>
  <button data-a="clear">مسح</button></div>
  <div id="chips"></div><div id="body"></div><div class="hint" role="status"></div><datalist id="areas"></datalist>
 </main>`;
  const $ = (s) => shadow.querySelector(s),
    main = $("main");
  // Keep the text field visible as a native editable target to Obsidian's mobile WebView.
  const quick = doc.createElement("input");
  quick.className = "masar-entry";
  quick.slot = "quick";
  quick.type = "text";
  quick.autocomplete = "off";
  quick.enterKeyHint = "done";
  quick.setAttribute("aria-label", "التقاط مهمة");
  quick.placeholder = "اكتب فكرة أو أملِها بلوحة المفاتيح…";
  host.append(quick);
  quick.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing && !quick.readOnly) {
      event.preventDefault();
      $("#capture").requestSubmit();
    }
  });
  const ui = Object.assign(
    {
      view: "stats",
      days: 7,
      filter: "all",
      id: null,
      drawer: false,
      edit: null,
      area: null,
      group: null,
      sort: "auto",
      q: "",
      quick: "",
    },
    startState,
  );
  let categories = [],
    urgentHeads = new Set(),
    editArea = null,
    editMembers = [],
    drills = [],
    drillIndex = null,
    tasks = [],
    small = false,
    busy = false,
    stopped = false,
    flashTimer,
    popup,
    poproot,
    stopTrackingPopupKeyboard,
    stopTrackingViewport,
    returnFocus,
    dragged,
    obs,
    seq = 0,
    typing;
  const selected = () => tasks.find((t) => t.id === ui.id);
  const inView = (t) => areaMatch(t, ui.area) && groupMatch(t, ui.group);
  // Where a new task goes: the category and sub-category on screen.
  const here = () => ({ area: ui.area || "", ...(ui.group ? { group: ui.group } : {}) });
  const getId = (n) => n.closest("[data-id]")?.dataset.id || ui.id;
  const txt = (v) =>
    latinDigits(v)
      .toLowerCase()
      .replace(/[أإآ]/g, "ا")
      .replace(/[ًٌٍَُِّْـ]/g, "");
  const searchText = (t) =>
    [t.title, t.area, t.note, t.next, t.owner, t.tags, ...(t.file ? t.subtasks.map((s) => s.title) : [])].join(
      " ",
    );
  const itemDate = (t) => t.history.at(-1)?.at || "";
  const filtered = () => {
    const query = txt(ui.q.trim());
    let a = tasks.filter(
      (t) =>
        (ui.view === "archive" ? t.archived : !t.archived) &&
        inView(t) &&
        (!ui.urgentOnly || !["list", "archive", "board"].includes(ui.view) || isHot(t)) &&
        (!query || txt(searchText(t)).includes(query)),
    );
    const priority = (a, b) => b.priority - a.priority,
      bydate = (a, b) => (nextDate(a) || "z").localeCompare(nextDate(b) || "z");
    const fresh = (a, b) => itemDate(b).localeCompare(itemDate(a));
    const rank = (t) =>
      t.status === "doing"
        ? 0
        : t.status === "done"
          ? 8
          : t.status === "later"
            ? 7
            : nextDate(t) && nextDate(t) <= today()
              ? 1
              : t.status === "ready"
                ? 2
                : t.status === "inbox"
                  ? 3
                  : 4;
    if (ui.sort === "fresh") a.sort(fresh);
    else if (ui.sort === "priority") a.sort(priority);
    else if (ui.sort === "due") a.sort(bydate);
    else {
      // What is being done, then everything urgent, then the usual order.
      const tier = (t) => (t.status === "doing" ? 0 : t.status === "done" ? 3 : isHot(t) ? 1 : 2);
      a.sort((a, b) => tier(a) - tier(b) || rank(a) - rank(b) || priority(a, b) || bydate(a, b));
    }
    return a;
  };
  function flash(msg, error = false) {
    if (stopped || !host.isConnected) {
      notify(msg);
      return;
    }
    const node = poproot?.querySelector(".hint") || $(".hint");
    msg = latinDigits(msg);
    node.textContent = msg;
    node.classList.toggle("error", error);
    node.classList.add("show");
    win.clearTimeout(flashTimer);
    flashTimer = win.setTimeout(() => node.classList.remove("show"), error ? 6500 : 2600);
  }
  function closePopup() {
    if (!popup) return;
    stopTrackingViewport?.();
    stopTrackingViewport = null;
    stopTrackingPopupKeyboard?.();
    stopTrackingPopupKeyboard = null;
    popup.remove();
    popup = null;
    poproot = null;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
  const headFlag = (area, group) =>
    `<button type="button" class="flagbtn" data-a="hothead" data-area="${esc(area)}" data-group="${esc(group)}" aria-pressed="${urgentHeads.has(pathKey(area, group))}" aria-label="عاجل" title="عاجل">${icon("Flag", 14)}</button>`;
  function fillPickers(root) {
    for (const select of root.querySelectorAll('select[name="path"]:empty'))
      pickerOptions(doc, select, tasks, select.dataset.area, select.dataset.group);
  }
  function showPane() {
    const task = ui.edit || selected();
    if (!ui.drawer || !task) {
      closePopup();
      return;
    }
    if (!popup) {
      returnFocus = shadow.activeElement;
      popup = doc.createElement("div");
      popup.className = "masar-overlay";
      doc.body.append(popup);
      poproot = popup.attachShadow({ mode: "open" });
      poproot.innerHTML = `<style>${boardCSS}${flagCSS}</style><div class="overlay" dir="rtl" lang="ar-u-nu-latn"><section class="sheet" role="dialog" tabindex="-1" aria-label="تفاصيل المهمة" aria-modal="true"></section><div class="hint" role="status"></div></div>`;
      const viewport = win.visualViewport;
      if (viewport && win.matchMedia("(pointer: coarse)").matches) {
        const fitToViewport = () => {
          if (viewport.height <= 0) return;
          popup.style.setProperty("--masar-visible-height", viewport.height + "px");
          popup.style.setProperty("--masar-visible-top", Math.max(0, viewport.offsetTop) + "px");
        };
        fitToViewport();
        viewport.addEventListener("resize", fitToViewport);
        viewport.addEventListener("scroll", fitToViewport);
        stopTrackingViewport = () => {
          viewport.removeEventListener("resize", fitToViewport);
          viewport.removeEventListener("scroll", fitToViewport);
        };
      }
      connect(poproot);
      if (touchInput.matches) stopTrackingPopupKeyboard = keepKeyboardFieldVisible(poproot, win);
      poproot.querySelector(".overlay").addEventListener("click", (e) => {
        if (e.target === e.currentTarget && !ui.edit) close();
      });
    }
    const el = poproot.querySelector(".sheet");
    // A refresh of the same task keeps the reading position and does not take focus.
    const view = task.id + (ui.edit ? ":edit" : ""),
      same = el.dataset.view === view,
      top = el.scrollTop,
      focused = !!poproot.activeElement;
    el.dataset.view = view;
    el.innerHTML = detail(task, true, !!ui.edit, media) + $("#areas").outerHTML;
    fillPickers(el);
    el.scrollTop = same ? top : 0;
    if (!touchInput.matches && (!same || focused)) el.focus({ preventScroll: true });
  }
  function close() {
    ui.edit = null;
    ui.drawer = false;
    closePopup();
    render();
  }
  function showConflicts() {
    const copies = format.conflicts?.() || [],
      box = $("#conflicts");
    box.hidden = !copies.length;
    box.textContent = copies.length
      ? "في نسخة متعارضة من المزامنة، وممكن فيها مهام مش هون: " + copies.join("، ")
      : "";
  }
  function render() {
    if (stopped) return;
    $(".day").innerHTML =
      icon("CalendarDays", 17) +
      fmt(new Date(), { weekday: "long", day: "numeric", month: "long" }) +
      " · " +
      fmt(new Date(), { calendar: "islamic-umalqura", day: "numeric", month: "long", year: "numeric" });
    showConflicts();
    $('[data-a="area-new"]').hidden = !!format.file;
    const areas = categories;
    if (ui.area && !areas.includes(ui.area)) ui.area = null;
    // A sub-category goes away with its last task or when another category is chosen.
    if (!ui.area || !tasks.some((t) => inView(t))) ui.group = null;
    const active = tasks.find((t) => t.status === "doing" && !t.archived && inView(t));
    const bar = $("#areaTabs"),
      offset = bar.scrollLeft;
    bar.innerHTML = areaTabs(areas, tasks, ui.area, ui.view === "archive", urgentHeads);
    const subs = $("#groupTabs");
    subs.innerHTML = ui.area ? groupTabs(ui.area, tasks, ui.group, ui.view === "archive", urgentHeads) : "";
    subs.hidden = !subs.innerHTML;
    const hotArea = $("#hotarea");
    hotArea.hidden = !(format.file && ui.area);
    hotArea.dataset.area = ui.area || "";
    hotArea.dataset.group = ui.group || "";
    hotArea.setAttribute("aria-pressed", String(urgentHeads.has(pathKey(ui.area, ui.group))));
    bar.scrollLeft = offset;
    $('[data-a="area-edit"]').hidden = !ui.area || !!format.file;
    quick.placeholder = ui.area
      ? "أضف فكرة إلى " + latinDigits(ui.group ? shortGroup(ui.group, [...categoryPaths(tasks).get(ui.area)]) : ui.area) + "…"
      : "اكتب فكرة أو أملِها بلوحة المفاتيح…";
    $("#focus").innerHTML = active
      ? `<div class="hero-label">${icon("CircleDot", 16)} أعمل الآن على</div><button data-a="open" data-id="${active.id}" class="focus-title">${esc(active.title)} ${icon("ChevronLeft", 17)}</button>`
      : `<div class="hero-label">${icon("Inbox", 16)} ${count(tasks.filter((t) => !t.archived && t.status === "inbox" && inView(t)).length)} في الوارد</div><div class="focus-title">ما الذي يدور في بالك؟</div>`;
    $(".tabs").innerHTML = [
      ["stats", "ChartNoAxesCombined", "الملخص"],
      ["list", "List", "مهامي"],
      ["board", "Columns3", "اللوحة"],
      ["map", "LayoutGrid", "الخارطة"],
      ["plan", "CalendarDays", "التخطيط"],
      ["history", "History", "الحركة"],
      ["archive", "Archive", "الأرشيف"],
    ]
      .map(
        ([k, svg, name]) =>
          `<button data-a="view" data-view="${k}" aria-pressed="${ui.view === k}" aria-label="${name}" title="${name}">${icon(svg, 17)}<span>${name}</span></button>`,
      )
      .join("");
    $("#areas").innerHTML = areas.map((k) => `<option value="${esc(k)}"></option>`).join("");
    $("#filters").hidden = !ui.filters;
    $("#sort").hidden = ["stats", "history", "plan"].includes(ui.view);
    $("#q").value = ui.q;
    $("#sort").value = ui.sort;
    $(".tools").classList.toggle("on", !!(ui.q || ui.sort !== "auto" || ui.filters));
    const all = filtered(),
      showChips = ["list", "archive"].includes(ui.view);
    if (!showChips) ui.filter = "all";
    const c = $("#chips"),
      scroll = c.scrollLeft;
    c.hidden = !showChips && ui.view !== "board";
    const hotChip = `<button data-a="hotonly" class="hotchip" aria-pressed="${!!ui.urgentOnly}">${icon("Flag", 13)} العاجل</button>`;
    if (ui.view === "board") c.innerHTML = hotChip;
    if (showChips)
      c.innerHTML = hotChip + ["all", ...order]
        .map((k) => {
          const n = k === "all" ? all.length : all.filter((t) => t.status === k).length;
          return `<button data-a="chip" data-chip="${k}" aria-pressed="${ui.filter === k}" ${k !== "all" ? swatch(k) : ""}>${k === "all" ? "الكل" : states[k][0]} <b>${count(n)}</b></button>`;
        })
        .join("");
    c.scrollLeft = scroll;
    const rows = all.filter((t) => ui.filter === "all" || ui.filter === t.status);
    const grouped = format.file && ui.area && ui.view === "list";
    if (grouped) rows.sort((a, b) => !!b.under - !!a.under || a.groupAt - b.groupAt || isHot(b) - isHot(a));
    const pageKey = [ui.view, ui.area, ui.group, ui.filter, ui.q, ui.sort].join("|");
    if (pageKey !== ui.pageKey) Object.assign(ui, { pageKey, limit: 50 });
    const paged = (list, draw) =>
      list.slice(0, ui.limit).map(draw).join("") +
      (list.length > ui.limit
        ? '<button type="button" class="more" data-a="more">عرض المزيد (' + count(list.length - ui.limit) + ")</button>"
        : "");
    const subhead = (t, i) =>
      grouped && t.group && t.group !== ui.group && t.group !== rows[i - 1]?.group
        ? '<h3 class="subhead">' + esc(t.group) + " · " + count(rows.filter((r) => r.group === t.group).length) + headFlag(ui.area, t.group) + "</h3>"
        : "";
    const lastList = $(".list")?.scrollTop || 0,
      container = $("#body"),
      lastScroll = $(".lanes")?.scrollLeft || 0;
    // The tabs and the headings already say where these rows belong.
    container.classList.toggle("incategory", !!(grouped || ui.group));
    const split = !small && showChips && rows.length > 0;
    if (!ui.drawer && !rows.some((t) => t.id === ui.id)) ui.id = rows[0]?.id || null;
    if (ui.view === "stats") {
      const scoped = tasks.filter(
        (t) =>
          inView(t) &&
          (!ui.q ||
            txt(searchText(t)).includes(txt(ui.q.trim()))),
      );
      drills = [];
      const html = dashboard(scoped, ui, drills);
      const group = drillIndex === null ? null : drills[drillIndex];
      container.innerHTML = group
        ? '<div class="drillhead"><button data-a="backstats">' +
          icon("ArrowRight") +
          " الملخص</button>" +
          esc(group.name) +
          " · " +
          count(group.items.length) +
          '</div><div class="list">' +
          (group.items.map((t) => row(t)).join("") || '<div class="empty">لا مهام مطابقة</div>') +
          "</div>"
        : html;
    } else if (ui.view === "plan") {
      container.innerHTML = planMarkup(all, ui, media);
      tick();
    } else if (!rows.length && ui.view !== "board") {
      container.innerHTML = `<div class="empty">${icon("Inbox", 30)}<b>${ui.q || ui.area ? "لا نتائج مطابقة" : ui.view === "archive" ? "الأرشيف فارغ" : "لا مهام هنا"}</b><button data-a="clear">عرض كل المهام</button></div>`;
    } else if (ui.view === "board") {
      container.innerHTML = `<div class="lanes">${order
        .map((k) => {
          const group = rows.filter((t) => t.status === k);
          return `<div class="lane" data-lane="${k}" ${swatch(k)}><div class="lanehead">${badge(k)}<b>${count(group.length)}</b></div>${paged(group, (t) => row(t, true, false, !touchInput.matches)) || `<div class="dropzone">${icon(states[k][1], 22)}<span>${k === "doing" ? "مهمة واحدة في كل مرة" : "لا مهام"}</span></div>`}</div>`;
        })
        .join("")}</div>`;
      $(".lanes").scrollLeft = lastScroll;
    } else if (ui.view === "history") {
      const events = rows
        .flatMap((t) => t.history.map((h) => ({ t, h })))
        .filter(({ t, h }) => !t.file || h.at)
        .sort((a, b) => (b.h.at || "").localeCompare(a.h.at || ""));
      container.innerHTML = `<div class="feed">${timeline(events, true)}</div>`;
    } else {
      container.innerHTML = `<div class="columns ${split ? "split" : ""}"><div class="list">${paged(rows, (t, i) => subhead(t, i) + row(t, false, split && ui.id === t.id))}</div>${split ? `<aside>${detail(selected() || rows[0], false, false, media)}</aside>` : ""}</div>`;
    }
    if ($(".list")) $(".list").scrollTop = lastList;
    drawMap();
    if (!ui.edit || !poproot) showPane();
  }
  function open(id, force = false) {
    if (!tasks.find((t) => t.id === id)) return;
    ui.id = id;
    ui.drawer =
      force ||
      small ||
      !["list", "archive"].includes(ui.view) ||
      !filtered().some((t) => t.id === id) ||
      (ui.filter !== "all" && ui.filter !== selected().status);
    render();
  }
  function edit(next) {
    if (!selected()) return;
    ui.edit = { ...selected() };
    ui.drawer = true;
    showPane();
    const field = poproot.querySelector(next ? '[name="next"]' : '[name="title"]');
    if (!touchInput.matches) field.focus();
    else if (next) field.scrollIntoView({ block: "center" });
  }
  let previousText = null,
    renderDate = null;
  async function refresh() {
    const cur = ++seq;
    try {
      const raw = await load();
      if (cur !== seq || stopped) return;
      showConflicts();
      if (raw === previousText && renderDate === today()) return;
      const result = format.read(raw);
      previousText = raw;
      renderDate = today();
      tasks = result.tasks;
      categories = result.areas;
      urgentHeads = new Set(result.urgent);
      render();
    } catch (e) {
      flash(e.message, true);
    }
  }
  async function commit(prev, next, message) {
    if (busy) return;
    busy = true;
    try {
      const text = await save(prev, next);
      ++seq;
      const data = format.read(text);
      previousText = text;
      tasks = data.tasks;
      categories = data.areas;
      urgentHeads = new Set(data.urgent);
      if (!prev) {
        quick.value = "";
        ui.quick = "";
        ui.filter = "all";
        ui.view = "list";
        ui.q = "";
        ui.sort = "auto";
      }
      const wasEditing = !!ui.edit;
      drillIndex = null;
      ui.id = next.id || ui.id;
      ui.edit = null;
      if (next.type === "delete" || next.archived || prev?.archived || !prev) {
        ui.drawer = false;
        closePopup();
      } else if (wasEditing && ui.drawer && poproot) showPane();
      if (next.status && ui.filter !== "all" && ui.filter !== next.status) ui.filter = "all";
      render();
      if (!prev && $(".list")) $(".list").scrollTop = 0;
      flash(message);
    } catch (e) {
      await refresh();
      flash(e.message || "تعذّر الحفظ. احتفظ بالنص وأعد المحاولة.", true);
    } finally {
      busy = false;
    }
  }
  function move(t, s) {
    if (!t || t.status === s) {
      render();
      return;
    }
    commit(t, change(t, { status: s }), "انتقلت من " + states[t.status][0] + " إلى " + states[s][0]);
  }
  function pickArea(key, group = null) {
    ui.area = key;
    ui.group = group;
    ui.filter = "all";
    ui.id = null;
    drillIndex = null;
    ui.q = "";
    $("#categoryForm").hidden = true;
    render();
    if ($(".list")) $(".list").scrollTop = 0;
    const bar = $("#areaTabs"),
      button = bar.querySelector("[aria-pressed=true]");
    if (button) {
      const rect = button.getBoundingClientRect(),
        limit = bar.getBoundingClientRect();
      if (rect.left < limit.left || rect.right > limit.right)
        bar.scrollLeft += rect.left + rect.width / 2 - limit.left - limit.width / 2;
    }
  }
  function manageArea(before) {
    editArea = before;
    editMembers = before ? tasks.filter((t) => areaMatch(t, before)).map((t) => t.id) : [];
    $("#categoryForm").hidden = false;
    $("#areaConfirm").hidden = true;
    $('[data-a="area-remove"]').hidden = !before;
    $('[data-a="area-remove"]').textContent = "إزالة التصنيف";
    const field = $("#categoryName");
    field.value = latinDigits(before);
    field.focus();
    field.select();
  }
  async function persistArea(name) {
    if (busy) return;
    busy = true;
    try {
      const after = latinDigits(name).trim().replace(/\s+/g, " ");
      const data = format.read(
        await save(null, { type: "area-operation", before: editArea, after, members: editMembers }),
      );
      ++seq;
      tasks = data.tasks;
      categories = data.areas;
      urgentHeads = new Set(data.urgent);
      pickArea(after || null);
      flash(after ? "حُفظ التصنيف" : "أزيل التصنيف وبقيت المهام");
    } catch (e) {
      flash(e.message, true);
    } finally {
      busy = false;
    }
  }
  // The mind map: everything joined to one root, or one category on its own. It is a page over
  // the note, reading the same tasks and editing them through the same drawer.
  let mapEl = null,
    maproot = null;
  const mapState = { section: null, closed: new Set(), zoom: 0, hot: false };
  const mapName = (name) => name || "أفكار عابرة";
  const mapData = () => {
    const live = tasks
      .filter((t) => !t.archived && (!mapState.hot || isHot(t)))
      .sort((a, b) => (a.groupAt || 0) - (b.groupAt || 0));
    const all = [...categories, ""];
    const names = all.filter((n) => live.some((t) => (t.area || "") === n));
    return { live, all, names: names.sort((a, b) => urgentHeads.has(b) - urgentHeads.has(a)) };
  };
  function closeMap() {
    mapEl?.remove();
    mapEl = maproot = null;
  }
  function drawMap() {
    if (!maproot) return;
    const { live, all, names } = mapData(),
      box = maproot.querySelector(".canvas"),
      left = box.scrollLeft,
      top = box.scrollTop;
    if (mapState.section !== null && !names.includes(mapState.section)) mapState.section = null;
    // The tasks of one (sub-)category sit in a grid, so the whole map stays near the screen's shape.
    const pin = (attrs, on) =>
      `<button type="button" class="pin flag" ${attrs} aria-pressed="${on}" aria-label="عاجل" title="عاجل">${icon("Flag", 13)}</button>`;
    const leaves = (items) =>
      items.length
        ? `<div class="branch"><div class="leaves" style="--cols:${Math.min(4, Math.ceil(items.length / 3))}">${[...items]
            .sort((a, b) => isHot(b) - isHot(a))
            .map((t) => `<div class="leafbox"><button type="button" class="node leaf ${t.status}${isHot(t) ? " hot" : ""}" data-a="open" data-id="${t.id}">${esc(t.title)}</button>${pin(`data-a="hot" data-id="${t.id}"`, t.priority === 3)}</div>`)
            .join("")}</div></div>`
        : "";
    const branch = (key, name, n, kind, kids, tint = "", head = null) => {
      const shut = mapState.closed.has(key),
        at = head && `data-area="${esc(head[0])}" data-group="${esc(head[1])}"`;
      const tools = head
        ? (head[0] ? pin(`data-a="hothead" ${at}`, urgentHeads.has(key)) : "") +
          (addAt ? `<button type="button" class="pin" data-a="mapadd" ${at} aria-label="أضف مهمة هنا" title="أضف مهمة هنا">＋</button>` : "")
        : "";
      return `<div class="branch"${tint ? ` style="--accent:${tint}"` : ""}><span class="nodebox"><button type="button" class="node ${kind}${urgentHeads.has(key) ? " hot" : ""}" data-a="fold" data-key="${esc(key)}" aria-expanded="${!shut}">${esc(name)} <b>${count(n)}</b>${shut ? " ＋" : ""}</button>${tools}</span>${shut ? "" : `<div class="kids">${kids()}</div>`}</div>`;
    };
    const section = (name) => {
      const list = live.filter((t) => (t.area || "") === name),
        tint = (areaStyles.get(name) || palettes[all.indexOf(name) % palettes.length])[1];
      // depth 0 is the category, 1 a sub-category, 2 a sub-sub-category.
      const level = (items, group, depth) => {
        const own = items.filter((t) => (t.group || "") === group);
        const next = [...new Set(items.filter((t) => (t.group || "") !== group).map((t) => t.group.split(SEP)[depth]))]
          .map((part) => (group ? group + SEP + part : part))
          .sort((a, b) => urgentHeads.has(pathKey(name, b)) - urgentHeads.has(pathKey(name, a)));
        return (
          leaves(own) +
          next
            .map((g) => {
              const inside = items.filter((t) => t.group === g || (t.group || "").startsWith(g + SEP));
              return branch(pathKey(name, g), g.split(SEP).at(-1), inside.length, "sub", () => level(inside, g, depth + 1), "", [name, g]);
            })
            .join("")
        );
      };
      return branch(name, mapName(name), list.length, "cat", () => level(list, "", 0), tint, [name, ""]);
    };
    // The whole map: the root in the middle, half the tasks on each side. dir=ltr mirrors a side.
    // A sub-category costs about as much height as a few tasks.
    const weights = names.map((name) => {
        const list = live.filter((t) => (t.area || "") === name);
        return list.length + 4 * new Set(list.map((t) => t.group || "")).size;
      }),
      total = weights.reduce((a, b) => a + b, 0);
    let half = 0,
      seen = 0;
    while (half < names.length && seen + weights[half] / 2 < total / 2) seen += weights[half++];
    const side = (list, dir) => `<div class="kids" dir="${dir}">${list.map(section).join("")}</div>`;
    box.innerHTML =
      mapState.section === null
        ? `<div class="branch">${side(names.slice(0, half), "ltr")}<span class="node root">مهامي <b>${count(live.length)}</b></span>${side(names.slice(half), "rtl")}</div>`
        : section(mapState.section);
    box.firstElementChild.style.zoom = mapState.zoom;
    box.scrollLeft = left;
    box.scrollTop = top;
    const button = (a, label, extra = "") => `<button type="button" data-a="${a}" ${extra}>${label}</button>`;
    maproot.querySelector(".mapbar").innerHTML =
      button("mapclose", "✕ إغلاق") +
      button("zoom", "−", 'data-step="0.8" aria-label="تبعيد"') +
      button("zoom", "＋", 'data-step="1.25" aria-label="تقريب"') +
      button("fit", "كلها بالشاشة") +
      button("foldall", mapState.closed.size ? "افتح الكل" : "اطوِ المهام") +
      button("hotmap", "⚑ العاجل بس", `aria-pressed="${mapState.hot}"`) +
      (addAt ? button("mapadd", "＋ مهمة") : "");
    const secs = maproot.querySelector(".mapsecs"),
      offset = secs.scrollLeft;
    secs.innerHTML = [null, ...names]
      .map((n, i) => button("sec", n === null ? "الخارطة الكاملة" : esc(mapName(n)), `data-i="${i - 1}" aria-pressed="${mapState.section === n}"`))
      .join("");
    secs.scrollLeft = offset;
  }
  // Zoom around a point of the map (the middle by default). Right-to-left: scrollLeft runs negative.
  function zoomMap(next, x, y) {
    const box = maproot.querySelector(".canvas"),
      r = box.getBoundingClientRect(),
      old = mapState.zoom;
    x ??= r.width / 2;
    y ??= r.height / 2;
    mapState.zoom = Math.min(2, Math.max(0.05, next));
    const fromRight = -box.scrollLeft + r.width - x,
      fromTop = box.scrollTop + y,
      grow = mapState.zoom / old;
    box.firstElementChild.style.zoom = mapState.zoom;
    box.scrollLeft = -(fromRight * grow - (r.width - x));
    box.scrollTop = fromTop * grow - y;
  }
  const homeMap = () =>
    maproot
      .querySelector(mapState.section === null ? ".node.root" : ".node")
      .scrollIntoView({ block: "center", inline: mapState.section === null ? "center" : "start" });
  // The whole map opens as an overview; a single category opens at a readable size.
  function showMap() {
    if (mapState.section === null) return mapAction("fit");
    zoomMap(win.innerWidth < 600 ? 0.6 : 0.8);
    homeMap();
  }
  function openMap() {
    if (mapEl) return;
    mapEl = doc.createElement("div");
    mapEl.className = "masar-overlay";
    mapEl.style.zIndex = "45"; // under Obsidian's own dialogs and notices
    doc.body.append(mapEl);
    maproot = mapEl.attachShadow({ mode: "open" });
    maproot.innerHTML = `<style>${boardCSS}${flagCSS}${mapCSS}</style><div class="mindmap" dir="rtl" lang="ar-u-nu-latn"><div class="mapbar"></div><div class="mapsecs"></div><div class="canvas" tabindex="-1"></div></div>`;
    connect(maproot);
    const box = maproot.querySelector(".canvas");
    const at = (x, y) => {
      const r = box.getBoundingClientRect();
      return [x - r.left, y - r.top];
    };
    const spread = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    let pinch = null;
    box.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) pinch = { d: spread(e.touches), z: mapState.zoom };
    }, { passive: true });
    box.addEventListener("touchmove", (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const [a, b] = e.touches;
      zoomMap((pinch.z * spread(e.touches)) / pinch.d, ...at((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2));
    }, { passive: false });
    box.addEventListener("touchend", () => (pinch = null));
    box.addEventListener("wheel", (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomMap(mapState.zoom * Math.exp(-e.deltaY / 200), ...at(e.clientX, e.clientY));
    }, { passive: false });
    // Touches must not reach Obsidian's own swipe gestures.
    for (const type of ["touchstart", "touchmove", "touchend"]) mapEl.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
    mapState.zoom ||= 1;
    drawMap();
    showMap();
    box.focus({ preventScroll: true });
  }
  function mapAction(a, node) {
    const box = maproot.querySelector(".canvas");
    if (a === "mapclose") return closeMap();
    if (a === "zoom") return zoomMap(mapState.zoom * Number(node.dataset.step));
    if (a === "fit") {
      // Twice: borders and line heights do not shrink exactly with the zoom.
      for (let i = 0; i < 2; i++) {
        const size = box.firstElementChild.getBoundingClientRect(),
          r = box.getBoundingClientRect();
        zoomMap(mapState.zoom * Math.min((r.width - 40) / size.width, (r.height - 40) / size.height));
      }
      return homeMap();
    }
    if (a === "mapadd") return addAt?.(node.dataset.area ?? (mapState.section || ""), false, node.dataset.group || "");
    if (a === "hotmap") {
      mapState.hot = !mapState.hot;
      mapState.closed.clear();
      drawMap();
      return showMap();
    }
    if (a === "sec") {
      mapState.section = node.dataset.i === "-1" ? null : mapData().names[node.dataset.i];
      mapState.closed.clear();
      drawMap();
      return showMap();
    }
    if (a === "foldall") {
      if (mapState.closed.size) mapState.closed.clear();
      else for (const t of mapData().live) mapState.closed.add(pathKey(t.area || "", t.group));
      drawMap();
      return homeMap();
    }
    if (a === "fold") {
      const key = node.dataset.key,
        before = node.getBoundingClientRect();
      if (!mapState.closed.delete(key)) mapState.closed.add(key);
      drawMap();
      // Keep the tapped node where the finger is.
      const after = [...box.querySelectorAll("[data-key]")].find((n) => n.dataset.key === key)?.getBoundingClientRect();
      if (after) box.scrollBy(after.left - before.left, after.top - before.top);
    }
  }
  function connect(root) {
    // Obsidian recognizes its own swipe gestures outside the dashboard.
    for (const eventType of ["touchstart", "touchmove", "touchend", "touchcancel"]) {
      root.addEventListener(eventType, (event) => {
        if (event.target !== quick || eventType === "touchmove") event.stopPropagation();
      }, { passive: true });
    }
    for (const ev of ["mousedown", "pointerdown", "dblclick", "keyup", "beforeinput", "paste"])
      root.addEventListener(ev, (e) => {
        if (e.target !== quick) e.stopPropagation();
      });
    root.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape") {
        if (!$("#categoryForm").hidden && root === shadow) {
          $("#categoryForm").hidden = true;
          return;
        }
        if (ui.edit) {
          ui.edit = null;
          showPane();
        } else if (ui.drawer) close();
        else if (mapEl) closeMap();
        else if (ui.filters) {
          ui.filters = false;
          render();
        }
      }
      if (e.key === "Tab" && root === poproot) {
        const focus = Array.from(root.querySelectorAll("button,input,textarea,select"));
        if (
          (e.shiftKey && root.activeElement === focus[0]) ||
          (!e.shiftKey && root.activeElement === focus.at(-1))
        ) {
          e.preventDefault();
          focus[e.shiftKey ? focus.length - 1 : 0]?.focus();
        }
      }
    });
    root.addEventListener("click", (e) => {
      e.stopPropagation();
      const node = e.target.closest("[data-a]");
      if (!node || busy) return;
      const { a, view, chip, to } = node.dataset;
      if (a === "capture-text" || a === "capture-audio") {
        openCapture?.(ui.area || "", a === "capture-audio", ui.group || "");
        return;
      }
      if (
        e.detail > 0 &&
        ["view", "plan", "area", "group", "open", "drill", "move", "edit", "days"].includes(a) &&
        !win.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        win.requestAnimationFrame(() => {
          const el = poproot?.querySelector(".sheet") || $("#body");
          if (!el?.animate || stopped) return;
          el.getAnimations().forEach((x) => x.cancel());
          el.animate(
            [
              { opacity: 0.65, transform: "translateY(5px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: poproot ? 185 : 140, easing: "cubic-bezier(.2,.8,.2,1)" },
          );
        });
      }
      const t = selected();
      if (a === "area") pickArea([null, ...categories, ""][Number(node.dataset.offset)]);
      if (a === "group") pickArea(ui.area, node.dataset.group ?? null);
      if (a === "area-new" || a === "area-edit") manageArea(a === "area-edit" ? ui.area : null);
      if (a === "area-cancel") $("#categoryForm").hidden = true;
      if (a === "area-remove") {
        if ($("#areaConfirm").hidden) {
          $("#areaConfirm").hidden = false;
          node.textContent = "تأكيد الإزالة";
        } else persistArea("");
      }
      if (a === "more") {
        ui.limit += 50;
        render();
      }
      if (a === "plan") {
        ui.plan = node.dataset.plan;
        render();
      }
      if (a === "day") {
        ui.calendar = node.dataset.day;
        render();
      }
      if (a === "month-prev" || a === "month-next") {
        const d = new Date((ui.calendar || today()) + "T12:00");
        d.setDate(1);
        d.setMonth(d.getMonth() + (a === "month-prev" ? -1 : 1));
        ui.calendar = localDay(d.toISOString());
        render();
      }
      if (a === "schedule") {
        edit(false);
        const field = poproot.querySelector("[name=due]");
        if (!touchInput.matches) field.focus();
        field.scrollIntoView({ block: "center" });
      }
      if (a === "snooze") {
        const item = tasks.find((k) => k.id === getId(node));
        if (item)
          commit(
            item,
            change(item, { snooze: new Date(Date.now() + 600000).toISOString() }),
            "تذكير بعد 10 دقائق",
          );
      }
      if (a === "calendar-export")
        media
          .exportCalendar(t)
          .then(() => flash("حُفظ ملف الموعد في Masar Calendar"))
          .catch((e) => flash(e.message, true));
      if (a === "system")
        media
          .alerts()
          .then((m) => flash(m))
          .catch((e) => flash(e.message, true));
      if (a === "timer-toggle") {
        if (ui.timerEnd) {
          ui.seconds = Math.max(1, Math.ceil((ui.timerEnd - Date.now()) / 1000));
          ui.timerEnd = 0;
        } else ui.timerEnd = Date.now() + (ui.seconds || 1500) * 1000;
        render();
      }
      if (a === "timer-break" || a === "timer-reset") {
        ui.timerEnd = 0;
        ui.seconds = a === "timer-reset" ? 1500 : 300;
        render();
      }
      if (a === "days") {
        ui.days = Number(node.dataset.days);
        drillIndex = null;
        render();
      }
      if (a === "drill") {
        drillIndex = Number(node.dataset.group);
        render();
      }
      if (a === "backstats") {
        drillIndex = null;
        render();
      }
      if (root === maproot && /^(mapclose|zoom|fit|sec|foldall|fold|mapadd|hotmap)$/.test(a)) return mapAction(a, node);
      if (a === "view" && view === "map") return openMap();
      if (a === "view") {
        drillIndex = null;
        ui.view = view;
        ui.filter = "all";
        render();
      }
      if (a === "open") open(getId(node), root === maproot);
      if (a === "chip") {
        ui.filter = chip;
        render();
        if ($(".list")) $(".list").scrollTop = 0;
      }
      if (a === "search" || a === "filters") {
        ui.filters = !ui.filters || a === "search";
        render();
        if (a === "search") $("#q").focus();
      }
      if (a === "clear") {
        ui.q = "";
        ui.sort = "auto";
        ui.area = null;
        ui.group = null;
        ui.filter = "all";
        ui.view = "list";
        ui.filters = false;
        ui.urgentOnly = false;
        render();
      }
      if (a === "close") close();
      if (a === "capture-full") addAt(ui.area || "", false, ui.group || "");
      if (a === "hot") {
        // The row, map node or drawer that was tapped, not whatever is selected.
        const tapped = tasks.find((x) => x.id === getId(node));
        if (tapped) commit(tapped, change(tapped, { priority: tapped.priority === 3 ? 0 : 3 }), tapped.priority === 3 ? "ما عادت عاجلة" : "صارت عاجلة");
      }
      if (a === "hothead") {
        const urgent = node.getAttribute("aria-pressed") !== "true";
        commit(true, { type: "urgent-head", area: node.dataset.area, group: node.dataset.group, urgent }, urgent ? "التصنيف صار عاجل" : "التصنيف ما عاد عاجل");
      }
      if (a === "hotonly") {
        ui.urgentOnly = !ui.urgentOnly;
        render();
      }
      if (a === "edit" || a === "edit-next") edit(a === "edit-next");
      if (a === "cancel") {
        ui.edit = null;
        showPane();
      }
      if (a === "move") move(t, to);
      if (a === "delete" && t) {
        // Two taps, the same way a category is removed.
        if (!node.dataset.sure) {
          node.dataset.sure = "1";
          node.textContent = "تأكيد الحذف النهائي";
        } else commit(t, { type: "delete", id: t.id }, "حُذفت المهمة");
      }
      if (a === "archive" && t)
        commit(t, change(t, { archived: !t.archived }), t.archived ? "استُعيدت المهمة" : "نُقلت إلى الأرشيف");
    });
    root.addEventListener("submit", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.target.id === "categoryForm") {
        const name = $("#categoryName").value.trim();
        if (name) persistArea(name);
        return;
      }
      if (e.target.id === "capture") {
        if (quick.readOnly) return;
        const val = quick.value.trim();
        if (val) commit(null, makeTask(latinDigits(val), here()), "أُضيفت إلى الوارد");
      } else if (e.target.id === "edit" && ui.edit) {
        const obj = Object.fromEntries(new win.FormData(e.target));
        delete obj.path;
        delete obj.newGroup;
        for (const k in obj) {
          // FormData uses CRLF. An untouched field keeps its original text.
          obj[k] = latinDigits(obj[k]).replace(/\r\n/g, "\n").trim();
          if (obj[k] === latinDigits(ui.edit[k]).trim()) obj[k] = ui.edit[k] ?? "";
        }
        obj.priority = Number(obj.priority);
        if (e.target.elements.path) {
          const chosen = resolvePath(e.target.elements.path.value, e.target.elements.newGroup.value);
          if (!chosen) return flash("اكتب اسم التصنيف الجديد", true);
          delete obj.path;
          delete obj.newGroup;
          Object.assign(obj, chosen);
        }
        try {
          scheduleValues(obj, ui.edit);
        } catch (err) {
          return flash(err.message, true);
        }
        if (!obj.title) return flash("اكتب عنوان المهمة", true);
        commit(ui.edit, change(ui.edit, obj), "حُفظت التعديلات");
      }
    });
    root.addEventListener("change", (e) => {
      const input = e.target;
      if (input.dataset.step !== undefined) {
        const t = selected();
        if (t) {
          const subtasks = t.subtasks.map((s, i) =>
            i === Number(input.dataset.step) ? { ...s, done: input.checked } : s,
          );
          commit(t, change(t, { subtasks }), "حُفظت الخطوة");
        }
      }
      if (input.dataset.switch) {
        const t = tasks.find((t) => t.id === input.dataset.switch),
          s = input.value;
        if (t) {
          input.value = t.status;
          move(t, s);
        }
      }
      if (input.name === "path") {
        const fresh = input.form.elements.newGroup;
        fresh.hidden = !JSON.parse(input.value)[2];
        if (!fresh.hidden) fresh.focus();
      }
      if (input.id === "sort") {
        drillIndex = null;
        ui[input.id] = input.value;
        render();
      }
    });
    root.addEventListener("input", (e) => {
      if (e.target.id === "q") {
        drillIndex = null;
        ui.q = e.target.value;
        win.clearTimeout(typing);
        typing = win.setTimeout(render, 300);
      }
      if (e.target === quick) ui.quick = quick.value;
    });
  }
  function tick() {
    let left = ui.timerEnd ? Math.max(0, Math.ceil((ui.timerEnd - Date.now()) / 1000)) : ui.seconds || 1500;
    if (ui.timerEnd && left === 0) {
      ui.timerEnd = 0;
      ui.seconds = 1500;
      notify("انتهت الجلسة");
      render();
      return;
    }
    if ($("#remaining"))
      $("#remaining").textContent =
        String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  }
  const timer = win.setInterval(tick, 1000);
  const voice = bindVoice(shadow, media, {
    create: () => ({ ...voiceTask(quick.value), ...here() }),
    report: flash,
    lock: (on) => {
      quick.readOnly = on;
      $("#capture [type=submit]").disabled = on;
    },
    store: async (task) => {
      const fresh = await save(null, task);
      if (stopped) return;
      ++seq;
      const data = format.read(fresh);
      tasks = data.tasks;
      categories = data.areas;
      urgentHeads = new Set(data.urgent);
      previousText = fresh;
      ui.quick = "";
      quick.value = "";
      if (!ui.drawer) {
        ui.view = "list";
        ui.area = task.area || null;
        ui.group = task.group || null;
        ui.filter = "all";
        ui.q = "";
        ui.id = task.id;
        ui.sort = "fresh";
      }
      render();
      flash("حُفظ التسجيل في الوارد");
    },
  });
  connect(shadow);
  const stopTrackingKeyboard = touchInput.matches ? keepKeyboardFieldVisible(shadow, win) : null;
  quick.value = ui.quick || "";
  main.addEventListener("dragstart", (e) => {
    const el = e.target.closest('[draggable="true"]');
    if (el) {
      dragged = el.dataset.id;
      e.dataTransfer.setData("text/plain", dragged);
      e.stopPropagation();
    }
  });
  main.addEventListener("dragover", (e) => {
    const col = e.target.closest(".lane");
    if (dragged && col) {
      e.preventDefault();
      col.classList.add("over");
    }
  });
  main.addEventListener("dragleave", (e) => {
    const col = e.target.closest(".lane");
    if (col && !col.contains(e.relatedTarget)) col.classList.remove("over");
  });
  main.addEventListener("drop", (e) => {
    const col = e.target.closest(".lane");
    if (dragged && col) {
      e.preventDefault();
      e.stopPropagation();
      col.classList.remove("over");
      move(
        tasks.find((t) => t.id === dragged),
        col.dataset.lane,
      );
      dragged = null;
    }
  });
  main.addEventListener("dragend", () => {
    dragged = null;
    shadow.querySelectorAll(".over").forEach((el) => el.classList.remove("over"));
  });
  small = host.clientWidth < 845;
  obs = new win.ResizeObserver(() => {
    let n = host.clientWidth < 845;
    if (n !== small) {
      small = n;
      render();
    }
  });
  obs.observe(host);
  refresh();
  return {
    refresh,
    ui,
    dispose() {
      stopped = true;
      win.clearInterval(timer);
      voice.dispose();
      stopTrackingKeyboard?.();
      obs.disconnect();
      closePopup();
      closeMap();
      win.clearTimeout(flashTimer);
      win.clearTimeout(typing);
      host.replaceChildren();
    },
  };
}

function localDay(at) {
  if (!at || isNaN(Date.parse(at))) return "";
  let d = new Date(at);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function addDay(d, n) {
  const day = new Date(d + "T12:00:00");
  day.setDate(day.getDate() + n);
  return localDay(day);
}
function completed(t) {
  return t.status === "done"
    ? t.history.filter((h) => h.to === "done" && !["archive", "restore"].includes(h.kind)).at(-1)?.at
    : null;
}
function stats(tasks, days, end = today()) {
  const start = addDay(end, 1 - days);
  const prev = addDay(start, -days);
  const active = tasks.filter((t) => !t.archived),
    opened = active.filter((t) => t.status !== "done");
  const finishes = tasks
    .filter((t) => completed(t))
    .sort((a, b) => Date.parse(completed(b)) - Date.parse(completed(a)));
  const done = finishes.filter((t) => localDay(completed(t)) >= start && localDay(completed(t)) <= end);
  const old = finishes.filter((t) => localDay(completed(t)) >= prev && localDay(completed(t)) < start);
  const added = tasks.filter((t) => {
    const h = t.history[0],
      date = localDay(h?.at);
    return h?.kind !== "initial" && date >= start && date <= end;
  });
  const pending = opened.filter((t) => t.status === "waiting");
  const late = opened.filter((t) => t.due && (t.due < end || (end === today() && overdue(t))));
  const check = opened
    .filter((t) => nextDate(t) && nextDate(t) <= end)
    .sort((a, b) => nextDate(a).localeCompare(nextDate(b)));
  const transit = done
    .map((t) => {
      const dt = t.history.find((h) => h.to === "doing")?.at;
      return dt ? (Date.parse(completed(t)) - Date.parse(dt)) / 3600000 : null;
    })
    .filter((x) => x !== null && Number.isFinite(x) && x >= 0);
  const bars = Array.from({ length: days === 7 ? 7 : days === 30 ? 10 : 9 }, (_, i) => {
    const span = days === 7 ? 1 : days === 30 ? 3 : 10;
    const a = addDay(start, span * i),
      b = addDay(a, span - 1);
    return {
      a,
      b,
      incoming: added.filter((t) => {
        const d = localDay(t.history[0].at);
        return d >= a && d <= b;
      }),
      out: done.filter((t) => {
        const d = localDay(completed(t));
        return d >= a && d <= b;
      }),
    };
  });
  const groups = Array.from(new Set(active.map((t) => t.area)))
    .map((area) => {
      const items = active.filter((t) => t.area === area);
      return { area, items, total: items.length, n: items.filter((t) => t.status === "done").length };
    })
    .sort((a, b) => b.total - a.total);
  return {
    active,
    opened,
    done,
    added,
    old,
    pending,
    late,
    check,
    bars,
    groups,
    average: transit.length ? transit.reduce((s, n) => s + n, 0) / transit.length : null,
  };
}
function dashboard(tasks, ui, drills) {
  const days = Number(ui.days) || 7,
    d = stats(tasks, days);
  const drill = (name, items) => {
    const n = drills.push({ name, items }) - 1;
    return `data-a="drill" data-group="${n}"`;
  };
  const kpi = (label, items, svg, color, sub) =>
    `<button class="metric" ${drill(label, items)} style="--k:${color}"><span>${icon(svg, 17)}${label}</span><strong>${count(items.length)}</strong><small>${sub}</small></button>`;
  const percent = (n, total) => (total ? Math.round((100 * n) / total) : 0);
  const maxBar = Math.max(1, ...d.bars.map((b) => Math.max(b.out.length, b.incoming.length)));
  const numDone = d.active.length - d.opened.length,
    gain = d.done.length - d.old.length;
  let from = 0;
  const dist = order.map((s) => {
    const items = d.active.filter((t) => t.status === s),
      a = from;
    from += (100 * items.length) / (d.active.length || 1);
    return { s, items, a, b: from };
  });
  const cycle =
    d.average === null
      ? "—"
      : d.average < 1 / 60
        ? "أقل من دقيقة"
        : d.average < 1
          ? count(Math.round(60 * d.average)) + " د"
          : d.average < 24
            ? count(+d.average.toFixed(1)) + " س"
            : count(+(d.average / 24).toFixed(1)) + " يوم";
  const short = (t, label) =>
    `<button class="short" data-a="open" data-id="${t.id}"><span>${esc(t.title)}<small>${esc(label)}</small></span>${icon("ChevronLeft", 17)}</button>`;
  const pending = d.pending.slice().sort((a, b) => (a.follow || "z").localeCompare(b.follow || "z"));
  const needs = [...new Set([...d.check, ...pending])];
  return `<div class="stats">
 <div class="range"><h2>${ui.area === null ? "نظرة عامة" : esc(pathKey(ui.area, ui.group) || "غير مصنّف")}</h2><div>${[7, 30, 90].map((n) => `<button data-a="days" data-days="${n}" aria-pressed="${days === n}">${count(n)} ${n === 7 ? "أيام" : "يوم"}</button>`).join("")}</div></div>
 <div class="metrics">
 ${kpi("المنجَز", d.done, "CircleCheck", "#108673", gain === 0 ? "مثل الفترة السابقة" : count(Math.abs(gain)) + (gain > 0 ? " أكثر" : " أقل") + " من السابقة")}
 ${kpi("الوارد الجديد", d.added, "Inbox", "#416aca", "خلال الفترة")}
 ${kpi("المفتوح", d.opened, "Layers", "#9560bd", "حاليًا")}
 ${kpi("المتأخر", d.late, "CalendarClock", "#bd533f", "تجاوز موعده")}
 </div>
 <div class="panels">
 <section class="panel"><div class="panel-title">حركة المهام <small>آخر ${count(days)} ${days === 7 ? "أيام" : "يومًا"}</small></div>
 <div class="key"><span>وارد جديد</span><span>منجَز</span></div>
 <div class="plot">${d.done.length || d.added.length ? "" : '<span class="none">لم تُضف أو تُنجز مهام خلال هذه الفترة</span>'}${d.bars
   .map(
     (
       b,
     ) => `<button class="bars" ${drill(dateText(b.a) + (b.b !== b.a ? " حتى " + dateText(b.b) : ""), [...new Set([...b.incoming, ...b.out])])} title="وارد ${count(b.incoming.length)}، منجز ${count(b.out.length)}">
 <span class="barset">${[b.incoming, b.out].map((v) => `<i style="height:${(100 * v.length) / maxBar}%">${v.length ? `<b>${count(v.length)}</b>` : ""}</i>`).join("")}</span><small>${fmt(new Date(b.a + "T12:00"), days === 7 ? { weekday: "narrow" } : { day: "numeric", month: "numeric" })}</small></button>`,
   )
   .join("")}</div>
 <div class="caption">متوسط المدة من أول بدء إلى الإنجاز <b>${cycle}</b></div></section>
 <section class="panel"><div class="panel-title">توزيع الحالات <small>حاليًا</small></div>
 <div class="dist"><div class="donut" style="background:conic-gradient(${d.active.length ? dist.map((v) => states[v.s][2] + " " + v.a + "% " + v.b + "%").join(",") : "var(--line),var(--line)"})"><b>${count(d.active.length)}<small>مهمة</small></b></div>
 <div class="legend">${dist.map((o) => `<button ${drill(states[o.s][0], o.items)} ${swatch(o.s)}><i></i>${states[o.s][0]} <b>${count(o.items.length)}</b></button>`).join("")}</div></div></section>
 <section class="panel"><div class="panel-title">التقدّم حسب التصنيف<small>المكتمل من الكل</small></div><div class="pkey"><span>منجَز</span><span>مفتوح</span></div>
 ${d.groups.map((g) => `<button class="progress" ${drill(g.area || "غير مصنّف", g.items)}><span>${esc(g.area || "غير مصنّف")}<b>${count(g.n)} من ${count(g.total)}</b></span><i><em style="width:${percent(g.total, d.groups[0].total)}%;--finished:${percent(g.n, g.total)}%"></em></i></button>`).join("") || '<div class="caption">أضف مهمة من الأعلى لبدء المتابعة.</div>'}
 </section>
 <section class="panel"><div class="panel-title">يحتاج متابعة<small>${count(needs.length)}</small></div>
 ${
   needs
     .slice(0, 4)
     .map((t) =>
       short(
         t,
         [
           t.owner,
           nextDate(t) ? (nextDate(t) < today() ? "متأخر · " : "") + dateText(nextDate(t)) : "بانتظار متابعة",
         ]
           .filter(Boolean)
           .join(" · "),
       ),
     )
     .join("") || '<div class="caption">لا يوجد موعد مستحق أو انتظار مفتوح.</div>'
 }
 ${needs.length > 4 ? `<button class="more" ${drill("يحتاج متابعة", needs)}>عرض الكل</button>` : ""}
 <div class="panel-title second">آخر الإنجازات<small>${count(d.done.length)}</small></div>
 ${
   d.done
     .slice(0, 4)
     .map((t) => short(t, clockText(completed(t))))
     .join("") || '<div class="caption">تظهر هنا المهام عند نقلها إلى «تمّ» في الفترة المحددة.</div>'
 }</section>
 </div>
 <details><summary>كيف تُحسب الأرقام؟</summary>الفترة تشمل اليوم. يُحسب لكل مهمة مكتملة آخر إنجاز فقط، ولو أُرشفت. إعادة فتحها تُخرجها من عدّاد الإنجاز. الوارد الجديد يستبعد القائمة الأولية. كل عمود في الرسم يمثّل ${days === 7 ? "يومًا" : days === 30 ? "3 أيام" : "10 أيام"} من الأقدم للأحدث. المدة تشمل الانتظار وتستثني المهام التي لم تدخل «الآن». توزيع الحالات والتقدّم والمفتوح والمتأخر تعرض الوضع الحالي دون الأرشيف. ينطبق فلتر التصنيف والبحث على كل الأرقام.</details>
 </div>`;
}

const { Plugin, MarkdownRenderChild, Modal, Notice, Platform } = require("obsidian");
const showNotice = (message) => new Notice(latinDigits(message));
const fileName = "وارد الجوال.md";
class RenderBoard extends MarkdownRenderChild {
  constructor(el, plugin, path, file = false) {
    super(el);
    this.plugin = plugin;
    this.path = path;
    this.format = file
      ? { file, read: readTasks, update: updateTasks }
      : { read: readBoard, update: updateNote };
    this.format.conflicts = () => plugin.conflicts(path);
  }
  onload() {
    const parent = this.containerEl,
      host = parent.ownerDocument.createElement("div");
    host.className = "masar-host";
    parent.append(host);
    this.board = attachBoard(
      host,
      () => this.plugin.read(this.path),
      (prev, next) => this.plugin.save(this.path, prev, next, this.format.update),
      showNotice,
      this.format.file ? { view: "list" } : {},
      this.plugin.media,
      Platform.isMobile
        ? (area, voice, group) => new Capture(this.plugin, this.path, voice, area, this.format.update, group).open()
        : null,
      Platform.isMobile
        ? this.format
        : { ...this.format, add: (area, voice, group) => new Capture(this.plugin, this.path, voice, area, this.format.update, group).open() },
    );
    this.plugin.views.add(this);
  }
  onunload() {
    this.plugin.views.delete(this);
    this.board?.dispose();
  }
}
class Capture extends Modal {
  constructor(plugin, path, voice, area = "", update = updateNote, group = "") {
    super(plugin.app);
    this.group = group;
    this.update = update;
    this.plugin = plugin;
    this.path = path;
    this.voice = voice;
    this.area = area;
  }
  onOpen() {
    const el = this.contentEl;
    el.dir = "rtl";
    el.classList.add("masar-capture-modal");
    this.setTitle("التقط فكرة");
    el.innerHTML = `<textarea rows="4" aria-label="نص الفكرة" placeholder="السطر الأول عنوان المهمة، وما بعده تفاصيلها (سطر جديد: Shift+Enter)"></textarea>
      <div class="masar-capture-actions">${micButton()}<button type="button" class="mod-cta">أضف إلى الوارد</button></div>
      ${voicePanel()}`;
    const area = el.querySelector("textarea");
    // A task list can be filed at once; the default is the uncategorised ideas section.
    let picker = null,
      fresh = null;
    const hot = Object.assign(el.ownerDocument.createElement("label"), { className: "masar-capture-hot" });
    hot.append(Object.assign(el.ownerDocument.createElement("input"), { type: "checkbox" }), " عاجل");
    const where = () => {
      const chosen = picker ? resolvePath(picker.value, fresh.value) || { area: "", group: "" } : { area: this.area };
      return hot.firstChild.checked ? { ...chosen, priority: 3 } : chosen;
    };
    const NAME_IT = "اكتب اسم التصنيف الجديد.";
    const unnamed = () => !!picker && !resolvePath(picker.value, fresh.value);
    if (this.update === updateTasks) {
      const make = (tag, props) => Object.assign(el.ownerDocument.createElement(tag), props);
      picker = make("select", { className: "dropdown masar-capture-category" });
      picker.setAttribute("aria-label", "التصنيف");
      picker.style.width = "100%";
      pickerOptions(el.ownerDocument, picker, []);
      fresh = make("input", { type: "text", className: "masar-capture-new", placeholder: "اسم التصنيف الجديد", maxLength: 64, hidden: true });
      fresh.setAttribute("aria-label", "اسم التصنيف الجديد");
      picker.onchange = () => {
        fresh.hidden = !JSON.parse(picker.value)[2];
        if (!fresh.hidden) fresh.focus();
      };
      el.prepend(picker, fresh);
      el.querySelector(".mod-cta").textContent = "أضف";
      this.plugin.read(this.path).then((text) => {
        pickerOptions(el.ownerDocument, picker, readTasks(text).tasks, this.area, this.group);
      }).catch(() => {});
    } else if (this.area) {
      const category = el.ownerDocument.createElement("p");
      category.className = "masar-capture-category";
      category.textContent = this.area;
      el.prepend(category);
    }
    el.querySelector("textarea").after(hot);
    if (Platform.isMobile) this.stopTrackingKeyboard = keepKeyboardFieldVisible(el, el.ownerDocument.defaultView);
    const button = el.querySelector(".mod-cta");
    const store = async (t) => {
      await this.plugin.save(this.path, null, t, this.update);
      showNotice("حُفظت في " + (picker ? t.area || INBOX_SECTION : "الوارد"));
      this.close();
    };
    // The recording waiting for "add"; closing the window files it, so dictation is never lost.
    let pending = "";
    const submit = async () => {
      const [title, ...body] = latinDigits(area.value.trim()).split(/\r?\n/);
      const task = makeTask(title || voiceTask("").title, { ...where(), note: body.join("\n").trim() });
      const audio = pending;
      pending = "";
      if (audio) task.audio = audio;
      try {
        await store(task);
      } catch (e) {
        pending = audio;
        throw e;
      }
    };
    this.keep = () => pending && submit().catch((e) => showNotice(e.message));
    this.recording = bindVoice(el, this.plugin.media, {
      heard: (text, task) => {
        // shortcut: a task holds one recording; a second one stays in "Masar Audio" without a link.
        pending ||= task.audio;
        area.value = [area.value.trim(), ...sentences(text)].filter(Boolean).join("\n");
        showNotice("راجع النص واضغط أضف");
      },
      create: () => ({ ...voiceTask(area.value, ""), ...where() }),
      // The category is read when saving, so a name typed after recording still counts.
      store: (t) => (unnamed() ? Promise.reject(Error(NAME_IT)) : store(picker ? Object.assign(t, { group: "" }, where()) : t)),
      report: showNotice,
      lock: (on) => {
        area.readOnly = on;
        button.disabled = on;
      },
    });
    button.onclick = async () => {
      if ((!area.value.trim() && !pending) || button.disabled) return;
      if (unnamed()) {
        showNotice(NAME_IT);
        fresh.focus();
        return;
      }
      button.disabled = true;
      try {
        await submit();
      } catch (e) {
        showNotice(e.message);
        button.disabled = false;
      }
    };
    area.addEventListener("keydown", (e) => {
      if (!Platform.isMobile && e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        button.click();
      }
    });
    if (this.voice) this.recording.start();
    else if (!Platform.isMobile) area.focus();
  }
  onClose() {
    this.stopTrackingKeyboard?.();
    this.recording?.dispose();
    this.keep?.();
    this.contentEl.empty();
  }
}
module.exports = class MasarBoard extends Plugin {
  async onload() {
    this.views = new Set();
    this.data = (await this.loadData()) || {};
    const vault = this.app.vault;
    const folder = async (dir) => {
      if (!vault.getAbstractFileByPath(dir)) await vault.createFolder(dir);
    };
    this.media = {
      write: async (path, blob) => {
        if (!audioPath(path)) throw Error("مسار غير صالح");
        await folder("Masar Audio");
        await vault.createBinary(path, await blob.arrayBuffer());
      },
      transcribe: (blob) => transcribe(vault.adapter, this.manifest.dir + "/asr/", blob),
      url: (path) => {
        const file = audioPath(path) && vault.getFileByPath(path);
        return file ? vault.getResourcePath(file) : null;
      },
      exportCalendar: async (t) => {
        const dir = "Masar Calendar";
        await folder(dir);
        const dest = dir + "/masar-" + t.id + "-" + Date.now() + ".ics";
        await vault.create(dest, makeCalendar(t));
        showNotice("حُفظ الموعد في " + dest + " . استورده في التقويم وتحقّق من التنبيه.");
      },
      system: () => !Platform.isMobile && typeof Notification !== "undefined",
      alerts: (enable) => this.toggleNotifications(enable),
    };
    this.registerMarkdownCodeBlockProcessor("masar-board", (source, el, ctx) => {
      // "v1": the board's own records in this note. "file: <path>": a plain task list.
      const file = source.trim().match(/^file: (.+\.md)$/)?.[1];
      // The first task-list board opened becomes where captures and the open command go.
      if (file && !vault.getFileByPath(this.data.board || "")) {
        this.data.board = ctx.sourcePath;
        this.saveData(this.data);
      }
      if (source.trim() === "v1" || file)
        ctx.addChild(new RenderBoard(el, this, file || ctx.sourcePath, !!file));
    });
    const ensure = async () => {
      let f = vault.getFileByPath(fileName);
      if (!f) f = await vault.create(fileName, noteText([]));
      else readBoard(await this.read(f.path));
      return f;
    };
    const target = async () => {
      const board = vault.getFileByPath(this.data.board || "");
      const file = board && (await vault.cachedRead(board)).match(/^file: (.+\.md)\s*$/m)?.[1];
      if (file && vault.getFileByPath(file)) return { note: board, path: file, update: updateTasks };
      const note = await ensure();
      return { note, path: note.path, update: updateNote };
    };
    const capture = async (voice = false) => {
      try {
        const { path, update } = await target();
        new Capture(this, path, voice, "", update).open();
      } catch {
        showNotice("تعذّر فتح اللوحة. تحقق من اسم الملف ومزامنته دون استبدال بياناتك.");
      }
    };
    const open = async () => {
      try {
        const { note } = await target();
        await this.app.workspace.getLeaf(false).openFile(note, { state: { mode: "preview" } });
      } catch {
        showNotice("راجع ملف وارد الجوال. لا يتم استبدال ملاحظة موجودة.");
      }
    };
    this.addCommand({ id: "capture", name: "التقط فكرة", callback: () => capture() });
    this.addCommand({ id: "record", name: "تسجيل فكرة صوتية", callback: () => capture(true) });
    this.addCommand({ id: "open", name: "افتح لوحة المهام", callback: open });
    this.addRibbonIcon("list-plus", "التقط فكرة", () => capture());
    this.registerObsidianProtocolHandler("masar", (opts) => {
      // External links can only show a prompt or open an existing board.
      if (!vault.getFileByPath(this.data.board || "") && !vault.getFileByPath(fileName)) return showNotice("افتح لوحة المهام من قائمة الأوامر أولًا.");
      if (opts.mode === "board") open();
      else capture();
    });
    // Sync may replace the file instead of writing into it.
    this.registerEvent(vault.on("modify", (file) => this.refresh(file.path)));
    this.registerEvent(vault.on("create", (file) => this.refresh(file.path)));
    this.registerEvent(vault.on("delete", (file) => this.refresh(file.path)));
    this.registerEvent(vault.on("rename", (file) => this.refresh(file.path)));
    let typing;
    this.registerEvent(
      this.app.workspace.on("editor-change", (ed, info) => {
        if (!info.file) return;
        window.clearTimeout(typing);
        typing = window.setTimeout(() => this.refresh(info.file.path), 300);
      }),
    );
    this.registerInterval(
      window.setInterval(() => {
        for (const v of this.views) v.board.refresh();
      }, 60000),
    );
    this.installAlerts();
  }
  refresh(path) {
    for (const v of this.views)
      if (v.path === path || path.startsWith(v.path.replace(/\.md$/, "") + " (conflict ")) v.board.refresh();
  }
  conflicts(path) {
    const stem = path.replace(/\.md$/, "") + " (conflict ";
    return this.app.vault
      .getMarkdownFiles()
      .filter((f) => f.path.startsWith(stem))
      .map((f) => f.name);
  }
  editor(path) {
    return this.app.workspace
      .getLeavesOfType("markdown")
      .map((l) => l.view)
      .find((v) => v.file?.path === path && v.getMode?.() === "source")?.editor;
  }
  async read(path) {
    const f = this.app.vault.getFileByPath(path);
    if (!f) throw Error("الملاحظة غير متاحة");
    return this.editor(path)?.getValue() ?? this.app.vault.read(f);
  }
  async save(path, prev, next, update = updateNote) {
    const file = this.app.vault.getFileByPath(path);
    if (!file) throw Error("الملاحظة غير متاحة");
    const edit = this.editor(path);
    let result;
    if (edit) {
      const before = edit.getValue();
      result = update(before, prev, next);
      // Replace only the changed range, so the cursor and undo stay usable.
      let a = 0,
        b = 0;
      const max = Math.min(before.length, result.length);
      while (a < max && before[a] === result[a]) a++;
      while (b < max - a && before[before.length - 1 - b] === result[result.length - 1 - b]) b++;
      if (update === updateNote && a < before.indexOf("## الوارد")) throw Error("تعذر تحديد عنوان الوارد");
      edit.replaceRange(
        result.slice(a, result.length - b),
        edit.offsetToPos(a),
        edit.offsetToPos(before.length - b),
      );
    } else
      await this.app.vault.process(file, (data) => {
        result = update(data, prev, next);
        return result;
      });
    this.refresh(path);
    return result;
  }
  installAlerts() {
    const app = this.app;
    let sent = app.loadLocalStorage?.("masar-alerts-v1") || [];
    if (!Array.isArray(sent)) sent = [];
    this.desktop = app.loadLocalStorage?.("masar-desktop") === true;
    const notify = async () => {
      if (this.checking || !app.vault.getFileByPath(fileName)) return;
      this.checking = true;
      try {
        const text =
          this.editor(fileName)?.getValue() ??
          (await app.vault.cachedRead(app.vault.getFileByPath(fileName)));
        if (!text.includes(BEGIN)) return;
        const events = dueAlerts(readBoard(text).tasks, Date.now(), sent);
        if (events.length) {
          const titles = events
            .slice(0, 3)
            .map((e) => latinDigits(e.task.title))
            .join(" • ");
          const msg = events.length > 3 ? titles + " + " + (events.length - 3) : titles;
          new Notice("مسار · تذكير\n" + msg, 14000);
          sent = [...sent, ...events.flatMap((e) => e.keys)].slice(-1500);
          app.saveLocalStorage?.("masar-alerts-v1", sent);
          if (this.desktop && this.media.system() && Notification.permission === "granted") {
            try {
              new Notification("مسار · تذكير", { body: msg });
            } catch {}
          }
        }
      } catch (e) {
        console.warn("Masar reminder check failed", e.name);
      } finally {
        this.checking = false;
      }
    };
    this.app.workspace.onLayoutReady(notify);
    this.registerInterval(window.setInterval(notify, 15000));
    this.registerDomEvent(document, "visibilitychange", () => {
      if (!document.hidden) notify();
    });
  }
  async toggleNotifications() {
    if (!this.media.system()) return "تنبيهات الجوال متاحة داخل أوبسيديان. صدّر المواعيد للتقويم عند الحاجة.";
    if (!this.desktop && (await Notification.requestPermission()) !== "granted")
      return "إذن إشعارات النظام غير مفعّل. يبقى التنبيه داخل أوبسيديان.";
    this.desktop = !this.desktop;
    this.app.saveLocalStorage?.("masar-desktop", this.desktop);
    return this.desktop
      ? "تم تفعيل إشعارات النظام أثناء تشغيل أوبسيديان"
      : "توقفت إشعارات النظام. يبقى التنبيه داخل أوبسيديان.";
  }
};
