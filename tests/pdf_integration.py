"""Run with python tests/pdf_integration.py after installing Chromium and a CJK font."""

import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

import pymupdf as fitz


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
SIZES = [(504, 684), (612, 792)]


def make_source(path):
    with fitz.open() as doc:
        width, height = SIZES[0]
        page = doc.new_page(width=width, height=height)
        for i in range(8):
            page.insert_text((48, 90 + 15 * i), "The samples were drawn at regular intervals "
                             "from a population with a known mean.", fontsize=10)
        page.draw_rect((100, 230, 400, 285), fill=(0.3, 0.7, 0.8))
        page.insert_text((100, 305), "Figure 1: Sampling window")
        page.insert_text((225, 370), "y = x + 1")
        page.insert_text((435, 370), "(1)")
        width, height = SIZES[1]
        page = doc.new_page(width=width, height=height)
        for i in range(12):
            for x in (48, 320):
                page.insert_text((x, 90 + 15 * i), "The samples were drawn at regular intervals.", fontsize=10)
        doc.save(path)


def run(script, *args):
    runtime = sys.executable if script.endswith(".py") else "node"
    result = subprocess.run([runtime, SCRIPTS / script, *args], env={**os.environ, "PYTHONUTF8": "1"},
                            stdout=subprocess.PIPE, encoding="utf-8", check=True, timeout=90)
    return json.loads(result.stdout)


class PDFIntegration(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)

    def export(self, markdown, *args):
        md, html, pdf = (self.folder / f"paper.{ext}" for ext in ("md", "html", "pdf"))
        md.write_text(markdown, encoding="utf-8")
        report = run("build_html.cjs", "--input", md, "--output", html, *args)
        browser = ["--browser-path", os.environ["BROWSER_PATH"]] if os.getenv("BROWSER_PATH") else []
        run("export_pdf.cjs", "--input", html, "--output", pdf, *browser)
        return pdf, report

    def check_size(self, page, size):
        self.assertAlmostEqual(page.rect.width, size[0], delta=1.6)
        self.assertAlmostEqual(page.rect.height, size[1], delta=1.6)

    def test_source_layout(self):
        source = self.folder / "source.pdf"
        make_source(source)
        scan = (source, "--out", self.folder)
        run("source_layout.py", *scan)
        layout = self.folder / "source-layout.json"
        pages = json.loads(layout.read_text(encoding="utf-8"))["pages"]
        self.assertEqual([p["columns"] for p in pages], [1, 2])
        paragraph = "我们在固定时间间隔内从已知均值的总体中抽取样本。\n\n"
        pdf, report = self.export(
            "<!-- source-page: 1 -->\n# 采样研究\n\n## 方法\n\n" + paragraph * 4
            + "【原件：图1】\n\n图 1：采样窗口\n\n"
            + "【原件：式1】\n\n"
            + "<!-- source-page: 2 -->\n## 结果\n\n估计值为 \\(x_i\\)。\n\n" + paragraph * 12,
            "--layout", layout,
        )
        self.assertEqual(report["renderedMath"], 1)
        run("source_layout.py", *scan, "--verify", pdf)
        with fitz.open(pdf) as doc:
            self.assertEqual(len(doc), 2)
            self.assertIn(("结果", 2), [(title, page) for _, title, page in doc.get_toc()])
            for page, size in zip(doc, SIZES):
                self.check_size(page, size)
                # Test positions in the PDF itself, independently of the scanner's guess.
                hits = page.search_for("我们")
                self.assertEqual(len(hits), 4 if page.number == 0 else 12)
                self.assertTrue(any(hit.x0 < size[0] / 2 for hit in hits))
                self.assertEqual(any(hit.x0 > size[0] / 2 for hit in hits), page.number == 1)
            images = doc[0].get_image_info()
            self.assertEqual(len(images), 2)
            # Source points, not the high-resolution crop's pixel width.
            for image, item in zip(images, pages[0]["items"]):
                self.assertAlmostEqual(fitz.Rect(image["bbox"]).width, fitz.Rect(item["rect"]).width, delta=2)
            equation = next(item for item in pages[0]["items"] if item["key"] == "式1")
            self.assertAlmostEqual(images[1]["bbox"][0], equation["rect"][0], delta=2)
            self.assertTrue(doc[0].search_for("采样窗口"))
            self.assertTrue(any("KaTeX" in font[3] for font in doc[1].get_fonts()))

    def test_long_translation_continues_without_losing_text(self):
        source = self.folder / "source.pdf"
        with fitz.open() as doc:
            page = doc.new_page(width=504, height=560)
            for i in range(10):
                for x in (40, 265):
                    page.insert_text((x, 80 + 14 * i), "Two columns of text in the original.", fontsize=10)
            doc.save(source)
        scan = (source, "--out", self.folder)
        run("source_layout.py", *scan)
        body = "".join(f"段落 P{i:03d} 的内容应完整保留，阅读顺序从左栏到右栏。\n\n" for i in range(90))
        pdf, _ = self.export("<!-- source-page: 1 -->\n# 长文测试\n\n## 结果\n\n" + body)
        report = run("source_layout.py", *scan, "--verify", pdf)
        self.assertGreater(report["outputPages"], 1)
        self.assertEqual(report["columns"], [2])
        with fitz.open(pdf) as doc:
            text = "".join(page.get_text() for page in doc)
            for i in range(90):
                self.assertEqual(text.count(f"P{i:03d}"), 1)
            self.assertTrue(doc[-1].search_for("P089"))

    def test_legacy_a4(self):
        pdf, _ = self.export("# 采样研究\n\n## 方法\n\n正文无需分页标记。")
        with fitz.open(pdf) as doc:
            self.assertEqual(len(doc), 1)
            self.check_size(doc[0], (595, 842))
            self.assertTrue(doc[0].search_for("正文"))


if __name__ == "__main__":
    unittest.main()
