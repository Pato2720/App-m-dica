"""Revisa contenido/rutas.json antes de publicar. Uso: python scripts/validar.py"""
import json, sys
from pathlib import Path
d = json.loads((Path(__file__).parent.parent / 'contenido' / 'rutas.json').read_text(encoding='utf-8'))
mal, ids = [], set()
for r in d['rutas']:
    for k in ('id', 'name', 'c', 'on', 'sub', 'pubmed', 'cards'):
        if not r.get(k): mal.append(f"ruta {r.get('id')}: falta {k}")
    for c in r['cards']:
        e = lambda t: mal.append(f"{c.get('id')}: {t}")
        if c['id'] in ids: e('id repetido')
        ids.add(c['id'])
        if not c.get('h') or not c.get('ph'): e('falta título o fase')
        for s in c.get('src') or [e('sin fuente')]:
            if s and s not in d['fuentes']: e(f'fuente desconocida {s}')
        t = c['t']
        if t == 'quiz':
            if not (c.get('q') and c.get('f') and len(c['o']) >= 2 and 0 <= c['a'] < len(c['o'])): e('pregunta incompleta')
        elif t == 'video':
            if not c['sc'] or any(len(s) < 2 for s in c['sc']): e('escenas incompletas')
        elif t == 'yt':
            if len(c['yt']) != 11 or not c['ini'] < c['fin'] or not c.get('canal'): e('video incompleto')
        elif t in ('ask', 'steps'):
            if any(len(x) != 2 for x in c['x']): e('lista incompleta')
        elif t == 'ddx':
            if any(len(g) != 2 or any(len(x) != 2 for x in g[1]) for g in c['x']): e('grupos incompletos')
        else: e(f'tipo desconocido {t}')
print('\n'.join(mal) or f"Contenido correcto: {len(d['rutas'])} rutas, {len(ids)} tarjetas")
sys.exit(bool(mal))
