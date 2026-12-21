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
  default: () => PomodoroPlugin
});
module.exports = __toCommonJS(main_exports);

// src/labels.ts
var import_obsidian = require("obsidian");
var zh = (0, import_obsidian.getLanguage)().startsWith("zh");
function t(en, cn) {
  return zh ? cn : en;
}
var names = {
  focusTime: t("Focus", "工作钟"),
  shortBreak: t("Short break", "短休息"),
  longBreak: t("Long break", "长休息")
};
function formatTotal(ms) {
  const s = Math.floor(ms / 1e3), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return [h && h + t("h", " 时"), m && m + t("m", " 分"), (!h && !m || s % 60) && s % 60 + t("s", " 秒")].filter(Boolean).join(" ");
}

// src/main.ts
var import_obsidian5 = require("obsidian");

// src/sound.ts
var tones = ["wood", "chime", "piano", "drop", "bowl", "digital", "fadingTriple"];
function toneOrDefault(value) {
  return tones.find((tone) => tone === value) ?? "wood";
}
function fadingTriple(rate) {
  const hz = 880 * 2 ** (1 / 12);
  const mix = new Float64Array(Math.round(2.6 * rate));
  const pulse = new Float64Array(Math.ceil(0.23 * rate));
  for (let i = 0; i < pulse.length; i++) {
    const time = i / rate;
    const phase = 2 * Math.PI * hz * time;
    const attack = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, time / 9e-3));
    const release = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (0.23 - time) / 0.045));
    const envelope = 0.72 * Math.exp(-Math.max(0, time - 0.064) / 0.019) + 0.28 * Math.exp(-time / 0.055);
    pulse[i] = attack * release * envelope * (Math.sin(phase) + 0.019 * Math.sin(phase * 2) + 4e-3 * Math.sin(phase * 3));
  }
  [0.23, 0.119, 0.052].forEach((level, group) => {
    [1, 0.97, 0.94].forEach((weight, beat) => {
      const start = Math.round(rate * (0.06 + group * 0.8 + beat * 0.153));
      for (let i = 0; i < pulse.length; i++) mix[start + i] += level * weight * pulse[i];
    });
  });
  return Float32Array.from(mix, (sample) => Math.round(sample * 32767) / 32768);
}
function synthesize(tone, rate) {
  if (tone === "fadingTriple") return fadingTriple(rate);
  const length = { wood: 1.1, chime: 2.2, piano: 2.1, drop: 1.4, bowl: 3.2, digital: 1.15 }[tone];
  const samples = new Float32Array(Math.round(rate * length));
  function note(start, duration, hz, level, decay, attack = 3e-3, sweep = 0) {
    const offset = Math.round(start * rate);
    const size = Math.min(samples.length - offset, Math.round(duration * rate));
    for (let i = 0; i < size; i++) {
      const t2 = i / rate;
      const envelope = (1 - Math.exp(-t2 / attack)) * Math.exp(-t2 / decay) * Math.min(1, (size - i) / (rate * 0.015));
      const phase = hz * t2 + sweep * 0.035 * (1 - Math.exp(-t2 / 0.035));
      samples[offset + i] += level * envelope * Math.sin(2 * Math.PI * phase);
    }
  }
  switch (tone) {
    case "wood":
      for (const start of [0, 0.22, 0.44]) {
        note(start, 0.26, 540, 0.38, 0.055, 15e-4);
        note(start, 0.26, 810, 0.171, 0.038, 15e-4);
        note(start, 0.26, 1490, 0.114, 0.018, 15e-4);
      }
      break;
    case "chime":
      [880, 1318.51, 1108.73].forEach((hz, i) => {
        note(i * 0.24, 1.5, hz, 0.19, 0.37);
        note(i * 0.24, 0.7, hz * 2.76, 0.045, 0.14);
      });
      break;
    case "piano":
      [329.63, 392, 523.25].forEach((hz, i) => {
        note(i * 0.23, 1.45, hz, 0.29, 0.38, 5e-3);
        note(i * 0.23, 1, hz * 2.002, 0.105, 0.21);
        note(i * 0.23, 0.55, hz * 3.006, 0.047, 0.13);
      });
      break;
    case "drop":
      note(0, 0.45, 970, 0.31, 0.08, 4e-3, -520);
      note(0.26, 0.52, 1290, 0.25, 0.1, 4e-3, -640);
      break;
    case "bowl":
      note(0, 3, 349.23, 0.24, 1.1, 0.017);
      note(0, 3, 350.1, 0.17, 1.2, 0.017);
      note(0, 2.4, 940.5, 0.09, 0.71);
      note(0, 1.7, 1701, 0.045, 0.35);
      break;
    case "digital":
      for (const start of [0, 0.18, 0.48, 0.66]) note(start, 0.105, 1046.5, 0.21, 1, 4e-3);
  }
  return samples;
}
var Alarm = class {
  context;
  playing;
  cache = /* @__PURE__ */ new Map();
  revision = 0;
  async unlock() {
    try {
      this.context ??= new AudioContext();
      if (this.context.state === "suspended") await this.context.resume();
    } catch {
    }
  }
  async play(tone, volume, duration) {
    this.stop();
    if (volume <= 0 || duration === 0) return;
    const revision = this.revision;
    await this.unlock();
    const audio = this.context;
    if (revision !== this.revision || !audio || audio.state !== "running") return;
    let buffer = this.cache.get(tone);
    if (!buffer) {
      const samples = synthesize(tone, audio.sampleRate);
      buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
      buffer.getChannelData(0).set(samples);
      this.cache.set(tone, buffer);
    }
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    source.loop = duration !== void 0;
    source.connect(gain);
    gain.connect(audio.destination);
    gain.gain.value = volume / 5;
    source.onended = () => {
      if (this.playing === source) this.playing = void 0;
      source.disconnect();
      gain.disconnect();
    };
    this.playing = source;
    const start = audio.currentTime;
    source.start(start);
    if (duration !== void 0) {
      gain.gain.setValueAtTime(volume / 5, start + duration - 0.02);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      source.stop(start + duration);
    }
  }
  stop() {
    this.revision++;
    this.playing?.stop();
    this.playing = void 0;
  }
  dispose() {
    this.stop();
    this.cache.clear();
    void this.context?.close();
  }
};

// src/timer.ts
var modes = ["focusTime", "shortBreak", "longBreak"];
var defaults = { focusTime: 1500, shortBreak: 300, longBreak: 900 };
function bounded(value, min, max, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}
function preferences(saved) {
  return {
    tone: toneOrDefault(saved?.tone),
    dark: typeof saved?.dark === "boolean" ? saved.dark : void 0,
    volume: bounded(saved?.volume, 0, 5, 3),
    ringDuration: bounded(saved?.ringDuration, 0, 60, 60),
    showRecords: saved?.showRecords !== false
  };
}
var Timer = class {
  durations = { ...defaults };
  mode;
  status;
  remainingMs;
  totalMs;
  count;
  focusMs;
  deadline = null;
  checkpoint = null;
  roundCompleted;
  constructor(saved = {}) {
    for (const mode of modes) {
      this.durations[mode] = Math.round(bounded(saved.durations?.[mode], 1, 7200, defaults[mode]));
    }
    this.mode = saved.mode && modes.includes(saved.mode) ? saved.mode : "focusTime";
    this.status = saved.status === "running" || saved.status === "paused" ? saved.status : "idle";
    this.remainingMs = bounded(saved.remainingMs, -1e15, 72e5, this.durations[this.mode] * 1e3);
    this.totalMs = bounded(saved.totalMs, Math.max(0, this.remainingMs), 1e15, Math.max(0, this.remainingMs));
    this.focusMs = bounded(saved.focusMs, 0, 1e15, 0);
    this.count = Math.floor(bounded(saved.count, 0, 1e9, 0));
    this.roundCompleted = saved.roundCompleted === true;
    if (this.status === "idle") this.reset();
    if (this.status === "running") {
      if (Number.isFinite(saved.deadline) && Number.isFinite(saved.checkpoint)) {
        this.deadline = saved.deadline;
        this.checkpoint = saved.checkpoint;
      } else this.status = "paused";
    }
  }
  get expired() {
    return this.status !== "idle" && this.remainingMs <= 0;
  }
  get nextMode() {
    if (this.mode !== "focusTime") return "focusTime";
    return this.count > 0 && this.count % 4 === 0 ? "longBreak" : "shortBreak";
  }
  // A stored deadline survives throttling, closed views, and plugin restarts.
  tick(now = Date.now()) {
    if (this.status !== "running" || this.deadline === null || this.checkpoint === null) return false;
    const until = Math.max(now, this.checkpoint);
    if (this.mode === "focusTime") this.focusMs += until - this.checkpoint;
    this.checkpoint = until;
    this.remainingMs = this.deadline - until;
    return this.completeIfDue();
  }
  completeIfDue() {
    if (!this.expired || this.roundCompleted) return false;
    this.roundCompleted = true;
    if (this.mode === "focusTime") this.count++;
    return true;
  }
  display() {
    const seconds = Math.ceil(this.remainingMs / 1e3);
    return {
      minutes: Math.floor(Math.abs(seconds) / 60),
      seconds: Math.abs(seconds) % 60,
      negative: seconds < 0
    };
  }
  toggle(now = Date.now()) {
    this.tick(now);
    if (this.expired) return this.reset(now);
    if (this.status === "running") {
      this.status = "paused";
      this.deadline = this.checkpoint = null;
    } else {
      this.status = "running";
      this.deadline = now + this.remainingMs;
      this.checkpoint = now;
    }
  }
  reset(now = Date.now(), clearRecords = false) {
    this.tick(now);
    this.status = "idle";
    this.remainingMs = this.totalMs = this.durations[this.mode] * 1e3;
    this.deadline = this.checkpoint = null;
    this.roundCompleted = false;
    if (clearRecords) this.count = this.focusMs = 0;
  }
  switchMode(mode, now = Date.now()) {
    this.tick(now);
    this.mode = mode;
    this.reset(now);
  }
  setSeconds(seconds, now = Date.now()) {
    if (!Number.isFinite(seconds)) return false;
    const completed = this.tick(now);
    const next = Math.max(this.status === "idle" ? 1 : -1e12, Math.min(7200, Math.round(seconds))) * 1e3;
    if (this.status === "idle") {
      this.durations[this.mode] = next / 1e3;
      this.totalMs = next;
    } else {
      this.totalMs = Math.max(0, next, this.totalMs + next - this.remainingMs);
    }
    this.remainingMs = next;
    if (this.status === "running") {
      this.deadline = now + next;
      this.checkpoint = now;
    }
    return this.completeIfDue() || completed;
  }
  adjust(seconds, now = Date.now()) {
    const completed = this.tick(now);
    return this.setSeconds(Math.ceil(this.remainingMs / 1e3) + seconds, now) || completed;
  }
};

// src/view.ts
var import_obsidian4 = require("obsidian");

// src/digit.ts
var import_obsidian2 = require("obsidian");
function digit(parent, plugin, unit) {
  const minute = unit === 60;
  const label = minute ? t("minutes", "分钟") : t("seconds", "秒");
  const wrap = parent.createSpan({ cls: "pomo-digit-wrap" });
  const step = (direction) => {
    const increase = direction === 1;
    const button = wrap.createEl("button", {
      cls: "pomo-step " + (increase ? "pomo-up" : "pomo-down"),
      attr: { "aria-label": (increase ? t("Increase ", "增加一") : t("Decrease ", "减少一")) + label }
    });
    (0, import_obsidian2.setIcon)(button, increase ? "chevron-up" : "chevron-down");
    button.onclick = () => plugin.change((timer) => timer.adjust(unit * direction));
  };
  step(1);
  const face = wrap.createEl("button", { cls: "pomo-digit", attr: {
    "aria-label": t("Edit ", "修改") + label,
    title: t("Click to edit, drag or scroll to adjust ", "点击编辑，上下拖动或滚轮调整") + label
  } });
  const input = wrap.createEl("input", { cls: "pomo-editor", type: "number", attr: {
    "aria-label": label,
    min: "0",
    max: minute ? "120" : "59",
    step: "1",
    inputmode: "numeric"
  } });
  input.hidden = true;
  step(-1);
  let original = 0;
  let dragged = false;
  let wheel = 0;
  let drag;
  function finish(commit) {
    if (input.hidden) return;
    input.hidden = true;
    wrap.removeClass("is-editing");
    if (commit && input.value !== "" && input.validity.valid) {
      const value = input.valueAsNumber;
      const seconds = minute ? value * 60 + original % 60 : Math.floor(original / 60) * 60 + value;
      plugin.change((timer) => timer.setSeconds(seconds));
    }
  }
  face.onclick = (e) => {
    if (dragged && e.detail) {
      dragged = false;
      return;
    }
    plugin.tick();
    original = Math.max(0, Math.ceil(plugin.timer.remainingMs / 1e3));
    input.valueAsNumber = minute ? Math.floor(original / 60) : original % 60;
    wrap.addClass("is-editing");
    input.hidden = false;
    input.focus();
    input.select();
  };
  input.onblur = () => finish(true);
  input.onkeydown = (e) => {
    if (e.key !== "Enter" && e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    finish(e.key === "Enter");
    face.focus();
  };
  face.onkeydown = (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      plugin.change((timer) => timer.adjust(e.key === "ArrowUp" ? unit : -unit));
    }
  };
  face.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    wheel += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
    if (Math.abs(wheel) >= 24) {
      plugin.change((timer) => timer.adjust(wheel < 0 ? unit : -unit));
      wheel = 0;
    }
  }, { passive: false });
  face.onpointerdown = (e) => {
    if (e.button !== 0) return;
    plugin.tick();
    dragged = false;
    drag = { id: e.pointerId, y: e.clientY, seconds: Math.ceil(plugin.timer.remainingMs / 1e3), steps: 0 };
    face.setPointerCapture(e.pointerId);
  };
  face.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const steps = Math.trunc((drag.y - e.clientY) / 10);
    if (steps !== drag.steps) {
      drag.steps = steps;
      dragged = true;
      const value = drag.seconds + steps * unit;
      plugin.change((timer) => timer.setSeconds(value));
    }
  };
  face.onlostpointercapture = () => {
    drag = void 0;
  };
  return face;
}

// src/sound-picker.ts
var import_obsidian3 = require("obsidian");
var labels = {
  wood: t("Wood block", "木鱼"),
  chime: t("Wind chimes", "风铃"),
  piano: t("Piano", "钢琴"),
  drop: t("Water drops", "水滴"),
  bowl: t("Singing bowl", "颂钵"),
  digital: t("Digital", "电子音"),
  fadingTriple: t("Fading triple", "渐弱三连音")
};
var paths = {
  wood: "M5.7 9.4C7.4 8 10 7.5 13 8c4.6.6 8 4.5 8 8.5 0 2.4-2 4-5 4H7c-3.2 0-5-2.1-4.6-5.2.2-1.9 1.4-4.5 3.3-5.9ZM3 14h8l2-1.8M16.3 4.4l5-1.9M16.3 4.5a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0",
  chime: "M12 2v2m-7 7.4C5 7.5 7.8 4 12 4s7 3.5 7 7.4L20 13H4l1-1.6ZM9 13a3 3 0 0 0 6 0m-3 3.2V18m-1.5 0h3v4h-3zM8.5 9.7c.4-1 1-1.8 2-2.2",
  piano: "M4 4h16q1.5 0 1.5 1.5v13Q21.5 20 20 20H4q-1.5 0-1.5-1.5v-13Q2.5 4 4 4zM8.8 4v16m6.4 0V4M8 4v9h1.6V4m4.8 0v9H16V4",
  drop: "M12 2C10.7 5.4 4.9 10.8 4.9 15a7.1 7.1 0 0 0 14.2 0C19.1 10.8 13.3 5.4 12 2ZM8.6 15.1a3.4 3.4 0 0 0 2.6 3.3",
  bowl: "M2.6 10.4h18.8c0 5-4.1 8.5-9.4 8.5s-9.4-3.5-9.4-8.5ZM8 21h8M4.4 7.8h15.2M13 7.5l6.4-5.1",
  digital: "M2.5 10v4m4-7.5v11M10.5 3v18m4-14.5v11m4-9v7m3-5v3",
  fadingTriple: "M2 8v8M4.5 4v16M7 8v8M10 9.5v5m2.5-7.5v10m2.5-7.5v5m3-4v3m2-4.5v6m2-4.5v3"
};
function soundPicker(box, row, initial, volume) {
  let selected = initial;
  const preview = new Alarm();
  const trigger = row.createEl("button", {
    cls: "pomo-sound-trigger",
    type: "button",
    attr: { "aria-haspopup": "dialog", "aria-expanded": "false" }
  });
  const value = trigger.createSpan({ text: labels[initial] });
  (0, import_obsidian3.setIcon)(trigger.createSpan(), "chevron-down");
  const popup = box.createEl("dialog", {
    cls: "pomo-sound-menu",
    attr: { "aria-label": t("Choose alarm sound", "选择提示音") }
  });
  const list = popup.createDiv({ cls: "pomo-sound-list" });
  const buttons = tones.map((tone) => {
    const button = list.createEl("button", { type: "button", cls: "pomo-sound-choice" });
    button.createSvg("svg", { cls: "pomo-sound-symbol", attr: { viewBox: "0 0 24 24", "aria-hidden": true } }).createSvg("path", { attr: { d: paths[tone] } });
    button.createSpan({ text: labels[tone] });
    (0, import_obsidian3.setIcon)(button.createSpan({ cls: "pomo-sound-mark" }), "check");
    button.onclick = () => choose(tone);
    return button;
  });
  const footer = popup.createDiv({ cls: "pomo-sound-footer" });
  const speaker = footer.createSpan();
  const status = footer.createSpan({ attr: { "aria-live": "polite" } });
  const confirm = footer.createEl("button", { cls: "pomo-primary", type: "button", text: t("Confirm", "确定") });
  function update() {
    value.setText(labels[selected]);
    const muted = volume.valueAsNumber === 0;
    status.setText(muted ? t("Muted", "已静音") : labels[selected]);
    (0, import_obsidian3.setIcon)(speaker, muted ? "volume-x" : "volume-2");
    buttons.forEach((button, i) => {
      const active = tones[i] === selected;
      button.ariaPressed = String(active);
      button.tabIndex = active ? 0 : -1;
    });
  }
  function choose(tone) {
    selected = tone;
    update();
    buttons[tones.indexOf(tone)].focus();
    void preview.play(tone, volume.valueAsNumber);
  }
  function position() {
    const anchor = trigger.getBoundingClientRect();
    const { innerWidth, innerHeight } = popup.win;
    const { offsetWidth: width, offsetHeight: height } = popup;
    const below = anchor.bottom + 6;
    const above = anchor.top - 6 - height;
    const y = below + height > innerHeight - 8 && above >= 8 ? above : below;
    popup.setCssProps({
      "--pomo-menu-x": Math.max(8, Math.min(anchor.right - width, innerWidth - width - 8)) + "px",
      "--pomo-menu-y": Math.max(8, Math.min(y, innerHeight - height - 8)) + "px"
    });
  }
  trigger.onclick = () => {
    if (popup.open) return;
    update();
    trigger.ariaExpanded = "true";
    box.addClass("pomo-choosing");
    popup.showModal();
    position();
    popup.win.addEventListener("resize", position);
    const active = buttons[tones.indexOf(selected)];
    active.focus({ preventScroll: true });
    active.scrollIntoView({ block: "nearest" });
  };
  popup.oncancel = (e) => e.preventDefault();
  popup.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (tones.indexOf(selected) + (e.key === "ArrowDown" ? 1 : -1) + tones.length) % tones.length;
    choose(tones[next]);
  };
  confirm.onclick = () => {
    preview.stop();
    popup.win.removeEventListener("resize", position);
    trigger.ariaExpanded = "false";
    box.removeClass("pomo-choosing");
    popup.close();
    trigger.focus({ preventScroll: true });
  };
  box.addEventListener("close", () => {
    popup.win.removeEventListener("resize", position);
    preview.dispose();
  }, { once: true });
  return () => selected;
}

// src/dialogs.ts
function dialog(root, title) {
  const box = root.createEl("dialog", { cls: "pomodoro-dialog", attr: { "aria-label": title } });
  const head = box.createDiv({ cls: "pomo-row" });
  head.createEl("strong", { text: title });
  const close = head.createEl("button", { text: "×", cls: "pomo-icon", attr: { "aria-label": t("Close", "关闭") } });
  close.onclick = () => box.close();
  box.onclose = () => box.remove();
  box.onkeydown = (e) => e.stopPropagation();
  return box;
}
function resetDialog(root, plugin) {
  const box = dialog(root, t("Reset timer", "重置番茄钟"));
  box.createEl("p", { text: t("End this session and clear the session count and total focus time? Your settings will stay the same.", "结束本轮并清空专注次数和累计时长？自定义设置会保留。") });
  const actions = box.createDiv({ cls: "pomo-row" });
  actions.createEl("button", { text: t("Cancel", "取消") }).onclick = () => box.close();
  actions.createEl("button", { cls: "pomo-primary", text: t("Reset timer", "确认重置") }).onclick = () => {
    plugin.change((timer) => timer.reset(Date.now(), true));
    box.close();
  };
  box.showModal();
}
function settingsDialog(root, plugin) {
  const { prefs } = plugin;
  const box = dialog(root, t("Pomodoro settings", "番茄钟设置"));
  const form = box.createEl("form");
  function field(label) {
    const row = form.createEl("label", { cls: "pomo-field" });
    row.createSpan({ text: label });
    return row;
  }
  const picker = field(t("Alarm sound", "提示音"));
  const volume = field(t("Alarm volume", "提示音音量")).createEl("input", {
    type: "range",
    value: String(prefs.volume),
    attr: { min: 0, max: 5, step: 1 }
  });
  const selectedTone = soundPicker(box, picker, prefs.tone, volume);
  const ring = field(t("Alarm length (sec)", "响铃时间（秒）")).createEl("input", {
    type: "number",
    value: String(prefs.ringDuration),
    attr: { min: 0, max: 60, step: 1 }
  });
  ring.required = true;
  const records = field(t("Show focus totals", "显示专注记录")).createEl("input", { type: "checkbox" });
  records.checked = prefs.showRecords;
  form.createEl("p", { text: t("Set volume or alarm length to zero to mute.", "音量或响铃时间设为 0 即静音。") });
  const actions = form.createDiv({ cls: "pomo-row pomo-save-row" });
  actions.createEl("button", { cls: "pomo-primary", text: t("Save settings", "保存设置"), type: "submit" });
  form.onsubmit = (e) => {
    e.preventDefault();
    if (box.querySelector(".pomo-sound-menu[open]")) return;
    prefs.tone = selectedTone();
    prefs.volume = volume.valueAsNumber;
    prefs.ringDuration = ring.valueAsNumber;
    prefs.showRecords = records.checked;
    plugin.savePreferences();
    box.close();
  };
  box.showModal();
}

// src/view.ts
var VIEW = "essorn-pomodoro";
var ICON = "essorn-pomodoro-clock";
function iconButton(parent, title, icon, action) {
  const button = parent.createEl("button", { cls: "pomo-icon", attr: { "aria-label": title, title } });
  (0, import_obsidian4.setIcon)(button, icon);
  button.onclick = action;
  return button;
}
function setText(el, text) {
  if (el.textContent !== text) el.setText(text);
}
function dial(parent, plugin) {
  const clock = parent.createDiv({ cls: "pomo-dial" });
  const svg = clock.createSvg("svg", { cls: "pomo-ring", attr: { viewBox: "0 0 240 240", "aria-hidden": "true" } });
  const circle = { cx: 120, cy: 120, r: 114, fill: "none", "stroke-width": 6 };
  svg.createSvg("circle", { cls: "pomo-track", attr: circle });
  const ring = svg.createSvg("circle", { cls: "pomo-arc", attr: {
    ...circle,
    transform: "rotate(-90 120 120)",
    pathLength: 100,
    "stroke-dasharray": "100 100",
    "stroke-linecap": "round"
  } });
  for (let i = 0; i < 60; i++) {
    svg.createSvg("line", { cls: i % 5 ? "pomo-tick" : "pomo-hour", attr: {
      x1: 120,
      x2: 120,
      y1: 17,
      y2: i % 5 ? 20 : 24,
      "stroke-width": i % 5 ? 1 : 1.8,
      transform: "rotate(" + i * 6 + " 120 120)"
    } });
  }
  const time = clock.createDiv({ cls: "pomo-time", attr: { role: "timer", "aria-live": "off" } });
  const sign = time.createSpan({ text: "−" });
  const min = digit(time, plugin, 60);
  time.createSpan({ cls: "pomo-colon", text: ":" });
  const sec = digit(time, plugin, 1);
  const status = clock.createDiv({ cls: "pomo-state", attr: { role: "status" } });
  const rounds = clock.createDiv({ cls: "pomo-rounds", attr: { role: "img" } });
  const dots = Array.from({ length: 4 }, () => rounds.createSpan());
  return () => {
    const timer = plugin.timer;
    const { minutes, seconds, negative } = timer.display();
    setText(min, String(minutes).padStart(2, "0"));
    setText(sec, String(seconds).padStart(2, "0"));
    sign.hidden = !negative;
    const extra = Math.max(0, String(minutes).length - 2) + Number(negative);
    time.style.setProperty("--pomo-scale", String(4.7 / (4.7 + extra)));
    time.ariaLabel = (negative ? t("Overtime ", "超时 ") : "") + minutes + t(" min ", " 分 ") + seconds + t(" sec", " 秒");
    const progress = timer.totalMs ? Math.min(1, Math.max(0, timer.remainingMs / timer.totalMs)) : 0;
    ring.setAttribute("stroke-dashoffset", String((1 - progress) * 100));
    clock.toggleClass("is-expired", timer.expired);
    const isFocus = timer.mode === "focusTime";
    const count = timer.count;
    const inCycle = count && count % 4 === 0 && (!isFocus || timer.roundCompleted) ? 4 : count % 4;
    const label = isFocus ? t("Round ", "第 ") + (count + (timer.roundCompleted ? 0 : 1)) + t("", " 轮") : names[timer.mode];
    const active = isFocus ? t("Focusing", "专注中") : t("On break", "休息中");
    setText(status, timer.expired ? negative ? t("Overtime", "已超时") : t("Time is up", "已到时") : timer.status === "idle" ? label : timer.status === "running" ? active : t("Paused", "已暂停"));
    rounds.title = rounds.ariaLabel = t("Completed ", "本组已完成 ") + inCycle + t(" / 4 focus sessions", " / 4 轮专注");
    rounds.hidden = !plugin.prefs.showRecords;
    dots.forEach((dot, i) => {
      dot.toggleClass("is-complete", i < inCycle);
      dot.toggleClass("is-current", i === inCycle && isFocus && !timer.roundCompleted);
    });
  };
}
var PomodoroView = class extends import_obsidian4.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
  }
  plugin;
  root;
  redraw;
  getViewType() {
    return VIEW;
  }
  getDisplayText() {
    return t("Pomodoro", "番茄钟");
  }
  getIcon() {
    return ICON;
  }
  focusPanel() {
    this.root?.focus({ preventScroll: true });
  }
  render() {
    this.redraw?.();
  }
  async onOpen() {
    this.contentEl.empty();
    this.contentEl.addClass("pomodoro-content");
    this.root = this.contentEl.createDiv({ cls: "pomodoro-panel", attr: { tabindex: -1 } });
    this.redraw = this.build();
    this.render();
  }
  async onClose() {
    this.redraw = void 0;
    for (const box of this.contentEl.querySelectorAll("dialog[open]")) box.close();
    this.contentEl.empty();
    this.contentEl.removeClass("pomodoro-content");
  }
  build() {
    const { root, plugin } = this;
    const { timer, prefs } = plugin;
    root.lang = t("en", "zh");
    const main = root.createDiv({ cls: "pomo-main" });
    const header = main.createDiv({ cls: "pomo-header" });
    const logo = header.createSpan({ cls: "pomo-logo" });
    (0, import_obsidian4.setIcon)(logo, ICON);
    header.createSpan({ cls: "pomo-title", text: this.getDisplayText() });
    const toggleTheme = () => {
      const dark = !(prefs.dark ?? this.app.isDarkMode());
      prefs.dark = dark === this.app.isDarkMode() ? void 0 : dark;
      plugin.savePreferences();
    };
    const toggleFull = async () => {
      try {
        if (root.doc.fullscreenElement === root) await root.doc.exitFullscreen();
        else await root.requestFullscreen();
      } catch {
        new import_obsidian4.Notice(t("Full screen is unavailable in this window.", "当前窗口无法全屏显示番茄钟。"));
      }
    };
    const theme = iconButton(header, t("Dark mode", "夜间模式"), "moon", toggleTheme);
    const full = iconButton(header, t("Full screen", "全屏"), "maximize", () => {
      void toggleFull();
    });
    this.registerDomEvent(root.doc, "fullscreenchange", () => {
      const expanded = root.doc.fullscreenElement === root;
      full.title = full.ariaLabel = expanded ? t("Exit full screen", "退出全屏") : t("Full screen", "全屏");
      (0, import_obsidian4.setIcon)(full, expanded ? "minimize" : "maximize");
    });
    iconButton(header, t("Settings", "设置"), "settings", () => settingsDialog(root, plugin));
    const tabs = main.createDiv({ cls: "pomo-tabs", attr: { role: "tablist", "aria-label": t("Timer mode", "计时模式") } });
    const select = (mode) => {
      if (mode !== timer.mode) plugin.change((clock) => clock.switchMode(mode));
    };
    const buttons = modes.map((mode) => {
      const tab = tabs.createEl("button", { text: names[mode], attr: { role: "tab", "data-mode": mode } });
      tab.onclick = () => select(mode);
      return tab;
    });
    const renderDial = dial(main, plugin);
    const controls = main.createDiv({ cls: "pomo-controls" });
    const stop = controls.createEl("button", { text: t("End session", "结束本轮"), attr: { title: t("Stop the timer and alarm and keep your totals", "停止计时和铃声，保留专注记录") } });
    stop.onclick = () => plugin.change((clock) => clock.reset());
    const start = controls.createEl("button", { cls: "pomo-primary" });
    const play = start.createSpan();
    const startLabel = start.createSpan();
    start.onclick = () => plugin.toggle();
    const next = controls.createEl("button", { cls: "pomo-primary" });
    next.onclick = () => plugin.change((clock) => clock.switchMode(clock.nextMode));
    const adjust = main.createDiv({ cls: "pomo-adjust" });
    const caption = adjust.createDiv({ cls: "pomo-row" });
    const duration = caption.createSpan({ cls: "pomo-subtitle" });
    const plus = caption.createEl("button", { cls: "pomo-extra", text: t("+1 min", "+1 分钟") });
    plus.onclick = () => plugin.change((clock) => clock.adjust(60));
    const sliderRow = adjust.createDiv({ cls: "pomo-slider" });
    iconButton(sliderRow, t("Subtract a minute", "减少一分钟"), "minus", () => plugin.change((clock) => clock.adjust(-60)));
    const slider = sliderRow.createEl("input", { type: "range", attr: { min: 1, max: 120, step: 1, "aria-label": t("Duration in minutes", "计时时长（分钟）") } });
    slider.oninput = () => plugin.change((clock) => clock.setSeconds(slider.valueAsNumber * 60));
    iconButton(sliderRow, t("Add a minute", "增加一分钟"), "plus", () => plugin.change((clock) => clock.adjust(60)));
    const presets = adjust.createDiv({ cls: "pomo-presets" });
    const quick = [5, 15, 25, 45, 60].map((value) => {
      const button = presets.createEl("button", { text: value + t("m", " 分"), attr: { "aria-label": value + t(" minutes", " 分钟") } });
      button.onclick = () => plugin.change((clock) => clock.setSeconds(value * 60));
      return { value, button };
    });
    const records = main.createDiv({ cls: "pomo-records" });
    const stat = (label, icon) => {
      const col = records.createDiv();
      const line = col.createDiv();
      (0, import_obsidian4.setIcon)(line.createSpan(), icon);
      line.createSpan({ text: label });
      return col.createEl("strong");
    };
    const count = stat(t("Sessions", "完成专注"), "circle-check");
    const total = stat(t("Focus time", "专注合计"), "clock");
    const footer = main.createDiv({ cls: "pomo-footer" });
    const help = footer.createEl("details");
    help.createEl("summary", { text: t("Help and shortcuts", "使用说明与快捷键") });
    help.createEl("p", { text: t("Long break every 4 focus sessions.", "每 4 轮专注后可进入长休息。") });
    for (const [key, action] of [
      [t("Space", "空格"), t("Start/pause/end overtime", "开始、暂停、继续或结束超时")],
      ["F", t("Toggle full screen", "切换全屏")],
      ["T", t("Switch theme", "切换主题")],
      ["Shift + ←", t("Previous mode", "上一个模式")],
      ["Shift + →", t("Next mode", "下一个模式")]
    ]) {
      const row = help.createDiv({ cls: "pomo-row pomo-shortcut" });
      row.createEl("kbd", { text: key });
      row.createSpan({ text: action });
    }
    const reset = footer.createEl("button", { cls: "pomo-reset", attr: { title: t("Reset the timer and clear totals", "重置计时并清空专注记录") } });
    (0, import_obsidian4.setIcon)(reset.createSpan(), "rotate-ccw");
    reset.createSpan({ text: t("Reset", "重置") });
    reset.onclick = () => resetDialog(root, plugin);
    root.onkeydown = (e) => {
      if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, select, dialog, summary, [contenteditable=true]")) return;
      const arrow = e.key === "ArrowLeft" || e.key === "ArrowRight";
      const onTab = tabs.contains(e.target);
      if (e.shiftKey && arrow || onTab && (arrow || e.key === "Home" || e.key === "End")) {
        const index = e.key === "Home" ? 0 : e.key === "End" ? 2 : (modes.indexOf(timer.mode) + (e.key === "ArrowRight" ? 1 : 2)) % 3;
        select(modes[index]);
        buttons[index].focus();
      } else if (e.code === "Space" && !e.target.closest("button")) {
        if (!e.repeat) plugin.toggle();
      } else if (e.key.toLowerCase() === "t") {
        if (!e.repeat) toggleTheme();
      } else if (e.key.toLowerCase() === "f") {
        if (!e.repeat) void toggleFull();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
    return () => {
      root.dataset.mode = timer.mode;
      const dark = prefs.dark ?? this.app.isDarkMode();
      root.toggleClass("pomo-dark", dark);
      if (theme.ariaPressed !== String(dark)) {
        theme.title = theme.ariaLabel = dark ? t("Light mode", "日间模式") : t("Dark mode", "夜间模式");
        theme.ariaPressed = String(dark);
        (0, import_obsidian4.setIcon)(theme, dark ? "sun" : "moon");
      }
      buttons.forEach((button, index) => {
        const selected = timer.mode === modes[index];
        button.ariaSelected = String(selected);
        button.tabIndex = selected ? 0 : -1;
      });
      renderDial();
      stop.hidden = timer.status === "idle";
      start.hidden = timer.expired;
      const action = timer.status === "idle" ? timer.mode === "focusTime" ? t("Start focus", "开始专注") : t("Start break", "开始休息") : timer.status === "running" ? t("Pause", "暂停") : t("Resume", "继续");
      if (startLabel.textContent !== action) {
        (0, import_obsidian4.setIcon)(play, timer.status === "running" ? "pause" : "play");
        startLabel.setText(action);
      }
      next.hidden = !timer.expired;
      setText(next, t(names[timer.nextMode], "进入" + names[timer.nextMode]));
      setText(duration, timer.expired ? t("Adjust duration", "调整时长") : timer.status !== "idle" ? t("Time left", "剩余时长") : timer.mode === "focusTime" ? t("Focus duration", "专注时长") : t("Break duration", "休息时长"));
      slider.valueAsNumber = Math.max(1, Math.floor(Math.ceil(timer.remainingMs / 1e3) / 60));
      slider.style.setProperty("--pomo-position", (slider.valueAsNumber - 1) / 119 * 100 + "%");
      for (const { value, button } of quick) button.ariaPressed = String(Math.ceil(timer.remainingMs / 1e3) === value * 60);
      records.hidden = !prefs.showRecords;
      setText(count, timer.count + t("", " 次"));
      setText(total, formatTotal(timer.focusMs));
    };
  }
};

// src/main.ts
var KEY = "essorn-pomodoro:v1";
var tomato = `<g fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M35 23C18 21 7 34 7 52c0 22 15 38 35 38 5 0 6-2 8-2s4 2 9 2c19 0 34-17 34-38 0-18-11-31-28-29"/>
  <path d="M33 11l17 12 17-12M50 23V6M34 34l16-11 16 11M50 47v12l11 7"/>
</g>`;
var PomodoroPlugin = class extends import_obsidian5.Plugin {
  timer;
  prefs;
  alarm = new Alarm();
  opening;
  interval;
  notice;
  storageError = false;
  lastDisplay = "";
  onload() {
    let saved = null;
    try {
      saved = this.app.loadLocalStorage(KEY);
    } catch {
      this.warnStorage();
    }
    this.timer = new Timer(saved?.timer ?? {});
    this.prefs = preferences(saved?.prefs);
    (0, import_obsidian5.addIcon)(ICON, tomato);
    this.register(() => (0, import_obsidian5.removeIcon)(ICON));
    this.registerView(VIEW, (leaf) => new PomodoroView(leaf, this));
    const open = () => {
      this.opening ??= this.reveal().catch(() => {
        new import_obsidian5.Notice(t("Unable to open the timer in the right sidebar.", "无法打开番茄钟，请检查右侧栏。"));
      }).finally(() => {
        this.opening = void 0;
      });
      return this.opening;
    };
    this.addRibbonIcon(ICON, t("Open timer", "打开番茄钟"), open);
    this.addCommand({ id: "open", name: t("Open timer", "打开番茄钟"), callback: open });
    this.registerEvent(this.app.workspace.on("css-change", () => this.render()));
    this.registerDomEvent(activeDocument, "visibilitychange", () => this.tick());
    this.registerDomEvent(window, "focus", () => this.tick());
    this.register(() => {
      window.clearInterval(this.interval);
      this.alarm.dispose();
      this.notice?.hide();
    });
    if (this.timer.status === "running") {
      if (this.timer.tick()) this.save();
      void this.alarm.unlock();
      this.schedule();
    }
  }
  async reveal() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW)[0];
    if (!leaf) {
      const right = workspace.getRightLeaf(false);
      if (!right) throw new Error("Sidebar unavailable");
      leaf = right;
      await leaf.setViewState({ type: VIEW, active: true });
    }
    await workspace.revealLeaf(leaf);
    if (leaf.view instanceof PomodoroView) leaf.view.focusPanel();
  }
  warnStorage() {
    if (!this.storageError) new import_obsidian5.Notice(t("Local storage unavailable. Timer settings and totals may be lost.", "番茄钟无法读写本地数据，设置或记录可能丢失。"));
    this.storageError = true;
  }
  save() {
    try {
      this.app.saveLocalStorage(KEY, { timer: this.timer, prefs: this.prefs });
      this.storageError = false;
    } catch {
      this.warnStorage();
    }
  }
  schedule() {
    if (this.timer.status !== "running") {
      window.clearInterval(this.interval);
      this.interval = void 0;
    } else {
      this.interval ??= window.setInterval(() => this.tick(), 250);
    }
  }
  render() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW)) {
      if (leaf.view instanceof PomodoroView) leaf.view.render();
    }
  }
  finish() {
    this.notice?.hide();
    this.notice = new import_obsidian5.Notice(t(
      `${names[this.timer.mode]} finished. Up next is ${names[this.timer.nextMode]}.`,
      `${names[this.timer.mode]}已结束，可以进入${names[this.timer.nextMode]}。`
    ), 8e3);
    void this.alarm.play(this.prefs.tone, this.prefs.volume, this.prefs.ringDuration);
    this.save();
  }
  tick() {
    if (this.timer.status !== "running") return;
    if (this.timer.tick()) this.finish();
    const display = Math.ceil(this.timer.remainingMs / 1e3) + "/" + Math.floor(this.timer.focusMs / 1e3);
    if (display !== this.lastDisplay) {
      this.lastDisplay = display;
      this.render();
    }
  }
  change(action) {
    this.alarm.stop();
    this.notice?.hide();
    this.lastDisplay = "";
    const completed = action(this.timer);
    if (completed && this.timer.expired) this.finish();
    else this.save();
    this.schedule();
    this.render();
  }
  toggle() {
    void this.alarm.unlock();
    this.change((timer) => timer.toggle());
  }
  savePreferences() {
    if (!this.prefs.volume || !this.prefs.ringDuration) this.alarm.stop();
    this.save();
    this.render();
  }
};
