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

const TRIGGER_ACTIONS = new Set(["toast", "system_message", "queue_ai_notice"]);

/*
 * Trigger shapes (B4 — both supported, one internal model):
 *   legacy: { when, action: "toast|system_message|queue_ai_notice", message }
 *   new:    { when, event: "state.milestone"?, actions: [ "queue_ai_notice" |
 *             { type: "toast|system_message|queue_ai_notice", message } ] }
 * condition → event → actions[]: the (optional) event is emitted on the
 * state event bus, then every allowed action runs generically. The AI
 * cannot modify triggers — user-owned definitions.
 */
export function normalizeTriggers(triggers) {
    if (!Array.isArray(triggers)) return [];

    const normalized = [];

    for (const trigger of triggers) {
        if (!trigger || typeof trigger !== "object") continue;
        if (typeof trigger.when !== "string" || !trigger.when.trim()) continue;

        const entry = {
            when: String(trigger.when).trim(),
            event: typeof trigger.event === "string" && trigger.event.trim()
                ? String(trigger.event).trim()
                : null,
            actions: []
        };

        /* Legacy single action. */
        if (TRIGGER_ACTIONS.has(trigger.action)) {
            entry.actions.push({
                type: trigger.action,
                message: String(trigger.message ?? "")
            });
        }

        /* New actions[] (array of strings or objects). */
        if (Array.isArray(trigger.actions)) {
            for (const action of trigger.actions) {
                if (typeof action === "string") {
                    if (!TRIGGER_ACTIONS.has(action)) continue;
                    entry.actions.push({ type: action, message: String(trigger.message ?? "") });
                    continue;
                }

                if (action && typeof action === "object" && TRIGGER_ACTIONS.has(action.type)) {
                    entry.actions.push({
                        type: action.type,
                        message: String(action.message ?? "")
                    });
                }
            }
        }

        if (!entry.actions.length && !entry.event) continue;

        normalized.push(entry);
    }

    return normalized;
}

export function normalizeStartingState(stored) {
    const result = {
        stats: {},
        custom: stored?.custom && typeof stored.custom === "object" ? structuredClone(stored.custom) : {},
        customText: typeof stored?.customText === "string" ? stored.customText : "",
        skills: Array.isArray(stored?.skills) ? structuredClone(stored.skills) : [],
        inventory: Array.isArray(stored?.inventory) ? structuredClone(stored.inventory) : []
    };

    const rawStats = stored?.stats && typeof stored.stats === "object" ? stored.stats : {};

    /* Tolerate external/legacy layouts: stats may arrive as an ARRAY of
       { name, base, ... } entries (flat imported schemas) or as an object
       keyed by index ("0", "1", ...). Every stat is re-keyed by its real
       name so a single canonical object layout is used everywhere. */
    const statEntries = Array.isArray(rawStats)
        ? rawStats.map(entry => [String(entry?.name ?? ""), entry])
        : Object.entries(rawStats);

    for (const [key, rawValue] of statEntries) {
        const source = rawValue && typeof rawValue === "object" ? rawValue : { base: rawValue };
        const statName = typeof source.name === "string" && source.name.trim()
            ? source.name.trim()
            : String(key || "").trim();

        if (!statName) continue;

        const type = source.type || inferStatType(source.base);

        const stat = {
            name: statName,
            description: String(source.description || ""),
            type,
            base: normalizeBase(source.base, type),
            mod: type === "number" && Number.isFinite(Number(source.mod)) ? Number(source.mod) : 0,
            onChange: String(source.onChange || "")
        };

        /* Presentation-only grouping metadata (optional). */
        if (typeof source.group === "string" && source.group.trim()) {
            stat.group = source.group.trim();
        }

        /* User-configured auto-event triggers (optional). */
        const triggers = normalizeTriggers(source.triggers);
        if (triggers.length) {
            stat.triggers = triggers;
        }

        /* AI base-edit permission flag (optional, user-controlled). */
        if (source.aiBaseEdit === true) {
            stat.aiBaseEdit = true;
        }

        /* Explicit stat ⇄ custom sync pairs (optional). */
        if (Array.isArray(source.syncCustom) && source.syncCustom.length) {
            stat.syncCustom = source.syncCustom
                .map(path => String(path ?? "").trim())
                .filter(Boolean);
        }

        if (type === "number") {
            stat.min = normalizeNumberOrNull(source.min);
            stat.max = normalizeNumberOrNull(source.max);
            stat.unit = String(source.unit || "");
            stat.progressBar = {
                enabled: Boolean(source.progressBar?.enabled),
                color: source.progressBar?.color || "#2dd4bf",
                negativeColor: String(source.progressBar?.negativeColor || "")
            };
        }

        if (type === "choice") {
            stat.options = normalizeOptions(source.options);
            if (stat.options.length && !stat.options.includes(stat.base)) {
                stat.base = stat.options[0];
            }
        }

        if (type === "boolean") {
            stat.base = Boolean(source.base);
        }

        /* Later duplicates win (source order is preserved). */
        result.stats[statName] = stat;
    }

    if (typeof stored?.relationship === "string" && !result.stats.Relationship) {
        result.stats.Relationship = {
            name: "Relationship",
            description: "Current relationship with the target.",
            type: "choice",
            base: stored.relationship,
            mod: 0,
            options: ["Unknown", "Friendly", "Neutral", "Hostile", "Enemy", "Ally"],
            onChange: ""
        };
    }

    return result;
}
