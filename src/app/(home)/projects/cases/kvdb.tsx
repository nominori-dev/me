"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

type Value = { type: string; value: string; expires?: number };
type Op = { op: "put" | "delete"; key: string; value?: Value };
type Frame = { id: number; crc: string; ops: Op[]; torn?: boolean };
type Line = { kind: "in" | "out" | "err" | "sys"; text: string };
type Db = { memory: Record<string, Value>; snapshot: Record<string, Value>; log: Frame[]; pending: Op[] | null; next: number };

const HELP = "put <key> <type>:<literal> [ttl <seconds>]\nget <key>\ndelete <key>\nupdate <key> <type>:<literal>\nbegin\ncommit\nrollback\nhelp";
const SAMPLES = ["put user_1 str:\"hello world\"", "get user_1", "begin", "put account_a int:90", "put account_b int:110", "commit"];

const crc32 = (text: string) => {
    let crc = -1;
    for (const byte of new TextEncoder().encode(text)) {
        crc ^= byte;
        for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return ((crc ^ -1) >>> 0).toString(16).padStart(8, "0");
};
const apply = (data: Record<string, Value>, ops: Op[]) => {
    const next = { ...data };
    for (const { op, key, value } of ops) { if (op === "put" && value) next[key] = value; else delete next[key]; }
    return next;
};
const parseValue = (raw = ""): Value => {
    const [, type, value] = /^(str|int|long|double|bool):([\s\S]*)$/.exec(raw) ?? [];
    const valid = { str: /^[\s\S]*$/, int: /^-?\d+$/, long: /^-?\d+$/, double: /^-?\d+(\.\d+)?$/, bool: /^(true|false)$/ }[type];
    if (!type || !valid?.test(value)) throw new Error("Value must look like str:text, int:42, double:1.5 or bool:true");
    return { type, value };
};

const EMPTY: Db = { memory: {}, snapshot: {}, log: [], pending: null, next: 1 };

const run = (db: Db, line: string): { db: Db; out: string } => {
    const tokens = (line.match(/(?:[^\s"]|"[^"]*")+/g) ?? []).map((token) => token.replace(/"/g, ""));
    const [name = "", key = "", raw, ttlWord, ttl] = tokens;
    const arity = (count: number, usage: string) => { if (tokens.length !== count) throw new Error(`Usage: ${usage}`); };
    const view = apply(db.memory, db.pending ?? []);
    const live = (entry?: Value) => entry && (!entry.expires || entry.expires > Date.now()) ? entry : undefined;
    const write = (op: Op): Db => {
        if (!/^[A-Za-z0-9._-]+$/.test(op.key)) throw new Error(`invalid key '${op.key}'. Key must match [A-Za-z0-9._-]+`);
        if (db.pending) return { ...db, pending: [...db.pending, op] };
        return append(db, [op]);
    };
    switch (name.toLowerCase()) {
        case "put": {
            if (tokens.length !== 3 && !(tokens.length === 5 && ttlWord.toLowerCase() === "ttl" && /^\d+$/.test(ttl))) throw new Error("Usage: put <key> <value> [ttl <seconds>]");
            return { db: write({ op: "put", key, value: { ...parseValue(raw), ...(ttl ? { expires: Date.now() + Number(ttl) * 1000 } : {}) } }), out: "OK" };
        }
        case "update": arity(3, "update <key> <value>"); if (!live(view[key])) throw new Error(`Not found: ${key}`); return { db: write({ op: "put", key, value: parseValue(raw) }), out: "OK" };
        case "get": { arity(2, "get <key>"); const found = live(view[key]); if (!found) throw new Error(`Not found: ${key}`); return { db, out: `${found.type}:${found.value}` }; }
        case "delete": arity(2, "delete <key>"); if (!live(view[key])) throw new Error(`Not found: ${key}`); return { db: write({ op: "delete", key }), out: `Deleted ${key}` };
        case "begin": arity(1, "begin"); if (db.pending) throw new Error("A transaction is already active"); return { db: { ...db, pending: [] }, out: "OK" };
        case "commit": arity(1, "commit"); if (!db.pending) throw new Error("No active transaction"); return { db: db.pending.length ? append(db, db.pending) : { ...db, pending: null }, out: "OK" };
        case "rollback": arity(1, "rollback"); if (!db.pending) throw new Error("No active transaction"); return { db: { ...db, pending: null }, out: "OK" };
        case "help": return { db, out: HELP };
        default: throw new Error(`Unknown command: ${name}`);
    }
};
const append = (db: Db, ops: Op[]): Db => ({ ...db, pending: null, memory: apply(db.memory, ops), next: db.next + 1, log: [...db.log, { id: db.next, ops, crc: crc32(JSON.stringify(ops)) }] });

export const KvdbDemo = () => {
    const [db, setDb] = useState<Db>(EMPTY);
    const [lines, setLines] = useState<Line[]>([{ kind: "sys", text: "A simulation of kvdb-light in your browser. Type help, or use the buttons." }]);
    const [input, setInput] = useState("");
    const [sample, setSample] = useState(0);
    const screen = useRef<HTMLDivElement>(null);
    useEffect(() => { if (screen.current) screen.current.scrollTop = screen.current.scrollHeight; }, [lines]);
    const print = (...more: Line[]) => setLines((now) => [...now, ...more].slice(-60));

    const execute = (line: string) => {
        if (!line.trim()) return;
        try { const result = run(db, line.trim()); setDb(result.db); print({ kind: "in", text: line }, { kind: "out", text: result.out }); }
        catch (error) { print({ kind: "in", text: line }, { kind: "err", text: (error as Error).message }); }
    };
    const submit = (event: FormEvent) => { event.preventDefault(); execute(input); setInput(""); };
    const checkpoint = () => {
        if (db.pending) return print({ kind: "err", text: "Finish the transaction before a checkpoint." });
        setDb({ ...db, snapshot: db.memory, log: [] });
        print({ kind: "sys", text: `Checkpoint: ${Object.keys(db.memory).length} keys in the snapshot, log restarted.` });
    };
    const crash = () => {
        if (db.log.at(-1)?.torn) return;
        setDb({ ...db, memory: {}, pending: null, next: db.next + 1, log: [...db.log, { id: db.next, ops: [], crc: "????????", torn: true }] });
        print({ kind: "err", text: "Power lost in the middle of a write. Memory is gone." });
    };
    const recover = () => {
        const good = db.log.filter((frame) => !frame.torn);
        setDb({ ...db, log: good, memory: good.reduce((data, frame) => apply(data, frame.ops), db.snapshot) });
        print({ kind: "sys", text: `Recovered: replayed ${good.length} ${good.length === 1 ? "frame" : "frames"}, cut off 1 incomplete frame.` });
    };
    const down = Boolean(db.log.at(-1)?.torn);

    return <div className="kv-demo">
        <div className="kv-console">
            <div className="kv-screen" ref={screen} role="log" aria-label="Console output" tabIndex={0}>{lines.map((line, i) => <pre key={i} data-kind={line.kind}>{line.text}</pre>)}</div>
            <form onSubmit={submit}><label htmlFor="kv-input">kvdb{db.pending ? "*" : ""}&gt;</label><input id="kv-input" value={input} onChange={(event) => setInput(event.target.value)} disabled={down} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder={down ? "database is down" : SAMPLES[sample]} /></form>
        </div>
        <div className="kv-actions">
            <button type="button" disabled={down} onClick={() => { execute(SAMPLES[sample]); setSample((sample + 1) % SAMPLES.length); }}>Run <code>{SAMPLES[sample].split(" ").slice(0, 2).join(" ")}</code></button>
            <button type="button" disabled={down} onClick={checkpoint}>Checkpoint</button>
            {down ? <button type="button" className="kv-recover" onClick={recover}>Restart and recover</button> : <button type="button" className="kv-crash" onClick={crash}>Pull the plug</button>}
        </div>
        <div className="kv-disk">
            <div><span>memory</span><b>{Object.keys(db.memory).length} keys</b></div>
            <div><span>kvdb.db</span><b>{Object.keys(db.snapshot).length} keys</b></div>
            <div className="kv-log"><span>kvdb.db-wal</span><ol>{db.log.length === 0 ? <li className="kv-empty">empty log</li> : db.log.slice(-8).map((frame) => <li key={frame.id} data-torn={frame.torn}><b>#{frame.id}</b><span>{frame.torn ? "torn" : `${frame.ops.length} ${frame.ops.length === 1 ? "op" : "ops"}`}</span><code>{frame.crc}</code></li>)}</ol></div>
        </div>
    </div>;
};
