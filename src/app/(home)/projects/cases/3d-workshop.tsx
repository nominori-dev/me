"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

type Shape = { points: number[][]; edges: [number, number][] };
const PHI = (1 + Math.sqrt(5)) / 2;

const byDistance = (points: number[][]): Shape => {
    const far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    let shortest = Infinity;
    points.forEach((a, i) => points.slice(i + 1).forEach((b) => { shortest = Math.min(shortest, far(a, b)); }));
    const size = Math.hypot(...points[0]);
    const edges: [number, number][] = [];
    points.forEach((a, i) => points.forEach((b, j) => { if (j > i && far(a, b) < shortest * 1.01) edges.push([i, j]); }));
    return { points: points.map((point) => point.map((v) => v / size)), edges };
};
const signs = [-1, 1];
const SHAPES: Record<string, Shape> = {
    crate: byDistance(signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])))),
    gem: byDistance(signs.flatMap((a) => signs.flatMap((b) => [[0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]]))),
    ring: (() => {
        const points: number[][] = [], edges: [number, number][] = [];
        for (let i = 0; i < 20; i++) for (let j = 0; j < 8; j++) {
            const u = i / 20 * Math.PI * 2, v = j / 8 * Math.PI * 2, r = .7 + .28 * Math.cos(v);
            points.push([r * Math.cos(u), .28 * Math.sin(v), r * Math.sin(u)]);
            edges.push([i * 8 + j, i * 8 + (j + 1) % 8], [i * 8 + j, (i + 1) % 20 * 8 + j]);
        }
        return { points, edges };
    })(),
};
const STEPS = ["CREATED", "PENDING_PAYMENT", "PAID", "COMPLETED"];

export const WorkshopDemo = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const angle = useRef({ x: -.45, y: .6 });
    const drag = useRef<{ x: number; y: number } | null>(null);
    const [shape, setShape] = useState("gem");
    const [step, setStep] = useState(0);
    const reduced = useReducedMotion();
    useEffect(() => {
        const canvas = canvasRef.current, ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        let frame = 0, visible = true;
        const { points, edges } = SHAPES[shape];
        const draw = () => {
            frame = requestAnimationFrame(draw);
            if (!visible) return;
            if (!drag.current && !reduced) angle.current.y += .005;
            const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            const { x, y } = angle.current, size = Math.min(w, h) * .36;
            const flat = points.map(([px, py, pz]) => {
                const rx = px * Math.cos(y) + pz * Math.sin(y), rz = pz * Math.cos(y) - px * Math.sin(y);
                const ry = py * Math.cos(x) - rz * Math.sin(x), depth = rz * Math.cos(x) + py * Math.sin(x);
                const scale = size * 3.4 / (3.4 - depth);
                return [w / 2 + rx * scale, h / 2 + ry * scale, depth];
            });
            ctx.strokeStyle = "#dcecff"; ctx.fillStyle = "#fff"; ctx.lineWidth = 1.4;
            for (const [a, b] of edges) {
                ctx.globalAlpha = .3 + .35 * (1 + (flat[a][2] + flat[b][2]) / 2);
                ctx.beginPath(); ctx.moveTo(flat[a][0], flat[a][1]); ctx.lineTo(flat[b][0], flat[b][1]); ctx.stroke();
            }
            ctx.globalAlpha = 1;
            for (const [px, py] of flat) ctx.fillRect(px - 1.75, py - 1.75, 3.5, 3.5);
        };
        const views = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
        views.observe(canvas);
        frame = requestAnimationFrame(draw);
        return () => { cancelAnimationFrame(frame); views.disconnect(); };
    }, [shape, reduced]);

    return <div className="ws-demo">
        <div className="ws-view">
            <canvas ref={canvasRef} role="img" aria-label={`Wireframe ${shape}. Drag to rotate.`}
                onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY }; }}
                onPointerMove={(event) => { if (!drag.current) return; angle.current.y += (event.clientX - drag.current.x) * .01; angle.current.x += (event.clientY - drag.current.y) * -.01; drag.current = { x: event.clientX, y: event.clientY }; }}
                onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
            <span className="ws-dim">{SHAPES[shape].points.length} vertices / {SHAPES[shape].edges.length} edges</span>
            <div className="ws-shapes" role="group" aria-label="Model">{Object.keys(SHAPES).map((name) => <button type="button" key={name} aria-pressed={name === shape} onClick={() => { setShape(name); setStep(0); }}>{name}</button>)}</div>
        </div>
        <div className="ws-order"><span>Order status</span><ol>{STEPS.map((name, i) => <li key={name} data-done={i <= step} aria-current={i === step ? "step" : undefined}>{name}</li>)}</ol>
            <button type="button" onClick={() => setStep((step + 1) % STEPS.length)}>{["Order this model", "Pay", "Deliver the download", "Start over"][step]}</button></div>
    </div>;
};
