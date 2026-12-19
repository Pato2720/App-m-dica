"""Busca guías nuevas en PubMed y cambios en los PDF oficiales. Escribe contenido/novedades.json.
Solo publica títulos y enlaces: nunca cambia las tarjetas. Lo ejecuta GitHub cada semana."""
import json, sys, time, datetime as dt, urllib.parse as up, urllib.request as ur
from pathlib import Path
from email.utils import parsedate_to_datetime

base = Path(__file__).parent.parent / 'contenido'
rutas = json.loads((base / 'rutas.json').read_text(encoding='utf-8'))
salida = base / 'novedades.json'
antes = json.loads(salida.read_text(encoding='utf-8')) if salida.exists() else {}
hoy = dt.datetime.now(dt.timezone(dt.timedelta(hours=-6))).date().isoformat()  # hora del centro de México
fallas = 0

def pedir(url, metodo='GET'):
    for i in range(3):
        try:
            return ur.urlopen(ur.Request(url, method=metodo, headers={'User-Agent': 'Mozilla/5.0 (novedades)'}), timeout=25)
        except Exception:
            if i == 2: raise
            time.sleep(2 + 3 * i)

def ncbi(servicio, **p):
    time.sleep(.5)  # PubMed permite 3 consultas por segundo sin clave
    u = f'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/{servicio}.fcgi?' + up.urlencode({'db': 'pubmed', 'retmode': 'json', **p})
    return json.load(pedir(u))

vistos = {a['pmid']: a for a in antes.get('articulos', [])}
articulos = []
for r in rutas['rutas']:
    q = (r['pubmed'] + ' AND (practice guideline[pt] OR guideline[pt] OR consensus statement[pt] OR '
         '((guideline*[ti] OR consensus[ti]) AND systematic review[pt])) AND (english[la] OR spanish[la]) '
         'NOT (dogs[ti] OR cats[ti] OR veterinary[ti])')
    try:
        ids = ncbi('esearch', term=q, retmax=6, sort='pub_date', datetype='pdat', reldate=730)['esearchresult']['idlist']
        res = ncbi('esummary', id=','.join(ids))['result'] if ids else {}
        for i in ids:
            x = res[i]
            articulos.append({'pmid': i, 'ruta': r['id'], 'titulo': x['title'].rstrip('.'), 'revista': x['source'], 'fecha': x['pubdate'],
                              'orden': x['sortpubdate'][:10].replace('/', '-'), 'visto': vistos.get(i, {}).get('visto', hoy)})
    except Exception as e:
        fallas += 1; print('PubMed', r['id'], repr(e), file=sys.stderr)
        articulos += [a for a in antes.get('articulos', []) if a['ruta'] == r['id']]

# El IMSS no responde a los servidores de GitHub: se conserva la última comprobación hecha desde una computadora en México.
usadas = {s for r in rutas['rutas'] for c in r['cards'] for s in c['src']}
previas = {d['id']: d for d in antes.get('documentos', [])}
documentos = []
for k, (nombre, url) in rutas['fuentes'].items():
    if k not in usadas or 'imss.gob.mx' not in url: continue
    p = previas.get(k, {})
    d = {'id': k, 'nombre': nombre, 'url': url, 'modificado': p.get('modificado'), 'cambio': p.get('cambio'), 'comprobado': p.get('comprobado'), 'estado': 'ok'}
    try:
        m = pedir(url, 'HEAD').headers.get('Last-Modified')
        m = parsedate_to_datetime(m).date().isoformat() if m else None
        if m and d['modificado'] and m != d['modificado']: d['cambio'] = hoy
        d['modificado'] = m or d['modificado']
        d['comprobado'] = hoy
    except Exception as e:
        d['estado'] = 'sin respuesta'; print('IMSS', k, repr(e), file=sys.stderr)
    documentos.append(d)

if fallas == len(rutas['rutas']): sys.exit('PubMed no respondió; se conserva la versión anterior')
articulos.sort(key=lambda a: a['orden'], reverse=True)
salida.write_text(json.dumps({'revisado': hoy, 'articulos': articulos, 'documentos': documentos}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
print(len(articulos), 'artículos,', len(documentos), 'documentos')
