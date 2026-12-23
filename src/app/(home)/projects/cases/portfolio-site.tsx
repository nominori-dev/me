"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

export const SourceDemo = ({ source, children }: { source: string; children: ReactNode }) => {
    const [split, setSplit] = useState(50);
    return <div className="ps-demo" style={{ "--split": `${split}%` } as CSSProperties}>
        <div className="ps-bar"><span>content/projects/portfolio-site.mdx</span><span>this page</span></div>
        <div className="ps-stage">
            <div className="ps-page">{children}</div>
            <pre className="ps-source" tabIndex={0} aria-label="Source of this page">{source}</pre>
            <i className="ps-handle" aria-hidden="true" />
            <input type="range" min="0" max="100" value={split} onChange={(event) => setSplit(Number(event.target.value))} aria-label="Show more source or more of the finished page" />
        </div>
    </div>;
};
