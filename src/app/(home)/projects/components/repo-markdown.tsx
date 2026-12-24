import path from "node:path";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type { Element, Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { blobUrl, docId, rawUrl, type RepoDoc } from "../lib/repo-docs";
import { prettyCodeOptions } from "./mdx";

const isExternal = (url: string) => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url);

/** GitHub callouts such as "> [!NOTE]" get a bold label in place of the marker. */
const rehypeAlerts = () => (tree: Root) => visit(tree, "element", (node: Element) => {
    if (node.tagName !== "blockquote") return;
    const paragraph = node.children.find((child) => child.type === "element");
    const first = paragraph?.children[0];
    if (first?.type !== "text") return;
    const marker = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/.exec(first.value);
    if (!marker) return;
    first.value = first.value.slice(marker[0].length);
    const label = marker[1][0] + marker[1].slice(1).toLowerCase();
    paragraph!.children.unshift({ type: "element", tagName: "strong", properties: { className: ["doc-alert"] }, children: [{ type: "text", value: label }] });
});

/** Point relative links and images at GitHub, the way GitHub itself resolves them. */
const rehypeRepoLinks = ({ doc, repo, shown }: { doc: RepoDoc; repo: string; shown: string[] }) => (tree: Root) => {
    const resolve = (url: string) => {
        const [file, hash] = url.split("#");
        const target = file.startsWith("/") ? file.slice(1) : path.posix.join(path.posix.dirname(doc.path), file);
        return { target: target.replace(/\/$/, ""), hash: hash ? `#${hash}` : "" };
    };
    visit(tree, "element", (node: Element) => {
        const { href, src } = node.properties;
        if (node.tagName === "img" && typeof src === "string") {
            if (!isExternal(src)) node.properties.src = rawUrl(repo, resolve(src).target);
            node.properties.loading = "lazy";
        }
        if (node.tagName === "a" && typeof href === "string") {
            if (href.startsWith("#")) node.properties.href = `#${doc.id}-${href.slice(1)}`;
            else if (!isExternal(href)) {
                const { target, hash } = resolve(href);
                node.properties.href = shown.includes(target) && !hash ? `#${docId(target)}` : blobUrl(repo, target) + hash;
            }
            if (!String(node.properties.href).startsWith("#")) { node.properties.target = "_blank"; node.properties.rel = ["noopener", "noreferrer"]; }
        }
        // The page already has an h1, so headings in the document move down one level.
        const level = /^h([1-5])$/.exec(node.tagName);
        if (level) node.tagName = `h${Number(level[1]) + 1}`;
    });
};

export const RepoMarkdown = async ({ doc, repo, shown }: { doc: RepoDoc; repo: string; shown: string[] }) => {
    const processor = unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkRehype, { allowDangerousHtml: true })
        .use(rehypeRaw)
        .use(rehypeSanitize)
        .use(rehypeAlerts)
        .use(rehypeSlug, { prefix: `${doc.id}-` })
        .use(rehypeRepoLinks, { doc, repo, shown })
        .use(rehypePrettyCode, prettyCodeOptions);
    const tree = await processor.run(processor.parse(doc.source));
    return <div className="mdx-content repo-markdown">{toJsxRuntime(tree, { Fragment, jsx, jsxs })}</div>;
};
