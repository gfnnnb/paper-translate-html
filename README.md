[![论文翻译 · Paper Translate，点击查看中文 PDF 示例](docs/cover.jpg)](examples/demo-zh.pdf)

**把英文论文译成可检索的中文 PDF，尽量保留原稿的纸张、单双栏、图表和公式。** Codex 负责翻译，无需另配翻译 API。也可生成带章节目录和图片缩放的离线 HTML。

[安装](#安装) · [阅读示例](#阅读示例) · [工作流文档](references/workflow.md)

## 使用

在 Codex 中附上论文 PDF，输入下面这句话即可。

```text
用 $paper-translate-html 完整翻译这篇论文，交付中文 PDF。
```

也可以只翻译指定章节，或将已有的中文 HTML 直接导出为 PDF。

| [英文原稿](examples/layout-en.pdf) | [中文译文](examples/layout-zh.pdf) |
| :---: | :---: |
| [![双栏英文原稿，含编号公式和跨栏图](docs/layout-en.jpg)](examples/layout-en.pdf) | [![双栏中文译文，保留原公式和图内英文](docs/layout-zh.jpg)](examples/layout-zh.pdf) |

**排版**　逐页识别单栏和双栏，宽图可跨栏。中文较长时自然续页，PDF 带页码和章节书签。

**图表与公式**　图注、表题译为中文，保留图内标签、原始数值和独立公式。行内数学符号由 KaTeX 离线排版。

**完整性检查**　构建时检查页序和素材归属，导出后核对纸张尺寸、裁图像素和出现次数。图表裁切、正文顺序和译文仍需对照原稿复查。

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

安装后开启新的 Codex 会话。命令中的 `.venv` 为原稿分析、图表提取和核验提供 Python 环境。Linux 上请确保有中文字体，如 Noto Serif CJK SC。已有兼容 Chromium 或 Edge 时，也可在导出 PDF 时用 `--browser-path` 指定浏览器。

从旧版升级时，在仓库中保留好本地修改，更新代码后重新执行 `npm ci` 和虚拟环境中的 `python -m pip install -r requirements.txt`，确保装好新增的 PyMuPDF。

## 阅读示例

以下两组示例均为原创，数据为虚构。

| 想看什么 | 打开文件 |
| --- | --- |
| 双栏排版、跨栏图和数学公式 | [英文 PDF](examples/layout-en.pdf) · [译稿源码](examples/layout-zh.md?plain=1) · [中文 PDF](examples/layout-zh.pdf) |
| 单栏示例原文和译稿 | [英文示例](examples/source-en.md) · [中文译稿](examples/demo-zh.md) |
| 查看打印排版、书签和英文原图表 | [中文 PDF · 2 页](examples/demo-zh.pdf) |
| 体验章节跳转和图片放大 | [离线 HTML](examples/demo-zh.html)（下载后用浏览器打开） · [查看放大效果](docs/preview-zoom.png) |

<details>
<summary><strong>复现双栏示例和运行测试</strong></summary>

从仓库根目录运行，`python` 指安装了依赖的虚拟环境。下面的命令使用已备好的译稿，可离线生成双栏 PDF。

```bash
python scripts/source_layout.py examples/layout-en.pdf --out work/layout
node scripts/build_html.cjs --input examples/layout-zh.md --style-css examples/layout.css --layout work/layout/source-layout.json --output work/layout/reader.html --title "如何核对论文译稿中的图表与公式"
node scripts/export_pdf.cjs --input work/layout/reader.html --output work/layout/reader.pdf
python scripts/source_layout.py examples/layout-en.pdf --out work/layout --verify work/layout/reader.pdf
```

运行 `npm run demo` 可重新构建原有的单栏示例 HTML。无版面清单的普通译稿默认导出 A4 单栏。页标记、补裁和自定义样式见[工作流文档](references/workflow.md)。

```bash
npm test
python -m unittest discover -s tests
python tests/pdf_integration.py
```

最后一项需要 Chromium 和中文字体，也可以通过 `BROWSER_PATH` 环境变量指定兼容浏览器。

</details>

## 适用边界

扫描件需要额外 OCR 和复核。图表放大后的清晰度取决于原图，数学公式和长表格需要在导出后对照原文检查。字体会随本机可用字体变化。

代码、文档和原创示例采用 [MIT License](LICENSE)。第三方论文、图表和译文的再分发遵循原材料的授权。
