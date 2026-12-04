# Turns parquet files of the Lichess evaluation database (Hugging Face: Lichess/chess-position-evaluations,
# CC0) into training rows in the same "cp|fen" format as test/sf-label.mjs (cp from White's side).
#
# Kept: the deepest evaluation of each position, at least --min-depth, no mate score, |cp| <= 1500,
# not in check, and the best move is not a capture or promotion (quiet positions train the evaluation best).
# usage: python3 scripts/lichess-extract.py out.txt file1.parquet [file2.parquet ...] [--min-depth 20] [--limit N]
import sys, argparse
import pyarrow.parquet as pq
import chess

ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('files', nargs='+')
ap.add_argument('--min-depth', type=int, default=20)
ap.add_argument('--limit', type=int, default=0)
a = ap.parse_args()

best = {}  # fen -> (depth, cp, first move)
seen = 0
for path in a.files:
    f = pq.ParquetFile(path)
    for batch in f.iter_batches(batch_size=200_000, columns=['fen', 'line', 'depth', 'cp', 'mate']):
        d = batch.to_pydict()
        for fen, line, depth, cp, mate in zip(d['fen'], d['line'], d['depth'], d['cp'], d['mate']):
            seen += 1
            if mate is not None or cp is None or depth is None or int(depth) < a.min_depth or abs(cp) > 1500:
                continue
            old = best.get(fen)
            if old is None or int(depth) > old[0]:
                best[fen] = (int(depth), int(cp), (line or '').split(' ')[0])
    print(f'{path}: rows read so far {seen}, positions kept so far {len(best)}', file=sys.stderr)

kept = dropped = 0
with open(a.out, 'w') as out:
    for fen, (depth, cp, mv) in best.items():
        # Lichess FENs have no move counters; add them so every chess library reads them
        full = fen if len(fen.split()) >= 6 else fen + ' 0 1'
        try:
            b = chess.Board(full)
            m = chess.Move.from_uci(mv) if mv else None
        except ValueError:
            dropped += 1; continue
        if b.is_check() or m is None or m not in b.legal_moves or b.is_capture(m) or m.promotion:
            dropped += 1; continue
        out.write(f'{cp}|{full}\n'); kept += 1
        if a.limit and kept >= a.limit:
            break
print(f'rows read {seen}, positions {len(best)}, written {kept}, not quiet {dropped}', file=sys.stderr)
