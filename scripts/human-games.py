# Streams the start of a Lichess monthly game file (CC0) and keeps rapid games between players of similar rating,
# a fixed number per rating band, as JSON lines: {"elo": [white, black], "moves": "e4 e5 ..."}.
# usage: curl -s <url> | python3 scripts/human-games.py <per band> > games.jsonl
import sys, re, io, json, zstandard
per = int(sys.argv[1]) if len(sys.argv) > 1 else 200
bands = [(700, 900), (900, 1100), (1100, 1300), (1300, 1500), (1500, 1700)]
count = {b: 0 for b in bands}
reader = io.TextIOWrapper(zstandard.ZstdDecompressor(max_window_size=2**31).stream_reader(sys.stdin.buffer), encoding='utf-8', errors='replace')
head, moves = {}, []
def done():
    if all(c >= per for c in count.values()): sys.exit(0)
for line in reader:
    if line.startswith('['):
        m = re.match(r'\[(\w+) "(.*)"\]', line)
        if m: head[m.group(1)] = m.group(2)
        continue
    if not line.strip():
        if moves:
            try:
                w, b = int(head.get('WhiteElo', 0)), int(head.get('BlackElo', 0))
                tc = head.get('TimeControl', '-')
                base = int(tc.split('+')[0]) if '+' in tc else 0
                ok = 'Rated Rapid' in head.get('Event', '') and base >= 600 and abs(w - b) <= 150 and head.get('Termination') == 'Normal'
                band = next((bd for bd in bands if bd[0] <= (w + b) / 2 < bd[1]), None)
                if ok and band and count[band] < per:
                    text = re.sub(r'\{[^}]*\}', ' ', ' '.join(moves))
                    san = [t for t in text.split() if not re.match(r'^\d+\.+$', t) and t not in ('1-0', '0-1', '1/2-1/2', '*')]
                    san = [re.sub(r'[?!]+$', '', t) for t in san]
                    if len(san) >= 30:
                        print(json.dumps({'elo': [w, b], 'moves': ' '.join(san)})); count[band] += 1; done()
            except ValueError:
                pass
            head, moves = {}, []
        continue
    moves.append(line.strip())
print(json.dumps({'counts': {f'{a}-{b}': c for (a, b), c in count.items()}}), file=sys.stderr)
