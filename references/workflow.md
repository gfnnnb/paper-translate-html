# 制作与检查

以下命令从 Skill 根目录运行。构建与导出需要 Node.js 20+、marked、KaTeX、Playwright 和 Chromium；提取图表需要 Python 3.10+、pypdf、pdfplumber 和 Pillow。路径、图像键和坐标均为示例，使用前先核对当前原稿。

## 提取图表

```sh
python scripts/pdf_asset.py list paper.pdf --page 7
python scripts/pdf_asset.py image paper.pdf --page 7 --key /Im4 --output work/assets/figure-04.png
python scripts/pdf_asset.py crop paper.pdf --page 3 --bbox 313 399 513 683 --dpi 400 --output work/assets/table-02.png
```

页码从 1 开始。区域顺序为 `x0 top x1 bottom`，原点在页面左上角，单位为 PDF 点。单图提取后对照原页，若缺少叠加文字、线条或遮罩，改用完整区域截图。同一图像重复放置时，用 `--bbox` 选定此次的位置。

脚本在图片旁写入同名 `.layout.json`。其中 `width_pt` 记录原稿显示宽度，72 点为 1 英寸。构建器读入此宽度，将原始图像字节内嵌到 HTML。必要时可增加 `display_width_pt` 调整显示宽度。没有尺寸记录的旧图回退至 100 mm，并按可用栏宽缩小。

## 译稿与公式

将图片以相对于 Markdown 的路径插入，例如 `![表 2 英文原表](assets/table-02.png)`。表题置于图片前，图题置于图片后，以“表 2：”或“图 2：”开头，导出器可将其与对应图表组合。

行内公式使用 `\(...\)`，独立公式使用单独成段的 `\[...\]`。保留原编号，例如：

```markdown
样本 \(x_i\) 的均值为

\[
\bar{x}=\frac{1}{N}\sum_{i=1}^{N}x_i.\tag{1}
\]
```

代码围栏与行内代码可用于展示字面语法。美元符号按普通文本处理。构建器遇到公式时调用 KaTeX，内嵌数学字体并报告 `renderedMath`。解析失败时先修正译稿或换用经核对的原公式截图，再重新构建。

## 构建 HTML

```sh
node scripts/build_html.cjs --input work/paper-zh.md --output work/paper-zh.html --title "论文中文题目"
```

构建器内嵌本地 PNG、JPEG、WebP 和 GIF。远程或缺失图片将导致构建失败。Markdown 内的 HTML 会显示为文本。使用环境预装模块时，可指定 `--marked-module PATH` 和 `--katex-module PATH`。

默认样式见 `assets/paper.css`。按需追加 `--style-css work/source-style.css`，覆盖如 `--paper-font`、`--paper-body-size`、`--paper-heading-color` 等变量。使用已核对的局部样式保留原文彩色强调。双栏打印可从以下样式开始，分栏阅读顺序、长公式与跨栏位置仍需对照原文调整。

```css
@media print {
  main { column-count: 2; column-gap: 6mm; }
  main > h1 { column-span: all; }
}
```

## 导出与核验

```sh
node scripts/export_pdf.cjs --input work/paper-zh.html --output output/paper-zh.pdf --title "论文中文题目"
```

导出器使用 Playwright 和 Chromium，支持 `--playwright-module PATH` 及 `--browser-path PATH`。它会等待字体与图像就绪，移除阅读控件，输出带页码和书签的 A4 PDF。转换已有 HTML 时先确认正文、图表及公式使用兼容结构（`main`、`.figure`、`.equation`），必要时在工作副本中适配。

用 PDF 文本提取工具核对标题、章节、附录及图表编号。渲染代表页检查字号、图注归属与裁切，公式密集页重点检查数学字体、基线、上下标与编号。需要另交 HTML 时，再核验离线打开、章节导航和图片放大。
