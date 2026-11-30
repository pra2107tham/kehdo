"""Grab real screenshots off the connected phone, tapping by on-screen text.

Taps are resolved through `uiautomator dump` instead of pixel coordinates, so
a layout tweak does not invalidate the commands and nobody has to read a
screenshot to find a button.

    python3 scripts/capture_screens.py shot 02-home
    python3 scripts/capture_screens.py tap "आगे बढ़िए"
    python3 scripts/capture_screens.py tap "आगे बढ़िए" 03-results   # tap, then shoot
    python3 scripts/capture_screens.py at 0.5 0.95 02-home         # tap by screen fraction
    python3 scripts/capture_screens.py ls                          # what is on screen

`tap`/`ls` need a still screen: uiautomator refuses to dump while anything is
animating, so on the voice screen (the orb never stops) use `at` instead.
"""

from __future__ import annotations

import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

OUT = Path("docs/screenshots")


def adb(*args: str, binary: bool = False):
    r = subprocess.run(["adb", *args], capture_output=True)
    if r.returncode:
        raise SystemExit(f"adb {' '.join(args)}: {r.stderr.decode()[:200]}")
    return r.stdout if binary else r.stdout.decode("utf-8", "replace")


def shot(name: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    p = OUT / f"{name}.png"
    p.write_bytes(adb("exec-out", "screencap", "-p", binary=True))
    print(f"saved {p} ({p.stat().st_size // 1024} KB)")


def nodes() -> list[ET.Element]:
    """Every node in the current view tree, retried — RN redraws mid-dump."""
    for _ in range(3):
        # uiautomator waits for an idle window and gives up on an animating one;
        # it says so on stdout and still exits 0, so the old file would be served.
        if "ERROR" in adb("shell", "uiautomator", "dump", "/sdcard/ui.xml"):
            time.sleep(0.6)
            continue
        xml = adb("shell", "cat", "/sdcard/ui.xml")
        i = xml.find("<?xml")
        if i >= 0:
            try:
                return list(ET.fromstring(xml[i:]).iter("node"))
            except ET.ParseError:
                pass
        time.sleep(0.6)
    raise SystemExit("could not read the view hierarchy — animating? use `at`")


def at(xf: float, yf: float) -> None:
    """Tap a fraction of the way across and down the screen."""
    w, h = (int(v) for v in re.findall(r"\d+", adb("shell", "wm", "size"))[-2:])
    x, y = round(w * xf), round(h * yf)
    adb("shell", "input", "tap", str(x), str(y))
    print(f"tapped ({x}, {y}) of {w}x{h}")


def centre(node: ET.Element) -> tuple[int, int]:
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", node.get("bounds", "0000")))
    return (x1 + x2) // 2, (y1 + y2) // 2


def tap(needle: str) -> None:
    for n in nodes():
        if needle in f"{n.get('text', '')} {n.get('content-desc', '')}":
            x, y = centre(n)
            adb("shell", "input", "tap", str(x), str(y))
            print(f"tapped {needle!r} at ({x}, {y})")
            return
    raise SystemExit(f"no element containing {needle!r}; run `ls` to see what is there")


def main() -> None:
    cmd = sys.argv[1] if len(sys.argv) > 1 else "ls"
    if cmd == "shot":
        shot(sys.argv[2])
    elif cmd == "at":
        at(float(sys.argv[2]), float(sys.argv[3]))
        if len(sys.argv) > 4:
            time.sleep(2.0)
            shot(sys.argv[4])
    elif cmd == "tap":
        tap(sys.argv[2])
        if len(sys.argv) > 3:
            time.sleep(2.0)
            shot(sys.argv[3])
    else:
        for n in nodes():
            t = n.get("text") or n.get("content-desc")
            if t:
                print(f"{centre(n)}  {t}")


if __name__ == "__main__":
    main()
