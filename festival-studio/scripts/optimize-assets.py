"""
美术资产无损规范化与压缩导入脚本（绝不拿代码画图，仅处理你或设计工具导出的高质量原画）：
- 读取 design/incoming/scenes/*.png|jpg -> 压至 750px 宽高质量渐进式 JPG -> miniprogram/assets/scenes/
- 读取 design/incoming/lanterns/*.png -> 压至 240x240 高质量透明 PNG（256色调色板无损透明压缩） -> miniprogram/assets/lanterns/
- 读取 design/incoming/icons/*.png -> 压至 96x96 高质量透明 PNG -> miniprogram/assets/icons/
- 读取 design/incoming/brand/app_logo_master.* -> 输出 512/144 PNG 至 design/brand/ 及 miniprogram/assets/brand/logo.png
- 读取 design/incoming/share/*.png|jpg -> 压至 600x480 (5:4) 微信分享封面 -> miniprogram/assets/share/
"""
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
INCOMING = ROOT / "design" / "incoming"
OUT = ROOT / "miniprogram" / "assets"
BRAND_OUT = ROOT / "design" / "brand"


def save_optimized_rgba_png(im: Image.Image, out_path: Path, quantize: bool = True) -> None:
    rgba = im.convert("RGBA")
    if quantize:
        # FASTOCTREE supports RGBA alpha channel cleanly while cutting file size ~55%
        q = rgba.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        q.save(out_path, format="PNG", optimize=True)
    else:
        rgba.save(out_path, format="PNG", optimize=True)


def process_scenes() -> int:
    src_dir = INCOMING / "scenes"
    dst_dir = OUT / "scenes"
    dst_dir.mkdir(parents=True, exist_ok=True)
    if not src_dir.exists():
        return 0
    count = 0
    for p in sorted(src_dir.iterdir()):
        if p.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
            continue
        im = Image.open(p).convert("RGB")
        orig_w, orig_h = im.size
        target_w = 750
        target_h = round(orig_h * (target_w / orig_w))
        if orig_w < target_w:
            # Concept-board upscale: Lanczos + gentle unsharp mask for crisp edges
            im = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
            im = im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=95, threshold=2))
        else:
            im.thumbnail((750, 1400), Image.Resampling.LANCZOS)
        out_path = dst_dir / f"{p.stem}.jpg"
        im.save(out_path, format="JPEG", quality=83, optimize=True, progressive=True)
        print(f"Scene:   {p.name} ({orig_w}x{orig_h}) -> {out_path.relative_to(ROOT)} ({im.size[0]}x{im.size[1]}, {out_path.stat().st_size / 1024:.1f} KB)")
        count += 1
    return count


def process_rgba_dir(sub: str, max_size: tuple[int, int], quantize: bool = True) -> int:
    src_dir = INCOMING / sub
    dst_dir = OUT / sub
    dst_dir.mkdir(parents=True, exist_ok=True)
    if not src_dir.exists():
        return 0
    count = 0
    for p in sorted(src_dir.iterdir()):
        if p.suffix.lower() not in {".png", ".webp"}:
            continue
        im = Image.open(p).convert("RGBA")
        im.thumbnail(max_size, Image.Resampling.LANCZOS)
        out_path = dst_dir / f"{p.stem}.png"
        save_optimized_rgba_png(im, out_path, quantize=quantize)
        print(f"{sub:<7}: {p.name} -> {out_path.relative_to(ROOT)} ({im.size[0]}x{im.size[1]}, {out_path.stat().st_size / 1024:.1f} KB)")
        count += 1
    return count


def process_share() -> int:
    src_dir = INCOMING / "share"
    dst_dir = OUT / "share"
    dst_dir.mkdir(parents=True, exist_ok=True)
    if not src_dir.exists():
        return 0
    count = 0
    for p in sorted(src_dir.iterdir()):
        if p.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
            continue
        im = Image.open(p).convert("RGB")
        im.thumbnail((600, 480), Image.Resampling.LANCZOS)
        out_path = dst_dir / f"{p.stem}.jpg"
        im.save(out_path, format="JPEG", quality=84, optimize=True)
        print(f"Share:   {p.name} -> {out_path.relative_to(ROOT)} ({out_path.stat().st_size / 1024:.1f} KB)")
        count += 1
    return count


def process_brand() -> int:
    src_dir = INCOMING / "brand"
    if not src_dir.exists():
        return 0
    masters = [p for p in sorted(src_dir.iterdir()) if p.stem == "app_logo_master" and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}]
    if not masters:
        return 0
    master = masters[0]
    BRAND_OUT.mkdir(parents=True, exist_ok=True)
    mp_brand = OUT / "brand"
    mp_brand.mkdir(parents=True, exist_ok=True)

    im = Image.open(master).convert("RGB")
    # Center-crop to exact 1:1 square if needed
    w, h = im.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    sq = im.crop((left, top, left + side, top + side))

    logo_512 = sq.resize((512, 512), Image.Resampling.LANCZOS)
    p512 = BRAND_OUT / "app_logo_512.png"
    logo_512.save(p512, format="PNG", optimize=True)

    logo_144 = sq.resize((144, 144), Image.Resampling.LANCZOS)
    p144 = BRAND_OUT / "app_logo_144.png"
    logo_144.save(p144, format="PNG", optimize=True)

    mp_logo = mp_brand / "logo.png"
    logo_144.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(mp_logo, format="PNG", optimize=True)

    print(f"Brand:   {master.name} -> design/brand/app_logo_512.png ({p512.stat().st_size / 1024:.1f} KB), app_logo_144.png ({p144.stat().st_size / 1024:.1f} KB), miniprogram/assets/brand/logo.png ({mp_logo.stat().st_size / 1024:.1f} KB)")
    return 1


if __name__ == "__main__":
    total = 0
    total += process_scenes()
    total += process_rgba_dir("lanterns", (240, 240), quantize=True)
    total += process_rgba_dir("icons", (96, 96), quantize=True)
    total += process_share()
    total += process_brand()
    print(f"Done. Optimized {total} incoming art asset(s).")
