# Converts each PNG in a folder to a JPEG of the same size (no editing), lowering quality until it is under
# 256 KiB, the gate's limit.   Usage: python tools/to-jpeg.py <png-folder> <out-folder>
import os
import sys

from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
for name in sorted(os.listdir(src)):
    if not name.endswith('.png'):
        continue
    img = Image.open(os.path.join(src, name)).convert('RGB')
    out = os.path.join(dst, name[:-4] + '.jpg')
    for q in (92, 88, 84, 80, 75, 70):
        img.save(out, 'JPEG', quality=q, optimize=True, progressive=True)
        if os.path.getsize(out) <= 256 * 1024:
            break
    print(f'{name[:-4]}.jpg {img.size[0]}x{img.size[1]} q{q} {os.path.getsize(out) // 1024} KiB')
