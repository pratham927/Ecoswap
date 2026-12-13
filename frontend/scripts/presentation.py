"""Run from the repository root with python3 frontend/scripts/presentation.py."""
import json
import re
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root))
from api.app import app, model, DOWNLOADS

frontend = root / 'frontend'
dist = frontend / 'dist'
m = model()
with app.test_client() as client:
    snapshot = {path: client.get('/api/' + path).get_json() for path in ['catalogue','research']}
snapshot['candidates'] = {source:m.candidates(source) for source in m.ingredients}
snapshot['downloads'] = {name:(root/'results'/name).read_text() for name in DOWNLOADS}

subprocess.run(['npm','run','build'],cwd=frontend,check=True)
html = (dist/'index.html').read_text()
assets = dist/'assets'
import base64
bundle = next(assets.glob('index-*.js')).read_text()
for photo in assets.glob('*.webp'):
    bundle = bundle.replace('/assets/'+photo.name, 'data:image/webp;base64,'+base64.b64encode(photo.read_bytes()).decode())
html = re.sub(r' *<link [^>]*>| *<script .*?</script>', '', html)
html = html.replace('</head>', '<style>'+next(assets.glob('index-*.css')).read_text()+'</style></head>')
payload = json.dumps(snapshot,separators=(',',':')).replace('<',r'\u003c')
html = html.replace('</body>', '<script type="application/json" id="snapshot">'+payload+'</script><script type="module">'+bundle.replace('</script',r'<\/script')+'</script></body>')
(root/'EcoSwap-Presentation.html').write_text(html)
