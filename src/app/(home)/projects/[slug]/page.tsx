import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HeroDemo } from "../cases/hero-demo";
import { DocTabs } from "../components/doc-tabs";
import { Mdx } from "../components/mdx";
import { RepoMarkdown } from "../components/repo-markdown";
import { getAllProjects, getProjectBySlug } from "../lib/projects";
import { getRepoDocs } from "../lib/repo-docs";

type Params = { slug: string };

export const generateStaticParams = async (): Promise<Params[]> => {
    const projects = await getAllProjects();
    return projects.map((p) => ({ slug: p.slug }));
};

export const generateMetadata = async ({
    params,
}: {
    params: Promise<Params>;
}): Promise<Metadata> => {
    const { slug } = await params;
    const project = await getProjectBySlug(slug);
    if (!project) return {};

    const url = `/projects/${project.slug}`;
    return {
        title: `${project.title} | nominori-dev`,
        description: project.summary,
        alternates: { canonical: url },
        openGraph: {
            title: project.title,
            description: project.summary,
            url,
            type: "article",
            publishedTime: project.publishedAt.toISOString(),
            ...(project.cover ? { images: [{ url: project.cover }] } : {}),
        },
    };
};

export default async function ProjectPage({
    params,
}: {
    params: Promise<Params>;
}) {
    const { slug } = await params;
    const project = await getProjectBySlug(slug);
    if (!project) notFound();

    const sections = project.content.split(/^(?=## )/m).filter((part) => part.trim());
    const docs = await getRepoDocs(project);
    const links = project.docs.filter((doc) => "url" in doc);
    const { repo } = project;
    return (
        <main id="main-content" className="case-page" data-case={project.slug}>
            <article>
                <header className="case-hero"><div className="case-hero-inner">
                    <div className="case-head">
                        <Link href="/projects" className="case-back">← All projects</Link>
                        <h1>{project.title}</h1>
                        <p className="case-intro">{project.summary}</p>
                        <div className="case-links">
                            {repo && <a href={repo} target="_blank" rel="noopener noreferrer">Repository ↗</a>}
                            {project.url && <a href={project.url} target="_blank" rel="noopener noreferrer">Documentation ↗</a>}
                            {docs.length > 0 && <a href="#docs">Read the README ↓</a>}
                            {project.private && <span>Private repository</span>}
                            {project.status && <span>{project.status}</span>}
                        </div>
                        <p className="case-tech">{project.tech.join(", ")}</p>
                    </div>
                    <div className="case-demo"><HeroDemo project={project} /></div>
                </div></header>
                <div className="case-sections">{sections.map((section) => <section key={section.slice(0, 60)} className="mdx-content"><Mdx source={section} /></section>)}</div>
                {(docs.length > 0 || links.length > 0) && <section id="docs" className="case-docs" aria-labelledby="docs-title">
                    <h2 id="docs-title">Documentation</h2>
                    {links.length > 0 && <ul className="case-doc-links">{links.map(({ title, url }) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{title}<span aria-hidden="true">↗</span></a></li>)}</ul>}
                    {repo && docs.length > 0 && <DocTabs tabs={docs.map((doc) => ({ id: doc.id, title: doc.title, path: doc.path, url: doc.url, content: <RepoMarkdown doc={doc} repo={repo} shown={docs.map(({ path }) => path)} /> }))} />}
                </section>}
            </article>
        </main>
    );
}
