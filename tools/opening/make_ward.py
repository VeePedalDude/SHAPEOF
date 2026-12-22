#!/usr/bin/env python3
"""The connected ward, the Charge Nurse's card and the treatment room escape's pictures. Run from the repo root, after tools/layout_samples and tools/challenge_sample."""
import shutil, cv2; from pathlib import Path
A=Path('reference/archive_2026-12-21/04_Artwork'); O=Path('game/title/opening'); shutil.copy('tools/layout_samples/page/ward.webp',O/'ward.webp')
n=cv2.imread(str(next(A.glob('The Charge Nurse*Cosmic Eye Credentials.png')))); k=n.shape[1]/1000; c=lambda x0,y0,x1,y1:n[int(y0*k):int(y1*k),int(x0*k):int(x1*k)]
cv2.imwrite(str(O/'nurse_eye.webp'),c(13,54,503,517),[cv2.IMWRITE_WEBP_QUALITY,88]); cv2.imwrite(str(O/'nurse_card.webp'),c(512,62,988,516),[cv2.IMWRITE_WEBP_QUALITY,90])
for f in Path('tools/challenge_sample/page').glob('*.webp'):
    if f.stem not in ('wallA','floor'): shutil.copy(f,O/'challenge')
