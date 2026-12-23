"use client";

import { useState, type CSSProperties } from "react";

const COLORS = ["#e2583e", "#2f7d62", "#e9a52b", "#3d62a8", "#a8477d", "#5b8c3a", "#d9743a", "#38808c"];

export const Stall = ({ index, open = false }: { index: number; open?: boolean }) => <div className="mv-stall" data-open={open} style={{ "--stall": COLORS[index % COLORS.length] } as CSSProperties}>
    <div className="mv-awning">{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</div>
    <div className="mv-window"><div className="mv-goods">{Array.from({ length: 6 }, (_, i) => <i key={i} data-kind={(i * 7 + index * 5) % 3} />)}</div><div className="mv-shutter" /></div>
</div>;

export const MarketDemo = () => {
    const [stalls, setStalls] = useState<boolean[]>([true, false, true]);
    return <div className="mv-demo">
        <div className="mv-sign">one shared storefront</div>
        <div className="mv-row">{stalls.map((open, i) => <button type="button" key={i} aria-pressed={open} aria-label={`Stall ${i + 1}, ${open ? "open" : "closed"}`} onClick={() => setStalls(stalls.map((state, j) => j === i ? !state : state))}><Stall index={i} open={open} /></button>)}</div>
        <div className="mv-controls"><button type="button" disabled={stalls.length >= 8} onClick={() => setStalls([...stalls, true])}>Add a seller</button><span aria-live="polite">{stalls.length} sellers, {stalls.filter(Boolean).length} open</span></div>
    </div>;
};
