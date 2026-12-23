export const FIELDS = ["heading", "code", "body"] as const;
export type Field = (typeof FIELDS)[number];
export type Chunk = { id: string; source: string } & Record<Field, string>;

// Values and formula from the project's bm25.py.
const K1 = 1.5;
const B: Record<Field, number> = { heading: 0.5, code: 0.4, body: 0.75 };

const tokenize = (text: string) => (text.match(/[A-Za-z0-9_]+/g) ?? []).flatMap((raw) => {
    const parts = raw.split("_").flatMap((part) => part.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(" "));
    return [...new Set([raw, ...parts].map((part) => part.toLowerCase()).filter((part) => part.replace(/_/g, "")))];
});

const buildIndex = (chunks: Chunk[]) => {
    const docs = chunks.map((chunk) => Object.fromEntries(FIELDS.map((field) => {
        const tokens = tokenize(chunk[field]);
        const counts = new Map<string, number>();
        for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
        return [field, { counts, length: tokens.length }];
    })) as Record<Field, { counts: Map<string, number>; length: number }>);
    const average = Object.fromEntries(FIELDS.map((field) => [field, docs.reduce((sum, doc) => sum + doc[field].length, 0) / (docs.length || 1)])) as Record<Field, number>;
    return { docs, average };
};
const indexes = new WeakMap<Chunk[], ReturnType<typeof buildIndex>>();

export const search = (chunks: Chunk[], query: string, weights: Record<Field, number>) => {
    const index = indexes.get(chunks) ?? buildIndex(chunks);
    indexes.set(chunks, index);
    const { docs, average } = index;
    const terms = [...new Set(tokenize(query))];
    const idf = new Map(terms.map((term) => {
        const count = docs.filter((doc) => FIELDS.some((field) => doc[field].counts.has(term))).length;
        return [term, count ? Math.log(1 + (docs.length - count + 0.5) / (count + 0.5)) : 0];
    }));
    return chunks.map((chunk, i) => {
        const matched: string[] = [];
        let score = 0;
        for (const term of terms) {
            let tf = 0;
            for (const field of FIELDS) {
                const count = docs[i][field].counts.get(term) ?? 0;
                if (count && average[field]) tf += weights[field] * count / (1 - B[field] + B[field] * docs[i][field].length / average[field]);
            }
            if (tf > 0) { matched.push(term); score += (idf.get(term) ?? 0) * tf * (K1 + 1) / (tf + K1); }
        }
        return { chunk, score, terms: matched };
    }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score);
};

/** Split Markdown at its headings and separate code from prose. */
export const toChunks = (markdown: string, source: string): Chunk[] => {
    const chunks: Chunk[] = [];
    let heading = source, lines: string[] = [], code: string[] = [], fenced = false;
    const flush = () => {
        const body = lines.join("\n").replace(/<[^>]+>/g, " ").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`|>]|:?-{3,}:?/g, " ").trim();
        if (body || code.length) chunks.push({ id: `${source}-${chunks.length}`, source, heading, body, code: code.join("\n") });
        lines = []; code = [];
    };
    for (const line of markdown.split("\n")) {
        if (/^\s*```/.test(line)) { fenced = !fenced; continue; }
        const title = fenced ? null : /^#{1,6}\s+(.+)/.exec(line);
        if (title) { flush(); heading = title[1].replace(/[*`]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"); }
        else (fenced ? code : lines).push(line);
    }
    flush();
    return chunks;
};
