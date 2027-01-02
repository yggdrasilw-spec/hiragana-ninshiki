"""Replay explicitly approved partial crops from enrolled source sheets."""

import io
import re

import numpy as np
from PIL import Image, ImageOps

METHOD = 'magenta-grid-partial-measured-v1'
# Original PNG SHA, received items SHA and physical cell -> planned tile index.
SOURCES = {
    'caa32373efe44ccf04156d36e76afa4e3207afdd25a363a30f8568eb24e7f2d8': ('743d3405e4d26ca488924dea8fc405f7ee9cf2aff13c1674cb8b30a547e10381', ((None, None, None), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    '370ae2ba2e8f4a38097a94375d116e5057b5a6ad26a06981ea796776c0ebe1a8': ('fc8476b7dd4eebeff57a7d578a963bcf67b36113e1714573fc4d1b5f05370808', ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    '335d1d7127043b8a3264b126ea9f1a35254a224d45b032abeb092f65a9aa45c2': ('a917213eb77f8c716a959ffa94a8ce55acded23662583635755e39fd5acdfac1', ((None, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    '4239492f92814b8ee6c5ecc8c29a1408b6d40cbe925cd1647567aa8632dba3fa': ('94da4c62aa704a7c6c80964f776d8fee1813065d93debbb4968080f3657d26b0', ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    'e53d148d91487a0893d70b32b6894ac2ac6f2c221c69a48a1de4258594c047c6': ('c43ab98e688f4c6e7ae283f14af59575e22a48e52c6a423047dfecc12814c65a', ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    '88cf2b9d2989a2b6fc4a96799e242a70cac6a14983faa9dc61fc979d1244991d': ('50c27957e8bbff7d97ebacb43554e7e37e71013b690383d8a8066f7a0398a16b', ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    'a82b604dfc2e8ca0e4be5764317deaf0f32e92aba40d58b6cba37fa177f6f0c2': ('f12d0cd160ccf84c5b717cf7394283047befc4294c148cd57ced21ca0ab90ade', ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    '32f3d5abc81b230703196577ee0b3b9e975cc7affae9278401f8224654ee63a2': ('04cf2d35b48e08e1b685449338e838aa6c6f77cc9b53a559e9b82db86b8fe7df', ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    '780f06bf206133dfd90d958f5a218d4d4e4dde94f95ed3c7c4605334826a2128': (
        'e5e17f913f33ecfe357e99a0ee7451aeecf7771b24e3ba5b67acbeffb2dc35e8',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '50cdcf599642c522d46086e0a6271fce6deeddacfd9bfc8c6f6e5bc1f55e3926': (
        '15eaef2b62689ee06b3529d99ace2811f67af2dfd47c3d5025cd69bb74c9a84d',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '3a3fcc5831681c8ecd57b106836fa5cc06062e9fc7f038f49c43fe0947318771': (
        'fe2696130e70eb19a60786aaf4ca899de93f16ca647df2d373c134dac623d9fd',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '440a1d2d23d4023de04514326834aafda11e88d6b0e82b1ada41fa1e887bfc34': (
        '8087c12577b845a77859efaf750d404a166bdd8f435665c57ed16e4523315abd',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '9192c516d86a07f707a937f63e73eb5da6e285a581107e740b9f0d0dbdeb8776': (
        'aca154076c9931113f641d3e3f0d9c54ffc27feb31b7c32f8c7640a679ab75a5',
        ((1, 2, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'cdc520cf814a3d23f4781c6166769085b20ad822cad294f2df2fa08aae336cb2': (
        '21e400dfce0390d6c371e0f937ea2d5014a5675b98d0d53f238eab0108508726',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'fe864d5021f45354dbee92bed58cc5cd05fe6f2db54b72d5c6358c63e21050b9': (
        '6b606f02faee0219820b1c7ea542cf123833f2faf0c4f653715b49609f763230',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '0eccb1d25741aa38d75c9ddea5c7cbd019829590f4100268240bae2e586db1fe': (
        '8baedaf92be9193fa4de454bb2f03128af378086a155eccbc697e3d5c2483727',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'ddd430245c6127cf7ea9dee4fac24849fcfa7ff8a19277805ba67b8275459285': (
        '06e4bebbe18c071c4f3dc129402db4ab4f052f6a0ca2dc414b296cecb095d7a6',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'd151846c3ac04d52e1f387d4aabc2ca6994adcce0ea927d0ed50539c77c7b703': (
        'bd2c402dc61643d81e2d23cf731400c5568255b1f6efde70dedaff2e3576c9ff',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '9760c33463710f739d4489c3b0745bcc6f7564a66636237a72a57a16d0d065fd': (
        '35d4bc3742149f3f598b5fe358ed82232c151da1279a9d60b376d16a70307af0',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '6486a9bbb35f462c8e640e566798996ecdd542a8c06cc3d8b3adb8811e3d1c75': (
        'f470811a0e2a6233812184f9d904fff8e71a15e45a65162b52ad827804a274f1',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '856f7091a29f0a089678127d9fdf0df044a62aab46810dd5aca1382bc35e30e2': (
        '962c2dc84daa60cca338b207ccedf272fcaefe35b4c14adf1eacab63e0a12fb9',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '362167113041e7c76d2577afa80453a1800df60f0579d4130e4b0f13fe9034cd': (
        'f4223650265aab5e806c6351bc34d614114fea91fd8bd46d97720985f3418da7',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '4aebe7ea63d6cd29805e14d368e74613e9b6163b561c44a422268ee4fa5fc26b': (
        '2f0694a184da9cfed39070f89b67cb3c9e7e90c7b4e08ea01a68021b422545de',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '6a7f42effedf88957042891a906c0f24bf2ccaae51f34709bc7a0f72d5e9ada0': (
        'a9920c961c4fa523622bc69db64de0c14086e62b3800e495fa9667ba9bbd3b53',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'e5cd07e3f51e195d0d81448f860d979037c8ff0f43ccf8901b50d61763a7f601': (
        '900b7ce7ef9cf1b56f7d2f8de64f95816846c09b56892a2712ecaa68babb9167',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '9d15aa9dc7897df2b6560e4f7a221b54172235de087a227b242b100d1bcc592a': (
        '1b58f61bdd1c48b37c18902d1be6455a9031eb0c5f9ba6e43d7fe3534c47c8f7',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '907b9fe5c8c44c6c88b11066c2ff145fb6a76f689bbbd1cd13c0e79e917362bc': (
        'cbf5ef343f15523d9d033bdaabf017fc38ac2c2615b0ba813d513d44d7b47916',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '7232c0ba433e7cb1f63204de167df40d8eb2af18ebed02830c1ef85c52b94d14': ('93d28ef1067581e20ec6b3140aa2d28f7da6a0986b4f0cc3fab72f63ba2e5c56', ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16))),
    'b683e6a5043d2daddc3b29c366bdf292893d9348f6adb4c828866a5934958832': (
        '9c7f6db5c62498717ca74651195290897af6fb6ca43035ebe6fbe2282e347bf0',
        ((1, 2, 3), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '9b3312e5f47dabc7a2a1cb601350fa72a9628435409631f375a51be6d1d49839': (
        '8a3fb71b034363d5e5584ebcd81d85695865d817b59703518493e31cc97c3bfb',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'ec7eb509fb2ba7488e464da9f354dd1b72abc460ba73168b873d856126c86db8': (
        'c795b4cd7e5856a88956192d7c3ac07c039eda6609c78b0e2e1a1c4979eb4719',
        ((1, None, None, None), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'd04c5a2222cd084f803c8a3aead6de5115187393bf85ea78538836b29a9adaad': (
        '2009780cc1f67d46cdfcf481b8962e28a99c6b5bfc1ead6021dd0fa62e60b2fc',
        ((1, 2, None), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    '3f5673c5ae7c4890c554f848218fd0d5bfcbbebfaa607b3c0397ca8c7eaf3206': (
        '1810d29a0cf2f1139e360c9c4ba5de7c686c3061dae189de6784a70a4bce8972',
        ((1, 2, None), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'dc34161fe3a11c79d2eae5198ab30da4b2d56053c50ae1d5c7c8d9b541868ec9': (
        '97c9f7106bd78033af292c56b18a69dc7a63ba8987235352e0f8561753dd2581',
        ((None, None, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'b13ce56523969022ee22e2a7d1811c408f8c4da91f3c76b772d6685827c24e78': (
        '928c04d54021caf06b61f155b0bfda3e29ea2346e84966d10e35f9a6c3f12d33',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
    'ad794158eb08d107f9161155d3c36db2446ed542ac46b726c71aad69ecb94cd6': (
        '3d7d070e4f3faf51b145161cbd923ad278e0812b41023adcd5de57cdc55a6cea',
        ((1, 2, 3, 4), (5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16)),
    ),
}
# Non-default dimensions are pinned to specific original PNG hashes.
SOURCE_SIZES = {
    'caa32373efe44ccf04156d36e76afa4e3207afdd25a363a30f8568eb24e7f2d8': (2048, 2048),
    '370ae2ba2e8f4a38097a94375d116e5057b5a6ad26a06981ea796776c0ebe1a8': (2048, 2048),
    '335d1d7127043b8a3264b126ea9f1a35254a224d45b032abeb092f65a9aa45c2': (2048, 2048),
    '4239492f92814b8ee6c5ecc8c29a1408b6d40cbe925cd1647567aa8632dba3fa': (2048, 2048),
    'e53d148d91487a0893d70b32b6894ac2ac6f2c221c69a48a1de4258594c047c6': (2048, 2048),
    '88cf2b9d2989a2b6fc4a96799e242a70cac6a14983faa9dc61fc979d1244991d': (2048, 2048),
    'a82b604dfc2e8ca0e4be5764317deaf0f32e92aba40d58b6cba37fa177f6f0c2': (2048, 2048),
    '32f3d5abc81b230703196577ee0b3b9e975cc7affae9278401f8224654ee63a2': (1254, 1254),
    '780f06bf206133dfd90d958f5a218d4d4e4dde94f95ed3c7c4605334826a2128': (2048, 2048),
    '50cdcf599642c522d46086e0a6271fce6deeddacfd9bfc8c6f6e5bc1f55e3926': (2048, 2048),
    '3a3fcc5831681c8ecd57b106836fa5cc06062e9fc7f038f49c43fe0947318771': (2048, 2048),
    '440a1d2d23d4023de04514326834aafda11e88d6b0e82b1ada41fa1e887bfc34': (2048, 2048),
    '9192c516d86a07f707a937f63e73eb5da6e285a581107e740b9f0d0dbdeb8776': (2048, 2048),
    'cdc520cf814a3d23f4781c6166769085b20ad822cad294f2df2fa08aae336cb2': (2048, 2048),
    'fe864d5021f45354dbee92bed58cc5cd05fe6f2db54b72d5c6358c63e21050b9': (2048, 2048),
    '0eccb1d25741aa38d75c9ddea5c7cbd019829590f4100268240bae2e586db1fe': (2048, 2048),
    'ddd430245c6127cf7ea9dee4fac24849fcfa7ff8a19277805ba67b8275459285': (2048, 2048),
    'd151846c3ac04d52e1f387d4aabc2ca6994adcce0ea927d0ed50539c77c7b703': (2048, 2048),
    '9760c33463710f739d4489c3b0745bcc6f7564a66636237a72a57a16d0d065fd': (2048, 2048),
    '6486a9bbb35f462c8e640e566798996ecdd542a8c06cc3d8b3adb8811e3d1c75': (2048, 2048),
    '856f7091a29f0a089678127d9fdf0df044a62aab46810dd5aca1382bc35e30e2': (2048, 2048),
    '362167113041e7c76d2577afa80453a1800df60f0579d4130e4b0f13fe9034cd': (2048, 2048),
    '4aebe7ea63d6cd29805e14d368e74613e9b6163b561c44a422268ee4fa5fc26b': (2048, 2048),
    '6a7f42effedf88957042891a906c0f24bf2ccaae51f34709bc7a0f72d5e9ada0': (2048, 2048),
    'e5cd07e3f51e195d0d81448f860d979037c8ff0f43ccf8901b50d61763a7f601': (2048, 2048),
    '9d15aa9dc7897df2b6560e4f7a221b54172235de087a227b242b100d1bcc592a': (2048, 2048),
    '907b9fe5c8c44c6c88b11066c2ff145fb6a76f689bbbd1cd13c0e79e917362bc': (2048, 2048),
    'b13ce56523969022ee22e2a7d1811c408f8c4da91f3c76b772d6685827c24e78': (2048, 2048),
    'ad794158eb08d107f9161155d3c36db2446ed542ac46b726c71aad69ecb94cd6': (2048, 2048),
}
ORDER = ('top', 'bottom', 'left', 'right')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def tile_position(layout, index):
    for row, order in enumerate(layout):
        if index in order:
            return row, order.index(index)
    raise ValueError('Missing planned tile in partial source')


def boundary(signal, band, expected):
    lo, hi = band
    require(0 <= lo < hi <= len(signal) and 2 <= hi - lo <= 13,
            'Invalid partial divider extent')
    require(abs((lo + hi - 1) / 2 - expected) <= 12,
            'Partial divider displaced from observed row layout')


def measure_side(strip):
    support = strip.any(axis=0)
    count = int(support.sum())
    edges = np.flatnonzero(np.diff(np.r_[False, ~support, False]))
    gap = max((int(y - x) for x, y in zip(edges[::2], edges[1::2])), default=0)
    require(support.size and count * 100 >= support.size * 94 and gap <= 4,
            'Partial divider has an unverified gap')
    return {'spanPixels': int(support.size), 'supportedPixels': count, 'maxGapPixels': gap}


def replay(grid, image, layout, index, bands, expected_size=(1248, 1248)):
    row, col = tile_position(layout, index)
    require(image.size == expected_size and set(bands) == set(ORDER),
            'Unexpected partial source geometry')
    require(all(isinstance(v, list) and len(v) == 2 and
                all(type(p) is int for p in v) for v in bands.values()),
            'Invalid divider coordinates')
    top, bottom, left, right = (bands[key] for key in ORDER)
    width, height = image.size
    pixels = np.asarray(image)
    broad = grid.legacy.marker_mask(pixels)
    for band, expected in ((top, row * (height - 1) / 4),
                           (bottom, (row + 1) * (height - 1) / 4)):
        boundary(broad, band, expected)
    for band, expected in ((left, col * (width - 1) / len(layout[row])),
                           (right, (col + 1) * (width - 1) / len(layout[row]))):
        boundary(broad.T, band, expected)
    x, y, X, Y = box = [left[1], top[1], right[0], bottom[0]]
    require(X - x >= 250 and Y - y >= 250, 'Partially measured cell is too small')
    # Check entire sides, including their overlap with the neighboring divider.
    strips = (
        broad[top[0]:top[1], left[0]:right[1]],
        broad[bottom[0]:bottom[1], left[0]:right[1]],
        broad[top[0]:bottom[1], left[0]:left[1]].T,
        broad[top[0]:bottom[1], right[0]:right[1]].T,
    )
    measured = {k: measure_side(strip) for k, strip in zip(ORDER, strips, strict=True)}
    for y_band in (top, bottom):
        for x_band in (left, right):
            require(broad[y_band[0]:y_band[1], x_band[0]:x_band[1]].any(),
                    'Partial dividers do not meet at a measured corner')
    tile = pixels[y:Y, x:X]
    require(not grid.marker_mask(tile).any(), 'Magenta divider inside partial crop')
    ink = tile.min(axis=2) < 225
    require(float(ink.mean()) >= 0.01, 'Partial crop is empty')
    result = ImageOps.pad(image.crop(box), (256, 256),
                          method=Image.Resampling.LANCZOS, color='white')
    mild = grid.legacy.marker_mask(np.asarray(result))
    perimeter = np.zeros_like(mild)
    perimeter[[0, -1], :] = True
    perimeter[:, [0, -1]] = True
    count = int((mild & perimeter).sum())
    sides = (mild[0], mild[-1], mild[:, 0], mild[:, -1])
    excessive = count > mild.size * 0.0012 or any(side.mean() > 1 / 3 for side in sides)
    edge = {'edgeMagentaPixels': count,
            'edgeMagentaStatus': 'hold' if excessive else ('review-faint-edge' if count else 'clear')}
    require(edge['edgeMagentaStatus'] != 'hold', 'Residual edge color exceeds the partial-crop limit')
    return result, dict(cropBox=box, physicalRow=row + 1, physicalColumn=col + 1,
                        boundaries=measured, **edge)


def verify_sheet(grid, entry, directory, local):
    import shiritori_margin_proof as proof
    source_key = 'localSource' if local else 'source'
    report_key = 'localReport' if local else 'cropValidation'
    items_key = 'localReceivedItems' if local else 'receivedItems'
    source = proof.checked_file(directory, entry[source_key]).read_bytes()
    source_sha = proof.digest(source)
    require(source_sha in SOURCES and source_sha == entry['sourceSha256'],
            'Partial source is not enrolled')
    items_sha, layout = SOURCES[source_sha]
    require(entry['receivedItemsSha256'] == items_sha, 'Partial received items hash differs')
    items = proof.read_json(proof.checked_file(directory, entry[items_key]), items_sha)
    require(len(items) == 16 and [x['tileIndex'] for x in items] == list(range(1, 17)) and
            len({x['id'] for x in items}) == 16, 'Invalid original tile mapping')
    report = proof.read_json(proof.checked_file(directory, entry[report_key]), entry['reportSha256'])
    require(report['version'] == 1 and report['method'] == METHOD and
            report['sourceSha256'] == source_sha and report['receivedItemsSha256'] == items_sha and
            report['physicalRows'] == [list(row) for row in layout] and
            'passed' not in report, 'Invalid measured-partial report')
    accepted = {row['file']: row for row in entry['items']}
    require(len(accepted) == len(entry['items']) == len(report['tiles']) and
            set(accepted) == {row['file'] for row in report['tiles']},
            'Partial report and approvals differ')
    verified = {}
    with Image.open(io.BytesIO(source), formats=['PNG']) as opened:
        image = opened.convert('RGB')
        seen = set()
        for row in report['tiles']:
            name = row['file']
            approval = accepted[name]
            index = row['tileIndex']
            require(type(index) is int and 1 <= index <= 16 and index not in seen,
                    'Duplicate or invalid partial tile index')
            seen.add(index)
            item = items[index - 1]
            require(index == approval['tileIndex'] and name == item['filename'] and
                    re.fullmatch(r'[A-Za-z0-9_-]+\.png', name) and
                    name.endswith(f"-word-{item['id']}.png") and
                    all(approval[key] == item[key] for key in ('id', 'word', 'reading', 'meaning')),
                    'Partial tile does not match original vocabulary and position')
            require(approval['decision'] == 'rescued-pass' and approval['review'].strip() and
                    approval.get('visibleAt48And96') is True and
                    approval.get('noAdjacentContent') is True and
                    approval.get('noCriticalClipping') is True,
                    'Partial tile lacks explicit visual approval')
            crop, evidence = replay(grid, image, layout, index, row['separatorBands'],
                                    expected_size=SOURCE_SIZES.get(source_sha, (1248, 1248)))
            png = proof.png_bytes(crop)
            require(evidence == row['evidence'] and evidence['cropBox'] == approval['cropBox'] and
                    proof.digest(png) == row['sha256'] == approval['sha256'],
                    'Partial crop geometry or image hash differs')
            tile_path = approval['localAsset'] if local else f'assets/shiritori/{name}'
            require(proof.checked_file(directory, tile_path).read_bytes() == png,
                    'Partial PNG differs from original-source replay')
            verified[name] = dict(evidence, tileIndex=index, sha256=row['sha256'])
    return verified
