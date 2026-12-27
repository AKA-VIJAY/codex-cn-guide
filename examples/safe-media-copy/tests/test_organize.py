import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "organize.py"

class OrganizerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "source"
        self.source.mkdir()
        self.output = self.root / "output"
        self.files = {"B-roll.MOV": b"b", "封面.JPG": b"c",
                      "A-roll.mp4": b"a", "notes.txt": b"ignore"}
        for name, data in self.files.items():
            (self.source / name).write_bytes(data)
        (self.source / "nested").mkdir()
        (self.source / "nested" / "hidden.mp4").write_bytes(b"nested")

    def cli(self, *args, source=None, output=None):
        return subprocess.run([sys.executable, "-X", "utf8", str(SCRIPT),
                               str(source or self.source), str(output or self.output),
                               *args], capture_output=True, text=True, encoding="utf-8")

    def test_preview_creates_nothing(self):
        result = self.cli()
        self.assertEqual(result.returncode, 0)
        self.assertEqual(json.loads(result.stdout)["mode"], "preview")
        self.assertFalse(self.output.exists())

    def test_order_extensions_and_nonrecursive(self):
        result = self.cli()
        self.assertEqual(json.loads(result.stdout)["files"], [
            {"from": "A-roll.mp4", "to": "shot_001.mp4"},
            {"from": "B-roll.MOV", "to": "shot_002.mov"},
            {"from": "封面.JPG", "to": "shot_003.jpg"},
        ])

    def test_apply_preserves_bytes_and_originals(self):
        result = self.cli("--apply")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual({p.name: p.read_bytes() for p in self.output.iterdir()},
                         {"shot_001.mp4": b"a", "shot_002.mov": b"b", "shot_003.jpg": b"c"})
        self.assertEqual({p.name: p.read_bytes() for p in self.source.iterdir() if p.is_file()},
                         self.files)

    def test_existing_destination_refused(self):
        self.output.mkdir()
        marker = self.output / "shot_001.mp4"
        marker.write_bytes(b"keep")
        self.assertNotEqual(self.cli("--apply").returncode, 0)
        self.assertEqual(marker.read_bytes(), b"keep")
        self.assertEqual(len(list(self.output.iterdir())), 1)

    def test_prefix_validation(self):
        for value in ("../escape", "a/b", "9start", "a" * 33, "客户"):
            with self.subTest(value=value):
                self.assertNotEqual(self.cli("--prefix", value).returncode, 0)
        self.assertFalse(self.output.exists())

    def test_custom_prefix(self):
        result = self.cli("--prefix", "tour_A")
        self.assertEqual(json.loads(result.stdout)["files"][0]["to"], "tour_A_001.mp4")

    def test_nested_output_rejected(self):
        child = self.source / "output"
        self.assertNotEqual(self.cli("--apply", output=child).returncode, 0)
        self.assertFalse(child.exists())

    def test_missing_source_rejected(self):
        self.assertNotEqual(self.cli(source=self.root / "missing").returncode, 0)

    def test_empty_source_rejected(self):
        empty = self.root / "empty"
        empty.mkdir()
        self.assertNotEqual(self.cli("--apply", source=empty).returncode, 0)
        self.assertFalse(self.output.exists())

    def test_missing_output_parent_rejected(self):
        dest = self.root / "missing" / "output"
        self.assertNotEqual(self.cli("--apply", output=dest).returncode, 0)
        self.assertFalse(dest.parent.exists())

    @unittest.skipUnless(hasattr(Path, "symlink_to"), "symlinks unavailable")
    def test_symlink_source_skipped(self):
        link = self.source / "linked.mp4"
        try:
            link.symlink_to(self.source / "A-roll.mp4")
        except OSError:
            self.skipTest("symlink unavailable")
        self.assertEqual(len(json.loads(self.cli().stdout)["files"]), 3)

    def test_dangling_output_symlink_rejected(self):
        try:
            self.output.symlink_to(self.root / "absent", target_is_directory=True)
        except OSError:
            self.skipTest("symlink unavailable")
        self.assertNotEqual(self.cli("--apply").returncode, 0)
        self.assertFalse((self.root / "absent").exists())

if __name__ == "__main__":
    unittest.main()
