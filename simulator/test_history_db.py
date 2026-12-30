"""Portable SQLite transfer checks. Run with python -m unittest test_history_db."""
import io
import sqlite3
import tempfile
import unittest
from contextlib import closing, redirect_stderr
from pathlib import Path
from unittest.mock import patch

import history_db


class TransferTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.source = self.root / "source.sqlite3"
        self.server = self.root / "db.sqlite3"
        with closing(sqlite3.connect(self.source)) as db:
            db.executescript("""
                CREATE TABLE django_migrations(app, name);
                INSERT INTO django_migrations VALUES('progress','0001_initial');
                CREATE TABLE progress_attempt(counts);
                CREATE TABLE progress_missed(prompt);
                INSERT INTO progress_attempt VALUES('old result');
                INSERT INTO progress_missed VALUES('retry');
            """)

    def transfer(self, content):
        with patch.object(history_db, "SERVER", self.server), \
                patch("sys.argv", ["history_db.py", "import"]), \
                patch("sys.stdin") as stream, redirect_stderr(io.StringIO()):
            stream.buffer = io.BytesIO(content)
            history_db.main()

    def test_legacy_and_no_overwrite(self):
        self.transfer(self.source.read_bytes())
        with self.assertRaises(SystemExit):
            self.transfer(b"replacement")
        self.assertEqual(self.server.read_bytes(), self.source.read_bytes())

    def test_invalid_upload_leaves_no_database(self):
        for data in (b"", b"not sqlite"):
            with self.assertRaises(sqlite3.DatabaseError):
                self.transfer(data)
            self.assertFalse(self.server.exists())

    def test_snapshot_includes_committed_wal_data(self):
        target = self.root / "export.sqlite3"
        with closing(sqlite3.connect(self.source)) as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE progress_ccesattempt(counts);
                CREATE TABLE progress_ccesmissed(prompt);
                INSERT INTO progress_ccesattempt VALUES('second result');
                INSERT INTO progress_ccesmissed VALUES('second retry');
            """)
            with redirect_stderr(io.StringIO()):
                history_db.snapshot(self.source, target)
        self.transfer(target.read_bytes())
        with closing(history_db.readonly(self.server)) as db:
            for table, expected in [("progress_attempt", "old result"),
                                    ("progress_missed", "retry"),
                                    ("progress_ccesattempt", "second result"),
                                    ("progress_ccesmissed", "second retry")]:
                self.assertEqual(db.execute(f"SELECT * FROM {table}").fetchall(), [(expected,)])
