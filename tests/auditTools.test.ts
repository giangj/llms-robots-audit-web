import { describe, expect, it } from 'vitest';
import { MATCHED_ACTORS, SUITE_LINKS } from '../src/config/monetization.ts';
import {
    analyzeRobotsTxt,
    auditSecurityHeaders,
    generateLlmsTxt,
    generateRobotsTxt,
} from '../src/lib/auditTools.ts';

describe('robots.txt AI crawler audit', () => {
    it('flags blocked training bots while allowing search bots', () => {
        const robots = generateRobotsTxt('allow-search-block-training', 'https://acme.test/sitemap.xml');
        const res = analyzeRobotsTxt(robots);
        expect(res.hasSitemap).toBe(true);
        expect(res.rows.find((r) => r.crawler === 'OAI-SearchBot')?.status).toBe('allowed');
        expect(res.rows.find((r) => r.crawler === 'PerplexityBot')?.status).toBe('allowed');
        expect(res.rows.find((r) => r.crawler === 'GPTBot')?.status).toBe('blocked');
        expect(res.rows.find((r) => r.crawler === 'CCBot')?.status).toBe('blocked');
        expect(res.aiReadinessScore).toBeGreaterThanOrEqual(80);
    });

    it('drops score when all AI bots are blocked and sitemap is missing', () => {
        const robots = 'User-agent: *\nDisallow: /\n';
        const res = analyzeRobotsTxt(robots);
        expect(res.hasSitemap).toBe(false);
        expect(res.aiReadinessScore).toBe(0);
        expect(res.recommendations.length).toBeGreaterThanOrEqual(2);
    });
});

describe('llms.txt generator', () => {
    it('outputs valid llmstxt.org markdown with parsed extra links', () => {
        const md = generateLlmsTxt({
            siteName: 'Acme API',
            summary: 'Fast webhook delivery.',
            docsUrl: 'https://acme.test/docs',
            pricingUrl: '',
            apiUrl: 'https://acme.test/api',
            extraLinks: 'Status | https://status.acme.test | Uptime',
        });
        expect(md).toContain('# Acme API');
        expect(md).toContain('> Fast webhook delivery.');
        expect(md).toContain('- [Documentation](https://acme.test/docs)');
        expect(md).toContain('- [Status](https://status.acme.test): Uptime');
    });
});

describe('security headers auditor', () => {
    it('grades strong headers as A and weak headers as F', () => {
        const strong = auditSecurityHeaders(
            [
                'Strict-Transport-Security: max-age=31536000; includeSubDomains',
                "Content-Security-Policy: default-src 'self'",
                'X-Content-Type-Options: nosniff',
                'X-Frame-Options: DENY',
                'Referrer-Policy: no-referrer',
                'Permissions-Policy: camera=()',
            ].join('\n'),
        );
        expect(strong.grade).toBe('A');
        expect(strong.score).toBe(100);

        const weak = auditSecurityHeaders('Content-Type: text/html');
        expect(weak.grade).toBe('F');
        expect(weak.score).toBe(0);
    });
});

describe('monetization & suite guard', () => {
    it('funnels 100% of active CTAs through verified https Apify referral links', () => {
        expect(MATCHED_ACTORS.length).toBeGreaterThanOrEqual(3);
        for (const actor of MATCHED_ACTORS) {
            expect(actor.url.startsWith('https://')).toBe(true);
            expect(actor.url.includes('fpr=x69q1l')).toBe(true);
        }
        expect(SUITE_LINKS.length).toBe(3);
        for (const link of SUITE_LINKS) {
            expect(link.url.startsWith('https://giangj.github.io/')).toBe(true);
        }
    });
});
