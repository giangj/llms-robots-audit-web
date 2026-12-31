# llms-robots-audit-web

Free, 100% client-side AI SEO readiness toolkit:

- **`robots.txt` AI Crawler Auditor & Generator** (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `CCBot`, `Bytespider`)
- **`llms.txt` Generator** (`llmstxt.org` Markdown specification)
- **HTTP Security Headers Checker** (`HSTS`, `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)

Live tool: https://giangj.github.io/llms-robots-audit-web/

## Bulk Auditing via Apify MCP

Need to audit hundreds or thousands of domains automatically? Use our companion pay-per-event HTTP + MCP Actors:

- [AI Site Intel & llms.txt Auditor](https://apify.com/maroon_jumpstart/apify-mcp-site-intel?fpr=x69q1l) — `$10 / 1,000 audits`
- [SSL, Redirect & Broken Link Checker](https://apify.com/maroon_jumpstart/apify-ssl-broken-link-auditor?fpr=x69q1l) — `$3 / 1,000 URLs`

## Development

```bash
npm install
npm test
npm run build
```

MIT License.
