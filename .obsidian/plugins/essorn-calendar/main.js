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
  default: () => EssorNCalendar
});
module.exports = __toCommonJS(main_exports);
var import_obsidian10 = require("obsidian");

// src/labels.ts
var import_obsidian = require("obsidian");
var language = (0, import_obsidian.getLanguage)();
var chinese = language.startsWith("zh");
var t = (english, simplified) => chinese ? simplified : english;
var commandKey = import_obsidian.Platform.isMacOS ? "Command" : "Ctrl";
var timelineOpenKey = import_obsidian.Platform.isMacOS ? "Command" : "Alt";

// src/time.ts
var DAY_MINUTES = 24 * 60;
var STEP = 15;
var ISO_WEEK = { firstDay: 1, januaryDay: 4 };
var pad = (value) => String(value).padStart(2, "0");
function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function calendarDate(day) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12);
}
function plusDays(day, offset) {
  const result = calendarDate(day);
  result.setDate(result.getDate() + offset);
  return dateKey(result);
}
function shiftMonth(day, offset) {
  const date = calendarDate(day);
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  return dateKey(date);
}
function weekStart(day, rule) {
  return plusDays(day, -((calendarDate(day).getDay() - rule.firstDay + 7) % 7));
}
function weekDate(year, number, rule) {
  return plusDays(weekStart(plusDays(`${year}-01-01`, rule.januaryDay - 1), rule), (number - 1) * 7);
}
function weekInfo(day, rule) {
  const start = weekStart(day, rule);
  let year = calendarDate(day).getFullYear();
  if (start < weekDate(year, 1, rule)) year--;
  else if (start >= weekDate(year + 1, 1, rule)) year++;
  const serial = (key) => Date.parse(`${key}T00:00:00Z`) / 864e5;
  return { year, number: 1 + (serial(start) - serial(weekDate(year, 1, rule))) / 7 };
}
function calendarWeeks(month, rule = ISO_WEEK) {
  const first = weekStart(shiftMonth(month, 0), rule);
  return Array.from({ length: 6 }, (_, week) => {
    const days = Array.from({ length: 7 }, (_2, weekday) => plusDays(first, week * 7 + weekday));
    return { number: weekInfo(days[0], rule).number, days };
  });
}
function parseTime(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute >= 60 || hour > 24 || hour === 24 && minute !== 0) return null;
  return hour * 60 + minute;
}
function clock(minute) {
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}
function parseStamp(value) {
  const match = /^(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d))?$/.exec(value.trim());
  if (!match || dateKey(calendarDate(match[1])) !== match[1]) return null;
  const minute = match[2] ? parseTime(match[2]) : null;
  if (match[2] && minute === null) return null;
  return { date: match[1], minute };
}
function writeStamp(stamp) {
  return stamp.minute === null ? stamp.date : `${stamp.date} ${clock(stamp.minute)}`;
}
function compareStamp(a, b) {
  const normalize = (value) => value.minute === DAY_MINUTES ? `${plusDays(value.date, 1)} 00:00` : `${value.date} ${clock(value.minute ?? 0)}`;
  return normalize(a).localeCompare(normalize(b));
}
function snap(value) {
  return Math.round(value / STEP) * STEP;
}
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// src/settings.ts
function normalizeTaskPrefix(value) {
  return typeof value === "string" && !/[\r\n]/.test(value) ? value.trim() : "";
}
var weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function normalizeMonthSettings(value) {
  if (!value || typeof value !== "object") return;
  const raw = value;
  const settings = {};
  if (typeof raw.wordsPerDot === "number" && Number.isFinite(raw.wordsPerDot) && raw.wordsPerDot >= 0) {
    settings.wordsPerDot = raw.wordsPerDot;
  }
  if (raw.weekStart === "locale" || weekdays.some((day) => day === raw.weekStart)) settings.weekStart = raw.weekStart;
  if (typeof raw.locale === "string" && raw.locale.trim()) {
    const locale = raw.locale.trim().toLowerCase();
    if (locale === "system-default") settings.locale = locale;
    else {
      try {
        settings.locale = Intl.getCanonicalLocales(locale)[0]?.toLowerCase();
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    }
  }
  return Object.values(settings).some((value2) => value2 !== void 0) ? settings : void 0;
}
function normalizeWeeklyNotes(value) {
  if (!value || typeof value !== "object") return;
  const settings = value;
  return {
    folder: typeof settings.folder === "string" ? settings.folder.trim() : "",
    format: typeof settings.format === "string" && settings.format.trim() || "GGGG-[W]WW",
    template: typeof settings.template === "string" ? settings.template.trim() : "",
    showWeeks: settings.showWeeks !== false
  };
}
var labelPresets = [
  ["\u4F1A\u8BAE", "meeting", "#8867B1", "#B29ADE"],
  ["\u4EFB\u52A1", "task", "#557FBA", "#83A8DF"],
  ["\u5B66\u4E60", "study", "#3A9185", "#66B9AA"],
  ["\u65E5\u5E38", "daily", "#B46A8A", "#CF91AA"]
];
function defaultLabels(chinese2) {
  return labelPresets.map(([zh, en, color]) => ({ name: chinese2 ? zh : en, color }));
}
var tagName = /^[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*$/u;
var labelColor = /^#[a-f\d]{6}$/i;
function normalizeLabels(value) {
  if (!Array.isArray(value)) return;
  const labels = /* @__PURE__ */ new Map();
  const entries = value;
  for (const entry of entries) {
    if (!entry || typeof entry !== "object" || !("name" in entry) || typeof entry.name !== "string" || !("color" in entry) || typeof entry.color !== "string") return;
    const name = entry.name.trim().replace(/^#/, "");
    const color = entry.color.trim().toUpperCase();
    if (!tagName.test(name) || !labelColor.test(color)) return;
    if (!labels.has(name.toLowerCase())) labels.set(name.toLowerCase(), { name, color });
  }
  return [...labels.values()];
}
var formatLabels = (labels) => labels.map(({ name, color }) => `#${name} ${color}`).join("\n");
function parseLabelText(text) {
  const entries = text.trim().split(/\r?\n/u).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [name, color, ...rest] = line.split(/\s+/u);
    return rest.length ? null : { name, color };
  });
  return normalizeLabels(entries);
}
function findLabel(tags, labels) {
  for (const raw of tags) {
    const tag = raw.toLowerCase();
    const exact = labels.find(({ name }) => name.toLowerCase() === tag);
    if (exact) return exact;
    const preset = labelPresets.find(([zh, en]) => tag === zh || tag === en);
    const alias = preset && labels.find(({ name, color }) => color === preset[2] && (name === preset[0] || name === preset[1]));
    if (alias) return alias;
  }
}
function applyLabelColor(element, label) {
  element.style.setProperty("--ecn-label-light", label.color);
  const preset = labelPresets.find(([, , color]) => color === label.color);
  element.style.setProperty("--ecn-label-dark", preset?.[3] ?? `color-mix(in srgb, ${label.color} 70%, white)`);
}
var allDay = { start: 0, end: DAY_MINUTES };
var defaultRange = { start: 510, end: 1320 };
var defaults = { range: defaultRange, usual: defaultRange, heading: "" };
function saneRange(value) {
  if (!value || typeof value.start !== "number" || typeof value.end !== "number" || !Number.isInteger(value.start) || !Number.isInteger(value.end) || value.start < 0 || value.end > DAY_MINUTES || value.end - value.start < 15) return null;
  return { start: value.start, end: value.end };
}
function usualRange(preferred, displayed) {
  return [saneRange(preferred), displayed].find((range) => range !== null && (range.start !== 0 || range.end !== DAY_MINUTES)) ?? defaultRange;
}

// src/store.ts
var import_obsidian2 = require("obsidian");

// src/recurrence.ts
var recurrenceDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var weekdayIndex = (name) => recurrenceDays.findIndex((day) => day.toLowerCase() === name);
function parseRepeatSchedule(rule) {
  const match = /^every\s+(?:(\d+)\s+)?(day|week|month|year)s?(?:\s+on\s+([\w,\s]+?))?(?:\s+(when\s+done))?$/i.exec(rule.trim());
  if (!match) return null;
  const [, count, name, pattern, whenDone] = match;
  const interval = Number(count ?? 1);
  if (!Number.isSafeInteger(interval) || interval < 1 || interval > 365) return null;
  const unit = name.toLowerCase();
  const schedule = { unit, interval, weekdays: [], whenDone: Boolean(whenDone) };
  if (!pattern) return schedule;
  if (unit === "week") {
    const weekdays2 = pattern.toLowerCase().split(/\s*,\s*|\s+and\s+/).map(weekdayIndex);
    if (weekdays2.some((day) => day < 0)) return null;
    schedule.weekdays = [...new Set(weekdays2)].sort((a, b) => a - b);
    return schedule;
  }
  if (unit !== "month") return null;
  if (/^the\s+last$/i.test(pattern)) {
    schedule.monthDay = "last";
  } else {
    const day = Number(/^the\s+(\d{1,2})(?:st|nd|rd|th)?$/i.exec(pattern)?.[1]);
    if (!(day >= 1 && day <= 31)) return null;
    schedule.monthDay = day;
  }
  return schedule;
}
function writeRepeatSchedule({ unit, interval, weekdays: weekdays2, monthDay, whenDone }) {
  const frequency = interval === 1 ? unit : `${interval} ${unit}s`;
  let detail = "";
  if (unit === "week" && weekdays2.length) {
    detail = " on " + recurrenceDays.filter((_, index) => weekdays2.includes(index)).join(", ");
  }
  if (unit === "month" && monthDay) {
    const suffix = typeof monthDay === "number" && (monthDay < 11 || monthDay > 13) ? ["th", "st", "nd", "rd"][monthDay % 10] ?? "th" : "th";
    detail = " on the " + (monthDay === "last" ? monthDay : `${monthDay}${suffix}`);
  }
  return "every " + frequency + detail + (whenDone ? " when done" : "");
}
function addMonths(date, months, monthDay) {
  const value = calendarDate(date);
  const wanted = monthDay ?? value.getDate();
  value.setDate(1);
  value.setMonth(value.getMonth() + months);
  const last = new Date(value.getFullYear(), value.getMonth() + 1, 0, 12).getDate();
  value.setDate(wanted === "last" ? last : Math.min(wanted, last));
  return dateKey(value);
}
function nextOccurrence(rule, planned, completed) {
  const text = rule.toLowerCase().trim();
  const anchor = /\swhen\s+done$/.test(text) ? completed : planned;
  const schedule = parseRepeatSchedule(text);
  const weekday = calendarDate(anchor).getDay();
  if (!schedule) {
    const named = /^every (\w+)(?:\s+when\s+done)?$/.exec(text)?.[1];
    if (!named) return null;
    if (named === "weekday") return plusDays(anchor, weekday === 5 ? 3 : weekday === 6 ? 2 : 1);
    if (named === "weekend") return plusDays(anchor, weekday === 6 ? 1 : 6 - weekday);
    const target = weekdayIndex(named);
    return target < 0 ? null : plusDays(anchor, (target - weekday + 6) % 7 + 1);
  }
  const { unit, interval, weekdays: weekdays2, monthDay } = schedule;
  if (unit === "week" && weekdays2.length) {
    const next = weekdays2.find((day) => interval === 1 ? day > weekday : day >= weekday);
    const skippedWeeks = interval === 1 ? 0 : interval;
    const offset = next === void 0 ? 7 - weekday + weekdays2[0] : next - weekday;
    return plusDays(anchor, skippedWeeks * 7 + offset);
  }
  if (unit === "day" || unit === "week") return plusDays(anchor, interval * (unit === "week" ? 7 : 1));
  return addMonths(anchor, interval * (unit === "year" ? 12 : 1), monthDay);
}
function daysBetween(from, to) {
  const utc = (date) => {
    const [year, month, day] = date.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((utc(to) - utc(from)) / 864e5);
}

// src/markdown.ts
var fields = {
  created: "\u2795",
  start: "\u{1F6EB}",
  scheduled: "\u23F3",
  due: "\u{1F4C5}",
  completion: "\u2705",
  cancelled: "\u274C",
  repeat: "\u{1F501}",
  highest: "\u{1F53A}",
  high: "\u23EB",
  medium: "\u{1F53C}",
  low: "\u{1F53D}",
  lowest: "\u23EC",
  id: "\u{1F194}",
  dependsOn: "\u26D4",
  onCompletion: "\u{1F3C1}"
};
var completionFields = { completion: "completion", cancelled: "cancelled" };
var markerToField = new Map(Object.entries(fields).map(([key, value]) => [value, key]));
var dateValue = /^(\d{4}-\d\d-\d\d(?:[ T]\d\d:\d\d)?)(?=\s|$)/;
var dateFields = /* @__PURE__ */ new Set(["created", "start", "scheduled", "due", "completion", "cancelled"]);
var linePrefix = /^([\t >]*(?:[-+*]|\d+[.)])[\t ]+\[)([^\]\r\n])(\][\t ]+)(.*)$/u;
var taskTag = /(^|\s)#([\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*)(?=\s|$)/gu;
var taskComment = /%%(?:[^%\r\n]|%(?!%))*%%/gu;
var taskCommentParts = new RegExp(`(${taskComment.source})`, "u");
var taskTail = new RegExp(String.raw`(?:[\t ]+(?:\^[\w-]+|${taskComment.source}))+[\t ]*$`, "u");
var inlinePriority = /\[priority::[^\]]+\]/gi;
var visibleAnnotationFields = /* @__PURE__ */ new Set(["id", "dependsOn", "onCompletion"]);
function isField(name) {
  return Object.hasOwn(fields, name);
}
function fieldValue(task, field) {
  return task.tokens.find((token) => token.field === field)?.value ?? "";
}
function taskTags(input, hiddenPrefix) {
  const text = typeof input === "string" ? input : [withoutTaskPrefix(input.title, hiddenPrefix), ...input.tokens.map(({ suffix }) => suffix)].join(" ");
  return [...new Set([...withoutTaskComments(text).matchAll(taskTag)].map((tag) => tag[2]))];
}
function withoutTaskComments(text) {
  return text.replace(taskComment, " ");
}
function taskMetadata(task) {
  const properties = [];
  for (const [, key, value] of task.raw.matchAll(/%%\[([^:\]\r\n]+)::([^\]\r\n]*)\]%%/gu)) {
    const label = key.trim();
    if (label) properties.push([label, value.trim()]);
  }
  return properties;
}
function withoutTaskTags(title) {
  return removeMatchingTags(title, () => true).trim();
}
function withoutTaskPrefix(title, marker) {
  return marker && title.startsWith(marker) ? title.slice(marker.length).trimStart() : title;
}
function projectDescription(task, hiddenPrefix, titleOnly = false) {
  const { raw } = task;
  const body = task.prefix.length + task.status.length + task.gap.length;
  const visible = new Uint8Array(raw.length);
  const title = withoutTaskPrefix(task.title, hiddenPrefix);
  const titleStart = raw.indexOf(task.title, body);
  const textStart = titleStart + task.title.length - title.length;
  visible.fill(1, textStart, textStart + title.length);
  let cursor = titleStart + task.title.length;
  for (const token of task.tokens) {
    const start = raw.indexOf(token.raw, cursor);
    if (start < 0) continue;
    cursor = start + token.raw.length;
    visible.fill(1, !titleOnly && visibleAnnotationFields.has(token.field) ? start : cursor - token.suffix.length, cursor);
  }
  if (!titleOnly) visible.fill(1, raw.length - task.tail.length);
  for (const pattern of [taskComment, taskTag, inlinePriority]) {
    for (const match of raw.matchAll(pattern)) visible.fill(0, match.index, match.index + match[0].length);
  }
  let text = "";
  const offsets = [];
  for (let index = body; index < raw.length; index++) {
    if (!visible[index] || /\s/u.test(raw[index])) continue;
    const previous = offsets.at(-1);
    if (previous !== void 0 && previous + 1 < index) {
      let space = previous + 1;
      while (space < index && visible[space]) space++;
      offsets.push(space === index ? previous + 1 : -1);
      text += " ";
    }
    offsets.push(index);
    text += raw[index];
  }
  return { text, offsets, textStart };
}
function descriptionPrefix(task, hiddenPrefix) {
  return hiddenPrefix && task.title.startsWith(hiddenPrefix) ? hiddenPrefix : task.title.match(/^🎯(?=\s)/u)?.[0];
}
function editorTaskDescription(task, hiddenPrefix, titleOnly = false) {
  return projectDescription(task, descriptionPrefix(task, hiddenPrefix), titleOnly).text;
}
function replaceEditorDescription(task, text, hiddenPrefix, titleOnly = false) {
  const original = projectDescription(task, descriptionPrefix(task, hiddenPrefix), titleOnly);
  const previous = original.text;
  let start = 0;
  while (start < previous.length && start < text.length && previous[start] === text[start]) start++;
  let end = previous.length;
  let nextEnd = text.length;
  while (end > start && nextEnd > start && previous[end - 1] === text[nextEnd - 1]) {
    end--;
    nextEnd--;
  }
  if (start === end && start === nextEnd) return task;
  const removed = new Set(original.offsets.slice(start, end));
  let before = start - 1;
  while (before >= 0 && original.offsets[before] < 0) before--;
  const current = original.offsets[start] ?? -1;
  const insertion = current >= 0 ? current : before < 0 ? original.textStart : original.offsets[before] + 1;
  let replacement = text.slice(start, nextEnd);
  if (!previous && replacement) {
    if (insertion > 0 && !/\s/u.test(task.raw[insertion - 1])) replacement = " " + replacement;
    if (insertion < task.raw.length && !/\s/u.test(task.raw[insertion])) replacement += " ";
  }
  let raw = "";
  for (let index = 0; index <= task.raw.length; index++) {
    if (index === insertion) raw += replacement;
    if (index < task.raw.length && !removed.has(index)) raw += task.raw[index];
  }
  const revised = parseTask(raw, task.line);
  if (!revised) throw new Error("Could not apply the task description.");
  return revised;
}
function tokenStamp(tokens, field) {
  const token = tokens.find((token2) => token2.field === field);
  return token ? parseStamp(token.value) : null;
}
function parseTask(raw, line) {
  const match = linePrefix.exec(raw);
  if (!match) return null;
  const [, prefix, status, gap, body] = match;
  const tailMatch = taskTail.exec(body);
  const tail = tailMatch?.[0] ?? "";
  const core = tail ? body.slice(0, -tail.length) : body;
  const visible = core.replace(taskComment, (comment) => " ".repeat(comment.length));
  const markers = [];
  for (const marker of visible.matchAll(/(^|\s)(?:([➕🛫⏳📅✅❌🔁🔺⏫🔼🔽⏬🆔⛔🏁])\uFE0F?(?=\s|$)|\[([a-zA-Z]+)::\s*([^\]]*)\])/gu)) {
    const [rawMarker, separator, emoji, key, inline] = marker;
    const field = emoji ? markerToField.get(emoji) : isField(key) ? key : void 0;
    if (field) markers.push({ index: marker.index + separator.length, end: marker.index + rawMarker.length, field, inline });
  }
  const tokens = [];
  const first = markers[0]?.index ?? core.length;
  for (const [index, marker] of markers.entries()) {
    const { field, end: markerEnd, inline } = marker;
    const remainder = core.slice(markerEnd, markers[index + 1]?.index ?? core.length);
    const trimmed = remainder.trim();
    const hasDate = dateFields.has(field);
    const standalone = ["highest", "high", "medium", "low", "lowest"].includes(field);
    const value = inline !== void 0 ? inline : hasDate ? dateValue.exec(trimmed)?.[1] ?? "" : standalone ? "" : trimmed;
    const consumed = inline !== void 0 || standalone ? 0 : hasDate && value ? remainder.length - remainder.trimStart().length + value.length : remainder.trimEnd().length;
    const suffix = remainder.slice(consumed).trimEnd();
    tokens.push({ field, value, raw: core.slice(marker.index, markerEnd + remainder.trimEnd().length), suffix });
  }
  const due = tokenStamp(tokens, "due");
  const scheduled = tokenStamp(tokens, "scheduled");
  return {
    raw,
    line,
    prefix,
    status,
    gap,
    title: core.slice(0, first).trim(),
    tail,
    tokens,
    style: markers.some((marker) => marker.inline !== void 0) ? "dataview" : "emoji",
    start: tokenStamp(tokens, "start") ?? scheduled,
    end: due ?? scheduled,
    endField: due ? "due" : scheduled ? "scheduled" : null
  };
}
function* visibleLines(lines) {
  let fence = null;
  let frontmatter = false;
  let comment = false;
  for (const [line, raw] of lines.entries()) {
    const trimmed = raw.trim().replace(/^\uFEFF/, "");
    if (line === 0 && trimmed === "---") {
      frontmatter = true;
      continue;
    }
    if (frontmatter) {
      if (trimmed === "---" || trimmed === "...") frontmatter = false;
      continue;
    }
    const delimiter = /^\s*(?:>\s*)*(`{3,}|~{3,})(.*)$/.exec(raw);
    if (fence) {
      if (delimiter && delimiter[1][0] === fence.character && delimiter[1].length >= fence.width && !delimiter[2].trim()) fence = null;
      continue;
    }
    if (comment || trimmed.startsWith("%%")) {
      const delimiters = raw.match(/%%/g)?.length ?? 0;
      if (!comment && delimiters % 2 === 0 && trimmed.endsWith("%%")) yield { line, raw };
      if (delimiters % 2) comment = !comment;
      continue;
    }
    if (delimiter) {
      fence = { character: delimiter[1][0], width: delimiter[1].length };
      continue;
    }
    yield { line, raw };
  }
}
var blockStart = /^(?:[-+*](?:\s|$)|\d+[.)](?:\s|$)|>|#{1,6}(?:\s|$)|`{3,}|~{3,}|%%)/;
function contentIndent(raw) {
  const match = /^([\t >]*)((?:[-+*]|\d+[.)])[\t ]+)\[/.exec(raw);
  return match[1] + " ".repeat(match[2].length);
}
function readContinuation(lines, line) {
  if (!lines[line].endsWith("  ")) return [];
  const indent = contentIndent(lines[line]);
  const result = [];
  while (lines[line].endsWith("  ") && lines[line + 1]?.startsWith(indent)) {
    let text = lines[line + 1].slice(indent.length);
    if (!text || blockStart.test(text.trimStart())) break;
    if (result.length) result[result.length - 1] = result[result.length - 1].slice(0, -2);
    if (text.startsWith("\\") && (text.startsWith("\\\\") || blockStart.test(text.slice(1).trimStart()))) {
      text = text.slice(1);
    }
    result.push(text);
    line++;
  }
  return result;
}
function taskLines(first, continuation) {
  if (!continuation?.length) return [first];
  const indent = contentIndent(first);
  const lines = [first];
  for (const text of continuation) {
    const escape = text.startsWith("\\") || blockStart.test(text.trimStart());
    lines[lines.length - 1] += "  ";
    lines.push(indent + (escape ? "\\" : "") + text);
  }
  return lines;
}
function parseTasks(text) {
  const tasks = [];
  const occurrences = /* @__PURE__ */ new Map();
  const lines = text.split(/\r?\n/);
  for (const { line, raw } of visibleLines(lines)) {
    let task = parseTask(raw, line);
    if (!task) continue;
    if (raw.endsWith("  ")) {
      const continuation = readContinuation(lines, line);
      const first = continuation.length && parseTask(raw.slice(0, -2), line);
      if (first) {
        task = first;
        task.continuation = continuation;
      }
    }
    tasks.push(task);
    const key = task.continuation ? [task.raw, ...task.continuation].join("\n") : task.raw;
    const repeated = occurrences.get(key);
    if (repeated) repeated.push(task);
    else occurrences.set(key, [task]);
  }
  for (const repeated of occurrences.values()) {
    if (repeated.length < 2) continue;
    const lines2 = repeated.map((task) => task.line);
    for (const task of repeated) task.duplicateLines = lines2;
  }
  return tasks;
}
function fieldText(style, field, value) {
  if (style === "dataview") return `[${completionFields[field] ?? field}:: ${value}]`;
  return `${fields[field]} ${value}`;
}
function isDone(status) {
  return status.toLowerCase() === "x";
}
function isCancelled(task) {
  return !isDone(task.status) && (task.status === "-" || tokenStamp(task.tokens, "cancelled") !== null);
}
function updateTask(task, draft, today) {
  const next = /* @__PURE__ */ new Map();
  if (task.start === null || writeStamp(draft.start) !== writeStamp(task.start)) next.set("start", writeStamp(draft.start));
  const endField = task.endField === "scheduled" && task.tokens.some((token) => token.field === "start") ? "scheduled" : "due";
  if (task.end === null || writeStamp(draft.end) !== writeStamp(task.end)) next.set(endField, writeStamp(draft.end));
  return formatTaskEdit(task, draft, next, today);
}
function updateAllDayTask(task, edit, today) {
  return updateTaskFields(task, edit, today, task.endField ?? "due");
}
function editTaskFields(task, edit, today, hiddenPrefix) {
  if (edit.editorDescription === void 0) return updateTaskFields(task, edit, today, "due");
  const source = replaceEditorDescription(task, edit.editorDescription, hiddenPrefix, edit.titleOnly);
  let title = source.title;
  if (edit.replaceTagSuffixes) {
    const prefix = hiddenPrefix && title.startsWith(hiddenPrefix) ? hiddenPrefix : void 0;
    const body = withoutTaskTags(withoutTaskPrefix(title, prefix));
    const tags = taskTags(withoutTaskPrefix(edit.title, prefix)).map((tag) => "#" + tag);
    title = [prefix, body, ...tags].filter(Boolean).join(" ");
  }
  return updateTaskFields(source, { ...edit, title }, today, "due");
}
function updateTaskFields(task, edit, today, endField) {
  const next = /* @__PURE__ */ new Map();
  for (const [field, stamp] of [["start", edit.start], [endField, edit.end]]) {
    const before = tokenStamp(task.tokens, field);
    const previous = before && writeStamp(before);
    const value = stamp && writeStamp(stamp);
    if (previous !== value) next.set(field, value);
  }
  if (!next.size && edit.title === task.title && edit.status === task.status && !edit.replaceTagSuffixes && !Object.keys(edit.extra ?? {}).length) {
    return task.raw;
  }
  return formatTaskEdit(task, edit, next, today);
}
function formatTaskEdit(task, draft, next, today) {
  const overrides = new Map(Object.entries(draft.extra ?? {}));
  const source = draft.replaceTagSuffixes ? removeTagsFromMetadata(task, () => true) : task;
  return formatWithUpdates(source, draft.title, draft.status, next, today, overrides);
}
function formatWithUpdates(task, title, status, next, today, overrides = /* @__PURE__ */ new Map()) {
  if (isDone(status) !== isDone(task.status)) next.set("completion", isDone(status) ? today : null);
  if (status === "-" !== (task.status === "-")) next.set("cancelled", status === "-" ? today : null);
  for (const [field, value] of overrides) next.set(field, value);
  const metadata = [];
  const newStart = next.get("start");
  const startBefore = newStart && !task.tokens.some(({ field }) => field === "start") ? task.tokens.find(({ field }) => field === "scheduled" || field === "due") : void 0;
  for (const token of task.tokens) {
    const style = token.raw.startsWith("[") ? "dataview" : "emoji";
    if (newStart && token === startBefore) {
      metadata.push(fieldText(style, "start", newStart));
      next.delete("start");
    }
    if (!next.has(token.field)) {
      metadata.push(token.raw);
      continue;
    }
    const value = next.get(token.field);
    if (value) metadata.push(fieldText(style, token.field, value) + token.suffix);
    else if (token.suffix.trim()) metadata.push(token.suffix.trimStart());
    next.delete(token.field);
  }
  for (const [field, value] of next) if (value) metadata.push(fieldText(task.style, field, value));
  return `${task.prefix}${status}${task.gap}${[title, ...metadata].filter(Boolean).join(" ")}${task.tail}`;
}
function changeStatus(task, status, today) {
  if (status === task.status) return task.raw;
  return formatWithUpdates(task, task.title, status, /* @__PURE__ */ new Map(), today);
}
function linkTaskNote(task, link, today, marker) {
  const prefix = marker && task.title.startsWith(marker) ? marker : task.title.match(/^🎯(?=\s)/u)?.[0] ?? "";
  const title = withoutTaskPrefix(task.title, prefix);
  const tags = taskTags(title).map((tag) => "#" + tag);
  const comments = [...title.matchAll(taskComment)].map((match) => match[0]);
  return formatWithUpdates(task, [prefix, ...tags, link, ...comments].filter(Boolean).join(" "), task.status, /* @__PURE__ */ new Map(), today);
}
function shiftDeadline(task, days, now, fromToday) {
  const previous = tokenStamp(task.tokens, "due");
  const base = fromToday ? now : previous ?? now;
  const date = plusDays(base.date, days);
  const minute = previous?.minute == null ? null : base.minute;
  const changes = /* @__PURE__ */ new Map([["due", writeStamp({ date, minute })]]);
  return formatWithUpdates(task, task.title, task.status, changes, now.date);
}
function resizeTask(task, edge, stamp, today) {
  const field = edge === "start" ? "start" : task.endField ?? "due";
  return formatWithUpdates(task, task.title, task.status, /* @__PURE__ */ new Map([[field, writeStamp(stamp)]]), today);
}
function setTaskLabel(task, tag, today, hiddenPrefix) {
  const prefix = hiddenPrefix && task.title.startsWith(hiddenPrefix) ? hiddenPrefix : "";
  const body = withoutTaskTags(withoutTaskPrefix(task.title, prefix));
  const title = [prefix, body, tag && "#" + tag].filter(Boolean).join(" ");
  return formatWithUpdates(removeTagsFromMetadata(task, () => true), title, task.status, /* @__PURE__ */ new Map(), today);
}
function removeMatchingTags(text, matches) {
  return text.split(taskCommentParts).map((part, index) => index % 2 ? part : part.replace(taskTag, (match, space, name) => matches(name) ? space : match).replace(/[\t ]{2,}/g, " ")).join("").trimEnd();
}
function removeTagsFromMetadata(task, matches) {
  return { ...task, tokens: task.tokens.map((token) => {
    if (!token.suffix || !taskTags(token.suffix).some(matches)) return token;
    const suffix = removeMatchingTags(token.suffix, matches);
    return { ...token, suffix, raw: token.raw.slice(0, -token.suffix.length) + suffix };
  }) };
}
function nextTaskLine(task, completed) {
  const rule = fieldValue(task, "repeat");
  const planned = task.end ?? task.start;
  if (!planned) return null;
  const nextDay = nextOccurrence(rule, planned.date, completed.date);
  if (!nextDay) return null;
  const dayOffset = daysBetween(planned.date, nextDay);
  const clockOffset = /\swhen\s+done$/i.test(rule.trim()) && completed.minute !== null ? completed.minute - (planned.minute ?? 0) : 0;
  const edits = /* @__PURE__ */ new Map([["id", null], ["completion", null], ["cancelled", null], ["created", null]]);
  for (const key of ["start", "due", "scheduled"]) {
    const stamp = tokenStamp(task.tokens, key);
    if (!stamp) continue;
    const shifted = (stamp.minute ?? 0) + clockOffset;
    const extraDays = clockOffset ? Math.floor(shifted / DAY_MINUTES) : 0;
    edits.set(key, writeStamp({
      date: plusDays(stamp.date, dayOffset + extraDays),
      minute: stamp.minute === null ? null : shifted - extraDays * DAY_MINUTES
    }));
  }
  const next = { ...task, tail: task.tail.replace(/\s+\^[\w-]+(?=\s|$)/g, "") };
  return formatWithUpdates(next, task.title, " ", /* @__PURE__ */ new Map(), completed.date, edits);
}
function writeNewTask(draft, today) {
  const task = parseTask("- [ ] Task", 0);
  if (!task) throw new Error("Cannot format an empty task.");
  return updateTaskFields(task, draft, today, "due");
}
function validateDraft(draft) {
  return Boolean(
    draft.start?.minute != null && draft.end?.minute != null && validTaskTitle(draft.title) && compareStamp(draft.start, draft.end) < 0
  );
}
function validateAllDayEdit({ title, start, end }) {
  if (!validTaskTitle(title) || !end) return false;
  if (!start) return true;
  if (start.minute !== null && end.minute !== null) return compareStamp(start, end) < 0;
  return start.date <= end.date;
}
function validateExistingTaskEdit({ title, start, end }) {
  if (!validTaskTitle(title)) return false;
  if (!start || !end) return true;
  if (start.minute !== null && end.minute !== null) return compareStamp(start, end) <= 0;
  return start.date <= end.date;
}
function validTaskTitle(title) {
  return Boolean(title.trim()) && !/[\r\n]/.test(title);
}
function currentLine(text, task) {
  return findCurrentLine(parseTasks(text), task);
}
function findCurrentLine(tasks, task) {
  const matches = tasks.filter((candidate) => candidate.raw === task.raw && candidate.continuation?.join("\n") === task.continuation?.join("\n"));
  const duplicates = task.duplicateLines;
  if (duplicates) {
    if (matches.length === duplicates.length && matches.every((candidate, index) => candidate.line === duplicates[index])) return task.line;
  } else if (matches.length === 1) return matches[0].line;
  throw new Error("The task changed or could not be uniquely located. Refresh the timeline and try again.");
}
function replaceLine(text, task, replacement, successor, continuation = task.continuation) {
  const line = currentLine(text, task);
  const count = 1 + (task.continuation?.length ?? 0);
  const segments = text.match(/[^\n]*(?:\n|$)/g) ?? [];
  const ending = (index) => /\r?\n$/.exec(segments[index])?.[0];
  const newline = ending(line + count - 1) ?? "";
  if (replacement === null) segments.splice(line, count);
  else {
    const next = successor ? parseTask(successor, 0) : null;
    const add = next && !parseTasks(text).some(
      (candidate) => candidate.line !== line && candidate.title === next.title && fieldValue(candidate, "repeat") === fieldValue(next, "repeat") && candidate.start && next.start && compareStamp(candidate.start, next.start) === 0 && candidate.end && next.end && compareStamp(candidate.end, next.end) === 0
    );
    const separator = ending(line) ?? (text.includes("\r\n") ? "\r\n" : "\n");
    const updated = taskLines(replacement, continuation);
    const block = updated.map((raw, i) => {
      if (i === updated.length - 1) return raw;
      return raw + (i < count - 1 ? ending(line + i) : separator);
    }).join("");
    const following = add && successor ? separator + taskLines(successor, continuation).join(separator) : "";
    segments.splice(line, count, block + following + newline);
  }
  return segments.join("");
}
function replaceTaskTimes(text, changes, today) {
  const tasks = parseTasks(text);
  const segments = text.match(/[^\n]*(?:\n|$)/g) ?? [];
  const seen = /* @__PURE__ */ new Set();
  const moved = changes.map(({ task, draft }) => {
    const line = findCurrentLine(tasks, task);
    if (seen.has(line)) throw new Error("Two selected items match the same task line.");
    seen.add(line);
    const raw = updateTask(task, draft, today);
    const ending = /\r?\n$/.exec(segments[line])?.[0] ?? "";
    segments[line] = raw + (task.continuation ? "  " : "") + ending;
    return { line, raw, continuation: task.continuation };
  });
  return { text: segments.join(""), moved };
}
function insertTask(text, task, heading, continuation) {
  const lastEnding = /\r?\n$/.exec(text)?.[0];
  const newline = lastEnding ?? (text.includes("\r\n") ? "\r\n" : "\n");
  const block = taskLines(task, continuation).join(newline);
  const wanted = heading.trim();
  const marker = wanted.replace(/^#+\s+/, "");
  const atxHeading = /^ {0,3}(#{1,6})[ \t]+(.+)$/;
  const segments = text.match(/[^\n]*(?:\n|$)/g) ?? [];
  const lines = segments.map((segment) => segment.replace(/\r?\n$/, ""));
  const visible = [...visibleLines(lines)];
  const section = marker && (visible.find(({ raw }) => atxHeading.exec(raw)?.[2].trim().replace(/\s+#+$/, "") === marker) ?? (wanted === marker ? visible.find(({ raw }) => !/^(?: {4}|\t)/.test(raw) && raw.trim() === marker) : void 0));
  if (section) {
    const headingLine = section.line;
    let insertion = headingLine + 1;
    const rank = atxHeading.exec(section.raw)?.[1].length;
    if (rank) {
      const ending2 = visible.find(({ line, raw }) => {
        const level = atxHeading.exec(raw)?.[1].length;
        return line > headingLine && level !== void 0 && level <= rank;
      });
      insertion = ending2?.line ?? lines.length;
    } else {
      while (insertion < lines.length && parseTask(lines[insertion], insertion)) {
        insertion += 1 + readContinuation(lines, insertion).length;
      }
    }
    while (insertion > headingLine + 1 && lines[insertion - 1].trim() === "") insertion--;
    const previous = segments[insertion - 1];
    const ending = /\r?\n$/.exec(previous)?.[0];
    segments.splice(insertion, 0, `${ending ? "" : newline}${block}${ending ?? newline}`);
    return segments.join("");
  }
  const suffix = text === "" || /\r?\n\r?\n$/.test(text) ? "" : lastEnding ? newline : newline + newline;
  const header = marker ? `${/^#+\s|^%%/.test(wanted) ? wanted : `## ${marker}`}${newline}` : "";
  return `${text}${suffix}${header}${block}${newline}`;
}

// src/layout.ts
function taskKey({ path, task }) {
  return JSON.stringify([path, task.line, task.raw, ...task.continuation ?? []]);
}
function timelineTicks({ start, end }, height) {
  const ticks = [start];
  const span = end - start;
  if (height > 0 && span > 0) {
    const step = 60 * Math.max(1, Math.ceil(16 * span / (60 * height)));
    for (let minute = (Math.floor(start / step) + 1) * step; minute < end; minute += step) {
      if (Math.min(minute - start, end - minute) * height >= 14 * span) ticks.push(minute);
    }
  }
  ticks.push(end);
  return ticks;
}
function laneGeometry({ lane, lanes, span }) {
  return { left: lane * 100 / lanes, width: span * 100 / lanes, shift: lane * 2 / lanes, gap: 2 * (1 - span / lanes) };
}
function relativeMinute(stamp, day) {
  if (stamp.date === day) return stamp.minute ?? 0;
  return daysBetween(day, stamp.date) * DAY_MINUTES + (stamp.minute ?? 0);
}
function taskInterval(entry, day) {
  const { end, endField, tokens } = entry.task;
  const start = endField === "scheduled" && !tokens.some(({ field }) => field === "start") ? null : entry.task.start;
  let first;
  let last;
  let point;
  if (start?.minute != null) {
    first = relativeMinute(start, day);
    if (end?.minute != null) last = relativeMinute(end, day);
    else if (end && end.date > start.date) last = relativeMinute({ date: plusDays(end.date, 1), minute: 0 }, day);
    else last = first - 1;
    if (last < first) {
      point = first;
      last = Math.min(first + STEP, (Math.floor(first / DAY_MINUTES) + 1) * DAY_MINUTES);
    }
  } else if (end?.minute != null) {
    last = relativeMinute(end, day);
    if (start && start.date < end.date) first = relativeMinute(start, day);
    else {
      point = last;
      const dayStart = relativeMinute({ date: end.date, minute: 0 }, day);
      first = Math.max(dayStart, last - STEP);
    }
  } else return null;
  if (point === void 0 && first === last) last++;
  return last > first ? { start: first, end: last, ...point === void 0 ? {} : { point } } : null;
}
function onDay(entry, day) {
  const interval = taskInterval(entry, day);
  if (!interval || interval.end <= 0 || interval.start >= DAY_MINUTES || interval.end - interval.start >= DAY_MINUTES) return null;
  return {
    ...interval,
    start: Math.max(interval.start, 0),
    end: Math.min(interval.end, DAY_MINUTES),
    continuesBefore: interval.start < 0,
    continuesAfter: interval.end > DAY_MINUTES
  };
}
function allDayOn(entry, day) {
  const { start, end, endField } = entry.task;
  const interval = taskInterval(entry, day);
  if (interval) {
    if (interval.end - interval.start < DAY_MINUTES || interval.start >= DAY_MINUTES || interval.end <= 0) return null;
    const from = start?.minute == null ? "" : clock(start.minute);
    const to = end?.minute == null ? "" : clock(end.minute);
    return { ...entry, timeLabel: [from, "\u2192", to].filter(Boolean).join(" ") };
  }
  if (endField !== "due" || end?.minute !== null) return null;
  const first = start && start.date <= end.date ? start.date : end.date;
  return first <= day && day <= end.date ? entry : null;
}
function placeAllDay(entry, day, minute) {
  const { title, status, end } = entry.task;
  const start = parseStamp(fieldValue(entry.task, "start"));
  const interval = start && taskInterval(entry, day);
  if (!interval) return { title, status, start, end: { date: start && start.date > day ? start.date : day, minute } };
  if (minute === null) {
    const dateOnly = { date: day, minute: null };
    return { title, status, start: dateOnly, end: dateOnly };
  }
  const shift = minute - interval.start;
  const translate = (stamp) => {
    if (!stamp) return null;
    const offset = relativeMinute(stamp, day) + shift;
    const dates = Math.floor(offset / DAY_MINUTES);
    return { date: plusDays(day, dates), minute: stamp.minute === null ? null : offset - dates * DAY_MINUTES };
  };
  return { title, status, start: translate(start), end: translate(end) };
}
function arrange(entries, day, window2) {
  const intervals = entries.flatMap((entry) => {
    const interval = onDay(entry, day);
    return interval ? [{ ...entry, start: interval.start, end: interval.end }] : [];
  }).sort((a, b) => a.start - b.start || b.end - a.end || a.path.localeCompare(b.path) || a.task.line - b.task.line);
  const result = [];
  let lanes = [];
  let groupEnd = 0;
  const flush = () => {
    for (const lane of lanes) {
      for (const block of lane) {
        block.lanes = lanes.length;
        for (const other of lanes.slice(block.lane + 1)) {
          if (other.some((next) => next.start < block.end && next.end > block.start)) break;
          block.span++;
        }
        result.push(block);
      }
    }
    lanes = [];
  };
  for (const interval of intervals) {
    if (interval.start >= groupEnd) flush();
    groupEnd = Math.max(interval.end, groupEnd);
    let lane = lanes.findIndex((blocks) => (blocks.at(-1)?.end ?? 0) <= interval.start);
    if (lane < 0) lane = lanes.push([]) - 1;
    lanes[lane].push({ ...interval, lane, lanes: 0, span: 1 });
  }
  flush();
  return result.filter(({ start, end }) => end > window2.start && start < window2.end).map((block) => ({ ...block, start: Math.max(block.start, window2.start), end: Math.min(block.end, window2.end) })).sort((a, b) => a.start - b.start || a.lane - b.lane);
}

// src/todos.ts
var todoGroups = ["overdue", "today", "later", "undated"];
function groupTodos(entries, today) {
  const groups = { overdue: [], today: [], later: [], undated: [] };
  for (const entry of entries) {
    const { task } = entry;
    if (isDone(task.status) || isCancelled(task)) continue;
    const stamp = task.end ?? task.start;
    const date = stamp?.date;
    const minute = task.start?.date === date ? task.start?.minute ?? stamp?.minute : stamp?.minute;
    const group = !date ? "undated" : date < today ? "overdue" : date === today ? "today" : "later";
    groups[group].push({ entry, date, minute });
  }
  for (const key of todoGroups) {
    groups[key].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || (a.minute ?? DAY_MINUTES + 1) - (b.minute ?? DAY_MINUTES + 1) || a.entry.path.localeCompare(b.entry.path) || a.entry.task.line - b.entry.task.line);
  }
  return groups;
}
function todoDateField(task) {
  return task.endField ?? (task.start ? "start" : "due");
}
function todoText(task, firstLine) {
  return [firstLine, ...task.continuation ?? []].join("\n");
}
function splitTodoText(text) {
  const [title, ...continuation] = text.trim().split(/\r?\n/);
  return { title: title.trimEnd(), continuation };
}
function editTodo(task, description, date) {
  const text = description === void 0 ? void 0 : splitTodoText(description);
  const edit = {
    title: task.title,
    status: task.status,
    editorDescription: text?.title,
    titleOnly: true,
    continuation: text?.continuation,
    start: parseStamp(fieldValue(task, "start")),
    end: parseStamp(fieldValue(task, "due"))
  };
  const tag = text && taskTags(text.title)[0];
  if (tag) {
    edit.editorDescription = withoutTaskTags(text.title);
    edit.title = withoutTaskTags(task.title) + " #" + tag;
    edit.replaceTagSuffixes = true;
  }
  const current = task.end ?? task.start;
  if ((current?.date ?? null) === date) return edit;
  const next = date ? { date, minute: current?.minute ?? null } : null;
  switch (todoDateField(task)) {
    case "start":
      edit.start = next;
      break;
    case "scheduled":
      edit.extra = { scheduled: next && writeStamp(next) };
      break;
    case "due":
      edit.end = next;
      break;
  }
  return edit;
}

// src/task-note.ts
var dateFields2 = [
  ["created", "\u521B\u5EFA\u65E5\u671F"],
  ["start", "\u5F00\u59CB\u65E5\u671F"],
  ["scheduled", "\u8BA1\u5212\u65E5\u671F"],
  ["due", "\u622A\u6B62\u65E5\u671F"],
  ["completion", "\u5B8C\u6210\u65E5\u671F"],
  ["cancelled", "\u53D6\u6D88\u65E5\u671F"]
];
function taskNoteContent(task, sourceName, title, alias) {
  const priorities = ["highest", "high", "medium", "low", "lowest"];
  const priority = priorities.find((value) => task.tokens.some(({ field }) => field === value)) ?? "normal";
  const lines = [`# ${title}`, "", "## \u4EFB\u52A1\u4FE1\u606F", "", `- **\u4F18\u5148\u7EA7**: ${priority}`];
  const tags = taskTags(task);
  if (tags.length) lines.push(`- **\u6807\u7B7E**: ${tags.map((tag) => "#" + tag).join(" ")}`);
  for (const [field, label] of dateFields2) {
    const value = parseStamp(fieldValue(task, field));
    if (value) lines.push(`- **${label}**: ${value.date}`);
  }
  if (alias) lines.push(`- **\u539F\u4EFB\u52A1**: ${alias}`);
  const links = [...task.title.matchAll(/\[[^\]]+\]\((https?:\/\/[^\s)]+)\)/g)];
  const labeledUrls = new Set(links.map((link) => link[1]));
  const urls = [...task.title.matchAll(/https?:\/\/[^\s)]+/g)].map((match) => match[0]).filter((url) => !labeledUrls.has(url));
  if (links.length || urls.length) {
    lines.push("", "## Reference", "", ...links.map((link) => "- " + link[0]), ...urls.map((url) => "- " + url));
  }
  const row = task.line + 1;
  lines.push("", `- **\u6765\u6E90**: [[${sourceName}#^line-${row}|${sourceName}:${row}]]`, "", "## \u7B14\u8BB0\u5185\u5BB9", "");
  return lines.join("\n");
}

// src/task-title.ts
function displayTitle(source) {
  const title = withoutTaskComments(source).replace(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\([^)]*\)/g,
    (_, target, alias, label) => alias ?? label ?? target ?? ""
  );
  return withoutTaskTags(title);
}
function displayTaskTitle(task, hiddenPrefix) {
  const description = [
    withoutTaskPrefix(task.title, hiddenPrefix),
    ...task.tokens.map(({ field, raw, suffix }) => visibleAnnotationFields.has(field) ? raw : suffix),
    task.tail
  ].join(" ").replace(/\[priority::[^\]]+\]/gi, " ");
  return displayTitle(description).replace(/\s{2,}/gu, " ");
}

// src/store.ts
var formatParts = /\[[^\]]*\]|\\.|ggggg|gggg|gg|wo|ww?/g;
var hasLocalWeek = (format) => (format.match(formatParts) ?? []).some((token) => /^[gw]/.test(token));
function invalidPathCharacter(char) {
  return char.charCodeAt(0) < 32 || '\\:*?"<>|'.includes(char);
}
var TaskStore = class {
  constructor(app, changed, settings = () => ({})) {
    this.app = app;
    this.changed = changed;
    this.settings = settings;
  }
  app;
  changed;
  settings;
  files = /* @__PURE__ */ new Map();
  pending = /* @__PURE__ */ new Map();
  creating = /* @__PURE__ */ new Map();
  taskNoteWrites = /* @__PURE__ */ new Map();
  journalRequest = 0;
  stopped = false;
  async load() {
    const files = this.app.vault.getMarkdownFiles();
    for (let index = 0; index < files.length && !this.stopped; index += 12) {
      await Promise.allSettled(files.slice(index, index + 12).map((file) => this.refresh(file, false)));
    }
    if (!this.stopped) this.changed();
  }
  async refresh(file, notify = true) {
    if (this.stopped || file.extension !== "md") return;
    const path = file.path;
    const read = /* @__PURE__ */ Symbol();
    this.pending.set(path, read);
    try {
      const text = await this.app.vault.cachedRead(file);
      if (this.pending.get(path) !== read) return;
      const tasks = parseTasks(text);
      if (tasks.length) this.files.set(path, tasks);
      else this.files.delete(path);
      if (notify) this.changed();
    } finally {
      if (this.pending.get(path) === read) this.pending.delete(path);
    }
  }
  remove(path) {
    for (const key of this.pending.keys()) if (key === path || key.startsWith(`${path}/`)) this.pending.delete(key);
    for (const key of this.files.keys()) if (key === path || key.startsWith(`${path}/`)) this.files.delete(key);
    this.changed();
  }
  clear() {
    this.stopped = true;
    this.pending.clear();
    this.files.clear();
  }
  *vaultEntries() {
    for (const [path, tasks] of this.files) {
      for (const task of tasks) yield { path, task };
    }
  }
  entries() {
    const { taskPrefix } = this.settings();
    return [...this.files].flatMap(([path, tasks]) => tasks.filter((task) => !taskPrefix || task.raw.slice(task.prefix.length + task.status.length + task.gap.length).startsWith(taskPrefix)).map((task) => ({ path, task })));
  }
  file(entry) {
    const file = this.app.vault.getFileByPath(entry.path);
    if (!file) throw new Error("The task note was moved or deleted.");
    return file;
  }
  async open(entry) {
    const { workspace, vault } = this.app;
    const file = this.file(entry);
    const line = currentLine(await vault.cachedRead(file), entry.task);
    const existing = workspace.getLeavesOfType("markdown").find((leaf2) => leaf2.getViewState().state?.file === file.path);
    const leaf = existing ?? workspace.getLeaf("tab");
    if (existing) {
      if (leaf.isDeferred) await leaf.loadIfDeferred();
      workspace.setActiveLeaf(leaf, { focus: true });
    } else {
      await leaf.openFile(file, { active: true, eState: { line } });
    }
    if (leaf.view instanceof import_obsidian2.MarkdownView && leaf.view.file?.path === file.path && leaf.view.editor) {
      const editor = leaf.view.editor;
      const point = { line, ch: 0 };
      editor.setCursor(point);
      editor.scrollIntoView({ from: point, to: point }, true);
    }
    await workspace.revealLeaf(leaf);
  }
  async openTaskNote(entry, askName) {
    const { metadataCache, workspace } = this.app;
    const source = this.file(entry);
    const wiki = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]+)?\]\]/.exec(withoutTaskComments(entry.task.title));
    const existingLink = wiki && metadataCache.getFirstLinkpathDest(wiki[1], entry.path);
    if (existingLink) {
      await workspace.getLeaf(false).openFile(existingLink);
      return;
    }
    const { taskPrefix } = this.settings();
    const description = displayTitle(withoutTaskPrefix(entry.task.title, taskPrefix)).replace(/^🎯\s*/u, "");
    const requested = askName ? await askName() : description.replace(/https?:\/\/\S+/g, "").trim();
    if (requested === void 0) return;
    const name = Array.from(requested, (char) => invalidPathCharacter(char) || "/[]#^".includes(char) ? "-" : char).join("").trim().replace(/^\.+|\.+$/g, "").slice(0, 200);
    if (!name) throw new Error(t("Enter a valid note name.", "\u8BF7\u8F93\u5165\u6709\u6548\u7684\u7B14\u8BB0\u540D\u79F0\u3002"));
    const alias = askName ? description.replace(/[|[\]]/g, "") : void 0;
    const key = name.toLowerCase();
    const previous = this.taskNoteWrites.get(key);
    const save = (previous?.catch(() => {
    }) ?? Promise.resolve()).then(() => this.saveTaskNote(entry, source, name, alias, taskPrefix));
    this.taskNoteWrites.set(key, save);
    try {
      await save;
    } finally {
      if (this.taskNoteWrites.get(key) === save) this.taskNoteWrites.delete(key);
    }
  }
  async saveTaskNote(entry, source, name, alias, taskPrefix) {
    const { metadataCache, vault, workspace } = this.app;
    const line = currentLine(await vault.read(source), entry.task);
    const folder = "Tasks";
    const path = notePath(folder, name);
    const link = alias ? `[[${name}|${alias}]]` : `[[${name}]]`;
    const body = taskNoteContent({ ...entry.task, line, title: withoutTaskPrefix(entry.task.title, taskPrefix) }, source.basename, name, alias);
    let note = metadataCache.getFirstLinkpathDest(name, entry.path) ?? vault.getFileByPath(path);
    let created = false;
    if (!note) {
      if (!vault.getFolderByPath(folder)) {
        try {
          await vault.createFolder(folder);
        } catch (error) {
          if (!vault.getFolderByPath(folder)) throw error;
        }
      }
      try {
        note = await vault.create(path, body);
        created = true;
      } catch (error) {
        note = vault.getFileByPath(path);
        if (!note) throw error;
      }
    }
    try {
      const updated = linkTaskNote(entry.task, link, dateKey(/* @__PURE__ */ new Date()), taskPrefix);
      await vault.process(source, (text) => replaceLine(text, entry.task, updated));
    } catch (error) {
      if (created && vault.getFileByPath(path) === note && await vault.read(note) === body) {
        await this.app.fileManager.trashFile(note);
      }
      throw error;
    }
    await this.refresh(source);
    await workspace.getLeaf(false).openFile(note);
  }
  async mutate(entry, operation, complete = false, continuation) {
    const file = this.file(entry);
    const now = /* @__PURE__ */ new Date();
    const stamp = { date: dateKey(now), minute: now.getHours() * 60 + now.getMinutes() };
    await this.app.vault.process(file, (text) => {
      const line = operation(entry.task, stamp.date);
      const edited = complete && line ? parseTasks(line)[0] : null;
      return replaceLine(text, entry.task, line, edited ? nextTaskLine(edited, stamp) : null, continuation);
    });
    await this.refresh(file);
  }
  update(entry, draft) {
    if (!validateDraft(draft)) throw new Error("Enter a task description and a valid time range.");
    const marked = this.withTaskPrefix(draft);
    return this.mutate(entry, (task, today) => updateTask(task, marked, today), isDone(draft.status) && !isDone(entry.task.status));
  }
  async edit(entry, draft) {
    if (!validateExistingTaskEdit({ ...draft, title: draft.editorDescription ?? draft.title })) {
      throw new Error(t("Enter a description and a valid date order.", "\u8BF7\u8F93\u5165\u4EFB\u52A1\u63CF\u8FF0\u5E76\u68C0\u67E5\u65E5\u671F\u987A\u5E8F\u3002"));
    }
    const prefix = this.settings().taskPrefix;
    const marked = prefix && entry.task.title.startsWith(prefix) ? this.withTaskPrefix(draft) : draft;
    const line = editTaskFields(entry.task, marked, dateKey(/* @__PURE__ */ new Date()), prefix);
    const changedLines = draft.continuation && draft.continuation.join("\n") !== (entry.task.continuation ?? []).join("\n");
    if (line !== entry.task.raw || changedLines) {
      await this.mutate(entry, () => line, isDone(draft.status) && !isDone(entry.task.status), draft.continuation);
    }
  }
  updateAllDay(entry, edit) {
    if (!validateAllDayEdit(edit)) throw new Error(t("Enter a description and a valid due date.", "\u8BF7\u8F93\u5165\u4EFB\u52A1\u63CF\u8FF0\u548C\u6709\u6548\u7684\u622A\u6B62\u65E5\u671F\u3002"));
    const marked = this.withTaskPrefix(edit);
    return this.mutate(entry, (task, today) => updateAllDayTask(task, marked, today), isDone(edit.status) && !isDone(entry.task.status));
  }
  withTaskPrefix(draft) {
    const { taskPrefix } = this.settings();
    const title = draft.title.trimStart();
    return taskPrefix && !title.startsWith(taskPrefix) ? { ...draft, title: `${taskPrefix} ${title}` } : draft;
  }
  async moveTogether(changes) {
    const vault = this.app.vault;
    const byFile = /* @__PURE__ */ new Map();
    for (const change of changes) {
      if (!validateDraft(change.draft)) throw new Error("A selected task has an invalid time range.");
      const file = this.file(change.entry);
      const existing = byFile.get(file);
      if (existing) existing.push(change);
      else byFile.set(file, [change]);
    }
    const today = dateKey(/* @__PURE__ */ new Date());
    const prepared = await Promise.all([...byFile].map(async ([file, edits]) => {
      const before = await vault.read(file);
      const replacements = edits.map(({ entry, draft }) => ({ task: entry.task, draft }));
      const { text, moved } = replaceTaskTimes(before, replacements, today);
      return { file, edits, before, text, moved };
    }));
    const written = [];
    try {
      for (const note of prepared) {
        await vault.process(note.file, (current) => {
          if (current !== note.before) throw new Error("A selected note changed while moving tasks. Try again.");
          return note.text;
        });
        written.push(note);
      }
    } catch (error) {
      const restored = await Promise.allSettled(written.map((note) => vault.process(note.file, (current) => {
        if (current !== note.text) throw new Error("A moved note was edited again.");
        return note.before;
      })));
      const remaining = written.filter((_, index) => restored[index].status === "rejected");
      if (remaining.length) throw new Error(`The group move was partially saved. Check ${remaining.map(({ file }) => file.path).join(", ")}.`);
      throw error;
    } finally {
      await Promise.allSettled(prepared.map(({ file }) => this.refresh(file, false)));
      if (!this.stopped) this.changed();
    }
    return new Map(prepared.flatMap(({ file, edits, moved }) => edits.map(({ entry }, index) => [
      taskKey(entry),
      taskKey({ path: file.path, task: moved[index] })
    ])));
  }
  status(entry, status) {
    return this.mutate(entry, (task, today) => changeStatus(task, status, today), isDone(status) && !isDone(entry.task.status));
  }
  changeDeadline(entry, days, fromToday) {
    const now = /* @__PURE__ */ new Date();
    const stamp = { date: dateKey(now), minute: now.getHours() * 60 + now.getMinutes() };
    return this.mutate(entry, (task) => shiftDeadline(task, days, stamp, fromToday));
  }
  resize(entry, edge, stamp) {
    return this.mutate(entry, (task, today) => resizeTask(task, edge, stamp, today));
  }
  setLabel(entry, tag) {
    return this.mutate(entry, (task, today) => setTaskLabel(task, tag, today, this.settings().taskPrefix));
  }
  delete(entry) {
    return this.mutate(entry, () => null);
  }
  async add(draft, heading) {
    if (!validateDraft(draft)) throw new Error("Enter a task description and a valid time range.");
    await this.insertInJournal(await this.journalTarget(draft.start.date, "day"), draft, heading);
  }
  async addTodo(title, due, heading, confirm) {
    const draft = { ...splitTodoText(title), status: " ", start: null, end: due ? { date: due, minute: null } : null };
    if (!validateExistingTaskEdit(draft)) throw new Error(t("Enter a task description.", "\u8BF7\u8F93\u5165\u4EFB\u52A1\u63CF\u8FF0\u3002"));
    const target = await this.journalTarget(due ?? dateKey(/* @__PURE__ */ new Date()), "day");
    if (this.stopped || !this.availableJournal(target) && !await confirm(target.name)) return false;
    if (this.stopped) return false;
    await this.insertInJournal(target, draft, heading);
    return true;
  }
  async insertInJournal(target, draft, heading) {
    const file = await this.ensureJournal(target);
    const line = writeNewTask(this.withTaskPrefix(draft), dateKey(/* @__PURE__ */ new Date()));
    await this.app.vault.process(file, (text) => insertTask(text, line, heading, draft.continuation));
    await this.refresh(file);
  }
  cancelJournalOpen() {
    this.journalRequest++;
  }
  async openJournal(day, period, confirm, split = false, navigationCurrent = () => true) {
    const request = ++this.journalRequest;
    const current = () => request === this.journalRequest && !this.stopped && navigationCurrent();
    const target = await this.journalTarget(day, period);
    if (!current()) return false;
    let file = await this.availableJournal(target);
    if (!current()) return false;
    if (!file) {
      if (!await confirm(target.name) || !current()) return false;
      file = await this.ensureJournal(target);
    }
    if (!current()) return false;
    await this.app.workspace.getLeaf(split ? "split" : false).openFile(file, { active: true });
    return current();
  }
  async findJournal(day, period) {
    return this.availableJournal(await this.journalTarget(day, period));
  }
  async monthOptions() {
    return (await this.journalConfig("week")).month;
  }
  async weeklyNoteSettings() {
    const { folder, format, template, month } = await this.journalConfig("week");
    return { folder, format, template, showWeeks: month.showWeeks };
  }
  async journalDate(file) {
    const periods = ["day", "week"];
    const configs = await Promise.all(periods.map((period) => this.journalConfig(period)));
    for (const [index, period] of periods.entries()) {
      const config = configs[index];
      const folder = config.folder ? (0, import_obsidian2.normalizePath)(config.folder).replace(/^\/|\/$/g, "") : "";
      if (folder && !file.path.startsWith(folder + "/")) continue;
      if (config.template && file.path === notePath("", config.template)) continue;
      const relative = file.path.slice(folder ? folder.length + 1 : 0, -3);
      const tailFormat = config.format.split("/").at(-1);
      for (const [text, format] of [[relative, config.format], [file.basename, tailFormat]]) {
        if (!/[YyGg]/.test(format)) continue;
        const parsed = journalDates(text, format, config);
        for (const day of parsed) {
          if (this.existingJournal(this.targetFor(day, period, config)) === file) return { day, period };
        }
      }
    }
  }
  async monthMarks(days, weeks) {
    const { vault } = this.app;
    const [daily, weekly, options] = await Promise.all([
      this.journalConfig("day"),
      this.journalConfig("week"),
      readJournalConfig(vault, "plugins/calendar/data.json")
    ]);
    const wordsPerDot = this.settings().monthSettings?.wordsPerDot ?? (typeof options?.wordsPerDot === "number" ? options.wordsPerDot : 250);
    const filesByName = /* @__PURE__ */ new Map();
    for (const file of vault.getMarkdownFiles()) {
      const names = filesByName.get(file.name);
      if (names) names.push(file);
      else filesByName.set(file.name, [file]);
    }
    const targets = [
      ...days.map((day) => this.targetFor(day, "day", daily)),
      ...weeks.map((day) => this.targetFor(day, "week", weekly))
    ];
    const marks = /* @__PURE__ */ new Map();
    await Promise.allSettled(targets.map(async ({ day, period, config, path }) => {
      const names = filesByName.get(path.split("/").at(-1)) ?? [];
      const file = vault.getFileByPath(path) ?? findArchivedJournal(vault, path, config.template, names);
      if (!file) return;
      const text = await vault.cachedRead(file);
      const words = monthWordDots(text, wordsPerDot);
      const hasTasks = text.includes("- [ ]") || text.includes("* [ ]");
      const tags = monthTags(text);
      marks.set(`${period}-${day}`, { words, hasTasks, tags });
    }));
    return marks;
  }
  async journalTarget(day, period) {
    return this.targetFor(day, period, await this.journalConfig(period));
  }
  journalConfig(period) {
    const { weeklyNotes, monthSettings } = this.settings();
    return journalConfig(this.app.vault, period, weeklyNotes, monthSettings);
  }
  targetFor(day, period, config) {
    const name = journalName(day, config);
    return { config, day, period, name, path: notePath(config.folder, name) };
  }
  existingJournal({ path, config }) {
    const { vault } = this.app;
    return vault.getFileByPath(path) ?? findArchivedJournal(vault, path, config.template);
  }
  availableJournal(target) {
    return this.creating.get(target.path) ?? this.existingJournal(target);
  }
  async ensureJournal(target) {
    const existing = this.availableJournal(target);
    if (existing) return existing;
    const { path, name, config, day, period } = target;
    const creation = createJournal(this.app, path, name, config, day, period);
    this.creating.set(path, creation);
    try {
      return await creation;
    } finally {
      this.creating.delete(path);
    }
  }
};
async function readJournalConfig(vault, filename) {
  const path = (0, import_obsidian2.normalizePath)(`${vault.configDir}/${filename}`);
  if (!await vault.adapter.exists(path)) return;
  const options = JSON.parse(await vault.adapter.read(path));
  if (options && typeof options === "object" && !Array.isArray(options)) return options;
}
async function legacyTaskMarker(vault) {
  const folder = "plugins/wunderland-calendar";
  try {
    const config = await readJournalConfig(vault, `${folder}/data.json`);
    if (!config && !await vault.adapter.exists((0, import_obsidian2.normalizePath)(`${vault.configDir}/${folder}/manifest.json`))) return {};
    const setting = config && Object.hasOwn(config, "globalTaskFilter") ? config.globalTaskFilter : "\u{1F3AF}";
    return { taskPrefix: normalizeTaskPrefix(setting), showTaskPrefix: config?.showGlobalFilterInTaskText !== false };
  } catch {
    return {};
  }
}
var textSetting = (value) => typeof value === "string" ? value.trim() : "";
function fromSettings(settings, defaultFormat) {
  return {
    folder: textSetting(settings?.folder),
    format: textSetting(settings?.format) || defaultFormat,
    template: textSetting(settings?.template)
  };
}
async function journalConfig(vault, period, weeklyNotes, monthSettings) {
  if (period === "week" && weeklyNotes) {
    const calendar2 = await readJournalConfig(vault, "plugins/calendar/data.json");
    const { folder: folder2, format, template, showWeeks } = weeklyNotes;
    return { folder: folder2, format, template, month: { ...monthOptions(calendar2, format, monthSettings), showWeeks } };
  }
  const periodic = await readJournalConfig(vault, "plugins/periodic-notes/data.json");
  const section = periodic?.[period === "day" ? "daily" : "weekly"];
  const settings = section && typeof section === "object" ? section : void 0;
  if (period === "day") {
    const daily = settings?.enabled === true ? settings : await readJournalConfig(vault, "daily-notes.json");
    return fromSettings(daily, "YYYY-MM-DD");
  }
  const calendar = await readJournalConfig(vault, "plugins/calendar/data.json");
  if (settings?.enabled === true) {
    const config = fromSettings(settings, "gggg-[W]ww");
    return { ...config, month: monthOptions(calendar, config.format, monthSettings) };
  }
  if (calendar && (Object.hasOwn(calendar, "weeklyNoteFormat") || Object.hasOwn(calendar, "weeklyNoteFolder") || Object.hasOwn(calendar, "weeklyNoteTemplate"))) {
    const config = fromSettings({ folder: calendar.weeklyNoteFolder, format: calendar.weeklyNoteFormat, template: calendar.weeklyNoteTemplate }, "gggg-[W]ww");
    return { ...config, month: monthOptions(calendar, config.format, monthSettings) };
  }
  const { folder } = await journalConfig(vault, "day");
  return { folder, format: "GGGG-[W]WW", template: "", month: monthOptions(calendar, "GGGG-[W]WW", monthSettings) };
}
function monthOptions(calendar, format, monthSettings) {
  if (!calendar && !hasLocalWeek(format) && !monthSettings?.weekStart && !monthSettings?.locale) {
    return { rule: ISO_WEEK, showWeeks: true };
  }
  const override = monthSettings?.locale ?? textSetting(calendar?.localeOverride);
  const locale = override === "system-default" && monthSettings?.locale ? obsidianMomentLocale() : override && override !== "system-default" ? (0, import_obsidian2.moment)().locale(override).locale() : void 0;
  const data = import_obsidian2.moment.localeData(locale);
  const selected = monthSettings?.weekStart ?? textSetting(calendar?.weekStart);
  const chosen = weekdays.findIndex((weekday) => weekday === selected);
  const firstDay = chosen < 0 ? data.firstDayOfWeek() : chosen;
  return { locale, showWeeks: calendar?.showWeeklyNote !== false, rule: { firstDay, januaryDay: 7 + firstDay - data.firstDayOfYear() } };
}
function obsidianMomentLocale() {
  const local = new Intl.Locale(language).maximize();
  const locales = import_obsidian2.moment.locales();
  return [language, `${local.language}-${local.region}`, local.language].map((id) => id.toLowerCase()).find((id) => locales.includes(id)) ?? import_obsidian2.moment.locale();
}
function monthTags(text) {
  const { exists, frontmatter } = (0, import_obsidian2.getFrontMatterInfo)(text);
  if (!exists) return [];
  try {
    return (0, import_obsidian2.parseFrontMatterTags)((0, import_obsidian2.parseYaml)(frontmatter)) ?? [];
  } catch {
    return [];
  }
}
function monthWordDots(text, wordsPerDot) {
  if (wordsPerDot <= 0) return 0;
  const separated = text.replace(/[\u3040-\u30ff\u4e00-\u9fff\u{10000}-\u{10ffff}]/gu, " ");
  const count = separated.match(/(?:\d+(?:[.,]\d+)*|[\p{L}-])+/gu)?.length ?? 0;
  return Math.min(5, Math.max(1, Math.floor(count / wordsPerDot)));
}
function journalName(day, config) {
  const value = (0, import_obsidian2.moment)(day, "YYYY-MM-DD", config.month?.locale, true);
  return formatJournalDate(value, config.format, config.month);
}
function formatJournalDate(value, format, month) {
  if (!month || !hasLocalWeek(format)) return value.format(format);
  const { year, number } = weekInfo(dateKey(value.toDate()), month.rule);
  const localized = format.replace(formatParts, (part) => {
    if (part[0] === "g") return `[${String(part === "gg" ? year % 100 : year).padStart(part.length, "0")}]`;
    if (part === "wo") return `[${value.localeData().ordinal(number)}]`;
    if (part[0] === "w") return `[${String(number).padStart(part.length, "0")}]`;
    return part;
  });
  return value.format(localized);
}
function journalDates(name, format, config) {
  const parsed = (0, import_obsidian2.moment)(name, format, config.month?.locale, true);
  if (!config.month) return parsed.isValid() ? [dateKey(parsed.toDate())] : [];
  const { rule } = config.month;
  if (hasLocalWeek(format)) {
    const dates = parsed.isValid() ? [parsed] : import_obsidian2.moment.locales().map((locale) => (0, import_obsidian2.moment)(name, format, locale, true)).filter((date) => date.isValid());
    return [...new Set(dates.map((date) => weekDate(date.weekYear(), date.week(), rule)))];
  }
  if (!parsed.isValid()) return [];
  const row = weekStart(dateKey(parsed.toDate()), rule);
  return [row, plusDays(row, 7)];
}
function notePath(folder, name) {
  const parts = [folder, name].join("/").split("/").filter(Boolean);
  if (!name || parts.some((part) => part === "." || part === ".." || [...part].some(invalidPathCharacter))) {
    throw new Error("Journal settings produce an invalid Markdown path.");
  }
  if (!parts[0] || parts[0].startsWith(".")) throw new Error("Choose a journal location inside the vault.");
  return (0, import_obsidian2.normalizePath)(parts.join("/").replace(/\.md$/i, "") + ".md");
}
function findArchivedJournal(vault, path, template, files = vault.getMarkdownFiles()) {
  const separator = path.lastIndexOf("/") + 1;
  const directory = path.slice(0, separator);
  const filename = path.slice(separator);
  const templatePath = template ? (0, import_obsidian2.normalizePath)(template.replace(/\.md$/i, "") + ".md") : "";
  const matches = files.filter((file) => file.name === filename && file.path.startsWith(directory) && file.path !== templatePath);
  if (matches.length > 1) {
    throw new Error(t(
      `More than one journal is named ${filename}. Open the intended note from the file explorer.`,
      `\u6709\u591A\u4E2A\u540C\u540D\u7B14\u8BB0 ${filename}\uFF0C\u8BF7\u4ECE\u6587\u4EF6\u5217\u8868\u6253\u5F00\u9700\u8981\u7684\u90A3\u4E00\u7BC7\u3002`
    ));
  }
  return matches[0];
}
async function createJournal(app, path, name, config, day, period) {
  const { vault, metadataCache } = app;
  const foldManager = app.foldManager;
  let content = "";
  let templateFolds;
  if (config.template) {
    const file = vault.getFileByPath(notePath("", config.template)) ?? metadataCache.getFirstLinkpathDest((0, import_obsidian2.normalizePath)(config.template), "");
    if (!file) throw new Error("The configured journal template could not be found.");
    const text = await vault.cachedRead(file);
    content = period === "day" ? renderDailyTemplate(text, day, name, config.format) : renderWeeklyTemplate(text, day, name, config);
    try {
      templateFolds = foldManager?.load?.(file);
    } catch (error) {
      console.warn("EssorN Calendar could not read the journal template folding.", error);
    }
  }
  const folders = path.split("/").slice(0, -1);
  let current = "";
  for (const folder of folders) {
    current = current ? `${current}/${folder}` : folder;
    if (!vault.getFolderByPath(current)) {
      try {
        await vault.createFolder(current);
      } catch (error) {
        if (!(vault.getAbstractFileByPath(current) instanceof import_obsidian2.TFolder)) throw error;
      }
    }
  }
  let note;
  try {
    note = await vault.create(path, content);
  } catch (error) {
    const concurrent = vault.getFileByPath(path);
    if (concurrent) return concurrent;
    throw error;
  }
  if (templateFolds != null) {
    try {
      foldManager?.save?.(note, templateFolds);
    } catch (error) {
      console.warn("EssorN Calendar could not apply the journal template folding.", error);
    }
  }
  return note;
}
function templateTimestamp(day, now) {
  return (0, import_obsidian2.moment)(day, "YYYY-MM-DD", now.locale(), true).set({
    hour: now.hour(),
    minute: now.minute(),
    second: now.second()
  });
}
function renderDailyTemplate(text, day, name, format) {
  const now = (0, import_obsidian2.moment)();
  const selected = templateTimestamp(day, now);
  return text.replace(
    /{{\s*(title|yesterday|tomorrow)\s*}}|{{\s*(date|time)\s*(?:([+-]\d+)([yqmwdhs]))?\s*(?::([^}\n]+))?}}/gi,
    (_match, shortcut, field, offset, unit, pattern) => {
      switch (shortcut?.toLowerCase()) {
        case "title":
          return name;
        case "yesterday":
          return selected.clone().subtract(1, "day").format(format);
        case "tomorrow":
          return selected.clone().add(1, "day").format(format);
      }
      if (!offset && !pattern) return field?.toLowerCase() === "time" ? now.format("HH:mm") : name;
      const date = selected.clone();
      if (offset && unit) date.add(Number(offset), unit);
      return date.format(pattern?.trim() || format);
    }
  );
}
function renderWeeklyTemplate(text, day, name, { format, month }) {
  const now = (0, import_obsidian2.moment)();
  if (month?.locale) now.locale(month.locale);
  const selected = templateTimestamp(day, now);
  return text.replace(
    /{{\s*(?:date|time)\s*(?:([+-]\d+)([yqmwdhs]))?\s*(?::([^}\n]+))?}}/gi,
    (_match, offset, unit, pattern) => {
      const date = selected.clone();
      if (offset && unit) date.add(Number(offset), unit);
      return formatJournalDate(date, pattern?.trim() ?? format, month);
    }
  ).replace(/{{\s*title\s*}}/gi, () => name).replace(
    /{{\s*(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*:([^}]+)}}/gi,
    (_match, weekday, pattern) => {
      const weekdayNumber = weekdays.findIndex((day2) => day2 === weekday.toLowerCase());
      const offset = (weekdayNumber - calendarDate(day).getDay() + 7) % 7;
      return formatJournalDate((0, import_obsidian2.moment)(plusDays(day, offset), "YYYY-MM-DD", month?.locale, true), pattern.trim(), month);
    }
  );
}

// src/timeline.ts
var import_obsidian9 = require("obsidian");

// src/dialogs.ts
var import_obsidian5 = require("obsidian");

// src/task-date-picker.ts
var import_obsidian3 = require("obsidian");
function relativeDays() {
  return [t("Today", "\u4ECA\u5929"), t("Tomorrow", "\u660E\u5929"), t("In 2 days", "\u540E\u5929")];
}
function parseDateInput(text, today, previous) {
  const input = text.trim();
  const iso = parseStamp(input);
  if (iso?.minute != null) return iso;
  const time = /\s+(\d{1,2}):(\d{1,2})$/.exec(input);
  const day = time ? input.slice(0, time.index).trim() : input;
  const relative = relativeDays().findIndex((label) => label.toLowerCase() === day.toLowerCase());
  const numeric = /^(?:(\d{4})[-/.])?(\d{1,2})[-/.](\d{1,2})$/.exec(day);
  const pad2 = (number) => number.padStart(2, "0");
  const date = relative >= 0 ? plusDays(today, relative) : numeric ? (numeric[1] ?? today.slice(0, 4)) + "-" + pad2(numeric[2]) + "-" + pad2(numeric[3]) : "";
  return date ? parseStamp(date + (time ? " " + pad2(time[1]) + ":" + pad2(time[2]) : previous?.minute != null ? " " + clock(previous.minute) : "")) : null;
}
function dateCaption(value) {
  if (!value) return "";
  const today = dateKey(/* @__PURE__ */ new Date());
  const relative = relativeDays().find((_label, offset) => plusDays(today, offset) === value.date);
  if (relative) return relative + (value.minute === null ? "" : " " + clock(value.minute));
  return writeStamp(value);
}
function dateIcon(parent, icon, label, cls, callback) {
  const button = parent.createEl("button", { cls: "ecn-date-icon " + cls, attr: { type: "button", "aria-label": label } });
  (0, import_obsidian3.setIcon)(button, icon);
  button.addEventListener("click", callback);
  return button;
}
function renderDateCalendar(body, selected, pick) {
  const today = dateKey(/* @__PURE__ */ new Date());
  let month = shiftMonth(selected ?? today, 0);
  const calendar = body.createDiv({ cls: "ecn-date-calendar" });
  const heading = calendar.createDiv({ cls: "ecn-date-heading" });
  const monthTitle = heading.createSpan({ cls: "ecn-date-month", attr: { "aria-live": "polite" } });
  const move = (amount, icon, label, before = false) => {
    const button = dateIcon(heading, icon, label, "ecn-date-nav", () => {
      month = shiftMonth(month, amount);
      fillCalendar();
    });
    if (before) heading.insertBefore(button, monthTitle);
  };
  move(-12, "chevrons-left", t("Previous year", "\u4E0A\u4E00\u5E74"), true);
  move(-1, "chevron-left", t("Previous month", "\u4E0A\u4E2A\u6708"), true);
  move(1, "chevron-right", t("Next month", "\u4E0B\u4E2A\u6708"));
  move(12, "chevrons-right", t("Next year", "\u4E0B\u4E00\u5E74"));
  const weekdays2 = calendar.createDiv({ cls: "ecn-date-weekdays" });
  const weekday = new Intl.DateTimeFormat(language, { weekday: "short" });
  for (const day of calendarWeeks(month)[0].days) {
    weekdays2.createSpan({ text: weekday.format(calendarDate(day)).replace(/^周/u, "") });
  }
  const days = calendar.createDiv({ cls: "ecn-date-days" });
  const markDay = (day) => {
    selected = day;
    for (const button of days.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.date === selected));
    }
  };
  const dateLabel2 = new Intl.DateTimeFormat(language, { dateStyle: "full" });
  const fillCalendar = () => {
    const value = calendarDate(month);
    const year = value.getFullYear();
    const number = value.getMonth() + 1;
    monthTitle.textContent = t(number + "/" + year, year + "\u5E74" + number + "\u6708");
    days.empty();
    for (const day of calendarWeeks(month).flatMap((week) => week.days)) {
      const label = calendarDate(day);
      const cell = days.createEl("button", { text: String(label.getDate()), attr: {
        type: "button",
        "aria-label": dateLabel2.format(label),
        "data-date": day,
        tabindex: "-1"
      } });
      cell.toggleClass("is-other-month", day.slice(0, 7) !== month.slice(0, 7));
      if (day === today) cell.setAttribute("aria-current", "date");
      cell.addEventListener("click", () => pick(day));
    }
    markDay(selected);
  };
  fillCalendar();
  return markDay;
}
function positionDatePanel(panel, anchor) {
  const { win } = anchor;
  const rect = anchor.getBoundingClientRect();
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const x = rect.left + width > win.innerWidth - 8 ? rect.right - width : rect.left;
  const below = rect.bottom + 4;
  const y = below + height > win.innerHeight - 8 && rect.top - height - 4 >= 8 ? rect.top - height - 4 : below;
  panel.style.left = clamp(x, 8, Math.max(8, win.innerWidth - width - 8)) + "px";
  panel.style.top = clamp(y, 8, Math.max(8, win.innerHeight - height - 8)) + "px";
}
function pickTodoDate(host, anchor, day, onClose) {
  const panel = host.createDiv({ cls: "ecn-date-popover ecn-todo-calendar", attr: {
    popover: "auto",
    role: "dialog",
    "aria-label": t("Choose date", "\u9009\u62E9\u65E5\u671F")
  } });
  let choice;
  const choose = (value) => {
    choice = value;
    panel.hidePopover();
  };
  renderDateCalendar(panel, day ?? void 0, choose);
  const footer = panel.createDiv({ cls: "ecn-date-footer" });
  footer.createEl("button", { cls: "ecn-date-now", text: t("Today", "\u4ECA\u5929"), attr: { type: "button" } }).addEventListener("click", () => choose(dateKey(/* @__PURE__ */ new Date())));
  if (day) footer.createEl("button", { cls: "ecn-date-now", text: t("Clear date", "\u6E05\u9664\u65E5\u671F"), attr: { type: "button" } }).addEventListener("click", () => choose(null));
  const position = () => positionDatePanel(panel, anchor);
  const resize = new ResizeObserver(position);
  panel.addEventListener("beforetoggle", (event) => {
    if (event.newState !== "closed") return;
    resize.disconnect();
    host.removeEventListener("scroll", position, true);
    anchor.popoverTargetElement = null;
    anchor.setAttribute("aria-expanded", "false");
    queueMicrotask(() => {
      panel.remove();
      if (anchor.isConnected) onClose(choice);
    });
  });
  anchor.setAttribute("aria-expanded", "true");
  anchor.popoverTargetElement = panel;
  panel.showPopover();
  position();
  resize.observe(host);
  host.addEventListener("scroll", position, true);
}
var TaskDatePicker = class {
  constructor(host, label, value, app, parentScope, changed) {
    this.host = host;
    this.label = label;
    this.value = value;
    this.app = app;
    this.parentScope = parentScope;
    this.changed = changed;
    const row = host.createDiv({ cls: "ecn-date-picker" });
    this.input = row.createEl("input", {
      type: "text",
      cls: "ecn-date-input",
      attr: { "aria-label": label, placeholder: t("Choose date and time", "\u9009\u62E9\u65E5\u671F\u548C\u65F6\u95F4"), spellcheck: "false" }
    });
    this.clearButton = dateIcon(row, "x", t("Clear date", "\u6E05\u9664\u65E5\u671F"), "ecn-date-clear", () => {
      this.commit(null);
      this.close(true);
    });
    this.trigger = dateIcon(
      row,
      "calendar",
      t("Open date picker", "\u6253\u5F00\u65E5\u671F\u9009\u62E9\u5668"),
      "ecn-date-trigger",
      () => {
        if (this.panel) this.close();
        else this.open();
      }
    );
    this.trigger.setAttribute("aria-haspopup", "dialog");
    this.trigger.setAttribute("aria-expanded", "false");
    this.input.addEventListener("focus", () => {
      if (!this.restoringFocus) this.open();
    });
    this.input.addEventListener("blur", () => this.commitInput());
    this.input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      this.commitInput();
      if (!this.input.getAttribute("aria-invalid")) this.close();
    });
    this.setValue(value);
  }
  host;
  label;
  value;
  app;
  parentScope;
  changed;
  input;
  clearButton;
  trigger;
  panel;
  events;
  keyScope;
  display = "";
  restoringFocus = false;
  read() {
    const input = this.input.value.trim();
    if (this.input.value === this.display) return { stamp: this.value, valid: true };
    const stamp = parseDateInput(input, dateKey(/* @__PURE__ */ new Date()), this.value);
    return { stamp, valid: !input || stamp !== null };
  }
  setValue(value) {
    this.value = value;
    this.input.value = this.display = dateCaption(value);
    this.input.removeAttribute("aria-invalid");
    this.clearButton.hidden = value === null;
  }
  commit(value) {
    this.setValue(value);
    this.changed?.(value);
  }
  commitInput() {
    if (this.input.value === this.display) return;
    const { stamp, valid } = this.read();
    if (valid) this.commit(stamp);
    else this.input.setAttribute("aria-invalid", "true");
  }
  close(restoreFocus = false) {
    if (!this.panel) return;
    this.events?.abort();
    this.events = void 0;
    if (this.keyScope) this.app.keymap.popScope(this.keyScope);
    this.keyScope = void 0;
    this.panel.remove();
    this.panel = void 0;
    this.trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus) {
      this.restoringFocus = true;
      this.input.focus();
      this.restoringFocus = false;
    }
  }
  open() {
    if (this.panel) return;
    const { doc, win } = this.host;
    const { stamp } = this.read();
    const today = dateKey(/* @__PURE__ */ new Date());
    let draft = stamp;
    const panel = doc.body.createDiv({ cls: "ecn-date-popover", attr: { role: "dialog", "aria-label": this.label } });
    this.panel = panel;
    this.trigger.setAttribute("aria-expanded", "true");
    const body = panel.createDiv({ cls: "ecn-date-body" });
    const markDay = renderDateCalendar(body, draft?.date, (day) => {
      draft = { date: day, minute: draft?.minute ?? null };
      updateSelection();
    });
    const hoursAndMinutes = body.createDiv({ cls: "ecn-date-times" });
    const footer = panel.createDiv({ cls: "ecn-date-footer" });
    footer.createEl("button", { attr: { type: "button" }, text: t("Now", "\u6B64\u523B"), cls: "ecn-date-now" }).addEventListener("click", () => {
      const now = /* @__PURE__ */ new Date();
      this.commit({ date: dateKey(now), minute: now.getHours() * 60 + now.getMinutes() });
      this.close(true);
    });
    footer.createEl("button", { attr: { type: "button" }, text: t("OK", "\u786E\u5B9A"), cls: "ecn-date-ok" }).addEventListener("click", () => {
      this.commit(draft);
      this.close(true);
    });
    const updateSelection = () => {
      markDay(draft?.date);
      for (const column of Array.from(hoursAndMinutes.children)) {
        const hours = column.dataset.unit === "hour";
        const minute = draft ? draft.minute ?? 0 : -1;
        const selected = minute < 0 ? -1 : hours ? Math.floor(minute / 60) : minute % 60;
        for (const [index, button] of Array.from(column.children).entries()) {
          button.setAttribute("aria-pressed", String(index === selected));
          if (index === selected) {
            const target = button;
            column.scrollTop = target.offsetTop + (target.offsetHeight - column.clientHeight) / 2;
          }
        }
      }
    };
    const timeColumn = (unit, count) => {
      const label = unit === "hour" ? t("Hour", "\u5C0F\u65F6") : t("Minute", "\u5206\u949F");
      const column = hoursAndMinutes.createDiv({ cls: "ecn-date-column", attr: { "aria-label": label, "data-unit": unit } });
      for (let value = 0; value < count; value++) {
        const shown = String(value).padStart(2, "0");
        column.createEl("button", { text: shown, attr: { type: "button", "aria-label": label + " " + shown, tabindex: "-1" } }).addEventListener("click", () => {
          const minute = draft?.minute ?? (draft ? 0 : (/* @__PURE__ */ new Date()).getHours() * 60);
          draft = { date: draft?.date ?? today, minute: unit === "hour" ? value * 60 : Math.floor(minute / 60) * 60 + value };
          updateSelection();
        });
      }
    };
    timeColumn("hour", 24);
    timeColumn("minute", 60);
    updateSelection();
    const position = () => positionDatePanel(panel, this.input.parentElement);
    position();
    this.events = new AbortController();
    const { signal } = this.events;
    doc.addEventListener("pointerdown", (event) => {
      const target = event.target;
      if (!this.host.contains(target) && !panel.contains(target)) this.close();
    }, { capture: true, signal });
    const scope = this.keyScope = new import_obsidian3.Scope(this.parentScope);
    scope.register(null, "Escape", () => {
      this.close(true);
      return false;
    });
    this.app.keymap.pushScope(scope);
    win.addEventListener("blur", () => this.close(), { signal });
    win.addEventListener("resize", position, { signal });
    win.addEventListener("scroll", position, { capture: true, signal });
  }
};

// src/task-label.ts
function taskLabelPicker(parent, labels, original) {
  const section = parent.createDiv({ cls: "ecn-task-tags" });
  const caption = t("Task label", "\u4EFB\u52A1\u6807\u7B7E");
  section.createDiv({ cls: "ecn-task-section-label", text: caption });
  const options = section.createDiv({ cls: "ecn-tag-options", attr: { role: "group", "aria-label": caption } });
  const initial = findLabel(original, labels)?.name ?? original[0] ?? "";
  let selected = initial;
  let input;
  const presets = labels.map((label) => {
    const button = options.createEl("button", { text: label.name, attr: { type: "button" } });
    applyLabelColor(button, label);
    button.addEventListener("click", () => select(selected === label.name ? "" : label.name));
    return { name: label.name, button };
  });
  const custom = options.createEl("button", { cls: "ecn-tag-custom", attr: { type: "button" } });
  const customText = t("Custom", "\u81EA\u5B9A\u4E49");
  const customValue = () => presets.some((preset) => preset.name === selected) ? "" : selected;
  const select = (value) => {
    const editor = input;
    input = void 0;
    editor?.remove();
    selected = findLabel([value], labels)?.name ?? value;
    for (const { name, button } of presets) button.setAttribute("aria-pressed", String(selected === name));
    custom.hidden = false;
    custom.textContent = customValue() || customText;
    custom.setAttribute("aria-pressed", String(!!customValue()));
  };
  select(initial);
  const finish = () => {
    if (!input) return true;
    const value = input.value.trim();
    const name = value.replace(/^#/, "");
    if (value && !tagName.test(name)) {
      input.setAttribute("aria-invalid", "true");
      return false;
    }
    select(name || (customValue() ? "" : selected));
    return true;
  };
  custom.addEventListener("click", () => {
    custom.hidden = true;
    const editor = options.createEl("input", { type: "text", cls: "ecn-tag-editor", attr: {
      placeholder: t("New label", "\u65B0\u6807\u7B7E"),
      "aria-label": t("Custom label", "\u81EA\u5B9A\u4E49\u6807\u7B7E"),
      autocomplete: "off"
    } });
    input = editor;
    editor.value = customValue();
    editor.addEventListener("input", () => editor.removeAttribute("aria-invalid"));
    editor.addEventListener("blur", () => {
      if (input === editor) finish();
    });
    editor.addEventListener("keydown", (event) => {
      if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") select(selected);
      else if (!finish()) return;
      custom.focus();
    });
    editor.focus();
    editor.select();
  });
  return () => {
    if (!finish()) {
      input?.focus();
      return null;
    }
    return { selected, changed: selected !== initial };
  };
}

// src/task-repeat-editor.ts
var import_obsidian4 = require("obsidian");
var choices = [
  ["day", "Day", "\u5929", "Daily", "\u6BCF\u5929"],
  ["week", "Week", "\u5468", "Weekly", "\u6BCF\u5468"],
  ["month", "Month", "\u6708", "Monthly", "\u6BCF\u6708"],
  ["year", "Year", "\u5E74", "Yearly", "\u6BCF\u5E74"],
  ["custom", "Custom", "\u81EA\u5B9A\u4E49", "Custom", "\u81EA\u5B9A\u4E49"]
];
var editorCount = 0;
function validCustomRule(value) {
  if (parseRepeatSchedule(value)) return true;
  const base = value.toLowerCase().replace(/\s+when\s+done$/, "");
  return /^every (?:weekday|weekend)$/.test(base) || recurrenceDays.some((day) => base === "every " + day.toLowerCase()) || customCalendarPattern(base);
}
function customCalendarPattern(value) {
  const match = /^every\s+(?:(?:[1-9]\d*\s+)?months?|january|february|march|april|may|june|july|august|september|october|november|december)\s+on\s+(?:the\s+)?(.+)$/.exec(value);
  if (!match) return false;
  return /^(?:[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?$/.test(match[1]) || match[1].split(" ").length === 2 && recurrenceDays.some((day) => match[1].endsWith(" " + day.toLowerCase())) && /^(?:[1-5](?:st|nd|rd|th)?|first|second|third|fourth|fifth|last) /.test(match[1]);
}
function taskRepeatEditor(form, original) {
  const key = `ecn-repeat-${++editorCount}`;
  const parsed = parseRepeatSchedule(original);
  const preset = parsed && parsed.interval === 1 && parsed.weekdays.length <= 1 && (parsed.monthDay === void 0 || parsed.monthDay === 1);
  let expanded = Boolean(original);
  let edited = false;
  const pickedDays = new Set(parsed?.weekdays);
  const section = form.createDiv({ cls: "ecn-repeat" });
  const header = section.createDiv({ cls: "ecn-repeat-header" });
  const toggle = header.createEl("button", { cls: "ecn-repeat-toggle", attr: { type: "button", "aria-controls": key } });
  const chevron = toggle.createSpan({ cls: "ecn-repeat-chevron" });
  (0, import_obsidian4.setIcon)(chevron.createSpan(), "chevron-right");
  toggle.createSpan({ cls: "ecn-task-section-label", text: t("Recurrence", "\u91CD\u590D\u8BBE\u7F6E") });
  const summary = toggle.createSpan({ cls: "ecn-repeat-summary" });
  const clear = header.createEl("button", { cls: "ecn-repeat-clear", text: t("\xD7 Clear", "\xD7 \u6E05\u9664"), attr: { type: "button" } });
  const panel = section.createDiv({ cls: "ecn-repeat-panel", attr: { id: key } });
  const frequency = panel.createDiv({ cls: "ecn-repeat-frequency" });
  frequency.createSpan({ text: t("Every", "\u6BCF") });
  const interval = frequency.createEl("input", { type: "number", cls: "ecn-repeat-interval", attr: {
    min: "1",
    max: "365",
    "aria-label": t("Repeat interval", "\u91CD\u590D\u95F4\u9694")
  } });
  const unit = frequency.createEl("select", { attr: { "aria-label": t("Frequency", "\u91CD\u590D\u9891\u7387") } });
  const none = t("No repeat", "\u4E0D\u91CD\u590D");
  unit.createEl("option", { value: "", text: none });
  for (const [value, en, zh] of choices) unit.createEl("option", { value, text: t(en, zh) });
  const manual = frequency.createEl("input", { type: "text", cls: "ecn-repeat-manual", attr: {
    "aria-label": t("Custom recurrence rule", "\u81EA\u5B9A\u4E49\u91CD\u590D\u89C4\u5219"),
    placeholder: t("e.g. every week on Monday when done", "\u5982 every week on Monday when done")
  } });
  const weekdays2 = frequency.createDiv({ cls: "ecn-repeat-weekdays" });
  const dayButtons = recurrenceDays.map((name, day) => weekdays2.createEl("button", {
    text: t(name.slice(0, 3), "\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[day]),
    attr: { type: "button", "aria-label": t(name, `\u661F\u671F${"\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[day]}`) }
  }));
  const monthDay = frequency.createEl("input", { type: "number", cls: "ecn-repeat-month-day", attr: {
    min: "1",
    max: "31",
    placeholder: t("Day", "\u65E5\u671F"),
    "aria-label": t("Day of the month", "\u6BCF\u6708\u65E5\u671F")
  } });
  const mode = panel.createDiv({ cls: "ecn-repeat-mode", attr: { role: "group", "aria-label": t("Repeat mode", "\u91CD\u590D\u65B9\u5F0F") } });
  mode.createSpan({ text: t("Repeat mode:", "\u91CD\u590D\u65B9\u5F0F\uFF1A") });
  const radio = (label, value, tooltip) => {
    const id = `${key}-${value}`;
    const input = mode.createEl("input", { type: "radio", attr: { id, name: `${key}-mode` } });
    mode.createEl("label", { text: label, attr: { for: id, ...tooltip ? { title: tooltip } : {} } });
    return input;
  };
  const fixed = radio(t("Repeat on fixed date", "\u6309\u56FA\u5B9A\u65E5\u671F\u91CD\u590D"), "fixed");
  const whenDone = radio(
    t("Recalculate after completion", "\u5B8C\u6210\u540E\u91CD\u65B0\u8BA1\u7B97"),
    "done",
    t("The next task date is calculated from the completion date.", "\u4E0B\u6B21\u4EFB\u52A1\u7684\u65E5\u671F\u4ECE\u5B8C\u6210\u5F53\u5929\u7B97\u8D77\u3002")
  );
  const preview = panel.createDiv({ cls: "ecn-repeat-preview", attr: { role: "status" } });
  const help = panel.createDiv({ cls: "ecn-repeat-help" });
  help.createDiv({ text: t("Supported rules:", "\u652F\u6301\u7684\u89C4\u5219\uFF1A") });
  help.createDiv({ text: "every day \xB7 every weekday \xB7 every weekend\nevery 2 weeks on Monday, Friday\nevery month on the 15th \xB7 every month on the last\nevery year \xB7 every day when done" });
  const error = panel.createDiv({ cls: "ecn-repeat-error", text: t("Invalid rule format", "\u89C4\u5219\u683C\u5F0F\u4E0D\u6B63\u786E"), attr: { role: "alert" } });
  interval.value = String(parsed?.interval ?? 1);
  unit.value = preset ? parsed.unit : original ? "custom" : "";
  manual.value = original;
  monthDay.value = typeof parsed?.monthDay === "number" ? String(parsed.monthDay) : "";
  whenDone.checked = parsed?.whenDone ?? /\swhen\s+done$/i.test(original);
  fixed.checked = !whenDone.checked;
  const read = () => {
    if (!edited) return { value: original, valid: true };
    if (!unit.value) return { value: "", valid: true };
    if (unit.value === "custom") {
      const value = manual.value.trim();
      return { value, valid: !value || validCustomRule(value) };
    }
    const count = Number(interval.value || 1);
    const day = monthDay.value ? Number(monthDay.value) : void 0;
    const monthValid = day === void 0 || Number.isInteger(day) && day >= 1 && day <= 31;
    const valid = Number.isInteger(count) && count >= 1 && count <= 365 && (unit.value !== "month" || monthValid);
    return { value: valid ? writeRepeatSchedule({
      unit: unit.value,
      interval: count,
      weekdays: [...pickedDays],
      monthDay: day,
      whenDone: whenDone.checked
    }) : "", valid };
  };
  const render = () => {
    toggle.setAttribute("aria-expanded", String(expanded));
    header.setAttribute("data-expanded", String(expanded));
    panel.hidden = !expanded;
    clear.hidden = !unit.value;
    manual.hidden = unit.value !== "custom";
    weekdays2.hidden = unit.value !== "week";
    monthDay.hidden = unit.value !== "month";
    for (const [day, button] of dayButtons.entries()) button.setAttribute("aria-pressed", String(pickedDays.has(day)));
    const choice = choices.find(([value2]) => value2 === unit.value);
    const count = Number(interval.value);
    summary.textContent = choice ? count > 1 ? t(`Every ${count} ${choice[1]}`, `\u6BCF ${count} ${choice[2]}`) : t(choice[3], choice[4]) : none;
    const { value, valid } = read();
    preview.textContent = valid && value ? value : "No repeat";
    error.hidden = valid;
  };
  const change = () => {
    edited = true;
    render();
  };
  toggle.addEventListener("click", () => {
    expanded = !expanded;
    render();
  });
  clear.addEventListener("click", () => {
    unit.value = "";
    interval.value = "1";
    manual.value = "";
    monthDay.value = "";
    pickedDays.clear();
    fixed.checked = true;
    whenDone.checked = false;
    toggle.focus();
    change();
  });
  unit.addEventListener("change", () => {
    pickedDays.clear();
    monthDay.value = "";
    if (unit.value === "custom") {
      const count = Number(interval.value || 1);
      manual.value = writeRepeatSchedule({ unit: "week", interval: count, weekdays: [], whenDone: whenDone.checked });
    }
    change();
  });
  for (const input of [interval, monthDay, manual]) input.addEventListener("input", change);
  for (const [day, button] of dayButtons.entries()) button.addEventListener("click", () => {
    if (pickedDays.has(day)) pickedDays.delete(day);
    else pickedDays.add(day);
    change();
  });
  for (const input of [fixed, whenDone]) input.addEventListener("change", () => {
    if (unit.value === "custom" && manual.value.trim()) {
      manual.value = manual.value.trim().replace(/\s+when\s+done$/i, "") + (whenDone.checked ? " when done" : "");
    }
    change();
  });
  render();
  return { read };
}

// src/dialogs.ts
var statuses = [
  [" ", "To do", "\u5F85\u529E"],
  ["x", "Done", "\u5DF2\u5B8C\u6210"],
  ["/", "In progress", "\u8FDB\u884C\u4E2D"],
  ["!", "Important", "\u91CD\u8981"],
  ["?", "Question", "\u6709\u7591\u95EE"],
  ["-", "Cancelled", "\u5DF2\u53D6\u6D88"],
  ["n", "Started", "\u5DF2\u5F00\u59CB"]
];
var TaskDialog = class extends import_obsidian5.Modal {
  constructor(app, initial, save, existing, remove, labels = defaultLabels(chinese)) {
    super(app);
    this.initial = initial;
    this.save = save;
    this.existing = existing;
    this.remove = remove;
    this.labels = labels;
  }
  initial;
  save;
  existing;
  remove;
  labels;
  datePickers = [];
  onOpen() {
    this.setTitle(this.existing ? t("Edit task", "\u7F16\u8F91\u4EFB\u52A1") : t("New task", "\u521B\u5EFA\u65B0\u4EFB\u52A1"));
    this.modalEl.addClasses(["ecn-modal", "ecn-task-modal"]);
    const form = this.contentEl.createEl("form", { cls: "ecn-task-form" });
    const titleLabel = form.createEl("label", { cls: "ecn-field" });
    const caption = titleLabel.createSpan({ cls: "ecn-field-caption" });
    caption.createSpan({ text: t("Task description", "\u4EFB\u52A1\u63CF\u8FF0") });
    caption.createSpan({ cls: "ecn-submit-hint", text: t(`${commandKey} + Enter to save`, `\u6309 ${commandKey} + Enter \u63D0\u4EA4`) });
    const title = titleLabel.createEl("textarea", { attr: { rows: "2", required: "", placeholder: t("Enter task description\u2026", "\u8F93\u5165\u4EFB\u52A1\u63CF\u8FF0\u2026") } });
    const readLabel = taskLabelPicker(form, this.labels, taskTags(this.existing ?? this.initial.title));
    title.value = this.existing ? editorTaskDescription(this.existing) : withoutTaskTags(this.initial.title);
    const dates = form.createEl("fieldset", { cls: "ecn-dates" });
    dates.createEl("legend", { text: t("Dates", "\u65E5\u671F\u8BBE\u7F6E") });
    const when = dates.createDiv({ cls: "ecn-when" });
    const dateInput = (label, value, changed) => {
      const field = when.createDiv({ cls: "ecn-field" });
      field.createSpan({ text: label });
      const picker = new TaskDatePicker(field, label, value, this.app, this.scope, changed);
      this.datePickers.push(picker);
      return picker;
    };
    const extras = /* @__PURE__ */ new Map();
    const optionalDate = (field, label) => {
      const raw = this.existing ? fieldValue(this.existing, field) : "";
      const value = parseStamp(raw);
      extras.set(field, { picker: dateInput(label, value), initial: value && writeStamp(value) });
    };
    const start = dateInput(t("\u{1F6EB} Start", "\u{1F6EB} \u5F00\u59CB"), this.initial.start, (stamp) => {
      const due = end.read().stamp;
      if (!this.existing && stamp && due && (this.initial.start?.date === this.initial.end?.date || due.date < stamp.date)) {
        end.setValue({ ...due, date: stamp.date });
      }
    });
    const end = dateInput(t("\u{1F4C5} End", "\u{1F4C5} \u622A\u6B62"), this.initial.end);
    optionalDate("completion", t("\u2705 Completed", "\u2705 \u5B8C\u6210"));
    optionalDate("cancelled", t("\u274C Cancelled", "\u274C \u53D6\u6D88"));
    const originalRepeat = this.existing ? fieldValue(this.existing, "repeat").trim() : "";
    const repeat = taskRepeatEditor(form, originalRepeat);
    const taskOptions = form.createDiv({ cls: "ecn-when" });
    const statusLabel = taskOptions.createEl("label", { cls: "ecn-field", text: t("Status", "\u72B6\u6001") });
    const status = statusLabel.createEl("select");
    for (const [value, en, zh] of statuses) status.createEl("option", { value, text: t(en, zh) });
    const initialStatus = this.initial.status === "X" ? "x" : this.initial.status;
    if (!statuses.some(([value]) => value === initialStatus)) status.createEl("option", { value: initialStatus, text: `[${initialStatus}]` });
    status.value = initialStatus;
    const error = form.createDiv({ cls: "ecn-error", attr: { role: "alert" } });
    const footer = form.createDiv({ cls: "modal-button-container" });
    if (this.remove) {
      const remove = footer.createEl("button", { text: t("Delete", "\u5220\u9664"), cls: "mod-warning ecn-delete", attr: { type: "button" } });
      remove.addEventListener("click", () => new DeleteDialog(this.app, this.initial.title, async () => {
        await this.remove?.();
        this.close();
      }).open());
    }
    const cancel = footer.createEl("button", { text: t("Cancel", "\u53D6\u6D88"), attr: { type: "button" } });
    cancel.addEventListener("click", () => this.close());
    const submit = footer.createEl("button", { text: this.existing ? t("Save", "\u4FDD\u5B58") : t("Add", "\u6DFB\u52A0"), cls: "mod-cta", attr: { type: "submit" } });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void persist();
    });
    form.addEventListener("keydown", (event) => {
      if (!event.isComposing && event.key === "Enter" && (event.metaKey || event.altKey || event.ctrlKey)) {
        event.preventDefault();
        void persist();
      }
    });
    const persist = async () => {
      if (submit.disabled) return;
      error.textContent = "";
      const from = start.read();
      const to = end.read();
      const label = readLabel();
      const description = title.value.trim().replace(/\s*\n\s*/g, " ");
      const typed = taskTags(description);
      if (!label || typed.length > 1 || typed.length && label.changed && label.selected && typed[0].toLowerCase() !== label.selected.toLowerCase()) {
        error.textContent = t("Choose or enter one valid label.", "\u8BF7\u53EA\u9009\u62E9\u6216\u8F93\u5165\u4E00\u4E2A\u6709\u6548\u6807\u7B7E\u3002");
        return;
      }
      const cleanTitle = typed.length ? withoutTaskTags(description) : description;
      const chosen = typed[0] ?? label.selected;
      const tagsChanged = label.changed || typed.length > 0;
      const body = this.existing ? withoutTaskTags(this.initial.title) : cleanTitle;
      const draft = {
        title: this.existing && !tagsChanged ? this.initial.title : [body, chosen && "#" + chosen].filter(Boolean).join(" "),
        editorDescription: this.existing ? cleanTitle : void 0,
        start: from.stamp,
        end: to.stamp,
        status: status.value === initialStatus ? this.initial.status : status.value,
        replaceTagSuffixes: Boolean(this.existing && tagsChanged)
      };
      const valid = this.existing ? validateExistingTaskEdit({ ...draft, title: cleanTitle }) : validateDraft(draft);
      if (!cleanTitle || !valid || !from.valid || !to.valid) {
        error.textContent = this.existing ? t("Enter a description and valid dates. The deadline must be on or after the start.", "\u8BF7\u8F93\u5165\u4EFB\u52A1\u63CF\u8FF0\u548C\u6709\u6548\u65E5\u671F\u3002\u622A\u6B62\u4E0D\u5F97\u65E9\u4E8E\u5F00\u59CB\u3002") : t("Enter a description and an end time after the start.", "\u8BF7\u8F93\u5165\u4EFB\u52A1\u63CF\u8FF0\uFF0C\u5E76\u8BA9\u622A\u6B62\u65F6\u95F4\u665A\u4E8E\u5F00\u59CB\u65F6\u95F4\u3002");
        return;
      }
      const extra = {};
      for (const [field, { picker, initial }] of extras) {
        const { stamp, valid: valid2 } = picker.read();
        if (!valid2) {
          error.textContent = t("Use YYYY-MM-DD or YYYY-MM-DD HH:mm for the extra dates.", "\u5176\u4ED6\u65E5\u671F\u8BF7\u4F7F\u7528 YYYY-MM-DD \u6216 YYYY-MM-DD HH:mm\u3002");
          return;
        }
        const value = stamp && writeStamp(stamp);
        if (value !== initial) extra[field] = value;
      }
      const recurrence = repeat.read();
      if (!recurrence.valid) {
        error.textContent = t("Enter a valid recurrence rule.", "\u8BF7\u8F93\u5165\u6709\u6548\u7684\u91CD\u590D\u89C4\u5219\u3002");
        return;
      }
      if (recurrence.value !== originalRepeat) extra.repeat = recurrence.value || null;
      submit.disabled = true;
      try {
        await this.save({ ...draft, extra });
        this.close();
      } catch (failure) {
        error.textContent = failure instanceof Error ? failure.message : String(failure);
      } finally {
        submit.disabled = false;
      }
    };
    if (!this.existing) title.focus();
  }
  onClose() {
    for (const picker of this.datePickers) picker.close();
    this.datePickers.length = 0;
    this.contentEl.empty();
  }
};
var CreateJournalDialog = class extends import_obsidian5.Modal {
  constructor(app, name, period, respond) {
    super(app);
    this.name = name;
    this.period = period;
    this.respond = respond;
  }
  name;
  period;
  respond;
  accepted = false;
  onOpen() {
    const title = this.period === "day" ? t("New Daily Note", "\u521B\u5EFA\u65E5\u8BB0\uFF1F") : t("New Weekly Note", "\u521B\u5EFA\u5468\u8BB0\uFF1F");
    this.modalEl.setAttribute("aria-label", title);
    this.contentEl.createEl("h2", { text: title });
    this.contentEl.createEl("p", { text: t(`File ${this.name} does not exist. Would you like to create it?`, `\u300C${this.name}\u300D\u5C1A\u672A\u521B\u5EFA\u3002\u8981\u521B\u5EFA\u8FD9\u7BC7\u7B14\u8BB0\u5417\uFF1F`) });
    const footer = this.contentEl.createDiv({ cls: "modal-button-container" });
    footer.createEl("button", { type: "button", text: t("Never mind", "\u53D6\u6D88") }).addEventListener("click", () => this.close());
    const create = footer.createEl("button", { type: "button", text: t("Create", "\u521B\u5EFA"), cls: "mod-cta" });
    create.addEventListener("click", () => {
      if (this.accepted) return;
      this.accepted = true;
      create.disabled = true;
      this.contentEl.setAttribute("aria-busy", "true");
      this.respond(true);
    });
  }
  onClose() {
    this.contentEl.empty();
    if (!this.accepted) this.respond(false);
  }
};
var DeleteDialog = class extends import_obsidian5.Modal {
  constructor(app, taskTitle, confirm) {
    super(app);
    this.taskTitle = taskTitle;
    this.confirm = confirm;
  }
  taskTitle;
  confirm;
  onOpen() {
    this.setTitle(t("Delete task?", "\u5220\u9664\u4EFB\u52A1\uFF1F"));
    this.contentEl.createEl("p", { text: this.taskTitle });
    this.contentEl.createEl("p", { text: t("This removes the task line from its Markdown note.", "\u8FD9\u4F1A\u4ECE Markdown \u7B14\u8BB0\u4E2D\u5220\u9664\u8FD9\u884C\u4EFB\u52A1\u3002") });
    const footer = this.contentEl.createDiv({ cls: "modal-button-container" });
    footer.createEl("button", { text: t("Cancel", "\u53D6\u6D88") }).addEventListener("click", () => this.close());
    const button = footer.createEl("button", { text: t("Delete", "\u5220\u9664"), cls: "mod-warning" });
    button.addEventListener("click", () => {
      button.disabled = true;
      void this.confirm().then(() => this.close()).catch((error) => {
        new import_obsidian5.Notice(error instanceof Error ? error.message : String(error));
      }).finally(() => {
        button.disabled = false;
      });
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var TaskNoteNameDialog = class extends import_obsidian5.Modal {
  constructor(app, respond) {
    super(app);
    this.respond = respond;
  }
  respond;
  name;
  onOpen() {
    this.setTitle(t("Enter Note Name", "\u8F93\u5165\u7B14\u8BB0\u540D\u79F0"));
    const form = this.contentEl.createEl("form");
    const input = form.createEl("input", { type: "text", cls: "ecn-dialog-input", attr: {
      required: "",
      placeholder: t("Task title is used as the alias", "\u8BF7\u8F93\u5165\u7B14\u8BB0\u540D\u79F0(\u4EFB\u52A1\u63CF\u8FF0\u4E3A\u7B14\u8BB0\u522B\u540D)")
    } });
    const buttons = form.createDiv({ cls: "modal-button-container" });
    buttons.createEl("button", { type: "button", text: t("Cancel", "\u53D6\u6D88") }).addEventListener("click", () => this.close());
    buttons.createEl("button", { type: "submit", cls: "mod-cta", text: t("OK", "\u786E\u5B9A") });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.name = input.value.trim();
      if (this.name) this.close();
    });
    input.focus();
  }
  onClose() {
    this.contentEl.empty();
    this.respond(this.name);
  }
};
var TimelineLabelsDialog = class extends import_obsidian5.Modal {
  constructor(app, labels, save) {
    super(app);
    this.labels = labels;
    this.save = save;
  }
  labels;
  save;
  onOpen() {
    this.setTitle(t("Edit labels", "\u7F16\u8F91\u6807\u7B7E"));
    const form = this.contentEl.createEl("form");
    const input = form.createEl("textarea", { cls: "ecn-dialog-input", attr: {
      rows: "6",
      "aria-label": t("Timeline labels", "\u65F6\u95F4\u7EBF\u6807\u7B7E"),
      placeholder: "#task #557FBA"
    } });
    input.value = formatLabels(this.labels);
    const error = form.createDiv({ cls: "ecn-error", attr: { role: "alert" } });
    const buttons = form.createDiv({ cls: "modal-button-container" });
    buttons.createEl("button", { type: "button", text: t("Cancel", "\u53D6\u6D88") }).addEventListener("click", () => this.close());
    const submit = buttons.createEl("button", { type: "submit", cls: "mod-cta", text: t("Save", "\u4FDD\u5B58") });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const labels = parseLabelText(input.value);
      if (!labels) {
        error.textContent = t("Enter a tag and a color such as #task #557FBA.", "\u8BF7\u6309\u300C#\u4EFB\u52A1 #557FBA\u300D\u7684\u683C\u5F0F\u6BCF\u884C\u586B\u5199\u4E00\u4E2A\u6807\u7B7E\u3002");
        return;
      }
      submit.disabled = true;
      void this.save(labels).then(() => this.close()).catch((failure) => {
        error.textContent = failure instanceof Error ? failure.message : String(failure);
      }).finally(() => {
        submit.disabled = false;
      });
    });
  }
  onClose() {
    this.contentEl.empty();
  }
};
var nextRangePopoverId = 0;
var RangePopover = class {
  constructor(anchor, range, usual, save, dismissed) {
    this.anchor = anchor;
    this.range = range;
    this.usual = usual;
    this.save = save;
    this.dismissed = dismissed;
  }
  anchor;
  range;
  usual;
  save;
  dismissed;
  form;
  listeners;
  saving = false;
  open(parent, timeline, openedWithMouse) {
    const title = t("Timeline display range", "\u65F6\u95F4\u7EBF\u663E\u793A\u8303\u56F4");
    const id = `ecn-range-${++nextRangePopoverId}`;
    const form = parent.createEl("form", { cls: "ecn-range-popup", attr: {
      id,
      role: "dialog",
      "aria-labelledby": `${id}-title`,
      "aria-busy": "false"
    } });
    this.form = form;
    this.anchor.setAttribute("aria-expanded", "true");
    this.anchor.setAttribute("aria-controls", id);
    const heading = form.createDiv({ cls: "ecn-range-heading" });
    heading.createEl("h3", { text: title, attr: { id: `${id}-title` } });
    const closeLabel = t("Close settings", "\u5173\u95ED\u8BBE\u7F6E");
    const dismiss = heading.createEl("button", { cls: "ecn-range-close clickable-icon", attr: { type: "button", "aria-label": closeLabel, title: closeLabel } });
    (0, import_obsidian5.setIcon)(dismiss, "x");
    dismiss.addEventListener("click", () => this.close());
    const fields2 = form.createDiv({ cls: "ecn-range-fields" });
    const select = (label, key, first) => {
      const field = fields2.createEl("label", { text: label });
      const input = field.createEl("select", { attr: { name: key } });
      const regular = Array.from({ length: DAY_MINUTES / STEP }, (_, i) => first + i * STEP);
      const choices3 = [.../* @__PURE__ */ new Set([...regular, this.range[key], this.usual[key]])].sort((a, b) => a - b);
      for (const minute of choices3) input.createEl("option", { value: String(minute), text: clock(minute) });
      input.value = String(this.range[key]);
      return input;
    };
    const start = select(t("Start time", "\u5F00\u59CB\u65F6\u95F4"), "start", 0);
    const end = select(t("End time", "\u7ED3\u675F\u65F6\u95F4"), "end", STEP);
    const presets = form.createDiv({ cls: "ecn-range-presets", attr: { role: "group", "aria-label": t("Time presets", "\u5FEB\u6377\u65F6\u6BB5") } });
    const actions = form.createDiv({ cls: "ecn-range-actions" });
    const summary = actions.createDiv({ cls: "ecn-range-summary" });
    const duration = summary.createEl("output");
    const error = summary.createEl("p", { cls: "ecn-range-error", attr: { id: `${id}-error`, role: "status" } });
    const button = actions.createEl("button", { cls: "ecn-range-save", attr: { type: "submit" } });
    const read = () => saneRange({ start: Number(start.value), end: Number(end.value) });
    const choices2 = [
      { range: this.usual, button: presets.createEl("button", { text: `${t("Usual", "\u5E38\u7528")} ${clock(this.usual.start)}\u2013${clock(this.usual.end)}`, attr: { type: "button" } }) },
      { range: allDay, button: presets.createEl("button", { text: t("All day", "\u5168\u5929"), attr: { type: "button" } }) }
    ];
    const update = (message = "") => {
      const range = read();
      const length = range ? range.end - range.start : 0;
      const hours = Math.floor(length / 60);
      const minutes = length % 60;
      const amount = [hours && t(`${hours}h`, `${hours} \u5C0F\u65F6`), minutes && t(`${minutes}m`, `${minutes} \u5206\u949F`)].filter(Boolean).join(" ");
      duration.value = t(`Shows ${amount}`, `\u663E\u793A ${amount}`);
      error.textContent = message || (range ? "" : t("End time must be after start time", "\u7ED3\u675F\u65F6\u95F4\u9700\u665A\u4E8E\u5F00\u59CB\u65F6\u95F4"));
      error.hidden = !error.textContent;
      duration.hidden = !error.hidden;
      if (range) {
        end.removeAttribute("aria-invalid");
        end.removeAttribute("aria-describedby");
      } else {
        end.setAttribute("aria-invalid", "true");
        end.setAttribute("aria-describedby", error.id);
      }
      form.setAttribute("aria-busy", String(this.saving));
      button.textContent = this.saving ? t("Saving", "\u4FDD\u5B58\u4E2D") : t("Save", "\u4FDD\u5B58");
      button.disabled = this.saving || !range;
      for (const control of [start, end, dismiss]) control.disabled = this.saving;
      for (const choice of choices2) {
        choice.button.disabled = this.saving;
        choice.button.setAttribute("aria-pressed", String(choice.range.start === range?.start && choice.range.end === range.end));
      }
    };
    for (const field of [start, end]) field.addEventListener("change", () => update());
    for (const choice of choices2) choice.button.addEventListener("click", () => {
      start.value = String(choice.range.start);
      end.value = String(choice.range.end);
      update();
    });
    const commit = async () => {
      const range = read();
      if (!range || this.saving) return;
      this.saving = true;
      update();
      try {
        await this.save(range, range.start === 0 && range.end === DAY_MINUTES ? this.usual : range);
      } catch (failure) {
        this.saving = false;
        update(t("Could not save. Try again.", "\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5"));
        console.error("EssorN Calendar could not save the timeline display range.", failure);
        return;
      }
      this.saving = false;
      this.close();
    };
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void commit();
    });
    update();
    this.watchDismissal(form, parent, timeline, openedWithMouse);
    start.focus({ preventScroll: true });
  }
  watchDismissal(form, parent, timeline, openedWithMouse) {
    this.listeners = new AbortController();
    const { signal } = this.listeners;
    const { doc, win } = form;
    const capture = { signal, capture: true };
    let outsideTimer;
    const stopTimer = () => {
      win.clearTimeout(outsideTimer);
      outsideTimer = void 0;
    };
    const startTimer = () => {
      if (outsideTimer !== void 0 || this.saving) return;
      outsideTimer = win.setTimeout(() => {
        outsideTimer = void 0;
        this.close(parent.contains(doc.activeElement));
      }, 3e3);
    };
    signal.addEventListener("abort", stopTimer, { once: true });
    const track = (event) => {
      if (event.pointerType !== "mouse") return;
      if (form.contains(event.target)) stopTimer();
      else startTimer();
    };
    const dismiss = (event) => {
      const target = event.target;
      if (parent.contains(target)) {
        if (form.contains(target)) stopTimer();
        return;
      }
      if (event.button === 0 && timeline.contains(target)) {
        event.preventDefault();
        event.stopPropagation();
        if (event.type === "pointerdown") return;
      }
      this.close(false);
    };
    doc.addEventListener("pointerdown", dismiss, capture);
    doc.addEventListener("click", dismiss, capture);
    doc.addEventListener("pointerover", track, capture);
    doc.addEventListener("pointermove", track, capture);
    doc.addEventListener("pointerout", (event) => {
      if (event.pointerType !== "mouse" || event.relatedTarget) return;
      const { left, right, top, bottom } = form.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) startTimer();
    }, capture);
    doc.addEventListener("focusin", (event) => {
      if (!parent.contains(event.target)) this.close(false);
    }, { signal });
    parent.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      this.close();
    }, { signal });
    if (openedWithMouse && !form.matches(":hover")) startTimer();
  }
  close(focus = true, force = false) {
    const form = this.form;
    if (!form || this.saving && !force) return;
    this.form = void 0;
    this.listeners?.abort();
    this.listeners = void 0;
    form.remove();
    this.anchor.setAttribute("aria-expanded", "false");
    this.anchor.removeAttribute("aria-controls");
    if (focus && this.anchor.isConnected) this.anchor.focus({ preventScroll: true });
    this.dismissed();
  }
};

// src/gestures.ts
var HOLD_MS = 440;
var TOUCH_HOLD_MS = 500;
var DRAG_PIXELS = 5;
function pickGesture(onCard, edge, keys) {
  if (!onCard) return keys.altKey || keys.metaKey || keys.ctrlKey ? void 0 : "create";
  if (keys.altKey) return "alt-move";
  if (keys.metaKey || keys.ctrlKey) return "move";
  if (edge === "start" || edge === "end") return edge;
  return keys.pointerType === "touch" ? "touch" : "create";
}
function slotAt(minute, hours) {
  const last = Math.ceil(hours.end / STEP) * STEP - STEP;
  const slot = Math.min(Math.floor(minute / STEP) * STEP, last);
  return { start: Math.max(hours.start, slot), end: Math.min(hours.end, Math.max(slot + STEP, hours.start + 1)) };
}
function extendSlot(anchor, to, hours) {
  const edge = clamp(snap(to), hours.start, hours.end);
  return { start: Math.min(anchor.start, edge), end: Math.max(anchor.end, edge) };
}
function cardCreationRange(at, hours, edge, cursor) {
  if (cursor !== void 0) {
    const start2 = clamp(edge ?? snap(at), hours.start, hours.end);
    const end = clamp(snap(cursor), hours.start, hours.end);
    if (start2 !== end) return { start: Math.min(start2, end), end: Math.max(start2, end) };
  }
  if (edge === void 0) return slotAt(Math.min(at, cursor ?? at), hours);
  const start = clamp(edge, hours.start, Math.max(hours.start, hours.end - STEP));
  return { start, end: Math.min(hours.end, start + STEP) };
}
function resizeRange(edge, to, hours, original, fine = false) {
  const step = fine ? 5 : STEP;
  const minute = clamp(Math.round(to / step) * step, hours.start, hours.end);
  return edge === "start" ? { start: Math.max(hours.start, Math.min(minute, original.end - STEP)), end: original.end } : { start: original.start, end: Math.min(hours.end, Math.max(minute, original.start + STEP)) };
}
function placeTaskInterval(original, target) {
  const length = original.end - original.start;
  const acrossMidnight = Math.floor(original.start / DAY_MINUTES) !== Math.floor(original.end / DAY_MINUTES);
  const start = acrossMidnight && original.point === void 0 ? target : clamp(target, 0, DAY_MINUTES - length);
  return { start, end: start + length };
}
function dragPlacement(interval, segment, from, to) {
  const target = Math.min(DAY_MINUTES - STEP, snap(segment.start + to - from));
  if (interval.start < segment.start) {
    const shift = target - segment.start;
    return {
      preview: { start: target, end: Math.min(DAY_MINUTES, segment.end + shift) },
      placement: { start: interval.start + shift, end: interval.end + shift }
    };
  }
  const placement = placeTaskInterval(interval, target);
  return { preview: { start: placement.start, end: Math.min(DAY_MINUTES, placement.end) }, placement };
}
function creationRange(press) {
  if (press.block && !press.active && !press.held) return;
  return press.range ?? press.anchor;
}
function marqueeBounds(grid, startX, startY, x, y) {
  return {
    left: clamp(Math.min(startX, x), grid.left, grid.right),
    right: clamp(Math.max(startX, x), grid.left, grid.right),
    top: clamp(Math.min(startY, y), grid.top, grid.bottom),
    bottom: clamp(Math.max(startY, y), grid.top, grid.bottom)
  };
}
function touchesCard(area, card) {
  return area.right > area.left && area.bottom > area.top && card.left < area.right && card.right > area.left && card.top < area.bottom && card.bottom > area.top;
}
function groupDelta(ranges, from, to, hours) {
  const first = Math.min(...ranges.map(({ start }) => start));
  const last = Math.max(...ranges.map(({ end }) => end));
  const earliest = Math.ceil(Math.min(0, hours.start - first) / STEP) * STEP;
  const latest = Math.floor(Math.max(0, hours.end - last) / STEP) * STEP;
  return clamp(snap(to - from), earliest, latest);
}
function cardClickMode(keys, allowAltOpen) {
  if (keys.shiftKey) return;
  if (keys.altKey) return allowAltOpen ? "alt" : void 0;
  if (keys.metaKey) return "command";
  if (keys.ctrlKey) return "control";
  return "plain";
}

// src/month.ts
var import_obsidian6 = require("obsidian");
var monthModifier = import_obsidian6.Platform.isMacOS ? "Meta" : "Control";
var withMonthModifier = (event) => monthModifier === "Meta" ? event.metaKey : event.ctrlKey;
var emojiTag = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u2190-\u21ff]|[0-9#*]\uFE0F?\u20e3/u;
function selectMonthNote(panel, selection) {
  const key = selection && `${selection.period}-${selection.day}`;
  for (const button of panel.querySelectorAll("[data-journal]")) {
    button.setAttribute("aria-pressed", String(button.dataset.journal === key));
  }
}
function journalIndicator(button, label) {
  const dots = button.createSpan({ cls: "ecn-month-dots", attr: { "aria-hidden": "true" } });
  let previous;
  return (note) => {
    if (!previous && !note) return;
    if (!!previous !== !!note) button.toggleClass("has-note", !!note);
    if (button.dataset.date !== void 0) {
      const tags = (note?.tags ?? []).map((tag) => tag.replace(/^#/, ""));
      const text = tags.filter((tag) => !emojiTag.test(tag)).join(" ");
      if (button.dataset.tags !== text) button.dataset.tags = text;
      const emoji = tags.find((tag) => emojiTag.test(tag));
      if (button.dataset.emojiTag !== emoji) {
        if (emoji) button.dataset.emojiTag = emoji;
        else delete button.dataset.emojiTag;
      }
    }
    if (!!previous?.hasTasks !== !!note?.hasTasks) {
      button.setAttribute("aria-label", note?.hasTasks ? t(`${label} \xB7 Open tasks`, `${label} \xB7 \u6709\u672A\u5B8C\u6210\u4EFB\u52A1`) : label);
    }
    if (previous?.words !== note?.words || previous?.hasTasks !== note?.hasTasks) {
      dots.empty();
      for (let index = 0; index < (note?.words ?? 0); index++) dots.createSpan({ cls: "ecn-month-dot" });
      if (note?.hasTasks) dots.createSpan({ cls: "ecn-month-dot is-task" });
    }
    previous = note;
  };
}
function renderMonth(parent, month, selected, options, actions) {
  const panel = parent.createDiv({ cls: "ecn-month" });
  const header = panel.createDiv({ cls: "ecn-month-heading" });
  const title = header.createEl("h2", { attr: { "aria-live": "polite" } });
  const locale = normalizeMonthSettings({ locale: options.locale })?.locale ?? language;
  const monthFormat = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short" });
  const displayedMonth = calendarDate(month);
  const today = dateKey(/* @__PURE__ */ new Date());
  const reset = () => actions.browse(shiftMonth(today, 0));
  const resetLabel = t("Return to the current month", "\u56DE\u5230\u672C\u6708");
  const titleButton = title.createEl("button", { attr: {
    type: "button",
    "aria-label": `${monthFormat.format(displayedMonth)} \xB7 ${resetLabel}`,
    "data-ecn-focus": "month-title"
  } });
  for (const part of monthFormat.formatToParts(displayedMonth)) {
    const cls = part.type === "year" ? "ecn-month-year" : part.type === "month" ? "ecn-month-name" : void 0;
    titleButton.createSpan({ cls, text: part.value, attr: part.type === "month" ? { lang: locale } : void 0 });
  }
  titleButton.addEventListener("click", reset);
  const nav = header.createEl("nav", { cls: "ecn-nav ecn-month-nav", attr: { "aria-label": t("Browse months", "\u5207\u6362\u6708\u4EFD") } });
  const arrow = (icon, label, step, key) => {
    const button = nav.createEl("button", {
      cls: "ecn-icon clickable-icon",
      attr: { type: "button", "aria-label": label, "data-ecn-focus": key }
    });
    (0, import_obsidian6.setIcon)(button, icon);
    (0, import_obsidian6.setTooltip)(button, label);
    button.addEventListener("click", () => actions.browse(shiftMonth(month, step)));
  };
  arrow("chevron-left", t("Previous month", "\u4E0A\u4E2A\u6708"), -1, "previous-month");
  const todayText = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, "day");
  const home = nav.createEl("button", {
    cls: "ecn-today",
    text: todayText,
    attr: { type: "button", lang: locale, "aria-label": resetLabel, "data-ecn-focus": "month-today" }
  });
  home.addEventListener("click", reset);
  arrow("chevron-right", t("Next month", "\u4E0B\u4E2A\u6708"), 1, "next-month");
  const weeks = calendarWeeks(month, options.rule);
  const indicators = /* @__PURE__ */ new Map();
  const attach = (button, day, period, label) => {
    button.dataset.journal = `${period}-${day}`;
    button.setAttribute("aria-label", label);
    indicators.set(button.dataset.journal, journalIndicator(button, label));
    button.addEventListener("click", (event) => actions.open(day, period, withMonthModifier(event)));
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      event.stopPropagation();
      actions.menu(day, period, event);
    });
    let hoverVisit = 0;
    button.addEventListener("pointerover", (event) => {
      const visit = ++hoverVisit;
      const target = event.target;
      if (event.pointerType !== "touch" && withMonthModifier(event) && button.contains(target)) {
        actions.preview(day, period, event, target, () => visit === hoverVisit && button.isConnected && parent.contains(button) && button.contains(target) && button.getClientRects().length > 0);
      }
    });
    const cancelPreview = () => {
      hoverVisit++;
    };
    button.addEventListener("pointerleave", cancelPreview);
    button.addEventListener("pointercancel", cancelPreview);
    button.addEventListener("pointerdown", cancelPreview);
  };
  const table = panel.createEl("table", { cls: "ecn-month-table" });
  const columns = table.createEl("thead").createEl("tr");
  if (options.showWeeks) columns.createEl("th", { cls: "ecn-month-week", text: "W", attr: { scope: "col", "aria-label": t("Week", "\u5468\u6570") } });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  for (const day of weeks[0].days) columns.createEl("th", { text: weekday.format(calendarDate(day)), attr: { scope: "col" } });
  const body = table.createEl("tbody");
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "full" });
  for (const week of weeks) {
    const row = body.createEl("tr");
    if (options.showWeeks) {
      const weekCell = row.createEl("th", { cls: "ecn-month-week", attr: { scope: "row" } });
      const start = week.days[0];
      const weekDate2 = dateFormat.format(calendarDate(start));
      const weekLabel = t(`Open weekly note for week ${week.number}, starting ${weekDate2}`, `\u6253\u5F00\u7B2C ${week.number} \u5468\u5468\u8BB0\uFF08${weekDate2}\u5F00\u59CB\uFF09`);
      const weekButton = weekCell.createEl("button", { cls: "ecn-month-week-button", text: String(week.number), attr: {
        type: "button",
        "data-week": start,
        "data-ecn-focus": `week-${start}`
      } });
      attach(weekButton, start, "week", weekLabel);
    }
    for (const day of week.days) {
      const cell = row.createEl("td");
      const date = calendarDate(day);
      const button = cell.createEl("button", { type: "button", cls: "ecn-month-day", text: String(date.getDate()), attr: {
        type: "button",
        "data-date": day,
        "data-tags": "",
        "data-ecn-focus": `day-${day}`
      } });
      button.toggleClass("is-other-month", day.slice(0, 7) !== month.slice(0, 7));
      if (day === today) button.setAttribute("aria-current", "date");
      attach(button, day, "day", dateFormat.format(date));
    }
  }
  selectMonthNote(panel, selected);
  return {
    panel,
    days: weeks.flatMap((week) => week.days),
    weeks: options.showWeeks ? weeks.map((week) => week.days[0]) : [],
    updateMarks(marks) {
      for (const [key, update] of indicators) update(marks.get(key));
    }
  };
}

// src/month-todos.ts
var import_obsidian7 = require("obsidian");
var headings = {
  overdue: t("Overdue", "\u5DF2\u903E\u671F"),
  today: t("Today", "\u4ECA\u5929"),
  later: t("Later", "\u4EE5\u540E"),
  undated: t("No date", "\u672A\u5B89\u6392\u65E5\u671F")
};
var dateLabel = new Intl.DateTimeFormat(language, { month: "short", day: "numeric" });
var fullDateLabel = new Intl.DateTimeFormat(language, { year: "numeric", month: "short", day: "numeric" });
function renderMonthTodos(app, panel, actions, collapsed) {
  const section = panel.createDiv({ cls: "ecn-todos" });
  const header = section.createDiv({ cls: "ecn-todo-head" });
  header.createEl("h3", { text: t("All tasks", "\u5168\u90E8\u5F85\u529E") });
  const total = header.createSpan({ cls: "ecn-todo-total", attr: { "aria-live": "polite" } });
  const list = section.createDiv({ cls: "ecn-todo-list" });
  const setLinkMode = (active) => list.classList.toggle("is-link-mode", active);
  const syncModifier = (event) => setLinkMode(withMonthModifier(event));
  list.addEventListener("pointerover", syncModifier);
  list.addEventListener("pointermove", syncModifier);
  list.addEventListener("pointerleave", () => setLinkMode(false));
  let shortcut;
  function releaseShortcut(editor) {
    if (!shortcut || editor && shortcut.editor !== editor) return;
    app.keymap.popScope(shortcut.scope);
    shortcut = void 0;
  }
  function createRow(parent, today, todo) {
    const entry = todo?.entry;
    const title = entry ? todoText(entry.task, actions.title(entry)) : "";
    const initialDay = todo ? todo.date ?? null : today;
    let day = initialDay;
    let input;
    let saving = false;
    let picking = false;
    const row = parent.createDiv({ cls: "ecn-todo-row" });
    const check = row.createEl("input", { attr: {
      type: "checkbox",
      "aria-label": t(`Complete ${title}`, `\u5B8C\u6210\u300C${title}\u300D`)
    } });
    check.disabled = !entry;
    const body = row.createDiv({ cls: "ecn-todo-body" });
    const name = body.createEl("button", { cls: "ecn-todo-title", text: title, attr: { type: "button" } });
    const date = row.createEl("button", { cls: "ecn-todo-date", attr: {
      type: "button",
      "aria-haspopup": "dialog",
      "aria-expanded": "false"
    } });
    const field = entry ? todoDateField(entry.task) : "due";
    const label = field === "start" ? t("Start date", "\u5F00\u59CB\u65E5\u671F") : field === "scheduled" ? t("Scheduled date", "\u8BA1\u5212\u65E5\u671F") : t("Due date", "\u622A\u6B62\u65E5\u671F");
    const showDate = () => {
      date.empty();
      date.setAttribute("aria-label", day ? label + " " + day : t("Set date", "\u8BBE\u7F6E\u65E5\u671F"));
      if (!day) {
        (0, import_obsidian7.setIcon)(date, "calendar-plus");
        return;
      }
      const format = day.slice(0, 4) === today.slice(0, 4) ? dateLabel : fullDateLabel;
      const text = day !== today ? format.format(calendarDate(day)) : todo?.minute != null ? clock(todo.minute) : headings.today;
      (0, import_obsidian7.setIcon)(date.createSpan({ cls: "ecn-todo-date-icon", attr: { "aria-hidden": "true" } }), "calendar-days");
      date.createSpan({ cls: "ecn-todo-date-label", text });
    };
    showDate();
    const finish = () => {
      const editor = input;
      input = void 0;
      if (editor) releaseShortcut(editor);
      editor?.remove();
      body.querySelector(".ecn-todo-error")?.remove();
      row.removeClass("is-editing");
      name.hidden = false;
      if (!entry) row.remove();
      update();
    };
    const commit = async (complete = false, selected = day) => {
      if (saving || picking) return;
      const text = input?.value.trim() ?? "";
      const description = text && text !== input?.defaultValue ? text : void 0;
      const unchanged = !description && selected === initialDay;
      if (!entry && !text || unchanged && !complete) {
        finish();
        return;
      }
      saving = true;
      row.addClass("is-editing");
      if (input) input.readOnly = true;
      check.disabled = date.disabled = true;
      body.querySelector(".ecn-todo-error")?.remove();
      try {
        if (description && taskTags(description.split("\n", 1)[0]).length > 1) {
          throw new Error(t("Enter just one task label.", "\u6BCF\u4E2A\u4EFB\u52A1\u53EA\u80FD\u8BBE\u7F6E\u4E00\u4E2A\u6807\u7B7E\u3002"));
        }
        if (entry) {
          if (complete && unchanged) await actions.complete(entry);
          else await actions.edit(entry, description, selected, complete);
        } else if (!await actions.add(text, selected)) return;
        finish();
      } catch (failure) {
        if (!input) row.removeClass("is-editing");
        body.createDiv({
          cls: "ecn-todo-error",
          attr: { role: "alert" },
          text: failure instanceof Error ? failure.message : String(failure)
        });
      } finally {
        saving = false;
        check.checked = false;
        check.disabled = !entry;
        date.disabled = false;
        if (input) input.readOnly = false;
      }
    };
    const edit = (caret) => {
      if (saving || input) return;
      row.addClass("is-editing");
      name.hidden = true;
      const editor = body.createEl("textarea", { cls: "ecn-todo-input", attr: {
        rows: "1",
        placeholder: t("Enter a task", "\u8F93\u5165\u5F85\u529E\u5185\u5BB9"),
        "aria-label": t("Description", "\u5F85\u529E\u5185\u5BB9")
      } });
      input = editor;
      editor.defaultValue = entry ? todoText(entry.task, editorTaskDescription(entry.task, actions.prefix, true)) : "";
      const scope = new import_obsidian7.Scope(app.scope);
      scope.register(["Mod"], "Enter", (event) => {
        if (event.target !== editor) return;
        if (!event.isComposing) void commit();
        return false;
      });
      const bindShortcut = () => {
        if (shortcut?.editor === editor) return;
        releaseShortcut();
        app.keymap.pushScope(scope);
        shortcut = { editor, scope };
      };
      editor.addEventListener("focus", bindShortcut);
      editor.addEventListener("blur", () => releaseShortcut(editor));
      editor.addEventListener("keydown", (event) => {
        if (event.isComposing || event.key !== "Escape" && event.key !== "Enter") return;
        event.stopPropagation();
        if (event.key === "Enter" && !withMonthModifier(event)) return;
        event.preventDefault();
        if (saving || picking) return;
        if (event.key === "Escape") finish();
        else void commit();
      });
      editor.focus({ preventScroll: true });
      if (editor.doc.activeElement === editor) bindShortcut();
      const offset = title.indexOf(editor.value);
      const position = caret !== void 0 && offset >= 0 ? Math.max(0, caret - offset) : editor.value.length;
      editor.setSelectionRange(position, position);
    };
    row.addEventListener("focusout", (event) => {
      if (input && !row.contains(event.relatedTarget)) void commit();
    });
    check.addEventListener("change", () => {
      void commit(true);
    });
    date.addEventListener("click", (event) => {
      if (saving || picking) return;
      event.preventDefault();
      picking = true;
      row.addClass("is-editing");
      pickTodoDate(panel, date, day, (choice) => {
        picking = false;
        if (choice !== void 0) {
          if (entry) {
            void commit(false, choice);
            return;
          }
          day = choice;
          showDate();
        }
        if (!input) {
          finish();
          return;
        }
        if (choice !== void 0 || row.contains(row.doc.activeElement)) input.focus({ preventScroll: true });
        else void commit();
      });
    });
    if (!entry) {
      list.prepend(row);
      list.scrollTop = 0;
      edit();
      return row;
    }
    name.addEventListener("click", (event) => {
      if (withMonthModifier(event)) {
        actions.open(entry);
        return;
      }
      const caret = event.detail > 0 ? name.doc.caretPositionFromPoint?.(event.clientX, event.clientY) : null;
      edit(caret && name.contains(caret.offsetNode) ? caret.offset : void 0);
    });
    row.addEventListener("contextmenu", (event) => {
      if (row.hasClass("is-editing")) return;
      event.preventDefault();
      event.stopPropagation();
      actions.menu(entry, event);
    });
    return row;
  }
  header.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const menu = new import_obsidian7.Menu().setUseNativeMenu(false);
    menu.addItem((item) => item.setTitle(t("Add task", "\u65B0\u589E\u5F85\u529E")).onClick(() => {
      const draft = list.querySelector(":scope > .ecn-todo-row .ecn-todo-input");
      if (draft) draft.focus();
      else if (list.isConnected) createRow(list, dateKey(/* @__PURE__ */ new Date()));
    }));
    menu.showAtPosition({ x: event.clientX, y: event.clientY }, header.doc);
  });
  const sections = todoGroups.map((group) => {
    const block = list.createDiv({ cls: "ecn-todo-group", attr: { "data-group": group } });
    const toggle = block.createEl("button", { cls: "ecn-todo-toggle", attr: { type: "button" } });
    const chevron = toggle.createSpan();
    (0, import_obsidian7.setIcon)(chevron, "chevron-down");
    toggle.createSpan({ text: headings[group] });
    const count = toggle.createSpan({ cls: "ecn-todo-count" });
    const rows = block.createDiv({ cls: "ecn-todo-rows" });
    const expand = () => {
      rows.hidden = collapsed.has(group);
      toggle.setAttribute("aria-expanded", String(!rows.hidden));
    };
    expand();
    toggle.addEventListener("click", () => {
      if (collapsed.has(group)) collapsed.delete(group);
      else collapsed.add(group);
      expand();
    });
    const rendered = /* @__PURE__ */ new Map();
    return { group, update(items, today) {
      const incoming = new Map(items.map((item) => [
        taskKey(item.entry) + (item.entry.task.duplicateLines?.join(",") ?? ""),
        item
      ]));
      for (const [key, row] of rendered) {
        if (row.hasClass("is-editing") && !incoming.has(key)) return;
      }
      if (block.hidden !== !items.length) block.hidden = !items.length;
      if (count.textContent !== String(items.length)) count.textContent = String(items.length);
      for (const [key, row] of rendered) {
        if (incoming.has(key)) continue;
        row.remove();
        rendered.delete(key);
      }
      let next = rows.firstElementChild;
      for (const [key, item] of incoming) {
        let row = rendered.get(key);
        if (!row) {
          row = createRow(rows, today, item);
          rendered.set(key, row);
        }
        if (row !== next) rows.insertBefore(row, next);
        next = row.nextElementSibling;
      }
    } };
  });
  const empty = list.createDiv({ cls: "ecn-todo-empty", text: t("No open tasks", "\u6682\u65E0\u5F85\u529E") });
  const update = () => {
    const today = dateKey(/* @__PURE__ */ new Date());
    const grouped = groupTodos(actions.entries(), today);
    let size = 0;
    for (const section2 of sections) {
      const items = grouped[section2.group];
      size += items.length;
      section2.update(items, today);
    }
    if (total.textContent !== String(size)) total.textContent = String(size);
    if (empty.hidden !== size > 0) empty.hidden = size > 0;
  };
  update();
  return { update, list, setLinkMode, dispose: () => releaseShortcut() };
}

// src/task-menu.ts
var import_obsidian8 = require("obsidian");
var openMenus = /* @__PURE__ */ new WeakMap();
var dismissedByPress = /* @__PURE__ */ new WeakSet();
function taskMenuBlocksPointer(doc, event) {
  return openMenus.has(doc) || event !== void 0 && dismissedByPress.has(event);
}
function openTaskMenu(doc, anchor, groups) {
  openMenus.get(doc)?.();
  const byMouse = "clientX" in anchor;
  const win = doc.defaultView;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const sheet = import_obsidian8.Platform.isPhone;
  const backdrop = sheet ? doc.body.createDiv({ cls: "ecn-task-menu-backdrop" }) : void 0;
  const menu = doc.body.createDiv({ cls: "ecn-task-menu", attr: { role: "menu", "aria-label": t("Task actions", "\u4EFB\u52A1\u64CD\u4F5C") } });
  if (sheet) {
    menu.addClass("is-sheet");
    menu.createDiv({ cls: "ecn-task-menu-grabber", attr: { "aria-hidden": "true" } });
  }
  const close = (restoreFocus = false) => {
    if (listeners.signal.aborted) return;
    listeners.abort();
    openMenus.delete(doc);
    backdrop?.remove();
    if (restoreFocus && !byMouse && anchor.isConnected) anchor.focus({ preventScroll: true });
    if (sheet || win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      menu.remove();
      return;
    }
    menu.inert = true;
    const style = win.getComputedStyle(menu);
    const animation = menu.animate([
      { opacity: style.opacity, transform: style.transform },
      { opacity: 0, transform: "translateY(-2px) scale(.97)" }
    ], { duration: 120, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "forwards" });
    const remove = () => menu.remove();
    void animation.finished.then(remove, remove);
  };
  openMenus.set(doc, close);
  const items = [];
  for (const group of groups) {
    if (!group.length) continue;
    const section = menu.createDiv({ cls: "ecn-task-menu-group", attr: { role: "group" } });
    for (const action of group) {
      const button = section.createEl("button", { type: "button", cls: "ecn-task-menu-item", attr: {
        role: action.checked === void 0 ? "menuitem" : "menuitemcheckbox"
      } });
      button.tabIndex = -1;
      if (action.checked !== void 0) button.setAttribute("aria-checked", String(action.checked));
      if (action.icon) (0, import_obsidian8.setIcon)(button.createSpan({ cls: "ecn-task-menu-icon", attr: { "aria-hidden": "true" } }), action.icon);
      button.createSpan({ cls: "ecn-task-menu-label", text: action.title });
      button.addEventListener("click", () => {
        close(true);
        action.run();
      });
      items.push(button);
    }
  }
  if (!sheet) {
    const point = byMouse ? { x: anchor.clientX, y: anchor.clientY } : anchor.getBoundingClientRect();
    const x = point.x;
    const y = byMouse ? point.y : anchor.getBoundingClientRect().bottom;
    const padding = 8;
    const { height, width } = menu.getBoundingClientRect();
    menu.style.left = `${x + width > win.innerWidth - padding ? Math.max(padding, x - width) : x}px`;
    menu.style.top = `${y + height > win.innerHeight - padding ? Math.max(padding, y - height) : y}px`;
  }
  if (!byMouse) items[0]?.focus();
  doc.addEventListener("pointerdown", (event) => {
    if (menu.contains(event.target)) return;
    dismissedByPress.add(event);
    close();
  }, { ...options, capture: true });
  doc.addEventListener("keydown", (event) => {
    const key = event.key;
    if (key === "Escape" || key === "Tab") {
      if (key === "Escape") event.preventDefault();
      close(true);
      return;
    }
    if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Home" && key !== "End") return;
    event.preventDefault();
    const current = items.indexOf(doc.activeElement);
    let next = 0;
    if (key === "End" || key === "ArrowUp" && current < 0) next = items.length - 1;
    else if (key === "ArrowUp") next = (current + items.length - 1) % items.length;
    else if (key === "ArrowDown") next = (current + 1) % items.length;
    items[next]?.focus();
  }, options);
  win.addEventListener("blur", () => close(), options);
  return () => close();
}

// src/task-tooltip.ts
var tagColors = ["blue", "green", "orange", "yellow", "purple", "pink"];
var CardTooltip = class {
  anchor;
  tooltip;
  pending;
  fading;
  get target() {
    return this.anchor;
  }
  retarget(card) {
    if (this.anchor) this.anchor = card;
  }
  schedule(card, entry, label, tag) {
    if (this.anchor === card) return;
    this.stopTimer();
    this.anchor = card;
    const win = card.win;
    this.pending = { win, timer: win.setTimeout(() => {
      this.pending = void 0;
      if (this.anchor?.isConnected) this.show(this.anchor, entry, label, tag);
      else this.clear();
    }, 400) };
  }
  dismiss(win, delay = 100) {
    this.anchor = void 0;
    this.stopTimer();
    const popup = this.tooltip;
    if (!popup || this.fading) return;
    const fade = () => {
      this.pending = void 0;
      const remove = () => {
        popup.remove();
        if (this.tooltip === popup) {
          this.tooltip = void 0;
          this.fading = void 0;
        }
      };
      if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        remove();
        return;
      }
      const style = win.getComputedStyle(popup);
      this.fading = popup.animate([
        { opacity: style.opacity, transform: style.transform },
        { opacity: 0, transform: "translateY(-2px)" }
      ], { duration: 120, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "forwards" });
      this.fading.onfinish = remove;
    };
    if (delay === 0) fade();
    else this.pending = { win, timer: win.setTimeout(fade, delay) };
  }
  stopTimer() {
    if (this.pending) this.pending.win.clearTimeout(this.pending.timer);
    this.pending = void 0;
  }
  clear() {
    this.anchor = void 0;
    this.stopTimer();
    this.fading?.cancel();
    this.fading = void 0;
    this.tooltip?.remove();
    this.tooltip = void 0;
  }
  show(card, { task, path }, label, tag) {
    let popup = this.tooltip;
    if (this.fading || !popup?.isConnected || popup.ownerDocument !== card.doc) {
      this.clear();
      popup = card.doc.body.createDiv({ cls: "ecn-card-tooltip", attr: { "aria-hidden": "true" } });
      this.tooltip = popup;
    } else {
      popup.empty();
    }
    this.anchor = card;
    popup.createDiv({ cls: "ecn-tooltip-title" }).createEl("strong", { text: label.replace(/^🎯\s+/, "") });
    const start = parseStamp(fieldValue(task, "start"));
    const due = parseStamp(fieldValue(task, "due"));
    const current = /* @__PURE__ */ new Date();
    const today = dateKey(current);
    const overdue = due && !isDone(task.status) && (due.minute === null ? due.date < today : compareStamp(due, { date: today, minute: current.getHours() * 60 + current.getMinutes() }) < 0);
    const fields2 = [
      [t("Created", "\u521B\u5EFA"), fieldValue(task, "created")],
      [t("Start", "\u5F00\u59CB"), start ? writeStamp(start) : ""],
      [t("Scheduled", "\u8BA1\u5212"), fieldValue(task, "scheduled")],
      [t("End", "\u622A\u6B62"), due ? writeStamp(due) : "", overdue ? "ecn-tooltip-overdue" : ""],
      [t("Cancelled", "\u53D6\u6D88"), fieldValue(task, "cancelled")],
      [t("Completed", "\u5B8C\u6210"), fieldValue(task, "completion")],
      [t("Repeats", "\u91CD\u590D"), fieldValue(task, "repeat")]
    ].filter(([, value]) => value);
    if (fields2.length) this.rows(popup, fields2);
    if (tag) {
      const group = popup.createDiv({ cls: "ecn-tooltip-details ecn-tooltip-tags" });
      let hash = 0;
      for (let index = 0; index < tag.length; index++) hash = Math.imul(hash, 31) + tag.charCodeAt(index) | 0;
      const pill = group.createSpan({ cls: "ecn-tooltip-tag" });
      pill.style.setProperty("--ecn-tooltip-tag-ink", `var(--ecn-tooltip-tag-${tagColors[Math.abs(hash) % tagColors.length]})`);
      pill.createSpan({ text: "#" + tag });
    }
    const metadata = taskMetadata(task).map(([key, value]) => [key, value || t("(empty)", "(\u7A7A)")]);
    if (metadata.length) this.rows(popup, metadata);
    this.rows(popup, [[t("Location", "\u4F4D\u7F6E"), `${path.split("/").at(-1)?.replace(/\.md$/i, "")}:${task.line + 1}`]], true);
    const rect = card.getBoundingClientRect();
    const gap = 12;
    const margin = 10;
    const width = popup.offsetWidth;
    const targetX = rect.right + gap + width <= card.win.innerWidth ? rect.right + gap : rect.left - width - gap;
    popup.style.left = `${Math.max(margin, Math.min(targetX, card.win.innerWidth - width - margin))}px`;
    popup.style.top = `${Math.max(margin, Math.min(rect.top, card.win.innerHeight - popup.offsetHeight - margin))}px`;
  }
  rows(parent, values, source = false) {
    const group = parent.createDiv({ cls: "ecn-tooltip-details" });
    group.toggleClass("ecn-tooltip-source", source);
    for (const [label, value, cls] of values) {
      const row = group.createDiv({ cls: "ecn-tooltip-row" });
      row.createSpan({ text: label, cls: "ecn-tooltip-label" });
      row.createSpan({ text: value, cls: cls || void 0 });
    }
  }
};

// src/sidebar.ts
var viewTypes = { month: "essorn-calendar-month", timeline: "essorn-calendar-timeline" };
var calendarKinds = ["month", "timeline"];
var CalendarSidebar = class {
  constructor(workspace) {
    this.workspace = workspace;
  }
  workspace;
  openingBoth;
  creating = /* @__PURE__ */ new Map();
  right(kind) {
    return this.workspace.getLeavesOfType(viewTypes[kind]).find((leaf) => leaf.getRoot() === this.workspace.rightSplit);
  }
  ensure(kind) {
    const pending = this.creating.get(kind);
    if (pending) return pending;
    const current = this.right(kind);
    if (current) return Promise.resolve(current);
    const creation = this.create(kind).finally(() => this.creating.delete(kind));
    this.creating.set(kind, creation);
    return creation;
  }
  async create(kind) {
    const other = this.right(kind === "month" ? "timeline" : "month")?.getViewState().state;
    const leaf = this.workspace.getRightLeaf(false);
    if (!leaf) throw new Error(t("The right sidebar is unavailable.", "\u5F53\u524D\u65E0\u6CD5\u6253\u5F00\u53F3\u4FA7\u680F\u3002"));
    try {
      await leaf.setViewState({ type: viewTypes[kind], state: { day: other?.day, month: other?.month } });
      return leaf;
    } catch (error) {
      leaf.detach();
      throw error;
    }
  }
  openBoth() {
    this.openingBoth ??= this.restorePair().finally(() => {
      this.openingBoth = void 0;
    });
    return this.openingBoth;
  }
  async restorePair() {
    const month = this.right("month");
    const timeline = this.right("timeline");
    const showTimeline = month && (!timeline || timeline.view.containerEl.isShown());
    const calendar = await this.ensure("month");
    const clock2 = await this.ensure("timeline");
    await this.workspace.revealLeaf(showTimeline ? clock2 : calendar);
  }
};

// src/timeline.ts
var allDayTransfer = "application/x-essorn-calendar-task";
var minimumGridHeight = 728;
var minimumSlotHeight = 10.86;
var cardToggleDelay = 250;
var cardOpenWindow = 500;
var cardEdgeSelector = ".ecn-card-edge";
var titleSegments = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : void 0;
var CalendarView = class extends import_obsidian9.ItemView {
  constructor(leaf, host, kind) {
    super(leaf);
    this.host = host;
    this.kind = kind;
  }
  host;
  kind;
  hoverPopover = null;
  day = dateKey(/* @__PURE__ */ new Date());
  month = shiftMonth(this.day, 0);
  legacyTab;
  root;
  scroller;
  plane;
  gutter;
  marquee;
  marker;
  clockLabel;
  clockHeight = 0;
  clockMotion = [];
  timelineSize;
  preview;
  previewLabel;
  previewIcon;
  previewKey;
  hoveredSlot;
  tooltip = new CardTooltip();
  hoverPoint;
  rangePopover;
  closeTaskMenu;
  noteNameDialog;
  journalDialog;
  activeJournal;
  activeFileRequest = 0;
  journalNavigationRequest = 0;
  monthGrid;
  monthTodos;
  collapsedTodos = /* @__PURE__ */ new Set();
  todoScroll = 0;
  monthMarksRequest = 0;
  journalPreviewEpoch = 0;
  ticks = /* @__PURE__ */ new Map();
  cardMap = /* @__PURE__ */ new Map();
  allDayId = `ecn-all-day-${crypto.randomUUID()}`;
  expandedAllDay;
  allDaySection;
  allDayDrag;
  dropLine;
  selected = /* @__PURE__ */ new Set();
  pointer;
  moveByClick;
  clicks = /* @__PURE__ */ new Map();
  heldAltClicks = /* @__PURE__ */ new WeakSet();
  timer;
  ignoreUntil = 0;
  needsRefresh = false;
  loaded = false;
  busy = /* @__PURE__ */ new Set();
  lastToday = dateKey(/* @__PURE__ */ new Date());
  getViewType() {
    return viewTypes[this.kind];
  }
  getDisplayText() {
    return this.kind === "month" ? t("Month", "\u6708\u5386") : t("Timeline", "\u65F6\u95F4\u7EBF");
  }
  getIcon() {
    return this.kind === "month" ? "calendar-days" : "clock";
  }
  get labels() {
    return this.host.settings.labels ?? defaultLabels(chinese);
  }
  getState() {
    return { day: this.day, month: this.month };
  }
  async setState(state, result) {
    this.journalNavigationRequest++;
    const validDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(calendarDate(value)) === value;
    if (validDate(state.day)) this.day = state.day;
    this.month = shiftMonth(validDate(state.month) ? state.month : this.day, 0);
    this.legacyTab = state.tab === "month" || state.tab === "timeline" ? state.tab : void 0;
    this.refresh();
    await super.setState(state, result);
  }
  async onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("ecn-content");
    this.root = this.contentEl.createDiv({ cls: "ecn-sidebar" });
    this.loaded = true;
    this.render();
    this.registerDomEvent(this.root.doc, "keydown", (event) => {
      if (event.key === monthModifier) this.monthTodos?.setLinkMode(true);
      this.cancelOnEscape(event);
    }, { capture: true });
    this.registerDomEvent(this.root.doc, "keyup", (event) => this.releaseModifier(event), { capture: true });
    this.registerDomEvent(this.root.win, "blur", () => {
      this.monthTodos?.setLinkMode(false);
      this.journalNavigationRequest++;
      this.journalPreviewEpoch++;
      this.cancelPointer();
      this.endAllDayDrag();
      this.clearClickMove();
      this.clearHover();
    });
    this.registerDomEvent(this.root.win, "focus", () => this.scheduleClock());
    this.registerDomEvent(this.root.doc, "visibilitychange", () => {
      if (!this.root.doc.hidden) this.scheduleClock();
    });
    if (this.kind === "month") {
      this.registerEvent(this.app.workspace.on("file-open", (file) => this.followFile(file)));
      this.registerEvent(this.app.vault.on("rename", (file, previous) => this.followRenamedFile(file, previous)));
      void this.followFile(this.app.workspace.getActiveFile());
    }
    const visibility = new ResizeObserver(() => {
      if (this.loaded && !this.root.isShown()) this.onHidden();
    });
    visibility.observe(this.root);
    this.register(() => visibility.disconnect());
    this.scheduleClock();
  }
  onHidden() {
    this.closeJournalPreview();
    this.cancelPointer();
    this.endAllDayDrag();
    this.clearClickMove();
    this.clearHover();
    this.rangePopover?.close(false);
  }
  scheduleClock() {
    if (!this.loaded) return;
    if (this.timer !== void 0) this.root.win.clearTimeout(this.timer);
    this.tick();
    this.timer = this.root.win.setTimeout(() => this.scheduleClock(), 6e4 - Date.now() % 6e4);
  }
  tick() {
    const today = dateKey(/* @__PURE__ */ new Date());
    if (today !== this.lastToday) {
      if (this.month === shiftMonth(this.lastToday, 0)) this.month = shiftMonth(today, 0);
      if (this.day === this.lastToday) this.day = today;
      this.lastToday = today;
      this.refresh();
    } else if (this.kind === "timeline") this.drawClock();
  }
  async onClose() {
    this.loaded = false;
    this.journalNavigationRequest++;
    this.closeJournalPreview();
    this.monthGrid = void 0;
    this.monthTodos?.dispose();
    this.monthTodos = void 0;
    this.cancelClicks();
    this.cancelPointer();
    this.endAllDayDrag();
    this.clearClickMove();
    this.tooltip.clear();
    this.stopClockMotion();
    this.closeTaskMenu?.();
    this.noteNameDialog?.close();
    this.rangePopover?.close(false, true);
    this.journalDialog?.close();
    this.timelineSize?.disconnect();
    this.timelineSize = void 0;
    if (this.timer !== void 0) this.root.win.clearTimeout(this.timer);
    this.timer = void 0;
    this.cardMap.clear();
    this.selected.clear();
    this.contentEl.empty();
  }
  refresh(reason = "layout") {
    if (!this.loaded) return;
    if (reason === "notes" && this.kind === "month") {
      this.monthTodos?.update();
      if (this.monthGrid) void this.refreshMonthMarks(this.monthGrid);
      return;
    }
    if (this.pointer || this.allDayDrag || this.moveByClick || this.rangePopover || this.clicks.size > 0 || this.busy.size > 0) {
      this.needsRefresh = true;
      return;
    }
    if (this.monthGrid) this.closeJournalPreview();
    this.render(true, reason === "notes");
  }
  refreshJournalSettings() {
    this.journalNavigationRequest++;
    this.journalPreviewEpoch++;
    this.journalDialog?.close();
    if (this.kind === "month") void this.followFile(this.app.workspace.getActiveFile());
    this.refresh();
  }
  addTask() {
    const now = /* @__PURE__ */ new Date();
    const hours = this.host.settings.range;
    const from = clamp(this.day === dateKey(now) ? snap(now.getHours() * 60 + now.getMinutes()) : hours.start, hours.start, hours.end - STEP);
    this.newTask({ start: from, end: Math.min(hours.end, from + 30) });
  }
  switchDay(day) {
    this.selectDay(day);
    this.host.syncDay(day);
  }
  selectDay(day) {
    const month = shiftMonth(day, 0);
    if (this.kind === "month") {
      this.day = day;
      if (month !== this.month) this.showMonth(month);
      return;
    }
    if (day === this.day) return;
    this.journalNavigationRequest++;
    this.cancelClicks();
    this.cancelPointer();
    this.clearClickMove();
    this.selected.clear();
    this.day = day;
    this.month = month;
    this.app.workspace.requestSaveLayout();
    this.render(false);
  }
  showMonth(month) {
    this.journalNavigationRequest++;
    this.closeJournalPreview();
    this.month = month;
    this.app.workspace.requestSaveLayout();
    this.render();
  }
  highlightJournal(selection) {
    this.activeJournal = selection;
    if (this.monthGrid) selectMonthNote(this.monthGrid.panel, selection);
  }
  async followFile(file) {
    const request = ++this.activeFileRequest;
    try {
      const selection = file ? await this.host.store.journalDate(file) : void 0;
      if (this.loaded && request === this.activeFileRequest) this.highlightJournal(selection);
    } catch (error) {
      console.error("EssorN Calendar could not identify the active journal.", error);
      if (this.loaded && request === this.activeFileRequest) this.highlightJournal();
    }
  }
  followRenamedFile(renamed, previous) {
    const active = this.app.workspace.getActiveFile();
    if (active && (active === renamed || active.path.startsWith(`${previous}/`) || active.path.startsWith(`${renamed.path}/`))) {
      return this.followFile(active);
    }
  }
  async revealActiveJournal(file = this.app.workspace.getActiveFile()) {
    if (!this.loaded || !file || file !== this.app.workspace.getActiveFile()) return;
    const request = ++this.journalNavigationRequest;
    const selection = await this.host.store.journalDate(file);
    if (!selection || !this.loaded || request !== this.journalNavigationRequest || file !== this.app.workspace.getActiveFile()) return;
    this.highlightJournal(selection);
    this.showMonth(shiftMonth(selection.day, 0));
  }
  async openCurrentWeek() {
    const request = ++this.journalNavigationRequest;
    const origin = this.root.doc;
    const today = dateKey(/* @__PURE__ */ new Date());
    const { rule } = await this.host.store.monthOptions();
    if (this.loaded && this.root.doc === origin && request === this.journalNavigationRequest) {
      await this.openJournal(weekStart(today, rule), "week", false);
    }
  }
  openJournal(day, period, split) {
    const request = ++this.journalNavigationRequest;
    const origin = this.root.doc;
    const current = () => this.loaded && request === this.journalNavigationRequest && this.root.doc === origin;
    this.journalDialog?.close();
    return this.run(async () => {
      let dialog;
      try {
        const opened = await this.host.store.openJournal(day, period, (name) => new Promise((respond) => {
          if (!current() || activeDocument !== origin) {
            respond(false);
            return;
          }
          dialog = this.journalDialog = new CreateJournalDialog(this.app, name, period, respond);
          dialog.open();
        }), split, current);
        if (!opened || !current()) return;
        this.highlightJournal({ day, period });
        if (period !== "day") return;
        this.day = day;
        this.host.syncDay(day);
        this.app.workspace.requestSaveLayout();
      } finally {
        if (dialog && this.journalDialog === dialog) {
          this.journalDialog = void 0;
          if (dialog.containerEl.isConnected) dialog.close();
        }
      }
    });
  }
  closeJournalPreview() {
    this.journalPreviewEpoch++;
    const popover = this.hoverPopover;
    if (popover?.hide) popover.hide();
    else popover?.unload();
  }
  previewJournal(day, period, event, targetEl, hovering) {
    const epoch = this.journalPreviewEpoch;
    void this.host.store.findJournal(day, period).then((file) => {
      if (file && this.loaded && epoch === this.journalPreviewEpoch && hovering()) this.app.workspace.trigger("hover-link", {
        event,
        source: this.getViewType(),
        hoverParent: this,
        targetEl,
        linktext: file.path,
        sourcePath: ""
      });
    }).catch((error) => console.error("EssorN Calendar could not preview a journal.", error));
  }
  async journalMenu(day, period, event) {
    const anchor = event.currentTarget;
    if (!anchor) return;
    const doc = anchor.ownerDocument;
    const position = { x: event.pageX, y: event.pageY };
    const pending = new AbortController();
    const cancel = () => pending.abort();
    const capture = { capture: true, signal: pending.signal };
    doc.addEventListener("pointerdown", cancel, capture);
    doc.addEventListener("contextmenu", cancel, capture);
    doc.addEventListener("keydown", (key) => {
      if (key.key === "Escape") cancel();
    }, capture);
    doc.defaultView?.addEventListener("blur", cancel, { signal: pending.signal });
    try {
      await this.run(async () => {
        const file = await this.host.store.findJournal(day, period);
        if (!file || pending.signal.aborted || !this.loaded || !this.monthGrid?.panel.contains(anchor)) return;
        const menu = new import_obsidian9.Menu();
        menu.addItem((item) => item.setTitle(t("Delete", "\u5220\u9664")).setIcon("trash").onClick(() => {
          void this.run(async () => {
            await this.app.fileManager.promptForDeletion(file);
          });
        }));
        this.app.workspace.trigger("file-menu", menu, file, "calendar-context-menu", null);
        menu.showAtPosition(position, doc);
      });
    } finally {
      cancel();
    }
  }
  iconButton(parent, icon, label, action) {
    const button = parent.createEl("button", { cls: "ecn-icon clickable-icon", type: "button", attr: { "aria-label": label } });
    (0, import_obsidian9.setIcon)(button, icon);
    (0, import_obsidian9.setTooltip)(button, label);
    button.addEventListener("click", action);
    return button;
  }
  toggleRangePopover(anchor, actions, event) {
    if (this.rangePopover) {
      this.rangePopover.close();
      return;
    }
    this.clearClickMove();
    this.clearHover();
    const { range, usual } = this.host.settings;
    this.rangePopover = new RangePopover(anchor, range, usual, async (next, preferred) => {
      await this.host.setHours(next, preferred);
      this.refresh();
    }, () => {
      this.rangePopover = void 0;
      if (this.needsRefresh) this.root.win.requestAnimationFrame(() => {
        if (this.needsRefresh) this.refresh();
      });
    });
    const pointerType = event.pointerType;
    this.rangePopover.open(actions, this.scroller, event.detail > 0 && (!pointerType || pointerType === "mouse"));
  }
  render(preserveScroll = true, preserveHover = false) {
    const anchor = preserveHover && this.kind === "timeline" ? this.tooltip.target : void 0;
    const hovered = anchor?.dataset.ecnHoverTask;
    const hoverBounds = hovered ? anchor?.getBoundingClientRect() : void 0;
    const pointer = anchor && this.hoverPoint;
    const scroll = {
      timeline: preserveScroll ? this.scroller?.scrollTop ?? 0 : 0,
      allDay: preserveScroll ? this.allDaySection?.querySelector(".ecn-all-day-rows")?.scrollTop ?? 0 : 0
    };
    const focused = this.root.doc.activeElement?.getAttribute("data-ecn-focus");
    const previousCards = [...this.cardMap.values()];
    this.needsRefresh = false;
    this.closeTaskMenu?.();
    this.closeTaskMenu = void 0;
    this.endAllDayDrag();
    this.allDaySection = void 0;
    this.rangePopover?.close(false, true);
    if (!hoverBounds) this.tooltip.clear();
    if (!preserveHover) this.hoverPoint = void 0;
    this.stopClockMotion();
    if (this.monthTodos) this.todoScroll = this.monthTodos.list.scrollTop;
    this.monthTodos?.dispose();
    this.monthTodos = void 0;
    this.root.empty();
    this.ticks.clear();
    this.cardMap.clear();
    this.marker = void 0;
    this.clockLabel = void 0;
    this.timelineSize?.disconnect();
    this.preview = void 0;
    this.previewLabel = void 0;
    this.previewIcon = void 0;
    this.previewKey = void 0;
    this.hoveredSlot = void 0;
    this.monthGrid = void 0;
    if (this.kind === "month") {
      void this.renderMonth(this.root.createDiv({ cls: "ecn-month-frame" }), this.month, focused);
      return;
    }
    this.renderTimeline(scroll, focused, this.host.settings.range, calendarDate(this.day), previousCards);
    if (hovered && hoverBounds) this.restoreTooltip(hovered, hoverBounds, pointer);
  }
  restoreTooltip(previousTask, previousBounds, pointer) {
    const hit = pointer && this.root.doc.elementFromPoint(pointer.x, pointer.y);
    if (hit) {
      const card = hit.closest("[data-ecn-hover-task]");
      if (card && this.root.contains(card) && !hit.closest(cardEdgeSelector)) {
        this.tooltip.retarget(card);
        return;
      }
    } else {
      const previous = [...this.root.querySelectorAll("[data-ecn-hover-task]")].find((card) => card.dataset.ecnHoverTask === previousTask);
      const bounds = previous?.getBoundingClientRect();
      if (previous && bounds && bounds.x === previousBounds.x && bounds.y === previousBounds.y && bounds.width === previousBounds.width && bounds.height === previousBounds.height) {
        this.tooltip.retarget(previous);
        return;
      }
    }
    this.tooltip.dismiss(this.root.win);
  }
  async renderMonth(frame, month, focused) {
    try {
      const { store, settings } = this.host;
      const options = await store.monthOptions().catch((error) => {
        console.error("EssorN Calendar could not load month preferences.", error);
        return { rule: ISO_WEEK, showWeeks: true };
      });
      if (!this.loaded || !this.root.contains(frame)) return;
      this.monthGrid = renderMonth(frame, month, this.activeJournal, options, {
        browse: (date) => this.showMonth(date),
        open: (day, period, split) => {
          void this.openJournal(day, period, split);
        },
        menu: (day, period, event) => {
          void this.journalMenu(day, period, event);
        },
        preview: (day, period, event, button, hovering) => this.previewJournal(day, period, event, button, hovering)
      });
      const panel = this.monthGrid.panel;
      this.monthTodos = renderMonthTodos(this.app, panel, {
        entries: () => store.vaultEntries(),
        title: ({ task }) => this.taskTitle(task),
        prefix: settings.taskPrefix,
        add: (title, date) => this.addMonthTodo(panel, title, date),
        edit: async (entry, title, date, complete) => {
          const draft = editTodo(entry.task, title, date);
          if (complete) draft.status = "x";
          await store.edit(entry, draft);
        },
        complete: (entry) => this.perform(entry, () => store.status(entry, "x")),
        open: (entry) => {
          void this.run(() => store.open(entry));
        },
        menu: (entry, event) => this.taskMenu(entry, event)
      }, this.collapsedTodos);
      this.monthTodos.list.scrollTop = this.todoScroll;
      this.restoreFocus(focused);
      await this.refreshMonthMarks(this.monthGrid);
    } catch (error) {
      console.error("EssorN Calendar could not render the calendar.", error);
    }
  }
  async addMonthTodo(panel, title, due) {
    let dialog;
    try {
      return await this.host.store.addTodo(title, due, this.host.settings.heading, (name) => new Promise((respond) => {
        if (!this.loaded || this.monthGrid?.panel !== panel || this.journalDialog) {
          respond(false);
          return;
        }
        dialog = this.journalDialog = new CreateJournalDialog(this.app, name, "day", respond);
        dialog.open();
      }));
    } finally {
      if (dialog && this.journalDialog === dialog) {
        this.journalDialog = void 0;
        if (dialog.containerEl.isConnected) dialog.close();
      }
    }
  }
  async refreshMonthMarks(grid) {
    const request = ++this.monthMarksRequest;
    try {
      const { days, weeks } = grid;
      const marks = await this.host.store.monthMarks(days, weeks);
      if (this.monthGrid === grid && request === this.monthMarksRequest) grid.updateMarks(marks);
    } catch (error) {
      console.error("EssorN Calendar could not load journal indicators.", error);
    }
  }
  renderTimeline(scroll, focused, hours, date, previousCards) {
    const storedEntries = this.host.store.entries().filter(({ task }) => !isCancelled(task));
    const entries = storedEntries.filter((entry) => onDay(entry, this.day));
    const allDay2 = storedEntries.map((entry) => allDayOn(entry, this.day)).filter((entry) => entry !== null);
    const tasks = [...entries, ...allDay2];
    const done = tasks.filter((entry) => isDone(entry.task.status)).length;
    this.drawTimelineHeader(date, tasks.length, done, allDay2, scroll.allDay);
    const scroller = this.root.createDiv({ cls: "ecn-scroll" });
    this.scroller = scroller;
    const trackHover = (event) => {
      if (event.pointerType !== "touch") this.hoverPoint = { x: event.clientX, y: event.clientY };
    };
    for (const area of [scroller, this.allDaySection]) {
      area?.addEventListener("pointerover", trackHover, { capture: true });
      area?.addEventListener("pointermove", trackHover, { capture: true });
      area?.addEventListener("pointerleave", () => {
        this.hoverPoint = void 0;
      });
    }
    const empty = tasks.length ? void 0 : scroller.createDiv({ cls: "ecn-empty", text: t("No tasks on this day", "\u8FD9\u4E00\u5929\u6CA1\u6709\u4EFB\u52A1") });
    const surface = scroller.createDiv({ cls: "ecn-surface" });
    const slots = (hours.end - hours.start) / STEP;
    surface.style.setProperty("--ecn-grid-min", `${Math.max(minimumGridHeight, slots * minimumSlotHeight)}px`);
    this.plane = surface.createDiv({ cls: "ecn-plane" });
    const firstHour = Math.ceil(hours.start / 60) * 60;
    this.plane.style.setProperty("--ecn-hour-offset", this.percent(firstHour));
    this.plane.style.setProperty("--ecn-line-step", this.percent(hours.start + 120));
    this.gutter = this.plane.createDiv({ cls: "ecn-selection-gutter", attr: {
      title: t("Drag to select tasks", "\u62D6\u52A8\u6846\u9009\u4EFB\u52A1")
    } });
    const fitGrid = () => {
      const height = Math.min(scroller.clientHeight, scroller.getBoundingClientRect().height);
      if (!height) return;
      const padding = scroller.win.getComputedStyle(scroller);
      const available = height - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom) - (empty?.getBoundingClientRect().height ?? 0);
      surface.style.setProperty("--ecn-grid-fit", `${Math.max(0, Math.floor(available))}px`);
    };
    fitGrid();
    this.timelineSize = new ResizeObserver((entries2) => {
      if (!this.loaded || this.kind !== "timeline") return;
      if (entries2.some(({ target }) => target === scroller || target === empty)) fitGrid();
      const cards = /* @__PURE__ */ new Set();
      for (const { target } of entries2) {
        if (target === this.plane) {
          this.drawTicks(hours);
          this.drawClock();
        } else {
          const card = target.closest(".ecn-card");
          if (card && this.plane.contains(card)) cards.add(card);
        }
      }
      for (const card of cards) this.fitCardTime(card);
    });
    this.timelineSize.observe(scroller);
    if (empty) this.timelineSize.observe(empty);
    this.timelineSize.observe(this.plane);
    this.drawTicks(hours);
    const blocks = arrange(entries, this.day, hours);
    for (const block of blocks) this.drawCard(block);
    const visible = new Set(blocks.map(taskKey));
    for (const previous of previousCards) {
      const key = taskKey(previous);
      if (!this.selected.has(key) || visible.has(key)) continue;
      const sameTaskText = (block) => block.path === previous.path && block.task.raw === previous.task.raw;
      const matches = blocks.filter(sameTaskText);
      if (matches.length === 1 && previousCards.filter(sameTaskText).length === 1) {
        this.selected.delete(key);
        this.selected.add(taskKey(matches[0]));
      }
    }
    this.showSelection(this.selected);
    this.drawClock();
    this.plane.addEventListener("pointerdown", (event) => this.startPointer(event));
    this.plane.addEventListener("pointermove", (event) => {
      if (!this.pointer) this.showHoverSlot(event);
    });
    this.plane.addEventListener("lostpointercapture", (event) => this.cancelIfActive(event));
    this.plane.addEventListener("click", (event) => this.finishClickMove(event), { capture: true });
    if (allDay2.length) this.bindAllDayTarget(this.plane, false);
    const clearSlot = () => {
      if (!this.pointer || this.pointer.cancelled === "hover") this.drawPreview();
    };
    this.plane.addEventListener("pointerleave", clearSlot);
    this.plane.addEventListener("mouseleave", clearSlot);
    scroller.scrollTop = scroll.timeline;
    this.restoreFocus(focused);
  }
  restoreFocus(focused) {
    if (focused && /^[a-z0-9-]+$/.test(focused)) this.root.querySelector(`[data-ecn-focus="${focused}"]`)?.focus({ preventScroll: true });
  }
  percent(minute) {
    const { start, end } = this.host.settings.range;
    return `${(minute - start) * 100 / (end - start)}%`;
  }
  drawTicks(range) {
    const minutes = timelineTicks(range, this.plane.getBoundingClientRect().height);
    if (minutes.length === this.ticks.size && minutes.every((minute) => this.ticks.has(minute))) return;
    for (const label of this.ticks.values()) label.parentElement?.remove();
    this.ticks.clear();
    for (const minute of minutes) {
      const tick = this.plane.createDiv({ cls: "ecn-tick" });
      tick.style.top = this.percent(minute);
      this.ticks.set(minute, tick.createSpan({ text: clock(minute) }));
    }
  }
  drawClock(now = /* @__PURE__ */ new Date()) {
    const minute = now.getHours() * 60 + now.getMinutes();
    const { start, end } = this.host.settings.range;
    const showingClock = this.day === dateKey(now) && minute >= start && minute < end;
    const height = showingClock ? this.plane.getBoundingClientRect().height : 0;
    const toPixel = (time2) => (time2 - start) * height / (end - start);
    const y = toPixel(minute);
    const inset = Math.min(16, height / 2);
    const labelY = clamp(y, inset, height - inset);
    for (const [time2, label] of this.ticks) {
      label.toggleClass("is-covered", height > 0 && time2 !== start && time2 !== end && Math.abs(toPixel(time2) - labelY) < 16);
    }
    for (const [card, block] of this.cardMap) card.toggleClass(
      "is-current",
      showingClock && !isDone(block.task.status) && minute >= block.start && minute < block.end
    );
    if (!showingClock) {
      this.stopClockMotion();
      this.marker?.remove();
      this.clockLabel?.remove();
      this.marker = void 0;
      this.clockLabel = void 0;
      return;
    }
    const oldTime = this.marker?.dataset.time;
    const time = clock(minute);
    if (oldTime !== time || height !== this.clockHeight) this.stopClockMotion();
    this.marker ??= this.plane.createDiv({ cls: "ecn-now", attr: { "aria-hidden": "true" } });
    this.marker.style.top = this.percent(minute);
    this.marker.dataset.time = time;
    this.clockLabel ??= this.plane.createEl("time", { cls: "ecn-now-label" });
    this.clockLabel.style.top = `${labelY}px`;
    this.clockLabel.dateTime = time;
    this.clockLabel.setAttribute("aria-label", t(`Current time ${time}`, `\u5F53\u524D\u65F6\u95F4 ${time}`));
    const roll = height > 0 && height === this.clockHeight && minute > 0 && oldTime === clock(minute - 1) && !this.root.win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.clockHeight = height;
    if (roll) {
      const options = { duration: 260, easing: "cubic-bezier(.22,.72,.24,1)", fill: "backwards" };
      const slide = [{ translate: `0 ${toPixel(minute - 1) - y}px` }, { translate: "0 0" }];
      const clock2 = this.clockLabel.animate(slide, options);
      this.clockMotion.push(clock2, this.marker.animate(slide, options));
      clock2.onfinish = () => this.stopClockMotion();
    }
    this.drawClockDigits(this.clockLabel, time, roll);
  }
  stopClockMotion() {
    if (!this.clockMotion.length) return;
    for (const animation of this.clockMotion) {
      animation.onfinish = null;
      animation.cancel();
    }
    this.clockMotion.length = 0;
    this.clockLabel?.querySelectorAll("[data-previous-digit]").forEach((digit) => {
      delete digit.dataset.previousDigit;
    });
  }
  drawClockDigits(label, time, roll) {
    const existing = Array.from(label.querySelectorAll(".ecn-clock-track"));
    for (const [index, digit] of Array.from(time).entries()) {
      const track = existing[index] ?? label.createSpan({ cls: "ecn-clock-digit", attr: { "aria-hidden": "true" } }).createSpan({ cls: "ecn-clock-track" });
      const previous = track.textContent;
      if (digit === previous) continue;
      track.textContent = digit;
      if (roll && previous) {
        track.dataset.previousDigit = previous;
        this.clockMotion.push(track.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], {
          duration: 260,
          easing: "ease-out",
          fill: "backwards"
        }));
      }
    }
  }
  fitCardTime(card) {
    const copy = card.querySelector(".ecn-card-copy");
    const content = card.querySelector(".ecn-card-content");
    const heading = card.querySelector(".ecn-card-heading");
    const time = card.querySelector(".ecn-card-time");
    if (!copy || !content || !heading || !time) return;
    const width = time.getBoundingClientRect().width;
    const { paddingTop, paddingBottom } = card.win.getComputedStyle(copy);
    const available = copy.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
    const required = heading.offsetHeight + time.offsetHeight + parseFloat(card.win.getComputedStyle(time).marginTop);
    time.toggleAttribute("data-fits", width > 0 && width <= content.getBoundingClientRect().width && required <= available);
  }
  drawTimelineHeader(date, total, done, allDay2, scrollTop) {
    const header = this.root.createDiv({ cls: "ecn-header" });
    const dateRow = header.createDiv({ cls: "ecn-date-row" });
    const heading = dateRow.createEl("h2", { text: new Intl.DateTimeFormat(language, { month: "short", day: "numeric" }).format(date), attr: { title: this.day } });
    heading.createSpan({ cls: "ecn-weekday", text: new Intl.DateTimeFormat(language, { weekday: "short" }).format(date) });
    const nav = dateRow.createEl("nav", { cls: "ecn-nav", attr: { "aria-label": t("Browse days", "\u5207\u6362\u65E5\u671F") } });
    this.iconButton(nav, "chevron-left", t("Previous day", "\u524D\u4E00\u5929"), () => this.switchDay(plusDays(this.day, -1))).dataset.ecnFocus = "previous";
    const today = nav.createEl("button", { text: t("Today", "\u4ECA\u5929"), cls: "ecn-today", type: "button", attr: { "aria-label": t("Go to today", "\u56DE\u5230\u4ECA\u5929") } });
    today.dataset.ecnFocus = "today";
    today.disabled = this.day === dateKey(/* @__PURE__ */ new Date());
    today.addEventListener("click", () => this.switchDay(dateKey(/* @__PURE__ */ new Date())));
    this.iconButton(nav, "chevron-right", t("Next day", "\u540E\u4E00\u5929"), () => this.switchDay(plusDays(this.day, 1))).dataset.ecnFocus = "next";
    const stats = header.createDiv({ cls: "ecn-stats" });
    const progress = stats.createDiv({ cls: "ecn-done-count", attr: { "aria-live": "polite" } });
    if (total) {
      const ring = progress.createSpan({ cls: "ecn-progress-ring", attr: { "aria-hidden": "true" } });
      ring.style.setProperty("--ecn-progress", `${done / total * 100}%`);
      const ratio = total < 10 ? `${done} / ${total}` : `${done}/${total}`;
      progress.createSpan({ text: t(`${ratio} done`, total < 100 ? `\u5DF2\u5B8C\u6210 ${ratio} \u9879` : `\u5DF2\u5B8C\u6210 ${ratio}`) });
    } else {
      progress.setText(t("No plans", "\u6682\u65E0\u5B89\u6392"));
    }
    const tools = stats.createDiv({ cls: "ecn-stats-tools" });
    if (allDay2.length) this.drawAllDay(tools, allDay2, scrollTop);
    else this.expandedAllDay = void 0;
    const hours = this.host.settings.range;
    const actions = tools.createDiv({ cls: "ecn-actions" });
    const label = `${t("Timeline display range", "\u65F6\u95F4\u7EBF\u663E\u793A\u8303\u56F4")} \xB7 ${clock(hours.start)}\u2013${clock(hours.end)}`;
    const range = this.iconButton(actions, "settings", label, (event) => this.toggleRangePopover(range, actions, event));
    range.setAttribute("aria-haspopup", "dialog");
    range.setAttribute("aria-expanded", "false");
    range.dataset.ecnFocus = "range";
  }
  drawAllDay(tools, entries, scrollTop) {
    const toggle = tools.createEl("button", { cls: "ecn-all-day-toggle", attr: {
      type: "button",
      "aria-controls": this.allDayId,
      "data-ecn-focus": "all-day"
    } });
    (0, import_obsidian9.setIcon)(toggle.createSpan({ cls: "ecn-all-day-sun", attr: { "aria-hidden": "true" } }), "sun");
    const caption = toggle.createSpan();
    const count = t(`All day ${entries.length}`, entries.length < 100 ? `\u5168\u5929 ${entries.length} \u9879` : `\u5168\u5929 ${entries.length}`);
    (0, import_obsidian9.setIcon)(toggle.createSpan({ cls: "ecn-all-day-arrow", attr: { "aria-hidden": "true" } }), "chevron-down");
    const label = t("All day", "\u5168\u5929");
    const section = this.root.createEl("section", { cls: "ecn-all-day", attr: { id: this.allDayId, "aria-label": label } });
    this.allDaySection = section;
    this.bindAllDayTarget(section, true);
    const body = section.createDiv({ cls: "ecn-all-day-body" });
    body.createDiv({ cls: "ecn-all-day-label", text: label });
    const rows = body.createDiv({ cls: "ecn-all-day-rows" });
    const setExpanded = (expanded) => {
      this.expandedAllDay = expanded ? this.day : void 0;
      section.inert = !expanded;
      toggle.setAttribute("aria-expanded", String(expanded));
      caption.setText(expanded ? t("Collapse", "\u6536\u8D77\u5168\u5929") : count);
      if (expanded && !rows.childElementCount) this.drawAllDayRows(rows, entries);
    };
    setExpanded(this.expandedAllDay === this.day);
    rows.scrollTop = scrollTop;
    toggle.addEventListener("click", () => {
      if (this.allDayDrag || this.pointer) return;
      this.clearHover();
      setExpanded(section.inert);
      rows.scrollTop = 0;
    });
  }
  drawAllDayRows(rows, entries) {
    for (const entry of entries) {
      const { task, timeLabel } = entry;
      const title = this.taskTitle(task);
      const button = rows.createEl("button", { cls: "ecn-all-day-button", attr: {
        type: "button",
        draggable: "true",
        "aria-label": timeLabel ? `${title} \xB7 ${timeLabel}` : title
      } });
      button.dataset.ecnHoverTask = JSON.stringify([entry.path, task.line]);
      button.toggleClass("is-done", isDone(task.status));
      const tags = taskTags(task, this.host.settings.taskPrefix);
      const color = findLabel(tags, this.labels);
      if (color) {
        button.addClass("is-labeled");
        applyLabelColor(button, color);
      }
      button.createSpan({ cls: "ecn-all-day-title", text: title });
      if (fieldValue(task, "repeat")) (0, import_obsidian9.setIcon)(button.createSpan({ cls: "ecn-all-day-repeat", attr: { "aria-hidden": "true" } }), "repeat");
      if (timeLabel) button.createSpan({ cls: "ecn-all-day-time", text: timeLabel });
      button.addEventListener("click", () => {
        if (this.allDayDrag) return;
        this.tooltip.clear();
        void this.run(() => this.host.store.open(entry));
      });
      button.addEventListener("dragstart", (event) => {
        if (!event.dataTransfer || this.pointer || this.allDayDrag) {
          event.preventDefault();
          return;
        }
        this.clearClickMove();
        this.clearHover();
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(allDayTransfer, taskKey(entry));
        this.allDayDrag = { entry, source: button };
        button.addClass("is-drag-source");
      });
      button.addEventListener("dragend", () => this.endAllDayDrag());
      button.addEventListener("pointerenter", (event) => {
        if (!this.allDayDrag && event.pointerType !== "touch") {
          this.tooltip.schedule(button, entry, this.taskTitle(task, false), color?.name ?? tags[0]);
        }
      });
      button.addEventListener("pointerleave", () => this.tooltip.dismiss(button.win));
      button.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        this.taskMenu(entry, event);
      });
      button.addEventListener("keydown", (event) => {
        if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") {
          event.preventDefault();
          this.taskMenu(entry, button);
        }
      });
    }
  }
  bindAllDayTarget(target, isStrip) {
    const minuteAtDrop = (event) => {
      const { start, end } = this.host.settings.range;
      return isStrip ? null : clamp(snap(this.minuteAt(event.clientY)), start, end - STEP);
    };
    target.addEventListener("dragover", (event) => {
      if (!this.allDayDrag || !event.dataTransfer?.types.includes(allDayTransfer)) return;
      if (event.target === this.gutter) {
        this.clearDropTarget();
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      target.addClass("is-drop-target");
      const minute = minuteAtDrop(event);
      if (minute === null) return;
      this.dropLine ??= this.plane.createDiv({ cls: "ecn-drop-line", attr: { "aria-hidden": "true" } });
      this.dropLine.style.top = this.percent(minute);
    });
    target.addEventListener("dragleave", (event) => {
      const related = event.relatedTarget;
      if (related && "nodeType" in related && target.contains(related)) return;
      if (isStrip) target.removeClass("is-drop-target");
      else this.clearDropTarget();
    });
    target.addEventListener("drop", (event) => {
      const entry = this.allDayDrag?.entry;
      if (!entry || event.target === this.gutter || event.dataTransfer?.getData(allDayTransfer) !== taskKey(entry)) return;
      event.preventDefault();
      const edit = placeAllDay(entry, this.day, minuteAtDrop(event));
      this.endAllDayDrag();
      void this.perform(entry, () => this.host.store.updateAllDay(entry, edit));
    });
  }
  clearDropTarget() {
    this.plane.removeClass("is-drop-target");
    this.dropLine?.remove();
    this.dropLine = void 0;
  }
  endAllDayDrag() {
    if (!this.allDayDrag) return;
    this.allDayDrag.source.removeClass("is-drag-source");
    this.allDayDrag = void 0;
    this.clearDropTarget();
    this.allDaySection?.removeClass("is-drop-target");
    if (this.needsRefresh) this.root.win.requestAnimationFrame(() => {
      if (this.needsRefresh) this.refresh();
    });
  }
  taskTitle(task, showPrefix = this.host.settings.showTaskPrefix !== false) {
    const hiddenPrefix = showPrefix ? void 0 : this.host.settings.taskPrefix;
    return displayTaskTitle(task, hiddenPrefix) || t("Untitled task", "\u65E0\u6807\u9898\u4EFB\u52A1");
  }
  drawCard(block) {
    const { task } = block;
    const interval = onDay(block, this.day);
    if (!interval) return;
    const done = isDone(task.status);
    const label = this.taskTitle(task);
    const times = interval.point === void 0 ? `${clock(interval.start)}\u2013${clock(interval.end)}` : clock(interval.point);
    const card = this.plane.createEl("button", { type: "button", cls: "ecn-card", attr: {
      "aria-label": `${label} \xB7 ${times} \xB7 ${done ? t("Done", "\u5DF2\u5B8C\u6210") : t("Open", "\u672A\u5B8C\u6210")}`,
      "aria-pressed": String(done)
    } });
    card.dataset.ecnHoverTask = JSON.stringify([block.path, task.line]);
    this.positionCard(card, block);
    const lane = laneGeometry(block);
    card.style.setProperty("--ecn-left", `${lane.left}%`);
    card.style.setProperty("--ecn-width", `${lane.width}%`);
    card.style.setProperty("--ecn-lane-shift", `${lane.shift}px`);
    card.style.setProperty("--ecn-lane-gap", `${lane.gap}px`);
    const tags = taskTags(task, this.host.settings.taskPrefix);
    const colored = findLabel(tags, this.labels);
    if (colored) {
      card.addClass("is-labeled");
      applyLabelColor(card, colored);
    }
    card.toggleClass("is-done", done);
    const continuesBefore = interval.continuesBefore || block.start > interval.start;
    const continuesAfter = interval.continuesAfter || block.end < interval.end;
    card.toggleClass("continues-before", continuesBefore);
    card.toggleClass("continues-after", continuesAfter);
    const copy = card.createSpan({ cls: "ecn-card-copy" });
    const content = copy.createSpan({ cls: "ecn-card-content" });
    const heading = content.createSpan({ cls: "ecn-card-heading" });
    heading.createSpan({ cls: "ecn-card-title", text: label });
    const tooltipTitle = this.taskTitle(task, false);
    const description = tooltipTitle.replace(/^🎯\s+/u, "");
    const initial = titleSegments?.segment(description)[Symbol.iterator]().next().value?.segment ?? [...description][0] ?? "";
    heading.createSpan({ cls: "ecn-card-title-initial", text: initial, attr: { "aria-hidden": "true" } });
    const time = content.createSpan({ cls: "ecn-card-time", text: times });
    this.timelineSize?.observe(card);
    this.timelineSize?.observe(heading);
    this.timelineSize?.observe(time);
    const addEdge = (edge) => {
      const strip = card.createSpan({ cls: `ecn-card-edge ecn-card-edge-${edge}`, attr: {
        "aria-hidden": "true",
        "data-boundary": edge
      } });
      strip.createSpan({ cls: "ecn-handle", attr: { "data-edge": edge } });
    };
    if (!continuesBefore) addEdge("start");
    if (!continuesAfter) addEdge("end");
    this.cardMap.set(card, block);
    let overBody = false;
    let pressedEdge = false;
    const hitsEdge = (event) => Boolean(event.target.closest(cardEdgeSelector));
    const leaveBody = () => {
      if (!overBody && this.tooltip.target !== card) return;
      overBody = false;
      this.tooltip.dismiss(card.win);
    };
    card.addEventListener("pointerover", (event) => {
      if (this.pointer || this.moveByClick || event.pointerType === "touch") return;
      if (hitsEdge(event)) {
        leaveBody();
        return;
      }
      if (overBody) return;
      overBody = true;
      this.tooltip.schedule(card, block, tooltipTitle, colored?.name ?? tags[0]);
    });
    card.addEventListener("pointerleave", leaveBody);
    card.addEventListener("focusin", () => {
      if (card.matches(":focus-visible")) this.tooltip.schedule(card, block, tooltipTitle, colored?.name ?? tags[0]);
    });
    card.addEventListener("focusout", () => this.tooltip.clear());
    card.addEventListener("pointerdown", (event) => {
      this.heldAltClicks.delete(card);
      pressedEdge = hitsEdge(event);
      const pending = this.clicks.get(card);
      if (pending && (event.button !== 0 || pending.mode !== cardClickMode(event, timelineOpenKey === "Alt") || pressedEdge)) this.cancelClicks(card);
    });
    card.addEventListener("click", (event) => {
      const clickedEdge = pressedEdge || hitsEdge(event);
      pressedEdge = false;
      if (event.detail > 0 && this.heldAltClicks.delete(card)) return;
      if (event.detail > 0 && clickedEdge) return;
      if (this.moveByClick || performance.now() < this.ignoreUntil) return;
      const mode = cardClickMode(event, timelineOpenKey === "Alt");
      const pending = this.clicks.get(card);
      this.cancelClicks(card);
      if (!mode || event.button !== 0) return;
      if (event.detail === 0 && mode === "plain") {
        this.editTask(block);
        return;
      }
      if (event.detail === 2 && pending?.mode === mode) {
        if (mode === "plain") this.editTask(block);
        else void this.run(() => this.host.store.open(block));
        return;
      }
      if (event.detail !== 1) return;
      if (mode === "plain") this.tooltip.dismiss(card.win, 0);
      const timer = card.win.setTimeout(() => {
        this.cancelClicks(card);
        if (mode === "plain" && card.isConnected) void this.perform(block, () => this.host.store.status(block, done ? " " : "x"));
      }, mode === "plain" ? cardToggleDelay : cardOpenWindow);
      this.clicks.set(card, { timer, mode });
    });
    card.addEventListener("contextmenu", (event) => {
      this.cancelClicks(card);
      if (event.button === 0 && event.ctrlKey && this.pointer?.modifier === "Control" && this.pointer.element === card) this.cancelPointer();
      if (pressedEdge || hitsEdge(event)) return;
      event.preventDefault();
      this.taskMenu(block, event);
    });
    card.addEventListener("keydown", (event) => {
      if (this.moveByClick) return;
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        this.confirmDelete(block);
      } else if (event.key === " ") {
        event.preventDefault();
        if (!event.repeat) void this.perform(block, () => this.host.store.status(block, done ? " " : "x"));
      } else if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") {
        event.preventDefault();
        this.taskMenu(block, card);
      }
    });
  }
  showSelection(selection) {
    for (const [card, block] of this.cardMap) {
      const selected = selection.has(taskKey(block));
      card.toggleClass("is-selected", selected);
      if (selected) card.setAttribute("aria-description", t(`Selected. ${commandKey} + drag to move.`, `\u5DF2\u9009\u4E2D\u3002\u6309\u4F4F ${commandKey} \u62D6\u52A8\u3002`));
      else card.removeAttribute("aria-description");
    }
  }
  toggleSelection(block) {
    const key = taskKey(block);
    if (!this.selected.delete(key)) this.selected.add(key);
    this.showSelection(this.selected);
  }
  cancelClicks(card) {
    if (!this.clicks.size) return;
    for (const [target, { timer }] of this.clicks) {
      if (card && target !== card) continue;
      target.win.clearTimeout(timer);
      this.clicks.delete(target);
    }
    if (this.loaded && this.needsRefresh && !this.clicks.size) {
      this.root.win.requestAnimationFrame(() => {
        if (this.needsRefresh) this.refresh();
      });
    }
  }
  taskMenu(block, anchor) {
    this.clearClickMove();
    this.tooltip.dismiss(this.root.win, 0);
    this.drawPreview();
    this.closeTaskMenu?.();
    const done = isDone(block.task.status);
    const updateStatus = (status) => this.perform(block, () => this.host.store.status(block, status));
    const main = [];
    if ("lane" in block) {
      main.push({ title: t("Move task", "\u79FB\u52A8\u4EFB\u52A1"), icon: "move", run: () => this.beginClickMove(block) });
    }
    main.push({ title: t("Edit Task", "\u7F16\u8F91\u4EFB\u52A1"), icon: "pencil", run: () => this.editTask(block) });
    const groups = [main, [
      {
        title: t("Create Task Note: Same Name", "\u521B\u5EFA\u4EFB\u52A1\u7B14\u8BB0:\u540C\u540D"),
        icon: "file-plus",
        run: () => void this.perform(block, () => this.host.store.openTaskNote(block))
      },
      {
        title: t("Create Task Note: Alias", "\u521B\u5EFA\u4EFB\u52A1\u7B14\u8BB0:\u522B\u540D"),
        icon: "file-plus",
        run: () => void this.perform(block, () => this.host.store.openTaskNote(block, () => this.askTaskNoteName()))
      }
    ]];
    if ("clientX" in anchor && (anchor.metaKey || anchor.ctrlKey)) {
      const selected = findLabel(taskTags(block.task, this.host.settings.taskPrefix), this.labels)?.name;
      groups.push([
        ...this.labels.map(({ name }) => ({
          title: "#" + name,
          icon: "tag",
          checked: selected === name,
          run: () => void this.perform(block, () => this.host.store.setLabel(block, selected === name ? null : name))
        })),
        {
          title: t("Edit labels", "\u7F16\u8F91\u6807\u7B7E"),
          icon: "tags",
          run: () => new TimelineLabelsDialog(this.app, this.labels, (labels) => this.host.setLabels(labels)).open()
        }
      ], [
        { title: t("\u{1F534} Important", "\u{1F534} \u91CD\u8981"), run: () => void updateStatus("!") },
        { title: t("\u{1F7E0} Question", "\u{1F7E0} \u6709\u7591\u95EE"), run: () => void updateStatus("?") }
      ], [
        ...[1, 3, 7].map((days) => ({
          title: t(`Postpone ${days} ${days === 1 ? "Day" : "Days"}`, `\u5EF6\u671F ${days} \u5929`),
          icon: "calendar-clock",
          run: () => void this.perform(block, () => this.host.store.changeDeadline(block, days, false))
        })),
        ...[1, 3, 7].map((days) => ({
          title: t(days === 1 ? "Set Due to Tomorrow" : `Set Due to ${days} Days Later`, days === 1 ? "\u5EF6\u671F\u5230\u660E\u5929" : `\u5EF6\u671F\u5230${days}\u5929\u540E`),
          icon: "calendar-check",
          run: () => void this.perform(block, () => this.host.store.changeDeadline(block, days, true))
        }))
      ]);
    }
    groups.push([
      {
        title: done ? t("Mark Incomplete", "\u6807\u8BB0\u4E3A\u672A\u5B8C\u6210") : t("Complete Task", "\u5B8C\u6210\u4EFB\u52A1"),
        icon: done ? "rotate-ccw" : "check",
        run: () => void updateStatus(done ? " " : "x")
      },
      { title: t("Cancel Task", "\u53D6\u6D88\u4EFB\u52A1"), icon: "x", run: () => {
        if (done) new import_obsidian9.Notice(t("Completed tasks cannot be cancelled directly. Undo completion first", "\u5DF2\u5B8C\u6210\u4EFB\u52A1\u4E0D\u80FD\u76F4\u63A5\u53D6\u6D88\uFF0C\u8BF7\u5148\u53D6\u6D88\u5B8C\u6210\u72B6\u6001"));
        else void updateStatus("-");
      } },
      {
        title: t("Delete Task", "\u5220\u9664\u4EFB\u52A1"),
        icon: "trash",
        run: () => void this.perform(block, () => this.host.store.delete(block))
      }
    ]);
    this.closeTaskMenu = openTaskMenu(this.root.doc, anchor, groups);
  }
  askTaskNoteName() {
    return new Promise((respond) => {
      this.noteNameDialog?.close();
      const dialog = new TaskNoteNameDialog(this.app, (name) => {
        if (this.noteNameDialog === dialog) this.noteNameDialog = void 0;
        respond(name);
      });
      this.noteNameDialog = dialog;
      dialog.open();
    });
  }
  confirmDelete(block) {
    new DeleteDialog(this.app, block.task.title, () => this.host.store.delete(block)).open();
  }
  beginClickMove(block) {
    this.cancelPointer();
    this.cancelClicks();
    this.clearHover();
    this.moveByClick = { block, original: taskInterval(block, this.day) ?? block };
    this.plane.addClass("is-picking-move");
    new import_obsidian9.Notice(t("Click the new start time. Press Esc to cancel.", "\u70B9\u51FB\u65B0\u7684\u5F00\u59CB\u65F6\u95F4\uFF0C\u6309 Esc \u53D6\u6D88\u3002"));
  }
  clickMoveRange(clientY, original) {
    const { range: hours } = this.host.settings;
    const target = slotAt(this.minuteAt(clientY), hours).start;
    return placeTaskInterval(original, target);
  }
  clearClickMove() {
    if (!this.moveByClick) return;
    this.moveByClick = void 0;
    this.plane.removeClass("is-picking-move");
    this.drawPreview();
  }
  finishClickMove(event) {
    const move = this.moveByClick;
    if (!move || event.button !== 0 || event.target === this.gutter || event.detail === 0 || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (move.modifiedPress || event.detail !== 1) return;
    this.ignoreUntil = performance.now() + 330;
    const range = this.clickMoveRange(event.clientY, move.original);
    this.clearClickMove();
    const { task } = move.block;
    if (range.start === move.original.start && move.original.point === void 0 && fieldValue(task, "start") && task.end) {
      if (this.needsRefresh) this.refresh();
      return;
    }
    const draft = this.draftAt(task, range);
    void this.perform(move.block, () => this.host.store.update(move.block, draft));
  }
  stamp(minute) {
    const days = Math.floor(minute / DAY_MINUTES);
    return { date: days ? plusDays(this.day, days) : this.day, minute: minute - days * DAY_MINUTES };
  }
  draftAt(task, range) {
    return { title: task.title, status: task.status, start: this.stamp(range.start), end: this.stamp(range.end) };
  }
  draft(task, interval) {
    if ("point" in interval) {
      return { title: task.title, status: task.status, start: this.stamp(interval.start), end: this.stamp(interval.end) };
    }
    const start = task.start?.minute != null ? task.start : this.stamp(interval.start);
    const end = task.end?.minute != null && compareStamp(task.end, start) > 0 ? task.end : this.stamp(interval.end);
    return { title: task.title, status: task.status, start, end };
  }
  newTask(interval) {
    this.clearClickMove();
    this.clearHover();
    const initial = { title: "", status: " ", start: this.stamp(interval.start), end: this.stamp(interval.end) };
    new TaskDialog(this.app, initial, (draft) => this.host.store.add(draft, this.host.settings.heading), void 0, void 0, this.labels).open();
  }
  editTask(entry) {
    this.clearClickMove();
    this.clearHover();
    const task = { ...entry.task, title: withoutTaskPrefix(entry.task.title, this.host.settings.taskPrefix) };
    const initial = {
      title: task.title,
      status: task.status,
      start: parseStamp(fieldValue(task, "start")),
      end: parseStamp(fieldValue(task, "due"))
    };
    new TaskDialog(
      this.app,
      initial,
      (draft) => this.host.store.edit(entry, draft),
      task,
      () => this.host.store.delete(entry),
      this.labels
    ).open();
  }
  async run(operation) {
    try {
      await operation();
      return true;
    } catch (error) {
      new import_obsidian9.Notice(error instanceof Error ? error.message : String(error));
      return false;
    }
  }
  async perform(block, operation) {
    const keys = [block].flat().map((item) => `${item.path}:${item.task.line}`);
    if (keys.some((key) => this.busy.has(key))) return false;
    for (const key of keys) this.busy.add(key);
    try {
      return await this.run(operation);
    } finally {
      for (const key of keys) this.busy.delete(key);
      if (this.needsRefresh) this.refresh();
    }
  }
  minuteAt(clientY) {
    const rect = this.plane.getBoundingClientRect();
    const { start, end } = this.host.settings.range;
    return start + (clientY - rect.top) * (end - start) / Math.max(1, rect.height);
  }
  positionCard(card, range) {
    const { start, end } = this.host.settings.range;
    card.style.setProperty("--ecn-top", this.percent(Math.max(start, range.start)));
    card.style.setProperty("--ecn-bottom", this.percent(Math.min(end, range.end)));
  }
  startPointer(event) {
    const target = event.target;
    if (event.button !== 0 || !event.isPrimary || this.pointer || this.allDayDrag || !target?.closest) return;
    if (taskMenuBlocksPointer(this.plane.doc, event)) return;
    if (this.moveByClick) {
      this.moveByClick.modifiedPress = event.altKey || event.metaKey || event.ctrlKey;
      return;
    }
    const card = target.closest(".ecn-card");
    const block = card ? this.cardMap.get(card) : void 0;
    const inGutter = target === this.gutter;
    if (inGutter && event.pointerType === "touch") return;
    const gesture = inGutter ? "marquee" : pickGesture(Boolean(block), target.dataset.edge, event);
    if (!gesture) return;
    const resizing = gesture === "start" || gesture === "end";
    if (resizing && block && this.busy.has(`${block.path}:${block.task.line}`)) return;
    const at = this.minuteAt(event.clientY);
    const original = block ? onDay(block, this.day) ?? block : void 0;
    const interval = block && (gesture === "move" || gesture === "alt-move") ? taskInterval(block, this.day) ?? original : void 0;
    const pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at,
      type: gesture,
      element: card ?? this.plane,
      block,
      original,
      interval,
      active: false
    };
    if (gesture === "move") pointer.modifier = event.metaKey ? "Meta" : "Control";
    else if (gesture === "alt-move") pointer.modifier = "Alt";
    if (gesture === "create") {
      const hours = this.host.settings.range;
      if (original) {
        const boundary = target.closest(cardEdgeSelector)?.dataset.boundary;
        if (boundary === "start" || boundary === "end") pointer.creationEdge = original[boundary];
        pointer.anchor = cardCreationRange(at, hours, pointer.creationEdge);
      } else {
        const highlighted = event.pointerType === "touch" ? void 0 : this.hoveredSlot;
        const onHighlightedSlot = highlighted && highlighted.scrollTop === this.scroller.scrollTop && at >= highlighted.range.start && at <= highlighted.range.end;
        pointer.anchor = onHighlightedSlot ? highlighted.range : slotAt(at, hours);
      }
    }
    this.drawPreview(!block && event.pointerType !== "touch" ? pointer.anchor : void 0, "create");
    if (gesture === "move" && block && this.selected.has(taskKey(block))) {
      pointer.group = [...this.cardMap].filter(([, item]) => this.selected.has(taskKey(item))).map(([element, item]) => ({ element, block: item, original: onDay(item, this.day) ?? item }));
    }
    this.pointer = pointer;
    if (resizing || pointer.modifier || gesture === "create" && !block && event.pointerType !== "touch") event.preventDefault();
    if (resizing) {
      this.plane.addClass("is-resizing");
      pointer.resizeTip = this.root.doc.body.createDiv({ cls: "ecn-resize-tip", attr: { "aria-hidden": "true" } });
    }
    if (card && block && (gesture === "touch" || gesture === "create" || gesture === "alt-move")) {
      pointer.hold = this.root.win.setTimeout(() => {
        pointer.held = true;
        if (gesture === "alt-move") {
          this.cancelClicks(card);
          this.heldAltClicks.add(card);
          this.tooltip.dismiss(card.win, 0);
          this.showMoveSource(pointer);
        } else if (gesture === "touch") {
          this.ignoreUntil = performance.now() + 650;
          this.cancelPointer();
          this.taskMenu(block, card);
        } else {
          this.drawPreview(pointer.anchor, "create");
        }
      }, gesture === "touch" ? TOUCH_HOLD_MS : HOLD_MS);
    }
    const listeners = pointer.listeners = new AbortController();
    const capture = { capture: true, signal: listeners.signal };
    const doc = this.plane.doc;
    doc.addEventListener("pointermove", (next) => this.movePointer(next), capture);
    doc.addEventListener("pointerup", (next) => this.endPointer(next), capture);
    doc.addEventListener("pointercancel", (next) => this.cancelIfActive(next), capture);
    if (event.pointerType !== "mouse") pointer.element.setPointerCapture(event.pointerId);
  }
  showHoverSlot(event) {
    if (this.allDayDrag || taskMenuBlocksPointer(this.plane.doc)) {
      this.drawPreview();
      return;
    }
    const hit = this.plane.doc.elementFromPoint(event.clientX, event.clientY);
    if (this.moveByClick) {
      if (hit && hit !== this.gutter && this.plane.contains(hit)) {
        const range = this.clickMoveRange(event.clientY, this.moveByClick.original);
        this.drawPreview({ start: range.start, end: Math.min(range.end, DAY_MINUTES) }, "adjust");
      } else this.drawPreview();
      return;
    }
    const blank = event.pointerType !== "touch" && hit && hit !== this.gutter && this.plane.contains(hit) && !hit.closest(".ecn-card");
    this.drawPreview(blank ? slotAt(this.minuteAt(event.clientY), this.host.settings.range) : void 0, "hover");
  }
  movePointer(event) {
    const pointer = this.pointer;
    if (!pointer) {
      this.showHoverSlot(event);
      return;
    }
    if (pointer.id !== event.pointerId) return;
    if (pointer.cancelled) {
      if (pointer.cancelled === "hover") this.showHoverSlot(event);
      return;
    }
    if (pointer.modifier && (event.buttons & 1) === 0) {
      if (pointer.type === "move") this.finishModifiedMove(pointer);
      this.ignoreUntil = performance.now() + 330;
      this.cancelPointer();
      return;
    }
    if (pointer.modifier && !this.holdsMoveModifier(pointer, event)) {
      if (pointer.type === "move") {
        this.finishModifiedMove(pointer);
        this.showHoverSlot(event);
        return;
      }
      if (!pointer.held) {
        this.cancelPointer({ waitForRelease: "wait" });
        return;
      }
    }
    const moved = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > DRAG_PIXELS;
    const edge = pointer.type === "start" || pointer.type === "end" ? pointer.type : void 0;
    if (!edge && !moved && !pointer.active) return;
    if (pointer.type === "touch") {
      this.cancelPointer();
      return;
    }
    if (pointer.type === "alt-move" && !pointer.held) {
      this.cancelPointer({ waitForRelease: "wait" });
      return;
    }
    event.preventDefault();
    if (pointer.modifier) event.stopPropagation();
    if (pointer.hold !== void 0) this.root.win.clearTimeout(pointer.hold);
    if (!pointer.active) {
      if (pointer.block) this.cancelClicks(pointer.element);
      for (const { element } of pointer.group ?? []) {
        const mode = this.clicks.get(element)?.mode;
        if (mode === "command" || mode === "control") this.cancelClicks(element);
      }
      this.tooltip.dismiss(pointer.element.win, 0);
      if (pointer.type === "move") this.showMoveSource(pointer);
    }
    pointer.active = true;
    if (pointer.type === "marquee") {
      this.showSelection(this.drawMarquee(pointer, event));
      return;
    }
    if (pointer.modifier && !this.overMoveGrid(event)) {
      pointer.range = void 0;
      pointer.placement = void 0;
      pointer.delta = void 0;
      for (const { preview } of pointer.group ?? []) if (preview) preview.hidden = true;
      this.drawPreview();
      return;
    }
    if (pointer.group) {
      this.previewGroup(pointer.group, pointer, event.clientY);
      return;
    }
    const minute = this.minuteAt(event.clientY);
    if (pointer.anchor) {
      const hours = this.host.settings.range;
      pointer.range = pointer.block ? cardCreationRange(pointer.at, hours, pointer.creationEdge, moved ? minute : void 0) : extendSlot(pointer.anchor, minute, hours);
      this.drawPreview(pointer.range, "create");
    } else if (pointer.original && edge && pointer.resizeTip) {
      pointer.range = resizeRange(edge, minute, this.host.settings.range, pointer.original, event.altKey);
      this.positionCard(pointer.element, pointer.range);
      this.drawResizeTip(pointer.resizeTip, pointer.range, event);
    } else if (pointer.modifier) {
      this.updateDragPlacement(pointer, minute);
      this.drawPreview(pointer.range, "adjust");
    }
  }
  updateDragPlacement(pointer, minute) {
    if (!pointer.original || !pointer.interval) return;
    const { preview, placement } = dragPlacement(pointer.interval, pointer.original, pointer.at, minute);
    pointer.range = preview;
    pointer.placement = placement;
  }
  drawResizeTip(tip, range, event) {
    tip.textContent = `${clock(range.start)}\u2013${clock(range.end)}`;
    tip.style.left = `${event.clientX + 12}px`;
    tip.style.top = `${event.clientY - 28}px`;
  }
  showMoveSource(pointer) {
    this.plane.addClass("is-moving");
    pointer.element.addClass("is-move-source");
    for (const { element } of pointer.group ?? []) element.addClass("is-move-source");
  }
  overMoveGrid(event) {
    const target = this.plane.doc.elementFromPoint(event.clientX, event.clientY);
    return Boolean(target && target !== this.gutter && this.plane.contains(target));
  }
  holdsMoveModifier(pointer, event) {
    if (pointer.modifier === "Meta") return event.metaKey;
    if (pointer.modifier === "Control") return event.ctrlKey;
    return event.altKey;
  }
  releaseModifier(event) {
    if (event.key === monthModifier) {
      this.monthTodos?.setLinkMode(false);
      this.journalPreviewEpoch++;
    }
    const pointer = this.pointer;
    if (!pointer || pointer.cancelled || event.key !== pointer.modifier) return;
    if (pointer.type === "move") this.finishModifiedMove(pointer);
    else if (!pointer.held) this.cancelPointer({ waitForRelease: "wait" });
  }
  finishModifiedMove(pointer) {
    this.cancelPointer({ waitForRelease: "hover" });
    this.commitPointerEdit(pointer);
  }
  drawMarquee(pointer, event) {
    const plane = this.plane.getBoundingClientRect();
    const bounds = { left: this.gutter.getBoundingClientRect().left, right: plane.right, top: plane.top, bottom: plane.bottom };
    const selectionArea = marqueeBounds(bounds, pointer.x, pointer.y, event.clientX, event.clientY);
    const { left, right, top, bottom } = selectionArea;
    this.marquee ??= this.plane.createDiv({ cls: "ecn-marquee", attr: { "aria-hidden": "true" } });
    Object.assign(this.marquee.style, {
      left: `${left - plane.left - this.plane.clientLeft}px`,
      top: `${top - plane.top}px`,
      width: `${right - left}px`,
      height: `${bottom - top}px`
    });
    const selection = /* @__PURE__ */ new Set();
    for (const [card, block] of this.cardMap) {
      if (touchesCard(selectionArea, card.getBoundingClientRect())) selection.add(taskKey(block));
    }
    return selection;
  }
  previewGroup(group, pointer, clientY) {
    const delta = groupDelta(group.map(({ original }) => original), pointer.at, this.minuteAt(clientY), this.host.settings.range);
    if (delta === pointer.delta) return;
    pointer.delta = delta;
    for (const item of group) {
      const { block, original } = item;
      if (!item.preview) {
        item.preview = this.plane.createDiv({ cls: "ecn-preview", attr: { "aria-hidden": "true", "data-mode": "adjust" } });
        item.label = item.preview.createSpan({ cls: "ecn-preview-label" });
      }
      item.preview.hidden = false;
      const range = { start: original.start + delta, end: original.end + delta };
      this.positionPreview(item.preview, range, block);
      item.label.textContent = `${clock(range.start)} \u2013 ${clock(range.end)}`;
    }
  }
  drawPreview(range, mode = "hover") {
    this.hoveredSlot = mode === "hover" && range ? { range, scrollTop: this.scroller.scrollTop } : void 0;
    if (!range) {
      if (this.preview) this.preview.hidden = true;
      this.previewKey = void 0;
      return;
    }
    const key = `${mode}:${range.start}:${range.end}`;
    if (this.previewKey === key) return;
    this.previewKey = key;
    if (!this.preview) {
      this.preview = this.plane.createDiv({ cls: "ecn-preview", attr: { "aria-hidden": "true" } });
      this.previewLabel = this.preview.createSpan({ cls: "ecn-preview-label" });
      this.previewIcon = this.preview.createSpan({ cls: "ecn-preview-icon" });
      (0, import_obsidian9.setIcon)(this.previewIcon.createSpan(), "plus");
    }
    this.preview.hidden = false;
    this.positionPreview(this.preview, range);
    this.preview.dataset.mode = mode;
    this.previewLabel.textContent = `${clock(range.start)} \u2013 ${clock(range.end)}`;
    this.previewIcon.hidden = mode !== "hover";
  }
  positionPreview(preview, range, block) {
    const { start, end } = this.host.settings.range;
    preview.style.top = this.percent(Math.max(range.start, start));
    preview.style.bottom = `calc(100% - ${this.percent(Math.min(range.end, end))})`;
    const lane = block ? laneGeometry(block) : { left: 0, width: 100, shift: 0, gap: 0 };
    preview.style.setProperty("--ecn-preview-left", `${lane.left}%`);
    preview.style.setProperty("--ecn-preview-width", `${lane.width}%`);
    preview.style.setProperty("--ecn-preview-shift", `${lane.shift}px`);
    preview.style.setProperty("--ecn-preview-gap", `${lane.gap}px`);
  }
  clearHover() {
    this.tooltip.clear();
    this.drawPreview();
  }
  endPointer(event) {
    const pointer = this.pointer;
    if (!pointer || pointer.id !== event.pointerId) return;
    if (pointer.cancelled) {
      this.ignoreUntil = performance.now() + 330;
      this.cancelPointer({ keepHover: pointer.cancelled === "hover" && this.overMoveGrid(event) });
      if (this.needsRefresh) this.refresh();
      return;
    }
    if (pointer.modifier && (pointer.active || pointer.held)) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (pointer.type === "marquee") {
      this.selected = pointer.active ? this.drawMarquee(pointer, event) : /* @__PURE__ */ new Set();
      this.cancelPointer();
      return;
    }
    this.cancelPointer({ keepResizePreview: true });
    if (pointer.type === "create") {
      const selection = creationRange(pointer);
      if (!selection) return;
      this.ignoreUntil = performance.now() + 330;
      this.newTask(selection);
      return;
    }
    if (pointer.type === "move" && pointer.block && !pointer.active) {
      if (this.holdsMoveModifier(pointer, event)) this.toggleSelection(pointer.block);
      else this.ignoreUntil = performance.now() + 330;
      return;
    }
    if (pointer.type === "alt-move") {
      if (!event.altKey) this.ignoreUntil = performance.now() + 330;
      if (!this.overMoveGrid(event)) {
        this.ignoreUntil = performance.now() + 330;
        return;
      }
      if (pointer.active) this.updateDragPlacement(pointer, this.minuteAt(event.clientY));
    }
    this.commitPointerEdit(pointer);
  }
  commitPointerEdit(pointer) {
    if (!pointer.active || !pointer.block) return;
    this.ignoreUntil = performance.now() + 330;
    if (pointer.group) {
      if (pointer.delta) this.moveGroup(pointer.group, pointer.delta);
      return;
    }
    const range = pointer.range;
    const { block, original } = pointer;
    if (!range || !original || original.start === range.start && original.end === range.end) return;
    const edge = pointer.type === "start" || pointer.type === "end" ? pointer.type : void 0;
    let saving;
    if (edge && onDay(block, this.day)?.point === void 0) {
      saving = this.perform(block, () => this.host.store.resize(block, edge, this.stamp(range[edge])));
    } else {
      const draft = pointer.placement ? this.draftAt(block.task, pointer.placement) : this.adjustedDraft(block, original, range.start - original.start, range.end - original.end);
      saving = this.perform(block, () => this.host.store.update(block, draft));
    }
    if (edge) void saving.then((saved) => {
      if (!saved && pointer.element.isConnected) this.positionCard(pointer.element, original);
    });
  }
  adjustedDraft(block, original, startDelta, endDelta) {
    const draft = this.draft(block.task, original);
    const update = (stamp, delta) => {
      if (delta === 0) return stamp;
      let minute = (stamp.minute ?? 0) + delta;
      let date = stamp.date;
      while (minute < 0) {
        date = plusDays(date, -1);
        minute += DAY_MINUTES;
      }
      while (minute >= DAY_MINUTES) {
        date = plusDays(date, 1);
        minute -= DAY_MINUTES;
      }
      return { date, minute };
    };
    draft.start = update(draft.start, startDelta);
    draft.end = update(draft.end, endDelta);
    return draft;
  }
  moveGroup(group, delta) {
    const updates = group.map(({ block, original }) => ({ entry: block, draft: this.adjustedDraft(block, original, delta, delta) }));
    void this.perform(group.map(({ block }) => block), async () => {
      const moved = await this.host.store.moveTogether(updates);
      const selection = /* @__PURE__ */ new Set();
      for (const key of this.selected) {
        selection.add(moved.get(key) ?? key);
      }
      this.selected = selection;
    });
  }
  cancelIfActive(event) {
    if (this.pointer?.id === event.pointerId) this.cancelPointer();
  }
  cancelOnEscape(event) {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    this.journalNavigationRequest++;
    if (!this.pointer && !this.moveByClick && !this.allDayDrag) return;
    event.preventDefault();
    event.stopPropagation();
    this.cancelPointer({ waitForRelease: "wait" });
    this.endAllDayDrag();
    if (this.moveByClick) {
      this.clearClickMove();
      if (this.needsRefresh) this.refresh();
    }
  }
  cancelPointer({ waitForRelease, keepHover = false, keepResizePreview = false } = {}) {
    const pointer = this.pointer;
    if (!pointer) return;
    if (waitForRelease) pointer.cancelled = waitForRelease;
    else {
      this.pointer = void 0;
      pointer.listeners?.abort();
      if (pointer.element.hasPointerCapture(pointer.id)) pointer.element.releasePointerCapture(pointer.id);
    }
    if (pointer.hold !== void 0) this.root.win.clearTimeout(pointer.hold);
    pointer.element.removeClass("is-move-source");
    this.plane.removeClass("is-moving");
    this.plane.removeClass("is-resizing");
    pointer.resizeTip?.remove();
    pointer.resizeTip = void 0;
    if (!keepResizePreview && pointer.original && pointer.range && (pointer.type === "start" || pointer.type === "end")) {
      this.positionCard(pointer.element, pointer.original);
    }
    if (!keepHover) this.drawPreview();
    for (const item of pointer.group ?? []) {
      item.element.removeClass("is-move-source");
      item.preview?.remove();
    }
    if (pointer.type === "marquee") {
      this.marquee?.remove();
      this.marquee = void 0;
      this.showSelection(this.selected);
    }
    if (!waitForRelease && this.needsRefresh) this.root.win.requestAnimationFrame(() => {
      if (this.needsRefresh) this.refresh();
    });
  }
};

// src/main.ts
var EssorNCalendar = class extends import_obsidian10.Plugin {
  preferences = { ...defaults };
  store;
  sidebar;
  settingsWrite = Promise.resolve();
  async onload() {
    const saved = await this.loadData();
    const savedPrefix = typeof saved?.taskPrefix === "string" ? saved.taskPrefix : void 0;
    const marker = savedPrefix === void 0 ? await legacyTaskMarker(this.app.vault) : void 0;
    const range = saneRange(saved?.range) ?? defaults.range;
    this.preferences = {
      range,
      usual: usualRange(saved?.usual, range),
      heading: typeof saved?.heading === "string" ? saved.heading : defaults.heading,
      labels: normalizeLabels(saved?.labels) ?? defaultLabels(chinese),
      weeklyNotes: normalizeWeeklyNotes(saved?.weeklyNotes),
      monthSettings: normalizeMonthSettings(saved?.monthSettings),
      taskPrefix: normalizeTaskPrefix(savedPrefix ?? marker?.taskPrefix),
      showTaskPrefix: (saved?.showTaskPrefix ?? marker?.showTaskPrefix) !== false
    };
    if (marker?.taskPrefix !== void 0) {
      const { taskPrefix, showTaskPrefix } = this.preferences;
      await this.saveData({ ...saved, taskPrefix, showTaskPrefix }).catch((error) => console.error("EssorN Calendar could not import the task prefix.", error));
    }
    this.store = new TaskStore(this.app, () => this.refresh("notes"), () => this.preferences);
    const workspaceEvents = this.app.workspace;
    this.registerEvent(workspaceEvents.on("periodic-notes:settings-updated", () => this.refresh("journal-settings")));
    this.sidebar = new CalendarSidebar(this.app.workspace);
    for (const kind of calendarKinds) {
      this.registerView(viewTypes[kind], (leaf) => new CalendarView(leaf, {
        store: this.store,
        settings: this.preferences,
        setHours: (range2, usual) => this.setHours(range2, usual),
        setLabels: (labels) => this.setLabels(labels),
        syncDay: (day) => {
          void this.syncDay(kind, day).catch(showError);
        }
      }, kind));
    }
    this.registerHoverLinkSource(viewTypes.month, { display: "EssorN Calendar", defaultMod: true });
    this.addRibbonIcon("calendar-clock", t("Open EssorN Calendar", "\u6253\u5F00 EssorN Calendar"), () => this.sidebar.openBoth().catch(showError));
    this.addCommand({ id: "open-month", name: t("Open month calendar", "\u6253\u5F00\u6708\u5386"), callback: () => this.reveal("month").catch(showError) });
    this.addCommand({ id: "open-timeline", name: t("Open timeline", "\u6253\u5F00\u65F6\u95F4\u7EBF"), callback: () => this.reveal("timeline").catch(showError) });
    this.addCommand({
      id: "add-task",
      name: t("Add a timeline task", "\u6DFB\u52A0\u65F6\u95F4\u7EBF\u4EFB\u52A1"),
      callback: () => this.reveal("timeline").then((view) => view?.addTask()).catch(showError)
    });
    this.addCommand({
      id: "open-current-week",
      name: t("Open this week\u2019s note", "\u6253\u5F00\u672C\u5468\u5468\u8BB0"),
      callback: () => this.openCurrentWeek().catch(showError)
    });
    this.addCommand({
      id: "reveal-journal",
      name: t("Reveal the active note in the month calendar", "\u5728\u6708\u5386\u5B9A\u4F4D\u5F53\u524D\u7B14\u8BB0"),
      callback: () => {
        const file = this.app.workspace.getActiveFile();
        if (file) void this.reveal("month").then((view) => view?.revealActiveJournal(file)).catch(showError);
      }
    });
    this.addSettingTab(new CalendarSettings(this.app, this));
    this.app.workspace.onLayoutReady(() => {
      const read = (file) => {
        void this.store.refresh(file).catch((failure) => console.error("EssorN Calendar could not read a note.", failure));
      };
      this.registerEvent(this.app.vault.on("create", (file) => {
        if (file instanceof import_obsidian10.TFile) read(file);
      }));
      this.registerEvent(this.app.vault.on("modify", (file) => {
        if (file instanceof import_obsidian10.TFile) read(file);
      }));
      this.registerEvent(this.app.vault.on("delete", (file) => this.store.remove(file.path)));
      this.registerEvent(this.app.vault.on("rename", (file, oldPath) => {
        this.store.remove(oldPath);
        if (file instanceof import_obsidian10.TFile) read(file);
        else void this.store.load();
      }));
      void this.store.load();
      const frame = window.requestAnimationFrame(() => {
        void this.splitLegacyView().catch(showError);
      });
      this.register(() => window.cancelAnimationFrame(frame));
    });
  }
  onunload() {
    this.store?.clear();
  }
  setHours(range, usual) {
    return this.saveSettings({ range, usual });
  }
  setHeading(heading) {
    return this.saveSettings({ heading });
  }
  async setLabels(labels) {
    await this.saveSettings({ labels });
    this.refresh();
  }
  async setWeeklyNotes(weeklyNotes) {
    await this.saveSettings({ weeklyNotes: normalizeWeeklyNotes(weeklyNotes) });
    this.refresh("journal-settings");
  }
  async setMonthSettings(changes) {
    await this.saveSettings((saved) => ({ monthSettings: normalizeMonthSettings({ ...saved.monthSettings, ...changes }) }));
    this.refresh("journal-settings");
  }
  async setTaskMarker(changes) {
    await this.saveSettings(changes);
    this.refresh();
  }
  saveSettings(update) {
    const write = this.settingsWrite.catch(() => {
    }).then(async () => {
      const changes = typeof update === "function" ? update(this.preferences) : update;
      await this.saveData({ ...this.preferences, ...changes });
      Object.assign(this.preferences, changes);
    });
    this.settingsWrite = write;
    return write;
  }
  async splitLegacyView() {
    const timeline = this.sidebar.right("timeline");
    if (!timeline || this.sidebar.right("month")) return;
    const tab = timeline.view instanceof CalendarView ? timeline.view.legacyTab : timeline.getViewState().state?.tab;
    if (tab !== "month" && tab !== "timeline") return;
    const showMonth = tab === "month" && timeline.view.containerEl.isShown();
    const month = await this.sidebar.ensure("month");
    await timeline.loadIfDeferred();
    if (showMonth) await this.app.workspace.revealLeaf(month);
    this.app.workspace.requestSaveLayout();
  }
  async reveal(kind) {
    const leaf = await this.sidebar.ensure(kind);
    await this.app.workspace.revealLeaf(leaf);
    return leaf.view instanceof CalendarView ? leaf.view : void 0;
  }
  async openCurrentWeek() {
    const current = calendarKinds.map((kind) => this.sidebar.right(kind)?.view).find((view) => view instanceof CalendarView);
    const calendar = current ?? await this.reveal("month");
    await calendar?.openCurrentWeek();
  }
  async syncDay(from, day) {
    const other = this.sidebar.right(from === "month" ? "timeline" : "month");
    if (!other) return;
    if (other.isDeferred) await other.loadIfDeferred();
    if (other.view instanceof CalendarView) other.view.selectDay(day);
  }
  refresh(reason = "layout") {
    if (reason === "journal-settings") this.store.cancelJournalOpen();
    for (const kind of calendarKinds) {
      for (const leaf of this.app.workspace.getLeavesOfType(viewTypes[kind])) {
        if (!(leaf.view instanceof CalendarView)) continue;
        if (reason === "journal-settings") leaf.view.refreshJournalSettings();
        else leaf.view.refresh(reason);
      }
    }
  }
};
function showError(error) {
  new import_obsidian10.Notice(error instanceof Error ? error.message : String(error));
}
var CalendarSettings = class extends import_obsidian10.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  plugin;
  getSettingDefinitions() {
    return [
      {
        name: t("Daily note task section", "\u65E5\u8BB0\u4EFB\u52A1\u7AE0\u8282"),
        desc: t(
          "An optional Markdown heading or an existing comment marker. New tasks go beneath it. Leave blank to append to the daily note.",
          "\u53EF\u586B\u5199 Markdown \u6807\u9898\u6216\u73B0\u6709\u7684\u6CE8\u91CA\u6807\u8BB0\u3002\u65B0\u4EFB\u52A1\u5199\u5728\u8BE5\u7AE0\u8282\u4E0B\uFF0C\u7559\u7A7A\u5219\u8FFD\u52A0\u5230\u65E5\u8BB0\u672B\u5C3E\u3002"
        ),
        render: (setting) => {
          setting.addText((text) => {
            text.setPlaceholder("## Agenda").setValue(this.plugin.preferences.heading);
            text.inputEl.addEventListener("change", () => {
              void this.plugin.setHeading(text.getValue().trim()).catch((error) => {
                new import_obsidian10.Notice(error instanceof Error ? error.message : String(error));
              });
            });
          });
        }
      },
      {
        name: t("Timeline task prefix", "\u65F6\u95F4\u7EBF\u4EFB\u52A1\u524D\u7F00"),
        desc: t(
          "Show only checkboxes whose text begins with this prefix. New timeline tasks get the prefix. Leave blank to show all tasks.",
          "\u53EA\u663E\u793A\u4EE5\u6B64\u524D\u7F00\u5F00\u5934\u7684\u590D\u9009\u9879\uFF0C\u65B0\u5EFA\u65F6\u95F4\u7EBF\u4EFB\u52A1\u65F6\u81EA\u52A8\u6DFB\u52A0\u6B64\u524D\u7F00\u3002\u7559\u7A7A\u53EF\u663E\u793A\u5168\u90E8\u4EFB\u52A1\u3002"
        ),
        render: (setting) => {
          setting.addText((field) => {
            field.setValue(this.plugin.preferences.taskPrefix ?? "").setPlaceholder("\u{1F3AF}");
            field.inputEl.addEventListener("change", () => {
              const taskPrefix = normalizeTaskPrefix(field.getValue());
              void this.plugin.setTaskMarker({ taskPrefix }).catch((error) => this.settingError(error));
            });
          });
        }
      },
      {
        name: t("Show prefix on task cards", "\u5728\u4EFB\u52A1\u5361\u7247\u4E0A\u663E\u793A\u524D\u7F00"),
        render: (setting) => {
          setting.addToggle((field) => field.setValue(this.plugin.preferences.showTaskPrefix !== false).onChange((showTaskPrefix) => this.plugin.setTaskMarker({ showTaskPrefix }).catch((error) => this.settingError(error))));
        }
      },
      {
        name: t("Timeline labels", "\u65F6\u95F4\u7EBF\u6807\u7B7E"),
        desc: t("Enter one tag and its hex color per line, separated by a space.", "\u6BCF\u884C\u586B\u5199\u4E00\u4E2A\u6807\u7B7E\u548C\u5341\u516D\u8FDB\u5236\u989C\u8272\uFF0C\u4E2D\u95F4\u7528\u7A7A\u683C\u5206\u9694\u3002"),
        render: (setting) => {
          setting.addTextArea((field) => {
            field.setValue(formatLabels(this.plugin.preferences.labels ?? defaultLabels(chinese)));
            field.inputEl.rows = 4;
            field.inputEl.addEventListener("change", () => {
              const input = field.getValue();
              const labels = parseLabelText(input);
              if (!labels) {
                new import_obsidian10.Notice(t("Enter a tag and a color such as #task #557FBA on each line.", "\u8BF7\u6309\u300C#\u4EFB\u52A1 #557FBA\u300D\u7684\u683C\u5F0F\u6BCF\u884C\u586B\u5199\u4E00\u4E2A\u6807\u7B7E\u3002"));
                return;
              }
              void this.plugin.setLabels(labels).then(() => {
                if (field.getValue() === input) field.setValue(formatLabels(labels));
              }).catch((error) => {
                new import_obsidian10.Notice(error instanceof Error ? error.message : String(error));
              });
            });
          });
        }
      },
      {
        type: "group",
        heading: t("Month calendar", "\u6708\u5386"),
        items: [...this.monthDefinitions(), ...this.weeklyDefinitions()]
      }
    ];
  }
  monthDefinitions() {
    const inherit = t("Follow Calendar", "\u6CBF\u7528 Calendar");
    const saved = () => this.plugin.preferences.monthSettings;
    return [
      {
        name: t("Words per dot", "\u6BCF\u4E2A\u5706\u70B9\u7684\u5B57\u6570"),
        desc: t(
          "Use 0 to hide solid dots. Leave blank to use Calendar settings or the default of 250.",
          "\u8BBE\u4E3A 0 \u53EF\u9690\u85CF\u5B9E\u5FC3\u5706\u70B9\u3002\u7559\u7A7A\u65F6\u6CBF\u7528 Calendar \u8BBE\u7F6E\uFF0C\u7F3A\u7701\u503C\u4E3A 250\u3002"
        ),
        render: (setting) => {
          setting.addText((field) => {
            const read = () => saved()?.wordsPerDot?.toString() ?? "";
            field.inputEl.type = "number";
            field.inputEl.min = "0";
            field.inputEl.step = "any";
            field.setValue(read()).setPlaceholder(inherit);
            field.inputEl.addEventListener("change", () => {
              if (!field.inputEl.validity.valid) {
                field.setValue(read());
                new import_obsidian10.Notice(t("Enter zero or a positive number.", "\u8BF7\u8F93\u5165\u96F6\u6216\u6B63\u6570\u3002"));
                return;
              }
              const text = field.getValue();
              const wordsPerDot = text === "" ? void 0 : Number(text);
              void this.plugin.setMonthSettings({ wordsPerDot }).catch((error) => {
                field.setValue(read());
                this.settingError(error);
              });
            });
          });
        }
      },
      {
        name: t("First day of the week", "\u6BCF\u5468\u8D77\u59CB\u65E5"),
        desc: t(
          "Applies to the month grid and localized week numbers in weekly notes. ISO formats retain ISO numbering.",
          "\u7528\u4E8E\u6708\u5386\u6392\u5217\u548C\u5468\u8BB0\u4E2D\u7684\u672C\u5730\u5468\u6570\u3002ISO \u5468\u683C\u5F0F\u7EE7\u7EED\u4F7F\u7528 ISO \u7F16\u53F7\u3002"
        ),
        render: (setting) => {
          setting.addDropdown((field) => {
            field.addOption("", inherit).addOption("locale", t("Locale default", "\u6309\u8BED\u8A00\u9ED8\u8BA4\u8BBE\u7F6E"));
            const labels = ["\u661F\u671F\u65E5", "\u661F\u671F\u4E00", "\u661F\u671F\u4E8C", "\u661F\u671F\u4E09", "\u661F\u671F\u56DB", "\u661F\u671F\u4E94", "\u661F\u671F\u516D"];
            weekdays.forEach((day, index) => field.addOption(day, t(day[0].toUpperCase() + day.slice(1), labels[index])));
            field.setValue(saved()?.weekStart ?? "").onChange((value) => this.plugin.setMonthSettings({ weekStart: value ? value : void 0 }).catch((error) => {
              field.setValue(saved()?.weekStart ?? "");
              this.settingError(error);
            }));
          });
        }
      },
      {
        name: t("Month calendar language", "\u6708\u5386\u663E\u793A\u8BED\u8A00"),
        render: (setting) => {
          setting.addDropdown((field) => {
            field.addOption("", inherit).addOption("system-default", t("Obsidian language", "\u4F7F\u7528 Obsidian \u8BED\u8A00"));
            for (const locale of import_obsidian10.moment.locales().sort()) {
              if (normalizeMonthSettings({ locale })?.locale === locale) field.addOption(locale, locale);
            }
            field.setValue(saved()?.locale ?? "").onChange((value) => this.plugin.setMonthSettings({ locale: value || void 0 }).catch((error) => {
              field.setValue(saved()?.locale ?? "");
              this.settingError(error);
            }));
          });
        }
      }
    ];
  }
  weeklyDefinitions() {
    const saved = this.plugin.preferences.weeklyNotes;
    const configure = {
      name: t("Configure weekly notes in EssorN Calendar", "\u5728 EssorN Calendar \u4E2D\u8BBE\u7F6E\u5468\u8BB0"),
      desc: t(
        "When off, the month calendar uses the weekly settings from Periodic Notes or Calendar, if available.",
        "\u5173\u95ED\u65F6\uFF0C\u6708\u5386\u6CBF\u7528 Periodic Notes \u6216 Calendar \u4E2D\u5DF2\u6709\u7684\u5468\u8BB0\u8BBE\u7F6E\u3002"
      ),
      render: (setting) => {
        setting.addToggle((field) => field.setValue(saved !== void 0).onChange(async (enabled) => {
          field.setDisabled(true);
          try {
            const next = enabled ? await this.plugin.store.weeklyNoteSettings() : void 0;
            await this.plugin.setWeeklyNotes(next);
            this.update();
          } catch (error) {
            field.setValue(this.plugin.preferences.weeklyNotes !== void 0);
            this.settingError(error);
          } finally {
            field.setDisabled(false);
          }
        }));
      }
    };
    if (!saved) return [configure];
    const settings = { ...saved };
    const update = (changes) => {
      Object.assign(settings, changes);
      return this.plugin.setWeeklyNotes({ ...settings }).catch((error) => this.settingError(error));
    };
    const textSetting2 = (key, name, desc, placeholder) => ({
      name,
      desc,
      render: (setting) => {
        setting.addText((field) => {
          field.setValue(settings[key]).setPlaceholder(placeholder);
          field.inputEl.addEventListener("change", () => {
            void update({ [key]: field.getValue() });
          });
        });
      }
    });
    return [
      configure,
      textSetting2(
        "folder",
        t("Weekly note folder", "\u5468\u8BB0\u76EE\u5F55"),
        t("Vault-relative folder. Leave blank to use the vault root.", "\u586B\u5199\u5E93\u5185\u76EE\u5F55\u8DEF\u5F84\u3002\u7559\u7A7A\u5219\u5B58\u5230\u5E93\u6839\u76EE\u5F55\u3002"),
        "Weekly"
      ),
      textSetting2(
        "format",
        t("Weekly note format", "\u5468\u8BB0\u6587\u4EF6\u540D\u683C\u5F0F"),
        t("Moment date format. Use slashes for subfolders.", "\u4F7F\u7528 Moment \u65E5\u671F\u683C\u5F0F\uFF0C\u53EF\u7528\u659C\u6760\u6307\u5B9A\u5B50\u76EE\u5F55\u3002"),
        "GGGG-[W]WW"
      ),
      textSetting2(
        "template",
        t("Weekly note template", "\u5468\u8BB0\u6A21\u677F"),
        t("Path to the template note. Leave blank to create an empty note.", "\u586B\u5199\u6A21\u677F\u7B14\u8BB0\u8DEF\u5F84\u3002\u7559\u7A7A\u5219\u521B\u5EFA\u7A7A\u767D\u5468\u8BB0\u3002"),
        "Templates/Weekly.md"
      ),
      {
        name: t("Show week numbers", "\u663E\u793A\u5468\u6570"),
        render: (setting) => {
          setting.addToggle((field) => field.setValue(settings.showWeeks).onChange((showWeeks) => update({ showWeeks })));
        }
      }
    ];
  }
  settingError(error) {
    new import_obsidian10.Notice(error instanceof Error ? error.message : String(error));
  }
};
