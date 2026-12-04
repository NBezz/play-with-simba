# A first look at a neural evaluation: a small network (768 piece-square inputs → 64 → 1) is trained on the
# Stockfish-scored positions and compared, on positions it has not seen, with the hand-written evaluation.
# usage: node test/hce-dump.mjs data/sf-*.txt > data/hce.txt ; python3 test/nn-probe.py data/sf-0.txt data/sf-1.txt
import sys, numpy as np
from sklearn.neural_network import MLPRegressor
rows = [l.rstrip('\n').split('|', 1) for f in sys.argv[1:] for l in open(f)]
hce = np.array([float(x) for x in open('data/hce.txt').read().split()])
assert len(hce) == len(rows)
P = 'PNBRQKpnbrqk'
X = np.zeros((len(rows), 768), np.float32); y = np.zeros(len(rows), np.float32); stm = np.zeros(len(rows), bool)
for i, (cp, fen) in enumerate(rows):
    board, side = fen.split()[:2]; w = side == 'w'; stm[i] = w
    r, f = 7, 0
    for ch in board:
        if ch == '/': r -= 1; f = 0
        elif ch.isdigit(): f += int(ch)
        else:
            k = P.index(ch); sq = r * 8 + f
            if not w: k = (k + 6) % 12; sq ^= 56     # always seen from the side to move
            X[i, k * 64 + sq] = 1; f += 1
    y[i] = (1 if w else -1) * float(cp)
sig = lambda cp: 1 / (1 + 10 ** (-np.clip(cp, -2000, 2000) / 400))
t = sig(y); hold = np.arange(len(rows)) % 5 == 0
net = MLPRegressor(hidden_layer_sizes=(64,), max_iter=40, early_stopping=True, random_state=1, batch_size=512)
net.fit(X[~hold], t[~hold])
p_nn = np.clip(net.predict(X[hold]), 0, 1)
h = np.where(stm, hce, -hce)
best = min(((np.mean((sig(k * h[hold]) - t[hold]) ** 2), k) for k in np.arange(.4, 1.6, .05)))
print('positions', len(rows), 'held back', int(hold.sum()))
print('error of the hand-written evaluation (best scale %.2f): %.5f' % (best[1], best[0]))
print('error of the small network:                          %.5f' % np.mean((p_nn - t[hold]) ** 2))
print('error of "always level":                             %.5f' % np.mean((.5 - t[hold]) ** 2))
