import Link from "next/link";
import { CARD_ART } from "../cases/cards";
import type { Project } from "../lib/projects";

export const ProjectCard = ({ project }: { project: Project }) => (
    <Link href={`/projects/${project.slug}`} className="case-tile" data-case={project.slug}>
        <div className="case-tile-art" aria-hidden="true">{CARD_ART[project.slug]}</div>
        <div className="case-tile-text"><h3>{project.title}</h3><p>{project.summary}</p>{(project.status || project.private) && <small>{[project.status, project.private && "Private repository"].filter(Boolean).join(" / ")}</small>}</div>
    </Link>
);
