"""Capture a site for a website-reveal video.
usage: python capture.py <url> <outDir> [--width 1440] [--height 900] [--dpr 1.5] [--max 9000] [--wire 1500]
Writes <outDir>/page-NN.jpg slices (1440 css px wide, 1500 css px tall each, at dpr),
<outDir>/boxes.json (wireframe shapes for the top <wire> css px) and <outDir>/capture.json.
Needs Python Playwright with Chrome (channel='chrome')."""
import sys, json, argparse, pathlib, io
from playwright.sync_api import sync_playwright
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

ap = argparse.ArgumentParser()
ap.add_argument('url'); ap.add_argument('out')
ap.add_argument('--width', type=int, default=1440); ap.add_argument('--height', type=int, default=900)
ap.add_argument('--dpr', type=float, default=1.5); ap.add_argument('--max', type=int, default=9000)
ap.add_argument('--wire', type=int, default=1500); ap.add_argument('--slice', type=int, default=1500)
ap.add_argument('--hide', default='', help='extra CSS selectors to hide, comma separated')
a = ap.parse_args()
out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)

HIDE = """(extra)=>{
 document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e);const t=(e.innerText||'').trim();
  if(s.position==='fixed'&&/Buy template|Made in Framer|Use for free|Get template|cookie/i.test(t)&&e.getBoundingClientRect().width<900)e.style.setProperty('display','none','important')});
 document.querySelectorAll('#__framer-badge-container,[id*=framer-badge],[class*=cookie],[id*=cookie]').forEach(e=>e.style.setProperty('display','none','important'));
 if(extra) document.querySelectorAll(extra).forEach(e=>e.style.setProperty('display','none','important'));
}"""

# Wireframe shapes: text line bars, media boxes, pills (buttons), panels (cards with bg/border).
BOXES = """(lim)=>{
 const R=[]; const sy=scrollY; const vis=e=>{const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05};
 const add=(kind,r,extra={})=>{ if(r.width<4||r.height<2||r.top+sy>lim||r.bottom+sy<0) return;
   R.push({kind,x:Math.round(r.left),y:Math.round(r.top+sy),w:Math.round(r.width),h:Math.round(r.height),...extra}); };
 const W=innerWidth;
 for(const e of document.querySelectorAll('body *')){
   if(!vis(e)) continue; const r=e.getBoundingClientRect(); if(r.top+sy>lim) continue;
   const s=getComputedStyle(e); const tag=e.tagName;
   if(tag==='IMG'||tag==='VIDEO'||tag==='CANVAS'||(tag==='svg'&&r.width>40)||(s.backgroundImage.includes('url(')&&r.width>60&&r.height>60)){ add('media',r,{r:parseFloat(s.borderTopLeftRadius)||0}); continue; }
   const bg=s.backgroundColor; const hasBg=bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent'; const hasBorder=parseFloat(s.borderTopWidth)>0&&s.borderTopStyle!=='none';
   const rad=parseFloat(s.borderTopLeftRadius)||0;
   if((tag==='A'||tag==='BUTTON')&&(hasBg||hasBorder)&&r.height<90&&r.width<500){ add('pill',r,{r:Math.min(rad,r.height/2)}); }
   else if((hasBg||hasBorder)&&r.width>120&&r.height>60&&r.width<W*0.98){ add('panel',r,{r:rad}); }
 }
 // text lines from text nodes
 const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.textContent.trim().length?1:2});
 let n; while(n=tw.nextNode()){ const p=n.parentElement; if(!p||!vis(p)) continue; const rg=document.createRange(); rg.selectNodeContents(n);
   const fs=parseFloat(getComputedStyle(p).fontSize)||14;
   for(const r of rg.getClientRects()) add('text',r,{fs:Math.round(fs)}); }
 // merge text rects on the same line
 const t=R.filter(b=>b.kind==='text').sort((a,b)=>a.y-b.y||a.x-b.x), o=R.filter(b=>b.kind!=='text'), m=[];
 for(const b of t){ const l=m[m.length-1]; if(l&&Math.abs(l.y-b.y)<4&&b.x-(l.x+l.w)<24&&b.x>=l.x){ l.w=Math.max(l.w,b.x+b.w-l.x); l.h=Math.max(l.h,b.h); } else m.push({...b}); }
 const h1=document.querySelector('h1'); 
 return {boxes:[...o,...m], h1:h1?{fs:parseFloat(getComputedStyle(h1).fontSize),font:getComputedStyle(h1).fontFamily.split(',')[0]}:null, H:document.documentElement.scrollHeight};
}"""

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    ctx = b.new_context(viewport={'width': a.width, 'height': a.height}, device_scale_factor=a.dpr)
    pg = ctx.new_page(); pg.goto(a.url, wait_until='load', timeout=120000); pg.wait_for_timeout(3500)
    pg.evaluate(HIDE, a.hide)
    # first screen as it looks before any scroll (sticky navs and scroll-linked pieces change after scrolling)
    fold = pg.screenshot(type='png'); top_info = pg.evaluate(BOXES, a.height)
    H = pg.evaluate('document.documentElement.scrollHeight')
    y = 0
    while y < min(H, a.max + a.height):   # trigger scroll reveals and lazy images
        pg.evaluate(f'window.scrollTo({{top:{y},behavior:"instant"}})'); pg.wait_for_timeout(300); y += 450
    pg.evaluate('window.scrollTo({top:0,behavior:"instant"})'); pg.wait_for_timeout(1500)
    pg.evaluate(HIDE, a.hide)
    info = pg.evaluate(BOXES, a.wire)
    png = pg.screenshot(full_page=True, type='png')
    b.close()

im = Image.open(io.BytesIO(png)).convert('RGB')
im.paste(Image.open(io.BytesIO(fold)).convert('RGB'), (0, 0))
info['boxes'] = top_info['boxes'] + [b for b in info['boxes'] if b['y'] >= a.height]
info['h1'] = top_info['h1'] or info['h1']
cssH = min(round(im.size[1] / a.dpr), a.max)
slices = []
for i, top in enumerate(range(0, cssH, a.slice)):
    h = min(a.slice, cssH - top)
    im.crop((0, round(top * a.dpr), im.size[0], round((top + h) * a.dpr))).save(out / f'page-{i:02d}.jpg', quality=90)
    slices.append({'file': f'page-{i:02d}.jpg', 'top': top, 'h': h})
json.dump({'boxes': info['boxes'], 'h1': info['h1']}, open(out / 'boxes.json', 'w'))
json.dump({'url': a.url, 'width': a.width, 'viewportH': a.height, 'dpr': a.dpr, 'pageH': info['H'], 'usedH': cssH, 'slices': slices}, open(out / 'capture.json', 'w'), indent=1)
print(f'page {info["H"]}px, used {cssH}px in {len(slices)} slices, {len(info["boxes"])} wire shapes ->', out)
