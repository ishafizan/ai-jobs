"""Put one code after the addresses of the page's files (dash-shim.js?v=1a2b3c4d), so browsers fetch new files after a change.

GitHub Pages lets browsers keep a file for about ten minutes. Without the code, a visitor could get a new page with an old script, and it would look
broken. The code changes when any file that the page loads changes. Run it before every push that changes dashboard/, data/ or viewer/, from the
repository root:  python scripts/stamp_site.py
"""
import hashlib, re
from pathlib import Path

SHIM = Path('viewer/dash-shim.js').read_text(encoding='utf-8')
files = sorted({f'data/{p}' for p in re.findall(r"'\.\./data/([^']+)'", SHIM)} | {p.as_posix() for p in Path('dashboard').iterdir() if p.suffix in ('.js', '.html')} | {'viewer/dash-shim.js', 'viewer/counter.js', 'viewer/theme.css', 'viewer/vendor/d3.min.js', 'viewer/vendor/goatcounter-count.js'})
code = hashlib.sha256(b''.join(Path(f).read_bytes().replace(b'\r\n', b'\n') for f in files)).hexdigest()[:8]
for page in ('index.html', 'viewer/index.html'):
    p = Path(page); s = p.read_text(encoding='utf-8'); new, n = re.subn(r'\?v=\w+', '?v=' + code, s); assert n == (4 if page == 'index.html' else 3), (page, n); p.write_text(new, encoding='utf-8')
print(code, len(files), 'files')
