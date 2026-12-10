# Is a skin complete? Lists the keys of skin.json that src/city-sprites.js (or a skin's index) lacks.
import itertools, json, os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
spec = json.load(open(os.path.join(here, 'skin.json')))
have = set(re.findall(r"'([a-z0-9-]+)': \[", open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '../../src/city-sprites.js')).read()))
def expand(p):
    m = re.search(r'\{([^}]*)\}', p)
    if not m: return [p]
    a = m.group(1); opts = [str(i) for i in range(int(a.split('..')[0]), int(a.split('..')[1]) + 1)] if '..' in a else a.split(',')
    return [x for o in opts for x in expand(p[:m.start()] + o + p[m.end():])]
want = [k for group in spec['keys'].values() for p in group for k in expand(p)]
missing = [k for k in want if k not in have]
print(f'{len(want) - len(missing)} of {len(want)} pictures present' + (': missing ' + ', '.join(missing) if missing else ''))
sys.exit(1 if missing else 0)
