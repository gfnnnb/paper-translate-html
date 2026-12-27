<p align="center">
  <a href="README.md">简体中文</a> &nbsp; / &nbsp; <strong>English</strong>
</p>

[![Paper Translate, a Codex skill for translating English papers into Simplified Chinese. Open the sample PDF.](docs/cover-en.jpg)](examples/layout-zh.pdf)

<p align="center">
  <a href="examples/layout-zh.pdf"><strong>Sample PDF</strong></a> ·
  <a href="examples/README.en.md">Compare</a> ·
  <a href="#installation">Install</a> ·
  <a href="references/workflow.en.md">Guide</a>
</p>

**Read papers in Chinese with the original figures, tables and equations in place.** Paper Translate is an open-source Codex skill. It translates English papers into Simplified Chinese and delivers a searchable PDF or a single offline HTML file. No separate translation API is required.

## Usage

[Install the skill](#installation), start a new Codex session and attach an English PDF. Send this prompt.

```text
$paper-translate-html
Translate this paper in full
into Simplified Chinese.
Keep the original layout and
return a searchable PDF.
```

Only need the results? Ask Codex to translate the experiments and appendix and keep all the tables. For mobile reading, add “Please include an offline HTML copy.”

## Examples

### A two-column paper in translation

[English original](examples/layout-en.pdf) · [Chinese PDF](examples/layout-zh.pdf) · [Side by side](examples/README.en.md#two-column-paper)

Look at equation (1) in the left column and Figure 1 across both columns. The equation keeps its number. The caption is in Chinese, while the chart labels stay in English.

[![The same excerpt in English and Chinese, with the numbered equation and full-width figure in place](docs/compare-en.jpg)](examples/README.en.md#two-column-paper)

- **Follow the original layout.** The skill detects each page’s dimensions and column count. Longer translations can continue onto extra pages. Jump to a section with PDF bookmarks or search for a phrase.
- **Check the figures.** The builder checks that each figure is on the right source page. After export, the verifier checks each image’s pixels and counts its appearances. [See what it checks](references/workflow.en.md#verify-the-pdf).

### Read offline and zoom in on details

[HTML example](examples/demo-zh.html) · [Table close-up](docs/zoom.jpg) · [Single-column PDF](examples/demo-zh.pdf)

On the GitHub file page, choose **Download raw file** and open the HTML in a browser. The file includes its images and math fonts, so you can jump between sections and zoom in on figures offline.

[![The same Chinese translation in desktop and mobile browsers. Click to see an enlarged table.](docs/reader.jpg)](docs/zoom.jpg)

## Installation

You'll need Git, Node.js 20+, Python 3.10+ and a font that supports Chinese. If you already have a copy of the skill, back up any local edits before updating it.

<details open>
<summary><strong>macOS / Linux</strong></summary>

```bash
skill_dir="${CODEX_HOME:-$HOME/.codex}/skills/paper-translate-html"
git clone https://github.com/gfnnnb/paper-translate-html.git "$skill_dir"
cd "$skill_dir"
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npx playwright install chromium
```

On Linux, Noto Serif CJK SC is one option for Chinese text.

</details>

<details>
<summary><strong>Windows PowerShell</strong></summary>

```powershell
$codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { "$HOME/.codex" }
$skillDir = Join-Path $codexHome "skills/paper-translate-html"
git clone https://github.com/gfnnnb/paper-translate-html.git "$skillDir"
Set-Location "$skillDir"
npm ci
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npx playwright install chromium
```

</details>

<details>
<summary><strong>Upgrading an existing installation</strong></summary>

Save your local edits, update the repository and run `npm ci` in the skill directory. Version 0.4 adds PyMuPDF. Refresh the Python dependencies with the command for your platform.

- macOS / Linux · `.venv/bin/python -m pip install -r requirements.txt`
- Windows · `.\.venv\Scripts\python.exe -m pip install -r requirements.txt`

If your Playwright version has changed, run `npx playwright install chromium` again.

</details>

Start a new Codex session after installing or upgrading. [Check your installation with the example →](examples/README.en.md#rebuild-the-example)

## FAQ

<details>
<summary><strong>Can I translate scanned papers?</strong></summary>

Run OCR first and check the recognized text. How much detail you can see when zooming in depends on the original image resolution.

</details>

<details>
<summary><strong>How do I check for missing figures or equations?</strong></summary>

The builder checks page order and asset placement against the source manifest. After export, the verifier checks page dimensions, crop pixels and placement counts. Review the reading order, tables spanning pages, superscripts, subscripts and captions against the original. [Verification checklist](references/workflow.en.md#verify-the-pdf)

</details>

<details>
<summary><strong>Can I reuse a translation in Markdown or HTML?</strong></summary>

Yes. Plain Markdown defaults to a single-column A4 PDF. You can also export compatible local HTML directly to PDF. [Build and export commands](references/workflow.en.md#build-and-export)

</details>

## Share and contribute

If this skill helped you read a paper, consider giving it a **star**. You can also share a poster with your reading group in [English](docs/share-en.jpg) or [Chinese](docs/share-zh.jpg).

Found a column out of order, a clipped figure or a missing equation? [Open an issue](https://github.com/gfnnnb/paper-translate-html/issues) with the page number, what you expected and a screenshot you can share publicly.

---

The [MIT License](LICENSE) covers the code, documentation and original examples. All sample data are fictional. Redistribution of third-party papers, figures and translations depends on the rights to the original material.
