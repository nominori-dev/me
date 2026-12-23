"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { createNoise3D } from "simplex-noise";

const RAMP = " .·:-~=+*x#%@";
const FRAME_MS = 1000 / 30;
const MAX_RIPPLES = 14;

type Ripple = { x: number; y: number; born: number; power: number };

// A fixed seed keeps the moon's surface the same on every visit.
const seeded = (seed: number) => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
};
const hash = (x: number, y: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
};
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
};

/** A night sea drawn in text. "scene" has a moon and sky; "sea" is only water. */
export function AsciiSea({ variant = "scene" }: { variant?: "scene" | "sea" }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const reduced = useReducedMotion();

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const noise = createNoise3D(seeded(41));
        const ripples: Ripple[] = [];
        const pointer = { x: -9999, y: -9999, lastX: 0, lastY: 0, heat: 0 };
        let width = 0, height = 0, dpr = 1, cell = 10, line = 16;
        let atlas: HTMLCanvasElement | undefined;
        let frame = 0, last = 0, cost = 0, visible = false;
        const began = performance.now();

        // Glyphs are drawn once per color, then stamped, which is much cheaper than fillText.
        const buildAtlas = () => {
            const style = getComputedStyle(document.documentElement);
            const tones = [style.getPropertyValue("--foreground"), style.getPropertyValue("--portfolio-accent")];
            atlas = document.createElement("canvas");
            atlas.width = Math.ceil(cell * dpr) * RAMP.length;
            atlas.height = Math.ceil(line * dpr) * tones.length;
            const a = atlas.getContext("2d");
            if (!a) return;
            a.font = `500 ${line * .84 * dpr}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
            a.textAlign = "center";
            a.textBaseline = "middle";
            tones.forEach((tone, row) => {
                a.fillStyle = tone.trim();
                for (let i = 0; i < RAMP.length; i++) a.fillText(RAMP[i], (i + .5) * Math.ceil(cell * dpr), (row + .5) * Math.ceil(line * dpr));
            });
        };

        const draw = (now: number) => {
            if (!atlas || !width) return;
            const t = reduced ? 14 : (now - began) / 1000 + 14;
            const reveal = reduced ? 1 : smooth(0, 1.8, (now - began) / 1000);
            const scene = variant === "scene";
            const narrow = width < 768;
            const horizon = scene ? height * (narrow ? .74 : .66) : 0;
            const moonX = width * (narrow ? .78 : .73);
            const moonY = height * (narrow ? .13 : .36);
            const radius = Math.min(width * (narrow ? .2 : .17), height * .29);
            const gw = Math.ceil(cell * dpr), gh = Math.ceil(line * dpr);
            pointer.heat *= .95;
            while (ripples.length && now - ripples[0].born > 3600) ripples.shift();

            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (let y = line / 2; y < height + line; y += line) for (let x = cell / 2; x < width + cell; x += cell) {
                let value = 0, accent = false;
                if (y < horizon) {
                    const dx = (x - moonX) / radius, dy = (y - moonY) / radius;
                    const d = Math.hypot(dx, dy);
                    if (d < 1) {
                        // Light the sphere from the upper left and turn its surface slowly.
                        const dz = Math.sqrt(1 - d * d);
                        const turn = t * .05, c = Math.cos(turn), s = Math.sin(turn);
                        const sx = dx * c + dz * s, sz = dz * c - dx * s;
                        const crater = noise(sx * 1.7, dy * 1.7, sz * 1.7) * .6 + noise(sx * 4, dy * 4, sz * 4) * .25;
                        const light = clamp(-dx * .55 - dy * .5 + dz * .66);
                        value = (.3 + light * .74) * (.84 + crater * .4);
                        accent = light < .3;
                    } else {
                        const cloud = noise(x * .0022 - t * .018, y * .009, t * .025) + noise(x * .007 - t * .03, y * .024, 4 + t * .03) * .45;
                        const halo = Math.exp((1 - d) * 2.4);
                        value = smooth(.15, 1.25, cloud) * .34 * smooth(1, 1.5, d) + halo * .13;
                        accent = halo > .2;
                        const star = hash(Math.round(x / cell), Math.round(y / line));
                        if (star > .991) { value = Math.max(value, .28 + .5 * (.5 + .5 * Math.sin(t * (.7 + star % .01 * 90) + star * 900))); accent = star > .997; }
                    }
                    value *= .35 + .65 * smooth(0, height * .16, y);
                    const near = Math.hypot(x - pointer.x, y - pointer.y);
                    if (near < 130) value += (1 - near / 130) * .34 * pointer.heat * (.6 + .4 * Math.sin(near * .09 - t * 7));
                } else {
                    // Rows closer to the viewer cover less distance, which gives the water perspective.
                    const p = (y - horizon) / (height - horizon);
                    const z = 1 / (p + .09);
                    const wx = (x - width / 2) * z * .0032;
                    const bend = noise(wx * .7, z * .55, t * .13);
                    const swell = Math.sin(z * 4.6 + t * 1.15 + bend * 2.7) * .6 + Math.sin(wx * 2.1 + z * 2.2 - t * .8 + bend * 2) * .4;
                    value = .19 + swell * .23 + bend * .07;
                    const spread = radius * (.34 + p * 1.1);
                    const glint = clamp(1 - Math.abs(x - moonX + bend * 46 * (p + .3)) / spread);
                    if (glint > 0 && swell > -.35) { value += glint * (.4 + swell * .42); accent = glint > .22; }
                    for (const ripple of ripples) {
                        const age = (now - ripple.born) / 1000;
                        const away = Math.hypot(x - ripple.x, (y - ripple.y) * 2.3) - age * 120;
                        if (Math.abs(away) < 46) value += Math.cos(away * .068) * Math.exp(-age * 1.25) * ripple.power * .62;
                    }
                    if (scene && y - horizon < line) value = Math.max(value, .34);
                    value *= scene ? .7 + .3 * smooth(0, .12, p) : smooth(0, .55, p);
                }
                value = clamp(value) * smooth(0, .35, reveal * 1.35 - Math.abs(y - horizon) / height);
                const glyph = Math.min(RAMP.length - 1, Math.floor(value * RAMP.length));
                if (glyph < 1) continue;
                ctx.globalAlpha = .22 + value * .78;
                ctx.drawImage(atlas, glyph * gw, accent ? gh : 0, gw, gh, Math.round((x - cell / 2) * dpr), Math.round((y - line / 2) * dpr), gw, gh);
            }
        };

        const loop = (now: number) => {
            frame = requestAnimationFrame(loop);
            // Slow devices get fewer frames, so drawing never takes most of the main thread.
            if (now - last < Math.max(FRAME_MS - 2, cost * 3)) return;
            last = now;
            const start = performance.now();
            draw(now);
            cost = cost * .9 + (performance.now() - start) * .1;
        };
        const sync = () => {
            cancelAnimationFrame(frame);
            if (reduced) draw(performance.now());
            else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
        };
        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            width = rect.width; height = rect.height;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            // Larger cells on wide screens keep the work per frame roughly constant.
            cell = width < 768 ? 8 : Math.max(8, width / 185);
            line = cell * 1.5;
            canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
            buildAtlas();
            draw(performance.now());
        };
        const move = (event: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top;
            if (pointer.y < 0 || pointer.y > rect.height) return;
            pointer.heat = 1;
            const horizon = variant === "scene" ? height * (width < 768 ? .74 : .66) : 0;
            if (pointer.y < horizon || Math.hypot(pointer.x - pointer.lastX, pointer.y - pointer.lastY) < 42) return;
            pointer.lastX = pointer.x; pointer.lastY = pointer.y;
            ripples.push({ x: pointer.x, y: pointer.y, born: performance.now(), power: event.type === "pointerdown" ? 1.5 : .8 });
            if (ripples.length > MAX_RIPPLES) ripples.shift();
        };

        const sizes = new ResizeObserver(resize);
        sizes.observe(canvas);
        const views = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
        views.observe(canvas);
        const theme = new MutationObserver(() => { buildAtlas(); draw(performance.now()); });
        theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
        document.addEventListener("visibilitychange", sync);
        if (!reduced) {
            window.addEventListener("pointermove", move, { passive: true });
            window.addEventListener("pointerdown", move, { passive: true });
        }
        return () => {
            cancelAnimationFrame(frame);
            sizes.disconnect(); views.disconnect(); theme.disconnect();
            document.removeEventListener("visibilitychange", sync);
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerdown", move);
        };
    }, [variant, reduced]);

    return <canvas ref={canvasRef} className={`ascii-sea ascii-sea-${variant}`} aria-hidden="true" />;
}
