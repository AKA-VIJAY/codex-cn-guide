"""Preview a deterministic, non-destructive media filename plan."""
import argparse
import json
from pathlib import Path
import re
import shutil
import sys

EXTENSIONS = {".mp4", ".mov", ".jpg", ".jpeg", ".png", ".wav"}

def plan(source, output, prefix):
    if not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_-]{0,31}", prefix):
        raise ValueError("prefix must be 1-32 ASCII letters, digits, _ or -, starting with a letter")
    if not source.is_dir():
        raise ValueError("source must be a directory")
    source = source.resolve()
    output = output.resolve()
    if output == source or source in output.parents:
        raise ValueError("output must be outside source")
    if output.exists() or not output.parent.is_dir():
        raise ValueError("output must be a new directory under an existing parent")
    files = sorted(
        (p for p in source.iterdir() if not p.is_symlink() and p.is_file()
         and p.suffix.lower() in EXTENSIONS),
        key=lambda p: (p.name.casefold(), p.name),
    )
    if not files:
        raise ValueError("no supported files found")
    return [(p, output / f"{prefix}_{i:03d}{p.suffix.lower()}")
            for i, p in enumerate(files, 1)]

def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--prefix", default="shot")
    parser.add_argument("--apply", action="store_true", help="create copies in a new directory")
    args = parser.parse_args(argv)
    try:
        # Reject a dangling symlink before resolve() can hide it.
        if args.output.is_symlink():
            raise ValueError("output cannot be a symlink")
        rows = plan(args.source, args.output, args.prefix)
        print(json.dumps({"mode": "apply" if args.apply else "preview",
                          "files": [{"from": src.name, "to": dst.name}
                                    for src, dst in rows]}, ensure_ascii=False, indent=2))
        if args.apply:
            rows[0][1].parent.mkdir(exist_ok=False)
            for src, dst in rows:
                if src.is_symlink() or not src.is_file():
                    raise ValueError("source changed after planning")
                # Exclusive creation: never open an existing destination for writing.
                with src.open("rb") as read, dst.open("xb") as write:
                    shutil.copyfileobj(read, write)
            print(f"Copied {len(rows)} files.", file=sys.stderr)
        return 0
    except (OSError, ValueError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
