"""Generate private Compose settings on the Linux host."""
import getpass
import os
import re
import secrets
import subprocess
import sys
from pathlib import Path


def main():
    os.chdir(Path(__file__).resolve().parent)
    if Path(".env").exists():
        sys.exit(".env already exists. Keep it safe. See SERVER.md for password changes.")
    host = input("Portal DNS name (without https://): ").strip().lower()
    labels = host.split(".")
    if (len(host) > 253 or len(labels) < 2 or labels[-1].isdigit()
            or not all(re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", s) for s in labels)):
        sys.exit("Enter a fully qualified DNS name, e.g. study.example.org")
    password = getpass.getpass("New password for anton: ")
    if not 16 <= len(password.encode()) <= 72 or password != password.strip():
        sys.exit("Use 16–72 UTF-8 bytes without leading or trailing spaces.")
    if password != getpass.getpass("Repeat password: "):
        sys.exit("Passwords differ.")
    hashed = subprocess.check_output(
        ["docker", "run", "--rm", "-i", "caddy:2-alpine", "caddy", "hash-password",
         "--algorithm", "bcrypt"], input=password.encode(),
    ).decode().strip()
    if not re.fullmatch(r"\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}", hashed):
        sys.exit("Unexpected password hash format")
    os.umask(0o077)
    with open(".env", "x", encoding="utf-8") as settings:
        settings.write(f"PORTAL_HOST={host}\nDJANGO_SECRET_KEY={secrets.token_urlsafe(64)}\n")
        # Single quotes keep bcrypt dollar signs literal in Compose.
        settings.write(f"PORTAL_HASH='{hashed}'\n")
    print("Created .env. Import your history before the first docker compose up.")


if __name__ == "__main__":
    main()
