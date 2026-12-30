"""Build an all-or-nothing public essay snapshot from the CLB read API."""
import concurrent.futures
import datetime as dt
import json
import os
from pathlib import Path
import re
import time
from urllib.parse import urlencode, urlsplit, parse_qs
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
API = re.search(r"const API='(https://script.google.com/macros/s/[\w-]+/exec)'", (ROOT/'app.js').read_text('utf-8'))[1]
TITLE, LINK = 'Tên bài Tiểu luận', 'Link bài Tiểu luận'


def fetch(**params):
    for attempt in range(3):
        try:
            with urlopen(API + '?' + urlencode(params), timeout=55) as response:
                result = json.load(response)
            if result.get('ok') is True:
                return result
        except Exception:
            pass
        if attempt < 2:
            time.sleep(2 ** (attempt+1))
    raise RuntimeError('Không đọc được API CLB ' + str(params.get('id','')))


def photo(value):
    match = re.search(r'(?:/d/|[?&]id=|^)([\w-]{20,})(?:[/?&#]|$)',value,re.ASCII)
    if match:
        return 'https://drive.google.com/thumbnail?sz=w240&id=' + match[1]
    return value if re.match(r'^https://(?:[\w-]+\.)*googleusercontent\.com/',value,re.I) else ''


def public_link(value):
    try:
        url=urlsplit(value)
    except ValueError:
        return ''
    if url.scheme!='https' or any(c.isspace() for c in value):
        return ''
    if url.netloc=='drive.google.com':
        if re.match(r'^/file/(?:u/\d+/)?d/[\w-]+(?:/|$)',url.path,re.ASCII):
            return value
        if url.path in ('/open','/uc') and re.fullmatch(r'[\w-]+',parse_qs(url.query).get('id',[''])[0],re.ASCII):
            return value
    if url.netloc=='docs.google.com' and re.match(r'^/(document|presentation|spreadsheets|drawings)/(?:u/\d+/)?d/[\w-]+(?:/|$)',url.path,re.ASCII):
        return value
    return ''


def collect(club):
    payload=fetch(action='view',id=club['id'])
    fields={f['key'] for f in payload['fields']}
    roles={f.get('role'):f['key'] for f in payload['fields']}
    if (str(payload['club']['id'])!=str(club['id']) or not {TITLE,LINK}.issubset(fields)
            or not {'name','belt','photo'}.issubset(roles) or not isinstance(payload['rows'],list)):
        raise ValueError('Kiểm tra các cột ở võ đường số '+str(club['id']))
    entries=[]
    for row in payload['rows']:
        values=row['values']
        def get(key):
            return str(values.get(key) or '').strip()
        raw=get(LINK)
        if not raw:
            continue
        link=public_link(raw)
        if not link or not get(roles['name']):
            raise ValueError('Tên hoặc link không hợp lệ tại võ đường số '+str(club['id']))
        entries.append(dict(cid=str(club['id']),name=get(roles['name']),title=get(TITLE),
                            url=link,belt=get(roles['belt']) or 'Chưa cập nhật',image=photo(get(roles['photo']))))
    return entries


def build():
    path=ROOT/'data.json'
    old=json.loads(path.read_text('utf8')) if path.exists() else {'clubs':[],'data':[]}
    clubs=[dict(id=int(c['id']),name=c['name'].strip()) for c in fetch(action='clubs')['clubs']]
    ids={c['id'] for c in clubs}
    if (not clubs or len(ids)!=len(clubs) or any(not c['name'] or c['id']<=0 for c in clubs)
            or not {c['id'] for c in old['clubs']}.issubset(ids)):
        raise ValueError('Thiếu võ đường hoặc trùng mã. Giữ bản cũ.')
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        batches=list(pool.map(collect,clubs))
    data=[r for batch in batches for r in batch]
    if not data and old['data'] and os.environ.get('ALLOW_EMPTY')!='true':
        raise ValueError('Không còn bài nào. Hãy xác nhận xuất danh sách trống nếu đã gỡ hết bài.')
    snapshot=dict(status='success',updatedAt=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),clubs=clubs,data=data)
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(snapshot,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    tmp.replace(path)
    print(f"OK: {len(clubs)} clubs, {len(data)} essays.")


if __name__=='__main__':
    build()
