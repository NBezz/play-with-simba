# The town's gifts and the level's obstacles in 3D, by day and at night: the villa, Ashdod's lighthouse, the Ferris
# wheel, Simba's golden statue, the observatory, the club house, a palm, a fountain and roadworks.
# Buildings are made by index.html; the palm, fountain, roadworks and cat are Kenney (CC0).
import json, os, subprocess, sys
K = lambda m: f'kenney/{m}.glb'
GIFTS = {
  'villa': ([['proc:villa', 0, 0]], 1.8),
  'lighthouse': ([['proc:lighthouse', 0, 0]], 1.7),
  'wheel': ([['proc:wheel', 0, 0]], 1.5),
  'statue': ([['proc:plinth', 0, 0], [K('pets/animal-cat'), 0, 0, 0, .36]], 1.3, {'lift': {K('pets/animal-cat'): .64}, 'gold': [K('pets/animal-cat')]}),
  'observatory': ([['proc:observatory', 0, 0]], 1.7),
  'club': ([['proc:club', 0, 0]], 1.8),
  'palm': ([[K('pirate/palm-detailed-straight'), -.15, -.1, 0, 1], [K('pirate/palm-detailed-bend'), .3, .25, 120, .8]], 1.2),
  'fountain': ([[K('fantasy/fountain-round-detail'), 0, 0]], 1.5),
  'works': ([[K('roads/construction-barrier'), 0, 0, 0, 1], [K('roads/construction-cone'), -.16, .1, 0, 1], [K('roads/construction-cone'), .16, .12, 0, 1], [K('roads/construction-light'), .2, -.06, 0, 1]], 1.5),
}
only = sys.argv[1:] or None
jobs = []
for k, (models, fit, *extra) in GIFTS.items():
    if only and k not in only: continue
    for t in 'dn':
        jobs.append({'name': f'gift-{k}-{t}', 'models': models, 'opt': {'az': 20, 'el': 34, 'fit': fit, **(extra[0] if extra else {}), **({'night': True} if t == 'n' else {})}})
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'out'), exist_ok=True)
subprocess.run(['python3', os.path.join(here, 'shoot.py'), json.dumps(jobs), os.path.join(here, 'out')], check=True)
