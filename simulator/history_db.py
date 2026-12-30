"""Snapshot a local portal, import once into Compose, or stream a live backup."""
import argparse
import os
import shutil
import sqlite3
import sys
import tempfile
from contextlib import closing
from pathlib import Path

SERVER = Path("/data/db.sqlite3")


def readonly(path):
    return sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)


def verify(path):
    with closing(readonly(path)) as db:
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("SQLite integrity check failed")
        tables = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        for name, prefix in [("CCSE", "progress_"), ("CCES", "progress_cces")]:
            if name == "CCES" and not {prefix+"attempt", prefix+"missed"} & tables:
                print("CCES tables absent (legacy CCSE database)", file=sys.stderr)
                continue
            attempts = db.execute(f"SELECT count(counts) FROM {prefix}attempt").fetchone()[0]
            missed = db.execute(f"SELECT count(prompt) FROM {prefix}missed").fetchone()[0]
            print(f"{name}: {attempts} exams, {missed} missed", file=sys.stderr)
        if not db.execute("SELECT 1 FROM django_migrations WHERE app='progress' AND name='0001_initial'").fetchone():
            raise ValueError("Missing simulator migration record")


def snapshot(source, target):
    with closing(readonly(source)) as db, closing(sqlite3.connect(target)) as backup:
        db.backup(backup)
    verify(target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["snapshot", "import", "backup", "check"])
    parser.add_argument("file", nargs="?", type=Path)
    args = parser.parse_args()

    if args.action == "check":
        verify(args.file or SERVER)
        return
    if args.action == "snapshot":
        if not args.file:
            parser.error("Provide a new destination file")
        with tempfile.TemporaryDirectory(dir=args.file.parent) as folder:
            temp = Path(folder) / "snapshot.sqlite3"
            snapshot(Path(__file__).with_name("db.sqlite3"), temp)
            os.link(temp, args.file)
        return
    if args.file:
        parser.error("Use stdin for import and stdout for backup")
    if args.action == "import":
        if any(SERVER.parent.glob("db.sqlite3*")):
            sys.exit("History already exists. Refusing to overwrite it.")
        with tempfile.TemporaryDirectory(dir=SERVER.parent) as folder:
            temp = Path(folder) / "incoming.sqlite3"
            with temp.open("xb") as target:
                shutil.copyfileobj(sys.stdin.buffer, target)
            verify(temp)
            # Atomic create without replacing an existing file, even on a race.
            os.link(temp, SERVER)
    else:
        if sys.stdout.isatty():
            parser.error("Redirect stdout to a new backup file")
        with tempfile.TemporaryDirectory() as folder:
            temp = Path(folder) / "backup.sqlite3"
            snapshot(SERVER, temp)
            with temp.open("rb") as source:
                shutil.copyfileobj(source, sys.stdout.buffer)


if __name__ == "__main__":
    os.umask(0o077)
    main()
