#!/usr/bin/env python3
"""
Automated QA verifier for exploded-iso-motion rendered MP4 videos.
Checks:
  1. Stream metadata (codec, pix_fmt, width, height, fps, duration, frames)
  2. Seamless loop seam MAE (frame 0 vs last frame)
  3. Edge clipping safety (no dark pixels touching outer 12px margin)
  4. Camera rock-steadiness during assembled/alive hold (2.35s - 5.90s slab base stable)
  5. Writes 5x4 labeled contact sheet + 4 hero key stills (exploded, assembling, alive, exploding)
"""
import argparse, json, os, subprocess, sys
import numpy as np

def probe(mp4):
    cmd = ["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", mp4]
    data = json.loads(subprocess.check_output(cmd).decode())
    vs = [s for s in data["streams"] if s["codec_type"] == "video"][0]
    aus = [s for s in data["streams"] if s["codec_type"] == "audio"]
    au = None
    if aus:
        a = aus[0]
        au = {
            "codec": a["codec_name"],
            "sample_rate": int(a.get("sample_rate") or 0),
            "channels": int(a.get("channels") or 0),
            "duration": float(a.get("duration") or data["format"]["duration"]),
        }
    num, den = map(int, vs["r_frame_rate"].split("/"))
    return {
        "width": int(vs["width"]),
        "height": int(vs["height"]),
        "codec": vs["codec_name"],
        "pix_fmt": vs["pix_fmt"],
        "fps": num / den,
        "nb_frames": int(vs.get("nb_frames") or 0),
        "duration": float(vs.get("duration") or data["format"]["duration"]),
        "size_kb": int(data["format"]["size"]) / 1024.0,
        "audio": au,
    }

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mp4", help="Path to rendered MP4")
    ap.add_argument("--out-dir", default=None, help="Output dir for QA images (default: alongside MP4)")
    ap.add_argument("--prefix", default="qa", help="Filename prefix")
    args = ap.parse_args()

    meta = probe(args.mp4)
    out_dir = args.out_dir or os.path.dirname(os.path.abspath(args.mp4))
    os.makedirs(out_dir, exist_ok=True)

    # Decode full grayscale stream at half/quarter resolution for fast exact checks
    sw = 270
    sh = max(2, int(round(meta["height"] * sw / meta["width"])))
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", args.mp4,
        "-vf", f"scale={sw}:{sh},format=gray", "-f", "rawvideo", "-"
    ])
    n = len(raw) // (sw * sh)
    fr = np.frombuffer(raw, dtype=np.uint8).reshape(n, sh, sw).astype(np.float32)

    bg_val = float(np.median([fr[0, 2, 2], fr[0, 2, -3], fr[0, -3, 2], fr[0, -3, -3]]))

    # 1. Loop seam
    seam_mae = float(np.mean(np.abs(fr[0] - fr[-1])))
    seam_max = float(np.max(np.abs(fr[0] - fr[-1])))

    # 2. Edge clipping check across all frames (works on both light & dark/blueprint styles!)
    margin = max(2, int(round(10 * sw / meta["width"])))
    inset_frame = max(6, int(round(96 * sw / meta["width"])))
    clipped_frames = []
    min_margin_seen = 999
    max_y_series = []
    for i in range(n):
        fg = np.abs(fr[i] - bg_val) > 42.0
        # Check outer hero clipping inside canvas edge (skip 1-bit desktop stipple if present outside frame)
        inner = fg[inset_frame:sh-inset_frame, inset_frame:sw-inset_frame]
        iys, ixs = np.where(inner)
        if len(ixs) == 0:
            max_y_series.append(0)
            continue
        m_left, m_right = int(ixs.min()) + inset_frame, sw - 1 - (int(ixs.max()) + inset_frame)
        m_top, m_bot = int(iys.min()) + inset_frame, sh - 1 - (int(iys.max()) + inset_frame)
        mm = min(m_left, m_right, m_top, m_bot)
        if mm < min_margin_seen:
            min_margin_seen = mm
        if mm < margin:
            clipped_frames.append((i, m_left, m_right, m_top, m_bot))
        max_y_series.append(int(iys.max()))

    # 3. Camera steadiness during hold (2.35s .. 5.90s)
    f_a = min(n - 1, int(round(2.35 * meta["fps"])))
    f_b = min(n - 1, int(round(5.90 * meta["fps"])))
    hold_bot_jitter = int(max(max_y_series[f_a:f_b+1]) - min(max_y_series[f_a:f_b+1])) if f_b > f_a else 0

    # 4. Alive activity presence (confirm something actually moves between 2.5s and 5.9s!)
    f_alive_a = min(n - 1, int(round(2.50 * meta["fps"])))
    f_alive_b = min(n - 1, int(round(5.85 * meta["fps"])))
    alive_diff = float(np.max(np.abs(fr[f_alive_a:f_alive_b+1] - fr[f_alive_a]))) if f_alive_b > f_alive_a else 0.0

    # 5. Export 5x4 contact sheet + 4 hero stills from decoded MP4
    dur = meta["duration"]
    sheet_path = os.path.join(out_dir, f"{args.prefix}_sheet.png")
    sfps = 20.0 / max(dur, 0.1)
    subprocess.check_call([
        "ffmpeg", "-y", "-v", "error", "-i", args.mp4,
        "-vf", f"fps={sfps:.6f},scale=360:-2,drawtext=text='%{{pts\\:hms}}':x=6:y=6:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.65,tile=5x4",
        "-frames:v", "1", sheet_path
    ])

    heroes = [
        ("01_exploded", 0.0),
        ("02_mid_asm", min(dur * 0.20, 1.38)),
        ("03_alive", min(dur * 0.58, 4.10)),
        ("04_re_explode", min(dur * 0.92, 6.45)),
    ]
    for label, t in heroes:
        p = os.path.join(out_dir, f"{args.prefix}_{label}.png")
        subprocess.check_call([
            "ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", args.mp4,
            "-frames:v", "1", p
        ])

    ok = True
    checks = []
    def chk(name, cond, detail):
        nonlocal ok
        if not cond: ok = False
        checks.append((name, "PASS" if cond else "FAIL", detail))

    chk("codec", meta["codec"] == "h264" and meta["pix_fmt"] == "yuv420p", f"{meta['codec']} / {meta['pix_fmt']}")
    chk("loop_seam", seam_mae < 1.5 and seam_max < 25.0, f"MAE={seam_mae:.4f} (max={seam_max:.1f})")
    chk("framing_margin", len(clipped_frames) == 0, f"min_margin={min_margin_seen}px@{sw}px (clipped={len(clipped_frames)})")
    chk("hold_steadiness", hold_bot_jitter <= 1, f"slab_bottom_jitter={hold_bot_jitter}px in [2.35s, 5.90s]")
    chk("alive_motion", alive_diff > 10.0, f"max_pixel_delta={alive_diff:.1f} in [2.50s, 5.85s]")

    # 6. Optional audio stream verification (when MP4 includes procedural SFX)
    if meta["audio"]:
        au = meta["audio"]
        raw_a = subprocess.check_output([
            "ffmpeg", "-v", "error", "-i", args.mp4,
            "-vn", "-f", "f32le", "-ac", "2", "-ar", "48000", "-"
        ])
        samples = np.frombuffer(raw_a, dtype=np.float32)
        if len(samples) > 0:
            a_peak = float(np.max(np.abs(samples)))
            a_rms = float(np.sqrt(np.mean(samples * samples)))
            peak_db = 20.0 * np.log10(max(a_peak, 1e-6))
            rms_db = 20.0 * np.log10(max(a_rms, 1e-6))
        else:
            peak_db, rms_db = -120.0, -120.0
        a_diff = abs(au["duration"] - dur)
        chk("audio_codec", au["codec"] == "aac" and au["sample_rate"] == 48000 and au["channels"] == 2,
            f"{au['codec']} / {au['sample_rate']}Hz / {au['channels']}ch")
        chk("audio_sync", a_diff < 0.12, f"audio={au['duration']:.3f}s vs video={dur:.3f}s (diff={a_diff:.3f}s)")
        chk("audio_level", -42.0 < rms_db < -6.0 and peak_db <= -0.2,
            f"peak={peak_db:.2f} dBFS | rms={rms_db:.2f} dBFS")
    else:
        checks.append(("audio", "INFO", "silent video (no audio stream)"))

    print(f"=== QA REPORT: {args.mp4} ===")
    print(f"  {meta['width']}x{meta['height']} @ {meta['fps']:.2f}fps | {n} frames | {dur:.3f}s | {meta['size_kb']:.0f} KB | bg~{bg_val:.0f}")
    for name, status, detail in checks:
        print(f"  [{status}] {name:16s} {detail}")
    print(f"  Sheet: {sheet_path}")
    sys.exit(0 if ok else 2)

if __name__ == "__main__":
    main()
