# Trains Simba's small neural evaluation (NNUE-style) on "cp|fen" rows (cp from White's side).
#
# Network: 768 inputs per side (piece type × colour × square, seen from that side) → H hidden units with shared
# weights for both sides → [side to move, other side] clipped to 0..1 → one output in centipawns.
# The loss compares win chances, sigmoid(cp / 400), so a 50-cp error matters more in a level position than at +9.
# A fifth of the rows (whole runs of 2000, so no game is split) is held back; the script prints the held-back error next to the hand-written evaluation's
# (data/hce.txt from test/hce-dump.mjs, when it matches the files given) and writes the weights as JSON for the engine.
#
# usage: python3 scripts/nnue-train.py out.json data/sf-*.txt [--hidden 64] [--epochs 20] [--hce data/hce.txt]
import sys, json, argparse, math, random
import numpy as np, torch

ap = argparse.ArgumentParser()
ap.add_argument('out')
ap.add_argument('files', nargs='+')
ap.add_argument('--hidden', type=int, default=64)
ap.add_argument('--epochs', type=int, default=20)
ap.add_argument('--batch', type=int, default=1024)
ap.add_argument('--lr', type=float, default=2e-3)
ap.add_argument('--hce', default='')
a = ap.parse_args()
torch.manual_seed(1); random.seed(1); np.random.seed(1)

P = 'PNBRQKpnbrqk'
def features(fen):
    board, side = fen.split()[:2]
    us, them = [], []
    r, f = 7, 0
    for ch in board:
        if ch == '/': r -= 1; f = 0; continue
        if ch.isdigit(): f += int(ch); continue
        k = P.index(ch); t, white = k % 6, k < 6; sq = r * 8 + f
        # White's view: own pieces 0..5, other side 6..11, squares as they are
        w = (t + (0 if white else 6)) * 64 + sq
        # Black's view: colours swapped, board turned over
        b = (t + (6 if white else 0)) * 64 + (sq ^ 56)
        us.append(w); them.append(b); f += 1
    return (us, them) if side == 'w' else (them, us)

# Rows are read once into compact arrays: up to 32 feature numbers per side per position (int16), with offsets.
cps, stm_list = [], []
parts_s, parts_o, len_s, len_o, buf_s, buf_o = [], [], [], [], [], []
def flush():
    parts_s.append(np.asarray(buf_s, np.int16)); parts_o.append(np.asarray(buf_o, np.int16)); buf_s.clear(); buf_o.clear()
for f in a.files:
    for line in open(f):
        c, fen = line.rstrip('\n').split('|', 1)
        s, o = features(fen)
        cps.append(float(c)); stm_list.append(fen.split()[1] == 'w')
        buf_s.extend(s); buf_o.extend(o); len_s.append(len(s)); len_o.append(len(o))
        if len(cps) % 500_000 == 0:
            flush(); print('read', len(cps), file=sys.stderr)
flush()
s_flat = np.concatenate(parts_s); o_flat = np.concatenate(parts_o); del parts_s, parts_o
s_off = np.concatenate([[0], np.cumsum(np.asarray(len_s, np.int64))]); o_off = np.concatenate([[0], np.cumsum(np.asarray(len_o, np.int64))]); del len_s, len_o
n = len(cps)
cp_white = np.asarray(cps, np.float32); stm_white = np.asarray(stm_list); del cps, stm_list
y = np.where(stm_white, cp_white, -cp_white).astype(np.float32)  # from the side to move
print('positions', n, file=sys.stderr)

# whole runs of 2000 rows are held back together, so positions of one game never sit on both sides
hold = (np.arange(n) // 2000) % 5 == 0
train_ids, hold_ids = np.where(~hold)[0], np.where(hold)[0]

def gather(flat, off, ids):
    lens = off[ids + 1] - off[ids]
    starts = np.repeat(off[ids], lens) + (np.arange(lens.sum()) - np.repeat(np.cumsum(lens) - lens, lens))
    return torch.from_numpy(flat[starts].astype(np.int64)), torch.from_numpy(np.concatenate([[0], np.cumsum(lens)[:-1]]).astype(np.int64))

def batch(ids):
    sf, so = gather(s_flat, s_off, ids); of, oo = gather(o_flat, o_off, ids)
    return sf, so, of, oo, torch.from_numpy(y[ids])

class Net(torch.nn.Module):
    def __init__(self, h):
        super().__init__()
        self.ft = torch.nn.EmbeddingBag(768, h, mode='sum')
        self.ft_bias = torch.nn.Parameter(torch.zeros(h))
        self.out = torch.nn.Linear(2 * h, 1)
        torch.nn.init.normal_(self.ft.weight, 0, 0.05)
    def forward(self, sf, so, of, oo):
        a = torch.clamp(self.ft(sf, so) + self.ft_bias, 0, 1)
        b = torch.clamp(self.ft(of, oo) + self.ft_bias, 0, 1)
        return self.out(torch.cat([a, b], 1)).squeeze(1) * 600  # centipawns

net = Net(a.hidden)
opt = torch.optim.Adam(net.parameters(), lr=a.lr)
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, a.epochs)
wdl = lambda cp: torch.sigmoid(cp / 400)

def error(ids):
    net.eval(); e = 0.0
    with torch.no_grad():
        for k in range(0, len(ids), 8192):
            sf, so, of, oo, t = batch(ids[k:k + 8192])
            e += float(((wdl(net(sf, so, of, oo)) - wdl(t)) ** 2).sum())
    net.train(); return e / len(ids)

for ep in range(a.epochs):
    np.random.shuffle(train_ids)
    for k in range(0, len(train_ids), a.batch):
        sf, so, of, oo, t = batch(train_ids[k:k + a.batch])
        loss = ((wdl(net(sf, so, of, oo)) - wdl(t)) ** 2).mean()
        opt.zero_grad(); loss.backward(); opt.step()
    sched.step()
    print(f'epoch {ep + 1}: held-back error {error(hold_ids):.5f}', file=sys.stderr)

net_err = error(hold_ids)
if a.hce:
    h = np.array([float(x) for x in open(a.hce).read().split()][:n], np.float32)
    if len(h) == n:
        h = np.where(stm_white, h, -h)
        sig = lambda v: 1 / (1 + 10 ** (-v / 400))
        best = min((float(np.mean((sig(k * h[hold]) - sig(y[hold])) ** 2)), k) for k in np.arange(.5, 2.01, .05))
        print(f'hand-written evaluation on the same held-back rows: {best[0]:.5f} (scale {best[1]:.2f})', file=sys.stderr)
print(f'network: {net_err:.5f}', file=sys.stderr)

W = net.ft.weight.detach().numpy(); B = net.ft_bias.detach().numpy()
O = net.out.weight.detach().numpy()[0] * 600; OB = float(net.out.bias.detach()) * 600
json.dump({'hidden': a.hidden, 'ft': [round(float(x), 5) for x in W.ravel()], 'ftBias': [round(float(x), 5) for x in B],
           'out': [round(float(x), 4) for x in O], 'outBias': round(OB, 3), 'heldBackError': round(net_err, 6), 'positions': n},
          open(a.out, 'w'))
print('written', a.out, file=sys.stderr)
