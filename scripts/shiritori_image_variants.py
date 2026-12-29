"""Read-only duplicate-sense planning for shiritori image generation."""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import json
from pathlib import Path
import re
import unicodedata

from shiritori_manifest import read_manifest


ROOT = Path(__file__).resolve().parents[1]
ASSET_PREFIX = "assets/shiritori/"
GENERATED_CREDIT = "AI生成イラスト"


def reading_key(value):
    value = unicodedata.normalize("NFKC", value)
    return "".join(chr(ord(c) - 96) if "ァ" <= c <= "ヶ" else c
                   for c in value if not c.isspace()).lower()


def sense_key(row):
    return reading_key(row["reading"]), unicodedata.normalize("NFC", row["meaning"].strip())


def identity(row):
    return tuple(row[key] for key in ("reading", "word", "meaning"))


def load_json(path):
    return json.loads(path.read_bytes())


def read_js_ledger(path, declaration):
    _, marker, body = path.read_text(encoding="utf-8-sig").partition(declaration)
    if not marker:
        raise ValueError(f"Invalid published ledger: {path}")
    entries, _ = json.JSONDecoder().raw_decode(body.lstrip())
    if not isinstance(entries, list):
        raise ValueError(f"Expected a list in published ledger: {path}")
    return entries


def load_synonym_keys(root, required):
    path = root / "shiritori-synonyms.js"
    if not path.is_file() and not required:
        return {}
    by_identity = {}
    for group_id, group in read_js_ledger(path, "const definitions ="):
        for entry in group["keys"]:
            key = tuple(entry)
            if len(key) != 3 or key in by_identity:
                raise ValueError(f"Invalid or duplicate exact key in {path}")
            by_identity[key] = group_id
    return by_identity


def load_editorial_groups(root, reserve_display_rows=None):
    path = root / 'shiritori-reviewed-spellings.js'
    if not path.is_file():
        return {}
    _, separator, body = path.read_text(encoding='utf8').partition('const reviewedSpellingGroups =\n')
    if not separator:
        raise ValueError('Invalid reviewed spelling ledger')
    groups = json.loads(body[:body.index(';\n')])
    by_id = {}
    declared_ids = set()
    for group in groups:
        members = group['members']
        ids = {member['id'] for member in members}
        names = {member['word'] for member in members}
        representative = group['representativeId']
        if (len(ids) != len(members) or len(ids) < 2 or representative not in ids
                or ids.intersection(declared_ids)):
            raise ValueError('Overlapping or invalid reviewed spelling group')
        declared_ids.update(ids)
        if group.get('displayOnly') is True:
            if reserve_display_rows is not None:
                for member in members:
                    row_id = member['id']
                    if not 1 <= row_id <= len(reserve_display_rows):
                        raise ValueError('Invalid display-only stable ID')
                    row = reserve_display_rows[row_id - 1]
                    if any(row[key] != member[key] for key in ('word', 'meaning')):
                        raise ValueError('Stale protected display-only member')
                    by_id[row_id] = group
                continue
            definition_review = group.get('reviewBasis') == 'same-reading-identical-definition'
            reading = reading_key(group['reading'])
            meanings = {unicodedata.normalize('NFC', member['meaning'].strip()) for member in members}
            if (group.get('comparisonIds') != [] or len(names) != len(members)
                    or (definition_review and (not re.fullmatch(r'[ぁ-ゖー]+', reading) or len(meanings) != 1 or len(next(iter(meanings), '')) < 12
                                               or re.search(r'未確定|要確認|不明|特殊な読み|古い時代や用法', next(iter(meanings), ''))))
                    or (not definition_review and not re.fullmatch(r'\d{7}', str(group.get('sourceEntryId', ''))))):
                raise ValueError('Invalid display-only spelling group')
            # Display-only reviews neither allocate nor endorse existing images.
            continue
        if 'comparisonIds' in group:
            comparison = group['comparisonIds']
            pictured = {member['id']: member['asset'] for member in members if member['asset']}
            signatures = {tuple(member[key] for key in ('word', 'meaning', 'level', 'genre', 'asset', 'imageMode'))
                          for member in members}
            if (len(signatures) != len(ids) or representative not in pictured
                    or (comparison and (len(comparison) != 2 or comparison[0] != representative
                                        or not set(comparison) <= pictured.keys()
                                        or pictured[comparison[0]] == pictured[comparison[1]]))
                    or any(member['imageMode'] != ('asset' if member['asset'] else 'none')
                           or 'sourceStatus' not in member for member in members)):
                raise ValueError('Invalid explicitly reviewed comparison')
        elif len(names) != len(members):
            raise ValueError('Duplicate spelling in legacy review')
        by_id.update((i, group) for i in ids)
    return by_id


class ImagePlan:
    """Use stable 1-based dictionary row numbers. Never update dictionary or assets."""

    def __init__(self, root, rows, manifest=None, *, reserve_display_only=False, require_synonyms=False):
        self.root = root
        self.rows = rows
        self.manifest = manifest
        self.inventory = None
        self.asset_index = None
        self.metadata = {}
        self.editorial_metadata = {}
        self.editorial_groups = (load_editorial_groups(root, rows) if reserve_display_only
                                 else load_editorial_groups(root))
        self.groups = defaultdict(list)
        self.synonym_keys = load_synonym_keys(root, require_synonyms)
        self.synonym_groups = defaultdict(list)
        self.comparisons = None
        self.delivered = set()
        for row_id, row in enumerate(rows, 1):
            self.groups[sense_key(row)].append(row_id)
            group_id = self.synonym_key(row)
            if group_id is not None:
                self.synonym_groups[group_id].append(row_id)

    def synonym_key(self, row):
        return self.synonym_keys.get(identity(row))

    def row(self, row_id):
        if not 1 <= row_id <= len(self.rows):
            raise ValueError(f"Unknown stable vocabulary ID: {row_id}")
        return self.rows[row_id - 1]

    def load_delivery(self, ids):
        needed = {self.row(i)["reading"] for i in ids} - self.delivered
        if not needed:
            return
        base = self.root / "data/shiritori-delivery"
        index_path = base / "index.json"
        if not index_path.is_file():
            return
        index = load_json(index_path)
        # A published delivery snapshot is only valid for its source dictionary.
        csv_bytes = (self.root / "whitelist.csv").read_bytes().replace(b"\r\n", b"\n")
        if index["sourceSha256"] != hashlib.sha256(csv_bytes).hexdigest():
            return
        chunks = {i for reading, _, i in index["readings"] if reading in needed}
        for i in sorted(chunks):
            for group in load_json(base / index["chunks"][i]["file"]):
                reading = group["reading"]
                if reading not in needed:
                    continue
                for j, word in enumerate(group["words"]):
                    key = (reading, word, group["meanings"][j])
                    q = group["imagequeries"][j]
                    named = (group.get("namedSenses") or [None] * len(group["words"]))[j]
                    self.metadata[key] = (group["meaningLevels"][j], group["genres"][j], q.get("source"), named)
                    signature = (*key, q["asset"], q["mode"], group["meaningLevels"][j], group["genres"][j])
                    self.editorial_metadata.setdefault(signature, []).append((q.get("source"), named))
        self.delivered.update(needed)

    def matching_ids(self, row_id):
        group = self.editorial_groups.get(row_id)
        if group:
            return [member['id'] for member in group['members']]
        return self.groups[sense_key(self.row(row_id))]

    def verified_alternate(self, row_id):
        row = self.row(row_id)
        if self.comparisons is None:
            path = self.root / "shiritori-image-comparisons.js"
            comparisons = read_js_ledger(path, "const imageComparisons =") if path.is_file() else []
            self.comparisons = {entry["id"]: entry for entry in comparisons}
            if len(self.comparisons) != len(comparisons):
                raise ValueError("Repeated stable ID in published image comparisons")
        entry = self.comparisons.get(row_id)
        if (not entry or identity(entry) != identity(row)
                or not row["image_asset"] or entry["expectedAsset"] != row["image_asset"]
                or entry["asset"] != row["image_asset"] or not entry.get("alternate")
                or entry["alternate"] == entry["asset"]):
            return None
        self.load_assets()
        alternate = entry["alternate"]
        asset = self.asset_index.get(alternate)
        inventory = self.inventory.get(alternate, {})
        sha = inventory.get("sha256") or ""
        if (inventory.get("bucket") != "shiritori-images"
                or not re.fullmatch(r"[0-9a-f]{64}", sha)):
            return None
        # Published comparisons can list a reviewed alternate removed from the
        # primary manifest. If both ledgers have it, require matching evidence.
        if asset is not None and (asset.get("status") != "reviewed" or asset.get("sha256") != sha):
            return None
        return {"asset": alternate, "sha256": sha}

    def editorial_match(self, group):
        for member in group['members']:
            row_id = member['id']
            row = self.row(row_id)
            if (reading_key(group['reading']) != reading_key(row['reading'])
                    or (member['word'], member['meaning'], member['asset']) !=
                    (row['word'], row['meaning'], row['image_asset'] or None)):
                return False
            if group.get('reviewBasis') == 'same-reading-identical-definition':
                meta = self.metadata.get(identity(row))
                if (not meta or meta[:2] != (member['level'], member['genre']) or meta[3] is True):
                    return False
            elif 'comparisonIds' in group:
                signature = (*identity(row), member['asset'], member['imageMode'], member['level'], member['genre'])
                matches = self.editorial_metadata.get(signature, [])
                if row['image_mode'] != member['imageMode'] or len(matches) != 1:
                    return False
                [(source, named)] = matches
                if named is True or (source or {}).get('reviewStatus') != member['sourceStatus']:
                    return False
                if member['asset'] and not self.reviewed_asset(row_id, group):
                    return False
            else:
                meta = self.metadata.get(identity(row))
                if (not meta or meta[:2] != (member['level'], member.get('genre', group.get('genre')))
                        or meta[3] is True or (meta[2] or {}).get('reviewStatus', '').endswith('provisional')):
                    return False
        return self.reviewed_asset(group['representativeId'], group)


    def group_reason(self, ids):
        rows = [self.row(i) for i in ids]
        reading, meaning = sense_key(rows[0])
        words = {r["word"] for r in rows}
        if len(words) < 2 or not re.fullmatch(r"[ぁ-ゖー]+", reading):
            return "duplicate-or-non-kana-record"
        if len(meaning) < 12 or re.search(r"未確定|要確認|不明|特殊な読み|古い時代や用法|のことです[。]?$", meaning):
            return "ambiguous-explanation"
        metadata = [self.metadata.get(identity(r)) for r in rows]
        if any(item is None for item in metadata):
            return "unverified-delivery"
        if len({r["level"] for r in rows}) != 1 or len({m[0] for m in metadata}) != 1:
            return "grade-conflict"
        if len({m[1] for m in metadata}) != 1 or any(m[3] is True for m in metadata):
            return "category-or-named-sense"
        if any((m[2] or {}).get("reviewStatus", "").endswith("provisional") for m in metadata):
            return "provisional-source"
        if len({json.dumps(m[2], sort_keys=True) for m in metadata}) != 1:
            return "source-conflict"
        kana_spellings = {w for w in words if reading_key(w) == reading}
        source = metadata[0][2] or {}
        jmdict = source.get("jmdictIds") or []
        has_stable_source = (bool(re.fullmatch(r"wnja-\d{8}-[nvars]", source.get("synset") or ""))
                             or (len(jmdict) == 1 and jmdict[0].isdigit()))
        if not has_stable_source and (not kana_spellings or len(words - kana_spellings) > 1):
            return "unconfirmed-spelling-equivalence"
        if any(row["image_mode"] == "none" for row in rows):
            return "explicit-image-policy"
        return None

    def load_assets(self):
        if self.asset_index is None:
            if self.manifest is None:
                self.manifest = read_manifest(self.root / ASSET_PREFIX / "manifest.json")
            self.asset_index = {ASSET_PREFIX + a["file"]: a for a in self.manifest["assets"]}
            self.inventory = {r["key"]: r for r in load_json(
                self.root / "data/image-coverage/r2-assets.json")["entries"]}

    def reviewed_asset(self, row_id, editorial_group=None):
        self.load_assets()
        row = self.row(row_id)
        key = row["image_asset"]
        asset = self.asset_index.get(key, {})
        record = self.inventory.get(key, {})
        sha = asset.get("sha256") or ""
        has_crop_proof = bool(asset.get("cropValidation"))
        if editorial_group is not None:
            member = next(item for item in editorial_group['members'] if item['id'] == row_id)
            # The older source sheets have manifest aliases and inventory hashes
            # from before the per-crop proof was introduced.
            if key != member['asset'] or (sha and sha != member['sha256']):
                return False
            sha = member['sha256']
            has_crop_proof = True
        canonical_identity = (asset.get("reading"), asset.get("word"), asset.get("meaning"))
        exact_alias = next((alias for alias in asset.get("aliases", [])
                            if alias.get("id") == row_id and identity(row) ==
                            (alias.get("reading"), alias.get("word"), alias.get("meaning"))), None)
        reviewed_alias = (editorial_group is not None and 'comparisonIds' in editorial_group
                          and exact_alias and exact_alias.get("sourceReview"))
        return (
            row["image_mode"] == "asset"
            and row["image_credit"] == asset.get("credit") == GENERATED_CREDIT
            and asset.get("status") == "reviewed" and bool(asset.get("review"))
            and bool(asset.get("sourceSheet")) and has_crop_proof
            and bool(re.fullmatch(r"[0-9a-f]{64}", sha))
            and record.get("bucket") == "shiritori-images" and record.get("sha256") == sha
            and (identity(row) == canonical_identity or bool(reviewed_alias))
            and exact_alias is not None
        )

    def decisions(self, ids, reserved_keys=()):
        ids = list(dict.fromkeys(ids))
        reservations = set(reserved_keys)
        groups = {i: self.matching_ids(i) for i in ids}
        self.load_delivery(i for group in groups.values() if len(group) > 1 for i in group)
        return [self.decision(i, groups[i], reservations) for i in ids]

    def decision(self, row_id, ids, reservations):
        row = self.row(row_id)
        base = {"id": row_id, "groupIds": ids}
        synonym = self.synonym_key(row)
        if synonym is not None:
            base["synonymId"] = synonym
        reviewed = self.editorial_groups.get(row_id)
        if reviewed:
            if reviewed.get('displayOnly') is True:
                return {**base, "action": "hold", "reason": "protected-display-only-spelling"}
            if not self.editorial_match(reviewed):
                return {**base, "action": "hold", "reason": "stale-editorial-spelling"}
            return {**base, "action": "existing", "reason": "reviewed-spelling",
                    "representativeId": reviewed['representativeId']}
        if row["image_asset"]:
            alternate = self.verified_alternate(row_id) if synonym is not None else None
            if alternate:
                base["existingAlternate"] = alternate
            return {**base, "action": "existing", "reason": "already-assigned"}
        if sense_key(row) in reservations:
            return {**base, "action": "hold", "reason": "previously-reserved"}
        if synonym is not None:
            linked = self.synonym_groups[synonym]
            if ("synonym", synonym) in reservations or any(sense_key(self.row(i)) in reservations for i in linked):
                return {**base, "action": "hold", "reason": "confirmed-synonym-reserved"}
            pictured = [i for i in linked if self.row(i)["image_asset"]]
            if pictured:
                paths = {self.row(i)["image_asset"] for i in pictured}
                source = next((i for i in pictured if self.reviewed_asset(i)), None) if len(paths) == 1 else None
                if source is not None:
                    return {**base, "action": "reuse", "reason": "confirmed-synonym-existing-image",
                            "sourceId": source, "asset": self.row(source)["image_asset"]}
                return {**base, "action": "hold", "reason": "confirmed-synonym-existing-image-review",
                        "reuseCandidates": pictured}
            if row_id != linked[0]:
                return {**base, "action": "hold", "reason": "use-confirmed-synonym-representative",
                        "representativeId": linked[0]}
        assets = {self.row(i)["image_asset"] for i in ids} - {""}
        credits = {self.row(i)["image_credit"] for i in ids if self.row(i)["image_asset"]}
        if len(assets) > 1 or len(credits) > 1:
            return {**base, "action": "hold", "reason": "image-conflict"}
        if len(ids) > 1:
            reason = self.group_reason(ids)
            if reason:
                return {**base, "action": "hold", "reason": reason}
        if assets:
            source_id = next((i for i in ids if self.row(i)["image_asset"] and self.reviewed_asset(i)), None)
            if source_id is None:
                return {**base, "action": "hold", "reason": "unverified-image-provenance"}
            return {**base, "action": "reuse", "sourceId": source_id, "asset": self.row(source_id)["image_asset"]}
        representative = ids[0]
        if row_id != representative:
            return {**base, "action": "hold", "reason": "use-group-representative", "representativeId": representative}
        return {**base, "action": "generate"}


def plan_ids(path, policy):
    items = load_json(path)
    if isinstance(items, dict):
        items = items["items"]
    ids = []
    for item in items:
        row_id = int(item["id"])
        row = policy.row(row_id)
        if any(key in item and item[key] != row[key] for key in ("reading", "word", "meaning")):
            raise ValueError(f"Stale dictionary row in {path}: {row_id}")
        ids.append(row_id)
    if len(ids) != len(set(ids)):
        raise ValueError(f"Duplicate stable ID in {path}")
    return ids



def reservation_keys(path, policy):
    records = load_json(path)
    if isinstance(records, dict):
        records = records["items"]
    for record in records:
        if record.get("reading") and record.get("meaning"):
            row = record
        else:
            row = policy.row(int(record["id"]))
        yield sense_key(row)
        if row.get("word"):
            group = policy.synonym_key(row)
            if group is not None:
                yield ("synonym", group)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", type=Path, help="Proposed plan JSON or array of stable-ID entry objects")
    parser.add_argument("--ids", type=int, nargs="+", default=[])
    parser.add_argument("--reserved", type=Path, action="append", default=[],
                        help="Prior generation plan or held/reserved array; may be repeated")
    parser.add_argument("--require-generated", action="store_true",
                        help="Exit nonzero unless every requested entry may generate")
    parser.add_argument("--snapshot", type=Path, default=ROOT,
                        help="Read dictionary and published image ledgers from this checkout")
    args = parser.parse_args()
    with (args.snapshot / "whitelist.csv").open(encoding="utf-8-sig", newline="") as stream:
        policy = ImagePlan(args.snapshot, list(csv.DictReader(stream)), reserve_display_only=True,
                           require_synonyms=True)
    ids = args.ids + (plan_ids(args.plan, policy) if args.plan else [])
    scoped = bool(args.ids or args.plan)
    if not scoped:
        ids = [i for group in policy.groups.values() if len(group) > 1 for i in group]
        ids.extend(policy.editorial_groups)
    previous = {key for p in args.reserved for key in reservation_keys(p, policy)}
    decisions = policy.decisions(ids, previous)
    report = {
        "groups": len({tuple(d["groupIds"]) for d in decisions if len(d["groupIds"]) > 1}),
        "actions": dict(Counter(d["action"] for d in decisions)),
        "holdReasons": dict(Counter(d["reason"] for d in decisions if d["action"] == "hold")),
    }
    if scoped:
        report["decisions"] = decisions
    print(json.dumps(report, ensure_ascii=True, indent=2))
    if args.require_generated and (not scoped or not decisions or len(decisions) != len(ids)
                                   or any(d["action"] != "generate" for d in decisions)):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
