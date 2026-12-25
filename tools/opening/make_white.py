#!/usr/bin/env python3
"""Level 2's hidden copy of the first room: KC's picture (assets/source/level2/white room.png) and the blanket on its own, so it can breathe. Run from the repo root."""
import cv2, numpy as np
im=cv2.imread('assets/source/level2/white room.png'); assert im.shape==(1180,1333,3); O='game/title/opening/'; cv2.imwrite(O+'white.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90])
P=np.array([[62,752],[72,728],[92,704],[128,684],[172,672],[205,645],[235,625],[268,619],[300,631],[325,655],[352,683],[338,705],[334,728],[296,745],[244,775],[182,806],[140,796],[104,768],[66,756]],np.int32)
m=np.zeros(im.shape[:2],np.uint8); cv2.fillPoly(m,[P],255); m=cv2.GaussianBlur(m,(0,0),2); cv2.imwrite(O+'white_cloth.webp',np.dstack([im,m])[612:812,54:360],[cv2.IMWRITE_WEBP_QUALITY,92])
# the sample storeroom (KC), the same size
im=cv2.imread('assets/source/level2/sample storeroom.png'); assert im.shape==(1180,1333,3); cv2.imwrite(O+'store.webp',im,[cv2.IMWRITE_WEBP_QUALITY,91])
