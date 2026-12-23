#!/usr/bin/env python3
"""Send a 15-minute ZevPdf traffic + PDF funnel report to ntfy."""
import re, collections, urllib.parse, subprocess, datetime

LOG = '/www/wwwlogs/zevpdf.com.log'
EV = '/www/wwwlogs/zevpdf-results-events.log'
NTFY = 'https://ntfy.sh/zev_root_vps6444384'

today = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).strftime('%d/%b/%Y')
pat = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+) (\S+)" (\d+) (\d+) "([^"]*)" "([^"]*)"')
html_views = result_views = landing = e404 = e5xx = 0
for line in open(LOG, encoding='utf-8', errors='replace'):
    if ('[' + today) not in line:
        continue
    m = pat.match(line)
    if not m:
        continue
    ip, ts, method, url, proto, st, sz, ref, ua = m.groups()
    if st.startswith('4'):
        e404 += 1
    if st.startswith('5'):
        e5xx += 1
    if st.startswith('2') and not re.search(r'\.(js|css|jpg|jpeg|png|gif|ico|webp|svg|xml|txt|woff2?)$', url, re.I):
        html_views += 1
        if url.startswith('/exam-results/'):
            result_views += 1
        if url == '/results' or url.startswith('/results?'):
            landing += 1

sess = collections.defaultdict(set)
ev = collections.Counter()
try:
    for line in open(EV, encoding='utf-8', errors='replace'):
        m = re.search(r'"(?:GET|POST) /results-event\?([^"]+)"', line)
        if not m:
            continue
        q = urllib.parse.parse_qs(m.group(1))
        e, s = q.get('e', [''])[0], q.get('s', [''])[0]
        ev[e] += 1
        sess[e].add(s)
except FileNotFoundError:
    pass

u_view, u_start, u_dl = len(sess['view']), len(sess['pdf_start']), len(sess['pdf_download'])
p_start = 100 * u_start / u_view if u_view else 0
p_dl = 100 * u_dl / u_view if u_view else 0
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).strftime('%H:%M EAT')
msg = (f'ZevPdf 15m report ({now}): Today HTML views {html_views:,} '
       f'(result pages {result_views:,}, /results {landing:,}) | '
       f'Telemetry unique result sessions {u_view:,} | '
       f'PDF started {u_start} ({p_start:.1f}%), downloaded {u_dl} ({p_dl:.1f}%) | '
       f'404 {e404}, 5xx {e5xx}')
subprocess.run(['curl', '-s', '-d', msg, '-H', 'Tags: bar_chart', NTFY],
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20)
print(msg)
