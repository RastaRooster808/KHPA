"""Build the single-file playable artifact (artifact/puna-prototype.html) from game/puna.html and its scripts.
Links that point at other KHPA.io pages are removed or made absolute, since the single file runs on its own."""
import sys, re
import os
HERE = os.path.dirname(os.path.abspath(__file__))
G = next(os.path.join(HERE, d, 'game') + os.sep for d in ('..', os.path.join('..', '..')) if os.path.isfile(os.path.join(HERE, d, 'game', 'puna.html')))   # tools/ beside game/, or game-dev/tools/ in the site repo
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(G.rstrip(os.sep)), 'dist', 'puna-prototype.html')   # default: dist/ beside game/
ORDER = ['iziah-data.js', 'iziah.js', 'archive-links.js', 'history-markers.js', 'story.js', 'crew-lab.js', 'crew-net.js', 'touch-kit.js', 'kula-mele.js', 'honolii-surf.js', 'chicken-run.js', 'coqui-patrol.js', 'kins-lei.js', 'area-music.js', 'reef-snorkel.js', 'moa-battle.js', 'kona-fun.js', 'moa-fight.js', 'lele-moa.js', 'african-kung-fu.js', 'sea-salt.js', 'art.js', 'puna.js']
h = open(G + 'puna.html', encoding='utf-8').read()
zoom = re.search(r'<script>\n/\* v4\.7: keep the game at 1x[\s\S]*?</script>\n', h)   # v4.7: the iPad zoom guard lives in the head; keep it
assert zoom, 'zoom guard missing'
h = h[:h.find('<script>\n  /* Load the self-hosted')]
h = h[h.find('<style>'):]   # drop doctype/head metas; the publisher adds its own skeleton
h = '<title>Puna Prototype</title>\n' + zoom.group(0) + h
def rep(o, n):
    global h
    assert h.count(o) == 1, o[:60]
    h = h.replace(o, n)
rep('html, body { margin:0; height:100%; overflow:hidden;', 'html, body { margin:0; height:100%; background:#a9d6ee; overflow:hidden;')
rep('</head>\n<body>\n', '')
h = re.sub(r'<a id="back" class="btn panel" href="\.\./explore\.html">[^<]*</a>\n', '\n', h)
h = re.sub(r'<a id="fb" class="btn panel" href="\.\./survey\.html[^"]*">Feedback</a>\n', '\n', h)
h = re.sub(r'    <p class="qfb-more"><a id="qfb-survey" href="\.\./survey\.html[^"]*">[^<]*</a></p>\n', '', h)   # v2.2: no survey page beside the single file
h = h.replace('href="../government-documents.html" target="_blank"', 'href="https://khpa.io/government-documents.html" target="_blank"')
done_old = re.search(r'    <div class="actions">\n      <a class="btn alt" href="\.\./survey\.html[^"]*">Take the Playtest Survey</a>\n      <button id="d-close" class="btn">Keep Exploring</button>\n(?:      <a class="btn" href="zoom/">Color the Zoom Book</a>\n)?      <a class="btn" href="\.\./explore\.html">Back to Explore the ʻĀina</a>\n      <a class="btn" href="\.\./government-documents\.html">Government Documents</a>\n    </div>', h)
assert done_old
h = h.replace(done_old.group(0), '    <p>Playtester? Send your feedback to <b style="user-select:all">info@rastarooster.com</b>: your device, what worked, what broke, and what we should add next.</p>\n    <div class="actions">\n      <button id="d-close" class="btn alt">Keep Exploring</button>\n    </div>')
assert '../' not in re.sub(r'<script[\s\S]*?</script>', '', h), 'relative link left in the single file'
out = h + '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n'
for f in ORDER:
    js = open(G + f, encoding='utf-8').read()
    assert '</script' not in js, f
    out += '<script>\n' + js + '\n</script>\n'
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(out)
print(OUT, len(out.encode('utf-8')), 'bytes')
