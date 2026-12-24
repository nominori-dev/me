import type { ReactNode } from "react";
import { Receipt } from "./ecommerce";
import { Limo } from "./limo-rent";
import { Stall } from "./multi-vendor";

/** Artwork for each project's card. It is decorative, so the card hides it from screen readers. */
export const CARD_ART: Record<string, ReactNode> = {
    "helpdesk": <div className="card-hd">{[["Open", "Login loops after password change", "Critical"], ["In progress", "Checkout button is not reachable by keyboard", "Medium"], ["Resolved", "", ""]].map(([column, title, severity]) => <div key={column}><span>{column}</span>{title && <p>{title}<em data-level={severity}>{severity}</em></p>}</div>)}</div>,
    "kvdb-light": <div className="card-kv"><pre>{"kvdb> begin\nOK\nkvdb*> put account_a int:90\nOK\nkvdb*> commit\nOK"}</pre><ol>{["2 ops", "1 op", "1 op", "2 ops", "torn"].map((frame, i) => <li key={i}>{frame}</li>)}</ol></div>,
    "semantic-search": <div className="card-ss"><p>matrix <mark>multiplication</mark> blocking</p>{[["heading", 96], ["code", 58], ["body", 32]].map(([field, width]) => <div key={field}><span>{field}</span><i style={{ width: `${width}%` }} /></div>)}</div>,
    "limo-rent": <div className="card-lr"><Limo windows={9} /></div>,
    "3d-workshop": <div className="card-ws"><div>{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div></div>,
    "ecommerce": <Receipt />,
    "multi-vendor": <div className="card-mv">{[0, 1, 2].map((i) => <Stall key={i} index={i} open={i === 1} />)}</div>,
    "bootforge": <div className="card-bf"><div className="bf-stick"><div className="bf-body"><div><b>install.swm</b><span>4.0 GB</span></div><div><b>install2.swm</b><span>1.6 GB</span></div></div><div className="bf-plug" /></div></div>,
    "portfolio-site": <div className="card-ps"><pre>{"title: \"Portfolio site\"\ntech: [\"Next.js\", \"MDX\"]\n\n## Text files, no CMS"}</pre></div>,
};
