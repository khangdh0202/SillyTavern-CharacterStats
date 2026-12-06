/* v3.1 C15: models often wrap block bodies in a markdown fence
   (```json … ```) — the fence is formatting, not payload. */
export function stripJsonFences(text) {
    return String(text ?? "")
        .trim()
        .replace(/^```[a-zA-Z0-9_-]*\s*/, "")
        .replace(/\s*```\s*$/, "")
        .trim();
}

function closeOpenJson(text, info = null) {
    /* Append whatever closers the cut-off JSON is missing. Returns null
       when the text has more closers than openers (garbage, not a cut).
       `info.dropped` is set when a cut-off fragment had to be removed. */
    const source = String(text ?? "");
    const stack = [];
    let inString = false;
    let escaped = false;
    let stringStart = -1;

    for (let index = 0; index < source.length; index++) {
        const ch = source[index];

        if (inString) {
            if (escaped) escaped = false;
            else if (ch === "\\") escaped = true;
            else if (ch === '"') inString = false;
            continue;
        }

        if (ch === '"') {
            inString = true;
            stringStart = index;
            continue;
        }

        if (ch === "{" || ch === "[") stack.push(ch);
        else if (ch === "}" || ch === "]") {
            if (!stack.length) return null;
            stack.pop();
        }
    }

    /* v3.1.2: a cut INSIDE a string ("Mood":"happ of "happy") is a
       different value, like a cut number (C15) — drop the whole fragment
       (key + value, array item or key); the notice asks for a resend. */
    let candidate = inString ? source.slice(0, stringStart) : source;
    const before = candidate;

    /* A cut right after a comma / colon leaves a dangling fragment no
       bracket can fix: drop the colon, then the orphaned key, then
       the comma. */
    /* v3.1 C15: a number running to the very end of the text may be
       cut mid-literal ("Gold": 15 of an intended 1500) — applying it
       would be a DIFFERENT value. Drop that key/value (or array item);
       the notice already tells the model to resend missing values. */
    candidate = candidate
        .replace(/,?\s*"(?:[^"\\]|\\.)*"\s*:\s*-?\d+(?:\.\d*)?(?:[eE][+-]?\d*)?\s*$/, "")
        .replace(/,\s*-?\d+(?:\.\d*)?(?:[eE][+-]?\d*)?\s*$/, "");

    /* v3.1.1 K10: only an ORPHANED KEY is dropped — a string in key
       position of an object (after "{" or ","). A complete value
       ("Mood":"happy") or array item (["brave","tired") is data. */
    candidate = candidate.replace(/:\s*$/, "");
    if (stack[stack.length - 1] === "{") {
        candidate = candidate.replace(/([{,]\s*)"(?:[^"\\]|\\.)*"\s*$/, "$1");
    }
    candidate = candidate.replace(/,\s*$/, "");

    if (info && (inString || candidate.trim() !== before.trim())) info.dropped = true;

    while (stack.length) {
        candidate += stack.pop() === "{" ? "}" : "]";
    }

    return candidate;
}

export function repairTruncatedJson(rawBody, maxTrim = 400) {
    const body = stripJsonFences(rawBody);

    if (!body) return null;

    const limit = Math.min(maxTrim, body.length);

    for (let trim = 0; trim <= limit; trim++) {
        const slice = trim ? body.slice(0, body.length - trim) : body;
        const info = { dropped: false };
        const candidate = closeOpenJson(slice, info);

        if (candidate === null) continue;

        try {
            const parsed = JSON.parse(candidate);

            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                return { payload: parsed, trimmed: trim > 0 || info.dropped, repaired: candidate !== slice };
            }
        } catch {
            /* keep trimming toward the last well-formed prefix */
        }
    }

    return null;
}

export function scanEmbeddedJsonRoot(text) {
    /* Scan candidate starts from the END backwards: the first candidate
       that parses as a complete JSON object is the embedded root block
       (skips inner braces of nested objects). */
    let start = text.lastIndexOf("{");

    while (start >= 0) {
        let parsed;
        try {
            parsed = JSON.parse(text.slice(start).trimEnd());
        } catch {
            parsed = null;
        }

        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            return { root: parsed, start };
        }

        /* Guard: at index 0 a naive `lastIndexOf("{", -1)` clamps back to 0
           (the text STARTS with "{") and the loop never terminates — a
           synchronous infinite loop that froze the whole tab on Save with
           malformed pure-JSON custom text (v2.0.6). Stop after 0. */
        start = start > 0 ? text.lastIndexOf("{", start - 1) : -1;
    }

    return null;
}
