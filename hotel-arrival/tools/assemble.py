import os
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(H, 'scene.src.js')).read().replace('/*PEOPLE*/', open(os.path.join(H, 'people.part.js')).read())
open(os.path.join(H, 'film.js'), 'w').write(s)
