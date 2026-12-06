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

export function isDefaultCustomValue(value) {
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
