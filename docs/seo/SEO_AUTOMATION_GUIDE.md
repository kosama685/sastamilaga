# SEO automation

| Workflow | Schedule (UTC) | Riyadh | Scope |
|---|---|---|---|
| seo-claims-guard.yml | Mon 03:00 + every PR touching partials/tools/assets | Mon 06:00 | Source guard; weekly live sample of ~80 pages |
| seo-daily-audit.yml | daily 22:00 | 01:00 next day | every 10th sitemap URL: status, title/description, canonical, robots, OG/Twitter, JSON-LD, H1, lang, claim guard |
| seo-weekly-audit.yml | Sun 22:30 | Mon 01:30 | full sitemap crawl, same checks |

Output: artifact `seo-*-audit` (chunk JSONL + SUMMARY.md, 30 days). The job fails when P0 issues (non-200, noindex, fetch error, invalid JSON-LD, overpromising copy) exceed 0.5% of audited URLs (minimum 2).

Not covered yet (needs credentials or approval): Search Console/GA4/Bing data, Core Web Vitals sampling, hreflang reciprocity per language, AI-engine visibility prompts, auto-fix PRs.
