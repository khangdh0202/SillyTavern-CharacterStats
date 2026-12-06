export function inferStatType(value) {
    if (typeof value === "number") return "number";
    if (typeof value === "boolean") return "boolean";
    return "text";
}

export function normalizeBase(value, type) {
    if (type === "number") {
        const n = Number(value);
        return Number.isFinite(n) ? n : 0;
    }
    if (type === "boolean") return Boolean(value);
    return String(value ?? "");
}

export function normalizeNumberOrNull(value) {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}

/*
 * Clamp a Base value into the stat's own dynamic limits. The 0/0 pair
 * keeps the "unlimited" convention (no clamping). Used by the AI
 * base-edit pipeline: the Base is the current value and can never leave
 * the range the user defined for the stat.
 */
export function clampBaseToStatLimits(stat, value) {
    const min = normalizeNumberOrNull(stat.min);
    const max = normalizeNumberOrNull(stat.max);

    if (min === 0 && max === 0) return value;
    if (min !== null && value < min) return min;
    if (max !== null && value > max) return max;

    return value;
}

export function normalizeOptions(options) {
    if (!Array.isArray(options)) return [];
    return [...new Set(options.map(v => String(v)).filter(v => v.trim()))];
}

/*
 * Boolean stats accept AI values in several shapes. Plain Boolean() is
 * NOT used: the string "false" (and friends) must map to false.
 */
export function parseBooleanValue(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;

    const text = String(value ?? "").trim().toLowerCase();

    if (text === "false" || text === "0" || text === "off" || text === "no") {
        return false;
    }

    if (text === "true" || text === "1" || text === "on" || text === "yes") {
        return true;
    }

    return Boolean(value);
}

export function normalizeInventoryItem(item) {
    if (!item || typeof item !== "object") return null;

    const name = String(item.name ?? "").trim();
    if (!name) return null;

    let quantity = Number(item.quantity ?? item.qty ?? item.count ?? 1);
    if (!Number.isFinite(quantity)) quantity = 1;

    quantity = Math.max(0, Math.floor(quantity));

    /* v3.2.2: "equipped": true alone means the item can be equipped */
    const equippable = item.equippable === true ||
        (item.equippable === undefined && item.equipped === true);

    return {
        name,
        quantity,
        description: String(item.description ?? ""),
        equippable,
        equipped: equippable && Boolean(item.equipped),
        /* Raw effect definitions; normalized at read time so a nameless
           entry can fall back to the item name. */
        effects: Array.isArray(item.effects)
            ? item.effects.filter(effect => effect && typeof effect === "object")
            : []
    };
}

export function normalizeInventory(inventory) {
    if (!Array.isArray(inventory)) return [];

    const result = [];

    for (const item of inventory) {
        const normalized = normalizeInventoryItem(item);
        if (!normalized) continue;

        const index = result.findIndex(
            existing => existing.name === normalized.name
        );

        if (index >= 0) {
            result[index].quantity += normalized.quantity;

            if (normalized.description) {
                result[index].description = normalized.description;
            }

            result[index].equippable =
                result[index].equippable || normalized.equippable;

            if (result[index].equippable && normalized.equipped) {
                result[index].equipped = true;
            }

            if (!result[index].equippable) {
                result[index].equipped = false;
            }
        } else {
            result.push(normalized);
        }
    }

    return result.filter(item => item.quantity > 0);
}
