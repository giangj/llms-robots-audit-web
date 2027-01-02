import { useEffect, useMemo, useState } from 'react';
import { AFFILIATE_DISCLOSURE, MATCHED_ACTORS, SUITE_LINKS } from './config/monetization.ts';
import {
    analyzeRobotsTxt,
    auditSecurityHeaders,
    generateLlmsTxt,
    generateRobotsTxt,
    type RobotsPreset,
} from './lib/auditTools.ts';

type Tab = 'robots' | 'llms' | 'headers';

const SAMPLE_ROBOTS = generateRobotsTxt('allow-search-block-training', 'https://example.com/sitemap.xml');
const SAMPLE_HEADERS = [
    'HTTP/2 200',
    'strict-transport-security: max-age=31536000; includeSubDomains; preload',
    "content-security-policy: default-src 'self'",
    'x-content-type-options: nosniff',
    'referrer-policy: strict-origin-when-cross-origin',
].join('\n');

function buildCurlSnippet(isHeaders: boolean): string {
    return isHeaders
        ? `curl -X POST "https://api.apify.com/v2/acts/maroon_jumpstart~apify-ssl-broken-link-auditor/run-sync-get-dataset-items?token=<APIFY_TOKEN>" \\\n  -H "Content-Type: application/json" \\\n  -d '{"urls":["https://apify.com"],"checkSsl":true,"checkBrokenLinks":true}'`
        : `curl -X POST "https://api.apify.com/v2/acts/maroon_jumpstart~apify-mcp-site-intel/run-sync-get-dataset-items?token=<APIFY_TOKEN>" \\\n  -H "Content-Type: application/json" \\\n  -d '{"urls":["https://apify.com"],"mode":"full"}'`;
}

function buildMcpSnippet(isHeaders: boolean): string {
    const serverName = isHeaders ? 'ssl-broken-link-auditor' : 'ai-site-intel';
    const actorId = isHeaders
        ? 'maroon_jumpstart/apify-ssl-broken-link-auditor'
        : 'maroon_jumpstart/apify-mcp-site-intel';
    return JSON.stringify(
        {
            mcpServers: {
                [serverName]: {
                    type: 'streamable-http',
                    url: `https://mcp.apify.com/?tools=${actorId}`,
                    headers: { Authorization: 'Bearer <APIFY_TOKEN>' },
                },
            },
        },
        null,
        2,
    );
}

function downloadTextFile(filename: string, content: string) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

export function App() {
    const [tab, setTab] = useState<Tab>('robots');
    const [dark, setDark] = useState(false);
    const [copied, setCopied] = useState<string | null>(null);

    const [robotsRaw, setRobotsRaw] = useState(SAMPLE_ROBOTS);
    const [sitemapUrl, setSitemapUrl] = useState('https://example.com/sitemap.xml');

    const [siteName, setSiteName] = useState('Acme Analytics');
    const [summary, setSummary] = useState('Real-time SaaS revenue analytics and webhook pipelines for product teams.');
    const [docsUrl, setDocsUrl] = useState('https://acme.example.com/docs');
    const [pricingUrl, setPricingUrl] = useState('https://acme.example.com/pricing');
    const [apiUrl, setApiUrl] = useState('https://acme.example.com/api-reference');
    const [extraLinks, setExtraLinks] = useState('Status Page | https://status.acme.example.com | Live uptime monitor');

    const [headersRaw, setHeadersRaw] = useState(SAMPLE_HEADERS);

    useEffect(() => {
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    }, [dark]);

    const robotsResult = useMemo(() => analyzeRobotsTxt(robotsRaw), [robotsRaw]);
    const llmsOutput = useMemo(
        () => generateLlmsTxt({ siteName, summary, docsUrl, pricingUrl, apiUrl, extraLinks }),
        [siteName, summary, docsUrl, pricingUrl, apiUrl, extraLinks],
    );
    const headersResult = useMemo(() => auditSecurityHeaders(headersRaw), [headersRaw]);

    async function copy(id: string, text: string) {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(id);
            window.setTimeout(() => setCopied((prev) => (prev === id ? null : prev)), 1800);
        } catch {
            setCopied(null);
        }
    }

    const isHeadersTab = tab === 'headers';
    const activeCurl = useMemo(() => buildCurlSnippet(isHeadersTab), [isHeadersTab]);
    const activeMcp = useMemo(() => buildMcpSnippet(isHeadersTab), [isHeadersTab]);
    const primaryCtaUrl = isHeadersTab
        ? 'https://apify.com/maroon_jumpstart/apify-ssl-broken-link-auditor?fpr=x69q1l'
        : 'https://apify.com/maroon_jumpstart/apify-mcp-site-intel?fpr=x69q1l';
    const primaryCtaLabel = isHeadersTab ? 'Audit SSL & Broken Links on Apify' : 'Audit Bulk on Apify';

    const applyPreset = (preset: RobotsPreset) => {
        setRobotsRaw(generateRobotsTxt(preset, sitemapUrl));
    };

    return (
        <div className="shell">
            <header className="hero">
                <div>
                    <span className="pill">AI SEO &amp; Readiness Toolkit · 100% Client-Side</span>
                    <h1>llms.txt Generator &amp; robots.txt AI Crawler Auditor</h1>
                    <p className="subtitle">
                        Audit GPTBot, OAI-SearchBot, ClaudeBot, and PerplexityBot policies, generate valid llmstxt.org Markdown files, and grade HTTP security headers locally in your browser
                    </p>
                </div>
                <div className="header-actions">
                    <button type="button" className="btn-secondary" onClick={() => setDark((d) => !d)}>
                        {dark ? 'Light' : 'Dark'}
                    </button>
                </div>
            </header>

            <nav className="tabs" role="tablist" aria-label="Audit modules">
                <button type="button" role="tab" aria-selected={tab === 'robots'} className={tab === 'robots' ? 'tab active' : 'tab'} onClick={() => setTab('robots')}>
                    1. robots.txt AI Audit
                </button>
                <button type="button" role="tab" aria-selected={tab === 'llms'} className={tab === 'llms' ? 'tab active' : 'tab'} onClick={() => setTab('llms')}>
                    2. llms.txt Generator
                </button>
                <button type="button" role="tab" aria-selected={tab === 'headers'} className={tab === 'headers' ? 'tab active' : 'tab'} onClick={() => setTab('headers')}>
                    3. Security Headers
                </button>
            </nav>

            <main>
                {tab === 'robots' && (
                    <div className="panel-grid">
                        <div className="card controls-card">
                            <h2>robots.txt Input</h2>
                            <label className="field">
                                <span>Sitemap URL (for presets)</span>
                                <input type="text" className="textarea" style={{ minHeight: 'auto' }} value={sitemapUrl} onChange={(e) => setSitemapUrl(e.target.value)} />
                            </label>
                            <div className="btn-row">
                                <button type="button" className="preset-btn" onClick={() => applyPreset('ai-search-friendly')}>Allow All AI</button>
                                <button type="button" className="preset-btn" onClick={() => applyPreset('allow-search-block-training')}>Search Only</button>
                                <button type="button" className="preset-btn" onClick={() => applyPreset('strict-block-ai')}>Block All AI</button>
                            </div>
                            <label className="field">
                                <span>Paste robots.txt</span>
                                <textarea className="textarea" value={robotsRaw} onChange={(e) => setRobotsRaw(e.target.value)} />
                            </label>
                            <div className="btn-row">
                                <button type="button" className="btn-secondary" onClick={() => void copy('robots', robotsRaw)}>
                                    {copied === 'robots' ? 'Copied!' : 'Copy robots.txt'}
                                </button>
                                <button type="button" className="btn-secondary" onClick={() => downloadTextFile('robots.txt', robotsRaw)}>
                                    Download
                                </button>
                            </div>
                        </div>

                        <div className="results-stack">
                            <div className="kpi-grid">
                                <div className="card kpi">
                                    <span className="kpi-label">AI Readiness Score</span>
                                    <strong className="kpi-value tabular">{robotsResult.aiReadinessScore}/100</strong>
                                    <span className="kpi-sub">Weighted for AI citations</span>
                                </div>
                                <div className="card kpi">
                                    <span className="kpi-label">Allowed Crawlers</span>
                                    <strong className="kpi-value tabular good">
                                        {robotsResult.rows.filter((r) => r.status === 'allowed').length}/{robotsResult.rows.length}
                                    </strong>
                                    <span className="kpi-sub">Full root access</span>
                                </div>
                                <div className="card kpi">
                                    <span className="kpi-label">XML Sitemap</span>
                                    <strong className={`kpi-value ${robotsResult.hasSitemap ? 'good' : 'bad'}`}>
                                        {robotsResult.hasSitemap ? 'Found' : 'Missing'}
                                    </strong>
                                    <span className="kpi-sub">{robotsResult.sitemaps.length} declared</span>
                                </div>
                            </div>

                            <div className="card">
                                <h3>AI Crawler Policy Matrix</h3>
                                <div className="table-wrap">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Bot</th>
                                                <th>Status</th>
                                                <th>Matched Rule</th>
                                                <th>Notes</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {robotsResult.rows.map((row) => (
                                                <tr key={row.crawler}>
                                                    <td><strong>{row.crawler}</strong></td>
                                                    <td>
                                                        <span className={`status-badge ${row.status === 'allowed' ? 'ok' : row.status === 'partial' ? 'warn' : 'bad'}`}>
                                                            {row.status}
                                                        </span>
                                                    </td>
                                                    <td className="tabular">{row.matchedAgent}</td>
                                                    <td className="muted">{row.note}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <p className="note-line muted">{robotsResult.recommendations.join(' ')}</p>
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'llms' && (
                    <div className="panel-grid">
                        <div className="card controls-card">
                            <h2>Site Details</h2>
                            <label className="field">
                                <span>Site / Product Name</span>
                                <input type="text" className="textarea" style={{ minHeight: 'auto' }} value={siteName} onChange={(e) => setSiteName(e.target.value)} />
                            </label>
                            <label className="field">
                                <span>One-line Summary</span>
                                <textarea className="textarea" style={{ minHeight: '78px' }} value={summary} onChange={(e) => setSummary(e.target.value)} />
                            </label>
                            <label className="field">
                                <span>Docs URL</span>
                                <input type="text" className="textarea" style={{ minHeight: 'auto' }} value={docsUrl} onChange={(e) => setDocsUrl(e.target.value)} />
                            </label>
                            <label className="field">
                                <span>Pricing URL</span>
                                <input type="text" className="textarea" style={{ minHeight: 'auto' }} value={pricingUrl} onChange={(e) => setPricingUrl(e.target.value)} />
                            </label>
                            <label className="field">
                                <span>API / MCP URL</span>
                                <input type="text" className="textarea" style={{ minHeight: 'auto' }} value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} />
                            </label>
                            <label className="field">
                                <span>Extra Links (Title | URL | Note)</span>
                                <textarea className="textarea" style={{ minHeight: '90px' }} value={extraLinks} onChange={(e) => setExtraLinks(e.target.value)} />
                            </label>
                        </div>
                        <div className="results-stack">
                            <div className="card">
                                <div className="section-head">
                                    <h3>Generated llms.txt</h3>
                                    <div className="btn-row">
                                        <button type="button" className="btn-secondary" onClick={() => void copy('llms', llmsOutput)}>
                                            {copied === 'llms' ? 'Copied!' : 'Copy Markdown'}
                                        </button>
                                        <button type="button" className="btn-primary" onClick={() => downloadTextFile('llms.txt', llmsOutput)}>
                                            Download llms.txt
                                        </button>
                                    </div>
                                </div>
                                <pre className="output-pre">{llmsOutput}</pre>
                                <p className="note-line muted">Upload to your root domain at <code>https://yourdomain.com/llms.txt</code>.</p>
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'headers' && (
                    <div className="panel-grid">
                        <div className="card controls-card">
                            <h2>HTTP Response Headers</h2>
                            <p className="note-line muted">Run <code>curl -sI https://yourdomain.com</code> and paste the output below.</p>
                            <label className="field">
                                <span>Raw Headers</span>
                                <textarea className="textarea" value={headersRaw} onChange={(e) => setHeadersRaw(e.target.value)} />
                            </label>
                        </div>
                        <div className="results-stack">
                            <div className="kpi-grid">
                                <div className="card kpi">
                                    <span className="kpi-label">Security Grade</span>
                                    <strong className={`kpi-value ${headersResult.grade === 'A' || headersResult.grade === 'B' ? 'good' : 'bad'}`}>
                                        {headersResult.grade}
                                    </strong>
                                    <span className="kpi-sub">6 core OWASP headers</span>
                                </div>
                                <div className="card kpi">
                                    <span className="kpi-label">Score</span>
                                    <strong className="kpi-value tabular">{headersResult.score}/100</strong>
                                    <span className="kpi-sub">Local deterministic check</span>
                                </div>
                                <div className="card kpi">
                                    <span className="kpi-label">Present</span>
                                    <strong className="kpi-value tabular">
                                        {headersResult.checks.filter((c) => c.present).length}/6
                                    </strong>
                                    <span className="kpi-sub">Headers detected</span>
                                </div>
                            </div>
                            <div className="card">
                                <h3>Header Breakdown</h3>
                                <div className="table-wrap">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Header</th>
                                                <th>Status</th>
                                                <th>Recommendation</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {headersResult.checks.map((check) => (
                                                <tr key={check.name}>
                                                    <td><strong>{check.name}</strong></td>
                                                    <td><span className={`status-badge ${check.status}`}>{check.status}</span></td>
                                                    <td className="muted">{check.recommendation}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <section className="card actor-cta-card" aria-label="Bulk Auditing on Apify" style={{ marginTop: 20 }}>
                    <div className="actor-cta-copy">
                        <span className="pill">Zero-Charge-on-Error PPE + Standby MCP</span>
                        <h3>Need to audit 1,000+ domains automatically?</h3>
                        <p>
                            Skip manual pasting. Run our live HTTP + MCP Actors to score AI-readiness, extract clean RAG Markdown, check TLS certificate expiry, and detect 4xx/5xx broken links at scale.
                        </p>
                    </div>
                    <a className="btn-primary" href={primaryCtaUrl} target="_blank" rel="sponsored noopener noreferrer">
                        {primaryCtaLabel} &rarr;
                    </a>
                </section>

                <details className="snippet-panel" style={{ marginTop: 12 }}>
                    <summary>Quick-Run API (cURL) &amp; MCP Config</summary>
                    <div className="snippet-block">
                        <div className="snippet-head">
                            <span>Apify REST API (cURL)</span>
                            <button type="button" className="btn-secondary snippet-copy-btn" onClick={() => void copy('curl', activeCurl)}>
                                {copied === 'curl' ? 'Copied!' : 'Copy cURL'}
                            </button>
                        </div>
                        <pre className="snippet-pre">{activeCurl}</pre>
                    </div>
                    <div className="snippet-block">
                        <div className="snippet-head">
                            <span>Standby MCP Client Config</span>
                            <button type="button" className="btn-secondary snippet-copy-btn" onClick={() => void copy('mcp', activeMcp)}>
                                {copied === 'mcp' ? 'Copied!' : 'Copy MCP JSON'}
                            </button>
                        </div>
                        <pre className="snippet-pre">{activeMcp}</pre>
                    </div>
                </details>

                <section className="card affiliate-section" aria-label="Recommended tools">
                    <div className="section-head">
                        <h3>Bulk AI SEO &amp; Technical Audit Stack</h3>
                        <span className="pill subtle">Verified Apify Tools</span>
                    </div>
                    <div className="affiliate-grid">
                        {MATCHED_ACTORS.map((partner) => (
                            <a key={partner.id} className="affiliate-card" href={partner.url} target="_blank" rel="sponsored noopener noreferrer">
                                <div className="affiliate-top">
                                    <strong>{partner.name}</strong>
                                    <span className="badge">{partner.commissionNote}</span>
                                </div>
                                <p>{partner.description}</p>
                                <span className="affiliate-cta">{partner.ctaText} &rarr;</span>
                            </a>
                        ))}
                    </div>
                    <p className="disclosure">{AFFILIATE_DISCLOSURE}</p>
                </section>

                <section className="card affiliate-section" aria-label="Companion developer micro-tools">
                    <div className="section-head">
                        <h3>Companion Free Developer Micro-Tools Suite</h3>
                        <span className="pill subtle">Hub &amp; Spoke</span>
                    </div>
                    <div className="suite-grid">
                        {SUITE_LINKS.map((tool) => (
                            <a key={tool.id} className="affiliate-card" href={tool.url} target="_blank" rel="noopener noreferrer">
                                <strong>{tool.name}</strong>
                                <p>{tool.description}</p>
                                <span className="affiliate-cta">Open tool &rarr;</span>
                            </a>
                        ))}
                    </div>
                </section>

                <section className="card faq-card">
                    <h2>Frequently asked questions</h2>
                    <details open>
                        <summary>What is the difference between OAI-SearchBot and GPTBot?</summary>
                        <p>OAI-SearchBot indexes pages for ChatGPT search citations, while GPTBot crawls content that may be used to train models. Many publishers allow OAI-SearchBot and PerplexityBot while blocking training crawlers.</p>
                    </details>
                    <details>
                        <summary>Where should I host llms.txt?</summary>
                        <p>Place it at your domain root (<code>https://yourdomain.com/llms.txt</code>) in plain UTF-8 Markdown with an H1 heading, blockquote summary, and curated links.</p>
                    </details>
                    <details>
                        <summary>Are my pasted files or headers uploaded anywhere?</summary>
                        <p>No. Every parser, generator, and scorer runs 100% locally in your browser with zero tracking cookies.</p>
                    </details>
                </section>
            </main>

            <footer className="footer muted">
                <span>100% Client-Side · Zero Tracking Cookies · MIT License</span>
                <span>
                    Part of{' '}
                    <a href="https://giangj.github.io/ai-stack-calc-web/" target="_blank" rel="noopener noreferrer">
                        AI Stack Dev Suite
                    </a>
                </span>
            </footer>
        </div>
    );
}
