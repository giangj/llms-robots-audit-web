export interface MonetizationPartner {
    id: string;
    name: string;
    commissionNote: string;
    description: string;
    ctaText: string;
    url: string;
}

export interface SuiteLink {
    id: string;
    name: string;
    description: string;
    url: string;
}

export const MATCHED_ACTORS: MonetizationPartner[] = [
    {
        id: 'apify-site-intel',
        name: 'AI Site Intel & llms.txt Auditor',
        commissionNote: '$10 / 1,000 audits · $5/1k Markdown',
        description: 'Batch-score AI readiness (0–100), inspect robots.txt AI crawler rules, extract clean RAG Markdown & B2B tech signals via API or MCP.',
        ctaText: 'Run on Apify Store',
        url: 'https://apify.com/maroon_jumpstart/apify-mcp-site-intel?fpr=x69q1l',
    },
    {
        id: 'apify-ssl-links',
        name: 'SSL, Redirect & Broken Link Checker',
        commissionNote: 'From $3 / 1,000 URLs',
        description: 'Audit HTTP status, redirect hops, TTFB, live TLS expiry, security headers & 4xx/5xx broken links across thousands of pages.',
        ctaText: 'Run on Apify Store',
        url: 'https://apify.com/maroon_jumpstart/apify-ssl-broken-link-auditor?fpr=x69q1l',
    },
    {
        id: 'apify-platform',
        name: 'Apify Cloud & MCP Platform',
        commissionNote: 'Free $5/mo platform credit',
        description: 'Deploy serverless scraping, SEO auditing, and native MCP servers with pay-per-event billing and zero proxy maintenance.',
        ctaText: 'Start Free on Apify',
        url: 'https://apify.com?fpr=x69q1l',
    },
];

export const SUITE_LINKS: SuiteLink[] = [
    {
        id: 'hub',
        name: 'AI Stack Cost & ROI Calculator',
        description: 'Compare LLM token pricing, n8n vs Make vs Zapier, MoR margins & MCP scraping costs.',
        url: 'https://giangj.github.io/ai-stack-calc-web/',
    },
    {
        id: 'shopify-ats',
        name: 'Shopify, Woo & ATS Endpoint Inspector',
        description: 'Build public product/job JSON URLs, preview normalized rows & export CSV.',
        url: 'https://giangj.github.io/shopify-ats-endpoint-web/',
    },
    {
        id: 'b2b-dns',
        name: 'B2B Domain & MX/SPF/DMARC Inspector',
        description: 'Clean domain lists, generate B2B email patterns & check live DNS auth records.',
        url: 'https://giangj.github.io/b2b-domain-dns-web/',
    },
];

export const AFFILIATE_DISCLOSURE =
    'Disclosure: Links to Apify may include an affiliate referral code. If you upgrade through them, we may earn a commission at no extra cost to you.';
