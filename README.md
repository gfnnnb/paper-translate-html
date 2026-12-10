[![论文翻译 · Paper Translate，点击查看中文 PDF 示例](docs/cover.jpg)](examples/demo-zh.pdf)

**把英文论文译成可检索、可复制的中文 PDF。** 上传原文后，Codex 翻译正文、图注和附录，保留英文原图表，并为数学公式排版。也可以选择带章节目录和图片缩放的离线 HTML。翻译由 Codex 完成，无需额外配置翻译 API。

[查看中文 PDF](examples/demo-zh.pdf) · [对照英文示例](examples/source-en.md) · [安装](#安装) · [工作流文档](references/workflow.md)

## 使用

在 Codex 中附上论文 PDF，输入：

```text
用 $paper-translate-html 完整翻译这篇论文，交付中文 PDF。
```

只读某一章时，可以指定章节。已有中文 HTML 时，可以直接要求导出 PDF，复用已有译稿。

| 阅读时关心什么 | 译文如何呈现 |
| --- | --- |
| 正文和附录 | 保留章节编号、数值、单位和参考文献。PDF 带页码和章节书签。 |
| 图像和数据表 | 图注译成中文，图内标签、图例和数值保留英文原样。单幅位图优先提取原始像素，复合图按完整区域截取。 |
| 数学公式 | 用 KaTeX 排版行内符号和独立公式，保留上下标、分式和编号，离线也能显示。 |

## 安装

需要 Git、Node.js 20+ 和 Python 3.10+。以下命令使用 Codex 默认的 skills 目录；如果设置了 `CODEX_HOME`，请将安装位置换成它的 `skills` 子目录。已有同名 Skill 时，先备份本地修改。

<details open>
<summary><strong>macOS / Linux</strong></summary>

```bash
git clone https://github.com/gfnnnb/paper-translate-html.git ~/.codex/skills/paper-translate-html
cd ~/.codex/skills/paper-translate-html
npm ci
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npx playwright install chromium
```

</details>

<details>
<summary><strong>Windows PowerShell</strong></summary>

```powershell
git clone https://github.com/gfnnnb/paper-translate-html.git "$HOME/.codex/skills/paper-translate-html"
cd "$HOME/.codex/skills/paper-translate-html"
npm ci
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npx playwright install chromium
```

</details>

安装后开启新的 Codex 会话。命令中的 `.venv` 为图表提取工具提供 Python 环境。已有兼容 Chromium 或 Edge 时，也可在导出 PDF 时用 `--browser-path` 指定浏览器。

## 阅读示例

用同一份原创示例对照阅读。示例中的图表和数值均为虚构。

| 想看什么 | 打开文件 |
| --- | --- |
| 对照原文和译稿 | [英文示例](examples/source-en.md) · [中文译稿](examples/demo-zh.md) |
| 查看打印排版、书签和英文原图表 | [中文 PDF · 2 页](examples/demo-zh.pdf) |
| 体验章节跳转和图片放大 | [离线 HTML](examples/demo-zh.html)（下载后用浏览器打开） · [查看放大效果](docs/preview-zoom.png) |

<details>
<summary><strong>自行构建示例与调整排版</strong></summary>

```bash
npm run demo
node scripts/export_pdf.cjs --input examples/demo-zh.html --output work/demo-zh.pdf
npm test
```

默认打印模板为 A4 单栏。双栏、跨栏图、字号和颜色可以通过本地打印样式调整。图表尺寸、公式写法和导出参数见[工作流文档](references/workflow.md)。

</details>

## 适用边界

扫描件需要额外 OCR 和复核。图表放大后的清晰度取决于原图，数学公式和长表格需要在导出后对照原文检查。字体会随本机可用字体变化。

代码、文档和原创示例采用 [MIT License](LICENSE)。第三方论文、图表和译文的再分发遵循原材料的授权。
