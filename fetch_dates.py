import json, re, time, urllib.request

d = json.load(open('data/latest-bookmarks.json', encoding='utf-8'))
ig = [i for i in d['items'] if i['platform'] == 'instagram']
out = {}
for it in ig:
    code = it['url'].strip('/').split('/')[-1]
    if it.get('createdAt'):
        out[code] = it['createdAt'][:10]
        continue
    url = 'https://www.instagram.com/p/%s/embed/captioned/' % code
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
        html = urllib.request.urlopen(req, timeout=25).read().decode('utf-8', 'ignore')
    except Exception as e:
        out[code] = 'ERR %s' % str(e)[:30]
        time.sleep(0.6); continue
    m = re.search(r'"taken_at_timestamp":(\d+)', html) or re.search(r'<time[^>]*datetime="([^"]+)"', html)
    if m:
        v = m.group(1)
        if v.isdigit():
            out[code] = time.strftime('%Y-%m-%d', time.gmtime(int(v)))
        else:
            out[code] = v[:10]
    else:
        out[code] = 'NA'
    time.sleep(0.8)
json.dump(out, open('data/_ig-dates.json', 'w'), ensure_ascii=False, indent=0)
print(len(out))
for k, v in out.items():
    print(k, v)
