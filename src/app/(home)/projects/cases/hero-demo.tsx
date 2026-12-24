import type { ReactNode } from "react";
import { Mdx } from "../components/mdx";
import { getAllProjects, type Project } from "../lib/projects";
import { getRepoDocs } from "../lib/repo-docs";
import { WorkshopDemo } from "./3d-workshop";
import { toChunks } from "./bm25";
import { BootForgeDemo } from "./bootforge";
import { Receipt } from "./ecommerce";
import { HelpdeskDemo } from "./helpdesk";
import { KvdbDemo } from "./kvdb";
import { LimoDemo } from "./limo-rent";
import { MarketDemo } from "./multi-vendor";
import { SourceDemo } from "./portfolio-site";
import { SearchDemo } from "./semantic-search";

const SearchOverSite = async () => {
    const projects = await getAllProjects();
    const chunks = await Promise.all(projects.map(async (project) => [
        ...toChunks(project.content, project.title),
        ...(await getRepoDocs(project)).flatMap((doc) => toChunks(doc.source, `${project.title} / ${doc.path}`)),
    ]));
    return <SearchDemo chunks={chunks.flat()} />;
};

/** The part of a case page that only that project has. */
export const HeroDemo = ({ project }: { project: Project }): ReactNode => {
    switch (project.slug) {
        case "helpdesk": return <HelpdeskDemo />;
        case "kvdb-light": return <KvdbDemo />;
        case "semantic-search": return <SearchOverSite />;
        case "limo-rent": return <LimoDemo />;
        case "3d-workshop": return <WorkshopDemo />;
        case "ecommerce": return <Receipt />;
        case "multi-vendor": return <MarketDemo />;
        case "bootforge": return <BootForgeDemo />;
        case "portfolio-site": return <SourceDemo source={project.raw}><h2>{project.title}</h2><p>{project.summary}</p><Mdx source={project.content} /></SourceDemo>;
        default: return null;
    }
};
