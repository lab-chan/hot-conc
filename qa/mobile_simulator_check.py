"""Drive the public photo app in mobile Safari or Chrome, within a disposable simulator."""
import argparse
import hashlib
import io
import json
import re
import subprocess
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from native_browser_check import CANVAS_PROBE, ARM_PICKER, ARM_PDF, DB_READ, READY, LocalFiles, validate_pdf


URL_GUARD = r"""
(() => {
  const mode=__FAULT__;
  if (!sessionStorage.getItem('qa-reopen') || !location.search.includes('mode=hanjung')) return;
  const originalCreate=URL.createObjectURL.bind(URL), originalRevoke=URL.revokeObjectURL.bind(URL);
  let targetBlob, clicks=0;
  const issued=[], made=new Map(), released=[], injected=[], problems=[], errors=[], assigned=[];
  const lookup=u=>issued.indexOf(u)+1;
  URL.createObjectURL=b=>{
    const u=originalCreate(b);
    if(b instanceof Blob && b.type==='image/jpeg' && b.size===803)made.set(u,b);
    return u;
  };
  URL.revokeObjectURL=u=>{const n=lookup(u);if(n)released.push(n);return originalRevoke(u);};
  document.addEventListener('click',()=>{clicks++},true);
  document.addEventListener('error',e=>{
    if(e.target instanceof HTMLImageElement){const serial=lookup(e.target.currentSrc||e.target.getAttribute('src'));
      if(serial)errors.push({serial,clicks,main:e.target.closest('.photo-preview')!==null});}
  },true);
  const nativeSrc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
  Object.defineProperty(HTMLImageElement.prototype,'src',{...nativeSrc,set(value){
    const b=made.get(value), day1=this.alt.startsWith('1일차'),thumb=this.classList.contains('day-thumbnail-img');
    if(b && day1 && !targetBlob)targetBlob=b;
    if(b && b===targetBlob && (day1||thumb)){
      let serial=lookup(value);
      if(!serial){
        issued.push(value);serial=issued.length;
        if(mode==='always'||(mode==='once'&&serial===1)){originalRevoke(value);injected.push(serial);}
        if(serial>7){problems.push('excessive target editor allocations');throw Error('QA retry guard reached');}
      }
      assigned.push({serial,day1,thumb});
    }
    return nativeSrc.set.call(this,value);
  }});
  window.qaUrlState=()=>{
    const main=document.querySelector('#winter-photo-1 .photo-preview img'), thumb=document.querySelector('[data-summary-day="1"] img');
    const get=node=>({serial:lookup(node?.currentSrc||node?.getAttribute('src')),w:node?.naturalWidth||0,h:node?.naturalHeight||0,visible:node?getComputedStyle(node).visibility==='visible':false});
    return {mode,count:issued.length,injected:injected.slice(),released:released.slice(),problems:problems.slice(),errors:errors.slice(),assigned:assigned.slice(),clicks,main:get(main),thumb:get(thumb),
      disabled:!!document.querySelector('#winter-photo-1.photo-unavailable'),noticeVisible:!!document.querySelector('#winter-photo-1 .photo-load-message:not([hidden])'),
      fixtureUrlsOutsideEditor:made.size-issued.length};
  };
})();
"""

EXERCISE = r"""
(async () => {
  const $ = selector => document.querySelector(selector);
  const mark = async (step, data = {}) => {
    const response = await fetch('/qa-stage', {method:'POST', body:JSON.stringify({step, ...data})});
    if (!response.ok) throw Error('Could not report ' + step);
  };
  const wait = async (label, condition, limit = 37000) => {
    const end = performance.now() + limit;
    do {
      const value = await condition();
      if (value) return value;
      await new Promise(resolve => setTimeout(resolve, 140));
    } while (performance.now() < end);
    throw Error('Timed out: ' + label);
  };
  const check = (condition, message) => { if (!condition) throw Error(message); };
  const click = async selector => {
    const e = await wait(selector, () => {
      const e = $(selector);
      return e && !e.disabled && e.getBoundingClientRect().width > 0 && e;
    });
    e.scrollIntoView({block:'center'});
    e.click();
  };
  const viewport = () => ({width:innerWidth, height:innerHeight, doc:document.documentElement.scrollWidth});
  const read = id => new Promise(resolve => (function(){__DB_READ__})(id, resolve));
  const photoMeta = row => JSON.stringify(row.photos);
  const title = async value => {
    const e = $('#pourPartInput');
    e.value = value;
    e.dispatchEvent(new Event('input', {bubbles:true}));
    e.dispatchEvent(new Event('change', {bubbles:true}));
    e.blur();
  };
  const diagnoseDay = async (day, restored) => {
    const slot = $('#winter-photo-'+day);
    const button = $('[data-summary-day="'+day+'"]');
    const img = slot?.querySelector('.photo-preview img');
    const rect = node => {
      if (!node) return null;
      const box=node.getBoundingClientRect(), style=getComputedStyle(node);
      return {x:Math.round(box.x),y:Math.round(box.y),w:Math.round(box.width),h:Math.round(box.height),display:style.display,visibility:style.visibility};
    };
    const kind = src => !src ? 'none' : /^(blob|data|https?):/i.exec(src)?.[1] || 'relative';
    const snap = () => ({slot:rect(slot),preview:rect(slot?.querySelector('.photo-preview')),img:rect(img),
      srcKind:kind(img?.getAttribute('src')),currentSrcKind:kind(img?.currentSrc),connected:Boolean(img?.isConnected),
      complete:img?.complete,naturalWidth:img?.naturalWidth,naturalHeight:img?.naturalHeight,loading:img?.loading,
      width:innerWidth,height:innerHeight,scrollX,scrollY,visibility:document.visibilityState,focus:document.hasFocus(),
      selected:button?.getAttribute('aria-pressed'),current:button?.getAttribute('aria-current'),buttonClass:button?.className,
      summary:[...document.querySelectorAll('[data-summary-day]')].map(b=>({day:b.dataset.summaryDay,pressed:b.getAttribute('aria-pressed'),current:b.getAttribute('aria-current'),class:b.className})),
      slotHidden:slot?.hidden,card:rect(slot?.closest('[data-day-card]')),sameBoard:new URLSearchParams(location.search).get('winterBoard')===restored.board});
    const bounded = (promise, ms=2200) => {
      let timer;const timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve({timeout:true}),ms)});
      return Promise.race([promise.catch(e=>({error:e.name})),timeout]).finally(()=>clearTimeout(timer));
    };
    const before=snap(), expected=JSON.parse(restored.photos), saved=await bounded(read(restored.board));
    const fresh=await bounded(new Promise((resolve,reject)=>{
      const q=indexedDB.open('hanjung-field-boards');
      q.onerror=()=>reject(q.error);
      q.onsuccess=()=>{
        const db=q.result, row=db.transaction('boards').objectStore('boards').get(restored.board);
        row.onerror=()=>{db.close();reject(row.error)};
        row.onsuccess=()=>{db.close();const photo=row.result?.photos[day-1], b=photo?.blob;
          resolve(b instanceof Blob ? b : b?.bytes ? new Blob([b.bytes],{type:b.type}) : null);};
      };
    }));
    const decode=async src=>{
      if(!src)return {available:false};
      const candidate=new Image();candidate.src=src;
      await candidate.decode();
      return {width:candidate.naturalWidth,height:candidate.naturalHeight};
    };
    const objectUrl=fresh instanceof Blob ? URL.createObjectURL(fresh) : '';
    let elementDecode, srcDecode, storedDecode;
    try {
      [elementDecode,srcDecode,storedDecode]=await Promise.all([
        img ? bounded(img.decode().then(()=>({width:img.naturalWidth,height:img.naturalHeight}))) : {available:false},
        bounded(decode(img?.getAttribute('src'))),bounded(decode(objectUrl))]);
    } finally { if(objectUrl)URL.revokeObjectURL(objectUrl); }
    const actual=saved?.photos||[];
    await mark('day_image_diagnostic',{day,before,after:snap(),photoCount:actual.filter(Boolean).length,
      saved:expected.map((e,i)=>e&&({index:i+1,matchedId:actual[i]?.id===e.id,matchedBytes:actual[i]?.size===e.size,
        expectedBytes:e.size,actualBytes:actual[i]?.size,type:actual[i]?.type})),elementDecode,srcDecode,storedDecode});
  };
  const storedPhotoProof=id=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('hanjung-field-boards');open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{const db=open.result, q=db.transaction('boards').objectStore('boards').get(id);q.onerror=()=>{db.close();reject(q.error)};
      q.onsuccess=async()=>{db.close();try{
        const out=[];
        for(const photo of q.result.photos.slice(0,2)){
          const b=photo.blob,bytes=b instanceof Blob?await b.arrayBuffer():b.bytes;
          const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
          out.push({id:photo.id,size:bytes.byteLength,digest});
        }resolve(out);
      }catch(err){reject(err)}};
    };
  });
  const savedKey = 'qa-reopen';
  const readyMs = () => Math.round(performance.now());
  const navigationTiming = () => {
    const nav = performance.getEntriesByType('navigation')[0];
    const script = performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname === '/app.js');
    return {firstByteMs:Math.round(nav?.responseStart || 0),
      htmlReceivedMs:Math.round(nav?.responseEnd || 0), appReceivedMs:Math.round(script?.responseEnd || 0),
      documentInteractiveMs:Math.round(nav?.domInteractive || 0)};
  };
  try {
    await mark('browser', {ua:navigator.userAgent, webdriver:navigator.webdriver === true, viewport:viewport(), mode:new URLSearchParams(location.search).get('mode')});
    if (new URLSearchParams(location.search).get('mode') === 'seojung') {
      await wait('summer five day screen', () => document.documentElement.dataset.season === 'seojung' &&
        $('.layout') && !$('.layout').inert && document.querySelectorAll('#dayGrid [data-day-card]').length === 5);
      const v = viewport(); check(v.doc <= v.width + 1, 'Summer horizontal overflow');
      await mark('passed', {summerDays:5, viewport:v, readyMs:readyMs(), timing:navigationTiming()}); return;
    }
    await wait('winter three day screen', () => {__READY__});
    const v = viewport();
    check(v.width > 0 && v.doc <= v.width + 1, 'Winter horizontal overflow');
    const restored = JSON.parse(sessionStorage.getItem(savedKey));
    if (!restored) {
      await mark('winter_ready', {winterDays:3, viewport:v, readyMs:readyMs(), timing:navigationTiming()});
      await click('#newBoardButton');
      const board = await wait('new board', () => new URLSearchParams(location.search).get('winterBoard'));
      await title('QA native');
      await wait('initial title', async () => (await read(board))?.part === 'QA native');
      await mark('board_saved');
      (() => {__ARM_PICKER__})();
      await click('#winter-photo-1 button[data-action="choose"]');
      await wait('photo review', () => $('dialog[open][data-winter-photo-review]') &&
        document.querySelectorAll('dialog[open] [data-winter-photo-day]').length === 2);
      await click('dialog[open] [data-winter-photo-fill]');
      check([...document.querySelectorAll('dialog[open] [data-winter-photo-day]')].map(e=>e.value).join() === '1,2', 'Wrong day assignments');
      await click('dialog[open] [data-winter-photo-confirm]');
      const first = await wait('persist two photos', async () => {
        const b = await read(board);
        return !$('dialog[open][data-winter-photo-review]') && b?.photos[0] && b.photos[1] && b;
      });
      check(first.photos.slice(0,2).every(p=>p.type === 'image/jpeg' && p.size > 0 && p.id) &&
        first.photos[0].id !== first.photos[1].id, 'Invalid saved JPEGs');
      await title('QA edited');
      const edited = await wait('edited title', async () => {
        const b = await read(board);
        return b?.part === 'QA edited' && b.revision > first.revision && b;
      });
      check(photoMeta(first) === photoMeta(edited), 'Title edit changed the photos');
      sessionStorage.setItem(savedKey, JSON.stringify({board, photos:photoMeta(edited),proof:await storedPhotoProof(board)}));
      await mark('reloading', {photos:2, titlePreservedPhotos:true}); location.reload(); return;
    }
    check(new URLSearchParams(location.search).get('winterBoard') === restored.board, 'Wrong board after reload');
    await wait('reopen title', () => $('#pourPartInput').value === 'QA edited');
    const reopened = await read(restored.board);
    check(reopened && photoMeta(reopened) === restored.photos, 'Saved photos changed after reload');
    const g=window.qaUrlState;
    check(typeof g==='function','Missing early URL guard');
    const proofMatches=async()=>{
      const now=await storedPhotoProof(restored.board);
      return JSON.stringify(now)===JSON.stringify(restored.proof);
    };
    check(await proofMatches(),'Stored original bytes or IDs changed');
    const releaseAfterEviction=async()=>{
      let switches=0;
      while(!g().released.includes(2) && switches<5){
        const current=new URLSearchParams(location.search).get('winterBoard');
        await click('#newBoardButton');
        const fresh=await wait('distinct fixture for eviction',()=>{const k=new URLSearchParams(location.search).get('winterBoard');return k&&k!==current&&k});
        switches++;
        const text='QA cache '+switches;await title(text);
        await wait('persist independent cache fixture',async()=>(await read(fresh))?.part===text);
      }
      const final=g();check(final.released.includes(1)&&final.released.includes(2)&&final.count===2&&await proofMatches(),'Superseded or evicted URLs were retained or stored bytes changed');
      await mark('url_cleanup',{switches,created:final.count,released:final.released,photoIdsAndBytes:true});
    };
    if(g().mode==='always') {
      const terminal=await wait('bounded persistent image failure',()=>{const v=g();return v.count>=2 && v.disabled && v.noticeVisible && !v.thumb.serial && v;});
      await new Promise(resolve=>setTimeout(resolve,2300));
      const final=g();
      check(final.count===2 && final.injected.join(',')==='1,2' && !final.problems.length && final.clicks===0 &&
        final.disabled && final.noticeVisible && !final.thumb.serial && await proofMatches(),'Corrupt URL retry or preservation');
      check(final.assigned.some(a=>a.serial===1&&a.day1)&&final.assigned.some(a=>a.serial===2&&a.day1),'Day-1 URL retry was not exercised');
      await releaseAfterEviction();
      await mark('permanent_failure_contained',{terminal,final,hashes:restored.proof.map(p=>p.digest),photoIdsAndBytes:true});return;
    }
    if(g().mode==='once'){
      const thumb=await wait('original thumbnail control',()=>$('[data-summary-day="1"]'));
      thumb.scrollIntoView({block:'center',inline:'nearest'});
      // No clicks, forced decode or source changes by the exercise before automatic recovery.
      const recovered=await wait('automatic day-1 original and thumbnail URL recovery',()=>{
        const v=g();return v.count===2 && !v.disabled && v.main.serial===2 && v.thumb.serial===2 && (v.thumb.w===38||v.main.w===38) && v;
      });
      check(recovered.assigned.some(a=>a.serial===1&&a.day1)&&recovered.assigned.some(a=>a.serial===2&&a.day1)&&recovered.clicks===0 && recovered.injected.join(',')==='1' && recovered.released.includes(1) && !recovered.problems.length,'Automatic recovery required app cleanup');
      await mark('automatic_reopen_recovery',{...recovered,photoIdsAndBytes:await proofMatches()});
    }
    const sizes = [];
    for (const [day, width] of [[1,38],[2,39]]) {
      await click('[data-summary-day="'+day+'"]');
      let img;
      try {
        const slotSelector='#winter-photo-'+day;
        const aria=$('[data-summary-day="'+day+'"]');
        const slot=await wait('selected card '+day,()=>{
          const e=$(slotSelector);
          return aria?.getAttribute('aria-pressed')==='true' && aria.getAttribute('aria-controls')===e?.id &&
            !e.hidden && e.classList.contains('is-day-active') && e;
        });
        const source=await wait('picture element '+day,()=>slot.querySelector('.photo-preview img'));
        const observe=node=>new Promise(resolve=>{
          const timer=setTimeout(()=>{io.disconnect();resolve({timeout:true});},2200);
          const io=new IntersectionObserver(([e])=>{clearTimeout(timer);io.disconnect();
            const b=e.boundingClientRect, box=e.intersectionRect;
            resolve({visible:e.isIntersecting&&box.width>0&&box.height>0,ratio:e.intersectionRatio,
              x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),
              visibleWidth:Math.round(box.width),visibleHeight:Math.round(box.height)});
          });io.observe(node);
        });
        const snapshot=async()=>({card:await observe(slot),image:await observe(source),
          scrollY,viewport:viewport(),visibility:document.visibilityState,pressed:aria.getAttribute('aria-pressed'),
          complete:source.complete,loading:source.loading,naturalWidth:source.naturalWidth,naturalHeight:source.naturalHeight});
        const before=await snapshot();await mark('day_before_scroll',{day,...before});
        const rawStart=performance.now();
        source.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});
        const reached=await wait('photo in viewport '+day,async()=>{
          const frame=await snapshot();
          return frame.visibility==='visible' && frame.card.visible && frame.image.visible && frame;
        },9000);
        await mark('day_visible',{day,...reached,elapsedMs:Math.round(performance.now()-rawStart)});
        img = await wait('day '+day+' JPEG', () => {
          const i = $('#winter-photo-'+day+' .photo-preview img');
          return i?.naturalWidth && i;
        });
      } catch (error) {
        try { await diagnoseDay(day, restored); } catch (diagnosticError) {
          await mark('day_diagnostic_error',{day,error:String(diagnosticError)});
        }
        throw error;
      }
      check(img.naturalWidth === width && img.naturalHeight === 24, 'Wrong reopened picture');
      check(getComputedStyle(img).visibility === 'visible' && !img.closest('[hidden], .photo-unavailable'), 'Decoded photograph is hidden');
      // The unforced natural size was already verified while the image was visible.
      await img.decode();
      await mark('day_visible_jpeg',{day,width:img.naturalWidth,height:img.naturalHeight,decodeAfterNaturalSize:true});
      sizes.push([img.naturalWidth,img.naturalHeight]);
    }
    const final=g();
    check(await proofMatches(),'Original two photo IDs or bytes changed');
    if(final.mode==='once')check(final.count===2 && final.main.serial===2 && final.thumb.serial===2 && final.main.w===38 && final.thumb.w===38 && final.main.visible && final.thumb.visible && !final.problems.length,'Recovery did not preserve main and thumbnail');
    await mark('reopened', {sizes,photoIdsAndBytes:true,hashes:restored.proof.map(v=>v.digest),guard:final});
    (() => {__ARM_PDF__})();
    await click('#printButton');
    const bridge = await wait('PDF download link', () => {
      const b = $('#native-qa-pdf');
      check(!b?.dataset.error, 'Could not read PDF');
      return b?.dataset.ready === 'true' && b;
    }, 60000);
    const bytes = Uint8Array.from(atob(bridge.value), c=>c.charCodeAt(0));
    const result = await fetch('/qa-pdf', {method:'POST', body:bytes});
    if (!result.ok) throw Error('PDF assertion: '+await result.text());
    await mark('pdf_checked');
    if(g().mode==='once')await releaseAfterEviction();
    location.assign('/?mode=seojung');
  } catch (error) {
    let canvas;
    if (navigator.userAgent.includes('Macintosh')) canvas = await (__CANVAS_PROBE__);
    await mark('failed', {message:String(error), guard:window.qaUrlState?.(), canvas, photoTrace:document.documentElement.dataset.nativeQaPhotos || '',
      reviewError:$('[data-winter-photo-error]')?.textContent || '', status:$('#status')?.textContent || ''});
  }
})();
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url-fault", choices=["none","once","always"], default="none")
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--platform", choices=["android", "ios", "macos-safari"], required=True)
    parser.add_argument("--device")
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.platform != 'macos-safari' and not args.device:
        parser.error('--device is required for mobile simulators')
    root = args.root.resolve(strict=True)
    config = re.sub(r"\s+", "", (root / "config.js").read_text(encoding="utf-8-sig"))
    if set(config.rstrip(";").split(";")) != {"window.CONCRETE_PHOTO_CONFIG={}", "window.HANJUNG_CONFIG={}"}:
        raise ValueError("Expected an isolated fixture")
    script = EXERCISE.replace("__ARM_PICKER__", ARM_PICKER).replace("__ARM_PDF__", ARM_PDF)
    script = script.replace("__CANVAS_PROBE__", CANVAS_PROBE)
    script = script.replace("__DB_READ__", DB_READ).replace("__READY__", READY).encode()
    guard = URL_GUARD.replace("__FAULT__", json.dumps(args.url_fault)).encode()
    html = (root / "index.html").read_bytes()
    if html.count(b"<head>") != 1:
        raise ValueError("Expected one entry head")
    html = html.replace(b"<head>", b'<head><script src="/qa-url-guard.js"></script>', 1)
    if html.count(b"</body>") != 1:
        raise ValueError("Unexpected entry point")
    html = html.replace(b"</body>", b'<script defer src="/qa-check.js"></script></body>')
    navigated = threading.Event()
    finished = threading.Event()
    lock = threading.RLock()
    result = {"target": args.platform, "fixture":args.url_fault, "status":"running", "stages":[]}

    def record(step, **details):
        with lock:
            result["stages"].append({"step":step, **details})
            args.output.write_text(json.dumps(result, indent=2), encoding="utf-8")
            print(step, json.dumps(details), flush=True)

    class Handler(LocalFiles):
        def reply(self, data, mime, code=200):
            self.send_response(code)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            path = urlsplit(self.path).path
            if path in {"/", "/index.html"}:
                navigated.set()
                record("navigation", userAgent=self.headers.get("User-Agent","")[:300])
                self.reply(html, "text/html; charset=utf-8")
            elif path == "/qa-url-guard.js":
                self.reply(guard, "text/javascript; charset=utf-8")
            elif path == "/qa-check.js":
                self.reply(script, "text/javascript; charset=utf-8")
            else:
                super().do_GET()

        def do_POST(self):
            try:
                size = int(self.headers.get("Content-Length", 0))
                if not 0 < size <= 20 * 1024 * 1024:
                    raise ValueError("Invalid fixture request size")
                data = self.rfile.read(size)
                if self.path == "/qa-pdf":
                    from pypdf import PdfReader
                    streams = [hashlib.sha256(image.data).hexdigest() for page in PdfReader(io.BytesIO(data)).pages for image in page.images]
                    record("pdf", imageHashes=streams, **validate_pdf(data))
                elif self.path == "/qa-stage":
                    item = json.loads(data)
                    stage = item.pop("step")
                    if stage == "browser":
                        ua = item.get("ua","")
                        if args.platform == "ios" and not ("iPhone" in ua and "Safari/" in ua and "Version/" in ua):
                            raise ValueError("Expected iPhone Safari")
                        if args.platform == "macos-safari" and (not all(k in ua for k in ("Macintosh","Version/","Safari/")) or item.get("webdriver")):
                            raise ValueError("Expected a regular macOS Safari window")
                        if args.platform == "android" and not ("Android" in ua and "Chrome/" in ua):
                            raise ValueError("Expected Android Chrome")
                    if stage == "permanent_failure_contained":
                        if args.url_fault != "always" or not {"board_saved","reloading"}.issubset({r["step"] for r in result["stages"]}):
                            raise ValueError("Invalid permanent-error exercise")
                        result["status"] = "passed"
                    if stage == "passed":
                        required = {"browser","winter_ready","board_saved","reloading","reopened","pdf","pdf_checked"}
                        if not required.issubset({r["step"] for r in result["stages"]}):
                            raise ValueError("Missing mandatory checks")
                    if stage in {"passed","failed"}:
                        result["status"] = stage
                    record(stage, **item)
                else:
                    raise ValueError("Unknown fixture path")
                self.reply(b"ok", "text/plain")
                if result["status"] in {"passed","failed"}:
                    finished.set()
            except Exception as exc:
                result["status"] = "failed"
                record("error", message=str(exc)[:450])
                self.reply(str(exc).encode()[:450], "text/plain", 400)
                finished.set()

    srv = ThreadingHTTPServer(("127.0.0.1", args.port), partial(Handler, directory=str(root)))
    thread = threading.Thread(target=srv.serve_forever, daemon=True)
    thread.start()
    port = str(srv.server_port)
    url = f"http://127.0.0.1:{port}/?mode=hanjung"
    try:
        if args.platform == "android":
            adb = ["adb", "-s", args.device]
            subprocess.run(adb + ["reverse", "tcp:"+port, "tcp:"+port], check=True, timeout=20)
            subprocess.run(adb + ["shell", "am", "start", "-W", "-a", "android.intent.action.VIEW",
                                   "-d", url, "-p", "com.android.chrome"], check=True, timeout=45)
        elif args.platform == "macos-safari":
            subprocess.run(["open", "-a", "Safari", url], check=True, timeout=75)
            if not navigated.wait(75):
                raise TimeoutError("macOS Safari did not request the local page")
        else:
            simctl = ["xcrun", "simctl"]
            children = []
            try:
                # Opening Safari on a freshly booted system can outlast simctl's reply.
                # Use the HTTP GET from Safari itself as proof the page opened.
                warm = subprocess.Popen(simctl + ["launch", args.device, "com.apple.mobilesafari"])
                children.append(warm)
                try:
                    warm.wait(timeout=75)
                except subprocess.TimeoutExpired:
                    record("safari_launch_still_running")
                for attempt in range(1, 3):
                    if navigated.is_set():
                        break
                    opened = subprocess.Popen(simctl + ["openurl", args.device, url])
                    children.append(opened)
                    record("safari_open_requested", attempt=attempt)
                    if navigated.wait(105):
                        break
                    record("safari_no_navigation", attempt=attempt, openExit=opened.poll(),
                           launchExit=warm.poll())
                    if opened.poll() is None:
                        opened.terminate()
                if not navigated.is_set():
                    raise TimeoutError("Safari did not request the local page after two launch attempts")
            finally:
                for child in children:
                    if child.poll() is None:
                        child.terminate()
                    try:
                        child.wait(timeout=3)
                    except subprocess.TimeoutExpired:
                        child.kill()
                        child.wait()
        if not finished.wait(210):
            raise TimeoutError("Browser did not finish the fixture")
    except Exception as exc:
        result["status"] = "failed"
        record("runner_error", message=str(exc)[:500])
    finally:
        srv.shutdown()
        srv.server_close()
        thread.join()
    return int(result["status"] != "passed")


if __name__ == "__main__":
    raise SystemExit(main())
