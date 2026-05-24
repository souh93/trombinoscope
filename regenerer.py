"""
regenerer.py — Extrait les photos du PDF, corrige les noms, regenere data.js
Lance: python regenerer.py
"""

import os, sys, re, json, unicodedata, shutil

try:
    from pypdf import PdfReader
except ImportError:
    print("Installation de pypdf...")
    os.system(f'{sys.executable} -m pip install pypdf')
    from pypdf import PdfReader

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_JS    = os.path.join(SCRIPT_DIR, 'public', 'js', 'data.js')
IMAGES_DIR = os.path.join(SCRIPT_DIR, 'public', 'images')
os.makedirs(IMAGES_DIR, exist_ok=True)

print("\n=== REGENERATION TROMBINOSCOPE ===\n")
PDF_PATH = input("Chemin complet vers PDFsam_merge.pdf : ").strip().strip('"').strip("'")

if not os.path.exists(PDF_PATH):
    print(f"ERREUR: fichier introuvable: {PDF_PATH}")
    sys.exit(1)

print(f"PDF trouve: {PDF_PATH}")

def ra(s):
    return unicodedata.normalize('NFD', str(s)).encode('ascii','ignore').decode('ascii').lower().strip()

def safe_filename(s):
    s = unicodedata.normalize('NFC', str(s))
    s = re.sub(r'[^A-Za-z0-9\-]', '_', s)
    s = re.sub(r'_+', '_', s).strip('_')
    return s

def norm_str(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii','ignore').decode('ascii')
    s = re.sub(r'[^a-z0-9]', '', s.lower())
    return s

def is_caps_word(w):
    w2 = unicodedata.normalize('NFD', w).encode('ascii','ignore').decode()
    w2 = re.sub(r"[-'–]", '', w2)
    return len(w2) >= 1 and w2 == w2.upper() and re.match(r'^[A-Z]+$', w2)

def is_firstname_word(w):
    return len(w) >= 2 and any(c.islower() for c in w)

def parse_names(text):
    lines = text.replace('\r','').split('\n')
    filtered = []
    for l in lines:
        l = l.strip()
        if not l: continue
        if l.startswith('Classe'): continue
        if re.match(r'^\d{2}/\d{2}/\d{4}$', l): continue
        if re.match(r'^20\d{2}', l): continue
        filtered.append(l)

    names = []
    i = 0
    while i < len(filtered):
        line = filtered[i]
        tokens = line.split()
        if not tokens:
            i += 1
            continue
        caps  = [t for t in tokens if is_caps_word(t)]
        mixed = [t for t in tokens if is_firstname_word(t)]
        if caps and mixed:
            names.append({'nom': ' '.join(caps), 'prenom': ' '.join(mixed)})
            i += 1
        elif caps and not mixed:
            surname_parts = list(caps)
            j = i + 1
            while j < len(filtered):
                nxt = filtered[j].strip()
                nxt_toks  = nxt.split()
                nxt_caps  = [t for t in nxt_toks if is_caps_word(t)]
                nxt_mixed = [t for t in nxt_toks if is_firstname_word(t)]
                if nxt_caps and not nxt_mixed:
                    surname_parts.extend(nxt_caps)
                    j += 1
                elif nxt_mixed:
                    names.append({'nom': ' '.join(surname_parts), 'prenom': nxt})
                    j += 1
                    break
                else:
                    break
            i = j
        else:
            i += 1
    return names

def get_class(text):
    for line in text.split('\n'):
        line = line.strip()
        if line.startswith('Classe'):
            return line.replace('Classe : ', '').strip()
    return None

def name_score(nom_j, prenom_j, nom_p, prenom_p):
    nj  = norm_str(nom_j or '')
    pj_parts = (prenom_j or '').split()
    pj  = norm_str(pj_parts[0]) if pj_parts else ''
    np_ = norm_str(nom_p or '')
    pp_parts = (prenom_p or '').split()
    pp_ = norm_str(pp_parts[0]) if pp_parts else ''

    if nj == np_ and pj == pp_: return 1.0
    if nj == np_ and pj and pp_ and pj[:3] == pp_[:3]: return 0.9
    if nj == np_: return 0.7
    if len(nj) >= 4 and len(np_) >= 4:
        if nj in np_ or np_ in nj:
            if pj and pp_ and pj[:3] == pp_[:3]: return 0.85
            return 0.55
    if len(nj) >= 4 and len(np_) >= 4 and nj[:4] == np_[:4]:
        if pj and pp_ and pj[:3] == pp_[:3]: return 0.75
    if '\u2026' in (nom_j or '') or '…' in (nom_j or ''):
        trunc = norm_str((nom_j or '').replace('…','').replace('\u2026',''))
        if trunc and np_.startswith(trunc) and (not pj or not pp_ or pj[:3] == pp_[:3]):
            return 0.85
    return 0.0

# Lire le PDF
print("\nLecture du PDF...")
r = PdfReader(PDF_PATH)
print(f"{len(r.pages)} pages trouvees")

# Grouper par classe
blocks = []
prev_classe = None
current = None
for pg in range(len(r.pages)):
    text = r.pages[pg].extract_text()
    classe = get_class(text)
    if classe != prev_classe:
        if current:
            blocks.append(current)
        current = {'classe': classe, 'first_page': pg, 'texts': [text]}
        prev_classe = classe
    else:
        if current:
            current['texts'].append(text)
if current:
    blocks.append(current)

print(f"{len(blocks)} classes trouvees")

# Vider images
print("\nNettoyage du dossier images...")
removed = 0
for f in os.listdir(IMAGES_DIR):
    fp = os.path.join(IMAGES_DIR, f)
    if os.path.isfile(fp):
        try:
            os.remove(fp)
            removed += 1
        except:
            pass
print(f"  {removed} anciens fichiers supprimes")

# Extraire photos
print("Extraction des photos...")
photo_map = []
total_extracted = 0

for block in blocks:
    imgs  = r.pages[block['first_page']].images
    names = parse_names('\n'.join(block['texts']))
    count = min(len(imgs), len(names))
    if len(imgs) != len(names):
        print(f"  [decalage] {block['classe']}: {len(imgs)} imgs / {len(names)} noms")
    for idx in range(count):
        name     = names[idx]
        img_data = imgs[idx].data
        nom_safe    = safe_filename(name['nom'])
        prenom_safe = safe_filename(name['prenom'])
        filename    = f"p{block['first_page']+1:03d}_{idx+1:02d}_{nom_safe}_{prenom_safe}.jpg"
        with open(os.path.join(IMAGES_DIR, filename), 'wb') as f:
            f.write(img_data)
        photo_map.append({
            'filename':   filename,
            'nom_pdf':    name['nom'],
            'prenom_pdf': name['prenom'],
            'classe_pdf': block['classe'],
            'page':       block['first_page'] + 1,
            'idx':        idx + 1
        })
        total_extracted += 1

print(f"  {total_extracted} photos extraites")

# Charger data.js
print("\nChargement de data.js...")
with open(DATA_JS, 'r', encoding='utf-8') as f:
    content = f.read()
json_str = content.replace('window.PERSONS_DATA = ', '', 1).strip()
if json_str.endswith(';'):
    json_str = json_str[:-1]
persons = json.loads(json_str)
print(f"  {len(persons)} eleves charges")

# Associer photos
print("Association photos <-> eleves...")
photos_by_classe = {}
for pm in photo_map:
    nc = norm_str(pm['classe_pdf'])
    if nc not in photos_by_classe:
        photos_by_classe[nc] = []
    photos_by_classe[nc].append(pm)

matched = 0
unmatched = 0

for p in persons:
    json_nom    = p.get('nom', '') or ''
    json_prenom = p.get('prenom', '') or ''
    json_classe = p.get('classe', '') or ''
    nc = norm_str(json_classe)

    candidates = photos_by_classe.get(nc, [])
    if not candidates:
        for pnc, pms in photos_by_classe.items():
            if nc and pnc and (nc in pnc or pnc in nc):
                candidates = pms
                break

    best_score = 0
    best_pm    = None
    for pm in candidates:
        score = name_score(json_nom, json_prenom, pm['nom_pdf'], pm['prenom_pdf'])
        if score > best_score:
            best_score = score
            best_pm    = pm

    if best_pm and best_score >= 0.55:
        p['img']              = best_pm['filename']
        p['nom_display']      = best_pm['nom_pdf']
        p['prenom_display']   = best_pm['prenom_pdf']
        matched += 1
    else:
        p['img']              = ''
        p['nom_display']      = json_nom
        p['prenom_display']   = json_prenom
        unmatched += 1

    # Enrichit search_text avec les deux variantes de nom
    st = p.get('st', '')
    extras = ' '.join(filter(None, [
        ra(p['nom_display']), ra(p['prenom_display']),
        ra(json_nom), ra(json_prenom)
    ]))
    if extras not in st:
        p['st'] = st + ' ' + extras

print(f"  Associes  : {matched}/{len(persons)} ({matched/len(persons)*100:.1f}%)")
print(f"  Sans photo: {unmatched}")

# Sauvegarder
print("\nSauvegarde de data.js...")
shutil.copy2(DATA_JS, DATA_JS + '.backup')
new_content = 'window.PERSONS_DATA = ' + json.dumps(persons, ensure_ascii=False) + ';\n'
with open(DATA_JS, 'w', encoding='utf-8') as f:
    f.write(new_content)
print(f"  Sauvegarde ({len(new_content)/1024/1024:.1f} Mo)")

print(f"""
╔══════════════════════════════════════════════╗
║  TERMINE !                                  ║
║  Photos extraites : {total_extracted:<24} ║
║  Eleves associes  : {matched}/{len(persons)} ({matched/len(persons)*100:.0f}%)              ║
║  Sans photo       : {unmatched:<24} ║
╚══════════════════════════════════════════════╝
Relance: npm start
""")
