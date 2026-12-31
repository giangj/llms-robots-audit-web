export const AI_CRAWLERS = [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'PerplexityBot',
    'Google-Extended',
    'CCBot',
    'Bytespider',
] as const;

export type CrawlerName = (typeof AI_CRAWLERS)[number];
export type CrawlerAccess = 'allowed' | 'blocked' | 'partial';

export interface CrawlerAuditRow {
    crawler: CrawlerName;
    status: CrawlerAccess;
    matchedAgent: string;
    note: string;
}

export interface RobotsAuditResult {
    rows: CrawlerAuditRow[];
    hasSitemap: boolean;
    sitemaps: string[];
    aiReadinessScore: number;
    recommendations: string[];
}

export type RobotsPreset =
    | 'ai-search-friendly'
    | 'allow-search-block-training'
    | 'strict-block-ai'
    | 'open-all';

interface RobotsRuleBlock {
    agents: string[];
    allows: string[];
    disallows: string[];
}

function parseRobotsBlocks(raw: string): { blocks: RobotsRuleBlock[]; sitemaps: string[] } {
    const lines = raw.split(/\r?\n/);
    const blocks: RobotsRuleBlock[] = [];
    const sitemaps: string[] = [];
    let currentAgents: string[] = [];
    let currentAllows: string[] = [];
    let currentDisallows: string[] = [];
    let seenDirective = false;

    const flush = () => {
        if (currentAgents.length > 0) {
            blocks.push({
                agents: currentAgents,
                allows: currentAllows,
                disallows: currentDisallows,
            });
        }
        currentAgents = [];
        currentAllows = [];
        currentDisallows = [];
        seenDirective = false;
    };

    for (const rawLine of lines) {
        const line = rawLine.split('#')[0].trim();
        if (!line) continue;
        const colonIdx = line.indexOf(':');
        if (colonIdx === -1) continue;
        const key = line.slice(0, colonIdx).trim().toLowerCase();
        const value = line.slice(colonIdx + 1).trim();

        if (key === 'sitemap') {
            if (value) sitemaps.push(value);
            continue;
        }
        if (key === 'user-agent') {
            if (seenDirective) flush();
            if (value) currentAgents.push(value.toLowerCase());
            continue;
        }
        if (key === 'allow') {
            seenDirective = true;
            currentAllows.push(value);
        } else if (key === 'disallow') {
            seenDirective = true;
            currentDisallows.push(value);
        }
    }
    flush();
    return { blocks, sitemaps };
}

function evaluateBlockAccess(block: RobotsRuleBlock | undefined): CrawlerAccess {
    if (!block) return 'allowed';
    const blocksRoot = block.disallows.some((p) => p === '/' || p === '/*');
    const allowsRoot = block.allows.some((p) => p === '/' || p === '/*');
    const hasSpecificDisallow = block.disallows.some((p) => p !== '' && p !== '/' && p !== '/*');

    if (blocksRoot && !allowsRoot) return 'blocked';
    if (blocksRoot && allowsRoot) return 'partial';
    if (hasSpecificDisallow) return 'partial';
    return 'allowed';
}

export function analyzeRobotsTxt(raw: string): RobotsAuditResult {
    const { blocks, sitemaps } = parseRobotsBlocks(raw);
    const wildcardBlock = blocks.find((b) => b.agents.includes('*'));

    const rows: CrawlerAuditRow[] = AI_CRAWLERS.map((crawler) => {
        const lower = crawler.toLowerCase();
        const exactBlock = blocks.find((b) => b.agents.includes(lower));
        const activeBlock = exactBlock ?? wildcardBlock;
        const status = evaluateBlockAccess(activeBlock);
        const matchedAgent = exactBlock ? crawler : wildcardBlock ? '*' : 'default (allow)';
        let note = 'Full access granted';
        if (status === 'blocked') note = `Root disallowed via User-agent: ${matchedAgent}`;
        if (status === 'partial') note = `Restricted path rules via User-agent: ${matchedAgent}`;
        return { crawler, status, matchedAgent, note };
    });

    const hasSitemap = sitemaps.length > 0;
    const searchBots: CrawlerName[] = ['OAI-SearchBot', 'PerplexityBot', 'ChatGPT-User', 'ClaudeBot'];
    const allowedSearch = rows.filter((r) => searchBots.includes(r.crawler) && r.status === 'allowed').length;
    const partialSearch = rows.filter((r) => searchBots.includes(r.crawler) && r.status === 'partial').length;
    const allowedOthers = rows.filter((r) => !searchBots.includes(r.crawler) && r.status !== 'blocked').length;

    const scoreRaw =
        (allowedSearch / searchBots.length) * 60 +
        (partialSearch / searchBots.length) * 30 +
        (allowedOthers / (AI_CRAWLERS.length - searchBots.length)) * 20 +
        (hasSitemap ? 20 : 0);
    const aiReadinessScore = Math.round(Math.min(100, Math.max(0, scoreRaw)));

    const recommendations: string[] = [];
    if (!hasSitemap) {
        recommendations.push('Add a Sitemap: directive pointing to your XML sitemap.');
    }
    const blockedSearch = rows.filter((r) => searchBots.includes(r.crawler) && r.status === 'blocked');
    if (blockedSearch.length > 0) {
        recommendations.push(
            `Allow AI search bots (${blockedSearch.map((b) => b.crawler).join(', ')}) to stay visible in AI citations.`,
        );
    }
    if (recommendations.length === 0) {
        recommendations.push('Robots policy is well-configured for AI search visibility and indexing.');
    }

    return {
        rows,
        hasSitemap,
        sitemaps,
        aiReadinessScore,
        recommendations,
    };
}

export function generateRobotsTxt(preset: RobotsPreset, sitemapUrl: string): string {
    const cleanSitemap = sitemapUrl.trim() || 'https://example.com/sitemap.xml';
    if (preset === 'open-all') {
        return `User-agent: *\nAllow: /\n\nSitemap: ${cleanSitemap}\n`;
    }
    if (preset === 'ai-search-friendly') {
        return [
            'User-agent: *',
            'Allow: /',
            '',
            'User-agent: GPTBot',
            'Allow: /',
            '',
            'User-agent: OAI-SearchBot',
            'Allow: /',
            '',
            'User-agent: ChatGPT-User',
            'Allow: /',
            '',
            'User-agent: ClaudeBot',
            'Allow: /',
            '',
            'User-agent: PerplexityBot',
            'Allow: /',
            '',
            `Sitemap: ${cleanSitemap}`,
            '',
        ].join('\n');
    }
    if (preset === 'allow-search-block-training') {
        return [
            'User-agent: *',
            'Allow: /',
            '',
            '# Allow real-time AI search & citations',
            'User-agent: OAI-SearchBot',
            'Allow: /',
            '',
            'User-agent: ChatGPT-User',
            'Allow: /',
            '',
            'User-agent: PerplexityBot',
            'Allow: /',
            '',
            '# Block bulk model training crawlers',
            'User-agent: GPTBot',
            'Disallow: /',
            '',
            'User-agent: Google-Extended',
            'Disallow: /',
            '',
            'User-agent: CCBot',
            'Disallow: /',
            '',
            'User-agent: Bytespider',
            'Disallow: /',
            '',
            `Sitemap: ${cleanSitemap}`,
            '',
        ].join('\n');
    }
    return [
        'User-agent: *',
        'Allow: /',
        '',
        ...AI_CRAWLERS.flatMap((bot) => [`User-agent: ${bot}`, 'Disallow: /', '']),
        `Sitemap: ${cleanSitemap}`,
        '',
    ].join('\n');
}

export interface LlmsTxtInput {
    siteName: string;
    summary: string;
    docsUrl: string;
    pricingUrl: string;
    apiUrl: string;
    extraLinks: string;
}

export function generateLlmsTxt(input: LlmsTxtInput): string {
    const title = input.siteName.trim() || 'My Product';
    const summary =
        input.summary.trim() || 'Concise one-line description of what this site offers for AI agents and developers.';
    const lines: string[] = [`# ${title}`, '', `> ${summary}`, ''];

    const primaryLinks: string[] = [];
    if (input.docsUrl.trim()) primaryLinks.push(`- [Documentation](${input.docsUrl.trim()}): Product guides and quickstart references.`);
    if (input.pricingUrl.trim()) primaryLinks.push(`- [Pricing](${input.pricingUrl.trim()}): Current plans, quotas, and unit economics.`);
    if (input.apiUrl.trim()) primaryLinks.push(`- [API / MCP Reference](${input.apiUrl.trim()}): Endpoints, schemas, and integration examples.`);

    if (primaryLinks.length > 0) {
        lines.push('## Core Resources', ...primaryLinks, '');
    }

    const extras = input.extraLinks
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
            if (line.startsWith('- ')) return line;
            const parts = line.split('|').map((p) => p.trim());
            if (parts.length >= 2) {
                return `- [${parts[0]}](${parts[1]})${parts[2] ? `: ${parts[2]}` : ''}`;
            }
            return `- [${line}](${line})`;
        });

    if (extras.length > 0) {
        lines.push('## Optional', ...extras, '');
    }

    return lines.join('\n').trim() + '\n';
}

export interface SecurityHeaderCheck {
    name: string;
    present: boolean;
    value: string;
    status: 'ok' | 'warn' | 'bad';
    recommendation: string;
}

export interface SecurityHeadersResult {
    checks: SecurityHeaderCheck[];
    score: number;
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
}

const REQUIRED_HEADERS: Array<{ key: string; label: string; recommendation: string }> = [
    {
        key: 'strict-transport-security',
        label: 'Strict-Transport-Security',
        recommendation: 'Add max-age=31536000; includeSubDomains; preload to enforce HTTPS.',
    },
    {
        key: 'content-security-policy',
        label: 'Content-Security-Policy',
        recommendation: "Restrict script/object origins (e.g. default-src 'self').",
    },
    {
        key: 'x-content-type-options',
        label: 'X-Content-Type-Options',
        recommendation: 'Set to nosniff to prevent MIME type sniffing.',
    },
    {
        key: 'x-frame-options',
        label: 'X-Frame-Options',
        recommendation: 'Set to DENY or SAMEORIGIN to prevent clickjacking.',
    },
    {
        key: 'referrer-policy',
        label: 'Referrer-Policy',
        recommendation: 'Set to strict-origin-when-cross-origin or no-referrer.',
    },
    {
        key: 'permissions-policy',
        label: 'Permissions-Policy',
        recommendation: 'Disable unused browser features (camera=(), microphone=(), geolocation=()).',
    },
];

export function auditSecurityHeaders(rawHeaders: string): SecurityHeadersResult {
    const headerMap = new Map<string, string>();
    for (const line of rawHeaders.split(/\r?\n/)) {
        const idx = line.indexOf(':');
        if (idx <= 0) continue;
        const name = line.slice(0, idx).trim().toLowerCase();
        const value = line.slice(idx + 1).trim();
        if (name && !headerMap.has(name)) {
            headerMap.set(name, value);
        }
    }

    let points = 0;
    const checks: SecurityHeaderCheck[] = REQUIRED_HEADERS.map((req) => {
        const value = headerMap.get(req.key) ?? '';
        const present = value.length > 0;
        let status: SecurityHeaderCheck['status'] = 'bad';

        if (present) {
            status = 'ok';
            if (req.key === 'strict-transport-security' && !/max-age=\d{7,}/i.test(value)) {
                status = 'warn';
            } else if (req.key === 'x-content-type-options' && value.toLowerCase() !== 'nosniff') {
                status = 'warn';
            } else if (
                req.key === 'x-frame-options' &&
                !['deny', 'sameorigin'].includes(value.toLowerCase())
            ) {
                status = 'warn';
            }
        }

        if (status === 'ok') points += 1;
        else if (status === 'warn') points += 0.5;

        return {
            name: req.label,
            present,
            value: present ? value : 'Missing',
            status,
            recommendation: status === 'ok' ? 'Configured properly.' : req.recommendation,
        };
    });

    const score = Math.round((points / REQUIRED_HEADERS.length) * 100);
    const grade: SecurityHeadersResult['grade'] =
        score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : score >= 35 ? 'D' : 'F';

    return { checks, score, grade };
}
