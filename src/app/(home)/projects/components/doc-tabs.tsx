"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";

type Tab = { id: string; title: string; path: string; url: string; content: ReactNode };

export const DocTabs = ({ tabs }: { tabs: Tab[] }) => {
    const [active, setActive] = useState(tabs[0].id);

    // Links between documents, and shared links to a heading, open the tab they point into.
    useEffect(() => {
        const follow = () => {
            const hash = decodeURIComponent(window.location.hash.slice(1));
            const tab = tabs.filter(({ id }) => hash === id || hash.startsWith(`${id}-`)).sort((a, b) => b.id.length - a.id.length)[0];
            if (!tab) return;
            setActive(tab.id);
            requestAnimationFrame(() => (document.getElementById(hash) ?? document.getElementById("docs"))?.scrollIntoView());
        };
        follow();
        window.addEventListener("hashchange", follow);
        return () => window.removeEventListener("hashchange", follow);
    }, [tabs]);

    const onKeyDown = (event: KeyboardEvent) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        const next = tabs[(tabs.findIndex(({ id }) => id === active) + step + tabs.length) % tabs.length];
        setActive(next.id);
        document.getElementById(`tab-${next.id}`)?.focus();
    };

    return <div className="doc-reader">
        <div className="doc-tabs" role="tablist" aria-label="Repository documents" onKeyDown={onKeyDown}>
            {tabs.map(({ id, title }) => <button key={id} id={`tab-${id}`} type="button" role="tab" aria-selected={id === active} aria-controls={id} tabIndex={id === active ? 0 : -1} onClick={() => setActive(id)}>{title}</button>)}
        </div>
        {tabs.map(({ id, path, url, content }) => <div key={id} id={id} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={id !== active} className="doc-panel">
            <div className="doc-path"><span>{path}</span><a href={url} target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a></div>
            {content}
        </div>)}
    </div>;
};
