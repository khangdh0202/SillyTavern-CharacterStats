import { getEffectiveStatValue } from "./effects.js";

export function evaluateTriggerCondition(stat, state, when) {
    const match = String(when ?? "").trim()
        .match(/^(eff|base)\s*(<=|>=|==|!=|<|>)\s*(.+)$/);

    if (!match) return false;

    const field = match[1];
    const op = match[2];
    const rawTarget = match[3].trim();
    const numeric = stat.type === "number";

    if (numeric) {
        const value = field === "base"
            ? Number(stat.base)
            : Number(getEffectiveStatValue(state, stat));
        const target = Number(rawTarget);

        if (!Number.isFinite(value) || !Number.isFinite(target)) return false;

        switch (op) {
            case "<=": return value <= target;
            case ">=": return value >= target;
            case "==": return value === target;
            case "!=": return value !== target;
            case "<": return value < target;
            case ">": return value > target;
        }

        return false;
    }

    /* Non-numeric stats: only == / != make sense. */
    const value = stat.type === "boolean"
        ? String(Boolean(stat.base))
        : String(stat.base ?? "");

    const target = rawTarget === "true" ? "true"
        : rawTarget === "false" ? "false"
        : rawTarget;

    if (op === "==") return value === target;
    if (op === "!=") return value !== target;

    return false;
}
