"""
美术资产无损规范化与压缩导入脚本（绝不拿代码画图，仅处理你或设计工具导出的高质量原画）：
- 读取 design/incoming/scenes/*.png|jpg -> 压至 750px 宽高质量 JPG/WebP -> miniprogram/assets/scenes/
- 读取 design/incoming/lanterns/*.png -> 压至 240px 宽透明 PNG -> miniprogram/assets/lanterns/
- 读取 design/incoming/share/*.png|jpg -> 压至 600x480 (5:4) 微信分享封面 -> miniprogram/assets/share/
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
INCOMING = ROOT / "design" / "incoming"
OUT = ROOT / "miniprogram" / "assets"

def process_dir(sub: str, max_size: tuple[int, int], as_jpeg: bool = False):
    src_dir = INCOMING / sub
    dst_dir = OUT / sub
    dst_dir.mkdir(parents=True, exist_ok=True)
    if not src_dir.exists():
        return 0
    count = 0
    for p in src_dir.iterdir():
        if p.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
            continue
        im = Image.open(p)
        im.thumbnail(max_size, Image.Resampling.LANCZOS)
        if as_jpeg:
            out_path = dst_dir / f"{p.stem}.jpg"
            im.convert("RGB").save(out_path, format="JPEG", quality=84, optimize=True)
        else:
            out_path = dst_dir / f"{p.stem}.png"
            im.convert("RGBA").save(out_path, format="PNG", optimize=True)
        print(f"Optimized {p.name} -> {out_path.relative_to(ROOT)} ({out_path.stat().st_size / 1024:.1f} KB)")
        count += 1
    return count

if __name__ == "__main__":
    total = 0
    total += process_dir("scenes", (750, 1334), as_jpeg=True)
    total += process_dir("lanterns", (240, 290), as_jpeg=False)
    total += process_dir("share", (600, 480), as_jpeg=True)
    print(f"Done. Optimized {total} incoming art asset(s).")
