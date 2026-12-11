"use strict";

const { MarkdownView, Notice, Plugin, PluginSettingTab, Setting, TFolder } = require("obsidian");

const DEFAULTS = { location: "note", folder: "drawio" };
const UNSAFE_SEGMENT = /[\x00-\x1f\\/:*?"<>|#^[\]%]/;
const EMPTY_DIAGRAM = `<mxfile>
  <diagram id="page-1" name="第 1 页">
    <mxGraphModel grid="1" gridSize="10" guides="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
`;

function diagramFolder(notePath, settings) {
  const input = settings.folder.trim().replace(/\\/g, "/");
  const parts = input.split("/").filter(part => part && part !== ".");
  if (input.startsWith("/") || parts.some(part => part.startsWith(".") || UNSAFE_SEGMENT.test(part))) {
    throw new Error("生成目录必须是有效的相对目录，例如 drawio 或 附件/drawio。");
  }
  if (settings.location === "note") parts.unshift(...notePath.split("/").slice(0, -1));
  if (parts.some(part => UNSAFE_SEGMENT.test(part))) {
    throw new Error("目标目录含有嵌入链接不支持的字符，请在设置中选择其他位置。");
  }
  return parts.join("/");
}

async function ensureFolder(vault, dir) {
  let path = "";
  for (const segment of dir ? dir.split("/") : []) {
    path = path ? `${path}/${segment}` : segment;
    const entry = vault.getAbstractFileByPath(path);
    if (entry && !(entry instanceof TFolder)) throw new Error(`「${path}」不是文件夹。`);
    if (!entry) await vault.createFolder(path);
  }
}

module.exports = class DrawioCursorCreator extends Plugin {
  async onload() {
    const saved = await this.loadData();
    this.settings = {
      location: saved?.location === "vault" ? "vault" : DEFAULTS.location,
      folder: typeof saved?.folder === "string" ? saved.folder : DEFAULTS.folder,
    };
    this.addSettingTab(new DrawioCursorSettings(this.app, this));
    this.addCommand({
      id: "create-at-cursor",
      name: "在当前光标处生成drawio文件",
      editorCheckCallback: (checking, editor, view) => {
        if (!(view instanceof MarkdownView) || !view.file || view.getMode() !== "source") return false;
        if (!checking && !this.creating) void this.createAtCursor(editor, view);
        return true;
      },
    });
  }

  updateSetting(key, value) {
    this.settings[key] = value;
    const snapshot = { ...this.settings };
    this.pendingSave = (this.pendingSave ?? Promise.resolve())
      .then(() => this.saveData(snapshot))
      .catch(error => { new Notice(`无法保存 Drawio 光标建图设置：${error?.message || String(error)}`); });
    return this.pendingSave;
  }

  async createAtCursor(editor, view) {
    this.creating = true;
    let file;
    let embedded = false;
    try {
      const { vault, workspace } = this.app;
      const note = view.file;
      const sourcePath = note.path;
      const cursor = editor.getCursor("head");
      const original = editor.getValue();
      const sameEditor = () => view.file?.path === sourcePath && view.editor === editor &&
        view.getMode() === "source" && editor.getValue() === original;
      const folder = diagramFolder(sourcePath, this.settings);
      await ensureFolder(vault, folder);

      const title = Array.from(note.basename).slice(0, 48)
        .map(char => UNSAFE_SEGMENT.test(char) ? "-" : char).join("").replace(/^\.+/, "").trim();
      const stem = `${folder ? `${folder}/` : ""}${title || "笔记"}-图`;
      let targetPath = `${stem}.drawio`;
      for (let i = 2; await vault.adapter.exists(targetPath); i++) targetPath = `${stem}-${i}.drawio`;
      if (!sameEditor()) throw new Error("笔记内容或编辑状态已变化，请在光标处重试。");

      file = await vault.create(targetPath, EMPTY_DIAGRAM);
      if (!sameEditor()) throw new Error("笔记内容或编辑状态已变化，未插入链接。");

      const prefix = cursor.ch > 0 ? "\n" : "";
      editor.replaceRange(`${prefix}![[${file.path}]]\n`, cursor);
      embedded = true;
      editor.setCursor({ line: cursor.line + (prefix ? 2 : 1), ch: 0 });
      if (workspace.getActiveViewOfType(MarkdownView) === view) await workspace.getLeaf("tab").openFile(file);
    } catch (error) {
      const status = file ? `已创建${embedded ? "并嵌入" : ""}「${file.path}」。` : "未能创建 Drawio 图。";
      new Notice(`${status}${error?.message || String(error)}`, 6500);
    } finally {
      this.creating = false;
    }
  }
};

class DrawioCursorSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl, plugin } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName("生成位置")
      .setDesc("只影响命令「在当前光标处生成drawio文件」。")
      .addDropdown(dropdown => dropdown
        .addOption("note", "相对于当前笔记所在目录")
        .addOption("vault", "相对于仓库根目录（固定）")
        .setValue(plugin.settings.location)
        .onChange(value => plugin.updateSetting("location", value)));
    new Setting(containerEl)
      .setName("生成目录")
      .setDesc("例如 drawio 或 附件/drawio。不存在则自动创建；留空或填 . 则直接放在所选基准目录。")
      .addText(text => text
        .setPlaceholder("drawio")
        .setValue(plugin.settings.folder)
        .onChange(value => plugin.updateSetting("folder", value)));
  }
}
