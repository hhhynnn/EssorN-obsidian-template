# EssorN Obsidian 仓库模板

这个模板预置了 [EssorN Calendar 1.5.2](https://github.com/hhhynnn/EssorN-calendar/releases/tag/1.5.2)、四种日记模板和侧栏布局示例。日程、子任务和专注记录都保存在 Markdown 笔记中。

## 开始使用

1. 下载并解压仓库，或用 Git 克隆到一个新目录。请保留隐藏的 `.obsidian` 目录。
2. 使用 Obsidian 1.13.0 或更高版本，将该目录作为仓库打开。先检查第三方插件列表，再启用你信任的插件。
3. 点击左侧的日历时钟图标，打开周视图。顶部可切换月视图和全天时间线，右侧可切换月历、日程和番茄钟。
4. 在右侧月历点击日期、周数、月份或年份，打开对应的笔记。首次创建时可以确认文件名。

如果只想更新日历插件，可以从 [插件发布页](https://github.com/hhhynnn/EssorN-calendar/releases/latest) 下载 `main.js`、`manifest.json` 和 `styles.css`，替换 `.obsidian/plugins/essorn-calendar/` 中的同名文件并重新启用插件。保留已有的 `data.json` 即可沿用个人设置。

## 日记与日程

模板文件位于 [日记模板目录](00.%20config/template/日记模板/)。可以在「设置 → EssorN Calendar → 日记模板」中调整模板和笔记位置。

| 周期 | 默认保存目录 | 文件名示例 |
| --- | --- | --- |
| 日 | `01. 日记/DailyNotes` | `2026年12月22日.md` |
| 周 | `01. 日记/WeeklyNotes` | `2026年52周记录.md` |
| 月 | `01. 日记/MonthlyNotes` | `2026年12月记录.md` |
| 年 | `01. 日记/YearlyNotes` | `2026年规划.md` |

从 EssorN Calendar 创建日记时，插件会填写日期、相邻日期链接和文件创建时间，无需 Templater。日记前半部分留给手写内容，后面依次预留日报、日程和专注记录。

在侧栏日程或周视图中拖选时段，松手后就能直接输入任务名。通过月视图、全天时间线或命令面板新建任务时，光标也会自动落在任务描述框。

任务弹窗里的描述框随内容增减，最多显示 5 行，超过后可在框内滚动。按 `⌘ + S` 或 `Ctrl + S` 保存并继续编辑时，框内保留手动换行。写入笔记时，各行用空格连接为一条 Markdown 任务。

把全天任务拖到日程中可以创建子任务。即使安排到另一天，子任务仍保存在父任务所在的笔记中。

## 本仓库的预设

- 日程默认显示 08:30–23:00。侧栏全天栏显示两行，周视图显示四行，拖动分隔线可调整。
- 侧栏全天栏使用中间档，保留当天子项已完成、父任务仍未完成的任务。点击齿轮可更改显示范围。
- 本仓库关闭了删除单条普通任务前的确认。可在「设置 → EssorN Calendar → 删除任务前确认」中恢复。
- 番茄钟已集成到 EssorN Calendar。由旧版迁移时，先结束当前计时，再停用独立版 EssorN Pomodoro。
- `.obsidian/workspace.example.json` 提供示例布局。若想采用该布局，请先关闭 Obsidian，备份已有的 `workspace.json`，再将示例复制为 `workspace.json`。

更多操作见 [EssorN Calendar 使用指南](https://github.com/hhhynnn/EssorN-calendar/blob/1.5.2/README.md)。
