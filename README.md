[![论文翻译 · Paper Translate | Codex Skill，点击查看双栏中文 PDF](docs/cover.jpg)](examples/layout-zh.pdf)

<p align="center">
  <a href="examples/layout-zh.pdf"><strong>中文 PDF</strong></a> ·
  <a href="examples/README.md">原文对照</a> ·
  <a href="#安装">安装</a> ·
  <a href="references/workflow.md">制作指南</a>
</p>

**把英文论文译成可检索、可复制的中文 PDF。** Codex 翻译正文、图注和附录，保留原图、原表和独立公式，无需另配翻译 API。

## 使用

[安装 Skill](#安装) 后，新建 Codex 会话，附上论文 PDF，发送下面这句话。

```text
$paper-translate-html
翻译全文，保留原稿版式，交付中文 PDF。
```

只想读某一节，可以指定章节。想在手机上看图表，加一句「再给我一份离线 HTML」。

## 阅读示例

**双栏 PDF**　[英文原稿](examples/layout-en.pdf) · [中文译文](examples/layout-zh.pdf) · [并排对照](examples/README.md#双栏论文)

译文沿用原稿的纸张和栏数。图 1 横跨两栏，式（1）保留原编号。中文变长时可自然续页，章节书签方便跳转。

**离线 HTML**　[示例文件](examples/demo-zh.html) · [放大表格](docs/zoom.jpg) · [单栏 PDF](examples/demo-zh.pdf)

下载后用浏览器打开，点目录跳转章节，点图表查看原始尺寸。图片和数学字体随文件保存。

[![同一份离线 HTML 在电脑和手机上的实际阅读效果，点击查看表格放大效果](docs/reader.jpg)](docs/zoom.jpg)

## 安装

准备好 Git、Node.js 20+、Python 3.10+ 和中文字体。已有同名 Skill 时，先备份本地修改。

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

Linux 上可使用 Noto Serif CJK SC 等中文字体。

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
<summary><strong>从旧版升级</strong></summary>

在 Skill 目录中保留好本地修改，更新仓库代码，再执行 `npm ci`。从 0.3 升级到 0.4 时还需安装 PyMuPDF，使用对应平台的命令更新 Python 依赖。

- macOS / Linux　`.venv/bin/python -m pip install -r requirements.txt`
- Windows　`.\.venv\Scripts\python.exe -m pip install -r requirements.txt`

如果 Playwright 版本变化，重新运行 `npx playwright install chromium`。

</details>

安装或升级后，新建 Codex 会话。[验证安装 →](examples/README.md#复现双栏示例)

## 常见问题

<details>
<summary><strong>扫描版论文也能翻译吗？</strong></summary>

扫描件需要先做 OCR，再核对识别结果。图片放大后的清晰度取决于原图。

</details>

<details>
<summary><strong>怎样确认图表和公式没有遗漏？</strong></summary>

构建时检查原稿页序和素材归属，导出后核对纸张尺寸、裁图像素和出现次数。仍需对照原文检查阅读顺序、跨页表格、公式上下标和图注。[查看核验方法](references/workflow.md#复核成品)

</details>

<details>
<summary><strong>已有 Markdown 或 HTML，还需要重新翻译吗？</strong></summary>

可以直接复用译稿。普通 Markdown 默认导出 A4 单栏，已有兼容的本地 HTML 可直接转成 PDF。[查看导出命令](references/workflow.md#构建与导出)

</details>

---

[MIT License](LICENSE) 适用于本项目的代码、文档和原创示例。示例数据均为虚构。第三方论文、图表和译文的再分发遵循原材料的授权。
