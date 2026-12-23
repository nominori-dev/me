"use client";

import { useMemo, useState } from "react";
import { FIELDS, search, type Chunk, type Field } from "./bm25";

const LABELS: Record<Field, string> = { heading: "Headings", code: "Code", body: "Body text" };
const SUGGESTIONS = ["write ahead log", "deploy docker", "anonymised summary", "workers"];

export const SearchDemo = ({ chunks }: { chunks: Chunk[] }) => {
    const [query, setQuery] = useState("write ahead log");
    const [weights, setWeights] = useState<Record<Field, number>>({ heading: 3, code: 1.8, body: 1 });
    const hits = useMemo(() => search(chunks, query, weights).slice(0, 4), [chunks, query, weights]);
    const best = hits[0]?.score ?? 1;
    return <div className="ss-demo">
        <label className="ss-query"><span>Search the documents on this site</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} spellCheck={false} maxLength={80} /></label>
        <div className="ss-suggest">{SUGGESTIONS.map((item) => <button type="button" key={item} onClick={() => setQuery(item)}>{item}</button>)}</div>
        <ol className="ss-hits" aria-live="polite">
            {hits.length === 0 && <li className="ss-none">Nothing matches. Try another word.</li>}
            {hits.map(({ chunk, score, terms }) => <li key={chunk.id}>
                <div className="ss-hit-head"><b>{chunk.heading}</b><span>{score.toFixed(2)}</span></div>
                <i style={{ width: `${Math.round(score / best * 100)}%` }} />
                <p>{snippet(chunk, terms).map((part, i) => terms.includes(part.toLowerCase()) ? <mark key={i}>{part}</mark> : part)}</p>
                <small>{chunk.source}</small>
            </li>)}
        </ol>
        <fieldset className="ss-weights"><legend>Field weights</legend>{FIELDS.map((field) => <label key={field}><span>{LABELS[field]}</span><input type="range" min="0" max="5" step="0.1" value={weights[field]} onChange={(event) => setWeights({ ...weights, [field]: Number(event.target.value) })} /><output>{weights[field].toFixed(1)}</output></label>)}</fieldset>
        <p className="case-hint">Same scoring formula and default weights as the project, over {chunks.length} sections.</p>
    </div>;
};

const snippet = (chunk: Chunk, terms: string[]) => {
    const text = (chunk.body || chunk.code).replace(/\s+/g, " ").trim();
    const at = Math.max(0, Math.min(...terms.map((term) => text.toLowerCase().indexOf(term)).filter((index) => index >= 0), text.length) - 50);
    const start = at >= text.length - 51 ? 0 : at;
    return `${start ? "…" : ""}${text.slice(start, start + 150)}${text.length > start + 150 ? "…" : ""}`.split(/([A-Za-z0-9_]+)/);
};
