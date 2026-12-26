# lit panes of the photographed window wall get rooms behind them: ceiling strips, blinds, shelves, plants, chairs (soft, out of focus)
from PIL import Image, ImageDraw, ImageFilter
import json, random, numpy as np, os
random.seed(7); R = json.load(open('/tmp/win.json')); S = 2048
im = Image.open('/tmp/gh/facade/Facade004/2K-JPG/Facade004_2K-JPG_Color.jpg').convert('RGB'); A = np.asarray(im).astype(np.float32)
mul = Image.new('RGB', (S, S), (255,)*3); w, h = S/16, S/10
for j in range(10):
  for i in range(16):
    if not R[j][i]: continue
    x, y = i*w, j*h; t = Image.new('RGB', (int(w), int(h)), (118, 98, 78)); d = ImageDraw.Draw(t); W, H = t.size
    d.rectangle([0, H*.62, W, H], fill=(74, 58, 44)); d.rectangle([0, 0, W, H*.2], fill=(150, 130, 106))
    for k in range(2): a = random.uniform(-.2, .7)*W; d.polygon([(a, H*.05), (a+W*.45, H*.05), (a+W*.36, H*.11), (a+W*.05, H*.11)], fill=(255, 250, 235))
    kind = random.randrange(5)
    if kind in (0, 3):
      for r in range(4):
        yy = H*(.3+.13*r); d.rectangle([W*.08, yy+H*.1, W*.92, yy+H*.115], fill=(48, 36, 26)); a = W*.1
        while a < W*.88:
          b = random.uniform(3, 9); c = random.choice([(92, 50, 34), (60, 66, 60), (128, 104, 70), (44, 38, 40), (110, 84, 60)]); d.rectangle([a, yy+random.uniform(0, .04)*H, a+b, yy+H*.1], fill=c); a += b+random.choice([0, 1, 1, 8])
    if kind == 1: d.rectangle([W*.2, H*.3, W*.8, H*.52], fill=(176, 158, 132)); d.rectangle([W*.05, H*.72, W*.95, H*.76], fill=(40, 28, 20))
    if kind in (2, 4):
      for k in range(26): a = random.gauss(W*.5, W*.16); b = random.gauss(H*.55, H*.1); d.ellipse([a-9, b-5, a+9, b+5], fill=(34, 42, 26))
      d.rectangle([W*.4, H*.72, W*.6, H*.9], fill=(70, 40, 28))
    d.ellipse([W*.62, H*.6, W*.9, H*.7], fill=(30, 26, 24)); d.rectangle([W*.64, H*.66, W*.88, H*.95], fill=(30, 26, 24))
    t = t.filter(ImageFilter.GaussianBlur(1.6))
    if random.random() < .45:
      n = random.uniform(.25, .75); d = ImageDraw.Draw(t); yy = 0
      while yy < H*n: d.rectangle([0, yy, W, yy+4], fill=(206, 184, 150)); d.rectangle([0, yy+5, W, yy+6], fill=(120, 98, 74)); yy += 7
    m = np.asarray(t).astype(np.float32)/255; X, Y = int(x+w*.035), int(y+h*.03); X1, Y1 = int(x+w*.965), int(y+h*.965)
    p = A[Y:Y1, X:X1]; q = np.asarray(t.resize((X1-X, Y1-Y))).astype(np.float32)/255; A[Y:Y1, X:X1] = np.clip(p*(q*1.12), 0, 255)
Image.fromarray(A.astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save('assets/tx/cp_win.jpg', quality=86); print(os.path.getsize('assets/tx/cp_win.jpg'))
