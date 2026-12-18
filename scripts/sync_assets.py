"""Sync and optimize Shade Paws visual assets from the Unity repo into ShadePaws-Web."""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont
import imageio_ffmpeg

WEB_ROOT = Path(__file__).resolve().parent.parent
GAME_ROOT = WEB_ROOT.parent / "ShadePaws"
ASSETS = WEB_ROOT / "assets"
IMG = ASSETS / "img"
VIDEO = ASSETS / "video"
FONTS = ASSETS / "fonts"


def ensure_dirs() -> None:
    for d in [
        IMG,
        IMG / "dial",
        IMG / "icons",
        IMG / "worlds",
        IMG / "gallery" / "landscape",
        IMG / "gallery" / "portrait-id",
        IMG / "gallery" / "portrait-en",
        IMG / "umbra",
        VIDEO,
        FONTS,
    ]:
        d.mkdir(parents=True, exist_ok=True)


def save_webp(src: Path, dst: Path, max_w: int, quality: int = 84) -> None:
    with Image.open(src) as im:
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        if im.width > max_w:
            h = round(im.height * max_w / im.width)
            im = im.resize((max_w, h), Image.Resampling.LANCZOS)
        im.save(dst, "WEBP", quality=quality, method=6)


def save_png(src: Path, dst: Path, max_w: int) -> None:
    with Image.open(src) as im:
        im = im.convert("RGBA")
        if im.width > max_w:
            h = round(im.height * max_w / im.width)
            im = im.resize((max_w, h), Image.Resampling.LANCZOS)
        im.save(dst, "PNG", optimize=True)


def save_jpg(src: Path, dst: Path, max_w: int, quality: int = 88) -> None:
    with Image.open(src) as im:
        im = im.convert("RGB")
        if im.width > max_w:
            h = round(im.height * max_w / im.width)
            im = im.resize((max_w, h), Image.Resampling.LANCZOS)
        im.save(dst, "JPEG", quality=quality, optimize=True)


def build_og_card(out_path: Path, tagline: str) -> None:
    bg_src = GAME_ROOT / "ArtSource/Store/Final/Master/KeyArt_Landscape_3840x2160.jpg"
    logo_src = GAME_ROOT / "ArtSource/Store/Final/Master/Logo_Transparent.png"
    font_path = GAME_ROOT / "Assets/ShadePaws/Resources/Title/Fredoka-Bold.ttf"

    w, h = 1200, 630
    with Image.open(bg_src) as bg:
        bg = bg.convert("RGB")
        # Crop center-right slightly so Umbra sits nicely on the right half
        target_ratio = w / h
        cur_ratio = bg.width / bg.height
        if cur_ratio > target_ratio:
            new_w = round(bg.height * target_ratio)
            left = (bg.width - new_w) // 2
            bg = bg.crop((left, 0, left + new_w, bg.height))
        else:
            new_h = round(bg.width / target_ratio)
            top = (bg.height - new_h) // 2
            bg = bg.crop((0, top, bg.width, top + new_h))
        bg = bg.resize((w, h), Image.Resampling.LANCZOS)

    # Smooth blended vignette (left + bottom) using pixel-safe alpha composite
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px_ov = overlay.load()
    for y in range(h):
        ty = max(0.0, (y - h * 0.62) / (h * 0.38))
        ay = (ty ** 1.6) * 0.52
        for x in range(w):
            tx = max(0.0, 1.0 - (x / (w * 0.64)))
            ax = (tx ** 1.5) * 0.72
            alpha = int(min(1.0, ax + ay - ax * ay) * 255)
            if alpha:
                px_ov[x, y] = (27, 35, 82, alpha)

    canvas = Image.alpha_composite(bg.convert("RGBA"), overlay)

    with Image.open(logo_src) as logo:
        logo = logo.convert("RGBA")
        lw = 440
        lh = round(logo.height * lw / logo.width)
        logo = logo.resize((lw, lh), Image.Resampling.LANCZOS)
        canvas.alpha_composite(logo, (48, 86))

    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(str(font_path), 24)
    bbox = draw.textbbox((0, 0), tagline, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    px, py = 48, 526
    pad_x, pad_y = 22, 12
    pill_box = (px, py, px + tw + pad_x * 2, py + th + pad_y * 2 + 4)
    # 3D lip
    draw.rounded_rectangle(
        (pill_box[0], pill_box[1] + 5, pill_box[2], pill_box[3] + 5),
        radius=26,
        fill=(217, 138, 28, 255),
        outline=(27, 35, 82, 255),
        width=3,
    )
    draw.rounded_rectangle(
        pill_box,
        radius=26,
        fill=(255, 200, 61, 255),
        outline=(27, 35, 82, 255),
        width=3,
    )
    draw.text((px + pad_x, py + pad_y - 2), tagline, font=font, fill=(27, 35, 82, 255))

    canvas.convert("RGB").save(out_path, "JPEG", quality=88, optimize=True)


def build_trailer_poster(out_path: Path, frame_rel: str = "Recordings/Trailer1/landscape/00190.jpg") -> None:
    """Create a rich 1280x720 poster for the YouTube Trailer 1 embed."""
    frame_src = GAME_ROOT / frame_rel
    logo_src = GAME_ROOT / "ArtSource/Store/Final/Master/Logo_Transparent.png"
    with Image.open(frame_src) as bg:
        bg = bg.convert("RGBA").resize((1280, 720), Image.Resampling.LANCZOS)
    # Warm vignette
    overlay = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for y in range(720):
        dist = abs(y - 360) / 360.0
        a = int((dist ** 2.2) * 115)
        od.line([(0, y), (1280, y)], fill=(27, 35, 82, a))
    canvas = Image.alpha_composite(bg, overlay)
    with Image.open(logo_src) as logo:
        logo = logo.convert("RGBA")
        lw = 340
        lh = round(logo.height * lw / logo.width)
        logo = logo.resize((lw, lh), Image.Resampling.LANCZOS)
        canvas.alpha_composite(logo, (48, 42))
    canvas.convert("RGB").save(out_path, "WEBP", quality=86, method=6)


def build_dial_sequence() -> None:
    """Export 26 real Unity diorama frames for the interactive sun-dial scrubber."""
    frames_dir = GAME_ROOT / "Recordings/Trailer1/landscape"
    meta = json.loads((frames_dir / "meta.json").read_text(encoding="utf-8"))
    knob_map = meta.get("knob", {})

    # Frames 450..600 inclusive, step 6 -> 26 frames smoothly rotating sun from 35 deg to 270 deg
    indices = list(range(450, 601, 6))
    dial_meta = []
    for i, fidx in enumerate(indices):
        src = frames_dir / f"{fidx:05d}.jpg"
        dst = IMG / "dial" / f"{i:02d}.webp"
        save_webp(src, dst, max_w=960, quality=78)
        entry = knob_map.get(str(fidx), [270, 25, 0])
        az = round(float(entry[0])) % 360
        el = round(float(entry[1]))
        # Path becomes clearly shaded & safe near the end (frames 582..600, az 270..275)
        safe = fidx >= 582
        dial_meta.append({"i": i, "az": az, "el": el, "safe": safe})

    (IMG / "dial" / "dial-meta.json").write_text(
        json.dumps(dial_meta, separators=(",", ":")), encoding="utf-8"
    )
    print(f"Exported {len(indices)} interactive sun-dial frames.")


def build_step_videos() -> None:
    """Create 3 tiny silent looping MP4 clips for the 3-step How to Play cards."""
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    frames_dir = GAME_ROOT / "Recordings/Trailer1/landscape"

    clips = [
        # Step 1: Turn the sun -> shadow sweeps across tiles
        ("step1-sun", 450, 165, 598),
        # Step 2: Solar panel lights up & bascule bridge drops in the shade
        ("step2-shadow", 660, 82, 710),
        # Step 3: Umbra walks across the shady bridge into the golden portal
        ("step3-portal", 738, 108, 792),
    ]

    for name, start_frame, count, poster_frame in clips:
        out_mp4 = VIDEO / f"{name}.mp4"
        out_poster = VIDEO / f"{name}-poster.webp"
        save_webp(frames_dir / f"{poster_frame:05d}.jpg", out_poster, max_w=720, quality=80)

        cmd = [
            ffmpeg,
            "-y",
            "-framerate",
            "30",
            "-start_number",
            str(start_frame),
            "-i",
            str(frames_dir / "%05d.jpg"),
            "-frames:v",
            str(count),
            "-vf",
            "scale=720:-2:flags=lanczos",
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            "26",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-an",
            str(out_mp4),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        size_kb = out_mp4.stat().st_size / 1024
        print(f"Built {out_mp4.name}: {size_kb:.1f} KB")


def sync_all() -> None:
    if not GAME_ROOT.exists():
        sys.exit(f"ShadePaws repo not found at {GAME_ROOT}")

    ensure_dirs()

    # 1. Fonts
    shutil.copy2(GAME_ROOT / "Assets/ShadePaws/Resources/Title/Fredoka-Bold.ttf", FONTS / "Fredoka-Bold.ttf")
    shutil.copy2(GAME_ROOT / "Assets/ShadePaws/Resources/Title/Fredoka-OFL.txt", FONTS / "Fredoka-OFL.txt")

    # 2. Favicons & App Icon
    shutil.copy2(GAME_ROOT / "ArtSource/Store/Final/Desktop/icon/ShadePaws.ico", IMG / "favicon.ico")
    shutil.copy2(GAME_ROOT / "ArtSource/Store/Final/Desktop/icon/png/ShadePaws_32.png", IMG / "favicon-32.png")
    save_png(GAME_ROOT / "ArtSource/Icon/Store/AppStore_Icon_1024.png", IMG / "apple-touch-icon.png", 180)
    shutil.copy2(GAME_ROOT / "ArtSource/Icon/Store/GooglePlay_Icon_512.png", IMG / "icon-512.png")
    save_png(IMG / "icon-512.png", IMG / "icon-96.png", 96)

    # 3. Logos & Studio branding
    save_webp(GAME_ROOT / "ArtSource/Store/Final/Master/Logo_Transparent.png", IMG / "logo-shade-paws.webp", 960, quality=90)
    save_png(GAME_ROOT / "ArtSource/Store/Final/Master/Logo_Transparent.png", IMG / "logo-shade-paws.png", 1200)
    save_png(GAME_ROOT / "ArtSource/Store/Final/Master/Logo_Mono_White.png", IMG / "logo-mono-white.png", 960)
    save_png(GAME_ROOT / "ArtSource/Store/Final/Master/Logo_Mono_Navy.png", IMG / "logo-mono-navy.png", 960)
    save_png(GAME_ROOT / "Assets/ShadePaws/Resources/Studio/JumboxWordmark.png", IMG / "jumbox-wordmark.png", 600)

    # 4. Hero & Key Art
    save_webp(GAME_ROOT / "ArtSource/Store/Final/Master/KeyArt_Landscape_3840x2160.jpg", IMG / "hero-umbra-landscape.webp", 1600, quality=85)
    save_webp(GAME_ROOT / "ArtSource/Store/Final/Master/KeyArt_Portrait_2160x3840.jpg", IMG / "hero-umbra-portrait.webp", 900, quality=84)
    build_trailer_poster(IMG / "trailer-poster.webp")
    build_trailer_poster(IMG / "trailer2-poster.webp", "Recordings/Trailer2/landscape/00420.jpg")

    # 5. Open Graph Cards (ID, EN & /get download card)
    build_og_card(IMG / "og-card-id.jpg", "Putar matahari, geser bayangan, bantu Umbra pulang.")
    build_og_card(IMG / "og-card-en.jpg", "Turn the sun, shape the shadows, guide Umbra home.")
    save_jpg(GAME_ROOT / "ArtSource/Promo/Promo_Tersedia_social_1200x630_en.png", IMG / "og-card-get.jpg", 1200, quality=88)

    # 6. Badges & 3D Game Icons (Mechanics + Cosmetics)
    save_webp(GAME_ROOT / "Assets/ShadePaws/Resources/ChapterMap/BadgePawFull.png", IMG / "badge-paw.webp", 160, quality=90)
    save_webp(GAME_ROOT / "Assets/ShadePaws/Resources/ChapterMap/BadgeLock.png", IMG / "badge-lock.webp", 160, quality=90)

    mech_icons = [
        ("IconStep_Panel.png", "mech-panel.webp"),
        ("IconStep_Bridge.png", "mech-bridge.webp"),
        ("IconStep_MeltIce.png", "mech-ice.webp"),
        ("IconStep_Crate.png", "mech-crate.webp"),
        ("IconStep_Mirror.png", "mech-mirror.webp"),
        ("IconStep_Filter.png", "mech-filter.webp"),
        ("IconStep_Sun.png", "mech-sun.webp"),
        ("IconStep_Shadow.png", "mech-shadow.webp"),
        ("IconStep_Portal.png", "mech-portal.webp"),
    ]
    for src_name, dst_name in mech_icons:
        save_webp(GAME_ROOT / "Assets/ShadePaws/Resources/Hint" / src_name, IMG / "icons" / dst_name, 192, quality=90)

    cosmetic_icons = [
        ("Icon_Collar0.png", "cos-collar-0.webp"),
        ("Icon_Collar1.png", "cos-collar-1.webp"),
        ("Icon_Collar2.png", "cos-collar-2.webp"),
        ("Icon_Collar3.png", "cos-collar-3.webp"),
        ("Icon_witch.png", "cos-witch.webp"),
        ("Icon_scarf.png", "cos-scarf.webp"),
        ("Icon_glasses.png", "cos-glasses.webp"),
        ("Icon_coat_original.png", "cos-coat-orig.webp"),
        ("Icon_tuxedo.png", "cos-tuxedo.webp"),
        ("Icon_calico.png", "cos-calico.webp"),
        ("Icon_siamese.png", "cos-siamese.webp"),
        ("Icon_origami.png", "cos-origami.webp"),
        ("Icon_lantern.png", "cos-lantern.webp"),
        ("Icon_moon.png", "cos-moon.webp"),
    ]
    for src_name, dst_name in cosmetic_icons:
        save_webp(GAME_ROOT / "Assets/ShadePaws/Resources/Collection" / src_name, IMG / "icons" / dst_name, 192, quality=90)

    # 7. Five Worlds (Islands + Clean HUD-less Shots; Teluk Senja dari Unity: WebShotCapture)
    islands = [
        ("TamanAktif.png", "island-taman.webp"),
        ("SungaiAktif.png", "island-sungai.webp"),
        ("BentengAktif.png", "island-benteng.webp"),
        ("MenaraAktif.png", "island-menara.webp"),
        ("PantaiAktif.png", "island-teluk.webp"),
    ]
    for src_name, dst_name in islands:
        save_webp(GAME_ROOT / "Assets/ShadePaws/Resources/ChapterMap" / src_name, IMG / "worlds" / dst_name, 420, quality=88)

    world_shots = [
        # Trailer 2 (10 Des): shot dunia_* tanpa HUD dengan dekorasi dunia terbaru; frame tengah tiap shot.
        (GAME_ROOT / "Recordings/Trailer2/landscape/01015.jpg", "world-taman.webp"),
        (GAME_ROOT / "Recordings/Trailer2/landscape/01090.jpg", "world-sungai.webp"),
        (GAME_ROOT / "Recordings/Trailer2/landscape/01165.jpg", "world-benteng.webp"),
        (GAME_ROOT / "Recordings/Trailer2/landscape/01240.jpg", "world-menara.webp"),
        # Teluk Senja (17 Des): Unity Editor, Shade Paws -> Aset Toko -> Ambil Bidikan Situs (Recordings/Web/<nama>).
        (GAME_ROOT / "Recordings/Web/w1/teluk_a.png", "world-teluk.webp"),
    ]
    for src, dst_name in world_shots:
        save_webp(src, IMG / "worlds" / dst_name, 960, quality=84)

    # 8. Umbra & Collection Showcase
    save_webp(GAME_ROOT / "Recordings/Trailer1/landscape/00190.jpg", IMG / "umbra/umbra-closeup.webp", 1080, quality=86)
    save_webp(GAME_ROOT / "ArtSource/Store/Raw/phone_id/09_koleksi.png", IMG / "umbra/koleksi-id.webp", 720, quality=85)
    save_webp(GAME_ROOT / "ArtSource/Store/Raw/phone_en/09_koleksi.png", IMG / "umbra/koleksi-en.webp", 720, quality=85)

    # 9. Gallery (Landscape 16:9 & Portrait 9:16 for ID & EN)
    landscape_gallery = [
        (GAME_ROOT / "ArtSource/Store/Final/Steam/screenshots/id/01_matahari.jpg", "01-matahari.webp"),
        (GAME_ROOT / "ArtSource/Store/Final/Steam/screenshots/id/03_jembatan.jpg", "02-jembatan.webp"),
        (GAME_ROOT / "ArtSource/Store/Final/Steam/screenshots/id/04_es.jpg", "03-es.webp"),
        (GAME_ROOT / "ArtSource/Store/Final/Steam/screenshots/id/05_kaca.jpg", "04-kaca.webp"),
        (GAME_ROOT / "ArtSource/Store/Final/Steam/screenshots/id/06_sungai.jpg", "05-sungai.webp"),
        (GAME_ROOT / "ArtSource/Store/Final/Steam/screenshots/id/07_benteng.jpg", "06-benteng.webp"),
        (GAME_ROOT / "ArtSource/Store/Final/Steam/screenshots/id/08_menara.jpg", "07-menara.webp"),
        (GAME_ROOT / "ArtSource/Store/Final/Master/KeyArt_Landscape_3840x2160.jpg", "08-umbra.webp"),
    ]
    for src, dst_name in landscape_gallery:
        save_webp(src, IMG / "gallery/landscape" / dst_name, 1280, quality=84)

    portrait_names = [
        ("01_matahari.png", "01-matahari.webp"),
        ("03_jembatan.png", "02-jembatan.webp"),
        ("04_es.png", "03-es.webp"),
        ("05_kaca.png", "04-kaca.webp"),
        ("09_koleksi.png", "05-koleksi.webp"),
        ("10_peta.png", "06-peta.webp"),
    ]
    for lang in ("id", "en"):
        for src_name, dst_name in portrait_names:
            save_webp(
                GAME_ROOT / f"ArtSource/Store/Raw/phone_{lang}" / src_name,
                IMG / f"gallery/portrait-{lang}" / dst_name,
                640,
                quality=83,
            )

    # 10. Interactive Sun-Dial 26-frame sequence + 3 Step Videos
    build_dial_sequence()
    build_step_videos()

    total_bytes = sum(p.stat().st_size for p in ASSETS.rglob("*") if p.is_file())
    print(f"Asset sync complete! Total assets size: {total_bytes / (1024 * 1024):.2f} MB")


if __name__ == "__main__":
    sync_all()
