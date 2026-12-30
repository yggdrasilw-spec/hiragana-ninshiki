// Reference adapter for learning screens without a CPU pool or dictionary mutator.
export function openLearningSidecar(asset, attribution, dictionaryIdentity, readSense) {
  if (asset.formatVersion !== '1.0.0' || attribution.formatVersion !== '1.0.0' ||
      asset.purpose !== 'learning-only' ||
      asset.dictionary.revision !== dictionaryIdentity.revision ||
      asset.dictionary.sha256 !== dictionaryIdentity.sha256 ||
      attribution.dictionary.revision !== dictionaryIdentity.revision ||
      attribution.dictionary.sha256 !== dictionaryIdentity.sha256) {
    throw new Error('Learning sidecar dictionary revision mismatch');
  }
  const units = new Map();
  for (const record of asset.records) {
    if (units.has(record.unitId)) throw new Error('Duplicate learning unit');
    units.set(record.unitId, record);
  }
  function lookup(unitId) {
    const unit = units.get(unitId);
    if (!unit) return null;
    for (const { id, fingerprint } of unit.senseRefs) {
      const sense = readSense(id);
      if (!sense || sense.id !== id || sense.fingerprint !== fingerprint) return null;
    }
    const sourceEntries = attribution.byUnit[unit.sourceRef];
    if (!sourceEntries?.length || sourceEntries.some(s => !attribution.sources[s.sourceId])) return null;
    return structuredClone({ unit, sourceEntries });
  }
  return Object.freeze({ lookup });
}
