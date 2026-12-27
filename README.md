<p align="center">
  <strong>简体中文</strong> &nbsp; / &nbsp; <a href="README.en.md">English</a>
</p>

[![Paper Translate · 论文翻译，点击查看双栏中文 PDF](docs/cover.jpg)](examples/layout-zh.pdf)

<p align="center">
  <a href="examples/layout-zh.pdf"><strong>看中文 PDF</strong></a> ·
  <a href="examples/README.md">原文对照</a> ·
  <a href="#安装">安装</a> ·
  <a href="references/workflow.md">制作指南</a>
</p>

**用中文读论文，原图、原表和公式就在手边。** Paper Translate 是一款开源 Codex Skill，能把英文论文译成可检索、可复制的中文 PDF，也能生成适合手机阅读的离线 HTML。翻译由 Codex 完成，无需另配翻译 API。

## 使用

[安装 Skill](#安装) 后，在新的 Codex 会话中附上英文 PDF，发送下面这句话。

```text
$paper-translate-html
翻译全文，保留原稿版式，交付中文 PDF。
```

只关注结果时，可以指定「只翻译实验和附录，保留所有结果表」。想在手机上放大图表，可以加一句「再给我一份离线 HTML」。

## 阅读示例

### 双栏论文，原文与译文对照

[英文原稿](examples/layout-en.pdf) · [中文译文](examples/layout-zh.pdf) · [查看完整对照](examples/README.md#双栏论文)

留意左栏的式（1）和横跨两栏的图 1。译文保留了公式编号和图内英文，把图注译成中文。点下图可以打开完整页面。

[![同一页论文的英文原稿和中文译文，保留双栏、编号公式与跨栏图](docs/compare-zh.jpg)](examples/README.md#双栏论文)

- **沿用原稿版式**　逐页识别纸张尺寸和单双栏，长译文可自然续页。用章节书签跳转，搜索关键词定位段落。
- **逐页核对图表**　构建时检查页序和素材归属，导出后核对裁图像素和出现次数。[了解检查范围](references/workflow.md#复核成品)

### 离线阅读，点开图表看细节

[下载 HTML 示例](examples/demo-zh.html) · [放大表格](docs/zoom.jpg) · [单栏 PDF](examples/demo-zh.pdf)

在 GitHub 文件页选择 **Download raw file**，用浏览器打开下载的 HTML。图片和数学字体随文件保存，断网后也能跳转章节、放大图表。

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

## 分享与反馈

如果它帮你读懂了一篇论文，欢迎给项目一个 **Star**。也可以把[中文海报](docs/share-zh.jpg)或[英文海报](docs/share-en.jpg)分享给同学。

遇到错栏、图表裁切或公式遗漏？欢迎在 [Issues](https://github.com/gfnnnb/paper-translate-html/issues) 留下页码、预期效果和可以公开的局部截图，方便我们复现。

---

[MIT License](LICENSE) 适用于本项目的代码、文档和原创示例。示例数据均为虚构。第三方论文、图表和译文的再分发遵循原材料的授权。
