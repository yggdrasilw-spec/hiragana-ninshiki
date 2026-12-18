"""Compact dictionary import history. Keep other JSON formats independent."""
import json
from pathlib import Path


def write_history(path: Path, records: list) -> None:
    """Match JSON.stringify(records) plus one LF on every platform."""
    if not isinstance(records, list):
        raise TypeError("Dictionary import history must be an array")
    text = json.dumps(records, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    path.write_bytes((text + "\n").encode("utf-8"))
