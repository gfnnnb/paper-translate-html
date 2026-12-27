[简体中文](workflow.md) / **English**

[← Home](../README.en.md) · [Installation](../README.en.md#installation) · [Rebuild the example](../examples/README.en.md#rebuild-the-example)

# From an English paper to a Chinese PDF

**Codex translates the paper. The scripts extract the source material, lay out the translation, and check the PDF.** For everyday use, [attach the paper in Codex](../README.en.md#usage). Use this guide to adjust a crop, fine-tune the layout, or reuse an existing translation.

| What you have | Where to start |
| --- | --- |
| English PDF | [Scan the source](#scan-the-source), then [prepare the translation](#prepare-the-translation) in source page order. |
| Chinese Markdown | [Build and export](#build-and-export). Pass `--layout` if you have a layout manifest. |
| Local HTML file | Skip scanning and building. [Export the PDF](#export-the-pdf). |
| Exported PDF and source manifest | [Verify the PDF](#verify-the-pdf). |

Run the commands from the skill directory. Use the Python interpreter with the dependencies installed. Replace `python` with `.venv/bin/python` on macOS or Linux, or `.\.venv\Scripts\python.exe` on Windows. Give each paper its own working directory. This guide uses `work/`.

## Scan the source

```sh
python scripts/source_layout.py paper.pdf --out work
```

| Output | Contents |
| --- | --- |
| `work/source-layout.json` | The source PDF's SHA-256 hash and each page's dimensions, column count, margins, column gap, font size, and list of assets |
| `work/source-text.json` | Source text by page, with markers for figures, tables, and equations |
| `work/assets/` | High-resolution crops, each with a matching `.layout.json` file recording the original display width and coordinates |

Compare each page with the original. Check the reading order across columns, full-width figures, tables that continue onto another page, footnotes, and display equations. The scan report lists items that need cropping in `needsReview`, pages without extracted text lines in `textlessPages`, and possible full-page scans or backgrounds in `pageImages`. Run OCR on scanned documents and review the results before translating.

> [!IMPORTANT]
> Rescanning overwrites the manifest and any assets with matching filenames. Back up manual edits first. To fix a single crop, use `--crop`.

<details>
<summary><strong>Replace or add a figure, table, or equation</strong></summary>

The command below replaces `式1` (equation 1) on page 3. Page numbers start at 1. Use a new key to add an item the scan missed. The four coordinates give the left, top, right, and bottom edges in PDF points, measured from the top left of the unrotated page. Adjust them to match your paper.

```sh
python scripts/source_layout.py paper.pdf --out work --crop 3 式1 302 344 538 395
```

This updates the manifest and the extracted text for that page while preserving your translation. Check the surrounding text, captions, denominators, and equation numbers near the crop edges. If you kept the same key, rebuild to pick up the new image.

</details>

<details>
<summary><strong>Fix column counts, recover text, or preserve a whole page</strong></summary>

- **Wrong column count.** Edit `columns` and `gap` for that page in the manifest. Use `1` and `0` for one column, or `2` and the actual gap for two columns. Reorder the translated text manually if necessary. Updating the manifest leaves existing text in its original order.
- **Body text captured as an image.** Check the original page, remove the incorrect entry from the manifest, and restore the missing text in both the extracted source and the translation.
- **Text and graphics are inseparable.** For page 3, crop the entire page under the key `原页3` and insert `【原件：原页3】` in the translation for that page. Keep all other successfully extracted assets and flag any parts that still need review.

</details>

## Prepare the translation

Save the translation from Codex as `work/paper-zh.md` in UTF-8. Start each source page with `<!-- source-page: N -->`. Number pages consecutively from 1 and include content for every page. Longer translations can continue onto additional PDF pages.

Put each asset marker on a line of its own. Place figure captions below figures and table titles above tables. Keep equations, code blocks, and tables intact across source page boundaries.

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

[View the full Markdown source](../examples/layout-zh.md?plain=1) · [Compare the PDF](../examples/layout-zh.pdf)

<details>
<summary><strong>Set image paths and display widths manually</strong></summary>

You can also use an image path relative to the Markdown file, such as `![式1](assets/eq-001-1.png)`. Include each asset on its assigned source page as many times as the manifest requires. The builder checks the file contents. You can add extra images separately.

Each image's `.layout.json` file records its original width in `width_pt`. There are 72 points per inch. Set `display_width_pt` to change the display width while keeping the image pixels intact.

</details>

<details>
<summary><strong>Typeset math with LaTeX</strong></summary>

Use `\(...\)` for inline math. For display equations, prefer the original crops. You can also typeset equations outside the manifest as separate LaTeX blocks. Dollar signs remain literal, and math inside code stays as written.

```markdown
\[
\bar{x}=\frac{1}{N}\sum_{i=1}^{N}x_i.\tag{1}
\]
```

</details>

## Build and export

### Build the HTML

```sh
node scripts/build_html.cjs --input work/paper-zh.md --layout work/source-layout.json --output work/paper-zh.html --title "论文中文题目"
```

When the translation contains page markers, the builder looks for `source-layout.json` beside the Markdown file by default. Without markers or `--layout`, the PDF defaults to a single A4 column. The HTML reader scrolls continuously. The PDF exporter applies the original column layout.

The builder embeds PNG, JPEG, WebP, GIF, and KaTeX fonts. It stops if an image is missing or points to a remote URL. HTML in the manuscript appears as plain text. Equation crops count toward `embeddedImages`. Only LaTeX expressions count toward `renderedMath`.

### Export the PDF

```sh
node scripts/export_pdf.cjs --input work/paper-zh.html --output work/paper-zh.pdf --title "论文中文题目"
```

When reusing an HTML file, check that it comes from a trusted source and uses compatible markup for the text (`main`), figures (`.figure`), and equations (`.equation`).

<details>
<summary><strong>Set fonts, colors, browser, and module paths</strong></summary>

| Option | Purpose |
| --- | --- |
| `--style-css work/style.css` | Override variables such as `--paper-font` and `--paper-heading-color` at build time. See the [example stylesheet](../examples/layout.css). |
| `--marked-module PATH`, `--katex-module PATH` | Point the builder to installed Markdown and math rendering modules. |
| `--playwright-module PATH`, `--browser-path PATH` | Point the exporter to Playwright and a compatible browser executable. |

Quote paths that contain spaces. Wide figures and equations can span both columns. If an equation is still too wide, break it at a mathematically appropriate point and rebuild.

</details>

## Verify the PDF

If you have a source manifest, verify the PDF directly after Chromium exports it. Recompressing the PDF can change image pixels.

```sh
python scripts/source_layout.py paper.pdf --out work --verify work/paper-zh.pdf
```

The `--verify` option checks source and asset hashes, the sequence of page sizes, image boundaries, and the pixels and required number of occurrences of each crop. It allows continuation pages of the same size. If you have no manifest, go straight to the manual checks below.

- [ ] Search for the title and a phrase in the body text. Check section bookmarks, footnotes, appendices, and the reading order across columns.
- [ ] Compare legends, figure panels, final table rows, captions, denominators, subscripts, superscripts, and equation numbers with the original.
- [ ] Inspect the first and last pages, a typical text page, and pages dense with figures or tables for garbled text, overlap, and clipping.

## Extract additional images

For a standalone bitmap, extract the original pixels. If the figure contains overlaid text, vector graphics, or masks, crop the whole region instead. This separate utility works for additional illustrations and older translations. It leaves the page manifest unchanged. When an image appears more than once, use `--bbox` to select its placement.

```sh
python scripts/pdf_asset.py list paper.pdf --page 7
python scripts/pdf_asset.py image paper.pdf --page 7 --key /Im4 --output work/assets/figure-04.png
python scripts/pdf_asset.py crop paper.pdf --page 3 --bbox 313 399 513 683 --dpi 400 --output work/assets/table-02.png
```
