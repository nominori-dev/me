"use client";

import { useEffect, useState } from "react";

type Disk = { id: string; name: string; size: number; bus: string; internal?: boolean; virtual?: boolean; startup?: boolean };

const GB = 1e9;
const DISKS: Disk[] = [
    { id: "disk0", name: "Macintosh HD", size: 500 * GB, bus: "Apple Fabric", internal: true, startup: true },
    { id: "disk4", name: "Backup SSD", size: 1000 * GB, bus: "PCI-Express" },
    { id: "disk5", name: "Mounted disk image", size: 6 * GB, bus: "Disk Image", virtual: true },
    { id: "disk6", name: "Very old stick", size: 2 * GB, bus: "USB" },
    { id: "disk7", name: "STORE N GO", size: 7.75 * GB, bus: "USB" },
    { id: "disk8", name: "SD card reader", size: 63.9 * GB, bus: "USB" },
];

// The main rules from the project's DiskSafetyPolicy.swift, in the same order.
const reject = (disk: Disk): string | null => {
    if (disk.internal) return "internal disk";
    if (disk.virtual) return "not a physical drive";
    if (!["USB", "Secure Digital"].includes(disk.bus)) return "not USB or SD";
    if (disk.startup) return "startup disk";
    if (disk.size < 4 * GB || disk.size > 2000 * GB) return "not 4 GB to 2 TB";
    return null;
};

// Limits from WindowsMedia.swift and Flasher.swift. wimlib counts part sizes in MiB.
const FAT32_MAX = 4_294_967_295;
const PART = 3800 * 1024 ** 2;
const SETUP_FILES = 1.2 * GB;
const gb = (bytes: number) => bytes >= 1000 * GB ? `${bytes / GB / 1000} TB` : `${(bytes / GB).toFixed(bytes < 10 * GB ? 1 : 0)} GB`;

const wimParts = (wim: number) => {
    if (wim <= FAT32_MAX) return [{ name: "install.wim", size: wim }];
    return Array.from({ length: Math.ceil(wim / PART) }, (_, i) => ({ name: `install${i ? i + 1 : ""}.swm`, size: Math.min(PART, wim - i * PART) }));
};

type Phase = { text: string; written: number; end?: "done" | "error"; erased?: boolean };

/** Every check that can fail comes before the erase, as in Flasher.swift. */
const phaseAt = (tick: number, disk: Disk, total: number, split: boolean, swapped: boolean): Phase => {
    if (tick < 10) return { text: "Checking image…", written: 0 };
    if (total > disk.size * .95) return { text: `The drive is too small. The image needs ${gb(total)}, but the drive holds ${gb(disk.size)}. Nothing was erased.`, written: 0, end: "error" };
    if (tick < 22) return { text: "Verifying drive…", written: 0 };
    if (swapped) return { text: "The selected drive changed or was disconnected. Nothing was erased. Select the drive again.", written: 0, end: "error" };
    if (tick < 34) return { text: "Erasing drive…", written: 0, erased: true };
    const written = Math.min(1, (tick - 34) / 60);
    if (written < 1) return { text: split && written * total >= SETUP_FILES ? "Splitting install.wim…" : "Copying files…", written, erased: true };
    if (tick < 104) return { text: "Ejecting drive…", written: 1, erased: true };
    return { text: "Your drive is ready. It was ejected and can be removed.", written: 1, end: "done", erased: true };
};

export const BootForgeDemo = () => {
    const [diskId, setDiskId] = useState("disk7");
    const [wim, setWim] = useState(5.6);
    const [swapped, setSwapped] = useState(false);
    const [asking, setAsking] = useState(false);
    const [tick, setTick] = useState<number | null>(null);
    const [stopped, setStopped] = useState<string | null>(null);

    const disk = DISKS.find(({ id }) => id === diskId)!;
    const parts = wimParts(wim * GB);
    const files = [{ name: "setup files", size: SETUP_FILES }, ...parts];
    const total = SETUP_FILES + wim * GB;
    const phase = tick === null ? null : phaseAt(tick, disk, total, parts.length > 1, swapped);
    const running = Boolean(phase && !phase.end);
    const locked = asking || tick !== null;

    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => setTick((now) => now === null ? null : now + 1), 60);
        return () => clearInterval(timer);
    }, [running]);

    const start = () => { setAsking(false); setStopped(null); setTick(0); };
    const stop = () => {
        setStopped(phase?.erased ? "Stopped. The drive is incomplete and must be written again before it can be used." : "Stopped. Nothing was erased.");
        setTick(null);
    };
    const idle = stopped ?? (parts.length > 1 ? `install.wim is over 4 GB, so it becomes ${parts.length} parts.` : "install.wim fits on FAT32 and is copied as it is.");

    return <div className="bf-demo">
        <fieldset className="bf-drives" disabled={locked}><legend>Disks connected to this Mac</legend>
            {DISKS.map((item) => {
                const reason = reject(item);
                return <label key={item.id} data-hidden={reason !== null}>
                    <input type="radio" name="bf-drive" checked={item.id === diskId} disabled={reason !== null} onChange={() => { setDiskId(item.id); setStopped(null); }} />
                    <b>{item.name}</b><span>{gb(item.size)}</span><em>{reason ? `Hidden: ${reason}` : "Listed"}</em>
                </label>;
            })}
        </fieldset>
        <label className="bf-size"><span>Size of install.wim</span><input type="range" min="3" max="9" step="0.1" value={wim} disabled={locked} onChange={(event) => { setWim(Number(event.target.value)); setStopped(null); }} aria-valuetext={`${wim.toFixed(1)} GB`} /><output>{wim.toFixed(1)} GB</output></label>
        <div className="bf-stick" data-end={phase?.end}>
            <div className="bf-body">{files.map((file, i) => {
                const before = files.slice(0, i).reduce((sum, { size }) => sum + size, 0);
                const filled = Math.max(0, Math.min(1, ((phase?.written ?? 0) * total - before) / file.size));
                return <div key={file.name} style={{ flexGrow: file.size / GB }}><i style={{ transform: `scaleX(${filled})` }} /><b>{file.name}</b><span>{gb(file.size)}</span></div>;
            })}</div>
            <div className="bf-plug" aria-hidden="true" />
        </div>
        <p className="bf-status" role="status">{asking ? `Erase “${disk.name}”? All data on it will be permanently erased.` : phase?.text ?? idle}</p>
        <div className="bf-actions">
            <label><input type="checkbox" checked={swapped} disabled={locked} onChange={(event) => setSwapped(event.target.checked)} />Swap the drive after confirming</label>
            {asking ? <><button key="cancel" type="button" autoFocus onClick={() => setAsking(false)}>Cancel</button><button key="erase" type="button" className="bf-main" onClick={start}>Erase and Write</button></>
                : running ? <button key="stop" type="button" autoFocus onClick={stop}>Stop</button>
                : phase ? <button key="again" type="button" autoFocus onClick={() => setTick(null)}>Start over</button>
                : <button key="write" type="button" className="bf-main" onClick={() => setAsking(true)}>Write…</button>}
        </div>
        <p className="case-hint">A simulation with made-up disks. The rules, limits and order of checks come from the project; your own drives are not touched.</p>
    </div>;
};
