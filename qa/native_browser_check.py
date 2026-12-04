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
import traceback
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
EDITOR_SNAPSHOT = """return {ready: document.readyState, season: document.documentElement.dataset.season,
  boardInAddress: new URL(location.href).searchParams.has("winterBoard"),
  title: document.querySelector("#pourPartInput")?.value, inert: !!document.querySelector(".layout")?.inert,
  selectedDay: document.querySelector("[data-summary-day][aria-pressed=true]")?.dataset.summaryDay,
  slots: [...document.querySelectorAll("#dayGrid [data-day-card]")].map(e => [e.id, e.querySelector("img")?.naturalWidth ?? 0]),
  status: document.querySelector("#status")?.textContent};"""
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

CANVAS_PROBE = r"""
(async () => {
  const result = { webdriver: navigator.webdriver === true, secureContext: isSecureContext, tests: {} };
  const fixture = 'iVBORw0KGgoAAAANSUhEUgAAACYAAAAYCAIAAAAZLxgkAAAAPUlEQVR4nO3NMQEAMBDCQMr0/rVWQBUw5pdyApJzNdrl5Z+6xJhLJ11CTIWzLiGmwlmXEFPhrEuIqbA+Xz6qAQEsVtS4LgAAAABJRU5ErkJggg==';
  let denied = false;
  const errorName = e => e?.name || 'Error';
  async function step(name, fn) {
    if (denied) return;
    try {
      result.tests[name] = await fn();
    } catch (e) {
      const en = errorName(e);
      result.tests[name] = { error: en, message: String(e?.message || '').slice(0, 120) };
      if (['SecurityError', 'NotAllowedError', 'PermissionDeniedError'].includes(en) ||
          /permission denied|access denied|not permitted|not allowed|blocked by (?:a )?(?:permission|security|privacy)/i.test(String(e?.message || ''))) {
        denied = true;
        result.deniedAt = name;
      }
    }
  }
  function bounded(promise, ms = 3000) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Observation timed out')), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }
  function inspect(prefix, bytes, size, type) {
    const png = [137,80,78,71,13,10,26,10].every((b,i) => bytes[i] === b);
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    return { size, type, signature: png ? 'png' : jpeg ? 'jpeg' : 'other', prefix };
  }
  async function inspectBlob(blob) {
    if (!blob) return { empty: true };
    const bytes = new Uint8Array(await bounded(blob.slice(0, 8).arrayBuffer()));
    return inspect('blob', bytes, blob.size, blob.type);
  }
  function inspectURL(value) {
    const comma = value.indexOf(',');
    const header = comma < 0 ? value : value.slice(0, comma);
    const body = comma < 0 ? '' : value.slice(comma + 1);
    if (!body || !/;base64$/i.test(header)) return { header: header.slice(0, 40), size: 0 };
    const first = Uint8Array.from(atob(body.slice(0, 12)), c => c.charCodeAt(0));
    const pad = (body.match(/=+$/) || [''])[0].length;
    return inspect('data-url', first, body.length / 4 * 3 - pad, header.slice(5,-7));
  }
  function paint(ctx) {
    ctx.fillStyle = '#f40008';
    ctx.fillRect(0, 0, 4, 4);
  }
  async function inspectPixel(label, ctx) {
    await step(label, () => {
      const rgba = Array.from(ctx.getImageData(1, 1, 1, 1).data);
      return { rgba, isSolidRed: rgba.join(',') === '244,0,8,255' };
    });
  }
  for (const hint of [false, true]) {
    if (denied) break;
    const key = hint ? 'readFrequently' : 'default';
    const c = document.createElement('canvas');
    c.width = c.height = 4;
    let ctx;
    await step(key + '.context', () => {
      ctx = hint ? c.getContext('2d', {willReadFrequently: true}) : c.getContext('2d');
      if (ctx) paint(ctx);
      return { present: !!ctx, reportedHint: ctx?.getContextAttributes?.().willReadFrequently ?? null };
    });
    if (!ctx) continue;
    await inspectPixel(key + '.solidPixel', ctx);
    for (const mime of ['image/png', 'image/jpeg']) {
      await step(key + '.' + mime + '.toBlob', async () => typeof c.toBlob === 'function'
        ? inspectBlob(await bounded(new Promise(resolve => c.toBlob(resolve, mime, 0.7))))
        : { available: false });
      await step(key + '.' + mime + '.toDataURL', () => typeof c.toDataURL === 'function'
        ? inspectURL(c.toDataURL(mime, 0.7)) : { available: false });
    }
  }
  await step('fixture.image', async () => {
    const bytes = Uint8Array.from(atob(fixture), ch => ch.charCodeAt(0));
    const url = URL.createObjectURL(new File([bytes], 'qa-red.png', {type:'image/png'}));
    try {
      const img = new Image();
      await bounded(new Promise((resolve, reject) => {
        img.onload = resolve; img.onerror = () => reject(new Error('Fixture image failed to load')); img.src = url;
      }));
      return { width: img.naturalWidth, height: img.naturalHeight, fileBytes: bytes.length };
    } finally { URL.revokeObjectURL(url); }
  });
  if (!denied && typeof OffscreenCanvas !== 'undefined') {
    let c, ctx;
    await step('offscreen.context', () => {
      c = new OffscreenCanvas(4,4); ctx = c.getContext('2d');
      if (ctx) paint(ctx);
      return { present: !!ctx, convertToBlob: typeof c.convertToBlob === 'function' };
    });
    if (ctx && !denied) {
      await inspectPixel('offscreen.solidPixel', ctx);
      if (typeof c.convertToBlob === 'function') {
        for (const type of ['image/png','image/jpeg']) {
          await step('offscreen.' + type, async () => inspectBlob(await bounded(c.convertToBlob({type,quality:0.7}))));
        }
      }
    }
  }
  result.offscreenAvailable = typeof OffscreenCanvas !== 'undefined';
  return result;
})()
"""

# DOM attributes bridge Safari's WebDriver and application JavaScript worlds.
ARM_PICKER = """
const root = document.documentElement;
const trace = {fixtureFiles: 0, chooseClick: false, pickerClick: false, assignedFiles: 0,
  inputSeen: false, changeSeen: false, changeFiles: 0, fillClick: false, confirmClick: false,
  pickerError: false, pageErrors: 0};
const report = () => { root.dataset.nativeQaPhotos = JSON.stringify(trace); };
window.addEventListener('error', () => { trace.pageErrors++; report(); });
const png = (width, encoded) => new File([Uint8Array.from(atob(encoded), c => c.charCodeAt(0))],
  'qa-' + width + '.png', {type:'image/png'});
const files = new DataTransfer();
files.items.add(png(38, 'iVBORw0KGgoAAAANSUhEUgAAACYAAAAYCAIAAAAZLxgkAAAAPUlEQVR4nO3NMQEAMBDCQMr0/rVWQBUw5pdyApJzNdrl5Z+6xJhLJ11CTIWzLiGmwlmXEFPhrEuIqbA+Xz6qAQEsVtS4LgAAAABJRU5ErkJggg=='));
files.items.add(png(39, 'iVBORw0KGgoAAAANSUhEUgAAACcAAAAYCAIAAAD27XMaAAAAPklEQVR4nO3NsREAIAwDseA7KvZfkikYIG4/DdYCWvueGqf5srLyNHB0WWnCBycrTfjgZKUJH5ysNOFDfb4+4NsBKimE6dkAAAAASUVORK5CYII='));
const metadata = f => ({size:f.size,type:f.type,blob:f instanceof Blob});
trace.createdFiles = Array.from(files.files, metadata);
trace.fixtureFiles = files.files.length; report();
document.addEventListener('click', event => {
  const target = event.target;
  if (target.closest?.('#winter-photo-1 button[data-action="choose"]')) trace.chooseClick = true;
  if (target.closest?.('[data-winter-photo-fill]')) trace.fillClick = true;
  if (target.closest?.('[data-winter-photo-confirm]')) trace.confirmClick = true;
  report();
  if (!target.matches?.('input[type=file][multiple]') || trace.pickerClick) return;
  event.preventDefault();
  trace.pickerClick = true; report();
  setTimeout(() => {
    try {
      target.files = files.files;
      trace.assignedFiles = target.files.length; trace.assignedMeta = Array.from(target.files, metadata); report();
      target.dispatchEvent(new Event('input', {bubbles:true}));
      target.dispatchEvent(new Event('change', {bubbles:true}));
    } catch { trace.pickerError = true; report(); }
  }, 0);
}, true);
for (const name of ['input', 'change']) document.addEventListener(name, event => {
  if (!event.target.matches?.('input[type=file][multiple]')) return;
  if (name === 'input') trace.inputSeen = true;
  else { trace.changeSeen = true; trace.changeFiles = event.target.files.length; }
  report();
}, true);
"""

# Observe the application's actual PDF download link across isolated worlds.
ARM_PDF = r"""
const bridge = document.createElement('textarea');
bridge.id = 'native-qa-pdf'; bridge.hidden = true; document.body.append(bridge);
document.addEventListener('click', function onDownload(event) {
  const a = event.target.closest?.('a[download]');
  if (!a || !a.href.startsWith('blob:' + location.origin + '/') || !/\.pdf$/i.test(a.download)) return;
  event.preventDefault();
  document.removeEventListener('click', onDownload, true);
  bridge.dataset.requested = 'true';
  fetch(a.href).then(response => response.blob()).then(blob => {
    if (blob.type !== 'application/pdf') throw new Error();
    const reader = new FileReader();
    reader.onload = () => { bridge.value = reader.result.split(',')[1]; bridge.dataset.ready = 'true'; };
    reader.onerror = () => { bridge.dataset.error = 'true'; };
    reader.readAsDataURL(blob);
  }).catch(() => { bridge.dataset.error = 'true'; });
}, true);
"""

PHOTO_STATUS = """
const d = document.querySelector('dialog[data-winter-photo-review]');
const choose = document.querySelector('#winter-photo-1 button[data-action="choose"]');
const r = choose?.getBoundingClientRect();
return {...JSON.parse(document.documentElement.dataset.nativeQaPhotos || '{}'),
  choosePresent: !!choose, chooseRendered: !!r?.width && !!r?.height,
  chooseInViewport: !!r && r.bottom > 0 && r.top < innerHeight,
  chooseEnabled: !!choose && !choose.disabled, editorLocked: !!document.querySelector('.layout')?.inert,
  reviewOpen: !!d?.open, rows: d?.querySelectorAll('[data-winter-photo-day]').length || 0,
  assignedRows: d ? [...d.querySelectorAll('[data-winter-photo-day]')].filter(s=>+s.value>0).length : 0,
  readyImages: d ? [...d.querySelectorAll('img')].filter(i=>i.naturalWidth>0).length : 0,
  rowIssues: d ? Array.from(d.querySelectorAll('li small'), e=>e.textContent) : [],
  dayOptions: d ? Array.from(d.querySelectorAll('[data-winter-photo-day]'), e=>({value:e.value, slots:Array.from(e.options,o=>o.value)})) : [],
  fillEnabled: !!d && !d.querySelector('[data-winter-photo-fill]')?.disabled,
  confirmEnabled: !!d && !d.querySelector('[data-winter-photo-confirm]')?.disabled,
  reviewError: !!d?.querySelector('[data-winter-photo-error]')?.textContent.trim(),
  reviewMessage: d?.querySelector('[data-winter-photo-error]')?.textContent.trim().slice(0,300),
  statusMessage: document.querySelector('#status')?.textContent?.trim().slice(0,160),
  statusError: document.querySelector('#status')?.dataset.error === 'true'};
"""
PHOTO_DB_STATUS = """
const [id, done] = arguments; let finished = false;
function finish(info) { if (!finished) { finished = true; done(info); } }
setTimeout(() => finish({dbResponded: false}), 1500);
const req = indexedDB.open('hanjung-field-boards');
req.onerror = () => finish({dbResponded:true, dbError:true});
req.onsuccess = () => {
  const db = req.result, read = db.transaction('boards').objectStore('boards').get(id);
  read.onsuccess = () => { const b=read.result; db.close(); finish({dbResponded:true,
    boardFound:!!b, storedPhotoCount:b?.photos?.filter(p=>p?.blob).length || 0}); };
  read.onerror = () => { db.close(); finish({dbResponded:true, dbError:true}); };
};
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

    def in_page(source):
        js("""const script=document.createElement('script');
           script.textContent='(() => {\\n' + arguments[0] + '\\n})();';
           document.head.append(script); script.remove();""", source)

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
        def arm():
            in_page(ARM_PICKER)
            require(js(PHOTO_STATUS).get("fixtureFiles") == 2, "Fixture did not prepare two PNGs")

        def review():
            def ready(d):
                trace = js(PHOTO_STATUS)
                require(not trace.get("pickerError"), "File assignment failed in the fixture")
                return trace if trace.get("reviewOpen") and trace.get("rows") == 2 else False
            trace = wait.until(ready)
            require(trace.get("changeSeen") and trace.get("changeFiles") == 2,
                    "File change did not deliver two PNGs")
            return trace

        def fill():
            click("dialog[open] [data-winter-photo-fill]")
            values = js("return Array.from(document.querySelectorAll('dialog[open] [data-winter-photo-day]'), e=>e.value)")
            require(values == ["1", "2"], "Unexpected photo assignments")

        def commit(d):
            error = js("return document.querySelector('dialog[open] [data-winter-photo-error]')?.textContent.trim()")
            require(not error, "Photo review: " + str(error))
            if js("return Boolean(document.querySelector('dialog[open][data-winter-photo-review]'))"):
                return False
            data = d.execute_async_script(DB_READ, board)
            return data if data and len(data["photos"]) >= 2 and all(data["photos"][:2]) else False

        def diagnostics():
            snapshot = {}
            try:
                snapshot.update(js(PHOTO_STATUS))
                snapshot["canvas"] = driver.execute_async_script(
                    "const done=arguments[0];\n"+CANVAS_PROBE+"\n.then(done,e=>done({error:String(e)}))")
            except Exception:
                snapshot["uiProbeUnavailable"] = True
            try:
                snapshot.update(driver.execute_async_script(PHOTO_DB_STATUS, board))
            except Exception:
                snapshot["dbProbeUnavailable"] = True
            return snapshot

        try:
            stage("photo_fixture_armed", arm)
            stage("photo_choose_click", lambda: click('#winter-photo-1 button[data-action="choose"]'))
            stage("photo_review_open", review)
            stage("photo_fill_days", fill)
            stage("photo_confirm_click", lambda: click("dialog[open] [data-winter-photo-confirm]"))
            stored = stage("photo_commit", lambda: wait.until(commit), report_value=False)
        except Exception:
            stage("photo_failure_state", diagnostics)
            raise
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
        wait.until(lambda _: js(READY), "Winter editor did not become ready after refresh")
        require(parse_qs(urlsplit(driver.current_url).query).get("winterBoard") == [board], "Changed board after refresh")
        wait.until(lambda _: js("return document.querySelector('#pourPartInput').value") == revised_title, "Edited title missing after refresh")
        after = driver.execute_async_script(DB_READ, board)
        require(after and after["part"] == revised_title and after["photos"] == saved["photos"],
                "Edited title or photo metadata changed after refresh")
        sizes = []
        for day, width in [(1, 38), (2, 39)]:
            click(f'[data-summary-day="{day}"]')
            selector = f"#winter-photo-{day} .photo-preview img"
            size = wait.until(lambda _: (s := js("const i=document.querySelector(arguments[0]);"
                "return i?.naturalWidth ? [i.naturalWidth,i.naturalHeight] : null", selector)) and s, f"Day {day} image did not decode after refresh")
            require(size == [width, 24], "Decoded photo order or dimensions changed")
            sizes.append(size)
        return {"photos": sizes, "sameSession": True}

    stage("reopen_saved_board", reopen)

    def pdf():
        in_page(ARM_PDF)
        require(js("return !!document.querySelector('#native-qa-pdf')"), "PDF observation script unavailable")
        click("#printButton")
        def captured(d):
            flags = js("return {...document.querySelector('#native-qa-pdf').dataset}")
            require(flags.get("error") != "true", "Could not read the PDF from its generated blob URL")
            return flags.get("requested") == "true" and flags.get("ready") == "true"
        wait.until(captured)
        encoded = js("const e=document.querySelector('#native-qa-pdf'); const v=e.value; e.remove(); return v")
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
        print(f"[start] {name}", flush=True)
        try:
            data = run()
            record["status"] = "passed"
            if report_value and data is not None:
                record["details"] = data
            return data
        except Exception as error:
            traceback.print_exc()
            if driver is not None and name in {"new_board", "reopen_saved_board"}:
                try:
                    print("Editor snapshot:", driver.execute_script(EDITOR_SNAPSHOT), flush=True)
                except Exception as snapshot_error:
                    print("Editor snapshot unavailable:", type(snapshot_error).__name__, flush=True)
            record.update(status="failed", error=type(error).__name__,
                          message=str(error).split("Stacktrace:")[0].strip()[:600])
            raise
        finally:
            record["elapsedSeconds"] = round(time.monotonic() - start, 2)
            save()
            print(f"[{record['status']}] {name} {record['elapsedSeconds']}s", flush=True)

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
