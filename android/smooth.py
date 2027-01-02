"""Rebuild one full periodic cycle per studio clip for Android packaging only."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess
import cv2 as cv
import numpy as np
import imageio_ffmpeg

cv.setNumThreads(1)
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 60

def read(path):
    v = cv.VideoCapture(str(path))
    rate = v.get(cv.CAP_PROP_FPS)
    frames = []
    while True:
        ok, frame = v.read()
        if not ok:
            break
        frames.append(frame)
    v.release()
    assert rate > 0 and frames, path
    return rate, frames

def diff(a,b):
    return sum(cv.mean(cv.absdiff(a,b))[:3])/3

def render(path):
    rate, frames = read(path)
    if path.stem in {'squat', 'squatf'}:
        assert rate==60 and len(frames)==168, path
        return
    count = round(len(frames)*FPS/rate)
    # Collapse runs of still frames. Retain the timing of genuine holds.
    idx = [0]
    for i in range(1,len(frames)):
        if diff(frames[idx[-1]],frames[i]) > .24:
            idx.append(i)
    if len(idx) > 1 and diff(frames[idx[-1]],frames[0]) < .24:
        idx.pop()
    if len(idx) > len(frames)*.65:
        # Anchor the already interpolated footage every ~60 ms.
        idx = list(range(0,len(frames),max(1,round(rate*.06))))
    anchors = [frames[i] for i in idx]
    gaps = np.diff(idx+[len(frames)]).astype(float)
    if len(idx) < len(frames)*.55 and rate < 30 and np.median(gaps)>=3:
        gaps = np.maximum(gaps, np.median(gaps))
        gaps[gaps < 1.6*np.median(gaps)] = np.median(gaps)
    # Spread large jumps over more frames, including the last-to-first join.
    motion = np.array([diff(a,b) for a,b in zip(anchors,anchors[1:]+anchors[:1])])
    weights = gaps * np.clip(((motion+.4)/(np.median(motion)+.4))**.36,.74,2.6)
    ends = np.rint(np.cumsum(weights)*count/weights.sum()).astype(int)
    h,w = frames[0].shape[:2]
    grid = np.indices((h,w),dtype=np.float32)[::-1].transpose(1,2,0).copy()
    dis = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_MEDIUM)
    gray = [cv.cvtColor(a,cv.COLOR_BGR2GRAY) for a in anchors]
    dest = path.with_suffix('.smooth.mp4')
    cmd = [ffmpeg,'-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','60','-i','-',
           '-an','-c:v','libx264','-threads','2','-crf','17','-pix_fmt','yuv420p','-bf','0','-g','60','-movflags','+faststart',str(dest)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as p:
        start = 0
        for i,end in enumerate(ends):
            j = (i+1)%len(anchors)
            a,b = anchors[i],anchors[j]
            if end-start>1:
                forward = dis.calc(gray[i],gray[j],None)
                backward = dis.calc(gray[j],gray[i],None)
            for n in range(start,end):
                t = float(n-start)/int(end-start)
                out = a
                if n!=start:
                    left = cv.remap(a,grid-forward*t,None,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
                    right = cv.remap(b,grid-backward*(1-t),None,cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
                    out = cv.addWeighted(left,1-t,right,t,0)
                p.stdin.write(out.tobytes())
            start = end
        p.stdin.close()
        assert p.wait()==0, path
    fps, result = read(dest)
    assert fps==FPS and len(result)==count, path
    print(path.name,rate,len(frames),len(idx),'->',fps,count,flush=True)
    dest.replace(path)

if __name__=='__main__':
    paths = sorted(Path('demos').glob('*.mp4'))
    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(render,paths))
