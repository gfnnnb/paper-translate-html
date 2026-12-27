"""Synthetic PDFs only. Run with python -m unittest discover -s tests."""

import json
import os
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import pymupdf as fitz

from scripts import source_layout


class SourceLayoutTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name) / "测试 文稿"
        self.source = Path(temp.name) / "source.pdf"
        self.doc = fitz.open()
        self.addCleanup(self.doc.close)
        self.page = self.doc.new_page(width=600, height=800)

    def scan(self):
        self.doc.save(str(self.source))
        with fitz.open(str(self.source)) as doc:
            return source_layout.inspect(doc, self.folder)

    def run_cli(self, *args, success=True):
        cmd = [sys.executable, source_layout.__file__, self.source, "--out", self.folder, *args]
        result = subprocess.run(
            cmd,
            env={**os.environ, "PYTHONUTF8": "1"},
            check=False,
            text=True,
            encoding="utf-8",
            capture_output=True,
        )
        self.assertEqual(result.returncode == 0, success, result.stdout + result.stderr)
        return result.stdout.strip() if success else result.stderr

    def test_columns_group_interleaved_rows_and_preserve_spanning_title(self):
        self.page.insert_text((170, 45), "This is the long manuscript title across both columns")
        for n in range(5):
            for x, c in [(322, "R"), (50, "L")]:
                self.page.insert_text(
                    (x, 120 + n * 15), f"{c}{n} Sample prose discussing an outcome.", fontsize=10
                )
        plan, texts = self.scan()
        self.assertEqual(plan["pages"][0]["columns"], 2)
        self.assertEqual(
            [row[:2] for row in texts[0].splitlines()],
            ["Th", "L0", "L1", "L2", "L3", "L4", "R0", "R1", "R2", "R3", "R4"],
        )

    def test_crops_replace_equations_but_leave_prose_and_captions(self):
        self.page.insert_text((60, 90), "The samples were evaluated as follows.")
        self.page.insert_text((240, 135), "x = 2")
        self.page.insert_text((520, 135), "(1)")
        self.page.insert_text((250, 225), "y = 3")
        self.page.insert_text((60, 300), "Table 1: Demo.")
        for y in [320, 335, 350]:
            for x in [60, 145]:
                self.page.insert_text((x, y), f"v{x}x{y}", fontsize=10)
        plan, texts = self.scan()
        self.assertEqual(
            texts[0].splitlines(),
            [
                "The samples were evaluated as follows.",
                "【原件：式1】",
                "【原件：无编号式1】",
                "Table 1: Demo.",
                "【原件：表1】",
            ],
        )
        for item in plan["pages"][0]["items"]:
            path = self.folder / "assets" / item["file"]
            self.assertEqual(source_layout.digest(path), item["sha256"])
            self.assertTrue(path.with_suffix(".layout.json").exists())

    def test_spanning_figure_anchor_follows_both_columns_even_with_short_caption(self):
        for n in range(5):
            for x, c in [(50, "L"), (322, "R")]:
                self.page.insert_text(
                    (x, 120 + n * 15), f"{c}{n} Sample prose discussing an outcome.", fontsize=10
                )
        self.page.draw_rect((50, 220, 550, 310))
        self.page.insert_text((75, 260), "Left axis")
        self.page.insert_text((450, 260), "Right axis")
        self.page.insert_text((50, 330), "Figure 1: Example.")
        self.page.insert_text((50, 380), "Next section")
        plan, texts = self.scan()
        self.assertEqual(plan["pages"][0]["columns"], 2)
        self.assertEqual(
            texts[0].splitlines()[-4:],
            ["R4 Sample prose discussing an outcome.", "【原件：图1】", "Figure 1: Example.", "Next section"],
        )
        self.assertNotIn("axis", texts[0])

    def test_full_page_scan_requires_review_instead_of_an_illustration(self):
        bitmap = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 60, 80), False)
        bitmap.clear_with(128)
        self.page.insert_image(self.page.rect, pixmap=bitmap)
        self.doc.save(str(self.source))
        report = json.loads(self.run_cli())
        self.assertEqual(report["textlessPages"], [1])
        self.assertEqual(report["pageImages"], [1])
        plan = json.loads((self.folder / "source-layout.json").read_text(encoding="utf-8"))
        self.assertFalse(plan["pages"][0]["items"])

    def test_manual_crop_unrotated_coordinates_and_stale_source(self):
        self.page.insert_text((20, 30), "Caption here")
        self.page.set_rotation(90)
        self.doc.new_page().insert_text((100, 100), "Second page.")
        plan, _ = self.scan()
        self.assertEqual(plan["pages"][0]["width"], 800)
        self.run_cli("--crop", "1", "式1", "-1", "10", "120", "45", success=False)
        name = self.run_cli("--crop", "1", "式1", "10", "10", "120", "45")
        info = json.loads(
            (self.folder / "assets" / name).with_suffix(".layout.json").read_text(encoding="utf-8")
        )
        self.assertEqual(info["source_bbox_pt"], [10, 10, 120, 45])
        self.assertEqual(info["width_pt"], 35)
        texts = json.loads((self.folder / "source-text.json").read_text(encoding="utf-8"))
        self.assertEqual(texts, ["【原件：式1】", "Second page."])
        with self.source.open("ab") as f:
            f.write(b"\n")
        self.run_cli("--verify", self.source, success=False)

    def test_unresolved_caption_needs_crop_or_full_page_fallback(self):
        self.page.insert_text((50, 60), "Figure 1: Missing image.")
        plan, _ = self.scan()
        self.assertIsNone(plan["pages"][0]["items"][0]["file"])
        self.run_cli("--verify", self.source, success=False)
        self.run_cli("--crop", "1", "原页1", "5", "5", "595", "795", success=False)
        name = self.run_cli("--crop", "1", "原页1", "0", "0", "600", "800")
        output = self.folder / "result.pdf"
        with fitz.open() as doc:
            pg = doc.new_page(width=600, height=800)
            pg.insert_image(pg.rect, filename=str(self.folder / "assets" / name))
            doc.save(str(output))
        self.assertEqual(json.loads(self.run_cli("--verify", output))["recoveredPages"], [1])

    def test_verification_rejects_same_size_replacements_and_lost_instances(self):
        self.page.draw_rect((60, 90, 190, 140), fill=(1, 0, 0))
        plan, _ = self.scan()
        path = (
            self.folder
            / "assets"
            / source_layout.crop(self.source, self.folder, plan, "1", "图1", "60", "90", "190", "140")
        )
        pix = fitz.Pixmap(str(path))
        plan["pages"][0]["items"] *= 2

        def printed(name, count):
            pdf = self.folder / name
            with fitz.open() as doc:
                page = doc.new_page(width=600, height=800)
                for n in range(count):
                    page.insert_image((60, 90 + n * 100, 190, 140 + n * 100), pixmap=pix)
                doc.save(str(pdf))
            return pdf

        correct = printed("correct.pdf", 2)
        self.assertEqual(source_layout.verify(correct, plan, self.folder)["embedded"], 2)
        with self.assertRaises(ValueError):
            source_layout.verify(printed("missing.pdf", 1), plan, self.folder)
        pix.clear_with(128)
        with self.assertRaises(ValueError):
            source_layout.verify(printed("changed.pdf", 2), plan, self.folder)
        path.write_bytes(b"changed")
        with self.assertRaises(ValueError):
            source_layout.verify(correct, plan, self.folder)

    def test_verification_allows_continuations_but_rejects_missing_or_reordered_paper(self):
        self.doc.new_page(width=600, height=800)
        self.doc.new_page(width=800, height=600)
        plan, _ = self.scan()

        def printed(name, order):
            pdf = self.folder / name
            with fitz.open() as doc:
                for source_index in order:
                    page = plan["pages"][source_index]
                    doc.new_page(width=page["width"], height=page["height"])
                doc.save(str(pdf))
            return pdf

        result = source_layout.verify(printed("continued.pdf", [0, 0, 1, 2, 2]), plan, self.folder)
        self.assertEqual(result["outputPages"], 5)
        for order in [[0, 2], [0, 2, 1], [0, 2, 2, 2]]:
            with self.subTest(order=order), self.assertRaises(ValueError):
                source_layout.verify(printed(f"bad-{len(order)}.pdf", order), plan, self.folder)


if __name__ == "__main__":
    unittest.main()
