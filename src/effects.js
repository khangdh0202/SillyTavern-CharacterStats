import { normalizeNumberOrNull } from "./normalize.js";

const EFFECT_SOURCES = new Set(["buff", "debuff", "item", "skill", "condition"]);

export function normalizeEffect(effect, index = 0) {
    if (!effect || typeof effect !== "object") return null;

    const name = String(effect.name ?? "").trim();
    if (!name) return null;

    const source = EFFECT_SOURCES.has(effect.source) ? effect.source : "buff";

    const stats = {};
    if (effect.stats && typeof effect.stats === "object" && !Array.isArray(effect.stats)) {
        for (const [statName, rawDelta] of Object.entries(effect.stats)) {
            const delta = Number(rawDelta);
            if (!String(statName).trim() || !Number.isFinite(delta)) continue;
            stats[statName] = delta;
        }
    }

    /* v3.1 C16: "3" / 2.5 used to become null (= PERMANENT) and "hours" /
       "minute" silently became turns. Time words map onto minutes. */
    const rawUnit = String(effect.unit ?? "turns").trim().toLowerCase();
    const unitScale = /^(m|min|mins|minute|minutes)$/.test(rawUnit) ? 1
        : /^(h|hr|hrs|hour|hours)$/.test(rawUnit) ? 60
        : /^(d|day|days)$/.test(rawUnit) ? 1440
        : null;
    const unit = unitScale ? "minutes" : "turns";
    const rawDuration = effect.duration === null || effect.duration === undefined || effect.duration === ""
        ? NaN
        : Number(effect.duration);
    const duration = Number.isFinite(rawDuration) && rawDuration >= 0
        ? Math.max(rawDuration > 0 ? 1 : 0, Math.round(rawDuration * (unitScale || 1)))
        : null;

    const normalized = {
        id: String(effect.id ?? "").trim() || `${source}-${name}-${index}`,
        name,
        source,
        stats,
        unit,
        duration,
        startedAt: Number.isFinite(Number(effect.startedAt)) ? Number(effect.startedAt) : null,
        expiresAt: Number.isFinite(Number(effect.expiresAt)) ? Number(effect.expiresAt) : null,
        description: String(effect.description ?? "")
    };

    /* B3 optional advanced fields — carried data only, no semantics. */
    if (Array.isArray(effect.tags)) {
        const tags = [...new Set(effect.tags.map(tag => String(tag).trim()).filter(Boolean))];

        if (tags.length) normalized.tags = tags;
    }

    if (effect.stack && typeof effect.stack === "object" && !Array.isArray(effect.stack)) {
        const mode = effect.stack.mode === "add" ? "add" : "refresh";
        const max = Number.isInteger(effect.stack.max) && effect.stack.max >= 2
            ? effect.stack.max
            : null;

        if (max !== null) {
            normalized.stack = {
                mode,
                max,
                count: Number.isInteger(effect.stack.count) && effect.stack.count >= 1
                    ? effect.stack.count
                    : 1
            };
        }
    }

    if (Number.isFinite(Number(effect.priority))) {
        normalized.priority = Number(effect.priority);
    }

    if (Array.isArray(effect.conditions)) {
        const conditions = effect.conditions.map(condition => String(condition).trim()).filter(Boolean);

        if (conditions.length) normalized.conditions = conditions;
    }

    return normalized;
}

export function normalizeEffects(effects) {
    if (!Array.isArray(effects)) return [];

    const result = [];
    const seenIds = new Set();

    for (let i = 0; i < effects.length; i++) {
        const normalized = normalizeEffect(effects[i], i);
        if (!normalized) continue;

        if (seenIds.has(normalized.id)) continue;
        seenIds.add(normalized.id);
        result.push(normalized);
    }

    return result;
}

/* Effects derived from equipped items (never stored in effects[]). */
function getEquippedItemEffects(state) {
    const result = [];

    for (const item of state?.inventory || []) {
        if (!item?.equippable || !item?.equipped) continue;

        for (const rawEffect of item.effects || []) {
            const effect = normalizeEffect({
                ...rawEffect,
                name: String(rawEffect.name || item.name).trim() || item.name,
                source: "item",
                duration: null
            }, result.length);

            if (effect) result.push(effect);
        }
    }

    return result;
}

export function getActiveEffects(state) {
    return [
        ...(Array.isArray(state?.effects) ? state.effects : []),
        ...getEquippedItemEffects(state)
    ];
}

export function getEffectDeltaForStat(state, statName) {
    let total = 0;

    for (const effect of getActiveEffects(state)) {
        const rawDelta = Number(effect.stats?.[statName]);

        if (!Number.isFinite(rawDelta)) continue;

        /* B3 "add" stacking: the delta applies per stack count. */
        const stackCount = effect.stack?.mode === "add" && Number.isInteger(effect.stack.count)
            ? Math.max(1, effect.stack.count)
            : 1;

        total += rawDelta * stackCount;
    }

    return total;
}

/*
 * Effective value shown to the player and the model:
 *   eff = clamp(base + mod, [min,max]) + Σ active effect deltas.
 * Effects never write into base/mod and are not clamped into the range.
 */
export function getEffectiveStatValue(state, stat) {
    if (!stat || stat.type !== "number") {
        return stat ? stat.base : 0;
    }

    const base = Number(stat.base || 0);
    const mod = Number(stat.mod || 0);
    let eff = base + mod;

    const min = normalizeNumberOrNull(stat.min);
    const max = normalizeNumberOrNull(stat.max);

    if (!(min === 0 && max === 0)) {
        if (min !== null && eff < min) eff = min;
        if (max !== null && eff > max) eff = max;
    }

    return eff + getEffectDeltaForStat(state, stat.name || "");
}
