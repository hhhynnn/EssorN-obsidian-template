/*!
MIT License

Copyright (c) 2026 hhhynnn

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
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => WunderlandCalendar
});
module.exports = __toCommonJS(main_exports);
var import_obsidian8 = require("obsidian");

// src/domain/dates.ts
var dayPattern = /^\d{4}-\d{2}-\d{2}$/u;
var msPerDay = 864e5;
function dateKey(date) {
  const digits = (number) => String(number).padStart(2, "0");
  return [date.getFullYear(), digits(date.getMonth() + 1), digits(date.getDate())].join("-");
}
function asLocalDate(day) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12);
}
function validDay(day) {
  return dayPattern.test(day) && dateKey(asLocalDate(day)) === day;
}
function utcOrdinal(day) {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date) / msPerDay;
}
function daysBetween(from, to) {
  return utcOrdinal(to) - utcOrdinal(from);
}
function offsetDay(day, offset) {
  const date = asLocalDate(day);
  date.setDate(date.getDate() + offset);
  return dateKey(date);
}
function mondayOf(day) {
  return offsetDay(day, -((asLocalDate(day).getDay() + 6) % 7));
}
function monthStart(day) {
  return day.slice(0, 8) + "01";
}
function offsetMonth(day, months) {
  const base = asLocalDate(day);
  const endOfTarget = new Date(base.getFullYear(), base.getMonth() + months + 1, 0, 12);
  const clamped = Math.min(base.getDate(), endOfTarget.getDate());
  return dateKey(new Date(endOfTarget.getFullYear(), endOfTarget.getMonth(), clamped, 12));
}
function rangeDays(from, to) {
  return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, index) => offsetDay(from, index));
}
function monthGrid(day) {
  return Array.from({ length: 42 }, (_, index) => offsetDay(mondayOf(monthStart(day)), index));
}
function clock(minute) {
  return [Math.floor(minute / 60), minute % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
function isoWeek(day) {
  const monday = mondayOf(day);
  const weekYear = offsetDay(monday, 3).slice(0, 4);
  return 1 + daysBetween(mondayOf(weekYear + "-01-04"), monday) / 7;
}

// src/domain/recurrence.ts
var weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
var aliases = { daily: "day", weekly: "week", monthly: "month", yearly: "year" };
function parseRepeatRule(input) {
  const text = input.toLowerCase().trim().replace(/\s+/g, " ");
  const whenDone = text.endsWith(" when done");
  const phrase = whenDone ? text.slice(0, -" when done".length) : text;
  if (phrase === "every weekday" || phrase === "every weekend") {
    return { frequency: "week", interval: 1, weekdays: phrase.endsWith("weekday") ? [1, 2, 3, 4, 5] : [0, 6], whenDone };
  }
  const match = phrase.match(/^(?:(daily|weekly|monthly|yearly)|every (?:(\d+) )?(day|week|month|year)s?)(?: on (?:the )?(.+))?$/u);
  if (!match) return;
  const frequency = match[1] ? aliases[match[1]] : match[3];
  const interval = Number(match[2] ?? 1);
  if (!Number.isSafeInteger(interval) || interval < 1 || interval > 365) return;
  const rule = { frequency, interval, whenDone };
  const qualifier = match[4];
  if (!qualifier) return rule;
  if (frequency === "week") {
    const numbers = qualifier.split(/, ?| and /u).map((name) => weekdays.indexOf(name.trim()));
    return numbers.every((number) => number >= 0) ? { ...rule, weekdays: [...new Set(numbers)] } : void 0;
  }
  if (frequency === "month") {
    if (/^last(?: day)?$/u.test(qualifier)) return { ...rule, monthDay: "last" };
    const ordinal = qualifier.match(/^(\d{1,2})(?:st|nd|rd|th)?$/u);
    if (ordinal && +ordinal[1] >= 1 && +ordinal[1] <= 31) return { ...rule, monthDay: +ordinal[1] };
  }
}
function monthIndex(date) {
  return date.getFullYear() * 12 + date.getMonth();
}
function lastDayOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 12).getDate();
}
function repeatsOn(rule, anchor, day) {
  const distance = daysBetween(anchor, day);
  if (distance < 0) return false;
  if (distance === 0) return true;
  const start = asLocalDate(anchor);
  const candidate = asLocalDate(day);
  if (rule.frequency === "day") return distance % rule.interval === 0;
  if (rule.frequency === "week") {
    const steps = daysBetween(mondayOf(anchor), mondayOf(day)) / 7;
    return steps % rule.interval === 0 && (rule.weekdays ?? [start.getDay()]).includes(candidate.getDay());
  }
  if (rule.frequency === "month") {
    const requested = rule.monthDay === "last" ? lastDayOfMonth(candidate) : rule.monthDay ?? start.getDate();
    return (monthIndex(candidate) - monthIndex(start)) % rule.interval === 0 && candidate.getDate() === Math.min(requested, lastDayOfMonth(candidate));
  }
  return (candidate.getFullYear() - start.getFullYear()) % rule.interval === 0 && candidate.getMonth() === start.getMonth() && candidate.getDate() === Math.min(start.getDate(), lastDayOfMonth(candidate));
}
function nextRepeatDay(rule, scheduled, completedOn) {
  const anchor = rule.whenDone ? completedOn : scheduled;
  if (rule.frequency === "day") return offsetDay(anchor, rule.interval);
  if (rule.frequency === "week") {
    for (let offset = 1; offset <= 7 * rule.interval + 7; offset++) {
      const day = offsetDay(anchor, offset);
      if (repeatsOn(rule, anchor, day)) return day;
    }
  }
  const original = asLocalDate(anchor);
  const monthStep = rule.frequency === "year" ? 12 * rule.interval : rule.interval;
  const initialOffset = rule.frequency === "month" && rule.monthDay ? 0 : monthStep;
  for (const step2 of [initialOffset, initialOffset + monthStep]) {
    const month = new Date(original.getFullYear(), original.getMonth() + step2, 1, 12);
    const requested = rule.monthDay === "last" ? lastDayOfMonth(month) : rule.monthDay ?? original.getDate();
    month.setDate(Math.min(requested, lastDayOfMonth(month)));
    const day = dateKey(month);
    if (day > anchor) return day;
  }
  throw new Error("Could not calculate the next occurrence.");
}

// src/domain/tasks.ts
var dateFormat = /\d{4}-\d{2}-\d{2}(?:[ T]\d{1,2}:\d{2})?/;
var dateMarks = {
  created: "\u2795",
  start: "\u{1F6EB}",
  scheduled: "\u23F3",
  due: "\u{1F4C5}",
  completion: "\u2705",
  cancelled: "\u274C"
};
var emojiMarks = new Map(Object.entries(dateMarks).map(([name, emoji]) => [emoji, name]));
var marker = new RegExp(
  "(?<code>\\x60+[^\\x60]*\\x60+)|(?<emoji>[\u{1F6EB}\u23F3\u{1F4C5}\u2795\u2705\u274C])\\uFE0F?\\s*(?<emojiDate>" + dateFormat.source + ")|\\[(?<key>start|scheduled|due|created|completion|cancelled)\\s*::\\s*(?<fieldDate>" + dateFormat.source + ")\\s*\\]|\\[repeat\\s*::\\s*(?<fieldRepeat>[^\\]]+)\\]|\u{1F501}\\uFE0F?\\s*(?<emojiRepeat>[^\u{1F6EB}\u23F3\u{1F4C5}\u2795\u2705\u274C\u{1F501}#\\[]+)|(?<metadata>\\[[\\p{L}\\p{N}_-]+\\s*::[^\\]\\r\\n]*\\])",
  "gu"
);
var taskPattern = /^((?:[ \t]*>[ \t]?)*[ \t]*(?:[-+*]|\d+[.)])[ \t]+)\[([^\]\r\n])\]([ \t]+)(.+)$/u;
var tagPattern = /(?:^|[\s(])#([\p{L}\p{N}_\/-]+)/gu;
function readSlot(text, allowDayEnd = false) {
  const [day, time] = text.split(/[ T]/);
  if (!validDay(day)) return;
  if (!time) return { day, minute: null };
  const [hour, minute] = time.split(":").map(Number);
  if (minute > 59 || hour > 23 && !(allowDayEnd && hour === 24 && minute === 0)) return;
  return { day, minute: hour * 60 + minute };
}
function parseTask(path, line, raw) {
  const match = raw.match(taskPattern);
  if (!match) return;
  const [, prefix, status, , body] = match;
  const fields = [];
  let repeatText = "";
  let hasDataview = false;
  let display = "";
  let endOfPrevious = 0;
  for (const token of body.matchAll(marker)) {
    const groups = token.groups;
    const index = token.index;
    display += body.slice(endOfPrevious, index);
    endOfPrevious = index + token[0].length;
    if (groups.code) {
      display += token[0];
      continue;
    }
    if (groups.metadata) {
      hasDataview = true;
      display += " ";
      continue;
    }
    if (groups.fieldRepeat || groups.emojiRepeat) {
      repeatText = (groups.fieldRepeat || groups.emojiRepeat).trim();
      hasDataview ||= Boolean(groups.fieldRepeat);
      display += " ";
      continue;
    }
    const value = groups.emojiDate || groups.fieldDate;
    const mark = groups.emoji ? emojiMarks.get(groups.emoji) : groups.key;
    const slot = readSlot(value, mark === "due");
    hasDataview ||= Boolean(groups.key);
    if (!slot) {
      display += token[0];
      continue;
    }
    fields.push({
      ...slot,
      mark,
      offset: raw.length - body.length + index + token[0].indexOf(value),
      value
    });
    display += " ";
  }
  display += body.slice(endOfPrevious);
  const anchors = ["scheduled", "start", "due"];
  const anchor = anchors.map((mark) => fields.find((field) => field.mark === mark && field.minute !== 1440)).find(Boolean);
  const due = fields.find((field) => field.mark === "due");
  const end = due && anchor && due !== anchor && due.day === anchor.day && due.minute != null && anchor.minute != null && due.minute > anchor.minute ? due : void 0;
  const tags = [...new Set(Array.from(display.matchAll(tagPattern), (tag) => tag[1].toLowerCase()))];
  const title = display.replace(tagPattern, "").trim().replace(/[ \t]{2,}/g, " ");
  return {
    path,
    line,
    raw,
    prefix,
    status,
    body,
    title: title || body,
    done: /^[xX]$/.test(status),
    tags,
    slot: anchor ? { day: anchor.day, minute: anchor.minute } : null,
    duration: end && end.minute != null && anchor?.minute != null ? end.minute - anchor.minute : 30,
    anchor,
    end,
    fields,
    repeatText,
    repeat: parseRepeatRule(repeatText),
    syntax: hasDataview || /\[[\w-]+\s*::/u.test(body) ? "dataview" : "tasks"
  };
}
function readTasks(path, markdown) {
  const lines = markdown.split(/\r?\n/);
  let first = 0;
  if (lines[0]?.replace(/^\uFEFF/, "").trim() === "---") {
    const last = lines.findIndex((line, index) => index > 0 && /^(---|\.\.\.)[ \t]*$/.test(line));
    if (last !== -1) first = last + 1;
  }
  let fence;
  let commented = false;
  const tasks = [];
  for (let index = first; index < lines.length; index++) {
    const raw = lines[index];
    const token = raw.match(/^\s*(?:>\s*)*(\x60{3,}|~{3,})(.*)$/u);
    if (fence) {
      if (token && token[1][0] === fence[0] && token[1].length >= fence.length && !token[2].trim()) fence = void 0;
      continue;
    }
    if (commented || raw.trimStart().startsWith("%%")) {
      if ((raw.match(/%%/g)?.length ?? 0) % 2) commented = !commented;
      continue;
    }
    if (token) {
      fence = token[1];
      continue;
    }
    const task = parseTask(path, index, raw);
    if (task) tasks.push(task);
  }
  return tasks;
}
function checkedSlot(day, time) {
  const result = readSlot(day + (time ? " " + time : ""));
  if (!result) throw new Error("Choose a valid date and time.");
  return result;
}
function writeSlot(slot, separator = " ") {
  return slot.day + (slot.minute === null ? "" : separator + clock(slot.minute));
}
function assertSlot(slot, allowDayEnd = false) {
  const limit = allowDayEnd ? 1440 : 1439;
  if (!validDay(slot.day) || slot.minute !== null && (!Number.isInteger(slot.minute) || slot.minute < 0 || slot.minute > limit)) {
    throw new Error("Choose a valid date and time.");
  }
}
function withFields(raw, edits) {
  let row = raw;
  for (const { field, slot } of edits.sort((left, right) => right.field.offset - left.field.offset)) {
    assertSlot(slot, field.mark === "due");
    const value = writeSlot(slot, field.value.includes("T") ? "T" : " ");
    row = row.slice(0, field.offset) + value + row.slice(field.offset + field.value.length);
  }
  return row;
}
function withStatus(raw, task, status) {
  const index = task.prefix.length + 1;
  return raw.slice(0, index) + status + raw.slice(index + 1);
}
function suffix(syntax, mark, slot) {
  const value = writeSlot(slot);
  if (syntax === "dataview") return " [" + mark + ":: " + value + "]";
  return (mark === "scheduled" ? " \u23F3 " : " \u2705 ") + value;
}
function setDraftDate(body, mark, slot) {
  if (slot) assertSlot(slot, mark === "due");
  const matches = [...body.matchAll(marker)].filter(({ groups }) => groups?.key === mark || groups?.emoji === dateMarks[mark]);
  if (matches.length > 1) throw new Error("Multiple dates for this field. Edit the Markdown directly.");
  const token = matches[0];
  if (!token) {
    if (!slot) return body;
    const value = writeSlot(slot);
    const field = /\[[\w-]+\s*::/u.test(body) ? "[" + mark + ":: " + value + "]" : dateMarks[mark] + " " + value;
    return (body.trimEnd() + " " + field).trimStart();
  }
  const old = token.groups.fieldDate || token.groups.emojiDate;
  const prefix = body.slice(0, token.index);
  const suffix2 = body.slice(token.index + token[0].length);
  if (!slot) return (prefix.trimEnd() + suffix2).trim();
  return prefix + token[0].replace(old, writeSlot(slot, old.includes("T") ? "T" : " ")) + suffix2;
}
function setDraftRepeat(body, repeat) {
  if (repeat && !parseRepeatRule(repeat)) throw new Error("Invalid repeat rule.");
  const tokens = [...body.matchAll(marker)].filter(({ groups }) => groups?.fieldRepeat || groups?.emojiRepeat);
  if (tokens.length > 1) throw new Error("Multiple repeat rules. Edit the Markdown directly.");
  const token = tokens[0];
  if (!token) {
    if (!repeat) return body;
    const field = /\[[\w-]+\s*::/u.test(body) ? "[repeat:: " + repeat + "]" : "\u{1F501} " + repeat;
    return (body.trimEnd() + " " + field).trimStart();
  }
  const old = (token.groups.fieldRepeat || token.groups.emojiRepeat).trim();
  if (!parseRepeatRule(old)) throw new Error("Edit the custom repeat rule in Markdown.");
  const prefix = body.slice(0, token.index), suffix2 = body.slice(token.index + token[0].trimEnd().length);
  if (!repeat) return (prefix.trimEnd() + suffix2).trim();
  return prefix + token[0].trimEnd().replace(old, repeat) + suffix2;
}
function updateExactTask(markdown, task, transform) {
  const tasks = readTasks(task.path, markdown);
  const matches = tasks.filter((entry) => entry.raw === task.raw);
  if (matches.length > 1) throw new Error("Two identical tasks exist in this note. Edit the task in its note.");
  if (matches.length === 0) throw new Error("This task changed. Reload the calendar and try again.");
  const current = matches[0];
  const rows = markdown.split(/(\r?\n)/);
  const newline = rows[current.line * 2 + 1] ?? (markdown.match(/\r?\n/u)?.[0] ?? "\n");
  rows[current.line * 2] = transform(current, tasks, newline);
  return rows.join("");
}
function replaceTaskSchedule(markdown, task, target) {
  assertSlot(target);
  return updateExactTask(markdown, task, (current) => moveTaskLine(current, target));
}
function moveTaskLine(task, target) {
  if (!task.anchor) return task.raw + suffix(task.syntax, "scheduled", target);
  const effectiveTarget = { day: target.day, minute: target.minute ?? task.anchor.minute };
  const edits = [{ field: task.anchor, slot: effectiveTarget }];
  if (task.end && effectiveTarget.minute !== null) {
    const end = effectiveTarget.minute + task.duration;
    if (end > 1440) throw new Error("This task needs to end on the same day.");
    edits.push({ field: task.end, slot: { day: target.day, minute: end } });
  }
  return withFields(task.raw, edits);
}
function resizeTask(markdown, task, start, end) {
  return updateExactTask(markdown, task, (current) => {
    const anchor = current.anchor;
    if (!anchor || anchor.minute == null || end <= start) throw new Error("Choose a valid task interval.");
    const from = { day: anchor.day, minute: start };
    const to = { day: anchor.day, minute: end };
    assertSlot(from);
    assertSlot(to, true);
    if (current.end) return withFields(current.raw, [{ field: anchor, slot: from }, { field: current.end, slot: to }]);
    const due = current.fields.find((f) => f.mark === "due");
    if (due && due !== anchor) throw new Error("This task has a separate deadline. Edit its dates directly.");
    if (anchor.mark === "due" && current.fields.some((f) => f.mark === "start")) {
      throw new Error("This task already has a start date. Edit its dates directly.");
    }
    const prefix = current.raw.slice(0, current.raw.length - current.body.length);
    const body = setDraftDate(current.body, anchor.mark === "due" ? "start" : anchor.mark, from);
    return prefix + setDraftDate(body, "due", to);
  });
}
function validBody(body) {
  const cleaned = body.trim();
  if (!cleaned || /[\r\n]/u.test(cleaned)) throw new Error("Enter one Markdown task line.");
  return cleaned;
}
function editTaskBody(markdown, task, body, target) {
  const text = validBody(body);
  if (target) assertSlot(target);
  return updateExactTask(markdown, task, (current) => {
    const line = current.raw.slice(0, current.raw.length - current.body.length) + text;
    const edited = parseTask(current.path, current.line, line);
    return target && edited ? moveTaskLine(edited, target) : line;
  });
}
function appendTask(markdown, body, slot) {
  if (slot) assertSlot(slot);
  const ending = markdown.match(/\r?\n/u)?.[0] ?? "\n";
  const text = validBody(body);
  const draft = parseTask("", 0, "- [ ] " + text);
  const hasSchedule = Boolean(draft?.anchor);
  const row = "- [ ] " + text + (slot && !hasSchedule ? suffix(draft?.syntax ?? "tasks", "scheduled", slot) : "");
  return markdown + (markdown && !markdown.endsWith("\n") ? ending : "") + row + ending;
}
function setTaskDone(markdown, task, done, today) {
  if (done === task.done) return markdown;
  if (!validDay(today)) throw new Error("Choose a valid completion date.");
  return updateExactTask(markdown, task, (current, all, newline) => {
    const completed = current.fields.find((field) => field.mark === "completion");
    if (!done) {
      const completions = current.raw.matchAll(marker);
      for (const token of completions) {
        if (token.groups?.emoji === "\u2705" || token.groups?.key === "completion") {
          const row = current.raw.slice(0, token.index) + current.raw.slice(token.index + token[0].length);
          return withStatus(row.trimEnd(), current, " ");
        }
      }
      return withStatus(current.raw, current, " ");
    }
    const doneSlot = { day: today, minute: null };
    const changed = completed ? withFields(current.raw, [{ field: completed, slot: doneSlot }]) : current.raw + suffix(current.syntax, "completion", doneSlot);
    const closed = withStatus(changed, current, "x");
    if (!current.repeat || !current.slot) return closed;
    const next = nextRepeatDay(current.repeat, current.slot.day, today);
    const shift = daysBetween(current.slot.day, next);
    const scheduled = current.fields.filter((field) => field.mark !== "completion" && field.mark !== "created" && field.mark !== "cancelled");
    let reopened = withFields(current.raw, scheduled.map((field) => ({
      field,
      slot: { ...field, day: offsetDay(field.day, shift) }
    })));
    const stale = Array.from(reopened.matchAll(marker)).find((token) => token.groups?.emoji === "\u2705" || token.groups?.key === "completion");
    if (stale) reopened = (reopened.slice(0, stale.index) + reopened.slice(stale.index + stale[0].length)).trimEnd();
    const successor = withStatus(reopened, current, " ");
    return all.some((entry) => entry.raw === successor) ? closed : closed + newline + successor;
  });
}

// src/obsidian/preferences.ts
var import_obsidian = require("obsidian");

// src/views/locale.ts
var chinese = typeof document !== "undefined" && /^zh/i.test(document.documentElement.lang);
var ui = (zh, en) => chinese ? zh : en;
var locale = ui("zh-CN", "en-US");
var format = (options) => new Intl.DateTimeFormat(locale, options);
var fullDate = format({ dateStyle: "full" });
var shortDate = format({ month: "short", day: "numeric" });
var weekday = format({ weekday: "short" });
var weekInitial = format({ weekday: "narrow" });
var monthName = format({ month: "long" });
var weekdayLong = format({ weekday: "long" });
function periodTitle(mode, focus, week) {
  const date = asLocalDate(focus);
  const digits = (day) => Number(day.slice(5, 7)) + "/" + Number(day.slice(8));
  switch (mode) {
    case "year":
      return String(date.getFullYear());
    case "month":
      return chinese ? date.getMonth() + 1 + "\u6708" : monthName.format(date);
    case "week":
      return "W" + isoWeek(week[0]) + "(" + digits(week[0]) + "-" + digits(week[6]) + ")";
    case "day":
      return digits(focus);
    case "tasks":
      return ui("\u4EFB\u52A1\u89C6\u56FE", "Tasks");
  }
}
var lunar = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { month: "long", day: "numeric" });
function lunarLabel(date, withMonth = false) {
  if (lunar.resolvedOptions().calendar !== "chinese") return "";
  const parts = lunar.formatToParts(date);
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = Number(parts.find((part) => part.type === "day")?.value);
  if (!day || day > 30) return "";
  if (!withMonth && day === 1) return month;
  const suffix2 = day === 20 ? "\u4E8C\u5341" : day === 30 ? "\u4E09\u5341" : ["\u521D", "\u5341", "\u5EFF"][Math.floor((day - 1) / 10)] + "\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341"[(day - 1) % 10];
  return (withMonth ? month : "") + suffix2;
}
var taskCount = (n) => ui(n + " \u9879\u4EFB\u52A1", n + (n === 1 ? " task" : " tasks"));

// src/obsidian/preferences.ts
function readPreferences(value) {
  const candidate = value && typeof value === "object" ? value : {};
  const startHour = candidate.startHour;
  const colors = candidate.tagColors && typeof candidate.tagColors === "object" ? candidate.tagColors : {};
  const windows = {};
  for (const key of ["week", "day", "sidebar"]) {
    const range = candidate.windows?.[key];
    if (range && range.first >= 0 && range.last <= 1440 && range.last > range.first && range.first % 15 === 0 && range.last % 15 === 0) windows[key] = range;
  }
  return {
    windows,
    startHour: typeof startHour === "number" && Number.isInteger(startHour) && startHour >= 0 && startHour < 24 ? startHour : 7,
    taskNote: typeof candidate.taskNote === "string" && candidate.taskNote.trim() ? candidate.taskNote.trim() : "Wunderland Tasks.md",
    journalFolder: typeof candidate.journalFolder === "string" ? candidate.journalFolder.trim().replace(/\/+$/u, "") : "DailyNotes",
    tagColors: Object.fromEntries(Object.entries(colors).filter(([name, color]) => name && typeof color === "string" && /^#[0-9a-f]{6}$/iu.test(color)))
  };
}
var CalendarSettings = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin, read, write) {
    super(app, plugin);
    this.read = read;
    this.write = write;
  }
  read;
  write;
  display() {
    this.controls(this.containerEl);
  }
  openDialog() {
    const dialog = new import_obsidian.Modal(this.app);
    dialog.setTitle(ui("\u63D2\u4EF6\u8BBE\u7F6E", "Calendar settings"));
    this.controls(dialog.contentEl);
    dialog.open();
  }
  controls(root) {
    root.empty();
    const preferences = this.read();
    new import_obsidian.Setting(root).setName(ui("\u9ED8\u8BA4\u5F00\u59CB\u65F6\u95F4", "First visible hour")).addSlider((control) => control.setLimits(0, 23, 1).setValue(preferences.startHour).setDynamicTooltip().onChange(async (startHour) => {
      await this.write({ ...this.read(), startHour, windows: {} });
    }));
    new import_obsidian.Setting(root).setName(ui("\u9ED8\u8BA4\u4EFB\u52A1\u7B14\u8BB0", "Default task note")).addText((control) => control.setValue(preferences.taskNote).onChange(async (taskNote) => {
      if (taskNote.trim()) await this.write({ ...this.read(), taskNote: taskNote.trim() });
    }));
    new import_obsidian.Setting(root).setName(ui("\u65E5\u8BB0\u6587\u4EF6\u5939", "Daily notes folder")).setDesc(ui("\u6587\u4EF6\u540D\u683C\u5F0F\u4E3A YYYY-MM-DD.md", "Files named YYYY-MM-DD.md")).addText((control) => control.setValue(preferences.journalFolder).onChange(async (journalFolder) => {
      await this.write({ ...this.read(), journalFolder });
    }));
    new import_obsidian.Setting(root).setName(ui("\u6807\u7B7E\u989C\u8272", "Tag colors")).setDesc(ui("\u6BCF\u884C\u586B\u5199\u4E00\u7EC4\uFF0C\u4F8B\u5982 \u5B66\u4E60=#3A9185", "Enter one tag and color per line, like study=#3A9185.")).addTextArea((control) => {
      control.setValue(Object.entries(preferences.tagColors).map(([name, color]) => name + "=" + color).join("\n"));
      control.inputEl.addEventListener("change", () => {
        const tagColors = Object.fromEntries(control.getValue().split(/\r?\n/u).flatMap((line) => {
          const pair = line.match(/^\s*#?([^=]+?)\s*=\s*(#[0-9a-f]{6})\s*$/iu);
          return pair ? [[pair[1].toLowerCase(), pair[2]]] : [];
        }));
        void this.write({ ...this.read(), tagColors });
      });
    });
  }
};

// src/obsidian/task-editor.ts
var import_obsidian3 = require("obsidian");

// src/domain/timeline.ts
var categoryColors = /* @__PURE__ */ new Map([
  ["\u4F1A\u8BAE", "#8867B1"],
  ["\u4EFB\u52A1", "#557FBA"],
  ["\u5B66\u4E60", "#3A9185"],
  ["\u65E5\u5E38", "#B46A8A"]
]);
function taskColor(task, overrides = {}) {
  return task.tags.map((tag) => overrides[tag] ?? categoryColors.get(tag)).find(Boolean) ?? "#5A79B2";
}
function placeTasks(tasks, firstMinute, lastMinute) {
  const intervals = tasks.flatMap((task) => {
    const minute = task.slot?.minute;
    if (minute == null) return [];
    const start = Math.max(minute, firstMinute);
    const end = Math.min(minute + task.duration, lastMinute);
    return start < end ? [{ entry: task, start, end, column: 0, columns: 1 }] : [];
  }).sort((left, right) => left.start - right.start || right.end - left.end);
  let group = [];
  let ends = [];
  let groupEnd = -1;
  const closeGroup = () => group.forEach((entry) => {
    entry.columns = ends.length;
  });
  for (const interval of intervals) {
    if (interval.start >= groupEnd) {
      closeGroup();
      ends = [];
      group = [];
      groupEnd = -1;
    }
    const freed = ends.findIndex((end) => end <= interval.start);
    interval.column = freed === -1 ? ends.length : freed;
    ends[interval.column] = interval.end;
    groupEnd = Math.max(groupEnd, interval.end);
    group.push(interval);
  }
  closeGroup();
  return intervals;
}
function layoutTimeline(days, first, last, hourHeight) {
  const top = (minute) => (minute - first) * hourHeight / 60;
  const snap = (y) => Math.max(first, Math.min(last - 15, Math.round((first + y * 60 / hourHeight) / 15) * 15));
  const columns = days.map((entries) => placeTasks(entries, first, last));
  return { columns, top, snap };
}

// src/views/shared.ts
var import_obsidian2 = require("obsidian");
var badgeColors = /* @__PURE__ */ new Map([["\u4F1A\u8BAE", "#a855f7"], ["\u4EFB\u52A1", "#f97316"], ["\u5B66\u4E60", "#a855f7"], ["\u65E5\u5E38", "#e09a1b"]]);
var dragType = "application/x-wunderland-task";
function actionButton(parent, text, label, action, icon) {
  const button = parent.createEl("button", { attr: { "aria-label": label, type: "button" } });
  if (icon) {
    (0, import_obsidian2.setIcon)(button, icon);
    button.title = label;
  }
  if (text) button.createSpan({ text });
  button.addEventListener("click", action);
  return button;
}
function acceptDrop(element, target, actions) {
  const canDrop = (event) => event.dataTransfer?.types.includes(dragType);
  element.addEventListener("dragover", (event) => {
    if (!canDrop(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  });
  element.addEventListener("drop", (event) => {
    if (!canDrop(event)) return;
    event.preventDefault();
    event.stopPropagation();
    actions.drop(target(event));
  });
}
function paintCard(parent, entry, actions, context = "grid") {
  const task = entry.task;
  const start = entry.slot?.minute;
  const time = start == null ? "" : clock(start) + (task.end ? "\u2013" + clock(start + entry.duration) : "");
  const card = parent.createDiv({ cls: "wlo-task", attr: { "data-title": task.title } });
  card.classList.toggle("wlo-done", task.done);
  card.classList.toggle("wlo-recurring", entry.future);
  card.style.setProperty("--wlo-tag-color", taskColor(task, actions.colors));
  if (!entry.future) {
    const check = card.createEl("input", {
      cls: "wlo-check",
      attr: { type: "checkbox", "aria-label": (task.done ? ui("\u91CD\u65B0\u6253\u5F00 ", "Reopen ") : ui("\u5B8C\u6210 ", "Complete ")) + task.title }
    });
    check.checked = task.done;
    check.addEventListener("change", () => actions.done(task));
  } else {
    const repeat = card.createSpan({ cls: "wlo-repeat-icon", attr: { "aria-label": ui("\u4E0B\u6B21\u91CD\u590D", "Future occurrence") } });
    (0, import_obsidian2.setIcon)(repeat, "repeat-2");
  }
  const isLink = context !== "timed" && context !== "month";
  const label = actionButton(card, "", (isLink ? ui("\u6253\u5F00\u539F\u7B14\u8BB0 ", "Open source note for ") : ui("\u7F16\u8F91 ", "Edit ")) + task.title, (event) => {
    if (context === "timed") return;
    if (isLink) actions.open(task);
    else if (event.detail === 0) actions.edit(task);
  });
  if (context === "month") {
    card.addEventListener("dblclick", (event) => {
      if (event.target.closest("input")) return;
      event.stopPropagation();
      actions.edit(task);
    });
  }
  if (isLink) card.addEventListener("click", (event) => {
    if (!event.target.closest("input, button")) actions.open(task);
  });
  label.classList.add("wlo-task-label");
  if (context !== "timed") label.title = [
    task.title,
    time,
    task.tags.map((tag) => "#" + tag).join(" "),
    entry.future ? ui("\u7F16\u8F91\u5FAA\u73AF\u4EFB\u52A1", "Edit recurring series") : ""
  ].filter(Boolean).join("\n");
  label.createSpan({ cls: "wlo-task-title", text: task.title });
  if (time) label.createSpan({ cls: "wlo-task-time", text: time });
  if (context === "list" || context === "all-day") {
    const tags = card.createSpan({ cls: "wlo-tags" });
    for (const tag of task.tags) {
      const badge = tags.createSpan({ text: "#" + tag });
      badge.style.setProperty("--pill", actions.colors[tag] ?? badgeColors.get(tag) ?? "var(--text-muted)");
    }
  }
  const due = task.fields.find((field) => field.mark === "due");
  const remaining = due ? daysBetween(dateKey(/* @__PURE__ */ new Date()), due.day) : void 0;
  if (context === "month" && !task.done && remaining !== void 0 && remaining <= 3) {
    card.classList.add(remaining < 0 ? "wlo-overdue" : "wlo-due-soon");
    card.createSpan({ cls: "wlo-deadline", text: remaining < 0 ? ui("\u5DF2\u903E\u671F", "Overdue") : ui("\u5C06\u622A\u6B62", "Due soon") });
  }
  if (context === "list") {
    for (const mark of ["start", "scheduled", "due", "completion"]) {
      const field = task.fields.find((field2) => field2.mark === mark);
      if (!field) continue;
      const name = { start: ui("\u5F00\u59CB", "Start"), scheduled: ui("\u8BA1\u5212", "Scheduled"), due: ui("\u622A\u6B62", "Due"), completion: ui("\u5B8C\u6210", "Done") }[mark];
      const value = field.day + (field.minute == null ? "" : " " + clock(field.minute));
      const stamp = card.createSpan({ cls: "wlo-stamp", text: name + ":" + value });
      if (!task.done && mark === "due" && remaining !== void 0 && remaining < 2) stamp.classList.add("wlo-urgent");
    }
    const source = task.path.split("/").at(-1).replace(/\.md$/i, "") + ":" + (task.line + 1);
    actionButton(card, source, ui("\u6253\u5F00\u539F\u7B14\u8BB0 ", "Open source note for ") + task.title, () => actions.open(task)).classList.add("wlo-source");
  }
  if (context !== "timed" && !entry.future) {
    card.draggable = true;
    card.addEventListener("dragstart", (event) => {
      if (event.target instanceof HTMLInputElement) {
        event.preventDefault();
        return;
      }
      event.dataTransfer?.setData(dragType, "move");
      if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
      actions.startDrag(task);
    });
    card.addEventListener("dragend", actions.endDrag);
  }
  return card;
}

// src/obsidian/task-editor.ts
var dates = [
  ["created", ui("\u521B\u5EFA", "Created")],
  ["start", ui("\u5F00\u59CB", "Start")],
  ["scheduled", ui("\u8BA1\u5212", "Scheduled")],
  ["due", ui("\u622A\u6B62", "Due")],
  ["completion", ui("\u5B8C\u6210", "Completed")],
  ["cancelled", ui("\u53D6\u6D88", "Cancelled")]
];
var repeats = /* @__PURE__ */ new Map([
  ["", ui("\u4E0D\u91CD\u590D", "No repeat")],
  ["every day", ui("\u6BCF\u5929", "Daily")],
  ["every weekday", ui("\u5DE5\u4F5C\u65E5", "Weekdays")],
  ["every week", ui("\u6BCF\u5468", "Weekly")],
  ["every month", ui("\u6BCF\u6708", "Monthly")],
  ["every year", ui("\u6BCF\u5E74", "Yearly")]
]);
var TaskEditor = class extends import_obsidian3.Modal {
  constructor(app, task, initial, save, colors) {
    super(app);
    this.task = task;
    this.initial = initial;
    this.save = save;
    this.colors = colors;
  }
  task;
  initial;
  save;
  colors;
  onOpen() {
    this.modalEl.addClass("wlo-task-dialog");
    this.titleEl.setText(this.task ? ui("\u7F16\u8F91\u4EFB\u52A1", "Edit task") : ui("\u521B\u5EFA\u65B0\u4EFB\u52A1", "Create task"));
    this.contentEl.empty();
    const form = this.contentEl.createEl("form", { cls: "wlo-editor" });
    const label = form.createEl("label");
    label.createEl("strong", { text: ui("\u4EFB\u52A1\u63CF\u8FF0 *", "Task description *") });
    const shortcut = import_obsidian3.Platform.isMacOS ? "Command" : "Ctrl";
    label.createSpan({ text: ui("\u6309 " + shortcut + " + Enter \u63D0\u4EA4", "Press " + shortcut + " + Enter to save") });
    const body = label.createEl("textarea");
    body.placeholder = ui("\u8F93\u5165\u4EFB\u52A1\u63CF\u8FF0...", "Describe the task...");
    body.value = this.initial.body;
    body.required = true;
    body.rows = 3;
    const parse = () => readTasks("", "- [ ] " + body.value)[0];
    const tags = form.createDiv();
    const head = tags.createDiv({ cls: "wlo-editor-head" });
    head.createEl("strong", { text: ui("\u4EFB\u52A1\u6807\u7B7E", "Tags") });
    const chips = tags.createDiv({ cls: "wlo-choices" });
    const more = tags.createEl("details");
    more.createEl("summary", { text: ui("\u5176\u4ED6\u6807\u7B7E", "Other tags") });
    const extra = more.createEl("input", { attr: { placeholder: ui("\u7528\u7A7A\u683C\u5206\u9694\u6807\u7B7E", "Space-separated tags") } });
    actionButton(head, ui("\u7F16\u8F91\u6807\u7B7E", "Edit tags"), ui("\u7F16\u8F91\u6807\u7B7E", "Edit tags"), () => {
      more.open = true;
      extra.focus();
    });
    const selected = /* @__PURE__ */ new Set();
    const sync = () => {
      const existing = parse()?.tags ?? [];
      for (const chip of chips.querySelectorAll("button")) {
        const name = chip.dataset.tag;
        const present = existing.includes(name);
        if (present) selected.delete(name);
        chip.setAttribute("aria-pressed", String(present || selected.has(name)));
      }
    };
    for (const [name, value] of new Map([...categoryColors, ...Object.entries(this.colors)])) {
      const chip = actionButton(chips, name, "#" + name, () => {
        if (parse()?.tags.includes(name)) {
          const from = body.value.toLowerCase().indexOf("#" + name);
          body.focus();
          if (from >= 0) body.setSelectionRange(from, from + name.length + 1);
        } else if (selected.has(name)) selected.delete(name);
        else selected.add(name);
        sync();
      });
      chip.dataset.tag = name;
      chip.style.setProperty("--wlo-tag-color", value);
    }
    body.addEventListener("input", sync);
    sync();
    const section = form.createDiv();
    section.createEl("strong", { text: ui("\u65E5\u671F\u8BBE\u7F6E", "Dates") });
    const grid = section.createDiv({ cls: "wlo-editor-dates" });
    const today = dateKey(/* @__PURE__ */ new Date());
    const defaults = /* @__PURE__ */ new Map();
    if (!this.task) {
      defaults.set("created", { day: today, minute: null });
      const slot = this.initial.slot;
      if (slot?.minute != null && this.initial.end != null) {
        defaults.set("start", slot);
        defaults.set("due", { day: slot.day, minute: this.initial.end });
      } else defaults.set(slot?.minute != null ? "scheduled" : "due", slot ?? { day: today, minute: null });
    }
    const readers = dates.map(([mark, name]) => {
      const initial = this.task?.fields.find((field) => field.mark === mark) ?? defaults.get(mark);
      return this.dateControl(grid, mark, name, initial, today);
    });
    const repeat = form.createEl("details", { cls: "wlo-repeat-settings" });
    const summary = repeat.createEl("summary", { text: ui("\u91CD\u590D\u8BBE\u7F6E", "Repeat") });
    const preview = summary.createSpan();
    const rule = repeat.createEl("input", { attr: { placeholder: "every week on monday", "aria-label": ui("\u91CD\u590D\u89C4\u5219", "Repeat rule") } });
    rule.value = this.task?.repeatText ?? "";
    const display = () => preview.setText(repeats.get(rule.value) ?? rule.value);
    rule.addEventListener("input", display);
    display();
    const options = repeat.createDiv({ cls: "wlo-choices" });
    for (const [value, name] of repeats) {
      actionButton(options, name, name, () => {
        rule.value = value;
        display();
      });
    }
    const footer = form.createDiv({ cls: "wlo-editor-footer" });
    const path = footer.createEl("input", { cls: "wlo-note-path", attr: { "aria-label": ui("\u4EFB\u52A1\u7B14\u8BB0", "Task note") } });
    path.value = path.title = this.initial.path;
    path.required = true;
    path.readOnly = Boolean(this.task);
    actionButton(footer, ui("\u53D6\u6D88", "Cancel"), ui("\u53D6\u6D88", "Cancel"), () => this.close()).addClass("wlo-cancel");
    const submit = footer.createEl("button", { text: this.task ? ui("\u4FDD\u5B58", "Save") : ui("\u6DFB\u52A0", "Add"), cls: "mod-cta", attr: { type: "submit" } });
    const error = form.createDiv({ cls: "wlo-error", attr: { role: "alert" } });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      error.empty();
      void (async () => {
        try {
          let text = body.value.trim();
          if (!text || /[\r\n]/u.test(text)) throw new Error(ui("\u8BF7\u8F93\u5165\u4E00\u884C\u4EFB\u52A1\u63CF\u8FF0", "Enter one task line."));
          const typed = parse();
          const tags2 = /* @__PURE__ */ new Set([...selected, ...extra.value.toLowerCase().split(/\s+/u).map((tag) => tag.replace(/^#/u, "")).filter(Boolean)]);
          for (const tag of tags2) {
            if (!/^[\p{L}\p{N}_/-]+$/u.test(tag)) throw new Error(ui("\u65E0\u6548\u6807\u7B7E", "Invalid tag") + " #" + tag);
            if (!typed?.tags.includes(tag)) text += " #" + tag;
          }
          if (rule.value.trim() !== (this.task?.repeatText ?? "")) text = setDraftRepeat(text, rule.value.trim());
          for (const read of readers) {
            const { mark, changed, slot } = read();
            if (changed) text = setDraftDate(text, mark, slot);
            else if (slot && defaults.has(mark) && !typed?.fields.some((f) => f.mark === mark) && (mark === "created" || !typed?.anchor)) text = setDraftDate(text, mark, slot);
          }
          await this.save({ body: text, path: path.value });
          this.close();
        } catch (failure) {
          error.setText(failure instanceof Error ? failure.message : ui("\u4FDD\u5B58\u5931\u8D25", "Unable to save."));
        } finally {
          submit.disabled = false;
        }
      })();
    });
    body.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.metaKey || event.altKey || event.ctrlKey)) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    body.focus();
  }
  dateControl(grid, mark, name, initial, today) {
    const cell = grid.createDiv();
    cell.dataset.mark = mark;
    cell.createSpan({ text: dateMarks[mark] + " " + name });
    const row = cell.createDiv({ cls: "wlo-date-row" });
    const picker = cell.createDiv({ cls: "wlo-picker" });
    picker.hidden = true;
    const day = picker.createEl("input", { attr: { type: "date", "aria-label": name } });
    const time = picker.createEl("input", { attr: { type: "time", "aria-label": name + ui("\u65F6\u95F4", " time") } });
    day.value = initial?.day ?? "";
    time.value = initial?.minute != null ? clock(initial.minute) : "";
    const toggle = actionButton(row, "", name, () => {
      picker.hidden = !picker.hidden;
      toggle.setAttribute("aria-expanded", String(!picker.hidden));
      if (!picker.hidden) day.focus();
    });
    const reset = actionButton(row, "", ui("\u6E05\u7A7A", "Clear") + " " + name, () => {
      day.value = time.value = "";
      update();
    }, "x");
    const calendar = row.createSpan();
    (0, import_obsidian3.setIcon)(calendar, "calendar");
    calendar.addEventListener("click", () => toggle.click());
    let changed = false;
    const update = (dirty = true) => {
      changed ||= dirty;
      const value = day.value === today ? ui("\u4ECA\u5929", "Today") : day.value;
      const title = value || ui("\u9009\u62E9\u65E5\u671F\u548C\u65F6\u95F4", "Choose date and time");
      const valueTime = !changed && initial?.minute === 1440 ? "24:00" : time.value;
      toggle.setText(title + (valueTime ? " " + valueTime : ""));
      reset.hidden = !day.value && !valueTime;
    };
    for (const input of [day, time]) input.addEventListener("input", () => update());
    update(false);
    return () => {
      if (!changed) return { mark, changed, slot: initial ?? null };
      if (!day.value && time.value) throw new Error(ui("\u8BF7\u5148\u9009\u62E9\u65E5\u671F", "Choose a date for the time."));
      return { mark, changed, slot: day.value ? checkedSlot(day.value, time.value) : null };
    };
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/obsidian/task-store.ts
var import_obsidian4 = require("obsidian");
var TaskStore = class {
  constructor(vault, changed) {
    this.vault = vault;
    this.changed = changed;
  }
  vault;
  changed;
  files = /* @__PURE__ */ new Map();
  updates = /* @__PURE__ */ new Map();
  scanning;
  initialized = false;
  running = true;
  get tasks() {
    return [...this.files.values()].flat();
  }
  ready() {
    return this.initialized ? Promise.resolve() : this.scan();
  }
  scan() {
    if (!this.scanning) {
      this.scanning = this.scanFiles().finally(() => {
        this.scanning = void 0;
      });
    }
    return this.scanning;
  }
  stop() {
    this.running = false;
    this.updates.clear();
  }
  async record(file, notify = true) {
    if (!this.running || file.extension !== "md") return;
    const path = file.path;
    const request = /* @__PURE__ */ Symbol();
    this.updates.set(path, request);
    try {
      const content = await this.vault.cachedRead(file);
      if (this.updates.get(path) !== request) return;
      const tasks = readTasks(path, content);
      if (tasks.length) this.files.set(path, tasks);
      else this.files.delete(path);
    } catch (error) {
      if (this.updates.get(path) === request && this.vault.getAbstractFileByPath(path)) {
        console.warn("Wunderland Calendar could not read a Markdown file.", error);
      }
    } finally {
      if (this.updates.get(path) === request) {
        this.updates.delete(path);
        if (notify) this.changed();
      }
    }
  }
  remove(path) {
    let removed = false;
    for (const cachedPath of /* @__PURE__ */ new Set([...this.updates.keys(), ...this.files.keys()])) {
      if (cachedPath === path || cachedPath.startsWith(path + "/")) {
        this.updates.delete(cachedPath);
        removed = this.files.delete(cachedPath) || removed;
      }
    }
    if (removed) this.changed();
  }
  async update(task, transform) {
    const file = this.vault.getAbstractFileByPath(task.path);
    if (!(file instanceof import_obsidian4.TFile)) throw new Error("The source note moved or was deleted. Reopen the timeline.");
    await this.vault.process(file, transform);
    await this.record(file);
  }
  async create(path, body, slot) {
    const text = path.trim();
    if (!text || text.startsWith("/") || text.includes("\\") || text.split("/").some((part) => part === ".." || !part)) {
      throw new Error("Enter a note path inside your vault.");
    }
    const target = (0, import_obsidian4.normalizePath)(text.endsWith(".md") ? text : text + ".md");
    const existing = this.vault.getAbstractFileByPath(target);
    if (existing instanceof import_obsidian4.TFile) {
      await this.vault.process(existing, (markdown) => appendTask(markdown, body, slot));
      await this.record(existing);
      return;
    }
    if (existing) throw new Error("That path is a folder. Choose a note file.");
    const slash = target.lastIndexOf("/");
    if (slash > 0 && !this.vault.getAbstractFileByPath(target.slice(0, slash))) {
      throw new Error("That folder does not exist. Choose an existing folder.");
    }
    const created = await this.vault.create(target, appendTask("", body, slot));
    await this.record(created);
  }
  async scanFiles() {
    const files = this.vault.getMarkdownFiles();
    for (let index = 0; this.running && index < files.length; index += 16) {
      await Promise.all(files.slice(index, index + 16).map((file) => this.record(file, false)));
    }
    this.initialized = true;
    if (this.running) this.changed();
  }
};

// src/views/calendar-view.ts
var import_obsidian7 = require("obsidian");

// src/domain/calendar.ts
function moveFocus(day, mode, direction) {
  if (mode === "day") return offsetDay(day, direction);
  if (mode === "week") return offsetDay(day, direction * 7);
  if (mode === "month") return offsetMonth(day, direction);
  if (mode === "year") return offsetMonth(day, direction * 12);
  return day;
}
function daysForMode(day, mode) {
  if (mode === "day") return [day];
  if (mode === "week") {
    const monday = mondayOf(day);
    return rangeDays(monday, offsetDay(monday, 6));
  }
  if (mode === "month") return monthGrid(day);
  if (mode === "year") return rangeDays(day.slice(0, 4) + "-01-01", day.slice(0, 4) + "-12-31");
  return [];
}
function filterTasks(tasks, tag, status, search) {
  const query = search.trim().toLowerCase();
  return tasks.filter(
    (task) => (!tag || task.tags.includes(tag)) && (status === "all" || (status === "open" ? !task.done : status === "done" ? task.done : task.status === status)) && (!query || (task.title + " " + task.tags.join(" ") + " " + task.path).toLowerCase().includes(query))
  );
}
function calendarEntries(tasks, days) {
  const visible = new Set(days);
  const entries = [];
  for (const task of tasks) {
    const slot = task.slot;
    if (!days.length || slot && visible.has(slot.day)) {
      entries.push({ task, slot, duration: task.duration, future: false });
    }
    if (slot && task.repeat && !task.done && !task.repeat.whenDone) {
      const rule = task.repeat;
      for (const day of days) {
        if (day > slot.day && repeatsOn(rule, slot.day, day)) {
          entries.push({ task, slot: { day, minute: slot.minute }, duration: task.duration, future: true });
        }
      }
    }
  }
  return entries.sort(
    (a, b) => (a.slot?.day ?? "z").localeCompare(b.slot?.day ?? "z") || (a.slot?.minute ?? -1) - (b.slot?.minute ?? -1) || a.task.title.localeCompare(b.task.title)
  );
}
function groupByDay(entries) {
  const groups = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    if (!entry.slot) continue;
    const day = entry.slot.day;
    const group = groups.get(day);
    if (group) group.push(entry);
    else groups.set(day, [entry]);
  }
  return groups;
}
function completedTasksByDay(tasks) {
  const days = /* @__PURE__ */ new Map();
  for (const task of tasks) {
    if (!task.done) continue;
    const day = task.fields.find((field) => field.mark === "completion")?.day ?? task.slot?.day;
    if (day) days.set(day, (days.get(day) ?? 0) + 1);
  }
  return days;
}
function yearMonths(day) {
  const january = monthStart(day.slice(0, 4) + "-01-01");
  return Array.from({ length: 12 }, (_, index) => offsetMonth(january, index));
}
function heatLevel(count) {
  if (count < 1) return 0;
  if (count === 1) return 1;
  if (count <= 4) return 2;
  if (count <= 9) return 3;
  return 4;
}

// src/domain/almanac.ts
var terms = "\u5C0F\u5BD2 \u5927\u5BD2 \u7ACB\u6625 \u96E8\u6C34 \u60CA\u86F0 \u6625\u5206 \u6E05\u660E \u8C37\u96E8 \u7ACB\u590F \u5C0F\u6EE1 \u8292\u79CD \u590F\u81F3 \u5C0F\u6691 \u5927\u6691 \u7ACB\u79CB \u5904\u6691 \u767D\u9732 \u79CB\u5206 \u5BD2\u9732 \u971C\u964D \u7ACB\u51AC \u5C0F\u96EA \u5927\u96EA \u51AC\u81F3".split(" ");
var solar = new Map(Object.entries({
  "01-01": "\u5143\u65E6",
  "02-14": "\u60C5\u4EBA\u8282",
  "03-08": "\u5987\u5973\u8282",
  "03-12": "\u690D\u6811\u8282",
  "05-01": "\u52B3\u52A8\u8282",
  "05-04": "\u9752\u5E74\u8282",
  "06-01": "\u513F\u7AE5\u8282",
  "07-01": "\u5EFA\u515A\u8282",
  "08-01": "\u5EFA\u519B\u8282",
  "09-10": "\u6559\u5E08\u8282",
  "10-01": "\u56FD\u5E86\u8282",
  "12-25": "\u5723\u8BDE\u8282"
}));
var festivals = new Map(Object.entries({
  "1-1": "\u6625\u8282",
  "1-15": "\u5143\u5BB5\u8282",
  "2-2": "\u9F99\u62AC\u5934",
  "5-5": "\u7AEF\u5348\u8282",
  "7-7": "\u4E03\u5915",
  "7-15": "\u4E2D\u5143\u8282",
  "8-15": "\u4E2D\u79CB\u8282",
  "9-9": "\u91CD\u9633\u8282",
  "12-8": "\u814A\u516B\u8282",
  "12-23": "\u5C0F\u5E74"
}));
function longitude(day) {
  const t = (Date.parse(day + "T00:00:00Z") / 864e5 - 10957.5) / 36525;
  const sin = (degrees) => Math.sin(degrees * Math.PI / 180);
  const anomaly = 357.52911 + 35999.05029 * t - 1537e-7 * t * t;
  const orbit = (1.914602 - t * (4817e-6 + 14e-6 * t)) * sin(anomaly) + (0.019993 - 101e-6 * t) * sin(2 * anomaly) + 289e-6 * sin(3 * anomaly);
  return 280.46646 + 36000.76983 * t + 3032e-7 * t * t + orbit - 569e-5 - 478e-5 * sin(125.04 - 1934.136 * t);
}
var chineseCalendar = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { month: "numeric", day: "numeric" });
function lunarKey(date) {
  const parts = chineseCalendar.formatToParts(date);
  return parts.find((p) => p.type === "month")?.value + "-" + parts.find((p) => p.type === "day")?.value;
}
function specialDate(date) {
  const day = dateKey(date);
  const holiday = solar.get(day.slice(5));
  if (holiday) return { text: holiday, tone: "holiday" };
  const next = offsetDay(day, 1);
  const key = lunarKey(date);
  const festival = key.startsWith("12-") && lunarKey(asLocalDate(next)) === "1-1" ? "\u9664\u5915" : festivals.get(key);
  if (festival) return { text: festival, tone: "festival" };
  const end = Math.floor(longitude(next) / 15);
  if (end > Math.floor(longitude(day) / 15)) return { text: terms[((end + 5) % 24 + 24) % 24], tone: "term" };
}

// src/views/overview.ts
function secondaryDate(parent, date) {
  if (!chinese) return;
  const special = specialDate(date);
  const label = lunarLabel(date).replace("\u5341\u4E00\u6708", "\u51AC\u6708").replace("\u5341\u4E8C\u6708", "\u814A\u6708");
  parent.createSpan({ cls: "wlo-lunar" + (special ? " wlo-" + special.tone : ""), text: special?.text ?? label });
}
function weekdays2(parent, days, mini) {
  parent.createDiv({ cls: "wlo-week-no", text: mini ? ui("\u5468", "Wk") : "" });
  for (const day of days.slice(0, 7)) {
    parent.createDiv({ cls: "wlo-weekday", text: weekInitial.format(asLocalDate(day)) });
  }
}
function paintMonth(root, focus, days, entries, actions, openDay, create) {
  const grid = root.createDiv({ cls: "wlo-month-grid" });
  const grouped = groupByDay(entries);
  const today = dateKey(/* @__PURE__ */ new Date());
  weekdays2(grid, days, false);
  for (const [i, day] of days.entries()) {
    if (i % 7 === 0) grid.createDiv({ cls: "wlo-week-no", text: "W" + isoWeek(day) });
    const cell = grid.createDiv({ cls: "wlo-month-day", attr: { "data-day": day } });
    cell.classList.toggle("wlo-outside-month", day.slice(0, 7) !== focus.slice(0, 7));
    if (day === today) cell.setAttribute("aria-current", "date");
    const heading = cell.createDiv({ cls: "wlo-month-heading" });
    const date = asLocalDate(day);
    actionButton(heading, String(date.getDate()), fullDate.format(date), () => openDay(day));
    secondaryDate(heading, date);
    const list = cell.createDiv({ cls: "wlo-month-cards" });
    const tasks = grouped.get(day) ?? [];
    for (const entry of tasks.slice(0, 3)) paintCard(list, entry, actions, "month");
    if (tasks.length > 3) {
      heading.title = taskCount(tasks.length);
      heading.addEventListener("click", (e) => {
        if (e.target === heading) openDay(day);
      });
    }
    acceptDrop(cell, () => ({ day, minute: null }), actions);
    cell.addEventListener("dblclick", (event) => {
      if (event.target === cell || event.target === list) create(day);
    });
  }
}
function paintYear(root, focus, counts, openDay, openMonth) {
  const year = root.createDiv({ cls: "wlo-year-grid" });
  const today = dateKey(/* @__PURE__ */ new Date());
  for (const month of yearMonths(focus)) {
    const title = monthName.format(asLocalDate(month));
    const tile = year.createDiv({ cls: "wlo-heatmap", attr: { "aria-label": title } });
    actionButton(tile, title, title, () => openMonth(month)).classList.add("wlo-heatmap-head");
    const grid = tile.createDiv({ cls: "wlo-heatmap-days" });
    const days = monthGrid(month);
    weekdays2(grid, days, true);
    for (const [index, day] of days.entries()) {
      if (index % 7 === 0) grid.createSpan({ cls: "wlo-week-no", text: String(isoWeek(day)) });
      const outside = day.slice(0, 7) !== month.slice(0, 7);
      const count = counts.get(day) ?? 0;
      const date = asLocalDate(day);
      const label = fullDate.format(date) + " \xB7 " + taskCount(count);
      const button = actionButton(grid, String(date.getDate()), label, () => openDay(day));
      button.classList.add("wlo-heat-cell", "wlo-heat-" + heatLevel(count));
      button.classList.toggle("wlo-outside-month", outside);
      button.dataset.day = day;
      if (day === today && !outside) button.setAttribute("aria-current", "date");
      secondaryDate(button, date);
      if (count) button.createSpan({ cls: "wlo-day-count", text: String(count) });
      button.title = label;
    }
  }
}
function paintTaskList(root, entries, actions, sidebar) {
  const list = root.createDiv({ cls: "wlo-list" });
  if (!entries.length) list.createDiv({ cls: "wlo-empty", text: ui("\u6CA1\u6709\u7B26\u5408\u6761\u4EF6\u7684\u4EFB\u52A1", "No matching tasks") });
  for (const [i, entry] of entries.entries()) {
    const row = list.createDiv({ cls: "wlo-list-row" });
    if (!sidebar) row.createSpan({ cls: "wlo-index", text: String(i + 1) });
    paintCard(row, entry, actions, sidebar ? "aside" : "list");
  }
}

// src/views/timeline-input.ts
var import_obsidian5 = require("obsidian");

// src/domain/gestures.ts
var clickDelay = 280;
var holdDelay = 440;
var dragDistance = 4;
function dragIntent(hasTask, edge, command2, alt) {
  if (alt) return hasTask ? "hold" : "ignore";
  if (command2) return hasTask ? "move" : "ignore";
  return edge ?? "create";
}
var step = 15;
var nearest = (minute) => Math.round(minute / step) * step;
var bound = (n, min, max) => Math.max(min, Math.min(max, n));
function selectInterval(origin, current, range) {
  const start = bound(Math.floor(origin / step) * step, range.first, range.last - step);
  const end = bound(nearest(current), range.first, range.last);
  return end <= start ? { start: end, end: Math.max(start, end + step) } : { start, end };
}
function adjustInterval(initial, mode, origin, current, range) {
  const { start, end } = initial;
  if (mode === "start") return { start: bound(nearest(current), range.first, end - step), end };
  if (mode === "end") return { start, end: bound(nearest(current), start + step, range.last) };
  const duration = end - start;
  const limit = Math.min(1440 - duration, Math.max(range.first, range.last - duration));
  const next = bound(nearest(start + current - origin), Math.min(limit, range.first), limit);
  return { start: next, end: next + duration };
}

// src/views/timeline-input.ts
var command = (event) => import_obsidian5.Platform.isMacOS ? event.metaKey : event.ctrlKey;
function bindTimeline(surface, actions, create, signal) {
  const { body, day, range, cards, top } = surface;
  const doc = body.ownerDocument;
  const win = doc.defaultView;
  const at = (y) => range.first + (y - body.getBoundingClientRect().top) * (range.last - range.first) / top(range.last);
  const hit = (e) => {
    const element = e.target;
    const card = element.closest(".wlo-block");
    const edge = element.closest("[data-edge]")?.dataset.edge;
    return { card, entry: card ? cards.get(card) : void 0, edge };
  };
  const pending = /* @__PURE__ */ new Map();
  function cancelClick(card) {
    win.clearTimeout(pending.get(card));
    pending.delete(card);
  }
  const clearClicks = () => {
    for (const card of pending.keys()) cancelClick(card);
  };
  signal.addEventListener("abort", clearClicks, { once: true });
  const setHint = timelineHint(body, signal);
  body.addEventListener("pointerover", (event) => {
    const { card, entry } = hit(event);
    if (event.buttons || !card || !entry || event.relatedTarget instanceof Node && card.contains(event.relatedTarget)) return;
    setHint(card, entry);
  }, { signal });
  body.addEventListener("pointerout", (event) => {
    const { card } = hit(event);
    if (card && !card.contains(event.relatedTarget)) setHint();
  }, { signal });
  let tracking;
  let ignoreClick = false;
  let modifiedPress = false;
  const abort = () => tracking?.abort();
  signal.addEventListener("abort", abort, { once: true });
  body.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.isPrimary === false || import_obsidian5.Platform.isMacOS && e.ctrlKey) return;
    abort();
    setHint();
    ignoreClick = e.altKey;
    modifiedPress = command(e);
    const { card, entry, edge } = hit(e);
    if (card) cancelClick(card);
    let mode = dragIntent(!!entry, edge, command(e), e.altKey);
    if (entry?.future && mode !== "create") mode = "ignore";
    if (mode === "ignore") {
      ignoreClick = true;
      return;
    }
    const origin = at(e.clientY);
    const originalStart = entry?.slot?.minute;
    const initial = originalStart != null && entry ? { start: originalStart, end: originalStart + entry.duration } : void 0;
    const gesture = tracking = new AbortController();
    const options = { capture: true, signal: gesture.signal };
    let preview;
    let destination = body;
    let interval;
    let moved = false;
    const pointer = e.pointerId;
    const hold = mode === "hold" ? win.setTimeout(() => {
      if (moved || !card?.isConnected) return;
      mode = "move";
      ignoreClick = true;
      card.classList.add("wlo-moving");
    }, holdDelay) : void 0;
    gesture.signal.addEventListener("abort", () => {
      win.clearTimeout(hold);
      preview?.remove();
      card?.classList.remove("wlo-moving");
      if (body.hasPointerCapture(pointer)) body.releasePointerCapture(pointer);
      tracking = void 0;
    }, { once: true });
    const cancel = () => {
      ignoreClick = true;
      abort();
    };
    win.addEventListener("blur", cancel, options);
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancel();
      }
    }, options);
    doc.addEventListener("pointercancel", (event) => {
      if (event.pointerId === pointer) cancel();
    }, options);
    body.addEventListener("lostpointercapture", (event) => {
      if (event.pointerId === pointer) cancel();
    }, options);
    const update = (event) => {
      if (!moved && Math.hypot(event.clientX - e.clientX, event.clientY - e.clientY) < dragDistance) return;
      if (!body.isConnected || mode === "hold" || mode === "ignore") {
        cancel();
        return;
      }
      if (!moved) {
        moved = ignoreClick = true;
        if (event.isTrusted && event.type === "pointermove") body.setPointerCapture(pointer);
        if (mode !== "create") card?.classList.add("wlo-moving");
      }
      if (mode === "move") {
        const hovered = doc.elementFromPoint(event.clientX, event.clientY)?.closest(".wlo-grid-body");
        if (hovered?.parentElement?.dataset.day && hovered.closest(".wlo-grid") === body.closest(".wlo-grid")) destination = hovered;
      }
      const current = at(event.clientY);
      if (mode === "create") interval = selectInterval(origin, current, range);
      else if (initial) interval = adjustInterval(initial, mode, origin, current, range);
      if (!interval) return;
      if (!preview) preview = destination.createDiv({ cls: "wlo-drag-preview", attr: { "aria-hidden": "true" } });
      if (preview.parentElement !== destination) destination.appendChild(preview);
      preview.style.top = top(interval.start) + "px";
      preview.style.height = Math.max(1, top(interval.end) - top(interval.start)) + "px";
      preview.setText(clock(interval.start) + " \u2013 " + clock(interval.end));
    };
    doc.addEventListener("pointermove", (event) => {
      if (event.pointerId === pointer) update(event);
    }, options);
    doc.addEventListener("pointerup", (event) => {
      if (event.pointerId !== pointer) return;
      update(event);
      if (gesture.signal.aborted) return;
      abort();
      if (!interval || !moved || !body.isConnected) return;
      const { start, end } = interval;
      if (mode === "create") {
        create(day, start, end);
        return;
      }
      if (!entry || entry.future || !initial) return;
      const target = destination.parentElement?.dataset.day ?? day;
      if (target === day && initial.start === start && initial.end === end) return;
      if (mode === "move") actions.move(entry.task, { day: target, minute: start });
      else actions.resize(entry.task, start, end);
    }, options);
  }, { signal });
  body.addEventListener("click", (event) => {
    const { entry, card, edge } = hit(event);
    if (card && entry && event.detail === 0 && event.isTrusted) {
      actions.edit(entry.task);
      return;
    }
    if (ignoreClick || modifiedPress || event.altKey || command(event) || edge || event.detail > 1) return;
    if (!entry || !card) {
      if (event.target === body) {
        const selection = selectInterval(at(event.clientY), at(event.clientY), range);
        create(day, selection.start, selection.end);
      }
      return;
    }
    if (entry.future) return;
    cancelClick(card);
    pending.set(card, win.setTimeout(() => {
      pending.delete(card);
      if (card.isConnected && !signal.aborted) actions.done(entry.task);
    }, clickDelay));
  }, { signal });
  body.addEventListener("dblclick", (event) => {
    const { entry, card, edge } = hit(event);
    if (!card || !entry || edge || ignoreClick) return;
    cancelClick(card);
    if (event.altKey) return;
    if (modifiedPress || command(event)) actions.open(entry.task);
    else actions.edit(entry.task);
  }, { signal });
}
function timelineHint(body, signal) {
  const doc = body.ownerDocument;
  const win = doc.defaultView;
  let timer;
  let tip;
  const clear = () => {
    win.clearTimeout(timer);
    tip?.remove();
    tip = void 0;
  };
  signal.addEventListener("abort", clear, { once: true });
  doc.addEventListener("scroll", clear, { capture: true, signal });
  win.addEventListener("blur", clear, { signal });
  return (card, entry) => {
    clear();
    if (!card || !entry) return;
    timer = win.setTimeout(() => {
      if (!card.isConnected) return;
      const { task } = entry;
      const mod = import_obsidian5.Platform.isMacOS ? "Command" : "Ctrl";
      tip = doc.body.createDiv({ cls: "wlo-timeline-tip", attr: { role: "tooltip" } });
      tip.createDiv({ text: task.title });
      const help = tip.createDiv({ cls: "wlo-help" });
      const hints = entry.future ? [ui("\u53CC\u51FB\u7F16\u8F91\u5FAA\u73AF\u4EFB\u52A1", "Double-click to edit the series")] : [
        ui(
          "\u5355\u51FB" + (task.done ? "\u91CD\u65B0\u6253\u5F00" : "\u5B8C\u6210") + " \xB7 \u53CC\u51FB\u7F16\u8F91 \xB7 " + mod + " + \u53CC\u51FB\u8DF3\u8F6C",
          "Click to toggle \xB7 Double-click to edit \xB7 " + mod + " + double-click to open"
        ),
        ui("\u6309\u4F4F\u62D6\u52A8\u65B0\u589E \xB7 " + mod + " + \u5DE6\u952E\u62D6\u52A8\u79FB\u52A8", "Drag to create \xB7 " + mod + " + drag to move"),
        ui("Alt + \u957F\u6309\u540E\u62D6\u52A8\u79FB\u52A8", "Hold Alt and press, then drag to move")
      ];
      for (const text of hints) help.createDiv({ text });
      const labels2 = {
        created: ui("\u521B\u5EFA", "Created"),
        start: ui("\u5F00\u59CB", "Start"),
        scheduled: ui("\u8BA1\u5212", "Scheduled"),
        due: ui("\u622A\u6B62", "Due"),
        completion: ui("\u5B8C\u6210", "Completed"),
        cancelled: ui("\u53D6\u6D88", "Cancelled")
      };
      for (const field of task.fields) {
        tip.createDiv({ cls: "wlo-tip-key", text: labels2[field.mark] });
        tip.createDiv({ text: field.day + (field.minute == null ? "" : " " + clock(field.minute)) });
      }
      if (task.tags.length) tip.createDiv({ text: task.tags.map((t) => "#" + t).join(" ") });
      tip.createDiv({ cls: "wlo-tip-key", text: ui("\u4F4D\u7F6E", "Source") });
      tip.createDiv({ text: task.path.replace(/\.md$/iu, "") + ":" + (task.line + 1) });
      const box = card.getBoundingClientRect();
      const left = box.right + 12 + tip.offsetWidth < win.innerWidth ? box.right + 12 : box.left - tip.offsetWidth - 12;
      tip.style.left = Math.max(6, left) + "px";
      tip.style.top = Math.max(6, Math.min(box.top, win.innerHeight - tip.offsetHeight - 6)) + "px";
    }, 400);
  };
}
function addHandles(card) {
  for (const edge of ["start", "end"]) {
    const grip = card.createDiv({ cls: "wlo-resize", attr: { "data-edge": edge } });
    grip.setAttribute("aria-label", edge === "start" ? ui("\u8C03\u6574\u5F00\u59CB\u65F6\u95F4", "Resize start") : ui("\u8C03\u6574\u7ED3\u675F\u65F6\u95F4", "Resize end"));
  }
}

// src/views/timeline.ts
function singleHeader(root, day, entries, sidebar, actions) {
  const done = entries.filter((entry) => entry.task.done).length;
  const bar = root.createDiv({ cls: "wlo-summary" });
  if (!sidebar) bar.createEl("strong", { text: ui("\u5F53\u65E5\u4EFB\u52A1", "Daily tasks") });
  else bar.createSpan({ text: weekdayLong.format(asLocalDate(day)) });
  bar.createSpan({ cls: "wlo-separator", text: "\u2022" });
  bar.createSpan({ text: ui(entries.length + " \u9879\u5B89\u6392", entries.length + " scheduled") });
  if (!sidebar) bar.createSpan({ cls: "wlo-separator", text: "\u2022" });
  bar.createSpan({ text: ui(done + " \u9879\u5DF2\u5B8C\u6210", done + " completed") });
  const all = entries.filter((e) => e.slot?.minute == null);
  if (all.length) {
    const section = root.createDiv({ cls: "wlo-all-day" });
    section.createDiv({ text: ui("\u5168\u5929", "All day") });
    for (const event of all) paintCard(section, event, actions, sidebar ? "grid" : "all-day");
  } else if (!entries.length) root.createDiv({ cls: "wlo-empty", text: ui("\u8FD9\u4E00\u5929\u6CA1\u6709\u4EFB\u52A1", "No tasks today") });
}
function paintTimeline(root, days, entries, range, actions, create, sidebar, openDay, signal) {
  const single = days.length === 1;
  const today = dateKey(/* @__PURE__ */ new Date());
  const grouped = groupByDay(entries);
  const { first, last } = range;
  const groups = days.map((day) => grouped.get(day) ?? []);
  const scale = layoutTimeline(groups, first, last, single ? 43.44 : 43.5);
  if (single) singleHeader(root, days[0], entries, sidebar, actions);
  const grid = root.createDiv({ cls: "wlo-grid" });
  grid.style.setProperty("--wlo-columns", String(days.length));
  grid.style.setProperty("--wlo-height", scale.top(last) + "px");
  const rail = grid.createDiv({ cls: "wlo-column wlo-hours" });
  if (!single) {
    rail.createDiv({ cls: "wlo-date" });
    rail.createDiv({ cls: "wlo-all-day", text: ui("\u5168\u5929", "All day") });
  }
  const ticks = rail.createDiv({ cls: "wlo-grid-body" });
  const labels2 = /* @__PURE__ */ new Map();
  for (let minute = first; minute <= last; minute += 15) {
    if (minute !== first && minute !== last && minute % 30 !== 0) continue;
    const half = minute % 60 !== 0 && minute !== first && minute !== last;
    const tick = ticks.createDiv({ cls: half ? "wlo-half" : "wlo-tick", text: half ? "" : clock(minute) });
    tick.style.top = scale.top(minute) + "px";
    if (!half && single) labels2.set(minute, tick);
  }
  for (const [index, day] of days.entries()) {
    const column = grid.createDiv({ cls: "wlo-column", attr: { "data-day": day } });
    column.classList.toggle("wlo-today", day === today);
    if (!single) {
      const date = asLocalDate(day);
      const heading = column.createDiv({ cls: "wlo-date" });
      const button = actionButton(heading, weekInitial.format(date), fullDate.format(date), () => openDay(day));
      button.createSpan({ text: String(date.getDate()) });
      secondaryDate(button, date);
      const allDay = column.createDiv({ cls: "wlo-all-day" });
      for (const task of groups[index].filter((entry) => entry.slot?.minute == null)) paintCard(allDay, task, actions, "all-day");
      allDay.addEventListener("dblclick", (event) => {
        if (event.target === allDay) create(day, null);
      });
    }
    const body = column.createDiv({ cls: "wlo-grid-body" });
    const snap = (event) => scale.snap(event.clientY - body.getBoundingClientRect().top);
    acceptDrop(body, (event) => ({ day, minute: snap(event) }), actions);
    const cards = /* @__PURE__ */ new Map();
    bindTimeline({ day, body, cards, top: scale.top, range }, actions, create, signal);
    for (const block of scale.columns[index]) {
      const card = paintCard(body, block.entry, actions, "timed");
      cards.set(card, block.entry);
      if (!block.entry.future) addHandles(card);
      card.classList.add("wlo-block");
      const room = scale.top(block.end) - scale.top(block.start);
      card.style.top = scale.top(block.start) + (single ? 1 : 0) + "px";
      card.style.height = Math.max(10, room - 2) + "px";
      card.style.insetInlineStart = 100 * block.column / block.columns + "%";
      const gap = block.columns === 1 ? "var(--wlo-inset, 4px)" : "4px";
      card.style.width = "calc(" + 100 / block.columns + "% - " + gap + ")";
      card.classList.toggle("wlo-short", room < 31);
      card.classList.toggle("wlo-tall", room >= 36);
    }
  }
  const now = ticks.createDiv({ cls: "wlo-now", attr: { "aria-hidden": "true" } });
  const update = () => {
    const time = /* @__PURE__ */ new Date();
    const minute = time.getHours() * 60 + time.getMinutes();
    now.hidden = !days.includes(dateKey(time)) || minute < first || minute >= last;
    now.style.top = scale.top(minute) + "px";
    if (single) {
      now.setText(clock(minute));
      for (const [time2, tick] of labels2) {
        tick.classList.toggle("wlo-under-now", !now.hidden && Math.abs(scale.top(time2) - scale.top(minute)) < 15);
      }
    }
  };
  update();
  return update;
}

// src/domain/filters.ts
function defaultFilters(list) {
  return { status: list ? "open" : "all", tag: "", query: "", order: "due", dates: "all", field: "any" };
}
function listEntries(entries, f, day) {
  const from = mondayOf(day), until = offsetDay(from, 6);
  const items = entries.filter((e) => {
    const slot = f.field === "any" ? e.slot : e.task.fields.find((field) => field.mark === f.field);
    if (f.field !== "any" && !slot) return false;
    switch (f.dates) {
      case "none":
        return !slot;
      case "today":
        return slot?.day === day;
      case "week":
        return slot && slot.day >= from && slot.day <= until;
      case "month":
        return slot?.day.slice(0, 7) === day.slice(0, 7);
      default:
        return true;
    }
  });
  const bySource = (a, b) => a.path.localeCompare(b.path) || a.line - b.line;
  const key = (e) => f.order === "due" && !e.future ? e.task.fields.find((field) => field.mark === "due") ?? e.slot : e.slot;
  return items.sort((a, b) => {
    if (f.order === "title") return a.task.title.localeCompare(b.task.title);
    if (f.order === "source") return bySource(a.task, b.task);
    const x = key(a), y = key(b);
    return (x?.day ?? "z").localeCompare(y?.day ?? "z") || (x?.minute ?? -1) - (y?.minute ?? -1) || bySource(a.task, b.task);
  });
}

// src/views/filters.ts
var labels = {
  status: ui("\u72B6\u6001", "Status"),
  sort: ui("\u6392\u5E8F", "Sort"),
  tag: ui("\u6807\u7B7E", "Tags"),
  dates: ui("\u65E5\u671F", "Date"),
  field: ui("\u5B57\u6BB5\u7B5B\u9009", "Field"),
  range: ui("\u663E\u793A\u8303\u56F4", "Visible hours"),
  metric: ui("\u70ED\u529B\u56FE", "Heatmap")
};
function searchBox(parent, filters, refresh) {
  const label = ui("\u641C\u7D22\u4EFB\u52A1", "Search tasks");
  const input = parent.createEl("input", { attr: { type: "search", placeholder: label + "...", "aria-label": label } });
  input.value = filters.query;
  input.addEventListener("input", () => {
    filters.query = input.value;
    refresh();
  });
  return input;
}
function showPanel(root, anchor, section, o) {
  const { filters: f } = o;
  const old = root.querySelector(".wlo-filters");
  const same = anchor.getAttribute("aria-expanded") === "true";
  old?.remove();
  root.querySelectorAll('[aria-expanded="true"]').forEach((el) => el.setAttribute("aria-expanded", "false"));
  if (same) return;
  const panel = root.createDiv({ cls: "wlo-filters", attr: { role: "dialog", "aria-label": labels[section] } });
  const area = root.getBoundingClientRect(), rect = anchor.getBoundingClientRect();
  panel.style.top = rect.bottom - area.top + 4 + "px";
  panel.style.left = Math.max(4, Math.min(rect.left - area.left, area.width - panel.offsetWidth - 4)) + "px";
  anchor.setAttribute("aria-expanded", "true");
  const close = () => {
    panel.remove();
    anchor.setAttribute("aria-expanded", "false");
  };
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      close();
      anchor.focus();
      e.preventDefault();
    }
  });
  const top = panel.createDiv({ cls: "wlo-panel-title" });
  const tabs = ["status", "sort", "tag", "metric"].includes(section);
  top.createEl("strong", { text: tabs ? ui("\u7B5B\u9009\u4E0E\u6392\u5E8F", "Filter and sort") : labels[section] });
  if (tabs) actionButton(top, ui("\u91CD\u7F6E", "Reset"), ui("\u91CD\u7F6E", "Reset"), () => {
    Object.assign(f, defaultFilters(o.list));
    if (o.year) o.metricChange("scheduled");
    const search = root.querySelector(".wlo-sidebar-search input");
    if (search) search.value = "";
    o.change();
    close();
  });
  actionButton(top, "", ui("\u5173\u95ED", "Close"), close, "x");
  if (section === "range") {
    const field = (text, start2, end2, value) => {
      const row = panel.createEl("label", { text });
      const select = row.createEl("select");
      for (let m = start2; m <= end2; m += 15) select.createEl("option", { text: clock(m), attr: { value: String(m) } });
      select.value = String(value);
      return select;
    };
    const start = field(ui("\u5F00\u59CB\u65F6\u95F4", "From"), 0, 1425, o.range.first);
    const end = field(ui("\u7ED3\u675F\u65F6\u95F4", "To"), 15, 1440, o.range.last);
    const error = panel.createDiv({ cls: "wlo-error" });
    actionButton(panel, ui("\u786E\u5B9A", "Apply"), ui("\u786E\u5B9A", "Apply"), () => {
      const range = { first: +start.value, last: +end.value };
      if (range.first >= range.last) {
        error.setText(ui("\u7ED3\u675F\u65F6\u95F4\u5E94\u665A\u4E8E\u5F00\u59CB\u65F6\u95F4", "Choose a later end time"));
        return;
      }
      o.setRange(range);
      close();
    });
    return;
  }
  const strip = panel.createDiv({ cls: "wlo-filter-tabs" });
  const body = panel.createDiv({ cls: "wlo-options" });
  const draw = (kind) => {
    body.empty();
    for (const tab of strip.querySelectorAll("button")) tab.setAttribute("aria-pressed", String(tab.dataset.section === kind));
    function options(choices, selected, choose) {
      for (const [key, text, icon] of choices) {
        const btn = actionButton(body, text, text, () => {
          choose(key);
          o.change();
          draw(kind);
        }, icon ?? "circle");
        btn.dataset.value = key;
        btn.setAttribute("aria-pressed", String(key === selected));
      }
    }
    if (kind === "status") {
      options([
        ["all", ui("\u5168\u90E8\u72B6\u6001", "All"), "list"],
        ["open", ui("\u5F85\u529E", "Open")],
        ["done", ui("\u5DF2\u5B8C\u6210", "Completed"), "check-circle"],
        ["!", ui("\u91CD\u8981", "Important")],
        ["/", ui("\u8FDB\u884C\u4E2D", "In progress")],
        ["?", ui("\u6709\u7591\u95EE", "Question")],
        [">", ui("\u5DF2\u5F00\u59CB", "Started")]
      ], f.status, (v) => f.status = v);
    } else if (kind === "tag") {
      searchBox(body, f, o.change);
      options([["", ui("\u5168\u90E8\u6807\u7B7E", "All tags"), "tags"], ...o.tags.map((t) => [t, "#" + t, "tag"])], f.tag, (v) => f.tag = v);
    } else if (kind === "sort") {
      options([["due", ui("\u622A\u6B62\u65F6\u95F4", "Due")], ["start", ui("\u5F00\u59CB\u65F6\u95F4", "Start")], ["title", ui("\u4EFB\u52A1\u540D\u79F0", "Title")], ["source", ui("\u6587\u4EF6\u4F4D\u7F6E", "Source")]], f.order, (v) => f.order = v);
    } else if (kind === "dates") {
      options([["all", ui("\u5168\u90E8\u65E5\u671F", "All dates")], ["today", ui("\u4ECA\u5929", "Today")], ["week", ui("\u672C\u5468", "This week")], ["month", ui("\u672C\u6708", "This month")], ["none", ui("\u65E0\u65E5\u671F", "Undated")]], f.dates, (v) => f.dates = v);
    } else if (kind === "field") {
      options([["any", ui("\u5168\u90E8\u5B57\u6BB5", "Any date")], ["due", ui("\u622A\u6B62", "Due")], ["start", ui("\u5F00\u59CB", "Start")], ["scheduled", ui("\u8BA1\u5212", "Scheduled")], ["completion", ui("\u5B8C\u6210", "Completed")]], f.field, (v) => f.field = v);
    } else {
      options([["scheduled", ui("\u5B89\u6392\u65E5\u671F", "Scheduled")], ["completed", ui("\u5B8C\u6210\u65E5\u671F", "Completed")]], o.metric, (v) => {
        o.metric = v;
        o.metricChange(v);
      });
    }
  };
  if (tabs) {
    for (const [key, icon] of [["status", "check-circle"], ["sort", "arrow-up-down"], ["tag", "tag"], ["metric", "calendar"]]) {
      if (key === "metric" && !o.year) continue;
      actionButton(strip, labels[key], labels[key], () => draw(key), icon).dataset.section = key;
    }
  } else strip.remove();
  draw(section);
}

// src/views/journal.ts
var import_obsidian6 = require("obsidian");
var Journal = class extends import_obsidian6.Component {
  rendered;
  revision = 0;
  clear() {
    this.revision++;
    if (this.rendered) this.removeChild(this.rendered);
    this.rendered = void 0;
  }
  async paint(parent, app, day, folder) {
    this.clear();
    const revision = this.revision;
    const file = app.vault.getAbstractFileByPath((folder ? folder + "/" : "") + day + ".md");
    const heading = parent.createDiv({ cls: "wlo-journal-title", text: ui("\u65E5\u8BB0", "Journal") });
    const edit = actionButton(heading, "", ui("\u7F16\u8F91\u65E5\u8BB0", "Edit journal"), () => {
      if (file instanceof import_obsidian6.TFile) void app.workspace.getLeaf("tab").openFile(file, { state: { mode: "source" } });
    }, "edit-3");
    edit.disabled = !(file instanceof import_obsidian6.TFile);
    const content = parent.createDiv({ cls: "wlo-journal-text" });
    if (!(file instanceof import_obsidian6.TFile)) {
      content.setText(ui("\u672A\u627E\u5230 Daily Note", "Daily Note not found"));
      return;
    }
    try {
      const text = await app.vault.cachedRead(file);
      if (revision !== this.revision || !content.isConnected) return;
      this.rendered = this.addChild(new import_obsidian6.Component());
      await import_obsidian6.MarkdownRenderer.render(app, text, content, file.path, this.rendered);
    } catch {
      content.setText(ui("\u65E5\u8BB0\u65E0\u6CD5\u663E\u793A", "Cannot display the daily note"));
    }
  }
};

// src/views/calendar-view.ts
var mainViewType = "wunderland-original-week";
var sidebarViewType = "wunderland-original-day";
var modes = [
  ["day", ui("\u65E5", "Day"), "sun"],
  ["week", ui("\u5468", "Week"), "layout"],
  ["month", ui("\u6708", "Month"), "grid"],
  ["year", ui("\u5E74", "Year"), "map"],
  ["tasks", ui("\u4EFB\u52A1", "Tasks"), "list-checks"]
];
var CalendarView = class extends import_obsidian7.ItemView {
  constructor(leaf, host, sidebar) {
    super(leaf);
    this.host = host;
    this.sidebar = sidebar;
    this.mode = sidebar ? "day" : "week";
  }
  host;
  sidebar;
  mode;
  focus = dateKey(/* @__PURE__ */ new Date());
  calendarFilters = defaultFilters(false);
  taskFilters = defaultFilters(true);
  heat = "scheduled";
  agenda = false;
  initialized = false;
  grid;
  root;
  updateClock;
  interaction;
  journal = this.addChild(new Journal());
  getViewType() {
    return this.sidebar ? sidebarViewType : mainViewType;
  }
  getDisplayText() {
    return this.sidebar ? ui("\u65F6\u95F4\u7EBF", "Timeline") : "Wunderland Calendar";
  }
  getIcon() {
    return "calendar-days";
  }
  getState() {
    return { mode: this.mode, focus: this.focus, agenda: this.agenda };
  }
  get list() {
    return this.mode === "tasks" || this.agenda;
  }
  get filters() {
    return this.list ? this.taskFilters : this.calendarFilters;
  }
  get rangeKey() {
    return this.sidebar ? "sidebar" : this.mode === "day" ? "day" : "week";
  }
  get range() {
    const prefs = this.host.preferences();
    return prefs.windows[this.rangeKey] ?? { first: prefs.startHour * 60, last: 1440 };
  }
  async setState(state, result) {
    if (!this.sidebar && state.mode && modes.some(([mode]) => mode === state.mode)) this.mode = state.mode;
    if (state.focus && validDay(state.focus)) this.focus = state.focus;
    this.agenda = this.sidebar && state.agenda === true;
    await super.setState(state, result);
    this.paint();
  }
  select(mode, day) {
    if (!this.sidebar) this.mode = mode;
    if (day) this.focus = day;
    this.grid = void 0;
    this.paint();
    this.app.workspace.requestSaveLayout();
  }
  async onOpen() {
    this.contentEl.setText(ui("\u6B63\u5728\u8BFB\u53D6\u4EFB\u52A1\u2026", "Reading Markdown tasks\u2026"));
    await this.host.ready();
    if (!this.contentEl.isConnected) return;
    this.initialized = true;
    this.paint();
    this.registerDomEvent(this.contentEl.ownerDocument, "pointerdown", (event) => {
      if (!this.root?.querySelector(".wlo-filters")) return;
      const target = event.target;
      if (!this.root.contains(target) || !target.closest(".wlo-filters, [aria-expanded]")) this.closePanel();
    });
    this.registerDomEvent(this.contentEl.ownerDocument, "keydown", (event) => {
      if (event.key === "Escape" && this.root?.querySelector(".wlo-filters")) this.closePanel();
    });
    let today = dateKey(/* @__PURE__ */ new Date());
    this.registerInterval(window.setInterval(() => {
      const day = dateKey(/* @__PURE__ */ new Date());
      if (today !== day) {
        if (this.focus === today) this.focus = day;
        today = day;
        this.paint();
      } else this.updateClock?.();
    }, 3e4));
  }
  async onClose() {
    this.initialized = false;
    this.interaction?.abort();
    this.journal.clear();
    this.updateClock = void 0;
    this.grid = this.root = void 0;
  }
  paint() {
    if (!this.initialized) return;
    const scroll = this.grid?.scrollTop ?? 0;
    const left = this.grid?.scrollLeft ?? 0;
    const timelineScroll = this.grid?.querySelector(".wlo-day-timeline")?.scrollTop ?? 0;
    const journalScroll = this.grid?.querySelector(".wlo-journal")?.scrollTop ?? 0;
    const active = this.contentEl.ownerDocument.activeElement;
    const search = active instanceof HTMLInputElement && this.contentEl.contains(active) && active.type === "search" ? [active.selectionStart, active.selectionEnd] : void 0;
    this.contentEl.empty();
    const root = this.root = this.contentEl.createDiv({ cls: "wlo-root wlo-" + (this.agenda ? "tasks" : this.mode) });
    root.classList.toggle("wlo-sidebar", this.sidebar);
    const bar = root.createDiv({ cls: "wlo-toolbar" });
    if (this.sidebar) this.paintSidebar(bar);
    else this.paintTabs(bar);
    this.grid = root.createDiv({ cls: "wlo-scroll", attr: { "data-view": this.mode } });
    this.paintBody(false, timelineScroll, journalScroll);
    this.grid.scrollTop = scroll;
    this.grid.scrollLeft = left;
    if (search) {
      if (!this.agenda) {
        const toggle = bar.querySelector(".wlo-filter-toggle");
        if (toggle) this.popup(toggle, "tag");
      }
      const input = root.querySelector("input[type=search]");
      input?.focus();
      input?.setSelectionRange(...search);
    }
  }
  closePanel() {
    this.root?.querySelector(".wlo-filters")?.remove();
    this.root?.querySelectorAll('[aria-expanded="true"]').forEach((el) => el.setAttribute("aria-expanded", "false"));
  }
  popup(anchor, section) {
    if (!this.root) return;
    showPanel(this.root, anchor, section, {
      filters: this.filters,
      sidebar: this.sidebar,
      list: this.list,
      year: this.mode === "year",
      tags: [...new Set(this.host.tasks().flatMap((t) => t.tags))].sort((a, b) => a.localeCompare(b)),
      metric: this.heat,
      range: this.range,
      change: () => this.paintBody(true),
      metricChange: (value) => this.heat = value,
      setRange: (value) => this.host.setRange(this.rangeKey, value)
    });
  }
  panelButton(parent, icon, name, section, text = "") {
    const button = actionButton(parent, text, name, () => this.popup(button, section), icon);
    button.setAttribute("aria-expanded", "false");
    if (section === "status") button.classList.add("wlo-filter-toggle");
  }
  settingsButton(parent) {
    if (this.mode === "day" || this.mode === "week") {
      const label = this.sidebar ? ui("\u65F6\u95F4\u7EBF", "Timeline") : this.mode === "day" ? ui("\u65E5\u89C6\u56FE", "Day") : ui("\u5468\u89C6\u56FE", "Week");
      const range = this.range;
      this.panelButton(parent, "settings", label + ui("\u663E\u793A\u8303\u56F4", " range") + " \xB7 " + clock(range.first) + "\u2013" + clock(range.last), "range");
    } else actionButton(parent, "", ui("\u63D2\u4EF6\u8BBE\u7F6E", "Plugin settings"), () => this.host.settings(), "settings");
  }
  paintTabs(bar) {
    const tabs = bar.createDiv({ cls: "wlo-tabs", attr: { role: "group", "aria-label": ui("\u89C6\u56FE", "Calendar views") } });
    for (const [mode, name, icon] of modes) {
      const button = actionButton(tabs, name, name + ui("\u89C6\u56FE", " view"), () => {
        this.select(mode);
        this.contentEl.querySelector('[data-mode="' + mode + '"]')?.focus({ preventScroll: true });
      }, icon);
      button.dataset.mode = mode;
      button.setAttribute("aria-pressed", String(mode === this.mode));
    }
    const days = this.mode === "week" ? daysForMode(this.focus, this.mode) : [];
    bar.createEl("h2", { text: periodTitle(this.mode, this.focus, days) });
    const actions = bar.createDiv({ cls: "wlo-actions" });
    this.panelButton(actions, "filter", ui("\u7B5B\u9009", "Filter"), "status", ui("\u7B5B\u9009", "Filter"));
    if (this.list) {
      this.panelButton(actions, "calendar-clock", ui("\u5B57\u6BB5\u7B5B\u9009", "Field"), "field");
      this.panelButton(actions, "calendar-range", ui("\u65E5\u671F", "Date"), "dates");
    } else this.paintNavigation(actions);
    actionButton(actions, "", ui("\u521B\u5EFA\u65B0\u4EFB\u52A1", "Create task"), () => this.host.create({ day: this.focus, minute: null }), "plus");
    this.settingsButton(actions);
  }
  paintSidebar(bar) {
    const tabs = bar.createDiv({ cls: "wlo-tabs", attr: { role: "group", "aria-label": ui("\u65E5\u7A0B", "Daily views") } });
    for (const agenda of [false, true]) {
      const name = agenda ? ui("\u4EFB\u52A1\u5217\u8868", "Tasks") : ui("\u65F6\u95F4\u7EBF", "Timeline");
      const button = actionButton(tabs, name, name, () => {
        this.agenda = agenda;
        this.select("day");
      }, agenda ? "list" : "clock");
      button.setAttribute("aria-pressed", String(agenda === this.agenda));
    }
    if (this.agenda) {
      const search = bar.createDiv({ cls: "wlo-sidebar-search" });
      searchBox(search, this.filters, () => this.paintBody(true));
      const buttons = search.createDiv();
      this.panelButton(buttons, "filter", ui("\u72B6\u6001\u7B5B\u9009", "Status"), "status");
      this.panelButton(buttons, "tags", ui("\u6807\u7B7E\u7B5B\u9009", "Tags"), "tag");
      this.panelButton(buttons, "arrow-up-down", ui("\u6392\u5E8F", "Sort"), "sort");
      this.panelButton(buttons, "calendar", ui("\u65E5\u671F\u7B5B\u9009", "Date"), "dates");
    } else {
      this.settingsButton(tabs);
      const row = bar.createDiv({ cls: "wlo-day-heading" });
      row.createEl("h2").createEl("time", { text: shortDate.format(asLocalDate(this.focus)), attr: { datetime: this.focus } });
      this.paintNavigation(row);
    }
  }
  paintNavigation(parent) {
    const nav = parent.createDiv({ cls: "wlo-nav" });
    const move = (delta) => {
      this.focus = delta ? moveFocus(this.focus, this.mode, delta) : dateKey(/* @__PURE__ */ new Date());
      this.paint();
      this.app.workspace.requestSaveLayout();
      this.contentEl.querySelectorAll(".wlo-nav button")[delta + 1]?.focus({ preventScroll: true });
    };
    actionButton(nav, "", ui("\u4E0A\u4E00\u4E2A", "Previous period"), () => move(-1), "chevron-left");
    const today = actionButton(nav, this.sidebar ? ui("\u4ECA\u5929", "Today") : ui("\u4ECA", "Today"), ui("\u56DE\u5230\u4ECA\u5929", "Go to today"), () => move(0));
    today.disabled = this.sidebar && this.focus === dateKey(/* @__PURE__ */ new Date());
    actionButton(nav, "", ui("\u4E0B\u4E00\u4E2A", "Next period"), () => move(1), "chevron-right");
  }
  paintBody(resetScroll = false, timelineScroll = 0, journalScroll = 0) {
    if (!this.grid) return;
    const scroll = resetScroll ? 0 : this.grid.scrollTop;
    this.updateClock = void 0;
    this.journal.clear();
    this.interaction?.abort();
    this.grid.empty();
    const f = this.filters;
    const tasks = filterTasks(this.host.tasks(), f.tag, f.status, f.query);
    const days = this.list ? [] : daysForMode(this.focus, this.mode);
    const cards = this.host.cards();
    const raw = this.mode === "year" && this.heat === "completed" ? [] : calendarEntries(tasks, days);
    const entries = this.list || f.order !== "due" ? listEntries(raw, f, dateKey(/* @__PURE__ */ new Date())) : raw;
    const openDay = (day) => this.select("day", day);
    const create = (day, minute, end) => this.host.create({ day, minute }, end);
    if (this.mode === "month") {
      paintMonth(this.grid, this.focus, days, entries, cards, openDay, (day) => create(day, null));
    } else if (this.mode === "year") {
      const counts = this.heat === "completed" ? completedTasksByDay(tasks) : new Map([...groupByDay(entries)].map(([day, group]) => [day, group.length]));
      paintYear(this.grid, this.focus, counts, openDay, (month) => this.select("month", month));
    } else if (this.list) {
      paintTaskList(this.grid, entries, cards, this.sidebar);
    } else {
      const split = !this.sidebar && this.mode === "day";
      const timeline = split ? this.grid.createDiv({ cls: "wlo-day-timeline" }) : this.grid;
      this.interaction = new AbortController();
      this.updateClock = paintTimeline(timeline, days, entries, this.range, cards, create, this.sidebar, openDay, this.interaction.signal);
      if (split) {
        timeline.scrollTop = timelineScroll;
        const journal = this.grid.createDiv({ cls: "wlo-journal" });
        void this.journal.paint(journal, this.app, this.focus, this.host.preferences().journalFolder).then(() => {
          if (journal.isConnected) journal.scrollTop = journalScroll;
        });
      }
    }
    this.grid.scrollTop = scroll;
  }
};

// src/main.ts
var WunderlandCalendar = class extends import_obsidian8.Plugin {
  store;
  preferences;
  dragged;
  async onload() {
    this.preferences = readPreferences(await this.loadData());
    this.store = new TaskStore(this.app.vault, () => this.refreshViews());
    const save = async (preferences) => {
      this.preferences = readPreferences(preferences);
      await this.saveData(this.preferences);
      this.refreshViews();
    };
    const settings = new CalendarSettings(this.app, this, () => this.preferences, save);
    const host = {
      settings: () => settings.openDialog(),
      setRange: (key, range) => void save({ ...this.preferences, windows: { ...this.preferences.windows, [key]: range } }),
      ready: () => this.store.ready(),
      tasks: () => this.store.tasks,
      preferences: () => this.preferences,
      create: (slot, end) => this.newTask(slot, end),
      cards: () => this.cardActions()
    };
    this.registerView(mainViewType, (leaf) => new CalendarView(leaf, host, false));
    this.registerView(sidebarViewType, (leaf) => new CalendarView(leaf, host, true));
    this.addRibbonIcon("calendar-days", this.manifest.name, () => {
      void this.open("week");
    });
    this.addCommand({ id: "open-week", name: "Open weekly timeline", callback: () => {
      void this.open("week");
    } });
    this.addCommand({ id: "open-day", name: "Open daily sidebar", callback: () => {
      void this.open("day", true);
    } });
    this.addCommand({ id: "open-month", name: "Open month view", callback: () => {
      void this.open("month");
    } });
    this.addCommand({ id: "open-year", name: "Open year heatmap", callback: () => {
      void this.open("year");
    } });
    this.addCommand({ id: "open-tasks", name: "Open task list", callback: () => {
      void this.open("tasks");
    } });
    this.addCommand({ id: "new-task", name: "Create task", callback: () => this.newTask() });
    this.addCommand({ id: "refresh-tasks", name: "Refresh tasks", callback: () => {
      void this.store.scan();
    } });
    this.addSettingTab(settings);
    const vault = this.app.vault;
    this.registerEvent(vault.on("modify", (file) => {
      if (file instanceof import_obsidian8.TFile) void this.store.record(file);
    }));
    this.registerEvent(vault.on("create", (file) => {
      if (file instanceof import_obsidian8.TFile) void this.store.record(file);
    }));
    this.registerEvent(vault.on("delete", (file) => this.store.remove(file.path)));
    this.registerEvent(vault.on("rename", (file, previousPath) => {
      this.store.remove(previousPath);
      if (file instanceof import_obsidian8.TFile) void this.store.record(file);
      else void this.store.scan();
    }));
  }
  onunload() {
    this.store?.stop();
  }
  async open(mode, sidebar = false) {
    const workspace = this.app.workspace;
    const type = sidebar ? sidebarViewType : mainViewType;
    const leaf = workspace.getLeavesOfType(type)[0] ?? (sidebar ? workspace.getRightLeaf(false) : workspace.getLeaf("tab"));
    if (!leaf) return;
    if (leaf.view instanceof CalendarView && leaf.view.getViewType() === type) leaf.view.select(mode);
    else await leaf.setViewState({ type, active: true, state: { mode } });
    await workspace.revealLeaf(leaf);
  }
  refreshViews() {
    for (const type of [mainViewType, sidebarViewType]) {
      for (const { view } of this.app.workspace.getLeavesOfType(type)) {
        if (view instanceof CalendarView) view.paint();
      }
    }
  }
  cardActions() {
    const move = (task, slot) => {
      void this.handle(() => this.store.update(task, (markdown) => replaceTaskSchedule(markdown, task, slot)));
    };
    return {
      move,
      resize: (task, start, end) => {
        void this.handle(() => this.store.update(task, (markdown) => resizeTask(markdown, task, start, end)));
      },
      edit: (task) => this.editTask(task),
      open: (task) => {
        void this.handle(() => this.openNote(task));
      },
      done: (task) => {
        void this.handle(() => this.store.update(task, (markdown) => setTaskDone(markdown, task, !task.done, dateKey(/* @__PURE__ */ new Date()))));
      },
      startDrag: (task) => {
        this.dragged = task;
      },
      endDrag: () => {
        this.dragged = void 0;
      },
      drop: (slot) => {
        const task = this.dragged;
        this.dragged = void 0;
        if (task) move(task, slot);
      },
      colors: this.preferences.tagColors
    };
  }
  async handle(action) {
    try {
      await action();
    } catch (error) {
      new import_obsidian8.Notice(error instanceof Error ? error.message : "Wunderland Calendar could not save this task.");
      this.refreshViews();
    }
  }
  newTask(slot, end) {
    const file = this.app.workspace.getActiveFile();
    const path = file?.extension === "md" ? file.path : this.preferences.taskNote;
    new TaskEditor(this.app, void 0, { path, slot, end, body: "" }, (draft) => this.store.create(draft.path, draft.body, draft.slot), this.preferences.tagColors).open();
  }
  editTask(task) {
    new TaskEditor(
      this.app,
      task,
      { path: task.path, body: task.body, slot: task.slot ?? void 0 },
      (draft) => this.store.update(task, (markdown) => editTaskBody(markdown, task, draft.body, draft.slot)),
      this.preferences.tagColors
    ).open();
  }
  async openNote(task) {
    const file = this.app.vault.getAbstractFileByPath(task.path);
    if (!(file instanceof import_obsidian8.TFile)) return;
    const workspace = this.app.workspace;
    const existing = workspace.getLeavesOfType("markdown").find((leaf2) => leaf2.view instanceof import_obsidian8.MarkdownView && leaf2.view.file === file);
    const leaf = existing ?? workspace.getLeaf("tab");
    await leaf.openFile(file, { active: true, eState: { line: task.line } });
    await workspace.revealLeaf(leaf);
    if (leaf.view instanceof import_obsidian8.MarkdownView && leaf.view.getMode() === "source") {
      const pos = { line: task.line, ch: 0 };
      leaf.view.editor.setCursor(pos);
      leaf.view.editor.scrollIntoView({ from: pos, to: pos }, true);
    }
  }
};
