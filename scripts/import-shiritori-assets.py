"""Import reviewed per-agent image batches into the shiritori data files.

Each CSV requires reading,word,filename,scene,sourceSheet,tileIndex,generatedAt.
For entries sharing reading and word, supply the vocabulary row id (1-based,
excluding the header) or an exact meaning to avoid assigning to another sense.
Paths are resolved from the repository root, regardless of the working directory.
All batches are checked before either shared data file is changed.
"""
import argparse
import csv
import json
import re
import hashlib
import importlib.util
import math
import os
from pathlib import Path
from shiritori_history import write_history
from shiritori_image_variants import ImagePlan, sense_key
from shiritori_margin_proof import ApprovedCrops, METHOD as MARGIN_METHOD
from shiritori_partial_crop_proof import METHOD as PARTIAL_METHOD
from shiritori_manifest import read_manifest, write_manifest

from PIL import Image


def read_approved_snapshot_tip(path):
    """Read the most recent compact history record from the existing snapshot."""
    with path.open("rb") as stream:
        size = stream.seek(0, 2)
        stream.seek(max(0, size - 4 * 1024 * 1024))
        tail = stream.read().rstrip()
    if size <= 4 * 1024 * 1024:
        return json.loads(tail)[-1]["afterSha256"]
    # Compact records use different first keys. Find the final object from the
    # array terminator while ignoring braces and brackets inside JSON strings.
    if not tail.endswith(b"}]"):
        raise ValueError("Expected existing compact dictionary history")
    depth = 0
    in_string = False
    for position in range(len(tail) - 2, -1, -1):
        char = tail[position]
        if char == ord('"'):
            preceding = position - 1
            while preceding >= 0 and tail[preceding] == 92:
                preceding -= 1
            if (position - preceding) % 2:
                in_string = not in_string
        if in_string:
            continue
        if char in b"}]":
            depth += 1
        elif char in b"{[":
            depth -= 1
            if depth == 0 and char == ord("{") and position and tail[position - 1] == ord(","):
                latest = json.loads(tail[position:-1])
                return latest["afterSha256"]
    raise ValueError("Latest history record is outside the bounded snapshot read")



def append_approved_history(path, record):
    """Append to compact history without reopening or rewriting prior entries."""
    if read_approved_snapshot_tip(path) != record["beforeSha256"]:
        raise ValueError("Dictionary changed outside recorded imports.")
    addition = json.dumps(record, ensure_ascii=False, separators=(",", ":"),
                          allow_nan=False).encode("utf-8")
    ending = b"]\n"
    with path.open("r+b") as stream:
        original_size = stream.seek(0, 2)
        position = original_size - len(ending)
        stream.seek(position)
        if stream.read(len(ending)) != ending:
            raise ValueError("Expected existing compact dictionary history")
        stream.seek(position)
        try:
            stream.write(b"," + addition + ending)
            stream.flush()
            os.fsync(stream.fileno())
        except BaseException:
            stream.seek(position)
            stream.write(ending)
            stream.truncate(original_size)
            stream.flush()
            raise


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("batches", nargs="+", type=Path)
parser.add_argument("--dry-run", action="store_true", help="Validate the batch without writing files")
parser.add_argument("--approved-crops", nargs=2, metavar=("LEDGER", "SHA256"),
                    help="Use explicitly pinned approvals for selected original and margin-trimmed crops")
parser.add_argument("--dry-run-snapshot", type=Path,
                    help="Read the existing dictionary snapshot and proof files without staging assets")
parser.add_argument("--approved-source-root", type=Path,
                    help="Read pinned original sheets and tiles from their existing batch directory")
args = parser.parse_args()
if args.approved_source_root and not args.approved_crops:
    parser.error("--approved-source-root requires --approved-crops")
code_root = Path(__file__).resolve().parent.parent
if args.dry_run_snapshot and (not args.dry_run or not args.approved_crops):
    parser.error("--dry-run-snapshot requires --dry-run and --approved-crops")
root = args.dry_run_snapshot.resolve() if args.dry_run_snapshot else code_root
spec = importlib.util.spec_from_file_location('shiritori_grid', code_root / 'scripts/crop-shiritori-grid.py')
grid = importlib.util.module_from_spec(spec)
spec.loader.exec_module(grid)
validated_sheets = {}
csv_path = root / "whitelist.csv"
before_text = csv_path.read_text(encoding="utf-8")
approval = (ApprovedCrops(Path(args.approved_crops[0]), args.approved_crops[1], before_text,
                          root, local=args.dry_run_snapshot is not None, source_root=args.approved_source_root)
            if args.approved_crops else None)
manifest_path = root / "assets/shiritori/manifest.json"
with csv_path.open(encoding="utf-8-sig", newline="") as stream:
    reader = csv.DictReader(stream)
    fields = reader.fieldnames
    rows = list(reader)
lookup = {}
for row in rows:
    lookup.setdefault((row["reading"], row["word"]), []).append(row)
manifest = read_manifest(manifest_path)
ledger_path = root / "data/corrections/2026-10-11-ledger.json"
original_ids = json.loads(ledger_path.read_text(encoding="utf-8"))["currentOriginalIds"] if ledger_path.is_file() else []
registered = {asset["file"]: asset for asset in manifest["assets"]}
pending = []
seen_words = set()
seen_files = set()
for batch_path in args.batches:
    if not batch_path.is_absolute():
        batch_path = root / batch_path
    with batch_path.open(encoding="utf-8-sig", newline="") as stream:
        for item in csv.DictReader(stream):
            key = (item["reading"], item["word"])
            filename = item["filename"]
            if not filename.endswith(".png"):
                filename += ".png"
            if not re.fullmatch(r"[a-zA-Z0-9_-]+\.png", filename):
                raise ValueError(f"Invalid asset filename: {filename}")
            matches = lookup.get(key, [])
            if item.get("id"):
                row_id = int(item["id"])
                if not 1 <= row_id <= len(rows):
                    raise ValueError(f"Invalid vocabulary row ID: {row_id}")
                row = rows[row_id - 1]
                if (row["reading"], row["word"]) != key or (item.get("meaning") and item["meaning"] != row["meaning"]):
                    raise ValueError(f"Vocabulary row does not match batch: {row_id} / {key}")
            else:
                if item.get("meaning"):
                    matches = [row for row in matches if row["meaning"] == item["meaning"]]
                if len(matches) != 1:
                    raise ValueError(f"Word missing or ambiguous; supply id or meaning: {key}")
                row = matches[0]
                row_id = next(i for i, candidate in enumerate(rows, 1) if candidate is row)
            if row_id in seen_words or filename in seen_files:
                raise ValueError(f"Duplicate in supplied batches: {key} / {filename}")
            seen_words.add(row_id)
            seen_files.add(filename)
            asset_path = f"assets/shiritori/{filename}"
            if row.get("image_asset"):
                if not approval and row["image_asset"] == asset_path and filename in registered:
                    continue
                raise ValueError(f"Word already has another image: {key}")
            if filename in registered:
                raise ValueError(f"Filename already registered: {filename}")
            if approval is None:
                with Image.open(root / asset_path) as picture:
                    if picture.size != (256, 256):
                        raise ValueError(f"Expected 256px square: {filename}")
            sheet = item["sourceSheet"]
            sheet_path = root / "assets/shiritori" / sheet
            if not sheet.startswith("sheets/") or ".." in Path(sheet).parts or (not (approval and approval.local) and not sheet_path.is_file()):
                raise ValueError(f"Invalid or missing source sheet: {sheet}")
            date = item["generatedAt"]
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
                raise ValueError(f"Invalid generation date: {date}")
            scene = item["scene"]
            credit = item.get('credit') or 'AI生成イラスト'
            source_url = item.get('sourceUrl', '')
            portrait_credit = '国立国会図書館「近代日本人の肖像」（縮小・氏名と出典を付記）'
            if credit == portrait_credit:
                pinned = approval.by_file.get(filename) if approval is not None else None
                cited = pinned[1].get('portraitSource') if pinned else None
                if (not cited or cited.get('word') != row['word'] or cited.get('id') != row_id
                        or cited.get('credit') != credit or cited.get('page') != source_url
                        or cited.get('rights') != 'https://www.ndl.go.jp/portrait/about'
                        or not re.fullmatch(r'https://www[.]ndl[.]go[.]jp/portrait/datas/[0-9]+', source_url)):
                    raise ValueError('Portrait attribution differs from the pinned source: ' + filename)
            elif source_url or credit not in ('AI生成イラスト', 'プログラム生成図', '独自文字カード（外部検索なし）'):
                raise ValueError('Invalid generation credit: ' + filename)
            tile = int(item["tileIndex"])
            if tile < 1:
                raise ValueError(f"Invalid tile index: {tile}")
            evidence = None
            evidence_path = item.get('cropValidation', '')
            if date >= '2026-10-12' and not evidence_path and not any(
                    tag in Path(sheet).stem for tag in ('single-', 'diagram-')):
                raise ValueError('New contact-sheet assets require cropValidation evidence: ' + filename)
            approved_review = None
            crop_method = None
            if approval is not None:
                evidence, approved_review = approval.verify(grid, item, row_id, filename)
                method = approval.by_file[filename][0].get("method")
                crop_method = PARTIAL_METHOD if method == PARTIAL_METHOD else MARGIN_METHOD
            elif evidence_path:
                report_path = (root / evidence_path).resolve()
                if not report_path.is_relative_to(root) or not report_path.is_file():
                    raise ValueError('Invalid crop-validation report path')
                cache_key = (str(report_path), str(sheet_path))
                if cache_key not in validated_sheets:
                    validated_sheets[cache_key] = grid.verify_report(report_path, sheet_path, root / 'assets/shiritori')
                evidence = validated_sheets[cache_key].get(filename)
                if not evidence or evidence['tileIndex'] != tile:
                    raise ValueError('Filename or tile index differs from validated grid: ' + filename)
                crop_method = json.loads(report_path.read_text(encoding='utf-8'))['method']
            if evidence and not filename.endswith(f'-word-{row_id}.png'):
                raise ValueError('Validated tile filename must end in its vocabulary row ID: ' + filename)
            review_text = approved_review or f"目視確認済み: {scene}"
            if approval is not None:
                evidence = dict(evidence, approvalLedgerSha256=approval.sha256)
            pending.append((row, asset_path, {
                "reading": key[0], "word": key[1], "meaning": row["meaning"],
                "file": filename, "mode": "asset", "credit": credit,
                **({"sourceUrl": source_url} if source_url else {}),
                "prompt": item.get("prompt") or f"Children's picture-book contact sheet, tile {tile}: {scene}. Warm watercolor style, no text, no watermark.",
                "review": review_text, "status": "reviewed",
                "generatedAt": date, "sourceSheet": sheet, "tileIndex": tile,
                **({'cropValidation': evidence_path, 'cropBox': evidence['cropBox'],
                    'cropMethod': crop_method, 'sha256': evidence['sha256'],
                    'cropChecks': evidence} if evidence else {}),
                "aliases": [{
                    "id": row_id,
                    "originalId": original_ids[row_id - 1] if row_id <= len(original_ids) else None,
                    "reading": key[0], "word": key[1], "meaning": row["meaning"],
                    "reuseReason": ("確認済みの原典肖像を語義に割り当てた専用画像。" if source_url
                                    else "語義に合わせて新規生成した専用画像。"),
                    "sourceReview": review_text,
                }],
            }))
if approval is not None and seen_files != set(approval.by_file):
    raise ValueError("Registration must contain exactly the pinned approved tiles")
def verified_timeline_identity(row, biography):
    source_id = biography.get("sourceId", "")
    source_url = "https://www.wikidata.org/wiki/" + source_id
    evidence = biography.get("factEvidence", {})
    revision = evidence.get("revision")
    death = biography.get("death")
    if (not re.fullmatch(r"Q[1-9][0-9]*", source_id)
            or biography.get("sourceUrl") != source_url
            or type(revision) is not int or revision <= 0
            or biography.get("verificationSource") != f"{source_url}?oldid={revision}"
            or evidence.get("label") != row["word"]):
        return False
    birth = biography.get("birth")
    if death is None:
        birth_evidence = evidence.get("birth", {})
        return (
            evidence.get("human") is True and type(birth) is int
            and 100 <= birth <= 9999 and birth_evidence.get("year") == birth
            and birth_evidence.get("precision", 0) >= 9 and bool(birth_evidence.get("sources"))
            and row["meaning"].endswith(f"{birth}年生まれ。")
            and re.fullmatch(r"https://ja\.wikipedia\.org/w/index\.php\?oldid=[1-9][0-9]*",
                             biography.get("corroborationSource", "")) is not None
            and re.fullmatch(r"[0-9a-f]{64}", evidence.get("dictionarySourceSha256", "")) is not None
        )
    if type(death) is not int or not 100 <= death <= 9999 or evidence.get("death", {}).get("year") != death:
        return False
    if birth is not None:
        return (evidence.get("verified") is True and type(birth) is int
                and 100 <= birth < death and evidence.get("birth", {}).get("year") == birth)
    return (evidence.get("human") is True and evidence.get("deathYearVerified") is True
            and isinstance(evidence.get("deathSnapshotRecord"), str)
            and evidence["deathSnapshotRecord"].startswith(f"{death:04d}-")
            and bool(re.fullmatch(r"[0-9a-f]{64}", evidence.get("dictionarySourceSha256", ""))))


if approval is not None and pending:
    # Named places and people can share a gloss while referring to distinct entities.
    # In that case the approval must identify the depicted entity with source data.
    existing = [row for row in rows if row["image_asset"]]
    existing.extend(entry for asset in manifest["assets"]
                    for entry in (asset, *asset.get("aliases", []))
                    if entry.get("reading") and entry.get("meaning"))
    used_meanings = {}
    used_names = {entry["word"] for entry in existing if entry.get("word")}
    used_sources = {source["sourceId"]
                    for asset in manifest["assets"]
                    for source in (asset.get("geographySource", {}), asset.get("biographySource", {}))
                    if source.get("sourceId")}
    for entry in existing:
        reading, meaning = sense_key(entry)
        used_meanings.setdefault(meaning, set()).add(reading)
    for row, _, asset in pending:
        reading, meaning = sense_key(row)
        used_readings = used_meanings.setdefault(meaning, set())
        item = approval.by_file[asset["file"]][1]
        place = item.get("geographySource", {})
        biography = item.get("biographySource", {})
        fact = place.get("factEvidence", {})
        point = place.get("coordinates", {})
        source_id = place.get("sourceId", "")
        if used_readings:
            city_source = ("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/"
                           "v5.1.2/geojson/ne_10m_populated_places.geojson")
            natural_earth = (
                place.get("sourceUrl") == place.get("verificationSource") == city_source
                and re.fullmatch(r"naturalearth:[1-9][0-9]*", source_id)
                and fact.get("license") == "Public Domain"
            )
            geonames_id = re.fullmatch(r"geonames:([1-9][0-9]*)", source_id)
            coordinate_record = fact.get("sourceRecord", {})
            geonames = (
                geonames_id
                and place.get("sourceUrl") == place.get("verificationSource")
                == f"https://www.geonames.org/{geonames_id[1]}"
                and place.get("sourceSnapshot") in {"cities500.zip", "cities15000.zip"}
                and fact.get("license") == "CC BY 4.0"
                and fact.get("licenseUrl") == "https://creativecommons.org/licenses/by/4.0/"
                and fact.get("author") == "GeoNames"
                and re.fullmatch(r"[A-Z]{2}", fact.get("countryCode", ""))
                and re.fullmatch(r"[0-9a-f]{64}", fact.get("citySourceSha256", ""))
                and re.fullmatch(r"[0-9a-f]{64}", fact.get("countrySourceSha256", ""))
                and coordinate_record.get("id") == geonames_id[1]
                and coordinate_record.get("coordinates") == point
            )
            latitude, longitude = point.get("latitude"), point.get("longitude")
            distinct_city = (
                reading not in used_readings and row["word"] not in used_names
                and re.fullmatch(r"[^、。]+の都市。", meaning)
                and (natural_earth or geonames)
                and source_id not in used_sources
                and fact.get("label") == row["word"]
                and fact.get("dictionaryCountry") == meaning.removesuffix("の都市。")
                and fact.get("countryCode") and isinstance(latitude, (int, float))
                and isinstance(longitude, (int, float))
                and math.isfinite(latitude) and math.isfinite(longitude)
                and -84 <= latitude <= 84 and -180 <= longitude <= 180
            )
            distinct_person = (
                reading not in used_readings and row["word"] not in used_names
                and biography.get("sourceId") not in used_sources
                and verified_timeline_identity(row, biography)
            )
            if not (distinct_city or distinct_person):
                raise ValueError(f"Approved sense duplicates an existing image or another approval: {row['word']}")
        if place:
            if source_id in used_sources:
                raise ValueError(f"Approved map repeats an existing source entity: {row['word']}")
            asset["geographySource"] = place
            used_sources.add(source_id)
        if verified_timeline_identity(row, biography):
            biography_id = biography["sourceId"]
            if biography_id in used_sources:
                raise ValueError(f"Repeated approved biography source: {row['word']}")
            asset["biographySource"] = biography
            used_sources.add(biography_id)
        used_readings.add(reading)
        used_names.add(row["word"])
if pending:
    policy = ImagePlan(root, rows, manifest, reserve_display_only=True, require_synonyms=True)
    decisions = policy.decisions(asset["aliases"][0]["id"] for _, _, asset in pending)
    blocked = [d for d in decisions if d["action"] != "generate"]
    if blocked:
        raise ValueError("Image variant preflight rejected registrations: "
                         + json.dumps(blocked, ensure_ascii=False))
for row, asset_path, asset in pending:
    row["image_asset"] = asset_path
    row["image_mode"] = "asset"
    row["image_credit"] = asset['credit']
    manifest["assets"].append(asset)
if pending:
    history_path = root / "data/dictionary-imports/history.json"
    history = None
    append_to_compact_history = approval is not None and ledger_path.is_file() and history_path.is_file()
    if ledger_path.is_file():
        if append_to_compact_history:
            expected_hash = read_approved_snapshot_tip(history_path)
        else:
            history = json.loads(history_path.read_text(encoding="utf-8")) if history_path.is_file() else []
            expected_hash = (history[-1]["afterSha256"] if history else
                             json.loads(ledger_path.read_text(encoding="utf-8"))["afterSha256"])
        if hashlib.sha256(before_text.encode()).hexdigest() != expected_hash:
            raise ValueError("Dictionary changed outside recorded imports.")
    if args.dry_run:
        print(f"Validated {len(pending)} assets (dry run)")
        raise SystemExit(0)
    # The delivery parser uses the established unquoted nine-column format.
    # Preserve every original vocabulary/search byte, including embedded quotes;
    # only the final three image columns belong to this importer.
    source_lines = before_text.splitlines()
    if len(source_lines) != len(rows) + 1:
        raise ValueError('Expected one vocabulary entry per source line')
    rewritten = [source_lines[0]]
    for source_line, row in zip(source_lines[1:], rows):
        prefix = source_line.rsplit(',', 3)[0]
        rewritten.append(prefix + ',' + ','.join(row[k] for k in
                         ('image_asset', 'image_mode', 'image_credit')))
    csv_path.write_text('\n'.join(rewritten) + '\n', encoding='utf-8', newline='\n')
    write_manifest(manifest_path, manifest)
    if history is not None or append_to_compact_history:
        after_text = csv_path.read_text(encoding="utf-8")
        record = {
            "type": "image-assets",
            "batches": [str(p.resolve().relative_to(root)) if p.is_absolute() and p.is_relative_to(root) else str(p) for p in args.batches],
            "beforeSha256": hashlib.sha256(before_text.encode()).hexdigest(),
            "afterSha256": hashlib.sha256(after_text.encode()).hexdigest(),
            "modifiedLines": [{"id": i, "before": before, "after": after}
                              for i, (before, after) in enumerate(zip(before_text.splitlines()[1:], after_text.splitlines()[1:]), 1)
                              if before != after],
        }
        if append_to_compact_history:
            append_approved_history(history_path, record)
        else:
            history.append(record)
            history_path.parent.mkdir(parents=True, exist_ok=True)
            write_history(history_path, history)
action = "Validated" if args.dry_run else "Imported"
print(f"{action} {len(pending)} assets; total {len(manifest['assets'])}")
