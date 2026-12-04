"""Local native browser regression. Dependencies: selenium, pypdf[image]."""

import argparse
import base64
import hashlib
import io
import json
import os
import re
import shutil
import sys
import threading
import time
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


def require(condition, message):
    if not condition:
        raise AssertionError(message)


class LocalFiles(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Content-Security-Policy", "; ".join([
            "default-src 'self'", "connect-src 'self' blob: data:",
            "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob:", "font-src 'self' data:",
            "frame-src 'self' blob:", "object-src 'none'", "form-action 'none'",
            "base-uri 'self'", "frame-ancestors 'none'",
        ]))
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


@contextmanager
def serve(root):
    # Only an isolated public bundle with both cloud configurations explicitly empty is accepted.
    require((root / "index.html").is_file(), "Missing release index.html")
    config = re.sub(r"\s+", "", (root / "config.js").read_text(encoding="utf-8-sig"))
    expected = {"window.CONCRETE_PHOTO_CONFIG={}", "window.HANJUNG_CONFIG={}"}
    require(set(config.rstrip(";").split(";")) == expected, "Provide the two empty local fixture configurations")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalFiles, directory=str(root)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}/"
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


def open_browser(args):
    from selenium import webdriver
    if args.browser == "firefox":
        from selenium.webdriver.firefox.service import Service
        binary = shutil.which("geckodriver")
        require(binary, "geckodriver must be installed on PATH")
        options = webdriver.FirefoxOptions()
        options.add_argument("-headless")
        if os.getenv("FIREFOX_BINARY"):
            options.binary_location = os.environ["FIREFOX_BINARY"]
        return webdriver.Firefox(service=Service(binary), options=options)
    from selenium.webdriver.safari.service import Service
    options = webdriver.SafariOptions()
    if args.browser == "ios-safari":
        require(args.udid, "Provide the booted iPhone simulator UDID")
        options.set_capability("platformName", "ios")
        options.set_capability("safari:useSimulator", True)
        options.set_capability("safari:deviceUDID", args.udid)
    return webdriver.Safari(service=Service("/usr/bin/safaridriver"), options=options)


def check_browser(args, driver):
    c = driver.capabilities
    name = c["browserName"].lower()
    platform = c["platformName"].lower()
    if args.browser == "ios-safari":
        require(name == "safari" and platform == "ios" and c.get("safari:useSimulator") is True,
                "Expected a mobile Safari simulator session")
        require(str(c.get("safari:deviceUDID", "")).lower() == args.udid.lower(), "Simulator UDID mismatch")
        require("iphone" in str(c.get("safari:deviceName", "")).lower(), "Expected an iPhone simulator")
    elif args.browser == "safari":
        require(name == "safari" and platform in {"mac", "macos", "mac os x"}, "Expected macOS Safari")
    else:
        require(name == "firefox" and platform == "linux", "Expected Linux Firefox")
    driver.set_page_load_timeout(60)
    driver.set_script_timeout(45)
    if args.browser != "ios-safari":
        driver.set_window_size(1152, 850)
    return {k: c[k] for k in ("browserName", "browserVersion", "platformName", "safari:deviceName",
                               "safari:platformVersion", "safari:useSimulator") if k in c}


READY = """return document.documentElement.dataset.season === 'hanjung' &&
  document.querySelector('.layout') && !document.querySelector('.layout').inert &&
  document.querySelectorAll('#dayGrid [data-day-card]').length === 3 &&
  !document.querySelector('#winter-season-open').disabled"""
VIEWPORT = """return {width: innerWidth, height: innerHeight, scale: devicePixelRatio,
  visibleWidth: visualViewport?.width || innerWidth,
  pageWidth: document.documentElement.scrollWidth}"""
DB_READ = """
const [id, done] = arguments;
const open = indexedDB.open('hanjung-field-boards');
open.onerror = () => done(null);
open.onsuccess = () => {
  const db = open.result, req = db.transaction('boards').objectStore('boards').get(id);
  req.onsuccess = () => {
    const board = req.result;
    done(board ? {part: board.part, photos: board.photos.map(p => p?.blob ? {
      id: p.id, type: p.blob.type, size: p.blob.size ?? p.blob.bytes?.byteLength
    } : null), revision: board.revision} : null);
    db.close();
  };
  req.onerror = () => { db.close(); done(null); };
};
"""

# Intercept just the upcoming file chooser. The application creates its real input,
# receives a normal change event and handles two distinct, generated PNG files.
ARM_PICKER = """
const png = (width, color) => {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = 24;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = color; ctx.fillRect(0, 0, width, 24);
  const bytes = Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]), c => c.charCodeAt(0));
  return new File([bytes], 'qa-' + width + '.png', {type:'image/png'});
};
const files = new DataTransfer();
files.items.add(png(38, '#f40008')); files.items.add(png(39, '#05ea0b'));
const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'click');
const original = HTMLInputElement.prototype.click;
HTMLInputElement.prototype.click = function(...args) {
  if (this.type !== 'file' || !this.multiple) return original.apply(this,args);
  if (descriptor) Object.defineProperty(HTMLInputElement.prototype, 'click', descriptor);
  else delete HTMLInputElement.prototype.click;
  this.files = files.files;
  this.dispatchEvent(new Event('change',{bubbles:true}));
};
"""

# Preserve actual blob generation and the request to download. Prevent the synthetic
# test from opening an OS download sheet, which WebDriver cannot inspect on iOS.
ARM_PDF = """
const original = URL.createObjectURL;
window.__qaPdf = {};
URL.createObjectURL = function(blob) {
  const url = original.call(this, blob);
  if (blob.type === 'application/pdf') {
    window.__qaPdf = {blob, url, requested:false};
    URL.createObjectURL = original;
  }
  return url;
};
document.addEventListener('click', function onDownload(event) {
  const a = event.target.closest('a[download]');
  if (a && a.href === window.__qaPdf.url) {
    window.__qaPdf.requested = true;
    event.preventDefault();
    document.removeEventListener('click', onDownload, true);
  }
}, true);
"""


def validate_pdf(data):
    from pypdf import PdfReader
    require(data.startswith(b"%PDF-"), "Missing PDF header")
    pages = PdfReader(io.BytesIO(data)).pages
    require(len(pages) == 2, f"Expected two PDF pages, found {len(pages)}")
    for page in pages:
        require(590 < float(page.mediabox.width) < 600 and 835 < float(page.mediabox.height) < 850,
                "Expected portrait A4 pages")
        require(len(page.images) >= 1, "Missing rendered page image")
    sheet = pages[0].images[0].image.convert("RGB").resize((120, 168))
    for day, channel in enumerate([0, 1]):
        half = sheet.crop((0, day * 84, 120, (day + 1) * 84))
        pixels = sum(1 for rgb in half.getdata() if rgb[channel] - max(rgb[:channel] + rgb[channel + 1:]) > 90)
        require(pixels > 100, f"Assigned synthetic photo missing in day {day + 1} PDF area")
    return {"pages": 2, "format": "A4", "dayPhotoColors": ["red", "green"], "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest(), "nativeDownloadTested": False}


def exercise(driver, origin, stage, browser):
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait
    wait = WebDriverWait(driver, 45, poll_frequency=0.25)
    js = driver.execute_script

    def click(selector):
        wait.until(lambda d: (e := d.find_element(By.CSS_SELECTOR, selector)) and e.is_displayed() and
                   e.is_enabled() and e).click()

    def basic():
        driver.get(origin + "?mode=hanjung")
        wait.until(lambda _: js(READY))
        size = js(VIEWPORT)
        require(size["width"] > 0 and size["height"] > 0 and size["pageWidth"] <= size["width"] + 1,
                f"Horizontal page overflow: {size}")
        return size

    stage("basic_screen", basic)
    if browser != "ios-safari":
        def resize():
            original = driver.get_window_size()
            try:
                driver.set_window_size(390, original["height"])
                driver.execute_async_script("const done=arguments[0]; requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))")
                narrow = js(VIEWPORT)
                require(narrow["pageWidth"] <= narrow["width"] + 1, f"Horizontal overflow after narrowing: {narrow}")
            finally:
                driver.set_window_size(original["width"], original["height"])
            driver.execute_async_script("const done=arguments[0]; requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))")
            restored = js(VIEWPORT)
            require(restored["width"] > narrow["width"], f"Expected two different actual widths: {narrow}, {restored}")
            require(restored["pageWidth"] <= restored["width"] + 1, f"Horizontal overflow after widening: {restored}")
            return {"requestedNarrowWindow": 390, "narrow": narrow, "restored": restored}

        stage("desktop_resize", resize)
    title = "QA native"

    def create():
        click("#newBoardButton")
        bid = wait.until(lambda d: parse_qs(urlsplit(d.current_url).query).get("winterBoard", [None])[0])
        field = driver.find_element(By.ID, "pourPartInput")
        field.clear()
        field.send_keys(title)
        wait.until(lambda d: (d.execute_async_script(DB_READ, bid) or {}).get("part") == title)
        return bid

    board = stage("new_board", create, report_value=False)

    def assign():
        js(ARM_PICKER)
        click('#winter-photo-1 button[data-action="choose"]')
        click("dialog[open] [data-winter-photo-fill]")
        assignment = js("return Array.from(document.querySelectorAll('dialog[open] [data-winter-photo-day]'), e=>e.value)")
        require(assignment == ["1", "2"], "Unexpected photo assignments")
        click("dialog[open] [data-winter-photo-confirm]")

        def commit(d):
            error = js("return document.querySelector('dialog[open] [data-winter-photo-error]')?.textContent.trim()")
            require(not error, f"Photo review reported: {error}")
            if js("return Boolean(document.querySelector('dialog[open][data-winter-photo-review]'))"):
                return False
            data = d.execute_async_script(DB_READ, board)
            return data if data and len(data["photos"]) >= 2 and all(data["photos"][:2]) else False

        stored = wait.until(commit)
        require(all(p["size"] > 0 and p["type"] == "image/jpeg" for p in stored["photos"][:2]),
                "Stored JPEG content missing")
        ids = [p["id"] for p in stored["photos"][:2]]
        require(all(ids) and len(set(ids)) == 2, "Missing distinct photo IDs")
        return stored

    saved = stage("assign_two_pngs", assign, report_value=False)
    revised_title = "QA edited"

    def edit_title():
        field = driver.find_element(By.ID, "pourPartInput")
        field.clear()
        field.send_keys(revised_title)
        updated = wait.until(lambda d: (row := d.execute_async_script(DB_READ, board)) and
                             row["part"] == revised_title and row["revision"] > saved["revision"] and row)
        require(updated["photos"] == saved["photos"], "Editing the title changed a photo ID, type or size")
        return {"storedRevisionAdvanced": True, "photoIdsPreserved": True,
                "photos": [{"type": p["type"], "bytes": p["size"]} for p in updated["photos"][:2]]}

    stage("edit_title_preserves_photos", edit_title)

    def reopen():
        driver.refresh()
        wait.until(lambda _: js(READY))
        require(parse_qs(urlsplit(driver.current_url).query).get("winterBoard") == [board], "Changed board after refresh")
        wait.until(lambda _: js("return document.querySelector('#pourPartInput').value") == revised_title)
        after = driver.execute_async_script(DB_READ, board)
        require(after and after["part"] == revised_title and after["photos"] == saved["photos"],
                "Edited title or photo metadata changed after refresh")
        sizes = []
        for day, width in [(1, 38), (2, 39)]:
            click(f'[data-summary-day="{day}"]')
            selector = f"#winter-photo-{day} .photo-preview img"
            size = wait.until(lambda _: (s := js("const i=document.querySelector(arguments[0]);"
                "return i?.naturalWidth ? [i.naturalWidth,i.naturalHeight] : null", selector)) and s)
            require(size == [width, 24], "Decoded photo order or dimensions changed")
            sizes.append(size)
        return {"photos": sizes, "sameSession": True}

    stage("reopen_saved_board", reopen)

    def pdf():
        js(ARM_PDF)
        click("#printButton")
        wait.until(lambda _: js("return window.__qaPdf.requested === true"))
        encoded = driver.execute_async_script("""
          const done = arguments[0], r = new FileReader();
          r.onload = () => done(r.result.split(',')[1]); r.onerror = () => done(null);
          r.readAsDataURL(window.__qaPdf.blob);
        """)
        require(encoded, "Could not read the generated PDF blob")
        return validate_pdf(base64.b64decode(encoded, validate=True))

    stage("generated_pdf", pdf)

    def summer():
        driver.get(origin + "?mode=seojung")
        wait.until(lambda _: js("""return document.documentElement.dataset.season === 'seojung' &&
          document.querySelector('.layout') && !document.querySelector('.layout').inert &&
          document.querySelectorAll('#dayGrid [data-day-card]').length === 5"""))
        size = js(VIEWPORT)
        require(size["pageWidth"] <= size["width"] + 1, f"Horizontal summer page overflow: {size}")
        return {"days": 5, "viewport": size}

    stage("summer_default_five_days", summer)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", required=True, choices=["firefox", "safari", "ios-safari"])
    parser.add_argument("--root", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--udid", default=os.getenv("SIMULATOR_UDID", ""))
    args = parser.parse_args()
    result = {"target": args.browser, "status": "running", "stages": {}}
    args.output.parent.mkdir(parents=True, exist_ok=True)

    def save():
        args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    def stage(name, run, report_value=True):
        start = time.monotonic()
        record = result["stages"][name] = {"status": "running"}
        save()
        try:
            data = run()
            record["status"] = "passed"
            if report_value and data is not None:
                record["details"] = data
            return data
        except Exception as error:
            record.update(status="failed", error=type(error).__name__,
                          message=str(error).split("Stacktrace:")[0].strip()[:600])
            raise
        finally:
            record["elapsedSeconds"] = round(time.monotonic() - start, 2)
            save()

    driver = None
    try:
        with serve(args.root.resolve(strict=True)) as origin:
            driver = stage("start_browser", lambda: open_browser(args), report_value=False)
            stage("platform", lambda: check_browser(args, driver))
            exercise(driver, origin, stage, args.browser)
        result["status"] = "passed"
    except Exception as error:
        result.update(status="failed", error=type(error).__name__,
                      message=str(error).split("Stacktrace:")[0].strip()[:600])
    finally:
        save()
        if driver:
            try:
                driver.quit()
            except Exception as error:
                result["cleanupError"] = type(error).__name__
                save()
    print(json.dumps(result, ensure_ascii=False))
    return int(result["status"] != "passed")


if __name__ == "__main__":
    sys.exit(main())
