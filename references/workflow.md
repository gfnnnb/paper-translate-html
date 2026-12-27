# 制作与检查

从 Skill 根目录运行命令。先按[安装说明](../README.md#安装)安装依赖，以下 `python` 指装好依赖的 Python 3.10+。在新会话中可直接用 `.venv/bin/python` 或 Windows 的 `.venv\Scripts\python.exe`。每篇论文使用独立工作目录。

## 1. 扫描与复核

```sh
python scripts/source_layout.py paper.pdf --out work
```

| 输出 | 用途 |
| --- | --- |
| `work/source-layout.json` | 原稿 SHA-256、每页纸张尺寸、栏数、边距、栏距、正文字号和素材清单 |
| `work/source-text.json` | 按原稿页码排列的文本数组，保留图表和公式锚点，供翻译时参考 |
| `work/assets/` | 裁图及同名 `.layout.json`，包含原稿显示宽度和坐标 |

先处理 `needsReview` 列出的待裁区域。`textlessPages` 表示缺少可提取的正文行，`pageImages` 表示可能有整页扫描图或背景，需检查是否要做 OCR。逐页对照原稿，留意未检出的图表、公式、脚注和跨栏内容。重扫会覆盖清单与同名素材。

- 栏数误判时修订对应页的 `columns` 和 `gap`，单栏设为 `1` 和 `0`，双栏设为 `2` 和实际栏距。手动调整译稿顺序，已提取的文字不会随清单修改而重排。
- 补裁、替换时使用下列命令。页码从 1 开始，键名与清单一致时替换，使用新键时添加。坐标为未旋转页面左上角起算的 PDF 点，依次为左、上、右、下。下例坐标仅演示语法。

```sh
python scripts/source_layout.py paper.pdf --out work --crop 3 式1 302 344 538 395
```

补裁会更新清单和对应页原文，保留已有译稿。复查裁图边缘的正文和题注。误检为素材的正文应在核对原页后移除对应清单项，并补回原文和译文。实在无法分离时，可用键名 `原页3` 裁取第 3 页完整范围，在该页译稿放入 `【原件：原页3】`，并说明仍待核对的部分。已成功提取的素材仍需保留。

## 2. 写入译稿

将译文保存为 UTF-8 Markdown。每个原稿页用一行页码标记开头，每个原件锚点独占一行。构建时按页码和键名从清单取图，重新裁图后无需手动替换路径。表题放在表前，图题放在图后。不要在页标记处拆开公式、代码块或表格。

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

完整示例见[双栏译稿](../examples/layout-zh.md)。也可用相对于译稿的本地图片路径，如 `![式1](assets/eq-001-1.png)`。清单中的每个素材要在所属页按次数嵌入，构建器会核对文件内容。额外补充的图片可独立插入。图片旁的 `.layout.json` 中，`width_pt` 为原稿宽度，72 点为 1 英寸，`display_width_pt` 可覆盖显示宽度，像素保持不变。

行内公式使用 `\(...\)`，清单外的独立公式也可用单独成段的 LaTeX。美元符号按普通文本处理，行内代码和代码块中的公式保持原样。

```markdown
\[
\bar{x}=\frac{1}{N}\sum_{i=1}^{N}x_i.\tag{1}
\]
```

## 3. 构建与导出

```sh
node scripts/build_html.cjs --input work/paper-zh.md --layout work/source-layout.json --output work/paper-zh.html --title "论文中文题目"
node scripts/export_pdf.cjs --input work/paper-zh.html --output work/paper-zh.pdf --title "论文中文题目"
python scripts/source_layout.py paper.pdf --out work --verify work/paper-zh.pdf
```

- **已有稿件**　带页标记时默认从译稿同目录读取 `source-layout.json`。无标记、无 `--layout` 的普通译稿沿用 A4 单栏。已有可信的本地 HTML 可直接导出，先核对 `main`、`.figure`、`.equation` 等结构。没有对应的原稿清单时跳过自动核验。
- **离线阅读**　构建器内嵌 PNG、JPEG、WebP、GIF 和 KaTeX 字体。远程或缺失图片会中止构建。稿件中的 HTML 显示为文本。检查 `embeddedImages` 和 `renderedMath`，后者仅统计 LaTeX，公式裁图计入图片。导出 PDF 时才应用原稿分栏。HTML 保留连续阅读、章节导航和图片放大。
- **排版调整**　可用 `--style-css work/style.css` 修改 `--paper-font`、`--paper-heading-color` 等变量。原稿模式根据每页版心和字号排版，宽图、宽公式可跨栏。公式仍过宽时，在数学含义允许的位置断行后重建。
- **环境参数**　构建支持 `--marked-module PATH` 和 `--katex-module PATH`，导出支持 `--playwright-module PATH` 和 `--browser-path PATH`。路径有空格时使用引号。

## 4. 复核成品

`--verify` 核对原稿和素材哈希、纸张尺寸与顺序、图片边界、裁图像素与所需出现次数，允许同尺寸续页。优先核验 Chromium 直接导出的 PDF，后续压缩可能改变像素。自动检查无法发现所有漏译、同尺寸页的文字错序或裁图本身不完整。对照原文核对章节、附录、公式、图注、表尾和双栏顺序，并渲染抽查版面。

## 补充提取原图

单幅位图可用原始像素。遇到叠加文字、矢量面板或遮罩，改用完整区域。以下独立工具不会更新逐页清单，适用于额外插图和旧稿。同一图片多次放置时，用 `--bbox` 指明位置。

```sh
python scripts/pdf_asset.py list paper.pdf --page 7
python scripts/pdf_asset.py image paper.pdf --page 7 --key /Im4 --output work/assets/figure-04.png
python scripts/pdf_asset.py crop paper.pdf --page 3 --bbox 313 399 513 683 --dpi 400 --output work/assets/table-02.png
```
