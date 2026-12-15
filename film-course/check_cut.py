#!/usr/bin/env python3
"""Read-only check of a CFR edit decision table and optional local mux. No render."""
import argparse
import csv
from fractions import Fraction as Q
import hashlib
import json
from pathlib import Path
import subprocess
import sys


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def read_plan(path, rate):
    require(rate > 0, '帧率须为正数')
    end = 0
    seen, chapters = set(), []
    with path.open(encoding='utf-8-sig', newline='') as f:
        for line, row in enumerate(csv.DictReader(f, delimiter='\t'), 2):
            require(None not in row and all(v and v.strip() for v in row.values()),
                    f'第 {line} 行存在空字段或多余列')
            key = row['镜号'].strip()
            require(key not in seen, f'镜号重复 {key}')
            seen.add(key)
            a, b = int(row['入帧']), int(row['出帧'])
            require(a == end and a < b, f'{key} 预期从 {end} 开始，实际 [{a},{b})')
            title = row['章节'].strip()
            if not chapters or chapters[-1][0] != title:
                chapters.append([title, a, b])
            chapters[-1][2] = end = b
    require(seen, '空分镜表')
    return dict(shots=len(seen), frames=end, fps=str(rate),
                seconds=str(Q(end) / rate), chapters=chapters)


def probe(path, *opts):
    result = subprocess.run(['ffprobe', '-v', 'error', '-protocol_whitelist', 'file',
                             '-of', 'json', *opts, str(path.resolve())],
                            capture_output=True, text=True, check=False)
    require(not result.returncode and not result.stderr.strip(),
            result.stderr.strip() or 'ffprobe 失败')
    return json.loads(result.stdout)


def check_media(args, plan):
    p, fps, n = args.media, args.fps, plan['frames']
    require(p.is_file(), f'找不到本地文件 {p}')
    info = probe(p, '-show_streams', '-show_chapters')
    videos = [s for s in info['streams'] if s['codec_type'] == 'video'
              and not s.get('disposition', {}).get('attached_pic')]
    require(len(videos) == 1, '需要一条主视频流')
    v = videos[0]
    tb = Q(v['time_base'])
    size = f"{v['width']}x{v['height']}"
    require(not args.size or size == args.size, f'实际画布 {size}')
    require(Q(v['avg_frame_rate']) == fps, '平均帧率不符')
    require(int(v['duration_ts']) * tb == n / fps, '视频时长不符')
    packets = probe(p, '-select_streams', str(v['index']), '-show_packets',
                    '-show_entries', 'packet=pts')['packets']
    require(len(packets) == n, f'视频包数 {len(packets)} 与计划 {n} 不同')
    # Decode order can differ from presentation order for B-frames.
    for i, t in enumerate(sorted(int(k['pts']) for k in packets)):
        require(t * tb == i / fps, f'显示时间戳不连续或非零起点，帧 {i}')
    chapters = info.get('chapters', [])
    if chapters or args.chapters:
        require(len(chapters) == len(plan['chapters']), '章节数不符')
        for c, (title, a, b) in zip(chapters, plan['chapters']):
            clock = Q(c['time_base'])
            require(c.get('tags', {}).get('title') == title, f'章名不符 {title}')
            for field, frame in [('start', a), ('end', b)]:
                require(abs(int(c[field]) * clock - frame / fps) <= clock / 2,
                        f'{title} {field} 偏差超过半个章节时间刻度')
    audio = [s for s in info['streams'] if s['codec_type'] == 'audio']
    subs = [s for s in info['streams'] if s['codec_type'] == 'subtitle']
    if args.audio_hz:
        require(audio, '缺音轨')
        for s in audio:
            require(int(s['sample_rate']) == args.audio_hz, '采样率不符')
            base = Q(s['time_base'])
            require(int(s['start_pts']) == 0 and
                    abs(int(s['duration_ts']) * base - n / fps) <= Q(1, args.audio_hz),
                    '音频非零起点或时长偏差超过一个采样')
    if args.soft_sub is not None:
        require(len(subs) == args.soft_sub, '软字幕流数不符')
    out = dict(size=size, video=v['codec_name'], color=v.get('color_space'),
               pts_packets=n, embedded_chapters=len(chapters),
               audio=[s.get('sample_rate') for s in audio], soft_subs=len(subs))
    if args.sha256:
        h = hashlib.sha256()
        with p.open('rb') as f:
            for chunk in iter(lambda: f.read(1024 * 1024), b''):
                h.update(chunk)
        require(h.hexdigest() == args.sha256.lower(), 'SHA-256 与交付摘要不符')
        out['sha256'] = h.hexdigest()
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('table', type=Path)
    parser.add_argument('--fps', type=Q, required=True, help='如 24 或 30000/1001')
    parser.add_argument('--media', type=Path)
    parser.add_argument('--chapters', action='store_true', help='要求内嵌章节')
    parser.add_argument('--size')
    parser.add_argument('--audio-hz', type=int)
    parser.add_argument('--soft-sub', type=int)
    parser.add_argument('--sha256')
    args = parser.parse_args()
    if not args.media and (args.chapters or any(v is not None for v in
                           [args.size, args.audio_hz, args.soft_sub, args.sha256])):
        parser.error('媒体检查项需指定 --media')
    try:
        plan = read_plan(args.table, args.fps)
        if args.media:
            plan['media'] = check_media(args, plan)
        print(json.dumps(plan, ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, TypeError, ArithmeticError, csv.Error) as e:
        print(f'核查失败 {e}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
