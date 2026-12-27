**简体中文** / [English](workflow.en.md)

[← 返回首页](../README.md)　·　[安装](../README.md#安装)　·　[跑通示例](../examples/README.md#复现双栏示例)

# 从原稿到中文 PDF

**Codex 负责翻译，脚本负责提取、排版和核验。** 日常使用只需[在 Codex 中附上论文](../README.md#使用)。需要手动补裁图表、调整版式或复用已有译稿时，按下表选择起点。

| 手头的材料 | 从哪里开始 |
| --- | --- |
| 英文 PDF | [扫描原稿](#扫描原稿)，然后按原稿页码[整理译文](#整理译文) |
| 中文 Markdown | [构建与导出](#构建与导出)，有版面清单时带上 `--layout` |
| 已有的本地 HTML | [导出 PDF](#导出-pdf)，跳过扫描和构建 |
| 已导出的 PDF 和原稿清单 | [复核成品](#复核成品) |

以下命令从 Skill 根目录运行。`python` 指已安装依赖的解释器，macOS / Linux 可用 `.venv/bin/python`，Windows 可用 `.\.venv\Scripts\python.exe`。每篇论文使用独立工作目录，下面以 `work/` 为例。

## 扫描原稿

```sh
python scripts/source_layout.py paper.pdf --out work
```

| 生成的文件 | 查看内容 |
| --- | --- |
| `work/source-layout.json` | 原稿 SHA-256、逐页纸张尺寸、栏数、边距、栏距、字号和素材清单 |
| `work/source-text.json` | 按页排列的原文和图表、公式标记，供翻译时参考 |
| `work/assets/` | 高清裁图和同名 `.layout.json`，记录原稿显示宽度和坐标 |

逐页对照原稿，检查双栏顺序、跨栏图、续表、脚注和独立公式。`needsReview` 列出待裁区域，`textlessPages` 表示未提取到正文行，`pageImages` 提示可能有整页扫描图或背景。扫描件需先做 OCR 并复核。

> [!IMPORTANT]
> 重新扫描会覆盖清单和同名素材。已经人工修订过的内容请先备份。只需改一张图时，使用 `--crop` 补裁。

<details>
<summary><strong>补裁图表或公式</strong></summary>

下面的命令替换第 3 页的「式1」。页码从 1 开始，使用新键名可以添加原稿中漏检的素材。坐标从未旋转页面的左上角起算，按左、上、右、下排列，单位为 PDF 点。示例坐标需要根据论文调整。

```sh
python scripts/source_layout.py paper.pdf --out work --crop 3 式1 302 344 538 395
```

补裁会更新清单和对应页的原文，已有译稿保持不变。复查裁图边缘的正文、图注、公式分母和编号。沿用原键名时，重新构建即可使用新图。

</details>

<details>
<summary><strong>处理栏数误判、正文误检和无法分离的区域</strong></summary>

- **栏数误判**　在清单中修改该页的 `columns` 和 `gap`。单栏设为 `1` 和 `0`，双栏设为 `2` 和实际栏距。已有文字不会自动重排，还需手动调整译稿顺序。
- **正文被当成图片**　核对原页后移除对应清单项，将缺失文字补回原文和译稿。
- **图文无法分离**　以第 3 页为例，用键名 `原页3` 裁取整页，在该页译稿中插入 `【原件：原页3】`。保留已成功提取的其他素材，并说明待核对的部分。

</details>

## 整理译文

将 Codex 翻译的内容保存为 `work/paper-zh.md`，使用 UTF-8 编码。每页从 `<!-- source-page: N -->` 开始，页码从 1 连续编号，每页都要有内容。译文可以自然续页。

原件标记各自独占一行。图题放在图后，表题放在表前。避免在页标记处拆开公式、代码块或表格。

```markdown
<!-- source-page: 1 -->
# 论文题目

## 1 方法

样本 \(x_i\) 的均值按式（1）计算。

【原件：式1】

<!-- source-page: 2 -->
## 2 结果

【原件：图1】

**图 1：不同条件下的结果。**
```

[查看完整译稿源码](../examples/layout-zh.md?plain=1)　·　[对照排版后的 PDF](../examples/layout-zh.pdf)

<details>
<summary><strong>手动指定图片路径和显示宽度</strong></summary>

也可以用相对于译稿的路径，如 `![式1](assets/eq-001-1.png)`。清单中的每个素材要在所属页按次数嵌入，构建器会核对文件内容。额外的图片可独立插入。

图片旁的 `.layout.json` 中，`width_pt` 为原稿宽度，72 点为 1 英寸。用 `display_width_pt` 调整显示宽度，图片像素保持不变。

</details>

<details>
<summary><strong>用 LaTeX 排版公式</strong></summary>

行内公式使用 `\(...\)`。独立公式优先保留原稿裁图，清单外的公式也可用单独成段的 LaTeX。美元符号按普通文本处理，代码中的公式保持原样。

```markdown
\[
\bar{x}=\frac{1}{N}\sum_{i=1}^{N}x_i.\tag{1}
\]
```

</details>

## 构建与导出

### 构建 HTML

```sh
node scripts/build_html.cjs --input work/paper-zh.md --layout work/source-layout.json --output work/paper-zh.html --title "论文中文题目"
```

带页标记的稿件默认从同目录读取 `source-layout.json`。无页标记、无 `--layout` 的普通稿件默认导出 A4 单栏。HTML 保持连续阅读，导出 PDF 时才应用原稿分栏。

构建器内嵌 PNG、JPEG、WebP、GIF 和 KaTeX 字体。图片缺失或使用远程地址时会停止构建。稿件中的 HTML 会显示为文本。查看 `embeddedImages` 和 `renderedMath` 时，注意公式裁图计入图片，只有 LaTeX 公式计入后者。

### 导出 PDF

```sh
node scripts/export_pdf.cjs --input work/paper-zh.html --output work/paper-zh.pdf --title "论文中文题目"
```

复用已有的 HTML 时，先确认文件来源可信，正文、插图和公式分别使用兼容的 `main`、`.figure`、`.equation` 结构。

<details>
<summary><strong>设置字体、颜色、浏览器和模块路径</strong></summary>

| 参数 | 用途 |
| --- | --- |
| `--style-css work/style.css` | 构建时覆盖 `--paper-font`、`--paper-heading-color` 等变量，参见[示例样式](../examples/layout.css) |
| `--marked-module PATH`、`--katex-module PATH` | 构建时指定已安装的 Markdown 和数学排版模块 |
| `--playwright-module PATH`、`--browser-path PATH` | 导出时指定 Playwright 和兼容浏览器的可执行文件 |

路径含空格时加引号。宽图和宽公式可跨栏。公式仍过宽时，在数学含义允许的位置断行后重新构建。

</details>

## 复核成品

有原稿清单时，用 Chromium 直接导出的文件核验。再次压缩 PDF 可能改变图片像素。

```sh
python scripts/source_layout.py paper.pdf --out work --verify work/paper-zh.pdf
```

`--verify` 核对原稿和素材哈希、纸张尺寸与顺序、图片边界、裁图像素和所需出现次数，允许同尺寸续页。没有原稿清单时，直接做下面的人工检查。

- [ ] 搜索标题和正文，检查章节书签、脚注、附录和双栏顺序。
- [ ] 对照原稿检查图例、子图、表尾、题注、公式分母、上下标和编号。
- [ ] 查看首页、普通正文页、图表密集页和末页，排除乱码、重叠和裁切。

## 补充提取原图

单幅位图可提取原始像素。遇到叠加文字、矢量面板或遮罩，改用完整区域。下面的独立工具适用于额外插图和旧稿，不会更新逐页清单。同一图片多次放置时，用 `--bbox` 指明位置。

```sh
python scripts/pdf_asset.py list paper.pdf --page 7
python scripts/pdf_asset.py image paper.pdf --page 7 --key /Im4 --output work/assets/figure-04.png
python scripts/pdf_asset.py crop paper.pdf --page 3 --bbox 313 399 513 683 --dpi 400 --output work/assets/table-02.png
```
