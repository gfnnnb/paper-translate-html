**简体中文** / [English](README.en.md)

[← 返回首页](../README.md)　·　[安装](../README.md#安装)　·　[制作指南](../references/workflow.md)

# 论文翻译示例

两份原创示例分别展示双栏 PDF 的排版和离线 HTML 的阅读体验。示例中的数据均为虚构。

## 双栏论文

点击任一页打开对应的 PDF。可以对照左栏的式（1）、横跨两栏的图 1，以及图下方继续分栏的正文。

| [英文原稿](layout-en.pdf) | [中文译文](layout-zh.pdf) |
| :---: | :---: |
| [![英文原稿，含两栏正文、编号公式和跨栏图](../docs/layout-en.jpg)](layout-en.pdf) | [![中文译文，图注已翻译，图中标签保留英文](../docs/layout-zh.jpg)](layout-zh.pdf) |

[查看译稿源码](layout-zh.md?plain=1)　·　[查看配色样式](layout.css)　·　[自己生成这份 PDF](#复现双栏示例)

## 单栏论文与离线阅读

[英文原文](source-en.md)　·　[中文译稿](demo-zh.md)　·　[中文 PDF · 2 页](demo-zh.pdf)　·　[离线 HTML](demo-zh.html)

在 GitHub 打开 HTML 文件后，点击 **Download raw file** 下载，用浏览器打开即可离线阅读。选择「2. 示例结果」，点击表 1，再选择「原始尺寸」查看表格小字。按 `Esc` 或点击「关闭」返回正文。

[![离线阅读器放大英文原表的实际画面，工具栏包含适合窗口、原始尺寸和缩放选项](../docs/zoom.jpg)](demo-zh.html)

## 复现双栏示例

完成[安装](../README.md#安装)后，从仓库根目录运行。这里使用现成的中文译稿，不调用翻译服务。各步骤产生的文件保存在 `work/layout/`。

<details open>
<summary><strong>macOS / Linux</strong></summary>

```bash
.venv/bin/python scripts/source_layout.py examples/layout-en.pdf --out work/layout
node scripts/build_html.cjs \
  --input examples/layout-zh.md --layout work/layout/source-layout.json \
  --style-css examples/layout.css --output work/layout/reader.html \
  --title "如何核对论文译稿中的图表与公式"
node scripts/export_pdf.cjs --input work/layout/reader.html --output work/layout/reader.pdf
.venv/bin/python scripts/source_layout.py examples/layout-en.pdf --out work/layout --verify work/layout/reader.pdf
```

</details>

<details>
<summary><strong>Windows PowerShell</strong></summary>

```powershell
.\.venv\Scripts\python.exe scripts/source_layout.py examples/layout-en.pdf --out work/layout
node scripts/build_html.cjs `
  --input examples/layout-zh.md --layout work/layout/source-layout.json `
  --style-css examples/layout.css --output work/layout/reader.html `
  --title "如何核对论文译稿中的图表与公式"
node scripts/export_pdf.cjs --input work/layout/reader.html --output work/layout/reader.pdf
.\.venv\Scripts\python.exe scripts/source_layout.py examples/layout-en.pdf --out work/layout --verify work/layout/reader.pdf
```

</details>

打开 `work/layout/reader.pdf` 查看双栏排版，打开 `work/layout/reader.html` 查看连续阅读版。两者共用同一份译稿。

| 核对项 | 这个示例的预期结果 |
| --- | --- |
| 原稿分析 | 1 页，2 栏，`needsReview` 为空 |
| 素材 | `embeddedImages` 为 2，分别是图 1 和式（1）的原稿裁图 |
| 行内公式 | `renderedMath` 为 3，对应 `k`、`n` 和 `R` |
| PDF | 可以检索「研究设计」，书签包含标题和 4 个章节 |

<details>
<summary><strong>单栏示例与自动化测试</strong></summary>

`npm run demo` 会重新生成 `examples/demo-zh.html`。测试从仓库根目录运行，Windows 上将下方的 `.venv/bin/python` 换成 `.\.venv\Scripts\python.exe`。

```bash
npm test
.venv/bin/python -m unittest discover -s tests
.venv/bin/python tests/pdf_integration.py
```

最后一项使用 Chromium 和中文字体。使用已有浏览器时，集成测试通过环境变量 `BROWSER_PATH` 指定可执行文件，手动运行 `export_pdf.cjs` 时用 `--browser-path` 指定。

</details>
