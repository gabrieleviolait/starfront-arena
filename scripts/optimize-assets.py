#!/usr/bin/env python3
"""Create smaller verified alternatives from the repository's existing assets.
No resize, no geometry change, no source deletion. Run from repository root.
Requires Pillow with WebP and FFmpeg/ffprobe with libopus.
"""
import hashlib
import json
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
variants = {}
report = []

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def relative(path):
    return path.relative_to(PUBLIC).as_posix()

def accept(source, target, info):
    before, after = source.stat().st_size, target.stat().st_size
    row = {'source': relative(source), 'before': before, 'after': before, 'selected': relative(source), **info}
    if after < before:
        row.update(after=after, selected=relative(target), sha256=sha(target))
        variants[relative(source)] = relative(target)
    else:
        target.unlink()
        row['reason'] = 'alternative not smaller'
    report.append(row)
    print(f"{row['source']}: {before:,} -> {row['after']:,} bytes", flush=True)

def image_convert(source):
    im = Image.open(source)
    mode = 'RGBA' if ('A' in im.getbands() or 'transparency' in im.info) else 'RGB'
    original = im.convert(mode)
    target = source.with_suffix('.webp')
    # Masks, alpha layers and exact overlays remain lossless, including RGB
    # beneath transparent pixels. Photographic albedo stays full-size.
    exact = source.suffix.lower() == '.png' or source.stem in ('earth-clouds','earth-night')
    opts = {'method': 6, 'exact': True}
    if im.info.get('icc_profile'):
        opts['icc_profile'] = im.info['icc_profile']
    if exact:
        original.save(target, 'WEBP', lossless=True, quality=100, **opts)
        decoded = Image.open(target).convert(mode)
        assert original.size == decoded.size and original.tobytes() == decoded.tobytes(), source
        info = {'kind': 'image', 'codec': 'webp-lossless', 'dimensions': list(im.size), 'pixel_exact': True, 'decoded_sha256': hashlib.sha256(original.tobytes()).hexdigest()}
    else:
        quality = 98 if source.stem == 'sun' else 95
        original.save(target, 'WEBP', quality=quality, **opts)
        decoded = Image.open(target).convert(mode)
        assert decoded.size == original.size, source
        mse = sum(ImageStat.Stat(ImageChops.difference(original, decoded)).rms[i]**2 for i in range(len(original.getbands()))) / len(original.getbands())
        psnr = 10*math.log10(255**2/mse) if mse else 100.0
        # Reject visible-risk transcodes instead of lowering quality just to meet a size target.
        if psnr < 38:
            target.unlink()
            report.append({'source': relative(source), 'selected': relative(source), 'before': source.stat().st_size, 'after': source.stat().st_size, 'kind': 'image', 'reason': 'PSNR below 38 dB', 'psnr_db': round(psnr, 2)})
            print(f'{source.name}: kept original (PSNR {psnr:.2f} dB)', flush=True)
            return
        info = {'kind': 'image', 'codec': 'webp', 'quality': quality, 'dimensions': list(im.size), 'psnr_db': round(psnr, 2)}
    accept(source, target, info)

def probe(path):
    result = subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=codec_name,channels,sample_rate:format=duration','-of','json',str(path)])
    return json.loads(result)

def audio_convert(source):
    target = source.with_suffix('.opus.ogg')
    before = probe(source)
    stream = before['streams'][0]
    bitrate = '96k' if source.stem == 'missile-blast-2' else '128k'
    subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-i',str(source),'-map','0:a:0','-vn','-map_metadata','0','-c:a','libopus','-b:a',bitrate,'-vbr','on','-compression_level','10','-application','audio','-f','ogg',str(target)], check=True)
    after = probe(target)
    a = after['streams'][0]
    duration, converted = float(before['format']['duration']), float(after['format']['duration'])
    assert a['codec_name'] == 'opus' and a['channels'] == stream['channels'], source
    assert abs(duration-converted) < 0.12, (source, duration, converted)
    # Decode the entire stream to detect malformed files, not just its header.
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(target),'-f','null','-'],check=True)
    accept(source,target,{'kind':'audio','codec':'opus','bitrate':bitrate,'channels':a['channels'],'duration_seconds':round(converted,3),'source_rate':int(stream['sample_rate']),'output_rate':int(a['sample_rate'])})

def main():
    for source in sorted((PUBLIC/'assets/planets').iterdir()):
        if source.suffix.lower() in ('.jpg','.jpeg','.png'):
            image_convert(source)
    for source in sorted((PUBLIC/'assets/scenic/space').glob('*.png')):
        image_convert(source)
    for source in sorted((PUBLIC/'assets/audio').glob('*.mp3')):
        audio_convert(source)
    result = {'before_bytes':sum(r['before'] for r in report),'preferred_bytes':sum(r['after'] for r in report),'converted':len(variants),'files':report}
    result['saved_bytes'] = result['before_bytes']-result['preferred_bytes']
    (PUBLIC/'asset-variants.js').write_text('// Generated by scripts/optimize-assets.py; originals are fallback.\nexport const ASSET_VARIANTS=Object.freeze('+json.dumps(variants,indent=2,sort_keys=True)+');\n')
    (ROOT/'docs/asset-optimization.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items() if k!='files'},indent=2),flush=True)

if __name__ == '__main__':
    main()
