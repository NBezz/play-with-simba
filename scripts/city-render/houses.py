# The houses of «Город на доске» from KayKit City Builder Bits (CC0), in an Ashdod palette, with solar water heaters on the roofs.
import json, math, os, subprocess, sys
TYPES = {
  '1a': ('building_B_withoutBase', 0, [[-0.42, -0.25], [0.38, -0.25]]),
  '1b': ('building_A_withoutBase', 0, [[0.05, -0.25]]),
  '2a': ('building_D_withoutBase', 0, [[-0.42, -0.25], [0.4, -0.25]]),
  '2b': ('building_C_withoutBase', 0, [[0.05, -0.25]]),
  '3a': ('building_H_withoutBase', 0, [[-0.5, -0.25], [0.62, -0.2]]),
  '3b': ('building_H_withoutBase', 0, [[-0.5, -0.25], [0.62, -0.2]], -1),
}
STATES = {'d': {}, 'dl': {'em': 'em_30', 'emI': 1.0}, 'n': {'night': True}, 'nl': {'night': True, 'em': 'em_30', 'emI': 1.35}}
only = sys.argv[1:] or None
jobs = []
for k, (model, rot, duds, *mx) in TYPES.items():
    if only and k not in only: continue
    # (the heaters' points are given for the unturned house; a turned one turns them with it)
    a = math.radians(rot); dd = [[x * math.cos(a) + z * math.sin(a), -x * math.sin(a) + z * math.cos(a)] for x, z in duds]
    for st, o in STATES.items():
        flip = mx[0] if mx else 1
        jobs.append({'name': f'house-{k}-{st}', 'models': [[model, 0, 0, rot, 1, flip]], 'opt': {'centre': False, 'az': 20, 'el': 34, 'pal': 'citybits_ashdod2' if k.endswith('b') else 'citybits_ashdod', 'duds': [[x * flip, z] for x, z in dd], **o}})
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'out'), exist_ok=True)
subprocess.run(['python3', os.path.join(here, 'shoot.py'), json.dumps(jobs), os.path.join(here, 'out')], check=True)
