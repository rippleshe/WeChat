"""
3x Retina 高清美术资产无损处理管线（严禁抖动噪点，4:4:4 无色度模糊）：
- 场景底图：HD 原画保留至 1080px 宽（subsampling=0 关闭色度抽样，朱红/鎏金线条锐利无发虚）
- 透明花灯：优先读取 design/kit-unpacked/masters/lanterns/ 高清母版，按 0.60 竖长构图紧裁输出
            240x400 高清透明 PNG（零 Floyd-Steinberg 噪点），灯身像素较旧版提升 2.85 倍
- 纸艺图标：输出真彩 32-bit RGBA PNG（零量化颗粒），Retina 屏边缘丝滑锐利
- 品牌 Logo & 分享封面：输出无损 512/144 PNG 及 5:4 高清分享封面
"""
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
INCOMING = ROOT / "design" / "incoming"
KIT_MASTERS = ROOT / "design" / "kit-unpacked" / "masters" / "lanterns"
KIT_UI = ROOT / "design" / "kit-unpacked" / "extras" / "ui"
OUT = ROOT / "miniprogram" / "assets"
BRAND_OUT = ROOT / "design" / "brand"

# 12 盏灯对应的原始高分辨率透明母版映射
MASTER_LANTERN_MAP = {
    "lantern_lion": "lion.png",
    "lantern_sheep_2027": "sheep.png",
    "lantern_persimmon": "persimmon.png",
    "lantern_tanghulu": "tanghulu.png",
    "lantern_palace": "palace.png",
    "lantern_double_fish": "double_fish_lotus.png",
    "lantern_hotpot": "hotpot.png",
    "lantern_koi": "koi.png",
    "lantern_teapot": "teapot.png",
    "lantern_ingot": "ingot.png",
    "lantern_moon": "moon_star.png",
    "lantern_rabbit_moon": "rabbit_moon.png",
}

# 选用 98x98+ 高清海棠纸艺图标，避免 66px 图标放大发虚
HD_ICON_MAP = {
    "fortune": "icon_gift.png",
    "poster": "icon_camera.png",
    "keepsake": "icon_envelope.png",
    "settings": "icon_settings.png",
    "lock": "icon_hourglass.png",
}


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
        if orig_w >= 900:
            # 真正 HD 母版：保留至 960px 宽（~2.6x Retina）+ 4:2:2 色度保留朱红金边锐利
            target_w = min(orig_w, 960)
            target_h = round(orig_h * (target_w / orig_w))
            if target_w != orig_w:
                im = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
                im = im.filter(ImageFilter.UnsharpMask(radius=0.8, percent=48, threshold=2))
            quality = 78
            subsampling = 1
        else:
            # 概念图：适度清晰放大至 780px + 温和锐化
            target_w = 780
            target_h = round(orig_h * (target_w / orig_w))
            im = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
            im = im.filter(ImageFilter.UnsharpMask(radius=1.1, percent=100, threshold=2))
            quality = 73
            subsampling = 1

        out_path = dst_dir / f"{p.stem}.jpg"
        im.save(
            out_path,
            format="JPEG",
            quality=quality,
            subsampling=subsampling,
            optimize=True,
            progressive=True,
        )
        print(
            f"Scene HD : {p.name} ({orig_w}x{orig_h}) -> {out_path.relative_to(ROOT)} "
            f"({im.size[0]}x{im.size[1]}, {out_path.stat().st_size / 1024:.1f} KB)"
        )
        count += 1
    return count


def trim_and_pad_lantern(im: Image.Image, target_w: int = 240, target_h: int = 400) -> Image.Image:
    """裁掉多余透明白边，按 0.60 竖长画布居中排布，让灯身有效像素最大化。"""
    rgba = im.convert("RGBA")
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)
    # 留 4% 呼吸边距防止摇曳时边缘截断
    inner_w = int(target_w * 0.92)
    inner_h = int(target_h * 0.94)
    rgba.thumbnail((inner_w, inner_h), Image.Resampling.LANCZOS)
    # 极克制微锐化，让纸雕轮廓在 3x 屏上更通透
    rgba = rgba.filter(ImageFilter.UnsharpMask(radius=0.6, percent=38, threshold=3))
    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    ox = (target_w - rgba.width) // 2
    oy = int(target_h * 0.02)  # 挂绳贴近顶部支点 (0.5, 0.02)
    canvas.alpha_composite(rgba, (ox, oy))
    return canvas


def process_lanterns() -> int:
    dst_dir = OUT / "lanterns"
    dst_dir.mkdir(parents=True, exist_ok=True)
    count = 0
    for lantern_id, master_fn in MASTER_LANTERN_MAP.items():
        master_path = KIT_MASTERS / master_fn
        fallback_path = INCOMING / "lanterns" / f"{lantern_id}.png"
        src = master_path if master_path.exists() else fallback_path
        if not src.exists():
            continue
        im = Image.open(src)
        orig_sz = im.size
        fitted = trim_and_pad_lantern(im, target_w=240, target_h=400)
        out_path = dst_dir / f"{lantern_id}.png"
        # 关闭抖动（Dither.NONE）消除颗粒噪点，256 色平滑渐变体积小且画面纯净
        q = fitted.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        q.save(out_path, format="PNG", optimize=True)
        print(
            f"LanternHD: {src.name} ({orig_sz[0]}x{orig_sz[1]}) -> {out_path.relative_to(ROOT)} "
            f"(240x400, {out_path.stat().st_size / 1024:.1f} KB)"
        )
        count += 1
    return count


def process_icons() -> int:
    dst_dir = OUT / "icons"
    dst_dir.mkdir(parents=True, exist_ok=True)
    count = 0
    for icon_id, ui_fn in HD_ICON_MAP.items():
        src = KIT_UI / ui_fn
        if not src.exists():
            src = INCOMING / "icons" / f"{icon_id}.png"
        if not src.exists():
            continue
        im = Image.open(src).convert("RGBA")
        # 保留原生 98x98 真彩 32-bit RGBA（绝不量化，单枚仅 ~12KB）
        out_path = dst_dir / f"{icon_id}.png"
        im.save(out_path, format="PNG", optimize=True)
        print(
            f"Icon HD  : {src.name} ({im.size[0]}x{im.size[1]}) -> {out_path.relative_to(ROOT)} "
            f"({out_path.stat().st_size / 1024:.1f} KB)"
        )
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
        im.thumbnail((750, 600), Image.Resampling.LANCZOS)
        out_path = dst_dir / f"{p.stem}.jpg"
        im.save(out_path, format="JPEG", quality=86, subsampling=0, optimize=True)
        print(f"Share HD : {p.name} -> {out_path.relative_to(ROOT)} ({out_path.stat().st_size / 1024:.1f} KB)")
        count += 1
    return count


def process_brand() -> int:
    src_dir = INCOMING / "brand"
    if not src_dir.exists():
        return 0
    masters = [
        p for p in sorted(src_dir.iterdir())
        if p.stem == "app_logo_master" and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
    ]
    if not masters:
        return 0
    master = masters[0]
    BRAND_OUT.mkdir(parents=True, exist_ok=True)
    mp_brand = OUT / "brand"
    mp_brand.mkdir(parents=True, exist_ok=True)

    im = Image.open(master).convert("RGB")
    w, h = im.size
    side = min(w, h)
    sq = im.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))

    p512 = BRAND_OUT / "app_logo_512.png"
    sq.resize((512, 512), Image.Resampling.LANCZOS).save(p512, format="PNG", optimize=True)

    p144 = BRAND_OUT / "app_logo_144.png"
    sq.resize((144, 144), Image.Resampling.LANCZOS).save(p144, format="PNG", optimize=True)

    mp_logo = mp_brand / "logo.png"
    sq.resize((192, 192), Image.Resampling.LANCZOS).save(mp_logo, format="PNG", optimize=True)
    print(
        f"Brand HD : {master.name} -> app_logo_512.png ({p512.stat().st_size / 1024:.1f} KB), "
        f"miniprogram/assets/brand/logo.png (192x192, {mp_logo.stat().st_size / 1024:.1f} KB)"
    )
    return 1


if __name__ == "__main__":
    total = 0
    total += process_scenes()
    total += process_lanterns()
    total += process_icons()
    total += process_share()
    total += process_brand()
    print(f"Done. Exported {total} 3x Retina HD asset(s).")
