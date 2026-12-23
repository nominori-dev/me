import { z } from "zod";

export const projectFrontmatterSchema = z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    cover: z.string().optional(),
    tech: z.array(z.string()).default([]),
    repo: z.url().optional(),
    url: z.url().optional(),
    featured: z.boolean().default(false),
    private: z.boolean().default(false),
    status: z.string().optional(),
    /** Pages of documentation. "path" is a Markdown file in the repo, shown on the case page; "url" is a link. */
    docs: z
        .array(z.union([
            z.object({ title: z.string(), path: z.string() }).strict(),
            z.object({ title: z.string(), url: z.url() }).strict(),
        ]))
        .default([]),
    publishedAt: z.coerce.date(),
});

export type ProjectFrontmatter = z.infer<typeof projectFrontmatterSchema>;
