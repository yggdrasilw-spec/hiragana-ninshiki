"""Verify selected, approved v7 tiles and deterministic white-margin trims."""
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import shiritori_partial_crop_proof as partial

import numpy as np
from PIL import Image, ImageOps

METHOD = 'magenta-grid-full-color-v7-measured-margin-01'
NATIVE = 'magenta-grid-full-color-v7'
CAP = 4
INSPECT = 8
SIDES = ('top', 'bottom', 'left', 'right')
HEX = re.compile(r'[0-9a-f]{64}')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def checked_file(root, path):
    leaf = Path(path)
    resolved = (root / leaf).resolve()
    require(not leaf.is_absolute() and '..' not in leaf.parts and
            resolved.is_relative_to(root) and resolved.is_file(), f'Invalid proof path: {path}')
    return resolved


def read_json(path, expected):
    data = path.read_bytes()
    require(isinstance(expected, str) and HEX.fullmatch(expected) and digest(data) == expected,
            f'Proof hash differs: {path.name}')
    return json.loads(data)


def png_bytes(image):
    stream = BytesIO()
    image.save(stream, format='PNG', optimize=True)
    return stream.getvalue()


def native_box(base, tile):
    row, col = divmod(tile - 1, 4)
    x, y = base['columnBands'], base['rowBands']
    return [x[col][1], y[row][1], x[col + 1][0], y[row + 1][0]]


def signals(lines):
    r, g, b = np.moveaxis(lines.astype(np.int16), 2, 0)
    tint = (np.minimum(r, b) >= 244) & (np.abs(r - b) <= 7) & (np.minimum(r, b) - g >= 3)
    neutral = (lines.min(axis=2) >= 245) & (lines.max(axis=2) - lines.min(axis=2) <= 7)
    return tint, neutral

def longest(row):
    edges = np.flatnonzero(np.diff(np.r_[False, row, False]))
    return int((edges[1::2] - edges[::2]).max()) if len(edges) else 0

def profiles(rgb):
    transpose = rgb.transpose(1, 0, 2)
    return (rgb, rgb[::-1], transpose, transpose[::-1])

def measure(side):
    lines = side[:INSPECT]
    tint, bg = signals(lines)
    # Exclude crossing-line corners from the straight-strip measurement only.
    core = tint[:, CAP:-CAP]
    runs = [longest(row) for row in core]
    totals = core.sum(axis=1)
    stripe = (totals >= 0.20 * core.shape[1]) & (np.asarray(runs) >= 20)
    seen = np.flatnonzero(stripe)
    width = int(seen[-1]) + 1 if len(seen) else 0
    reason = 'clear'
    ambiguous = None
    if width > CAP:
        reason = 'strip-beyond-four-source-pixels'
    elif width:
        occupied = ~(tint | bg)
        ambiguous = int(occupied[:width].sum())
        if ambiguous:
            reason = 'strip-contains-non-background-pixels'
        elif np.any(occupied[width] & tint[:width].any(axis=0)):
            reason = 'strip-touches-art'
        else:
            reason = 'measured-white-margin'
    return dict(tintPixels=totals.tolist(), longestTintRun=runs,
                proposedPixels=width, nonBackgroundPixels=ambiguous, result=reason)


def margin_trim(pixels, box):
    x, y, X, Y = box
    original = pixels[y:Y, x:X]
    sides = [measure(side) for side in profiles(original)]
    require(all(side['result'] in ('clear', 'measured-white-margin') for side in sides),
            'Measured fringe intersects artwork or exceeds the safe margin')
    top, bottom, left, right = (side['proposedPixels'] for side in sides)
    require(any((top, bottom, left, right)) and max(top, bottom, left, right) <= CAP,
            'No bounded measured margin adjustment')
    inset = [x + left, y + top, X - right, Y - bottom]
    require(x <= inset[0] < inset[2] <= X and y <= inset[1] < inset[3] <= Y,
            'Adjusted crop escapes its measured cell')
    retained = pixels[inset[1]:inset[3], inset[0]:inset[2]]
    # Both proof paths use this unaltered source subrectangle. Only the outer
    # neutral/tint strips are discarded; no interior source pixels are rewritten.
    require(not any(measure(side)['proposedPixels'] for side in profiles(retained)),
            'Straight divider tint remains')
    result = ImageOps.pad(Image.fromarray(retained), (256, 256),
                          method=Image.Resampling.LANCZOS, color='white')
    return inset, png_bytes(result)


def verify_sheet(grid, entry, directory, local):
    if entry.get('method') == partial.METHOD:
        return partial.verify_sheet(grid, entry, directory, local)
    source_key = 'localSource' if local else 'source'
    report_key = 'localReport' if local else 'cropValidation'
    original_key = 'localOriginalReport' if local else 'originalReport'
    source_path = checked_file(directory, entry[source_key])
    report = read_json(checked_file(directory, entry[report_key]), entry['reportSha256'])
    base = read_json(checked_file(directory, entry[original_key]), entry['originalReportSha256'])
    require(report['method'] == METHOD and type(report['version']) is int and report['version'] == 1
            and report['base'] == base and base['method'] == NATIVE and base['passed'] is True
            and base['version'] == 1 and base['columns'] == base['rows'] == 4,
            'Invalid selected v7 proof')
    raw = source_path.read_bytes()
    require(digest(raw) == base['sourceSha256'] == entry['sourceSha256'], 'Source hash differs')
    with Image.open(BytesIO(raw)) as image:
        require(list(image.size) == base['sourceSize'], 'Source size differs')
        prepared, geometry = grid.extract(image, method=NATIVE)
        pixels = np.asarray(image.convert('RGB'))
    require(all(base[key] == value for key, value in geometry.items()) and
            len(base['tiles']) == len(prepared) == 16, 'Measured grid differs')
    replay = {}
    for ordinal, (original, (image, checks)) in enumerate(zip(base['tiles'], prepared, strict=True), 1):
        png = png_bytes(image)
        require(ordinal == original['tileIndex'] and original['cropBox'] == native_box(base, ordinal)
                and all(original.get(key) == val for key, val in checks.items())
                and original['sha256'] == digest(png), 'Base tile proof differs')
        replay[ordinal] = (original, png)

    accepted = {row['file']: row for row in entry['items']}
    require(len(accepted) == len(entry['items']) == len(report['tiles']) and
            set(accepted) == {row['file'] for row in report['tiles']}, 'Selected tiles differ from approval')
    result = {}
    for pick in report['tiles']:
        name = pick['file']
        approved = accepted[name]
        require(re.fullmatch(r'[A-Za-z0-9_-]+\.png', name) and
                name.endswith(f"-word-{approved['id']}.png") and
                approved['decision'] in ('pass', 'rescued-pass') and approved['review'].strip(),
                'Selected tile is not approved')
        tile = pick['tileIndex']
        require(type(tile) is int and 1 <= tile <= 16 and tile == approved['tileIndex'],
                'Selected tile index differs from approval')
        original, png = replay[tile]
        box = original['cropBox']
        require(original['file'] == name and original['sha256'] == approved['originalTileSha256'],
                'Selected tile differs from its measured cell')
        require(pick['kind'] == approved['kind'], 'Selected processing differs from approval')
        if pick['kind'] == 'white-margin':
            box, png = margin_trim(pixels, box)
        else:
            require(pick['kind'] == 'original', 'Unknown crop processing')
        require(box == pick['cropBox'] == approved['cropBox'] and
                digest(png) == pick['sha256'] == approved['sha256'],
                'Processed crop does not reproduce its approved bounds and hash')
        path = approved['localAsset'] if local else f'assets/shiritori/{name}'
        require(checked_file(directory, path).read_bytes() == png, 'Approved PNG bytes differ')
        result[name] = dict(original, cropBox=box, sha256=approved['sha256'],
                            standardCropBox=original['cropBox'], standardSha256=original['sha256'],
                            kind=pick['kind'])
    return result


class ApprovedCrops:
    def __init__(self, path, expected, dictionary_text, root, local=False, source_root=None):
        self.ledger = read_json(path.resolve(), expected)
        require(self.ledger['version'] == 1 and
                self.ledger['dictionarySha256'] == digest(dictionary_text.encode('utf-8')),
                'Approval ledger belongs to another dictionary snapshot')
        self.directory = source_root.resolve(strict=True) if source_root else (path.resolve().parent if local else root.resolve())
        if not local:
            require(path.resolve().is_relative_to(root.resolve()), 'Approval ledger must be in repository')
        self.local = local or source_root is not None
        self.sha256 = expected
        self.by_file = {}
        self.verified = {}
        ids = set()
        report_paths = set()
        source_paths = set()
        for sheet in self.ledger['sheets']:
            report_path = sheet['cropValidation']
            source_path = sheet['sourceSheet']
            require(report_path not in report_paths and source_path not in source_paths
                    and sheet['source'] == f'assets/shiritori/{source_path}'
                    and sheet['items'], 'Duplicate or invalid approved sheet')
            report_paths.add(report_path)
            source_paths.add(source_path)
            for row in sheet['items']:
                require(row['file'] not in self.by_file and row['id'] not in ids,
                        'Duplicate approval filename or stable ID')
                self.by_file[row['file']] = (sheet, row)
                ids.add(row['id'])
        require(len(self.by_file) == self.ledger['approvedCount'] > 0, 'Approval count differs')

    def verify(self, grid, item, row_id, filename):
        require(filename in self.by_file, f'Tile is absent from approval ledger: {filename}')
        sheet, row = self.by_file[filename]
        require(row['id'] == row_id and all(item[key] == row[key] for key in ('reading', 'word', 'meaning'))
                and item['sourceSheet'] == sheet['sourceSheet']
                and item['cropValidation'] == sheet['cropValidation']
                and int(item['tileIndex']) == row['tileIndex'],
                f'Registration differs from approval ledger: {filename}')
        key = sheet['cropValidation']
        if key not in self.verified:
            self.verified[key] = verify_sheet(grid, sheet, self.directory, self.local)
        return self.verified[key][filename], row['review']
