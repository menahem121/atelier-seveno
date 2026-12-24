# Exporte les photos de la planche finale. Usage : python -I tools/pieces.py <dossier du site aspiré> <projet>
import json,sys
from pathlib import Path
from PIL import Image, ImageOps
S,P=Path(sys.argv[1]),Path(sys.argv[2]); it=json.loads((S/'idx.json').read_text())['items']; raw=list((S/'raw').iterdir())
for i in [40,33,34,43,54,61,41,7,9,106,141,143,73,74,10,53,20,5]:
    f=[r for r in raw if r.name.startswith(it[i])][0]; im=ImageOps.exif_transpose(Image.open(f)).convert('RGB'); im.thumbnail((1500,1300),Image.LANCZOS); im.save(P/f'public/pieces/{i}.webp',quality=80,method=6); print(i,im.size,end=' ')
