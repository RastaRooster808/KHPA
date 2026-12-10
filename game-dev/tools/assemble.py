"""Join game/src/ into game/puna.js in the order of game/src/manifest.txt (v3.7). No dependencies, no transpiling: the files are
plain ES5 pieces of one closure. --check exits 1 if game/puna.js is out of date (for CI)."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
G = next(os.path.join(HERE, d, 'game') for d in ('..', os.path.join('..', '..')) if os.path.isfile(os.path.join(HERE, d, 'game', 'src', 'manifest.txt')))   # tools/ beside game/, or game-dev/tools/ in the site repo
names = [l.split('#')[0].strip() for l in open(os.path.join(G, 'src', 'manifest.txt'), encoding='utf-8')]
names = [n for n in names if n]
out = ''.join(open(os.path.join(G, 'src', n), encoding='utf-8').read() for n in names)
dst = os.path.join(G, 'puna.js')
if '--check' in sys.argv:
    cur = open(dst, encoding='utf-8').read() if os.path.exists(dst) else ''
    if cur != out: print('game/puna.js is out of date: run python3 tools/assemble.py'); sys.exit(1)
    print('game/puna.js is up to date (%d files)' % len(names)); sys.exit(0)
open(dst, 'w', encoding='utf-8').write(out)
print('game/puna.js', len(out.encode('utf-8')), 'bytes from', len(names), 'files')
