"""Verify dry-run decisions, stable IDs, conflicts and image evidence."""
import json
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from shiritori_image_variants import ImagePlan, identity, reservation_keys


def row(reading, word, meaning, asset=""):
    return dict(reading=reading, word=word, meaning=meaning, level="3",
                image_asset=asset, image_mode="asset" if asset else "",
                image_credit="AI生成イラスト" if asset else "")


meaning = "水に浮かんで貝などを食べる海の動物。"
image = "assets/shiritori/fixture.png"
rows = [
    row("らっこ", "海獺", meaning, image),
    row("ラッコ", "ラッコ", meaning),
    row("らっこ", "らっこ", "別の語義として扱います。"),
    row("あざらし", "海豹", "海にすみ、ひれ状の足で泳ぐ哺乳類。"),
    row("あざらし", "アザラシ", "海にすみ、ひれ状の足で泳ぐ哺乳類。"),
]
sha = "a" * 64
asset = dict(file="fixture.png", credit="AI生成イラスト", status="reviewed", review="confirmed",
             sourceSheet="sheets/fixture.png", cropValidation="crop.json", sha256=sha,
             reading=rows[0]["reading"], word=rows[0]["word"], meaning=meaning,
             aliases=[dict(id=1, reading=rows[0]["reading"], word=rows[0]["word"], meaning=meaning)])
with tempfile.TemporaryDirectory(prefix="shiritori-imagedup-") as temp:
    root = Path(temp)
    evidence = root / "data/image-coverage/r2-assets.json"
    evidence.parent.mkdir(parents=True)
    evidence.write_text(json.dumps({"entries": [{"key": image, "bucket": "shiritori-images", "sha256": sha}]}))
    policy = ImagePlan(root, rows, {"assets": [asset]})
    policy.metadata = {identity(r): (3, "animal", None, False) for r in rows}
    by_id = {d["id"]: d for d in policy.decisions(range(1, 6))}
    assert len(policy.groups) == 3
    assert by_id[1]["action"] == "existing"
    assert by_id[2]["action"] == "reuse" and by_id[2]["sourceId"] == 1
    assert by_id[3]["action"] == "generate"
    assert by_id[4]["action"] == "generate"
    assert by_id[5]["action"] == "hold" and by_id[5]["representativeId"] == 4
    prior = root / "older-plan.json"
    prior.write_text(json.dumps({"items": [{"id": 9000, "reading": "アザラシ",
                                           "meaning": rows[4]["meaning"]}]}), encoding="utf8")
    assert policy.decisions([4], reservation_keys(prior, policy))[0]["reason"] == "previously-reserved"
    policy.metadata[identity(rows[3])] = (3, "animal", {"reviewStatus": "source-checked-provisional"}, False)
    assert policy.decisions([4])[0]["reason"] == "provisional-source"
    policy.metadata[identity(rows[3])] = (3, "animal", {"url": "https://example.org/source"}, False)
    assert policy.decisions([4])[0]["reason"] == "source-conflict"
    policy.inventory[image]["sha256"] = "b" * 64
    assert policy.decisions([2])[0]["reason"] == "unverified-image-provenance"
    rows[1]["level"] = "2"
    assert policy.decisions([2])[0]["reason"] == "grade-conflict"
    rows[1]["level"] = "3"
    rows[4]["image_asset"] = "assets/shiritori/another.png"
    assert policy.decisions([4])[0]["action"] == "hold"
    assert rows[1]["image_asset"] == ""
    # Existing images with different descriptions can belong to an explicit group.
    rows[1].update(meaning="胸の上で貝を食べることもある海の動物。", image_asset="assets/shiritori/alternate.png")
    members = [dict(id=i, word=r['word'], meaning=r['meaning'], asset=r['image_asset'],
                    level=3, sha256=sha) for i, r in enumerate(rows[:2], 1)]
    review = [dict(reading="らっこ", genre="animal", representativeId=1, members=members)]
    (root / 'shiritori-reviewed-spellings.js').write_text(
        'const reviewedSpellingGroups =\n' + json.dumps(review) + ';\n', encoding='utf8')
    old_asset = {k: v for k, v in asset.items() if k not in ('cropValidation', 'sha256')}
    editorial = ImagePlan(root, rows, {"assets": [old_asset]})
    editorial.metadata = {identity(r): (3, "animal", None, False) for r in rows}
    approved = editorial.decisions([1, 2, 3])
    assert all(result['reason'] == 'reviewed-spelling' and result['representativeId'] == 1
               and result['groupIds'] == [1, 2] for result in approved[:2])
    assert approved[2]['action'] == 'generate'
    editorial.inventory[image]['sha256'] = "b" * 64
    assert editorial.decisions([1, 2])[1]['reason'] == 'stale-editorial-spelling'
    editorial.inventory[image]['sha256'] = sha
    rows[1]['image_asset'] = ''
    assert editorial.decisions([2])[0]['reason'] == 'stale-editorial-spelling'
    # A display-only group has no authority to allocate images or alter image planning.
    group = dict(reading="あざらし", displayOnly=True, sourceEntryId="1234567",
                 representativeId=4, comparisonIds=[], members=[
                     dict(id=i,word=r["word"],meaning=r["meaning"],asset=r["image_asset"] or None)
                     for i,r in enumerate(rows[3:5],4)])
    display_path = root / 'shiritori-reviewed-spellings.js'
    display_path.write_text('const reviewedSpellingGroups =\n' + json.dumps(review+[group]) + ';\n', encoding='utf8')
    display = ImagePlan(root, rows, {"assets":[old_asset]})
    display.metadata = editorial.metadata.copy()
    assert set(display.editorial_groups) == {1,2}
    assert display.decisions([4,5]) == editorial.decisions([4,5])
print("PASS: existing image reference, editorial groups, stable-ID reservation and conflict reasons")
