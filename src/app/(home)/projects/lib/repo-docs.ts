import "server-only";

import type { Project } from "./projects";

const REVALIDATE_SECONDS = 3600;

export type RepoDoc = { id: string; title: string; path: string; source: string; url: string };

export const docId = (path: string) => `doc-${path.toLowerCase().replace(/\.md$/, "").replace(/[^a-z0-9]+/g, "-")}`;

const repoName = (repo: string) => new URL(repo).pathname.replace(/^\/|\/$/g, "");
export const rawUrl = (repo: string, path: string) => `https://raw.githubusercontent.com/${repoName(repo)}/HEAD/${path}`;
export const blobUrl = (repo: string, path: string) => `${repo}/blob/HEAD/${path}`;

const fetchSource = async (url: string): Promise<string | null> => {
    try {
        const response = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS }, signal: AbortSignal.timeout(10_000) });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`${url} answered ${response.status}`);
        return await response.text();
    } catch (error) {
        // On a live site, throwing keeps the last good page. A build should not fail because GitHub is down.
        if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") throw error;
        console.warn(`Skipping repository document: ${String(error)}`);
        return null;
    }
};

/** The README and any listed Markdown files, read from the default branch of the project's repository. */
export const getRepoDocs = async (project: Project): Promise<RepoDoc[]> => {
    const { repo } = project;
    if (!repo || project.private) return [];
    const files = [{ title: "README", path: "README.md" }, ...project.docs.filter((doc) => "path" in doc)];
    const docs = await Promise.all(files.map(async ({ title, path }) => {
        const source = await fetchSource(rawUrl(repo, path));
        return source ? { id: docId(path), title, path, source, url: blobUrl(repo, path) } : null;
    }));
    return docs.filter((doc) => doc !== null);
};
