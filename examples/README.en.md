[简体中文](README.md) / **English**

[← Home](../README.en.md) · [Installation](../README.en.md#installation) · [Workflow guide](../references/workflow.en.md)

# Translation examples

Compare an English paper with its two-column Chinese translation, then try the offline reader on a second paper. Both examples use fictional data.

## Two-column paper

Click either page to open the PDF. Look for equation (1) in the left column, Figure 1 spanning both columns, and the two columns of text that resume below the figure.

| [English original](layout-en.pdf) | [Chinese translation](layout-zh.pdf) |
| :---: | :---: |
| [![English paper with a numbered equation and a full-width figure](../docs/layout-en.jpg)](layout-en.pdf) | [![Chinese translation with a translated caption and the original English chart labels](../docs/layout-zh.jpg)](layout-zh.pdf) |

[Translation source](layout-zh.md?plain=1) · [Color settings](layout.css) · [Rebuild this PDF](#rebuild-the-example)

## Single-column paper and offline reader

[English original](source-en.md) · [Chinese Markdown](demo-zh.md) · [Chinese PDF, 2 pages](demo-zh.pdf) · [Offline HTML](demo-zh.html)

Open the HTML file on GitHub, click **Download raw file**, then open the downloaded file in your browser. Select **2. 示例结果** (Results), click Table 1, and choose **原始尺寸** (Original size) to read the fine print. Press `Esc` or click **关闭** (Close) to return to the text.

[![The offline reader showing the original English table with controls to fit, zoom, or view at original size](../docs/zoom.jpg)](demo-zh.html)

## Rebuild the example

After [installation](../README.en.md#installation), run the commands below from the repository root. They use the supplied Chinese translation and save the files in `work/layout/`. No translation service is needed for this example.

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

Open `work/layout/reader.pdf` for the two-column layout or `work/layout/reader.html` for continuous scrolling. Both use the same translation.

| What to check | Expected result |
| --- | --- |
| Source layout | 1 page, 2 columns, empty `needsReview` list |
| Images | `embeddedImages` is 2, one crop each for Figure 1 and equation (1) |
| Inline math | `renderedMath` is 3, for `k`, `n`, and `R` |
| PDF | Searching for `研究设计` finds the first section. Bookmarks include the title and four sections. |

<details>
<summary><strong>Single-column example and automated tests</strong></summary>

Run `npm run demo` to rebuild `examples/demo-zh.html`. Run the tests below from the repository root. On Windows, replace `.venv/bin/python` with `.\.venv\Scripts\python.exe`.

```bash
npm test
.venv/bin/python -m unittest discover -s tests
.venv/bin/python tests/pdf_integration.py
```

The last test requires Chromium and a Chinese font. To use an existing browser, set `BROWSER_PATH` to its executable for the integration test. When running `export_pdf.cjs` directly, pass the path with `--browser-path`.

</details>
