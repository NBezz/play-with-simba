# Streams a Lichess monthly game file (CC0) and keeps the first moves of rated rapid games between players of
# similar rating, for the human openings of Simba's beginner and club levels (scripts/human-openings.mjs).
# usage: curl -s <url> | python3 scripts/human-openings.py <games per band> > openings.jsonl
import sys, re, io, json, zstandard
per = int(sys.argv[1]) if len(sys.argv) > 1 else 10000
bands = [(500, 1000), (1000, 1450)]
count = {b: 0 for b in bands}
reader = io.TextIOWrapper(zstandard.ZstdDecompressor(max_window_size=2**31).stream_reader(sys.stdin.buffer), encoding='utf-8', errors='replace')
head, moves = {}, []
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
                band = next((bd for bd in bands if bd[0] <= (w + b) / 2 < bd[1]), None)
                if 'Rated Rapid' in head.get('Event', '') and base >= 600 and abs(w - b) <= 200 and band and count[band] < per:
                    text = re.sub(r'\{[^}]*\}', ' ', ' '.join(moves))
                    san = [re.sub(r'[?!]+$', '', t) for t in text.split() if not re.match(r'^\d+\.+$', t) and t not in ('1-0', '0-1', '1/2-1/2', '*')]
                    if len(san) >= 16:
                        print(json.dumps({'elo': (w + b) // 2, 'moves': ' '.join(san[:14])})); count[band] += 1
                        if all(c >= per for c in count.values()): break
            except ValueError:
                pass
            head, moves = {}, []
        continue
    moves.append(line.strip())
print(json.dumps({'counts': {f'{a}-{b}': c for (a, b), c in count.items()}}), file=sys.stderr)
