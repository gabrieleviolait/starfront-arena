"""Import the exact user-provided OVERDRIVE soundtrack archive without changing gameplay."""
import argparse
import hashlib
from pathlib import Path
import zipfile

FILES = {
    "avizura-chaoz-mirage.mp3": "b333a9e8ef90068c84bc46e65636dc2c57589cd645bf9f2a8a6fc7339851f7ba",
    "avizura-chaoz-mirage.opus.ogg": "74c13cf23b5fd2406d0ff2821f2fce555cb235f7b4ff7095bd4fa29058bedea6",
    "paragonx9-chaoz-fantasy.mp3": "6102c77d86b7d131dc5d7f4e4eff6e7b0df2c8165bd8bdfc7c63757e486f0e14",
    "paragonx9-chaoz-fantasy.opus.ogg": "3f67c9475de24c22e0ac07347427702b7b5f73b507b0fa69261e1c68de4c5ca4",
    "paragonx9-chaoz-lyth3ro.mp3": "3224bbfca286453c8d439b67069550a6e8a42f31bd45cfd13c0e342992bb0a3d",
    "paragonx9-chaoz-lyth3ro.opus.ogg": "09831d543307bffbc75cbc6a9ec18d0834a61f1ec9626a92cd4890755e5dc66f",
}
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    audio = root / "public/assets/audio"
    manifest = root / "public/asset-variants.js"
    source = manifest.read_text(encoding="utf-8")
    marker = "export const ASSET_VARIANTS=Object.freeze({\n"
    if source.count(marker) != 1:
        parser.error("Unexpected asset manifest structure.")
    verified = {}
    with zipfile.ZipFile(args.archive) as z:
        for name, digest in FILES.items():
            matches = [i for i in z.infolist() if not i.is_dir() and i.filename.endswith("/public/assets/audio/" + name)]
            if len(matches) != 1 or matches[0].file_size > 16_000_000:
                parser.error(f"Missing, duplicate or oversized archive entry: {name}")
            data = z.read(matches[0])
            if hashlib.sha256(data).hexdigest() != digest:
                parser.error(f"Checksum mismatch: {name}")
            dest = audio / name
            if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
                parser.error(f"Existing file differs: {dest}")
            verified[name] = data
    for name in sorted(FILES):
        if not name.endswith(".mp3"):
            continue
        key = f'"assets/audio/{name}"'
        entry = f'  {key}: "assets/audio/{name[:-4]}.opus.ogg",\n'
        if key in source:
            if entry.strip().rstrip(",") not in source:
                parser.error(f"Conflicting manifest entry: {name}")
            continue
        source = source.replace(marker, marker + entry, 1)
    for name, data in verified.items():
        dest = audio / name
        if not dest.exists():
            dest.write_bytes(data)
    manifest.write_text(source, encoding="utf-8")
    print("OVERDRIVE soundtrack: six verified files installed; Opus variants registered.")
    print("Run npm test, commit public/assets/audio and public/asset-variants.js, then deploy Pages.")
if __name__ == "__main__":
    main()
