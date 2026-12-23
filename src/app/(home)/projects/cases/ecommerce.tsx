const LINES = [["Products", "management"], ["Orders", "ordering"], ["Stock", "management"], ["Shop", "administration"], ["Accounts", "Auth0"]];

export const Receipt = () => <div className="ec-slot" aria-hidden="true"><div className="ec-receipt">
    <b>E-COMMERCE BACKEND</b><small>Java / Spring Boot / Modulith</small>
    <dl>{LINES.map(([name, detail]) => <div key={name}><dt>{name}</dt><dd>{detail}</dd></div>)}</dl>
    <dl className="ec-total"><div><dt>LAYERS</dt><dd>3</dd></div></dl>
    <small>domain, application, infrastructure</small>
    <i className="ec-barcode" /><small>SOURCE: PRIVATE</small>
</div></div>;
