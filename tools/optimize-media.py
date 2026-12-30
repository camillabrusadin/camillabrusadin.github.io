"""Generate web assets from images/. Requires Pillow and ffmpeg on PATH."""

import json
import re
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "images"
OUTPUT = ROOT / "media"


def write_manifest(filename, name, data):
    content = json.dumps(data, ensure_ascii=False, indent=2)
    (ROOT / filename).write_text(f"const {name} = {content};\n", encoding="utf-8")


def optimize_images():
    manifest = {}
    for source in sorted(SOURCE.rglob("*")):
        if source.suffix.lower() not in {".jpg", ".jpeg", ".png", ".gif"}:
            continue
        variants = []
        with Image.open(source) as image:
            width, height = ImageOps.exif_transpose(image).size
            frames = getattr(image, "n_frames", 1) if source.suffix.lower() == ".gif" else 1
            for limit in (960, 1920):
                scale = min(1, limit / width, limit * 1.25 / height)
                size = (max(1, round(width * scale)), max(1, round(height * scale)))
                if variants and size == (variants[-1]["width"], variants[-1]["height"]):
                    continue
                target = OUTPUT / source.relative_to(SOURCE).parent / f"{source.stem}-{limit}.webp"
                target.parent.mkdir(parents=True, exist_ok=True)
                if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
                    if frames > 1:
                        pictures, durations = [], []
                        for index in range(frames):
                            image.seek(index)
                            pictures.append(image.convert("RGBA").resize(size, Image.Resampling.LANCZOS))
                            durations.append(image.info.get("duration", 100) or 100)
                        pictures[0].save(target, "WEBP", save_all=True, append_images=pictures[1:],
                                         duration=durations, loop=image.info.get("loop", 0), quality=82, method=4)
                    else:
                        picture = ImageOps.exif_transpose(image)
                        if picture.mode not in ("RGB", "RGBA"):
                            picture = picture.convert("RGBA" if "transparency" in picture.info else "RGB")
                        picture.resize(size, Image.Resampling.LANCZOS).save(target, "WEBP", quality=84, method=4)
                variants.append({"src": target.relative_to(ROOT).as_posix(), "width": size[0], "height": size[1]})
        manifest[source.relative_to(ROOT).as_posix()] = variants
    write_manifest("media-manifest.js", "portfolioMedia", manifest)


def optimize_videos():
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("Installa ffmpeg e rendilo disponibile nel PATH.")
    manifest = {}
    for source in sorted(SOURCE.rglob("*")):
        if source.suffix.lower() not in {".mov", ".mp4"}:
            continue
        target = (OUTPUT / source.relative_to(SOURCE)).with_suffix(".mp4")
        poster = target.with_suffix(".jpg")
        target.parent.mkdir(parents=True, exist_ok=True)
        command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
                   "-map", "0:v:0", "-an", "-vf",
                   "scale=w='min(1600,iw)':h='min(1600,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                   "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-pix_fmt", "yuv420p",
                   "-threads", "3", "-movflags", "+faststart", str(target)]
        if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
            subprocess.run(command, check=True)
        probe = subprocess.run([ffmpeg, "-hide_banner", "-i", str(target)], capture_output=True, text=True).stderr
        match = re.search(r"Video:.*?\b(\d{2,5})x(\d{2,5})\b", probe)
        if not match:
            raise RuntimeError(f"Dimensioni video non disponibili: {source}")
        if not poster.exists() or poster.stat().st_mtime < target.stat().st_mtime:
            subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(target),
                            "-frames:v", "1", "-vf", "scale=w='min(960,iw)':h='min(960,ih)':force_original_aspect_ratio=decrease",
                            "-q:v", "3", str(poster)], check=True)
        manifest[source.relative_to(ROOT).as_posix()] = {
            "src": target.relative_to(ROOT).as_posix(), "poster": poster.relative_to(ROOT).as_posix(),
            "width": int(match[1]), "height": int(match[2])
        }
    write_manifest("video-manifest.js", "portfolioVideos", manifest)


if __name__ == "__main__":
    optimize_images()
    optimize_videos()
