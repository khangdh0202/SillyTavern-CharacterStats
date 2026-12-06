export function customLeafText(value, max = 80) {
    if (value === undefined) return "";
    const text = value !== null && typeof value === "object" ? JSON.stringify(value) : String(value);
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/* accumulator form — no intermediate objects / Object.assign per level */
export function flattenLeafMapInto(obj, prefix, result) {
    for (const [key, value] of Object.entries(obj || {})) {
        const path = prefix ? `${prefix}.${key}` : key;

        if (value && typeof value === "object" && !Array.isArray(value)) {
            flattenLeafMapInto(value, path, result);
        } else {
            result[path] = value;
        }
    }

    return result;
}

function isDefaultCustomValue(value) {
    return value === undefined ||
        value === null ||
        value === 0 ||
        value === false ||
        value === "" ||
        value === "None";
}

export function isDefaultCustomLeaf(value) {
    if (typeof value === "number") return value === 0;
    if (typeof value === "boolean") return value === false;
    if (typeof value === "string") return value === "" || value === "None";
    return false;
}

export function collectCustomLeafPaths(node, prefix = "", result = []) {
    if (!node || typeof node !== "object") return result;

    if (Array.isArray(node)) {
        if (prefix) result.push(prefix);
        return result;
    }

    for (const [key, value] of Object.entries(node)) {
        const path = prefix ? `${prefix}.${key}` : key;

        if (value && typeof value === "object") {
            collectCustomLeafPaths(value, path, result);
        } else {
            result.push(path);
        }
    }

    return result;
}

export function flattenCustomLeafPaths(value, prefix = "", out = []) {
    if (!value || typeof value !== "object") return out;

    if (Array.isArray(value)) {
        out.push(prefix);
        return out;
    }

    for (const [key, child] of Object.entries(value)) {
        const path = prefix ? `${prefix}.${key}` : key;

        if (child && typeof child === "object" && !Array.isArray(child)) {
            flattenCustomLeafPaths(child, path, out);
        } else {
            out.push(path);
        }
    }

    return out;
}

export function countCustomLeaves(node, limit = 100000) {
    let count = 0;
    const stack = [node];

    while (stack.length && count < limit) {
        const current = stack.pop();
        if (!current || typeof current !== "object") { count += 1; continue; }
        if (Array.isArray(current)) { count += 1; continue; }
        for (const value of Object.values(current)) stack.push(value);
    }

    return count;
}

/* v2.0.22 (hardening D1/IN01): AI-supplied merge keys must never touch
   engine-critical object machinery. "constructor"/"prototype" only shadow
   harmlessly on plain objects, but "__proto__" assignment can rewrite
   prototypes (global pollution), so these keys are dropped wherever
   AI-controlled data is merged or unflattened. */
const UNSAFE_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function isUnsafeMergeKey(key) {
    return UNSAFE_PROTO_KEYS.has(String(key));
}

/* v3.7.2: an object from the source always lands as an object. A primitive
   (or array) target slot is replaced — assigning keys onto a string threw a
   TypeError in module (strict) code: the customText sync aborted a whole
   STATE_UPDATE mid-way, SHEET_CREATE custom seeding would throw. STATE_UPDATE
   payloads never reach this case: CUSTOM_TYPE_DRIFT (#38) drops them first. */
export function deepMerge(target, source, report = null) {
    for (const key of Object.keys(source)) {
        if (isUnsafeMergeKey(key)) {
            report?.unsafeKeys.push(key);
            continue;
        }
        if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
            if (!target[key] || typeof target[key] !== "object" || Array.isArray(target[key])) target[key] = {};
            deepMerge(target[key], source[key]);
        } else {
            target[key] = source[key];
        }
    }
    return target;
}

/*
 * Some models send custom updates with dotted paths as LITERAL keys
 * ({"quest_tracker.version": 3}) instead of nested objects. Those flat
 * keys are converted into the real nested structure wherever custom data
 * is read or written, so the object can never hold both shapes at once.
 * Conflict rule: the existing nested value wins when it already holds a
 * real value; the flat value fills missing/default slots (0, "", "None",
 * false). Returns true when the object changed.
 */
export function unflattenCustomObject(custom, report = null) {
    if (!custom || typeof custom !== "object" || Array.isArray(custom)) {
        return false;
    }

    const flatKeys = Object.keys(custom).filter(key => key.includes("."));
    if (!flatKeys.length) return false;

    let changed = false;

    for (const key of flatKeys) {
        const segments = key
            .split(".")
            .map(segment => segment.trim())
            .filter(Boolean);

        if (segments.length < 2) continue;

        if (segments.some(isUnsafeMergeKey)) {
            /* v2.0.22 (IN01): a dotted path through engine-critical keys
               (__proto__ etc.) is hostile input — drop it, never build it.
               v2.0.24: report the skip so the model can be taught. */
            delete custom[key];
            changed = true;
            report?.unsafeKeys.push(key);
            continue;
        }

        const value = custom[key];
        delete custom[key];
        changed = true;

        let node = custom;
        let conflict = null;

        for (let i = 0; i < segments.length - 1; i++) {
            const segment = segments[i];

            if (node[segment] && typeof node[segment] === "object" && !Array.isArray(node[segment])) {
                node = node[segment];
            } else if (node[segment] === undefined || node[segment] === null ||
                node[segment] === "" || node[segment] === 0 ||
                node[segment] === false || node[segment] === "None") {
                /* missing/default slot: the flat value fills it (documented
                   conflict rule) */
                node[segment] = {};
                node = node[segment];
            } else {
                /* v2.0.24 (B5): the parent holds a REAL value — silently
                   replacing it (old behavior) lost that value. Skip the
                   path and report the conflict instead. */
                report?.conflicts.push({
                    path: key,
                    parentPath: segments.slice(0, i + 1).join("."),
                    existing: String(node[segment]).slice(0, 40)
                });
                conflict = true;
                break;
            }
        }

        if (conflict) {
            /* restore the flat key — least surprise for the payload */
            custom[key] = value;
            continue;
        }

        const leaf = segments[segments.length - 1];
        const existing = node[leaf];

        if (existing === undefined) {
            node[leaf] = value;
        } else if (isDefaultCustomValue(existing) && !isDefaultCustomValue(value)) {
            node[leaf] = value;
        }
        /* Both hold real values: the existing nested value (canonical)
           wins; the flat duplicate is dropped. */
    }

    return changed;
}
