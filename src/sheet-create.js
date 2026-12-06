import { isUnsafeMergeKey } from "./custom-data.js";
import { inferStatType, clampBaseToStatLimits, parseBooleanValue } from "./normalize.js";

const SHEET_CREATE_MAX_STATS = 60;

const SHEET_CREATE_TYPES = ["number", "choice", "boolean", "text"];

/*
 * Pure definition builder: payload stats map → normalized stat objects
 * (same runtime shape the side-NPC authoring path produces). Unknown
 * types fall back to inferStatType(value); choice REQUIRES non-empty
 * options (a choice without options would be an unrenderable dead
 * definition) and falls into `rejected`. Duplicate names (case-
 * insensitive) keep the FIRST definition and report the rest.
 */
export function buildSheetStatsFromPayload(payloadStats) {
    const stats = {};
    const rejected = [];
    const duplicates = [];

    if (!payloadStats || typeof payloadStats !== "object" || Array.isArray(payloadStats)) {
        return { stats, rejected, duplicates };
    }

    for (const [rawKey, rawDef] of Object.entries(payloadStats)) {
        const name = String(rawKey).trim().slice(0, 60);

        if (!name) continue;

        if (isUnsafeMergeKey(name)) {
            rejected.push(name);
            continue;
        }

        if (Object.keys(stats).some(existing => existing.toLowerCase() === name.toLowerCase())) {
            duplicates.push(name);
            continue;
        }

        if (Object.keys(stats).length >= SHEET_CREATE_MAX_STATS) {
            rejected.push(name);
            continue;
        }

        const def = rawDef && typeof rawDef === "object" && !Array.isArray(rawDef)
            ? rawDef
            : { value: rawDef };
        const requestedType = String(def.type ?? "").toLowerCase();
        const type = SHEET_CREATE_TYPES.includes(requestedType) ? requestedType : inferStatType(def.value);
        const stat = {
            name,
            description: String(def.description ?? "").slice(0, 300),
            type,
            base: type === "boolean" ? false : type === "number" ? 0 : "",
            mod: 0,
            min: Number.isFinite(Number(def.min)) ? Number(def.min) : 0,
            max: Number.isFinite(Number(def.max)) ? Number(def.max) : 0,
            unit: String(def.unit ?? "").slice(0, 20),
            progressBar: false,
            options: [],
            onChange: "",
            triggers: [],
            syncCustom: false,
            aiBaseEdit: true
        };

        if (type === "choice") {
            const options = Array.isArray(def.options)
                ? def.options.map(option => String(option ?? "").trim()).filter(Boolean)
                : [];

            if (!options.length) {
                rejected.push(name);
                continue;
            }

            stat.options = options;
            stat.base = options.includes(String(def.value ?? "")) ? String(def.value) : options[0];
        } else if (type === "boolean") {
            stat.base = parseBooleanValue(def.value);
        } else if (type === "number") {
            const num = Number(def.value);

            stat.base = Number.isFinite(num) ? clampBaseToStatLimits(stat, num) : 0;
        } else {
            stat.base = String(def.value ?? "");
        }

        stats[name] = stat;
    }

    return { stats, rejected, duplicates };
}
