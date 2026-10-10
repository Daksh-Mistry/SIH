import {
  FastenerItem,
  MainSpecKey,
  MainSpecs,
  CustomCard,
  StandardVariant,
  ensureSpecModel,
  newCardId,
  resolveVariant,
  slugifyStandard,
  syncLegacy,
} from '../../types';

// Pure helpers that mutate a draft FastenerItem's specBase / variant
// overrides. Every function returns a new item with legacy canonical
// copies kept in sync. Shared (base) edits propagate to all standards;
// override edits affect only the given standard.

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const withVariants = (
  item: FastenerItem,
  fn: (variants: StandardVariant[]) => StandardVariant[]
): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const next: FastenerItem = {
    ...modeled,
    standardVariants: fn((modeled.standardVariants ?? []).map((v) => clone(v))),
  };
  return syncLegacy(next);
};

const withBase = (
  item: FastenerItem,
  fn: (base: FastenerItem['specBase']) => void
): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const base = clone(modeled.specBase!);
  fn(base);
  return syncLegacy({ ...modeled, specBase: base });
};

const activeId = (item: FastenerItem, variantId: string | null): string => {
  const modeled = ensureSpecModel(item);
  const ids = (modeled.standardVariants ?? []).map((v) => v.id);
  return ids.includes(variantId as string) ? (variantId as string) : ids[0];
};

// --- main specs -------------------------------------------------------

export const setBaseMainSpec = (item: FastenerItem, key: MainSpecKey, value: string): FastenerItem =>
  withBase(item, (base) => {
    base!.mainSpecs[key] = value;
  });

export const setActiveMainSpec = (
  item: FastenerItem,
  variantId: string,
  key: MainSpecKey,
  value: string
): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  if (modeled.specBase!.mainSpecs[key] === value) {
    return withVariants(modeled, (variants) =>
      variants.map((v) => {
        if (v.id !== id || !v.overrides.mainSpecs) return v;
        const next = { ...v.overrides.mainSpecs };
        delete next[key];
        return { ...v, overrides: { ...v.overrides, mainSpecs: next } };
      })
    );
  }
  return withVariants(modeled, (variants) =>
    variants.map((v) =>
      v.id === id
        ? { ...v, overrides: { ...v.overrides, mainSpecs: { ...(v.overrides.mainSpecs ?? {}), [key]: value } } }
        : v
    )
  );
};

/** Make a main-spec key shared: base takes the effective value from the
 *  given standard, overrides cleared everywhere. */
export const shareMainKey = (item: FastenerItem, key: MainSpecKey, fromVariantId?: string): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, fromVariantId ?? null);
  const effective = resolveVariant(modeled, id).mainSpecs[key];
  const cleared = withVariants(modeled, (variants) =>
    variants.map((v) => {
      if (!v.overrides.mainSpecs || !(key in v.overrides.mainSpecs)) return v;
      const next = { ...v.overrides.mainSpecs };
      delete next[key];
      return { ...v, overrides: { ...v.overrides, mainSpecs: next } };
    })
  );
  return setBaseMainSpec(cleared, key, effective);
};

/** Make a main-spec key standard-specific: current effective value is
 *  pinned into the given standard's overrides. */
export const unshareMainKey = (item: FastenerItem, variantId: string, key: MainSpecKey): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  const effective = resolveVariant(modeled, id).mainSpecs[key];
  return setActiveMainSpec(modeled, id, key, effective);
};

// --- detailed specs ---------------------------------------------------

export const setBaseDetail = (item: FastenerItem, key: string, value: string): FastenerItem =>
  withBase(item, (base) => {
    base!.detailedSpecs[key] = value;
  });

export const deleteBaseDetailKey = (item: FastenerItem, key: string): FastenerItem => {
  const cleared = withVariants(item, (variants) =>
    variants.map((v) => {
      if (!v.overrides.detailedSpecs || !(key in v.overrides.detailedSpecs)) return v;
      const next = { ...v.overrides.detailedSpecs };
      delete next[key];
      return { ...v, overrides: { ...v.overrides, detailedSpecs: next } };
    })
  );
  return withBase(cleared, (base) => {
    delete base!.detailedSpecs[key];
  });
};

export const setActiveDetail = (
  item: FastenerItem,
  variantId: string,
  key: string,
  value: string
): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  if (modeled.specBase!.detailedSpecs[key] === value) {
    return withVariants(modeled, (variants) =>
      variants.map((v) => {
        if (v.id !== id || !v.overrides.detailedSpecs) return v;
        const next = { ...v.overrides.detailedSpecs };
        delete next[key];
        return { ...v, overrides: { ...v.overrides, detailedSpecs: next } };
      })
    );
  }
  return withVariants(modeled, (variants) =>
    variants.map((v) =>
      v.id === id
        ? {
            ...v,
            overrides: { ...v.overrides, detailedSpecs: { ...(v.overrides.detailedSpecs ?? {}), [key]: value } },
          }
        : v
    )
  );
};

/** Hide a field for one standard only (override null). */
export const removeActiveDetailKey = (item: FastenerItem, variantId: string, key: string): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  return withVariants(modeled, (variants) =>
    variants.map((v) =>
      v.id === id
        ? {
            ...v,
            overrides: { ...v.overrides, detailedSpecs: { ...(v.overrides.detailedSpecs ?? {}), [key]: null } },
          }
        : v
    )
  );
};

/** Restore a standard-removed field (drop the null override). */
export const restoreActiveDetailKey = (item: FastenerItem, variantId: string, key: string): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  return withVariants(modeled, (variants) =>
    variants.map((v) => {
      if (v.id !== id || !v.overrides.detailedSpecs || !(key in v.overrides.detailedSpecs)) return v;
      const next = { ...v.overrides.detailedSpecs };
      delete next[key];
      return { ...v, overrides: { ...v.overrides, detailedSpecs: next } };
    })
  );
};

export const shareDetailKey = (item: FastenerItem, key: string, fromVariantId?: string): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, fromVariantId ?? null);
  const effective = resolveVariant(modeled, id).detailedSpecs[key];
  if (effective === undefined) return modeled;
  const cleared = withVariants(modeled, (variants) =>
    variants.map((v) => {
      if (!v.overrides.detailedSpecs || !(key in v.overrides.detailedSpecs)) return v;
      const next = { ...v.overrides.detailedSpecs };
      delete next[key];
      return { ...v, overrides: { ...v.overrides, detailedSpecs: next } };
    })
  );
  return setBaseDetail(cleared, key, effective);
};

export const unshareDetailKey = (item: FastenerItem, variantId: string, key: string): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  const effective = resolveVariant(modeled, id).detailedSpecs[key];
  if (effective === undefined) return modeled;
  return setActiveDetail(modeled, id, key, effective);
};

// --- custom cards ------------------------------------------------------

export const addBaseCard = (item: FastenerItem, label: string, value: string): FastenerItem =>
  withBase(item, (base) => {
    base!.customCards.push({ id: newCardId(), label, value });
  });

export const patchBaseCard = (
  item: FastenerItem,
  cardId: string,
  patch: { label?: string; value?: string }
): FastenerItem =>
  withBase(item, (base) => {
    base!.customCards = base!.customCards.map((c) =>
      c.id === cardId ? { ...c, ...(patch.label !== undefined ? { label: patch.label } : {}), ...(patch.value !== undefined ? { value: patch.value } : {}) } : c
    );
  });

export const patchActiveCard = (
  item: FastenerItem,
  variantId: string,
  cardId: string,
  patch: { label?: string; value?: string }
): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  const baseCard = modeled.specBase!.customCards.find((c) => c.id === cardId);
  const matchesBase =
    baseCard &&
    (patch.label === undefined || patch.label === baseCard.label) &&
    (patch.value === undefined || patch.value === baseCard.value);
  return withVariants(modeled, (variants) =>
    variants.map((v) => {
      if (v.id !== id) return v;
      const cards = { ...(v.overrides.customCards ?? {}) };
      if (matchesBase) {
        delete cards[cardId];
      } else if (!baseCard) {
        const prev = cards[cardId];
        if (typeof prev === 'object' && prev !== null) {
          cards[cardId] = { ...(prev as { label?: string; value?: string }), ...patch };
        } else {
          cards[cardId] = { ...patch };
        }
      } else {
        cards[cardId] = { ...patch };
      }
      return { ...v, overrides: { ...v.overrides, customCards: cards } };
    })
  );
};

export const removeActiveCard = (item: FastenerItem, variantId: string, cardId: string): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, variantId);
  return withVariants(modeled, (variants) =>
    variants.map((v) =>
      v.id === id
        ? { ...v, overrides: { ...v.overrides, customCards: { ...(v.overrides.customCards ?? {}), [cardId]: null } } }
        : v
    )
  );
};

export const deleteBaseCard = (item: FastenerItem, cardId: string): FastenerItem => {
  const cleared = withVariants(item, (variants) =>
    variants.map((v) => {
      if (!v.overrides.customCards || !(cardId in v.overrides.customCards)) return v;
      const next = { ...v.overrides.customCards };
      delete next[cardId];
      return { ...v, overrides: { ...v.overrides, customCards: next } };
    })
  );
  return withBase(cleared, (base) => {
    base!.customCards = base!.customCards.filter((c) => c.id !== cardId);
  });
};

export const shareCard = (item: FastenerItem, cardId: string, fromVariantId?: string): FastenerItem => {
  const modeled = ensureSpecModel(item);
  const id = activeId(modeled, fromVariantId ?? null);
  const effective = resolveVariant(modeled, id).customCards.find((c) => c.id === cardId);
  if (!effective) return modeled;
  const cleared = withVariants(modeled, (variants) =>
    variants.map((v) => {
      if (!v.overrides.customCards || !(cardId in v.overrides.customCards)) return v;
      const next = { ...v.overrides.customCards };
      delete next[cardId];
      return { ...v, overrides: { ...v.overrides, customCards: next } };
    })
  );
  const existsInBase = cleared.specBase!.customCards.some((c) => c.id === cardId);
  if (existsInBase) {
    return withBase(cleared, (base) => {
      base!.customCards = base!.customCards.map((c) =>
        c.id === cardId ? { ...c, label: effective.label, value: effective.value } : c
      );
    });
  }
  return withBase(cleared, (base) => {
    base!.customCards.push({ ...effective });
  });
};

export const unshareCard = (item: FastenerItem, variantId: string, card: CustomCard): FastenerItem =>
  patchActiveCard(item, variantId, card.id, { label: card.label, value: card.value });

// --- standards ----------------------------------------------------------

export const COMMON_STANDARDS = [
  'IS 1367',
  'DIN 6921',
  'DIN 985',
  'DIN 912',
  'DIN 934',
  'ISO 4162',
  'ISO 4762',
  'ISO 4014',
  'ISO 10511',
  'ASTM A194',
  'ASTM A563',
  'ASTM F3125',
  'ASME B18.2.2',
  'ASME B18.2.6',
];

export const addStandard = (
  item: FastenerItem,
  name: string,
  duplicateFromId?: string | null
): { item: FastenerItem; newId: string | null; error?: string } => {
  const trimmed = name.trim();
  if (!trimmed) return { item, newId: null, error: 'Enter a standard name.' };
  const modeled = ensureSpecModel(item);
  const existing = (modeled.standardVariants ?? []).some(
    (v) => v.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (existing) return { item: modeled, newId: null, error: `Standard "${trimmed}" already exists.` };
  const sourceId = activeId(modeled, duplicateFromId ?? null);
  const source = (modeled.standardVariants ?? []).find((v) => v.id === sourceId);
  const created: StandardVariant = {
    id: `${slugifyStandard(trimmed)}-${Date.now().toString(36)}`,
    name: trimmed,
    overrides: source ? clone(source.overrides) : {},
  };
  return { item: syncLegacy({ ...modeled, standardVariants: [...(modeled.standardVariants ?? []), created] }), newId: created.id };
};

export const removeStandard = (item: FastenerItem, variantId: string): { item: FastenerItem; error?: string } => {
  const modeled = ensureSpecModel(item);
  const remaining = (modeled.standardVariants ?? []).filter((v) => v.id !== variantId);
  if (remaining.length === 0) return { item: modeled, error: 'At least one standard must remain.' };
  return { item: syncLegacy({ ...modeled, standardVariants: remaining }) };
};

export const renameStandard = (
  item: FastenerItem,
  variantId: string,
  newName: string
): { item: FastenerItem; error?: string } => {
  const trimmed = newName.trim();
  if (!trimmed) return { item, error: 'Enter a standard name.' };
  const modeled = ensureSpecModel(item);
  const clash = (modeled.standardVariants ?? []).some(
    (v) => v.id !== variantId && v.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (clash) return { item: modeled, error: `Standard "${trimmed}" already exists.` };
  return {
    item: syncLegacy({
      ...modeled,
      standardVariants: (modeled.standardVariants ?? []).map((v) =>
        v.id === variantId ? { ...v, name: trimmed } : v
      ),
    }),
  };
};

export const blankMainSpecs = (): MainSpecs => ({
  thread: 'Standard',
  material: 'Alloy Steel',
  finish: 'Standard',
  gradeOrClass: 'Standard',
  standard: 'Standard',
});
