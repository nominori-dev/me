const SOLID = [["Next.js", 40, 250], ["Payload CMS", 200, 250], ["Auth", 360, 250]] as const;
const PLANNED = [["Content", 40, 170], ["Accounts", 200, 170], ["Integrations", 360, 170], ["Workflows", 120, 90], ["Product scope", 280, 90]] as const;

export const Scaffold = () => <svg className="bb-scaffold" viewBox="0 0 540 350" role="img" aria-label="Three solid blocks, Next.js, Payload CMS and authentication, with dashed outlines of planned parts above them">
    <path className="bb-poles" d="M24 20 V330 M516 20 V330 M24 160 H516 M24 80 H516 M24 240 H516 M24 240 L516 160 M516 240 L24 160" />
    {PLANNED.map(([label, x, y], i) => <g key={label} className="bb-planned" style={{ animationDelay: `${i * -.7}s` }}><rect x={x} y={y} width="140" height="60" /><text x={x + 70} y={y + 35}>{label}</text></g>)}
    {SOLID.map(([label, x, y]) => <g key={label} className="bb-solid"><rect x={x} y={y} width="140" height="70" /><text x={x + 70} y={y + 40}>{label}</text></g>)}
    <path className="bb-ground" d="M0 331 H540" />
</svg>;
