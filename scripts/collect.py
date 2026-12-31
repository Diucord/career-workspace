"""Career Workspace 수집 배치.
- 공식 인재상 페이지 → public/data/talent.json
- 공개 채용 API(Greenhouse/Lever/Ashby/Amazon) → public/data/jobs.json
- 서버 렌더링되는 채용 안내 페이지의 변경 감지 → public/data/watch.json
원칙: robots.txt 준수, 로그인·접근 제한 우회 금지, 출처 URL·수집 시각 저장, 소스별 장애 격리, 멱등(변경 없으면 파일 불변).
"""
import hashlib, json, re, sys, time, urllib.parse, urllib.robotparser
from datetime import datetime, timezone, timedelta
from pathlib import Path
import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'data'
UA = 'career-workspace-personal-bot/1.0 (+https://github.com/Diucord/career-workspace)'
KST = timezone(timedelta(hours=9))
NOW = datetime.now(KST)
TODAY = NOW.strftime('%Y-%m-%d')
S = requests.Session(); S.headers.update({'User-Agent': UA, 'Accept-Language': 'ko,en;q=0.8', 'Accept-Encoding': 'gzip, deflate'})
_robots: dict[str, urllib.robotparser.RobotFileParser | None] = {}

def load(name, default):
    p = OUT / name
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default

def save_if_changed(name, data):
    p = OUT / name
    new = json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True) + '\n'
    if p.exists() and p.read_text(encoding='utf-8') == new:
        return False
    p.write_text(new, encoding='utf-8'); return True

def allowed(url: str) -> bool:
    host = urllib.parse.urlparse(url).netloc
    if host not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            r = S.get(f'https://{host}/robots.txt', timeout=10)
            ok = r.status_code == 200 and 'text/html' not in r.headers.get('content-type', '') and '<html' not in r.text[:200].lower()
            if ok: rp.parse(r.text.splitlines()); _robots[host] = rp
            else: _robots[host] = None  # robots.txt 없음 → 제한 없음으로 간주
        except Exception:
            _robots[host] = None
    rp = _robots[host]
    return True if rp is None else rp.can_fetch(UA, url)

def get(url, **kw):
    if not allowed(url): raise PermissionError('robots.txt 에서 허용되지 않음')
    time.sleep(1.0)  # 예의상 간격
    r = S.get(url, timeout=25, **kw); r.raise_for_status(); return r

# ---------- 인재상 ----------
def clean_text(html: str) -> str:
    soup = BeautifulSoup(html, 'html.parser')
    for t in soup(['script', 'style', 'noscript', 'nav', 'header', 'footer', 'svg', 'form', 'iframe']): t.decompose()
    best, blen = soup.body or soup, 0
    for sel in ['main', '#contents', '#content', '#container', '.contents', '.content', '.cont', 'article']:
        for el in soup.select(sel):
            n = len(el.get_text(strip=True))
            if n > blen: best, blen = el, n
    lines, seen = [], set()
    for ln in best.get_text('\n').split('\n'):
        ln = re.sub(r'\s+', ' ', ln).strip()
        if len(ln) < 2 or ln in seen: continue
        seen.add(ln); lines.append(ln)
    return '\n'.join(lines)

def collect_talent(companies, prev):
    out, status = dict(prev), {}
    for c in companies:
        u = c.get('talentUrl')
        if not u: continue
        try:
            text = clean_text(get(u).text)
            if len(text) < 80: raise ValueError('본문 추출 실패(JS 렌더링 가능성)')
            text = text[:6000]
            h = hashlib.sha1(text.encode()).hexdigest()[:12]
            old = prev.get(c['id'], {})
            out[c['id']] = {'sourceUrl': u, 'text': text, 'hash': h,
                            'fetchedAt': old.get('fetchedAt', TODAY) if old.get('hash') == h else TODAY,
                            'checkedAt': TODAY}
            status[c['id']] = {'ok': True}
        except Exception as e:
            status[c['id']] = {'ok': False, 'error': str(e)[:120]}  # 이전 값은 유지
    return out, status

# ---------- 공고 ----------
TECH = ['Python','Java','Kotlin','Go','Rust','TypeScript','JavaScript','React','Node.js','FastAPI','Django','Flask','Spring','PyTorch','TensorFlow','LangChain','LangGraph','LlamaIndex','RAG','LLM','vLLM','Docker','Kubernetes','AWS','GCP','Azure','PostgreSQL','MySQL','MongoDB','Redis','Kafka','Elasticsearch','Neo4j','GraphQL','Terraform','ROS','ROS2','C++','CUDA','Airflow','Spark','MLflow']
def techs(text):
    low = text.lower(); out = []
    for t in TECH:
        if re.search(r'(^|[^a-z0-9])' + re.escape(t.lower()) + r'($|[^a-z0-9+])', low): out.append(t)
    return out

ROLE = re.compile(r'\b(software|backend|back-end|platform|infrastructure|developer|swe|sde|research|solutions? architect|forward deployed|ai|ml|llm|agent\w*|machine learning|data scientist|data engineer)\b', re.I)
SKIP = re.compile(r'\b(sales|recruit\w*|marketing|legal|counsel|finance|account(ant|ing)?|payroll|people|communications|intern|facilities|executive assistant|business development|procurement|supply chain|security guard|mechanical|manufactur\w*|technician|welder|electrician|equipment|environmental|data center|incident|hardware|electrical|construction|operations engineer|customer success|support engineer|program manager)\b', re.I)
STRONG = re.compile(r'\b(ai|ml|llm|agent\w*|robot\w*|autonom\w*|machine learning|deep learning|applied|forward deployed|computer vision|perception|mlops|llmops)\b', re.I)
KR_DEV = re.compile(r'개발|엔지니어|소프트웨어|인공지능|머신러닝|딥러닝|데이터|백엔드|프론트|서버|클라우드|인프라|알고리즘|로봇|자율|임베디드|펌웨어|보안|정보보호|연구원|연구개발|플랫폼|시스템|영상처리|제어|(?<![A-Za-z])(AI|ML|LLM|SW|NLP|MLOps|DevOps|SRE|R&D)(?![A-Za-z])', re.I)
SKIP_KR = re.compile(r'부동산|영업(?!지원시스템)|경영지원|인사|노무|총무|법무|회계|재무|세무|구매|마케팅|홍보|물류|건축|설비|시공|공사|보건|안전관리|생산직|조립|용접|정비|간호|상담|배송|우편|사무보조|아르바이트|인턴|사업개발|사업관리|보훈|캠밀|공정')
POOL = re.compile(r'인재\s*(pool|풀|db)|상시채용|수시채용|공채|경력사원', re.I)
def wanted(title: str, location: str = '', pool: bool = False) -> bool:
    # 개발 직무 위주: 한국 근무는 SW·AI·데이터·플랫폼·보안·로보틱스, 해외 근무는 AI·로보틱스 계열만 남긴다
    # pool=True(방산 대기업 등): 직무가 정해지지 않은 인재풀·상시·공채 공고는 유지
    if pool and POOL.search(title) and not SKIP_KR.search(title): return True
    if SKIP.search(title): return False
    if is_kr(location):
        return not SKIP_KR.search(title) and bool(ROLE.search(title) or KR_DEV.search(title))
    return bool(STRONG.search(title))
def is_kr(loc: str) -> bool:
    return bool(re.search(r'korea|seoul|서울|한국|대한민국|pangyo|판교', loc or '', re.I))
def strip_html(s: str) -> str:
    import html
    return re.sub(r'\s+', ' ', BeautifulSoup(html.unescape(s or ''), 'html.parser').get_text(' ')).strip()

def fetch_greenhouse(c):
    d = get(f"https://boards-api.greenhouse.io/v1/boards/{c['jobSource']['board']}/jobs?content=true").json()
    for j in d['jobs']:
        loc = (j.get('location') or {}).get('name', '')
        yield dict(src_id=str(j['id']), title=j['title'], url=j['absolute_url'], location=loc, postedAt=(j.get('first_published') or j.get('updated_at') or '')[:10], desc=strip_html(j.get('content', '')))

def fetch_lever(c):
    for j in get(f"https://api.lever.co/v0/postings/{c['jobSource']['board']}?mode=json").json():
        cat = j.get('categories') or {}
        desc = (j.get('descriptionPlain') or '') + ' ' + ' '.join(strip_html(x.get('content', '')) for x in j.get('lists', []))
        yield dict(src_id=j['id'], title=j['text'], url=j['hostedUrl'], location=cat.get('location', '') or ', '.join(cat.get('allLocations', []) or []),
                   postedAt=datetime.fromtimestamp(j['createdAt'] / 1000, KST).strftime('%Y-%m-%d') if j.get('createdAt') else '', desc=re.sub(r'\s+', ' ', desc))

def fetch_ashby(c):
    for j in get(f"https://api.ashbyhq.com/posting-api/job-board/{c['jobSource']['board']}").json().get('jobs', []):
        if j.get('isListed') is False: continue
        yield dict(src_id=j['id'], title=j['title'], url=j['jobUrl'], location=j.get('location', ''), postedAt=(j.get('publishedAt') or '')[:10], desc=j.get('descriptionPlain') or strip_html(j.get('descriptionHtml', '')))

def fetch_amazon(c):
    off = 0
    while off < 300:
        d = get(f"https://www.amazon.jobs/en/search.json?result_limit=100&offset={off}&country={c['jobSource']['country']}").json()
        jobs = d.get('jobs', [])
        for j in jobs:
            desc = ' '.join(strip_html(j.get(k, '')) for k in ('description', 'basic_qualifications', 'preferred_qualifications'))
            yield dict(src_id=str(j['id_icims']), title=j['title'], url='https://www.amazon.jobs' + j['job_path'], location=j.get('normalized_location') or j.get('location', ''),
                       postedAt='', desc=desc)
        off += 100
        if len(jobs) < 100: break

# ---------- Playwright(브라우저 렌더링) 소스: robots.txt가 허용하는 공식 채용 포털만 ----------
_hanwhain_cache = None
def _hanwhain_rows():
    """한화인(한화그룹 공식 채용 포털) 목록은 JS로 렌더링된다. 목록 화면만 읽고 로그인·비공개 화면은 접근하지 않는다."""
    global _hanwhain_cache
    if _hanwhain_cache is not None: return _hanwhain_cache
    url = 'https://www.hanwhain.com/portal/apply/recruit'
    if not allowed(url): raise PermissionError('robots.txt 에서 허용되지 않음')
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            pg = b.new_page(user_agent=UA)
            pg.goto(url, wait_until='networkidle', timeout=40000)
            pg.wait_for_selector('.recruit-title', timeout=15000)
            rows = []
            for li in pg.query_selector_all('li:has(.affiliate-name)'):
                aff = li.query_selector('.affiliate-name').inner_text().strip()
                title = (li.query_selector('.recruit-title').get_attribute('title') or '').strip()
                terms = (li.query_selector('.terms').inner_text().strip() if li.query_selector('.terms') else '')
                if title: rows.append((aff, title, terms))
        finally:
            b.close()
    time.sleep(1)
    _hanwhain_cache = rows
    return rows

def fetch_hanwhain(c):
    for aff, title, terms in _hanwhain_rows():
        if not any(aff.startswith(a) for a in c['jobSource']['affiliates']): continue
        start = (re.match(r'(\d{4})\.(\d{2})\.(\d{2})', terms) or [None])
        posted = '-'.join(start.groups()) if hasattr(start, 'groups') else ''
        yield dict(src_id=hashlib.sha1((aff + title + posted).encode()).hexdigest()[:10], title=title, url='https://www.hanwhain.com/portal/apply/recruit',
                   location='대한민국', postedAt=posted, desc=f'{aff} · 접수 {terms}')

def fetch_recruiter(c):
    """recruiter.co.kr 계열 공식 채용 사이트(KAI·LIG 등). 공개 목록과 공개 상세만 읽는다. 접수마감 공고는 제외."""
    base = c['jobSource']['base'].rstrip('/')
    home = base + '/career/home'
    if not allowed(home) or not allowed(base + '/career/jobs/'): raise PermissionError('robots.txt 에서 허용되지 않음')
    from playwright.sync_api import sync_playwright
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            pg = b.new_context(user_agent=UA).new_page()
            pg.goto(home, wait_until='networkidle', timeout=40000)
            pg.wait_for_selector('a[href^="/career/jobs/"]', timeout=15000)
            items = []
            for a in pg.query_selector_all('a[href^="/career/jobs/"]'):
                lines = [x.strip() for x in a.inner_text().split('\n') if x.strip()]
                href = a.get_attribute('href')
                if len(lines) < 2 or any(l in ('접수마감', '마감') for l in lines): continue
                t = a.query_selector('p[class*="title"]')   # 사이트마다 목록 레이아웃이 달라 제목은 클래스로 지정
                tt = (t.inner_text().strip() if t else lines[0])
                d = a.query_selector('[class*="date"]')
                items.append((href, [tt] + ([d.inner_text().strip()] if d else [l for l in lines[1:] if l not in ('접수중', '(새 창)')])))
            for href, lines in items:
                title = lines[0]
                period = ' '.join(lines[1:])
                desc = ''
                try:
                    pg.goto(base + href, wait_until='networkidle', timeout=30000); pg.wait_for_timeout(1000)
                    desc = re.sub(r'\s+', ' ', pg.inner_text('body'))
                except Exception: pass
                m = re.search(r'(\d{4})\.(\d{2})\.(\d{2})', period) or (re.match(r'(\d{2})\.(\d{2})\.(\d{2})', period) and re.match(r'(\d{2})\.(\d{2})\.(\d{2})', period))
                if m and len(m.group(1)) == 2: m = re.match(r'(\d{2})\.(\d{2})\.(\d{2})', period); posted = '20%s-%s-%s' % m.groups()
                else: posted = '-'.join(m.groups()) if m else ''
                out.append(dict(src_id=href.rsplit('/', 1)[-1], title=title, url=base + href, location='대한민국',
                                postedAt=posted, desc=(period + ' ' + desc).strip()))
                time.sleep(1)
        finally:
            b.close()
    return out

# ---------- 국내 상장사 공식 채용 사이트 (공개 목록 API / 공개 목록 화면만. 로그인·비공개 영역 접근 없음) ----------
def _ok(url):
    if not allowed(url): raise PermissionError('robots.txt 에서 허용되지 않음: ' + url)

def fetch_kakao(c):
    _ok('https://careers.kakao.com/jobs')
    for page in range(1, 8):
        d = get('https://careers.kakao.com/public/api/job-list', params={'skillSet': '', 'part': '', 'company': 'KAKAO', 'employeeType': '', 'page': page}).json()
        rows = d.get('jobList') or []
        for j in rows:
            if j.get('closeFlag'): continue
            yield dict(src_id=str(j['realId']), title=j['jobOfferTitle'], url=f"https://careers.kakao.com/jobs/{j['realId']}", location='대한민국',
                       postedAt=(j.get('regDate') or '')[:10], desc=strip_html(j.get('introduction', '')))
        if len(rows) < 10: break
        time.sleep(0.5)

def fetch_kt(c):
    _ok('https://recruit.kt.com/')
    d = get('https://recruit.kt.com/api/recruit', params={'currentPage': 1, 'pageSize': 100, 'isInProgress': 'true', 'isContainsContents': 'false'}).json()
    for j in d.get('data', []):
        sec = ', '.join(x['recruitSectorName'] for x in j.get('recruitSectorList', []))
        yield dict(src_id=str(j['recruitNoticeSn']), title=f"[{j.get('company', 'KT')}] {j.get('title') or j['recruitNoticeName']}", url=j.get('recruitNoticeUrl') or 'https://recruit.kt.com/',
                   location='대한민국', postedAt=(j.get('receiveStartDatetime') or '')[:10], desc=f"{j.get('recruitClassName', '')} {sec} 접수 ~{(j.get('receiveEndDatetime') or '')[:10]}")

def fetch_hyundai(c):
    _ok('https://talent.hyundai.com/apply/applyList.hc')
    d = get('https://talent.hyundai.com/api/rec/AP-HM-FO-02700', params={'hgrCd': 1, 'lang': 'ko', 'page': 1, 'pageblock': 200, 'searchFieldList': '', 'searchOccupList': '', 'searchPlaceList': ''}).json()
    key = c['jobSource'].get('match')
    for j in d['data']['list']:
        txt = ' '.join(str(j.get(k) or '') for k in ('recuNoticeNm', 'logoNm', 'secCodeNm', 'fldCodeNm'))
        if key and key not in txt: continue
        a = j.get('applyStartDt') or ''
        yield dict(src_id=f"{j['recuYy']}-{j['recuType']}-{j['recuCls']}", title=j['recuNoticeNm'].strip(), url='https://talent.hyundai.com/apply/applyList.hc',
                   location='대한민국 ' + (j.get('workPlaceCodeNm') or ''), postedAt=f"{a[:4]}-{a[4:6]}-{a[6:8]}" if len(a) == 8 else '',
                   desc=f"{j.get('logoNm', '')} {j.get('secCodeNm', '')} {j.get('fldCodeNm', '')} {j.get('channelCodeNm', '')} 접수 ~{j.get('applyEndDt', '')}")

def fetch_lg(c):
    _ok('https://careers.lg.com/')
    body = {"lnbSearch": "", "hashTagText": "", "recDate": "CREATION_DATE", "order": "DESC", "careerList": [], "companyCodeList": [], "desireLocList": [], "jobGroupList": []}
    d = S.post('https://api.careers.lg.com/rmk/job/retrieveJobNoticesList', json=body, timeout=30).json()
    for j in d['data']['jobNoticeList']:
        yield dict(src_id=str(j['jobNoticeId']), title=f"[{j['companyName']}] {j['jobNoticeName']}", url='https://careers.lg.com/', location='대한민국 ' + (j.get('workLocationName') or ''),
                   postedAt='', desc=f"{j.get('careerTypeName', '')} {j.get('recruitTypeName', '')} {j.get('jobGroupName', '')} 마감 {j.get('recEndDateTime', '')} {j.get('hashtagText', '')}")

def fetch_sk(c):
    _ok('https://www.skcareers.com/Recruit')
    r = S.post('https://www.skcareers.com/Recruit/GetRecruitList', data={'sort': 2, 'searchText': '', 'corpCode': '', 'jobRole': 0, 'recruitType': '', 'workingType': '', 'workingRegion': ''}, timeout=30)
    for j in r.json().get('list', []):
        yield dict(src_id=str(j['jobNoticeNo']), title=f"[{j['corpName']}] {j['title']}", url='https://www.skcareers.com/Recruit', location='대한민국 ' + str(j.get('workingArea') or ''),
                   postedAt='', desc=f"{j.get('jobRole', '')} {j.get('recruitType', '')} {j.get('workingType', '')} {j.get('start', '')} ~ {j.get('end', '')}")

def fetch_naver(c):
    """네이버 채용 목록은 화면 스크립트가 그린다. 공개 목록 화면에 렌더링된 카드만 읽는다."""
    _ok('https://recruit.navercorp.com/rcrt/list.do')
    from playwright.sync_api import sync_playwright
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            pg = b.new_context(user_agent=UA).new_page()
            pg.goto('https://recruit.navercorp.com/rcrt/list.do', wait_until='networkidle', timeout=40000)
            pg.wait_for_selector('.card_title', timeout=15000)
            for a in pg.query_selector_all('a.card_link'):
                m = re.search(r'show\(\D*(\d+)', a.get_attribute('onclick') or '')
                t = a.query_selector('.card_title')
                if not (m and t): continue
                info = ' '.join(x.inner_text().strip() for x in a.query_selector_all('.info_text'))
                out.append(dict(src_id=m.group(1), title=t.inner_text().strip(), url=f'https://recruit.navercorp.com/rcrt/view.do?annoId={m.group(1)}&lang=ko',
                                location='대한민국', postedAt='', desc=info))
        finally:
            b.close()
    return out

FETCH = {'kakao': fetch_kakao, 'kt': fetch_kt, 'hyundai': fetch_hyundai, 'lg': fetch_lg, 'sk': fetch_sk, 'naver': fetch_naver,'recruiter': fetch_recruiter,'hanwhain': fetch_hanwhain, 'greenhouse': fetch_greenhouse, 'lever': fetch_lever, 'ashby': fetch_ashby, 'amazon': fetch_amazon}

def collect_jobs(companies, prev_jobs):
    jobs = {j['id']: j for j in prev_jobs}
    src_status, new_n, chg_n, closed_n = {}, 0, 0, 0
    for c in companies:
        js = c.get('jobSource')
        if not js: continue
        try:
            seen = set()
            for r in FETCH[js['type']](c):
                if not wanted(r['title'], r['location'], bool(js.get('keepPool'))): continue
                jid = f"{c['id']}:{r['src_id']}"; seen.add(jid)
                desc = r['desc'][:(2500 if is_kr(r['location']) else 1200)]
                h = hashlib.sha1((r['title'] + r['location'] + desc).encode()).hexdigest()[:12]
                old = jobs.get(jid)
                rec = dict(id=jid, companyId=c['id'], company=c['name'], title=r['title'], url=r['url'], location=r['location'], kr=is_kr(r['location']),
                           postedAt=r['postedAt'], description=desc, techStack=techs(r['title'] + ' ' + desc), hash=h, status='open',
                           firstSeen=old['firstSeen'] if old else TODAY, updatedAt=TODAY if (old and old['hash'] != h) else (old or {}).get('updatedAt', ''), closedAt='')
                if not old: new_n += 1
                elif old['hash'] != h or old.get('status') == 'closed': chg_n += 1 if old['hash'] != h else 0
                jobs[jid] = rec
            # 이번에 성공적으로 가져온 소스에서만 '사라진 공고'를 마감 처리
            for jid, j in jobs.items():
                if j['companyId'] == c['id'] and jid not in seen and j['status'] == 'open':
                    j['status'] = 'closed'; j['closedAt'] = TODAY; closed_n += 1
            src_status[c['id']] = {'ok': True, 'count': len(seen)}
        except Exception as e:
            src_status[c['id']] = {'ok': False, 'error': str(e)[:120]}  # 다른 소스에 영향 없음
    # 마감 후 30일 지난 공고 삭제
    cutoff = (NOW - timedelta(days=30)).strftime('%Y-%m-%d')
    jobs = {k: v for k, v in jobs.items() if not (v['status'] == 'closed' and v['closedAt'] and v['closedAt'] < cutoff)}
    return sorted(jobs.values(), key=lambda j: (j['companyId'], j['id'])), src_status, dict(new=new_n, changed=chg_n, closed=closed_n)

# ---------- 채용 안내 페이지 변경 감지 ----------
def collect_watch(companies, prev):
    out, status = dict(prev), {}
    for c in companies:
        u = c.get('watchUrl')
        if not u: continue
        try:
            text = clean_text(get(u).text)
            h = hashlib.sha1(text.encode()).hexdigest()[:12]
            old = prev.get(c['id'])
            out[c['id']] = {'url': u, 'hash': h, 'checkedAt': TODAY, 'changedAt': (TODAY if old and old['hash'] != h else (old or {}).get('changedAt', ''))}
            status[c['id']] = {'ok': True}
        except Exception as e:
            status[c['id']] = {'ok': False, 'error': str(e)[:120]}
    return out, status

# ---------- 합격 후기 링크 (네이버·카카오 공식 블로그 검색 API) ----------
# 제목·링크·요약 일부·작성일만 저장한다. 블로그 본문은 가져오지 않는다. 키가 없으면 건너뛴다.
def _plain(s):
    import html
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', html.unescape(s or ''))).strip()

def collect_reviews(companies, prev):
    import os
    nid, nsec, kkey = os.environ.get('NAVER_CLIENT_ID'), os.environ.get('NAVER_CLIENT_SECRET'), os.environ.get('KAKAO_REST_API_KEY')
    if not (nid and nsec) and not kkey:
        return prev, {'_': {'ok': False, 'error': 'API 키 없음(NAVER_CLIENT_ID/SECRET, KAKAO_REST_API_KEY) - 건너뜀'}}
    out, status = dict(prev), {}
    for c in companies:
        items, errs = {}, []
        for q in (f"{c['name']} 합격 후기", f"{c['name']} 면접 후기"):
            if nid and nsec:
                try:
                    r = requests.get('https://openapi.naver.com/v1/search/blog.json', params={'query': q, 'display': 20, 'sort': 'date'},
                                     headers={'X-Naver-Client-Id': nid, 'X-Naver-Client-Secret': nsec}, timeout=15)
                    r.raise_for_status()
                    for it in r.json().get('items', []):
                        d = it.get('postdate', ''); d = f"{d[:4]}-{d[4:6]}-{d[6:]}" if len(d) == 8 else ''
                        items[it['link']] = dict(title=_plain(it['title']), link=it['link'], snippet=_plain(it['description']), blog=it.get('bloggername', ''), date=d, src='naver')
                except Exception as e: errs.append('naver:' + str(e)[:60])
                time.sleep(0.15)
            if kkey:
                try:
                    r = requests.get('https://dapi.kakao.com/v2/search/blog', params={'query': q, 'size': 20, 'sort': 'recency'}, headers={'Authorization': 'KakaoAK ' + kkey}, timeout=15)
                    r.raise_for_status()
                    for it in r.json().get('documents', []):
                        items.setdefault(it['url'], dict(title=_plain(it['title']), link=it['url'], snippet=_plain(it['contents']), blog=it.get('blogname', ''), date=(it.get('datetime') or '')[:10], src='kakao'))
                except Exception as e: errs.append('kakao:' + str(e)[:60])
                time.sleep(0.15)
        key = re.sub(r'\(.*?\)|주식회사|㈜', '', c['name']).strip().lower()
        rows = [v for v in items.values() if key in (v['title'] + v['snippet']).lower() and re.search(r'합격|후기|면접|서류|전형|코딩테스트|코테', v['title'] + v['snippet'])]
        rows.sort(key=lambda v: v['date'], reverse=True)
        if rows or not errs: out[c['id']] = {'fetchedAt': TODAY, 'items': rows[:12]}
        status[c['id']] = {'ok': not errs, **({'error': '; '.join(errs)} if errs else {}), 'count': len(rows)}
    return out, status

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    started = time.time()
    companies = json.loads((ROOT / 'scripts' / 'companies.json').read_text(encoding='utf-8'))
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    talent, t_st, watch, w_st, jobs, j_st, stats = load('talent.json', {}), {}, load('watch.json', {}), {}, load('jobs.json', []), {}, dict(new=0, changed=0, closed=0)
    if only in ('all', 'talent'): talent, t_st = collect_talent(companies, talent)
    if only in ('all', 'watch'): watch, w_st = collect_watch(companies, watch)
    if only in ('all', 'jobs'): jobs, j_st, stats = collect_jobs(companies, jobs)
    reviews, r_st = load('reviews.json', {}), {}
    if only in ('all', 'reviews'): reviews, r_st = collect_reviews(companies, reviews)
    public = [{k: v for k, v in c.items() if k != 'jobSource'} | {'autoJobs': bool(c.get('jobSource'))} for c in companies]
    for name, payload in [("companies.json", public), ("talent.json", talent), ("watch.json", watch), ("jobs.json", jobs), ("reviews.json", reviews)]:
        save_if_changed(name, payload)
    batch = load('batch.json', {'runs': []})
    run = {'at': NOW.isoformat(timespec='seconds'), 'seconds': round(time.time() - started, 1), 'mode': only, 'jobs': j_st, 'talent': t_st, 'watch': w_st, 'reviews': r_st,
           'totals': {**stats, 'open': sum(1 for j in jobs if j['status'] == 'open'), 'kr': sum(1 for j in jobs if j['status'] == 'open' and j['kr'])}}
    batch['runs'] = ([run] + batch['runs'])[:14]; batch['last'] = run
    save_if_changed('batch.json', batch)   # 실행 기록은 매번 남겨 '예약 실행 중단'을 화면에서 구분할 수 있게 한다
    print(json.dumps(run, ensure_ascii=False, indent=1))

if __name__ == '__main__':
    main()
