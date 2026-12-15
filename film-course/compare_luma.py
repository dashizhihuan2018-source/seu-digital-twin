#!/usr/bin/env python3
"""Compare selected frames of an 8-bit YUV export. Read-only, no range remap."""
import argparse, json, subprocess
from collections import Counter
from pathlib import Path

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("movie", type=Path)
    ap.add_argument("frames", nargs="+", type=int)
    ap.add_argument("--roi", type=int, nargs=4, metavar=("X","Y","WIDTH","HEIGHT"))
    args = ap.parse_args()
    target = str(args.movie.resolve(strict=True))
    v = json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
        "-show_entries","stream=width,height,pix_fmt,color_range,color_space","-of","json",target]))["streams"][0]
    if v["pix_fmt"] not in ("yuv420p","yuv422p","yuv444p"):
        ap.error("只比较 8 位平面 YUV 发行件。请先确认传递函数和量程相同。")
    x,y,w,h = args.roi or (0,0,v["width"],v["height"])
    fs = sorted(set(args.frames))
    if min(x,y,fs[0]) < 0 or min(w,h) < 1 or x+w > v["width"] or y+h > v["height"]:
        ap.error("检查帧号和取样框")
    select = "+".join(f"eq(n,{i})" for i in fs)
    cmd = ["ffmpeg","-v","error","-xerror","-noautorotate","-i",target,"-map","0:v:0",
        "-vf",f"select='{select}',extractplanes=y,crop={w}:{h}:{x}:{y}",
        "-frames:v",str(len(fs)),"-fps_mode","passthrough","-pix_fmt","gray","-f","rawvideo","-"]
    print(json.dumps(dict(stream=v,roi=[x,y,w,h])))
    print("frame\tP05\tP50\tP95")
    with subprocess.Popen(cmd,stdout=subprocess.PIPE) as p:
        for f in fs:
            buf = p.stdout.read(w*h)
            if len(buf) != w*h:
                p.wait()
                ap.error(f"未读到完整帧 F{f}")
            hist = Counter(buf)
            values = []
            count = 0
            for code in sorted(hist):
                count += hist[code]
                while len(values)<3 and count*100 >= (5,50,95)[len(values)]*w*h:
                    values.append(code)
            print(f,*values,sep="\t")
        if p.wait():
            ap.error("视频解码失败")
if __name__ == "__main__":
    main()
