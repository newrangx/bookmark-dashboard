import os, io, sys, urllib.request
from PIL import Image

os.makedirs('thumbs', exist_ok=True)
lines = []
for f in ['data/_imgmap.txt','data/_imgmap2.txt','data/_imgmap3.txt','data/_imgmap4.txt','data/_imgmap5.txt','data/_imgmap-threads.txt']:
    for ln in open(f, encoding='utf-8'):
        ln = ln.strip()
        if ln:
            pid, url = ln.split(' ', 1)
            lines.append((pid, url))

ok, fail = [], []
for pid, url in lines:
    dst = 'thumbs/%s.jpg' % pid
    if os.path.exists(dst) and os.path.getsize(dst) > 2000:
        ok.append(pid); continue
    try:
        req = urllib.request.Request(url, headers={'User-Agent':'Mozilla/5.0'})
        raw = urllib.request.urlopen(req, timeout=30).read()
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        w, h = im.size
        if w > 640:
            im = im.resize((640, int(h*640/w)), Image.LANCZOS)
        im.save(dst, 'JPEG', quality=80, optimize=True)
        ok.append(pid)
    except Exception as e:
        fail.append((pid, str(e)[:60]))
print('ok', len(ok), 'fail', len(fail))
for f in fail: print('FAIL', f)
