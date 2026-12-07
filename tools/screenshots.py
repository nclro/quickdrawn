#!/usr/bin/env python3
"""Take the screenshots of QuickDrawn, in French and in English, on the published example.

Firefox, without a window and with a profile of its own, opens the screen where a file is chosen,
then the example project (input/plan.quickdrawn), and shows each step in turn. It is driven by
Marionette, its remote control, which needs nothing installed besides Firefox.

For each language, the script writes in the output folder, as a page of 1400 × 900 px, in WebP
without loss (half the size of a PNG):
- open.<language>.webp, the screen where a file is chosen;
- <step>.<language>.webp for each step: framing, detection, lines, profiles, routes.

QuickDrawn must be served first, built as it is published:
    npm run build
    npx vite preview --port 5199 --strictPort

Usage:
    python3 tools/screenshots.py <folder>   (the folder is created if missing)
"""
import argparse
import base64
import io
import json
import socket
import subprocess
import tempfile
import time
from pathlib import Path

from PIL import Image

EXAMPLE_PROJECT = Path(__file__).resolve().parent.parent / 'input' / 'plan.quickdrawn'
LANGUAGES = ('fr', 'en')
STEPS = ('framing', 'detection', 'lines', 'profiles', 'routes')
PAGE_WIDTH, PAGE_HEIGHT = 1400, 900
# A step starts its work (the search of the detection, the reading of its points, the search of the
# panels) once its image is decoded, and draws the wall when it is done, but nothing on the page
# tells when the drawing ends: the script waits this long for the work to start, then for the
# drawing once the work is done.
DRAWING_SECONDS = 2
# While a step works, its status ends with an ellipsis: "Recherche des semblables… 83 %".
NOTHING_RUNNING = "![...document.querySelectorAll('[role=status]')].some((status) => status.textContent.includes('…'))"
CONNECTION_SECONDS = 30
WAITING_SECONDS = 60
# The key under which Marionette gives the id of an element found.
ELEMENT_KEY = 'element-6066-11e4-a52e-4f735466cecf'


class Marionette:
    """The commands of WebDriver, sent to Firefox as Marionette expects them: `<length>:<JSON>`."""

    def __init__(self, port: int):
        self.connection = self.connect(port)
        self.received = b''
        self.last_id = 0
        self.read_message()  # Firefox first says which protocol it speaks.

    @staticmethod
    def connect(port: int) -> socket.socket:
        deadline = time.monotonic() + CONNECTION_SECONDS
        while True:
            try:
                return socket.create_connection(('127.0.0.1', port))
            except ConnectionRefusedError:
                if time.monotonic() > deadline:
                    raise
                time.sleep(0.5)

    def read_message(self) -> list | dict:
        while b':' not in self.received:
            self.received += self.receive()
        length, rest = self.received.split(b':', 1)
        while len(rest) < int(length):
            rest += self.receive()
        self.received = rest[int(length):]
        return json.loads(rest[:int(length)])

    def receive(self) -> bytes:
        data = self.connection.recv(1 << 20)
        if not data:
            raise ConnectionError('Firefox closed the connection')
        return data

    def send(self, command: str, parameters: dict | None = None) -> dict:
        self.last_id += 1
        message = json.dumps([0, self.last_id, command, parameters or {}]).encode()
        self.connection.sendall(f'{len(message)}:'.encode() + message)
        while True:
            kind, message_id, error, result = self.read_message()
            if kind == 1 and message_id == self.last_id:
                if error:
                    raise RuntimeError(f'{command}: {error}')
                return result

    def click(self, selector: str) -> None:
        self.send('WebDriver:ElementClick', {'id': self.find(selector)})

    def find(self, selector: str) -> str:
        return self.send('WebDriver:FindElement', {'using': 'css selector', 'value': selector})['value'][ELEMENT_KEY]

    def evaluate(self, expression: str):
        """The value of the JavaScript expression on the page."""
        return self.send('WebDriver:ExecuteScript', {'script': f'return {expression};', 'args': []})['value']

    def wait_until(self, condition: str) -> None:
        """Waits until the JavaScript expression `condition` is true on the page."""
        deadline = time.monotonic() + WAITING_SECONDS
        while not self.evaluate(condition):
            if time.monotonic() > deadline:
                raise TimeoutError(f'still false: {condition}')
            time.sleep(0.3)

    def size_page(self, width: int, height: int) -> None:
        """The window is made larger than the page by its bars, even without a window shown."""
        self.send('WebDriver:SetWindowRect', {'width': width, 'height': height})
        bars_width, bars_height = self.evaluate('[outerWidth - innerWidth, outerHeight - innerHeight]')
        self.send('WebDriver:SetWindowRect', {'width': width + bars_width, 'height': height + bars_height})

    def screenshot(self, path: Path) -> None:
        png = base64.b64decode(self.send('WebDriver:TakeScreenshot', {'full': False, 'hash': False})['value'])
        Image.open(io.BytesIO(png)).save(path, 'WEBP', lossless=True, method=6)
        print(path)


def free_port() -> int:
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', 0))
        return probe.getsockname()[1]


def take_screenshots(url: str, language: str, folder: Path) -> None:
    """In a new profile each time: the projects kept by the browser would show on the first screen."""
    port = free_port()
    with tempfile.TemporaryDirectory() as profile:
        (Path(profile) / 'user.js').write_text(f'user_pref("marionette.port", {port});\n', encoding='utf-8')
        firefox = subprocess.Popen(
            ['firefox', '--headless', '--marionette', '--new-instance', '--profile', profile, 'about:blank'],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        try:
            show_each_screen(Marionette(port), url, language, folder)
        finally:
            firefox.terminate()
            firefox.wait()


def show_each_screen(browser: Marionette, url: str, language: str, folder: Path) -> None:
    browser.send('WebDriver:NewSession', {'capabilities': {}})
    browser.size_page(PAGE_WIDTH, PAGE_HEIGHT)
    browser.send('WebDriver:Navigate', {'url': url})
    browser.wait_until("document.querySelector('input[type=file]') !== null")
    browser.click(f'nav button[lang={language}]')
    browser.screenshot(folder / f'open.{language}.webp')

    browser.send('WebDriver:ElementSendKeys', {'id': browser.find('input[type=file]'), 'text': str(EXAMPLE_PROJECT)})
    browser.wait_until(f"document.querySelectorAll('nav.steps button').length === {len(STEPS)}")
    for position, step in enumerate(STEPS, start=1):
        browser.click(f'nav.steps button:nth-child({position})')
        time.sleep(DRAWING_SECONDS)
        browser.wait_until(NOTHING_RUNNING)
        time.sleep(DRAWING_SECONDS)
        browser.screenshot(folder / f'{step}.{language}.webp')
    browser.send('WebDriver:DeleteSession')


def main() -> None:
    parser = argparse.ArgumentParser(description='Take the screenshots of QuickDrawn, in French and in English.')
    parser.add_argument('folder', type=Path, help='where to write the screenshots')
    parser.add_argument('--url', default='http://localhost:5199/', help='where QuickDrawn is served')
    args = parser.parse_args()
    args.folder.mkdir(parents=True, exist_ok=True)
    for language in LANGUAGES:
        take_screenshots(args.url, language, args.folder)


if __name__ == '__main__':
    main()
