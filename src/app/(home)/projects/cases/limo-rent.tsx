"use client";

import { useState, type CSSProperties } from "react";

export const Limo = ({ windows }: { windows: number }) => {
    const middle = windows * 64;
    const width = 300 + middle;
    return <svg className="limo" viewBox={`0 0 ${width} 120`} style={{ "--limo-width": width } as CSSProperties} aria-hidden="true">
        <path d={`M8 84 V62 Q10 52 30 49 L74 44 L104 16 Q108 12 116 12 H${186 + middle} Q${194 + middle} 12 ${199 + middle} 18 L${226 + middle} 44 L${268 + middle} 50 Q${290 + middle} 54 ${292 + middle} 70 V84 Z`} fill="#15130d" />
        <path d="M84 44 L108 21 H134 V44 Z" fill="#fff3c4" />
        {Array.from({ length: windows }, (_, i) => <rect key={i} x={141 + i * 64} y="21" width="57" height="23" fill="#fff3c4" />)}
        <path d={`M${141 + middle} 21 H${184 + middle} L${210 + middle} 44 H${141 + middle} Z`} fill="#fff3c4" />
        <path d={`M8 62 H${292 + middle}`} stroke="#ffcd2e" strokeWidth="2" />
        <rect x={280 + middle} y="60" width="12" height="8" fill="#fff" /><rect x="8" y="60" width="8" height="8" fill="#d43d2a" />
        {[62, 232 + middle].map((x) => <g key={x} className="limo-wheel" style={{ transformOrigin: `${x}px 86px` }}><circle cx={x} cy="86" r="21" fill="#15130d" /><circle cx={x} cy="86" r="10" fill="#fff3c4" /><path d={`M${x - 10} 86 H${x + 10} M${x} 76 V96`} stroke="#15130d" strokeWidth="3" /></g>)}
    </svg>;
};

export const LimoDemo = () => {
    const [windows, setWindows] = useState(3);
    return <div className="lr-demo">
        <div className="lr-road"><Limo windows={windows} /></div>
        <label className="lr-stretch"><span>Stretch</span><input type="range" min="0" max="12" value={windows} onChange={(event) => setWindows(Number(event.target.value))} aria-valuetext={`${windows} extra windows`} /><output>{windows === 0 ? "just a car" : windows < 5 ? "limousine" : windows < 10 ? "very limousine" : "needs its own postcode"}</output></label>
    </div>;
};
