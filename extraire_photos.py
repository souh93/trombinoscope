import sys
import os

try:
    from pypdf import PdfReader
except ImportError:
    os.system('pip install pypdf')
    from pypdf import PdfReader

PDF_PATH = input("Chemin complet vers le PDF (ex: C:\\Users\\houss\\Downloads\\PDFsam_merge.pdf): ").strip().strip('"')
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public', 'images')
os.makedirs(OUT_DIR, exist_ok=True)

import re, unicodedata

def is_caps(w):
    w2 = unicodedata.normalize('NFD', w).encode('ascii','ignore').decode()
    w2 = re.sub(r"[-']", '', w2)
    return len(w2)>=1 and w2==w2.upper() and re.match(r'^[A-Z]+$', w2)

def is_first(w):
    return len(w)>=2 and any(c.islower() for c in w)

def parse_names(text):
    lines = text.replace('\r','').split('\n')
    filtered = []
    for l in lines:
        l = l.strip()
        if not l or l.startswith('Classe'): continue
        if re.match(r'^\d{2}/\d{2}/\d{4}$', l): continue
        if re.match(r'^20\d{2}', l): continue
        filtered.append(l)
    names = []
    i = 0
    while i < len(filtered):
        line = filtered[i]
        tokens = line.split()
        if not tokens: i+=1; continue
        caps = [t for t in tokens if is_caps(t)]
        mixed = [t for t in tokens if is_first(t)]
        if caps and mixed:
            names.append({'nom': ' '.join(caps), 'prenom': ' '.join(mixed)})
            i += 1
        elif caps and not mixed:
            sur = list(caps)
            j = i + 1
            while j < len(filtered):
                nxt = filtered[j].strip()
                nt = nxt.split()
                nc = [t for t in nt if is_caps(t)]
                nm = [t for t in nt if is_first(t)]
                if nc and not nm: sur.extend(nc); j+=1
                elif nm: names.append({'nom': ' '.join(sur), 'prenom': nxt}); j+=1; break
                else: break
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

r = PdfReader(PDF_PATH)
print(f"PDF ouvert : {len(r.pages)} pages")

# Grouper les pages par classe (les grandes classes s'étalent sur 2 pages)
blocks = []
prev_classe = None
current = None
for pg in range(len(r.pages)):
    text = r.pages[pg].extract_text()
    classe = get_class(text)
    if classe != prev_classe:
        if current: blocks.append(current)
        current = {'classe': classe, 'first_page': pg, 'texts': [text]}
        prev_classe = classe
    else:
        current['texts'].append(text)
if current: blocks.append(current)

total = 0
for block in blocks:
    imgs = r.pages[block['first_page']].images
    all_text = '\n'.join(block['texts'])
    names = parse_names(all_text)
    count = min(len(imgs), len(names))
    for idx in range(count):
        name = names[idx]
        nom_safe = re.sub(r'[^A-Za-z0-9]', '_', name['nom'])
        prenom_safe = re.sub(r'[^A-Za-z0-9]', '_', name['prenom'])
        filename = f"p{block['first_page']+1:03d}_{idx+1:02d}_{nom_safe}_{prenom_safe}.jpg"
        out_path = os.path.join(OUT_DIR, filename)
        with open(out_path, 'wb') as f:
            f.write(imgs[idx].data)
        total += 1

print(f"\n✅ {total} photos extraites dans {OUT_DIR}")