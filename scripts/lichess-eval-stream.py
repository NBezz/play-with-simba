# Reads the Lichess evaluation database (database.lichess.org/lichess_db_eval.jsonl.zst, CC0) as a stream on stdin
# (already decompressed) and writes training rows in the "cp|fen" format of data/sf-*.txt (cp from White's side).
# Kept, as in scripts/lichess-extract.py: the deepest evaluation, depth >= --min-depth, no mate, |cp| <= 1500,
# not in check, best move neither a capture nor a promotion (quiet positions train the evaluation best).
# usage: curl -sL .../lichess_db_eval.jsonl.zst | zstd -dc | python3 scripts/lichess-eval-stream.py out.txt --limit 5000000
import sys, json, argparse
import chess
ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('--min-depth', type=int, default=20)
ap.add_argument('--limit', type=int, default=0)
a = ap.parse_args()
kept = seen = 0
with open(a.out, 'w') as out:
    for line in sys.stdin:
        seen += 1
        try: d = json.loads(line)
        except ValueError: continue
        ev = max(d.get('evals', []), key=lambda e: e.get('depth', 0), default=None)
        if not ev or ev.get('depth', 0) < a.min_depth or not ev.get('pvs'): continue
        pv = ev['pvs'][0]
        if 'cp' not in pv or abs(pv['cp']) > 1500: continue
        fen = d['fen'] + ' 0 1' if d['fen'].count(' ') == 3 else d['fen']
        try:
            b = chess.Board(fen)
            if b.is_check(): continue
            mv = chess.Move.from_uci(pv['line'].split()[0])
            if b.is_capture(mv) or mv.promotion: continue
        except Exception: continue
        out.write(f"{pv['cp']}|{fen}\n")
        kept += 1
        if kept % 500000 == 0: print('kept', kept, 'of', seen, file=sys.stderr, flush=True)
        if a.limit and kept >= a.limit: break
print('done: kept', kept, 'of', seen, file=sys.stderr)
