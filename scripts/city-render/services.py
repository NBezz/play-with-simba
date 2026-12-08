# The service buildings of «Город на доске», each with its white chess piece standing at the front, by day and at night.
# Café, library and stadium are built by index.html; the skate park and the tram come from Kenney (CC0); the pieces from
# KayKit Board Game Bits (CC0).
import json, os, subprocess, sys
P = lambda k: f'kaykit/boardgame/chess_white_{k}.gltf'
SVC = {
  'cafe': [['proc:cafe', 0, 0], [P('king'), .86, .1, 0, .42]],
  'library': [['proc:library', 0, 0], [P('bishop'), .82, .72, 0, .42]],
  'stadium': [['proc:stadium', 0, 0], [P('queen'), .84, .78, 0, .42]],
  'skate': [['kenney/skate/floor-concrete.glb', -.5, -.5], ['kenney/skate/floor-concrete.glb', .5, -.5], ['kenney/skate/floor-concrete.glb', -.5, .5],
            ['kenney/skate/floor-concrete.glb', .5, .5], ['kenney/skate/half-pipe.glb', -.5, -.5, 0], ['kenney/skate/half-pipe.glb', .5, -.5, 0],
            ['kenney/skate/ramp.glb', .5, .5, 180], ['kenney/skate/rail-low.glb', -.3, .4, 0], ['kenney/skate/character-skate-girl.glb', -.1, 0, 25, .55],
            [P('knight'), -.8, .75, -25, .42]],
  'tram': [['kenney/train/railroad-straight.glb', 0, .1, 90, .5], ['kenney/train/train-tram-modern.glb', 0, .1, 90, .6], [P('rook'), -.78, .82, 0, .42]],
}
only = sys.argv[1:] or None
jobs = [{'name': f'svc-{k}-{t}', 'models': m, 'opt': {'az': 20, 'el': 34, 'fit': 1.8, **({'night': True} if t == 'n' else {})}}
        for k, m in SVC.items() if not only or k in only for t in 'dn']
here = os.path.dirname(os.path.abspath(__file__)); os.makedirs(os.path.join(here, 'out'), exist_ok=True)
subprocess.run(['python3', os.path.join(here, 'shoot.py'), json.dumps(jobs), os.path.join(here, 'out')], check=True)
