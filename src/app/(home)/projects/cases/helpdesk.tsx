"use client";

import { useMemo, useState } from "react";

// The main rules from the project's RegexAnonymizer.kt, in the same order.
const RULES: [RegExp, string][] = [
    [/eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g, "[TOKEN]"],
    [/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [TOKEN]"],
    [/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|glpat-[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})/g, "[TOKEN]"],
    [/\b(api[_-]?key|access[_-]?token|auth[_-]?token|token|secret|password|passwd|pwd)("?\s*[=:]\s*"?)[^\s"',;&]+/gi, "$1$2[REDACTED]"],
    [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]"],
    [/\b[a-fA-F0-9]{32,}\b/g, "[TOKEN]"],
    [/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g, "[IP]"],
    [/(\/Users\/|\/home\/)[^/\s"']+/gi, "$1[USER]"],
];
const EXAMPLE = `Saving a photo crashes the app for maria@example.com
request from 203.0.113.42, password=hunter2
at /Users/maria/app/PhotoStore.kt:88`;
const TARGETS = ["GitHub issue", "GitLab issue", "HTTP request"];

export const HelpdeskDemo = () => {
    const [text, setText] = useState(EXAMPLE);
    const [targets, setTargets] = useState([TARGETS[0]]);
    const parts = useMemo(() => RULES.reduce((acc, [pattern, replacement]) => acc.replace(pattern, replacement), text).split(/(\[(?:TOKEN|REDACTED|EMAIL|IP|USER)\])/), [text]);
    const removed = parts.filter((_, i) => i % 2).length;
    return <div className="hd-demo">
        <label className="hd-panel"><span className="hd-label"><i className="hd-dot" data-tone="red" />Incoming report</span>
            <textarea value={text} onChange={(event) => setText(event.target.value)} rows={5} spellCheck={false} maxLength={600} /></label>
        <div className="hd-wire" aria-hidden="true"><span /></div>
        <div className="hd-panel"><span className="hd-label"><i className="hd-dot" data-tone="green" />Anonymised summary<b aria-live="polite">{removed} removed</b></span>
            <p className="hd-output">{parts.map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part)}</p>
            <div className="hd-targets" role="group" aria-label="Pipeline steps">{TARGETS.map((target) => <button type="button" key={target} aria-pressed={targets.includes(target)} onClick={() => setTargets((now) => now.includes(target) ? now.filter((item) => item !== target) : [...now, target])}>{target}</button>)}</div>
            <p className="hd-status">{targets.length ? `Would go to: ${targets.join(", ")}` : "No steps selected. The report stays on the board."}</p></div>
        <p className="case-hint">Edit the report. The rules are ported from the project; nothing is sent anywhere.</p>
    </div>;
};
