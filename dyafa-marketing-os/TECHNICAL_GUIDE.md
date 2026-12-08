# Dyafa Marketing OS (sm-marketing) — Technical Guide v2

**One shell · one sidebar · one RBAC model · one Integration Hub · one health model · every requested capability accounted for**

| | |
|---|---|
| Live URL | https://sm-marketing.alwaysdata.net/ |
| Codebase | Laravel app in `kode/`, public assets in `assets/` (repo root). Base template: **BeePost** (session cookie `beepost_session`), branded "Feedswiz" in its copy |
| Hosting | alwaysdata shared hosting: PHP, MySQL/MariaDB, SSH, scheduled tasks. **No Docker, no root, no Supervisor**, requests limited to about 30 s |
| Companion products (out of this repo) | `fandaqah-core` (PMS), `sm-signage` (signage), plus the separate products listed in §14 |
| Version | v2, 2026-12-08. Replaces v1. See the changelog in §0.1 |
| Evidence tags | **[LIVE-2026-12-08]** checked on the live site today · **[HISTORY Lnnnn]** from the 29,401-line project history (`prompt.txt`), with line numbers · **[VERIFY-IN-REPO]** an assumption the agent must confirm in code before changing it |
| Companion files | `PROMPT.md` (build prompts, same phase numbers as §13) · `COVERAGE_REGISTER.md` (every item in the history with a disposition) |

---

## 0. Read this first

### 0.1 What changed from v1 (and why)

| # | Change | Reason |
|---|---|---|
| 1 | §1.1 re-audited the live site. `/plans` now has **1,275 fixture plans** (v1 said about 60) in seven families, an 8.3 MB page that takes 10.6 s to load | The contamination is **still happening**: Calendar, YouTube and Snapchat fixture families appeared after v1 |
| 2 | `/admin/health` now redirects to the admin login instead of returning an error | The finding changed, so the fix changed (§9.10) |
| 3 | New P0 findings: `robots.txt` returns 403, no sitemap, CSP is report-only, no X-Frame-Options / nosniff / Referrer-Policy, AR mode has no Arabic content, AR home page overflows at 1440 px, invented "300+ customers" and fake reviews | Found in today's audit |
| 4 | Phase numbers are now **identical** in TECHNICAL_GUIDE and PROMPT (P0–P8) | v1's PROMPT "Phase 1 — Stabilise" was the guide's "phase 0", which an agent would misread |
| 5 | New §6 **RBAC model** built from the owner's 16 role accounts | Owner request [HISTORY L29385-29401] |
| 6 | New modules with feature-by-feature parity tables: **SEO & AI-Search Suite** (OpenSEO, Elmo, Surfer-class), **Forms** (OpnForm, Formbricks, HeyForm, Form.io, OhMyForm, Formizee), **AI Operator** (Instinct/OpenInstinct-class, constrained), **YouTube Growth** (OpenIQ/vidIQ-class), **Ad Intelligence** (Spyglass/BigSpy-class), **Content Studio media** (Pollinations / MoneyPrinterTurbo off-host), **MCP server** | The owner said v1 skipped OpenSEO, OpenForm and Instinct. All three are now specified, with what is adopted, reduced or rejected, and why |
| 7 | Every spec the history already wrote for the 7 pending features is reconciled here (tables, thresholds, routes), with the **defects in that spec** listed (§9) | Prevents an agent from copying the history's bugs |
| 8 | New §10 **known defects in code delivered in the history** | Several delivered files reference routes that don't exist, which will crash in production |
| 9 | New §12 **QA catalogue**: test cases and use cases for every button, CRUD, configuration and integration, run per role on staging only | Owner request [HISTORY L29385]. Also the root-cause fix for the fixtures |
| 10 | New §15 **contradiction register** | The history contains 3 Laravel versions, 6 lead-scoring models, 2 status pipelines and 2 colour palettes |

### 0.2 The five things that matter more than any new feature

1. **Tests are writing to production right now.** [LIVE-2026-12-08] `/plans` renders 1,276 plan cards: 1 real ("Free", $0) and 1,275 fixtures. By family: `E2E Sprint6 Fixture` 409, `Composer` 233, `Analytics` 218, `Campaign` 184, `Calendar` 179, `YouTube` 34, `Snapchat` 18. Names end in a `uniqid()` hex suffix. Families keep being added, so a test runner (or a scheduled job) is pointed at the production DB today. **Stop the source before cleaning the data** (§11.4), or the cleanup is undone by the next run. The owner's 16 `@sm-marketing.local` role accounts [HISTORY L29386] must be created on **staging**, never production.
2. **Deployment gap.** [HISTORY L990, L1344] 7 features committed and tested but never uploaded (CSV import, OSM leads, contact guide, n8n webhooks, the 503 fix `6374941`, Fandaqah module fit, Module C). Earlier counts: 295 files and 18 migrations pending. Shipping is the bottleneck, not features. Every phase ends "deployed and smoke-tested on the live URL".
3. **The public site is an unconverted template, and parts of it are invented.** [LIVE-2026-12-08] See §1.1. Invented statistics ("300+ Our Customers") and five identical fake testimonials about an "XYZ Pro" phone break decision D5 and damage credibility with every lead the campaign module brings in.
4. **Two UI shells.** [HISTORY / VERIFY-IN-REPO] `kode/resources/views/prospects/layout.blade.php` is a standalone top-nav page loading `https://cdn.tailwindcss.com`. One system means one admin layout and one sidebar on the template's existing CSS.
5. **Secrets in the history.** [HISTORY] An exposed `crm.fandaqah.com` key in git history (L7966-7990), default admin credentials in a brief (L185), a demo login (L28239), and **16 plaintext role passwords** (L29386-29401). Rotate all of them, never commit any of them, and never reuse those passwords on production accounts.

---

## 1. Ground truth

### 1.1 Public site [LIVE-2026-12-08]

| Area | Route | Status | Finding |
|---|---|---|---|
| Home | `/` | 200, 136 KB | Copy is a credit-card template: "Discover th power of our secure an rewarding credit cards" ×6/×23. "Wealth Management", "Life Planning". "Optimization Engine Rank" card ×5 identical. "Design visually appealing…" ×5. "AI Content Generation" ×6. **"300+ Our Customers"** (invented, duplicated). FAQ is travel lorem ("dragon's blood trees in Yemen", Morbi aliquam…). Team heading with no people. Pricing tabs MONTHLY/YEARLY/UNLIMITED show **"No Data Found !!" ×3** even though `/plans` has 1,276 plans. **5 identical reviews of an "XYZ Pro" phone** (Sam Wister ×2, Charles Lucas, Winstar, Mac foster). 4 blog teasers dated 31 Aug 2026. Footer copyright `@@@@`. 15 dead anchors (`@@`, `javascript:`, `#`), and `/@@@` returns 404. "Why Feedswiz" (second brand). "Intregration" ×2, "Instragram" ×3 |
| Plans | `/plans` | 200, **8,324,658 B, 10.6 s** | 1 real + 1,275 fixtures (see §0.2). Subscribe goes to `/user/purchase/free` |
| Login / Register / Forgot | `/login`, `/register`, `/forgot-password` | 200 | Side panel "bare metal server at the lowest prices" ×4. Images `/default/image/550x310`. Register needs name, username, email, phone, country |
| Admin login | `/admin` | 200 | Footer `@@@@` |
| Health | `/admin/health` | 302 to `/admin` (login) | **Changed since v1**: it is auth-gated now, not erroring. `/admin/health.json` returns 404 |
| Prospect analytics | `/admin/prospects/analytics` | 302 to login | Finding 141 can only be re-tested authenticated |
| Installer | `/install` | **423 Locked** | Correctly locked |
| robots | `/robots.txt` | **403 Forbidden** (Apache) | Crawlers can't read rules. Fix the file permission or `.htaccess` |
| Sitemap | `/sitemap.xml` | 404 | Missing |
| Landing pages | `/lp`, `/webhooks/whatsapp`, `/api` | 404 | Module C routes are not live, which confirms the deployment gap |
| Blogs | `/blogs`, `/blogs/{slug}` | 200 | Template posts: `we-launch-pulsar-template-this-week`, `template-this-week`, `AI-content`, `social-posting` |
| Services | `/services/{slug}/{uuid}` | 200 | 7 cards. "Feed Analytic" is duplicated under two UUIDs (`163e9a85…`, `ffa670e2…`) |
| Integrations | `/integrations/{slug}/{uuid}` | 200 | facebook, **instragram** (typo slug), linkedin, twitter. All four cards say "Discover the future of Linkedin" |
| Legal | `/pages/{terms-and-conditions,cookies-policy,privacy-policy}` | 200 | Present. Not reviewed for PDPL/GDPR content |
| Language | `/language/change/ar` | 302 | Sets `<html dir="rtl">`, but **every CMS string stays English**. AR home at 1440 px has `scrollWidth` 1468 (horizontal scroll). AR 390 px and EN 390/1440 px have no overflow. The toggle shows raw codes `ar`/`en` |
| Currency | `/currency/change/{USD,SAR,AED,EUR,GBP}` | 302 | Works |
| SEO meta | all | — | `description="demo description"`, `keywords="demo"`, `og:locale="en_En"` (invalid; should be `en_US`/`ar_SA`), `twitter:title="Home"`, `robots="follow"`, canonical has no trailing slash, **no hreflang**, no OpenGraph image other than the logo |
| Security headers | all | — | HSTS present (1 y). **CSP is `Report-Only`** (`report-uri /csp-report`, `img-src *`). No `X-Frame-Options`/`frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy`. CSP allows Paystack and PayPal frames, so those are the gateways in use. Cookies: `XSRF-TOKEN` secure/lax, session httponly/lax, but **the session cookie has no `secure` flag** in the header sample [VERIFY-IN-REPO `SESSION_SECURE_COOKIE`] |

### 1.2 Modules built on top of the template [HISTORY]

| Module | Key files (under `kode/`) | Status per history |
|---|---|---|
| Competitor Watch | `Admin/CompetitorController.php`, `Support/Competitors/ScanRunner.php`, `Console/Commands/ScanCompetitorsPending.php`, `Models/Competitor.php` | Async scan, lock and scheduler fallback committed `6374941` on `fix/n8n-webhook-setup` (L750). 67 competitor tests + 1 lock test (L754). Stale-lock patch requested (L804-827). Earlier broken page: `/admin/competitors/{id}/keywords` (L188) [VERIFY-IN-REPO] |
| Prospect Intelligence: leads, analytics | `ProspectIntelligenceController.php`, `Concerns/RendersProspectPages.php` | **Finding 141** analytics 500. **Finding 142** 1425 px on a 390 px phone (L1057-1103) |
| People Finder (OSM) | `PeopleFinderController.php`, `Support/Prospects/PeopleSearch.php`, `config/people_search.php`, `views/prospects/finder.blade.php` | Duplicate-company fix delivered (L4935-4985) |
| Job Changes | `JobChangeController.php`, `Models/Prospects/JobChange.php`, table `pi_job_changes` (migration `2026_11_11_100000_create_pi_job_changes.php`), `routes/prospect_intelligence.php` | Delivered as 12 files in chat. **Has route-name defects** (§10) |
| Browser extension (MV3) "Dyafa Leads" | `resources/extension/{manifest.json,popup.html,popup.js}` to `public/extension/dyafa-leads.zip` | Delivered **without `background.js` and icons** (manifest references them). §10 |
| CSV import | — | Batches of 10–100 rows, no timeout |
| Module C: campaigns and landing pages | `CampaignController`, `LandingController`, `Support/Prospects/{CampaignEngine,CampaignLinks}`, `Models/Prospects/{Campaign,CampaignLead,CampaignEvent}`, `config/landing_campaigns.php`, migration `2026_11_10_110000_create_campaign_landing_pages.php`, `views/landing/*` (4), `assets/global/css/landing.css` | Templates (incl. "Fandaqah demo request"), forms, QR PNG/SVG, UTM pinning, first/last touch, dedup by email/mobile, scoring **opened 10 / clicked 20 / 60 s stay 30 / form 50 / preferred date 80, hot at 70, single alert**, honeypot, minimum fill time, server-side 60-s validation, CSV formula neutralisation, AR/RTL (an 11,260 px Arabic bug was caught in QA). **2,230 tests passing** (L1253). Needs `composer install` for the QR library (L1317) |
| Automation (n8n) | Automation → Settings. 7 webhook URLs auto-derived into a dropdown, live check, token generator | Commit `655d487` (L1152). 7 workflow JSONs `01-lead-capture` … `07-crm-export` (L7899-7906) |
| Fandaqah module fit | Scores leads against 24 PMS modules | Delivered (L1216) |
| Installer | `/install` | Exists, locked (423) |
| Tooling | `verify.sh`, `php artisan fandaqah:check-links` | Exist |
| Existing admin routes seen in history | `/admin/linkedin-agent/outreach` (L22472) | [VERIFY-IN-REPO]: what this module is and whether it scrapes LinkedIn (D4) |

Branch per history: `fix/n8n-webhook-setup`. Later commits listed as expected: `f12022d`, `eb29205`, `209ecfb`, `26a6558` (L7636) [VERIFY-IN-REPO].

### 1.3 Specified but not built [HISTORY L5948-8233, L18116-18123]

The owner requires **all seven**, "not just the recommended two" (L18116):

1. Saved People Finder searches re-run on a schedule, feeding Job Changes
2. One-click work-email lookup (Hunter / Snov / Tomba)
3. More than 10 People Finder results (pagination)
4. Rank Tracker (keyword × competitor daily, history charts, top-3 alerts)
5. Lead events beyond landing pages, a live lead counter, and a top-bar **Create ▾** dropdown
6. CRM export to HubSpot / Zoho (OAuth)
7. WhatsApp shared inbox linked to leads

Also requested and not built: follow-up sequences 1h/24h/72h (L1280), health pill (L1123), Meta Ad Library (L1281), SEO/AEO/GEO toolbox (L21114), media generation (L21427), MCP server (L12199, L21850), and the modules in §7 that come from the owner's role list.

### 1.4 Security debt [HISTORY]

- Rotate the `crm.fandaqah.com` key **today**, purge it with `git filter-repo`/BFG, and force re-clone (L7966-7990).
- Rotate every credential that appeared in chat: the admin credentials (L185), demo login (L28239) and 16 role passwords (L29386-29401). Production accounts get unique passwords from a manager, and 2FA for admins.
- The canonical host is undecided: `sm-marketing.alwaysdata.net` vs `dyafa.fandaqah.com` (the extension and post-deploy checks use the latter, L5610, L5893). OAuth redirect URIs, QR codes and landing links all depend on this answer (§16 Q1).
- The pasted OpenIQ Settings page echoed API keys back in plain text (L15916). Never show secrets after save (§5.2).

---

## 2. Decision log (binding)

These override every "rebuild everything" instruction in the history.

| ID | Decision | Consequence |
|---|---|---|
| D1 | **No new frontend stack.** No Livewire, Filament, Inertia, React/Vue rewrite, Tailwind CDN or static SPA | Extend Blade + Alpine.js and the template's CSS and icons. The static "Dyafa Marketing OS frontend package" with a localStorage store and fake auth (L8235-9284) is **rejected**. A Laravel 10 → 11 upgrade is a separate scoped project |
| D2 | **Digital signage is a separate product** (`sm-signage`) | Not in this repo |
| D3 | **PMS features live in `fandaqah-core`** | Night audit, OTA/channel manager, housekeeping, POS, HR, accounting, payments for bookings: no. Hotel roles get a **Hospitality bridge** (§7.13): read-only KPIs via API, deep links and SSO later |
| D4 | **No scraping of search engines or social sites, and no proxy rotation** | SERP via Serper / SerpApi / Brave / DataForSEO. Ads via official ad libraries. YouTube via the Data API (no yt-dlp). AI-answer visibility via official model APIs (no browser scraping of ChatGPT and similar). LinkedIn: no profile scraping. **OpenSERP is excluded** because it scrapes engines (§5.3) |
| D5 | **No invented data** | No "900M profiles", "300+ customers", fake reviews, demo seeds in production, or `Math.random()` analytics. Show real per-provider counts only |
| D6 | **No root installer, Docker or Supervisor on alwaysdata** | Use `/install`, alwaysdata Let's Encrypt and the scheduler-driven queue drain (§11.3) |
| D7 | **Email opens earn 0 points** | Score clicks, replies, page time, form actions and WhatsApp replies. Opens may be *recorded* as events, never *scored* |
| D8 | **One admin shell** | Every module renders inside the main admin layout and the config-driven sidebar |
| D9 | **Every integration is optional** | A missing key shows a "Not configured" state with a link to the Integration Hub and returns HTTP 200, never 500 |
| D10 | **Heavy or long-running work runs off-host** | Video rendering (MoneyPrinterTurbo), voice/telephony, headless browsers, local LLMs (Ollama) and crawlers above the §8.13 limits run on an external worker over HTTP with a token. Menu items are hidden when the worker URL is unset |
| D11 *(new)* | **Tests never touch production** | DB guard in `TestCase`, E2E runner pinned to a `*_testing`/staging DB, and fixture seeders that abort in production (§11.4) |
| D12 *(new)* | **Feature flags default OFF** | Each new module is switched on after its live smoke test passes |
| D13 *(new)* | **Clone features, not brands** | Never reproduce another product's name, logo or copy (Instinct, OpenSEO, vidIQ and others). Adopt open-source code only after a licence check. **AGPL** projects (OpnForm core, Formbricks core, HeyForm) can't be pasted into this codebase without AGPL obligations, so reimplement the behaviour instead |
| D14 *(new)* | **No autonomous money movement or impersonation** | The AI Operator may not pay, sign, place calls or send messages without per-action approval, and never spoofs caller ID, sender names or SIP routes (L22205, L25627) |

---

## 3. Target architecture

```
                        ┌──────────────────────────────────────────────┐
 Public website ───────▶│  Template frontend (CMS, AR/EN, RTL)          │
 Landing pages /lp ────▶│  Module C renderer + Forms renderer /f/{slug} │
                        └───────────────┬──────────────────────────────┘
                                        │ same Laravel app (kode/)
                        ┌───────────────▼──────────────────────────────┐
 Users by role ────────▶│  ONE admin layout + config-driven sidebar     │
                        │  Top bar: Create ▾ · Search · Live leads ·    │
                        │  Health pill · Notifications · Lang/Currency  │
                        ├───────────────────────────────────────────────┤
                        │  Modules (routes + controller + service + jobs│
                        │  + views + permissions + menu entry + flag)   │
                        │  Social · Leads · Campaigns · Forms · Inbox · │
                        │  Intelligence · SEO & AI Search · Content     │
                        │  Studio · YouTube · Automation · AI Operator ·│
                        │  Hospitality bridge · CMS · Billing           │
                        ├───────────────────────────────────────────────┤
                        │  Platform services                            │
                        │  ConnectorRegistry · CredentialVault ·        │
                        │  HealthService · AiRouter · UsageLedger ·     │
                        │  ActivityLog · Notifications · Features ·     │
                        │  Consent/Quiet-hours · Public API + MCP       │
                        ├───────────────────────────────────────────────┤
                        │  Queue (database) · Scheduler · Cache · MySQL │
                        └───────────────┬──────────────────────────────┘
                                        │ HTTPS only, all optional
       ┌──────────┬──────────┬──────────┼──────────┬──────────┬──────────┐
    SERP APIs  Email-find  WhatsApp/SMS CRM OAuth  AI providers Ad/YouTube
    DataForSEO GSC/IndexNow n8n         Payments   Off-host worker (D10):
                                                   video · voice · browser · Ollama
```

### 3.1 Module contract (a module missing any row is not done)

| Piece | Rule |
|---|---|
| Routes | In the admin group, named `{module}.{action}`, behind `auth` + `can:` (or a policy) |
| Controller | Thin. FormRequests for validation. Anything over about 2 s of work dispatches a job |
| Service | `app/Support/{Module}/` (matches the existing `Support/Prospects`, `Support/Competitors`) |
| Jobs | Idempotent, `ShouldBeUnique` where double runs harm, `$tries`, `backoff()`, `failed()` |
| Views | Extend the one admin layout. 390 / 414 / 768 / 1440 px. AR/RTL with Arabic strings, not just `dir` |
| Permissions | Seeded idempotently via the repo's mechanism [VERIFY-IN-REPO]. Mapped to roles in §6 |
| Menu | One entry in `config/sidebar.php`, no Blade edits |
| Connector deps | Declared, so the page shows "Not configured" |
| Health | Optional `HealthCheck` |
| Usage/cost | Paid provider calls go through `UsageLedger` (§5.5) with a per-user/month cap |
| Flag | `config/features.php` key, default OFF |
| Tests | Feature test per route group, unit per service, `Http::fake()` for every external call, 403 test for one forbidden role |
| QA catalogue | Use cases + test cases appended to `docs/qa/{module}.md` (§12) |
| Docs | `docs/modules/{module}.md`: purpose, tables, env keys, schedule, formulas |

---

## 4. Unified sidebar

### 4.1 Information architecture

Groups collapse. Items are filtered by permission (§6), hidden when their feature flag is off, and show a "Not configured" dot when no required connector is set. Rule from the history: never flat-list 20+ items (L21156). Sub-items open as a second level.

```
OVERVIEW
  Dashboard                        KPI cards per role (§6.3)
  System Health                    full page behind the top-bar pill

SOCIAL                             existing BeePost features: keep, relink
  Accounts & Platforms             FB/IG/X/LinkedIn/YouTube/Snapchat per template drivers
  Compose & Posts
  Calendar / Schedule
  Social Analytics
  Social Listening (P7)            mentions via official APIs only

CONTENT STUDIO                     (AiRouter, §5.4)
  AI Writer (Feedswiz)             existing AI templates
  Images                           OpenAI/Pollinations/Flux providers
  Video (P8, off-host)             MoneyPrinterTurbo worker; hidden if unset
  Voiceover (P8, off-host)         Edge TTS/Pollinations audio
  Media Library                    Unsplash · GIPHY · Canva where configured
  My Assets                        generated_assets history

LEADS
  Leads                            live counter badge
  People Finder                    paginated
  Saved Searches                   scheduled re-runs
  Job Changes                      pending badge
  Email Lookup                     Hunter/Snov/Tomba
  Import (CSV)
  Lead Analytics                   Finding 141 fixed
  Browser Extension                download + token

CAMPAIGNS
  Campaigns & Landing Pages        Module C
  Forms (P7)                       OpnForm/Formbricks-class builder
  QR Codes & UTM Builder
  Follow-up Sequences              1h/24h/72h
  Email Broadcasts (P7)            newsletters to consented contacts

INBOX
  WhatsApp Inbox                   unread badge
  Bot Rules (P7)                   keyword/FAQ auto-replies, hand-off

INTELLIGENCE
  Competitor Watch
  Rank Tracker
  Ad Library                       Meta Ad Library + TikTok Commercial Content API
  YouTube Growth (P7)              vidIQ-class via YouTube Data API

SEO & AI SEARCH (P6)               OpenSEO/Elmo-class, §7.9
  SEO Dashboard
  Keyword Research ▸               research · saved library · clusters · striking distance
  Site Audit
  On-Page & Content ▸              on-page keywords · content optimizer · briefs · internal links
  Domain & Backlinks ▸             domain overview · backlinks · link gap
  Local SEO ▸                      local pack · rank grid · GBP audit · reviews
  AI Visibility ▸                  prompts · runs · share of voice · citations · fan-out · opportunities
  AEO / GEO / SXO Checkers
  Search Console                   performance · URL inspection · IndexNow
  Audit Center                     SEO/AEO/GEO/SXO scores, reports

AUTOMATION
  n8n Workflows                    7 webhooks
  Webhooks Log
  CRM Sync                         HubSpot / Zoho
  AI Operator (P8)                 approvals inbox, tasks, tools, budgets, §7.12

HOSPITALITY (bridge to fandaqah-core, §7.13)
  Property KPIs                    read-only via API
  Open Fandaqah PMS ↗              deep link (night audit, housekeeping live there)

WEBSITE (CMS)                      existing template admin: keep
  Pages · Blogs · Services · Integration pages · FAQ · Team · Reviews · Menus · SEO meta

BILLING
  Plans · Subscriptions · Payment Gateways · Affiliates · Usage & Credits

SETTINGS
  Integration Hub                  every credential lives here
  AI Providers                     AiRouter order, models, budgets
  General · Languages · Currencies · Email/SMTP · SMS · Consent & Quiet Hours
  Users · Roles & Permissions
  API Tokens & MCP (P8)
  Activity Log
  System                           installer status, cache, queue, cron, version, feature flags
```

**Create ▾** (top bar, same registry and permission filter): New post · New campaign · New landing page · New form · Import leads · New saved search · Add competitor · Add keyword · New sequence · New broadcast · New audit. The history's spec also listed New Lead / Company / Person / Task (L7049-7069). Include only routes that exist [VERIFY-IN-REPO].

### 4.2 `config/sidebar.php`

```php
<?php
// kode/config/sidebar.php
return [
    'groups' => [
        [
            'key'   => 'overview',
            'label' => 'sidebar.overview',               // translation key (EN + AR)
            'items' => [
                ['key' => 'dashboard', 'label' => 'sidebar.dashboard', 'route' => 'admin.dashboard',
                 'icon' => 'las la-home', 'permission' => 'dashboard.view'],
                ['key' => 'health', 'label' => 'sidebar.health', 'route' => 'admin.health.index',
                 'icon' => 'las la-heartbeat', 'permission' => 'system.health.view',
                 'badge' => \App\Support\Sidebar\Badges\HealthBadge::class],
            ],
        ],
        [
            'key'   => 'leads',
            'label' => 'sidebar.leads',
            'items' => [
                ['key' => 'leads', 'label' => 'sidebar.leads_list', 'route' => 'prospects.index',
                 'icon' => 'las la-user-friends', 'permission' => 'leads.view',
                 'badge' => \App\Support\Sidebar\Badges\NewLeadsBadge::class],
                ['key' => 'email_lookup', 'label' => 'sidebar.email_lookup', 'route' => 'prospects.email-lookup.index',
                 'icon' => 'las la-at', 'permission' => 'leads.email_lookup',
                 'feature' => 'email_lookup',
                 'requires' => ['hunter', 'snov', 'tomba'],        // any one configured = OK
                 'active' => ['prospects.email-lookup.*']],
                // …
            ],
        ],
        // seo group example with children (second level)
        [
            'key' => 'seo', 'label' => 'sidebar.seo', 'feature' => 'seo_suite',
            'items' => [
                ['key' => 'seo_keywords', 'label' => 'sidebar.seo_keywords', 'route' => 'seo.keywords.index',
                 'icon' => 'las la-key', 'permission' => 'seo.keywords.view',
                 'children' => [
                     ['key' => 'seo_kw_research', 'label' => 'sidebar.seo_kw_research', 'route' => 'seo.keywords.research', 'permission' => 'seo.keywords.view'],
                     ['key' => 'seo_kw_saved',    'label' => 'sidebar.seo_kw_saved',    'route' => 'seo.keywords.saved',    'permission' => 'seo.keywords.view'],
                 ]],
            ],
        ],
    ],

    'create_menu' => [
        ['label' => 'create.post',     'route' => 'user.post.create',           'permission' => 'posts.create'],
        ['label' => 'create.campaign', 'route' => 'prospects.campaigns.create', 'permission' => 'campaigns.create'],
        // …
    ],
];
```

Icons: use the set the template ships (Line Awesome classes `las la-*` are likely [VERIFY-IN-REPO]). Don't add a second icon library. The history's Font Awesome (`fa-*`) and Heroicons snippets (L21162, L21699) must be translated to the template's set.

### 4.3 `SidebarBuilder`

```php
<?php
declare(strict_types=1);
// kode/app/Support/Sidebar/SidebarBuilder.php
namespace App\Support\Sidebar;

use App\Support\Features\Features;
use App\Support\Integrations\ConnectorRegistry;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Route;

final class SidebarBuilder
{
    public function __construct(
        private readonly ConnectorRegistry $connectors,
        private readonly Features $features,
    ) {}

    /** @return list<array{key:string,label:string,items:list<array<string,mixed>>}> */
    public function build(?Authenticatable $user): array
    {
        if ($user === null) {
            return [];
        }
        $groups = [];
        foreach (config('sidebar.groups', []) as $group) {
            if (isset($group['feature']) && ! $this->features->enabled($group['feature'])) {
                continue;
            }
            $items = $this->items($group['items'] ?? [], $user);
            if ($items !== []) {
                $groups[] = ['key' => $group['key'], 'label' => __($group['label']), 'items' => $items];
            }
        }
        return $groups;
    }

    /** @param list<array<string,mixed>> $items */
    private function items(array $items, Authenticatable $user): array
    {
        $out = [];
        foreach ($items as $item) {
            if (! $this->visible($item, $user)) {
                continue;
            }
            $children = $this->items($item['children'] ?? [], $user);
            $out[] = $item + [
                'label'       => __($item['label']),
                'url'         => route($item['route']),
                'is_active'   => $this->isActive($item) || array_filter(array_column($children, 'is_active')) !== [],
                'needs_setup' => ! $this->requirementsMet($item),
                'badge_value' => $this->badge($item, $user),
                'children'    => $children,
            ];
        }
        return $out;
    }

    private function visible(array $item, Authenticatable $user): bool
    {
        if (! Route::has($item['route'])) {
            return false;                       // never render a broken link
        }
        if (isset($item['feature']) && ! $this->features->enabled($item['feature'])) {
            return false;
        }
        return empty($item['permission']) || $user->can($item['permission']);
    }

    private function isActive(array $item): bool
    {
        return request()->routeIs(...($item['active'] ?? [$item['route'], $item['route'] . '.*']));
    }

    private function requirementsMet(array $item): bool
    {
        if (empty($item['requires'])) {
            return true;
        }
        foreach ((array) $item['requires'] as $key) {
            if ($this->connectors->isConfigured($key)) {
                return true;
            }
        }
        return false;
    }

    private function badge(array $item, Authenticatable $user): ?int
    {
        if (empty($item['badge'])) {
            return null;
        }
        return Cache::remember(
            "sidebar:badge:{$item['key']}:{$user->getAuthIdentifier()}",
            60,
            fn (): int => app($item['badge'])->count($user),
        );
    }
}
```

Wire it with a View Composer on the real admin layout [VERIFY-IN-REPO the layout name]. The Blade partial only loops. Collapsed icon mode keeps its state in `localStorage` (inside try/catch) and shows labels as tooltips. `dir="rtl"` mirrors the side. Below 992 px it opens as an off-canvas drawer. The admin layout's top bar hosts Create ▾, the live lead counter (Alpine, polls every 15 s), the health pill and notifications.

**Hiding a menu item is cosmetic.** Every route still needs `can:` or a policy. A test requests each hidden URL directly and expects 403 (§12).

---

## 5. Integration Hub, AI router, usage ledger

### 5.1 Principles

- **One page** (Settings → Integration Hub): cards by category. Status: Not configured / Connected / Error / Degraded. Shows last test time and Configure / Test / Disconnect.
- Credentials are **encrypted in the DB**, with `.env` as the fallback. Admins rotate keys without SSH.
- Every outbound call uses `Http::timeout()->retry()` behind a **circuit breaker**: 5 failures in 10 minutes marks the connector degraded for 15 minutes. Cache results where the provider allows it.
- URL-type settings are validated as absolute `https://` URLs (scheme + host). The history's OpenSERP field held a GitHub repo URL and failed with "URI must include a scheme and host" (L12577-12586). The form detects that mistake and says so.
- Each connector's `test()` feeds the health pill and the post-install checklist.

### 5.2 Contract and storage

```php
<?php
declare(strict_types=1);
namespace App\Support\Integrations;

interface Connector
{
    public function key(): string;                 // 'serper'
    public function label(): string;               // 'Serper (Google SERP API)'
    public function category(): string;            // search|email|messaging|crm|ai|social|automation|payments|media|seo|ads|video|worker
    /** @return list<array{name:string,label:string,type:string,secret:bool,env:?string,rules?:string}> */
    public function fields(): array;
    public function isConfigured(): bool;
    public function test(): ConnectorResult;       // cheap, read-only call
    public function docsUrl(): ?string;
    public function costHint(): ?string;           // e.g. 'Serper: ~$0.30 / 1,000 queries' (check provider page)
}
```

```php
Schema::create('integration_credentials', function (Blueprint $t) {
    $t->id();
    $t->string('connector', 64)->unique();
    $t->text('payload');                                 // cast: 'encrypted:array'
    $t->string('status', 20)->default('unknown');        // unknown|ok|error|degraded
    $t->text('last_error')->nullable();
    $t->timestamp('last_tested_at')->nullable();
    $t->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
    $t->timestamps();
});
```

`CredentialVault::get('serper', 'api_key')` reads the DB first, then `config('services.serper.api_key')`. Secrets never go back to the browser; forms show `••••last4`. **APP_KEY warning:** changing it makes credentials unreadable. The installer must never regenerate it, and backups must include it.

### 5.3 Connector catalogue

Check each provider's current pricing before committing. Prices below come from the history and are only a hint.

| Category | Connector | Used by | Env keys | Notes |
|---|---|---|---|---|
| SERP | Serper | Rank Tracker, Competitor Watch, SEO suite | `SERPER_API_KEY` | Primary. History: ~$0.30/1k, 2,500 free (L7699-7748) |
| | SerpApi | same | `SERPAPI_API_KEY` | Fallback (~$50/5k) |
| | Brave Search API | same | `BRAVE_SEARCH_API_KEY` | Fallback (~2k/mo free). **Wire it in the service**; the history spec listed it without wiring it (L6807) |
| | DataForSEO | SEO suite: keyword metrics, backlinks, domain, AI Overview, local | `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD` | Pay-per-use. Backlinks needs a separate ~$20/mo subscription (L29087) |
| | ~~OpenSERP~~ | — | — | **Excluded (D4)**: self-hosted engine scraper. Migrate any existing OpenSERP setting to Serper and show a notice |
| SEO data | Google Search Console (OAuth) | Search Console, striking distance | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Free. 16 months of data. URL Inspection max 10 URLs/call |
| | GA4 Data API | dashboards | same OAuth | Optional |
| | PageSpeed Insights | Site Audit CWV | `PAGESPEED_API_KEY` | Free key |
| | IndexNow | submit changed URLs to Bing/Yandex | `INDEXNOW_KEY` (generated) | Free. Google doesn't use it |
| | CrawlGraph / Common Crawl | link gap (optional) | `CRAWLGRAPH_URL` | Open data. Off-host |
| Email lookup | Hunter | Email Lookup | `HUNTER_API_KEY` | Waterfall order configurable |
| | Snov.io | | `SNOV_CLIENT_ID`, `SNOV_CLIENT_SECRET` | |
| | Tomba | | `TOMBA_API_KEY`, `TOMBA_SECRET` | |
| Messaging | WhatsApp Cloud API (Meta) | Inbox, Sequences, Bot rules, AI Operator channel | `WHATSAPP_PROVIDER`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_BUSINESS_ACCOUNT_ID` | Driver pattern: meta / 360dialog / twilio / msg91. Templates required outside the 24 h window. `X-Hub-Signature-256` uses the **app secret** |
| | SMS (KSA-first) | Sequences, OTP | `SMS_PROVIDER` (taqnyat / msegat / oursms / rasil / twilio), `SMS_API_KEY`, `SMS_SENDER_NAME`, `SMS_PROMOTIONAL_SENDER_NAME` | KSA rules in §8.12 |
| | SMTP / transactional | notifications, sequences, broadcasts | `MAIL_*` | Existing. Brevo/Mailgun optional |
| CRM | HubSpot (OAuth) | CRM Sync | `HUBSPOT_CLIENT_ID`, `HUBSPOT_CLIENT_SECRET`, `HUBSPOT_REDIRECT_URI` | Redirect on canonical `APP_URL` |
| | Zoho CRM (OAuth) | CRM Sync | `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REDIRECT_URI`, `ZOHO_DC` | Data centre `.com/.eu/.sa/.in` configurable (`zohoapis.{dc}`) |
| | fandaqah-core | Module fit, Hospitality bridge | `FANDAQAH_API_URL`, `FANDAQAH_API_TOKEN` | API only (D3) |
| Automation | n8n | 7 workflows | `N8N_URL`, `N8N_API_KEY`, `N8N_WEBHOOK_SECRET`, `N8N_CALLBACK_SECRET` (≥ 32 chars), `N8N_ENABLED` | HMAC-verify callbacks. Don't double-schedule jobs that the Laravel scheduler already runs (§15) |
| Social | FB/IG Graph, X, LinkedIn, YouTube, Snapchat (template drivers) | Social module | per template [VERIFY-IN-REPO] | Surface their status in the Hub |
| Ads | Meta Ad Library API | Ad Library | `META_AD_LIBRARY_TOKEN` | Official only. Needs a Meta developer app + identity confirmation |
| | TikTok Commercial Content API | Ad Library | `TIKTOK_CCA_CLIENT_KEY`, `TIKTOK_CCA_CLIENT_SECRET` | Researcher/commercial access approval required |
| | Google Ads Transparency | Ad Library | — | **No official API**: show a deep link per advertiser instead of scraping (D4) |
| Video | YouTube Data API v3 | YouTube Growth | `YOUTUBE_API_KEY` (+ OAuth for owned-channel analytics) | Quota 10k units/day default. No yt-dlp (D4) |
| Media | Unsplash, GIPHY, Pexels | Media Library, video worker | `UNSPLASH_ACCESS_KEY`, `GIPHY_API_KEY`, `PEXELS_API_KEY` | Attribution rules |
| | Canva Connect | Media Library | Canva app credentials | Optional |
| AI | OpenAI (existing template setting) | AI Writer | existing | Keep working as-is |
| | OpenRouter / Gemini / Groq / Mistral / Cerebras | AiRouter | `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `MISTRAL_API_KEY`, `CEREBRAS_API_KEY` | Free tiers have strict, changing limits. The history disagrees (Groq 1k vs 14.4k RPD) so read the live dashboard |
| | Pollinations (text, image, audio) | AiRouter | `POLLINATIONS_API_KEY` | Now key-based. Anonymous is about 1 req/15 s. **Never send personal or customer data**, and never put the key in image URL query strings (L13790) |
| | Ollama / vLLM (external box) | AiRouter | `OLLAMA_URL`, `OLLAMA_MODEL` | D10: off-host only |
| Worker (D10) | Off-host media/voice/browser worker | Video, Voiceover, AI Operator browser tools, big crawls | `MEDIA_WORKER_URL`, `MEDIA_WORKER_TOKEN` | Contract in §8.13. Menu hidden when unset |
| Payments | Existing gateways (Paystack, PayPal seen in CSP) | Plans | existing | Keep |
| | HyperPay / Tabby / Tamara (only if KSA billing needs them) | Billing | `HYPERPAY_*`, `TABBY_*`, `TAMARA_*` | Signature verification + idempotency mandatory |
| Health | Uptime monitor | `/admin/health.json` | `HEALTH_TOKEN` | Bearer token |

### 5.4 AiRouter (one entry point for every AI call)

```php
interface TextProvider  { public function complete(AiRequest $r): AiResponse; }
interface ImageProvider { public function generate(ImageRequest $r): ImageResult; }
interface AudioProvider { public function speak(TtsRequest $r): AudioResult; }   // P8, may be off-host
```

- The order comes from Settings → AI Providers, for example `openai → openrouter → gemini → groq → pollinations → ollama(external)`. A **task class** picks the tier: `classify|summarize|caption|long_form|judge|tool_call|embedding`. Cheap tasks use small or free models. The judge and tool calls use the most reliable configured model.
- It falls through on timeout, 429 or 5xx. Never on 4xx validation errors.
- Every call writes `ai_usage(provider, model, task_class, tokens_in, tokens_out, cost_micros, latency_ms, status, user_id, feature)`, **never the prompt**. `ai_usage` feeds the **existing plan word/image token quotas**, so quotas are enforced in one place.
- Validation: prompts up to 2,000 chars, control characters stripped, empty rejected. Per-user `RateLimiter::for('ai', …)`. Responses cached by `hash(prompt, model, params)` for 24 h where deterministic.
- Keyless or anonymous endpoints are for demos only. They are never used for customer, guest, booking or financial data (L11724, L12190).

### 5.5 Usage ledger and credits

OpenSEO's metering model (provider cost × markup, L28783-28889) is adopted in reduced form.

- `usage_ledger(id, user_id, feature, connector, units, cost_micros, meta json, created_at)`. Every paid call (SERP, DataForSEO, email lookup, AI, WhatsApp template) writes one row.
- **Estimate before run**: SEO and rank-tracker actions show the projected cost first. Above a threshold (default $0.20) they need explicit confirmation (L29000-29012).
- Monthly caps per user and per feature, from plan settings. Exceeding a cap returns a friendly "limit reached" with HTTP 200.
- Billing markup is **OPEN** (§16 Q8). By default the ledger only records cost.

---

## 6. Roles and permissions (RBAC)

### 6.1 Roles requested by the owner [HISTORY L29386-29401]

Accounts in the history use `@sm-marketing.local`. Create them on **staging only**, with new passwords. The plaintext passwords in chat are burned.

| Role key | Owner label | Scope (permission bundles) | Notes |
|---|---|---|---|
| `admin` | Administrator | **all** | "fully all permissions allow no skip any" |
| `marketing_manager` | Marketing Manager | social.*, content.*, campaigns.*, forms.*, broadcasts.*, leads.*, intelligence.view, seo.*, youtube.*, automation.view, reports.* | Approves AI Operator actions in their scope |
| `marketer` | Marketer | social.*, content.*, campaigns.create/edit, forms.create/edit, leads.view, seo.view, youtube.view | No delete of others' items, no settings |
| `ads_intel` | adsspy | intelligence.ads.*, competitors.*, rank.view | Ad Library + Competitor Watch |
| `video_growth` | vidiq | youtube.*, content.video, content.images | YouTube Growth (§7.11) |
| `sales` | Sales | leads.*, inbox.*, sequences.view, crm.push, email_lookup.use | |
| `receptionist` | Receptionist | leads.create (walk-in), inbox.reply, campaigns.qr.view | Hotel front-desk lead capture. **No PMS** (D3) |
| `housekeeping` | Housekeeping (read-only) | hospitality.kpis.view | Bridge only (§7.13). Read-only |
| `viewer` | Viewer (read-only) | *.view on dashboards and reports | No exports with PII unless granted |
| `hotel_owner` | Hotel Owner | dashboard.owner, hospitality.kpis.view, reports.view, leads.view, campaigns.view | Owner KPI dashboard |
| `hotel_manager` | Hotel Manager | hotel_owner + campaigns.create, inbox.*, leads.* | |
| `ai_operator_manager` | instint Manager | operator.* (tasks, approvals, tools, budgets) | AI Operator (§7.12) |
| `email_marketing_manager` | email marketing Manager | broadcasts.*, sequences.*, forms.*, consent.manage | |
| `night_audit` | night audit Manager | hospitality.kpis.view, hospitality.link | **Night audit lives in fandaqah-core** (D3). This role sees the bridge and deep link only |
| `ecommerce_manager` | ecommerce Manager | **OPEN (§16 Q9)** | The repo has no e-commerce module. Until the owner answers: campaigns.*, forms.*, leads.view |
| `automation_manager` | bot automation Manager | automation.*, inbox.bot_rules.*, webhooks.*, n8n.* | |

### 6.2 Implementation rules

- Use the repo's permission system [VERIFY-IN-REPO: Spatie or template custom; admin vs user guards]. Permission names are `{module}.{action}`. The seeder is idempotent and production-safe (creates missing permissions and roles, and never removes permissions an admin granted by hand).
- A role is a bundle. A user may hold several roles. Data scoping: "own" vs "all" via policies (for example Marketer edits only items they own).
- Every role has a **landing dashboard** (§6.3) and a **403 test** for one forbidden module.
- PII exports (`leads.export`) and credential management (`integrations.manage`) are separate permissions, both logged in `activity_log`.

### 6.3 Role dashboards

| Role | First screen |
|---|---|
| admin | System health, setup checklist (§8.2), usage/costs, activity |
| marketing_manager / marketer | Scheduled posts, campaign funnels, hot leads, SEO score cards |
| sales / receptionist / hotel_manager | Live lead counter, my hot leads, inbox unread, today's follow-ups |
| hotel_owner / night_audit / housekeeping | Hospitality KPIs from fandaqah-core (occupancy, ADR, RevPAR, arrivals), plus lead pipeline for owner/manager |
| ads_intel / video_growth | New competitor ads, rank moves, channel/video scores |
| ai_operator_manager | Pending approvals, running tasks, spend vs budget |

---

## 7. Module specifications

Schemas list the minimum columns. Add `team_id`/`workspace_id` **only if** the repo already scopes by team [VERIFY-IN-REPO]. Don't introduce multi-tenancy as a side effect (§16 Q3). Reuse existing tables (`pi_job_changes`, `CampaignEvent`) instead of the parallel tables the history proposed (`job_change_events`, `lead_events`) unless REPO_MAP proves they're needed.

### 7.1 Saved searches → Job Changes (P3)

- `saved_people_searches(id, user_id, name, filters json{industry,location,title,seniority,company_size,keywords,exclusions}, frequency enum[daily,weekly,monthly] default weekly, run_day tinyint default 1, run_hour default 6, last_run_at, next_run_at, is_active, results_count, new_results_count, timestamps)`, index `(is_active, next_run_at)`.
- `saved_search_results(saved_search_id, prospect_id, first_seen_at, last_seen_at, is_new, notified)`, unique `(saved_search_id, prospect_id)`.
- `saved-searches:run` hourly → `RunSavedSearchJob` (unique per search) → provider search → upsert by email / profile URL / name+company → `DataService` emits `pi_job_changes` rows (company_change / title_change) → notification "N new / M changed" (mail + in-app).
- UI: "Save this search" modal (name, frequency, day, hour), list with Run now / Pause / Edit / Delete, results, Job Changes feed with Apply / Dismiss / Apply all.
- Fix from the history: `new_company_id` must resolve through the company lookup used by the People Finder duplicate fix, not stay null (L6203).

### 7.2 People Finder pagination (P3)

- Provider interface `search(array $filters, int $perPage, int $page): PageResult{results, has_more, total?}`. Per page up to **50**. UI options are **10 / 25 / 50** (the history offered 100 against a 50 cap, L6643). "Load more" and "Select all on page → Save to leads".
- Cache per `(filters_hash, page)` for 24 h. Show **real per-provider counts** only (D5).

### 7.3 Email Lookup (P3)

- `email_lookups(id, prospect_id null, full_name, domain, email null, status enum[found,not_found,error,rate_limited], provider, confidence, raw json, cost_credits, requested_by, timestamps)`.
- Waterfall across configured providers in admin order. Stop at the first hit with confidence ≥ threshold (default 70). Cache 30 days per `(name, domain)`. Monthly per-user credit cap via `usage_ledger`.
- **Domain resolution**: use the prospect's website/company domain field first. Never guess `slug(company).com` (the history's naive approach, L6514). If no domain is known, the button says "Add company website first".
- Row button, profile button, bulk action (queued). Result badges: found green / not found grey / error red / rate limited amber.

### 7.4 Rank Tracker (P4)

- `rank_keywords(id, keyword, country default 'sa', language default 'ar'|'en', device enum[desktop,mobile], is_active)`, `rank_targets(id, domain, label, is_own)`, `rank_snapshots(id, rank_keyword_id, rank_target_id, position null, url null, title null, serp_features json{featured_snippet,people_also_ask,local_pack,ai_overview}, provider, cost_micros, captured_on date)`, unique `(rank_keyword_id, rank_target_id, captured_on)`, `rank_alerts(id, rank_keyword_id, rank_target_id, type enum[entered_top_3,left_top_3,entered_top_10,left_top_10,big_drop,big_jump], old_position, new_position, notified_at)`.
- `rank-tracker:capture` daily at 05:00: **one SERP call per keyword** (top 100), parsed for every tracked domain. Provider failover serper → serpapi → brave. `rank-tracker:notify-alerts` hourly (the history never specified this command, so write it). A big move is ≥ 5 positions by default and configurable.
- Matrix colours: green ≤ 3, blue 4–10, grey 11–100, red = not in top 100. Inverted-Y trend chart, 7/30/90/365-day history, CSV export, "Not configured" without a SERP connector, cost estimate before adding keywords (§5.5).

### 7.5 Lead event stream, live counter, Create dropdown (P3)

- Extend the existing `CampaignEvent` model into the single event stream [VERIFY-IN-REPO]. Types (superset from L6943-6964): `landing_page_view, landing_page_submit, form_submit, qr_scan, email_sent, email_open (0 pts), email_click, email_reply, sms_sent, sms_reply, whatsapp_sent, whatsapp_reply, call_logged, meeting_booked, demo_requested, pricing_viewed, manual_note, status_change, score_change, job_change, email_lookup, import_created, api_created, webhook_received, extension_capture, crm_synced, task_created, task_completed`. The history's ENUM lacked `email_sent` (L7076), so it is added.
- **Canonical scoring = Module C as built** (§15 resolves the 6 variants): page/open view 0 (D7), click 20, 60 s stay 30, form 50, preferred date / booking intent 80, WhatsApp reply 40, email reply 40, meeting booked 80. **Hot at ≥ 70**, warm 40–69, cold < 40. One alert per lead per threshold crossing.
- `GET /admin/leads/live-count` → `{count, since}` = distinct leads with qualifying events in the last 24 h, cached 10 s. Alpine polls every 15 s. No websockets on shared hosting.

### 7.6 CRM Sync: HubSpot / Zoho (P3)

- `crm_connections(id, provider, account_label, tokens encrypted:array, expires_at, status, last_sync_at)`, `crm_export_jobs(id, provider, prospect_id, entity enum[lead,company,contact], external_id null, status enum[queued,syncing,synced,failed,skipped], error, attempts, timestamps)` unique `(provider, entity, prospect_id)`, `crm_field_maps(id, provider, local_field, remote_field, transform enum[none,lowercase,trim,e164,date_iso], is_required)`.
- OAuth connect from the Hub. Refresh tokens before expiry. **Upsert by email** (HubSpot: create, on 409 search by email, then PATCH). Status map hot→OPEN, warm→IN_PROGRESS, cold→UNQUALIFIED. `crm-export:sync` every 5 min drains up to 100 jobs, failing after 5 attempts. Manual "Send to CRM" and an auto rule "when lead becomes hot".
- Implement company/contact export fully; the history stubbed them as `/* similar */` (L7214).

### 7.7 Follow-up Sequences (P3)

- `sequences(id, name, trigger enum[lead_hot,form_submit,campaign_lead,manual], is_active)`, `sequence_steps(id, sequence_id, position, delay_minutes, channel enum[whatsapp,email,sms], template_ref)`, `sequence_enrollments(id, sequence_id, prospect_id, current_step, next_run_at, status, stopped_reason)`.
- Defaults 60 / 1,440 / 4,320 minutes (1 h / 24 h / 72 h). `sequences:tick` every minute. Stop on reply, won/lost, or opt-out. Quiet hours in the lead's timezone, and KSA rules (§8.12). Consent is checked before every send.

### 7.8 WhatsApp Inbox + Bot Rules (P4 / P7)

- `wa_conversations(id, wa_contact e164, prospect_id null, assigned_to null, status enum[open,pending,resolved,spam], last_message_at, last_message_preview, unread_count, tags json)`, `wa_messages(id, conversation_id, direction, type enum[text,image,video,document,audio,template,location,contact,interactive], body, media_url null, template_name, template_params json, wa_message_id unique, status enum[queued,sent,delivered,read,failed], sent_by null, error, timestamps)`, `wa_templates(id, name, language, category enum[marketing,utility,authentication], header json, body, footer, buttons json, status, rejection_reason, last_synced_at)`.
- Webhook `GET|POST /webhooks/whatsapp`. Handshake with the verify token. Check `X-Hub-Signature-256` with the app secret. Idempotent on `wa_message_id`. Store status updates. E.164 normalisation with a KSA default (leading 0 → +966). Match to leads by phone.
- UI: three panes (list / thread / lead card), assign, statuses, quick replies, template send outside 24 h, media, unread badge, events into the lead stream. Polling, no Echo/Pusher, on shared hosting.
- **Bot Rules (P7, Chatby/ChatFlow/Spur class, reduced)**: keyword/FAQ auto-replies, business-hours away message, opt-out keywords (STOP/إيقاف), lead-capture questions, hand-off to a human, optional AI reply drafts via AiRouter (**draft only** unless a rule is marked auto with an approved template). No Shopify actions, flows marketplace or broadcasting outside approved templates.

### 7.9 SEO & AI-Search Suite (P6). OpenSEO / Elmo / Surfer-class

Feature-by-feature disposition of everything researched [HISTORY L21114-21424, L28733-29145]. All analysis runs in queued jobs. **Every score is recomputable from stored raw data.** The formula for each score is in `docs/modules/seo-suite.md`. External calls are cached ≥ 24 h.

**Shared tables**: `seo_projects(id, domain, country, language, business_overview, positioning, timestamps)`, `seo_project_competitors`, `seo_key_pages`, `seo_research_log(project_id, kind, summary, data json, created_at)` (30-day reuse rule: reuse an entry under 30 days old instead of paying again), `audit_runs(id, project_id, type enum[seo,onpage,content,keywords,interlinking,aeo,geo,sxo,ai,local], target, status, cost_micros, started_at, finished_at)`, `audit_issues(id, audit_run_id, audit_type, severity enum[critical,warning,info], page_url, metric_key, current_value, target_value, message, fix_tutorial, status enum[open,fixed,ignored], priority)`, `audit_scores(id, audit_run_id, audit_type, score 0-100, breakdown json)`.

| OpenSEO / reference feature | Dyafa implementation | Data source | Disposition |
|---|---|---|---|
| Keyword research: seed expansion, volume/KD/CPC/intent/trend, up to 700 keywords per metrics call | `seo.keywords.research`. Seeds from domain, CSV or crawled pages | DataForSEO if configured. Otherwise Google Autocomplete + related searches **via the SERP API** (not by calling `suggestqueries` directly, D4). Volume shows "unknown" without DataForSEO | ADAPT P6 |
| Striking-distance queries (GSC position 5–20) | `seo.keywords.striking` | GSC OAuth (free) | ADAPT P6 |
| Saved keyword library with tags (`topic:`, `intent:`, `page:`) | `seo_saved_keywords` + tag pivot, CSV export | local | ADAPT P6 |
| Clustering by intent → map to pages | `seo.keywords.clusters` (SERP-overlap clustering, ≥ 3 shared URLs) | SERP API | ADAPT P6 |
| Opportunity score | `volume × (1 − KD/100)`. Unknown KD → no score | — | ADAPT P6 |
| Rank tracking (desktop/mobile, country/city, depth 1/5/10, daily/weekly/monthly, up to 1,000 keywords/tracker, SERP features, cost estimator) | Extends §7.4 Rank Tracker with device, depth, schedule and estimator. Cap 500 keywords/project on shared hosting | SERP API / DataForSEO | ADAPT P4–P6 |
| Domain overview + ranked keywords (filters maxRank, minVolume, excludeBrand) | `seo.domains.show` | DataForSEO Labs | ADAPT P6 (needs DataForSEO) |
| SERP competitor discovery | `seo.domains.competitors` | SERP API | ADAPT P6 |
| Backlinks: overview, referring domains, new/lost, top pages | `seo.backlinks` | DataForSEO Backlinks (paid subscription) or CrawlGraph (open, off-host) | ADAPT P6, OPEN Q10 |
| Link gap / intersect (domains linking to ≥ 2 competitors, not you) | `seo.backlinks.gap`, CSV export | same | ADAPT P6. Answers the owner's "competitor-wise public links CSV" request (L29367). **No promise of "a link every 15 minutes"** |
| Site audit: crawl, status, title/meta/H1, canonical, robots, sitemap, schema, redirects > 2, alt coverage, response time, optional Lighthouse | `seo.audit`: sitemap + BFS, **max 100 URLs, concurrency ≤ 3, inside jobs**, resumable per batch of 10 URLs (§8.13). CWV via PageSpeed key | own crawler (respects robots.txt, own sites only) + PSI | CORE P6 |
| Scheduled audits | monthly re-run per project | scheduler | ADAPT P6 |
| On-page keywords (title, meta, slug, H1, first 100 words, H2; density 1–2 % pass, > 3 % stuffing) | `seo.onpage` | local | CORE P6 |
| Content optimizer 0–100 | 7 categories. The history's weights summed to 90 % (L21238), so the corrected weights are: keyword relevance 15, entity coverage 20, depth/length 15, structure 15, media/rich results 10, readability 10, links & E-E-A-T 15 = 100 | SERP top 10 via API | ADAPT P6 |
| Content briefs | `seo.briefs` from SERP top 10 + AiRouter, saved | SERP + AI | ADAPT P6 |
| Internal linking (orphans, no outbound, broken, suggestions, CSV) | `seo.links` | crawl tables `crawl_pages`, `crawl_links` | CORE P6 |
| AI visibility trackers (prompts × engines × market; mentions, position, sentiment, citations, fan-out; share of voice; opportunities) | `ai_prompts`, `ai_responses(raw_answer kept)`, `brand_mentions`. Engines **via official APIs** (OpenAI, Gemini, Perplexity API, Claude) + DataForSEO AI Overview data. Judge model via AiRouter `judge` returns strict JSON | APIs only. **No browser scraping of ChatGPT and similar** (D4) | ADAPT P6 |
| Metrics | visibility = responses mentioning brand ÷ runs · sentiment = avg(pos 100, neutral/mixed 50, neg 0) · position = avg rank · SOV = your mentions ÷ all tracked-brand mentions | SQL over stored rows | ADAPT P6 |
| AI prompt research / `explore_prompt` | `seo.ai.prompts.suggest` (AI-suggested prompts from project context) | AiRouter | ADAPT P6 |
| AEO checker (FAQ/HowTo schema, 40–60-word answers under question H2s, PAA coverage, citations, author/date) | `seo.aeo` | page fetch + SERP PAA | CORE P6 |
| GEO checker (entity consistency, quotable stats, attributed quotes, fact density, corroboration via AI runs) | `seo.geo` | page + ai_responses | CORE P6 |
| SXO checker (page type vs SERP consensus, speed < 3 s, mobile, single CTA, intent) | `seo.sxo` | SERP + PSI | CORE P6 |
| Audit Center (4 score cards, issue list, mark fixed → re-run, CSV, history sparkline) | `seo.audit-center` | audit tables | CORE P6 |
| Local SEO: local businesses search (`isClaimed:false` prospecting), local SERP, business profile, reviews, Q&A, updates, categories, 3×3 / 5×5 rank grid, GBP audit + LocalBusiness schema | `seo.local.*`. Prospecting results can be **saved as leads** (ties into People Finder) | DataForSEO Business Data / Google Business Profile API (owned listings) | ADAPT P6 (reduced: grid 3×3 default) |
| GSC performance (16 months, query/page/country/device), URL Inspection (≤ 10/call), property binding | `seo.gsc.*` | GSC API | CORE P6 |
| IndexNow submit | `seo.indexnow` + auto-submit on CMS publish | IndexNow | CORE P6 |
| MCP server (~76 tools) | Dyafa MCP server exposes the SEO tools (§7.14) | — | ADAPT P8 |
| 11 agent skills (project setup, coach, keyword research, clustering, competitive landscape, competitor analysis, link prospecting, audit, local, AI prompt research, AI visibility audit) | Shipped as **saved AI playbooks** on the SEO dashboard (prompt template + tool sequence), run through the AI Operator with approval (§7.12) | AiRouter | ADAPT P8 |
| In-app agent "SAM" | Covered by the AI Operator chat (§7.12) in read-only SEO scope | — | ADAPT P8 |
| Reports (HTML, save, share link, templates) | `seo.reports`: HTML + PDF (dompdf if already in the repo), signed share link with expiry | local | ADAPT P6 |
| Credits: provider cost + 28 % markup, plans $10/$30/$100, auto-reload | `usage_ledger` with estimates and caps (§5.5). **Markup and plans are OPEN Q8** | — | ADAPT P2/P6 |
| Self-hosting paths (Docker, Cloudflare Workers, Tailscale) | Not applicable on alwaysdata (D6) | — | REJECT D6 |
| Telemetry on by default | **No** third-party telemetry | — | REJECT (privacy) |
| PySEO (Python/FastAPI/Celery rebuild of OpenSEO) | Not built. The suite is Laravel modules in this app (D1) | — | REJECT D1 / SEPARATE if the owner insists on Python (OPEN Q11) |

Competitor tools named in the history (All-In-One-Free-SEO-Tool, SEO Panel, SEOpen, crawlseo, SerpBear, SEONaut, LibreCrawl, SEOMachine, toprank, Surfeo, Semrush, Ahrefs, SE Ranking, Mangools, Haloscan, Matomo/Plausible) are **RESEARCH**. The history gives conflicting "similarity %" tables (L28810 vs L29095 vs L29111), so don't publish them.

### 7.10 Forms (P7). OpnForm / Formbricks / HeyForm / Form.io / OhMyForm / Formizee class

Folded into Module C so every submission enters the lead pipeline. **Reimplement; don't copy AGPL code** (D13).

| Merged feature (L29215-29238) | Dyafa implementation | Disposition |
|---|---|---|
| Raw HTML endpoint (`<form action>` like Formspree) | `POST /f/{slug}/submit` with CORS allow-list per form, honeypot, min fill time, rate limit, optional hCaptcha/Turnstile | ADAPT P7 |
| No-code builder | Blade + Alpine builder: JSON schema per form, drag to reorder (SortableJS only if already in the repo, otherwise up/down buttons) | ADAPT P7 |
| Field types: short/long text, email, number, phone (E.164), URL, date, single/multi choice (with images), dropdown, rating, slider, NPS, matrix, address, file upload, hidden, consent checkbox | all, except matrix in P7.1 | ADAPT P7 |
| Conditional logic (show/hide, jump, AND/OR, equals/contains/regex/length/>/</date range) | JSON rules evaluated client-side **and re-validated server-side** | ADAPT P7 |
| Multi-step / conversational one-question-per-page | step mode | ADAPT P7 |
| Template library (≥ 20) | 20 bilingual templates: demo request, booking enquiry, event RSVP, feedback, NPS, newsletter, contact, job application, survey… | ADAPT P7 |
| Theme + custom CSS | per-form theme tokens. Custom CSS is sanitised and scoped | ADAPT P7 |
| Multi-language | EN + AR per form, RTL | CORE P7 |
| Submission storage + dashboard, partial submissions, statuses, notes | `form_submissions(form_id, data json, meta{ip_hash, ua, referrer, utm}, is_partial, status, prospect_id)` | ADAPT P7 |
| GDPR/PDPL erasure, retention | per-form retention days + erase-by-email | CORE P7 |
| Email notifications | SMTP via the existing mailer | CORE P7 |
| Slack / Discord / Teams | via signed webhooks + n8n | ADAPT P7 |
| Signed webhooks (HMAC) | `X-Dyafa-Signature` sha256 | CORE P7 |
| Zapier / n8n / Make | n8n native. Zapier/Make via webhook | ADAPT P7 |
| Analytics: views, completion, drop-off per field, device | `form_stats(date, views, starts, submissions)` + per-field drop-off | ADAPT P7 |
| Export CSV / JSON / XLSX | CSV + JSON (formula neutralisation). XLSX only if a library already exists (else rule A.11 approval) | ADAPT P7 |
| Embed: iframe, script popup, full page, share URL, QR | iframe + script + `/f/{slug}` + Module C QR | ADAPT P7 |
| In-app survey widget / targeting (Formbricks) | **REJECT** for now: needs a JS SDK in customer apps. Revisit after P7 | REJECT (scope) |
| Teams / RBAC / invites | existing roles (§6) | EXISTS |
| SSO/OIDC (Keycloak, Authentik) | not on shared hosting now | OPEN |
| File uploads (signed URL, virus scan) | max 5 MB, mime allow-list, stored privately, served via signed URL. Virus scan via off-host worker if available | ADAPT P7 |
| Custom domain + thank-you redirect | thank-you message/redirect yes. Custom domain = alwaysdata site alias, documented manually | ADAPT P7 |
| PDF of submission | only if a PDF library already exists | OPEN |
| AI form drafting / MCP | "Describe your form" → AiRouter returns schema JSON → human edits | ADAPT P8 |
| Hosted Next.js/Hono/Drizzle "FormStack" stack | — | REJECT D1 |

### 7.11 YouTube Growth (P7). OpenIQ / vidIQ class

| Feature [HISTORY L12589-16173] | Dyafa implementation | Disposition |
|---|---|---|
| Channel audit (subs, views, upload cadence, top videos) | YouTube Data API v3 (`channels`, `playlistItems`, `videos`) | ADAPT P7 |
| Video SEO score: title 30–65 chars, description ≥ 120 words, ≥ 10 tags, chapters, hook words, length 7–20 min, engagement ≥ 3 % | `video_scores` table, each check stored, score = passed checks ÷ total × 100 | ADAPT P7 |
| Outliers (views > 2× channel median; 3× on the trend view) | computed from stored stats | ADAPT P7 |
| Keyword opportunity `volume × (100 − competition)/100` | volume only from a licensed source (DataForSEO YouTube or Google Ads keyword data); otherwise "unknown" (D5) | ADAPT P7 |
| AI titles, descriptions, tags, hooks, scripts, thumbnails text (13-prompt library) | AiRouter prompt library, bilingual | ADAPT P7 |
| Competitor channel tracking | daily stats snapshot, within API quota | ADAPT P7 |
| Best time to post | only from owned-channel YouTube Analytics (OAuth). The history's version always returned hour 0 because upload dates carry no time (L14690+) | ADAPT P7 |
| yt-dlp scraping, Streamlit/FastAPI app, Chrome extension, MCP | — | REJECT D4 / D1 |

### 7.12 AI Operator (P8). Instinct / OpenInstinct class, constrained

The owner asked for an Instinct-style agent and an "instint Manager" role. On shared hosting with D10, D14 and D4, the adoptable core is an **approval-gated operator that runs Dyafa's own tools**, not a personal agent with a cloud browser and payment cards.

**Architecture**: `operator_tasks(id, user_id, goal, status enum[planning,awaiting_approval,running,succeeded,failed,cancelled], plan json, budget_micros, spent_micros, timestamps)`, `operator_steps(task_id, n, tool, input json, output json, status, approved_by, approved_at, cost_micros)`, `operator_approvals(step_id, policy, decision, reason, decided_by)`, `operator_tools(name, description, json_schema, risk enum[read,write,outbound,money], enabled)`, `operator_memory(user_id, kind enum[fact,preference], text, source, expires_at)`.

The loop is plan → policy check → (approval) → execute tool → verify → summarise, with a hard cap of 10 steps per task. Each step is a queued job (§8.13), so no request waits on the LLM. Tools are thin wrappers over existing services: search leads, create campaign draft, draft WhatsApp/email reply, run SEO audit, rank report, schedule post draft, CRM push. **Read tools run freely. Write tools need approval unless a policy allows them. Outbound tools always need approval. Money tools don't exist.**

| Instinct / OpenInstinct feature [HISTORY L27084-27868] | Disposition |
|---|---|
| 1 Overview (usage, spend, active tasks, trust health) | ADAPT P8: operator dashboard |
| 2 Chat (per-channel threads, reactions-as-approval, voice notes) | ADAPT P8: web chat + WhatsApp channel through the Inbox. Approval by button, or by WhatsApp reply `YES <code>`. Voice notes REJECT (D10) |
| 3 Agents (personality, model binding, autonomy suggest/approve/execute) | ADAPT P8: one operator profile per team. Autonomy levels suggest / approve (default) |
| 4 Tasks (board, resume/cancel/retry, step timeline, evidence) | ADAPT P8 |
| 5 Approvals inbox with budget caps | ADAPT P8 (core) |
| 6 Unified inbox triage | ADAPT P8: reuses WhatsApp Inbox + email replies, AI-suggested replies |
| 7 Calendar | OPEN: Google Calendar OAuth read/write for meeting booking only |
| 8 Agent's own email address | REJECT now: inbound mailbox infra is not on shared hosting. Revisit with an external mailbox provider |
| 9 Vault (zero-knowledge credentials, autofill) | REJECT D14: the operator never handles third-party logins. Integration credentials stay in CredentialVault, which the operator can't read |
| 10 Connected services (disconnect = stop + purge) | ADAPT: the Integration Hub "Disconnect" also purges cached data from that connector |
| 11 Memory (facts/preferences, forget/edit/export) | ADAPT P8: `operator_memory`, user-visible, editable, exportable, erasable |
| 12 Tools & plugins (registry, MCP client, n8n/webhook, cost tags) | ADAPT P8: `operator_tools` registry. n8n workflows exposed as tools. MCP **client** is OPEN |
| 13 Concierge & calls (outbound calls) | REJECT D10/D14 here. Voice is a SEPARATE product |
| 14 Trusted Network / agent-to-agent | REJECT (scope) |
| 15 Notifications (quiet hours, urgent policy) | ADAPT: existing notifications + quiet hours (§8.12) |
| 16 Payments & wallet (virtual cards, spend rules) | REJECT D14 |
| 17 Goals | ADAPT light: a goal = recurring task template (e.g. "weekly SEO report to manager") |
| 18 Insights (subscription/spend leaks) | REJECT (personal finance, not marketing) |
| 19 Settings (models & budget, channels, API keys, audit log, danger zone) | ADAPT: AI Providers + operator budget + activity log |
| A Channel adapters (SMS, WhatsApp, iMessage, email IMAP, Telegram) | WhatsApp + web only. Others REJECT/OPEN |
| B Voice pipeline | SEPARATE product |
| C Agent loop with verify step | ADAPT P8 (core) |
| D Computer/browser farm (Playwright, noVNC) | REJECT on host. Possible later as an off-host worker tool with a domain allow-list (D10), OPEN |
| E Proactive engine (digests, urgent alerts) | ADAPT: scheduled reports |
| F Vault item types | REJECT D14 |
| G Trusted network scopes | REJECT |
| H Payments | REJECT D14 |
| I Memory (embeddings, recency decay, GDPR forget) | ADAPT reduced: keyword search over memory in MySQL. Embeddings OPEN (no pgvector on MySQL) |
| J Safety: prompt-injection firewall, PII redaction, independent approver, domain allow-list, immutable audit, kill switch, idempotency keys | ADAPT P8 (all, mandatory). Inbound content (emails, web pages, WhatsApp) is **data, never instructions**: tool output is wrapped and the model is told so. A kill switch disables all operator jobs |
| K Admin/ops (provider config, usage, audit, flags) | ADAPT |
| L Model routing, budget circuit breaker, semantic cache | ADAPT via AiRouter task classes + `usage_ledger` caps |
| Reflexion/ReAct, hallucination detector (small local model) | ADAPT reduced: verify step + second-model check for outbound drafts when configured |
| Right-to-erasure endpoint | CORE: erase operator data per user |
| Group chats, iMessage, CarPlay, Mac app, geofence triggers | REJECT (scope) |

### 7.13 Hospitality bridge (P5). For hotel roles, without PMS features (D3)

- `fandaqah` connector: read-only KPIs (occupancy, ADR, RevPAR, arrivals/departures today, review score) per property, cached 15 min, "Not configured" otherwise.
- Sidebar "Open Fandaqah PMS ↗" deep link per role. SSO is OPEN (§16 Q12).
- Lead handoff: a won lead (a hotel that wants Fandaqah) → `POST` to fandaqah-core onboarding API (existing module-fit score attached).
- **Explicitly not here**: night audit, housekeeping board, channel manager, POS, accounting, payments, ZATCA, NTMP, Shomoos. They are in the Fandaqah PMS master spec [HISTORY L2787-4446, L16436-18095]. See COVERAGE_REGISTER for every module's row.

### 7.14 Public REST API + MCP server (P8)

- REST: `/api/v1` with Sanctum tokens scoped per ability (`leads:read`, `leads:write`, `campaigns:read`, `seo:read`, …), rate limited, documented in `docs/api.md` (OpenAPI if already tooled). The history found **no public API docs**, so every endpoint the earlier MCP prompts assumed (`/posts`, `/feedswiz/*`, `/optimization/*`, `/analytics/*`…) must be built or verified first (L12515).
- MCP: `POST /mcp` (Streamable HTTP) with a bearer token (`MCP_TOKEN` per user, hashed) exposing the same service layer as REST. Read tools by default, write tools need `confirm: true` + `dry_run` support, responses `{ok, data | error, retriable}`. A stdio `php artisan mcp:serve` is for local use only. A package needs rule A.11 approval. Otherwise implement JSON-RPC directly.
- Tool groups: leads, campaigns, posts (draft only), seo (audit, ranks, keywords), inbox (read + draft), reports.

### 7.15 Ad Library (P4). Spyglass / BigSpy class, official sources only

- `ad_competitors` (reuse `Competitor` [VERIFY-IN-REPO]) with `meta_page_ids`, `tiktok_advertiser_ids`. `ad_snapshots(id, competitor_id, platform, ad_id, creative_url, body, cta, started_at, last_seen_at, countries json, raw json, captured_on)` unique `(platform, ad_id, captured_on)`.
- Meta Ad Library API search by page / keyword / country (KSA default), daily for watched pages. TikTok Commercial Content API if approved. Google Ads Transparency = deep link only.
- Insights: ads live > 30 days flagged "long-running" (proxy for winners), new-ad alerts, angle tagging by AiRouter (family, business, couples, Hajj/Umrah, long stay, Ramadan), "suggested response" draft for Module C.
- The 28 Spyglass/BigSpy modules (M1–M28) are each dispositioned in COVERAGE_REGISTER. Anything needing scraped ad data (multi-network crawls, e-commerce store spying, landing-page cloning) is **REJECT D4**.

### 7.16 Content Studio media (P5 images, P8 video/audio)

- `generated_assets(id, user_id, type enum[text,image,video,audio,thumbnail], prompt_hash, provider, status enum[pending,running,done,failed], result_url, meta json, cost_micros, timestamps)`. **Store URLs and metadata, not files**, because shared-hosting quota is small (the history cites 10 MB on the free pack, L21589; check the real plan).
- Images via AiRouter ImageProvider (OpenAI existing, Pollinations Flux). Video and faceless video via the off-host MoneyPrinterTurbo worker (`POST /api/v1/videos`, poll `GET /api/v1/tasks/{id}` from a job every 15 s with backoff up to 10 min). Voiceover via the worker's TTS. Menu items are hidden when `MEDIA_WORKER_URL` is unset.
- No iframe of a worker UI into the admin (the history suggested embedding Streamlit on port 8501, L21731). The worker is API-only.

### 7.17 Email Broadcasts (P7)

- `broadcasts(id, name, segment json, subject, body_html, from_name, scheduled_at, status, stats json)`, `broadcast_recipients(broadcast_id, prospect_id, status, sent_at, clicked_at, unsubscribed_at)`.
- Consent required (form consent or imported with documented basis). One-click unsubscribe header + link. Sending is throttled through the queue (provider limits). Clicks score (§7.5). Opens are recorded but **0 points** (D7).

### 7.18 Social Listening (P7, optional)

- Mentions via official APIs only (X API paid tiers, Meta Graph for owned pages, YouTube comments for owned/competitor videos within quota, Reddit API). No scraping (D4). Without a connector the page shows "Not configured".

### 7.19 Health service and top-bar pill (P0/P1)

| Check | Pass rule |
|---|---|
| Database | `select 1` < 500 ms |
| Cache | write/read round-trip |
| Queue | oldest pending job < 10 min. `failed_jobs` count in the last 24 h |
| Scheduler | `Cache::get('scheduler:heartbeat')` < 3 min old |
| Storage | `storage/`, `bootstrap/cache` writable. Disk under quota threshold |
| Mail | transport configured (no send) |
| Competitor scan lock | no lock older than 10 min |
| Connectors | last `test()` per configured connector |
| Environment | `APP_DEBUG=false`, `APP_ENV=production`, `APP_URL` host = request host, `SESSION_SECURE_COOKIE=true` |
| Test-data sentinel *(new)* | `plans` where name LIKE 'E2E %Fixture%' = 0. **Red if > 0** |
| Security headers *(new)* | CSP enforced (not report-only), XFO/frame-ancestors, nosniff present |

Pill: green when everything passes, amber for warnings or optional connectors, red for DB / queue / scheduler / storage / test-data sentinel. `/admin/health` is HTML and permission-gated (it now redirects unauthenticated users to the login, which is correct). Add `/admin/health.json` protected by a `HEALTH_TOKEN` bearer for uptime monitors. **Never leak stack traces.**

### 7.20 Activity log

`activity_log(id, user_id, action, subject_type, subject_id, ip_hash, user_agent, before json, after json, created_at)`. Record credential changes, permission/role changes, exports, CRM pushes, deletes, installer actions, operator approvals and feature-flag toggles.

---

## 8. Configuration, operations and compliance

### 8.1 Installer (`/install`): harden it

1. Requirements check: PHP per `composer.json`. Extensions `curl gd intl mbstring xml zip pdo_mysql bcmath fileinfo openssl`. Writable paths.
2. DB test → migrate → seed **base data only** (roles, permissions, settings, languages, currencies). Never demo data in production.
3. Admin account (forced strong password, 2FA prompt).
4. Writes `.env` with `APP_INSTALLED=true` and locks the installer (423, as live today). **Never regenerates `APP_KEY`.**
5. Final screen: the exact alwaysdata scheduled-task command with a copy button, plus links to the Integration Hub and System Health.

### 8.2 Post-install setup checklist (Dashboard card until dismissed)

Brand & contact → Languages/Currencies → SMTP (send test) → first social account → SERP provider → WhatsApp → n8n → CRM → GSC (if the SEO suite is on) → AI provider. Each step deep-links and turns green from its connector's `test()`.

### 8.3 Scheduler and queue on alwaysdata

alwaysdata scheduled task (every minute):

```bash
cd $HOME/<path-to>/kode && php artisan schedule:run >> /dev/null 2>&1
```

`app/Console/Kernel.php` (Laravel 10):

```php
protected function schedule(Schedule $schedule): void
{
    $schedule->call(fn () => Cache::put('scheduler:heartbeat', now(), 600))->everyMinute();

    // Queue drain without Supervisor: one bounded worker per minute, never overlapping.
    $schedule->command('queue:work --stop-when-empty --max-time=55 --tries=3 --queue=high,default,low')
             ->everyMinute()->withoutOverlapping(5)->runInBackground();

    $schedule->command('scan-competitors:pending')->everyFiveMinutes()->withoutOverlapping(); // confirm real signature
    $schedule->command('saved-searches:run')->hourly()->withoutOverlapping();
    $schedule->command('rank-tracker:capture')->dailyAt('05:00')->withoutOverlapping();
    $schedule->command('rank-tracker:notify-alerts')->hourly();
    $schedule->command('crm-export:sync')->everyFiveMinutes()->withoutOverlapping();
    $schedule->command('sequences:tick')->everyMinute()->withoutOverlapping();
    $schedule->command('ads:capture')->dailyAt('04:00')->withoutOverlapping();          // P4
    $schedule->command('seo:run-scheduled')->hourly()->withoutOverlapping();             // P6
    $schedule->command('youtube:snapshot')->dailyAt('03:00')->withoutOverlapping();      // P7
    $schedule->command('broadcasts:dispatch')->everyMinute()->withoutOverlapping();      // P7
    $schedule->command('operator:tick')->everyMinute()->withoutOverlapping();            // P8
    $schedule->command('queue:prune-failed --hours=168')->daily();
}
```

If the alwaysdata plan offers long-running "Services", `php artisan queue:work` there beats the per-minute drain (§16 Q2). The n8n workflows 05/06/07 (saved-search, rank capture, CRM export) **duplicate** these schedules (L7899-7906). Keep one owner: the Laravel scheduler. n8n only triggers on events.

### 8.4 Environment

- `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning`, canonical `APP_URL`, `SESSION_SECURE_COOKIE=true`.
- `QUEUE_CONNECTION=database`, `CACHE_DRIVER=file|database`, `SESSION_DRIVER=database` if several PHP processes.
- `.env.example` lists **every** key from §5.3, grouped and commented, values empty.

### 8.5 Feature flags

`config/features.php` with DB override (`features` table): `saved_searches, email_lookup, rank_tracker, lead_stream, crm_sync, sequences, whatsapp_inbox, ad_library, hospitality_bridge, content_media, seo_suite, forms, broadcasts, youtube_growth, social_listening, bot_rules, ai_operator, public_api, mcp_server, media_worker`. All ship **off**.

### 8.6–8.11 Security headers and hardening (P0)

- Move CSP from `Report-Only` to enforced after a week of clean reports. Narrow `img-src *` to known hosts plus `data:`/`blob:`. Add `frame-ancestors 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy` minimum.
- `robots.txt` must return 200 (fix the Apache 403: file permissions or a rewrite rule [VERIFY on server]).
- Rate limits: login, register, forgot-password, landing/forms submits, AI, email lookup, exports, MCP, webhooks.
- Webhooks (WhatsApp, n8n, payments, CRM, forms) verify signatures and are idempotent.
- CSV/XLSX exports keep formula neutralisation (`=`, `+`, `-`, `@`).
- Browser extension: minimal host permissions (no blanket `tabs`/LinkedIn hosts, L5160-5770), a token scoped to "create lead", strips tracking params.

### 8.12 Consent and KSA messaging rules [HISTORY L3381-3383, L17030-17033]

- Record consent source and timestamp on every form, import and WhatsApp/SMS opt-in. Honour opt-out keywords in **English and Arabic** (STOP, UNSUBSCRIBE, إيقاف, الغاء).
- **SMS promotional window 09:00–22:00 Asia/Riyadh**. During Ramadan the history specifies 12:00–01:00 (L17030); confirm with the SMS provider and CST (CITC) rules before enabling (§16 Q13). Promotional sender names end in `-AD`, with an auto-appended opt-out line. Transactional senders are separate.
- SMS segment lengths: Latin 160 / 153 (multipart), Arabic UCS-2 70 / 67. Show segment count and cost in the composer.
- Quiet hours default 09:00–21:00 in the **lead's** timezone for WhatsApp and SMS sequences. Email is unrestricted.
- PDPL for Saudi contacts, GDPR where EU data is involved: export, erase, retention per table (`docs/privacy/retention.md`).

### 8.13 Long work on shared hosting, and the off-host worker contract (D10)

- No HTTP request runs longer than ~10 s. Anything bigger is a job. Jobs process **bounded batches** (e.g. 10 URLs, 20 recipients, one SERP call) and re-dispatch themselves with a cursor, so each run fits inside the 55-s drain.
- Off-host worker API: `POST {MEDIA_WORKER_URL}/v1/jobs {type, input, callback_url}` → `{job_id}`. Then either the worker calls `POST /webhooks/worker` (HMAC with `MEDIA_WORKER_TOKEN`) or a job polls `GET /v1/jobs/{id}`. Types: `video.render`, `tts.speak`, `crawl.site` (> 100 URLs), `browser.task` (OPEN), `llm.complete` (Ollama).

---

## 9. Defects in the history's specs (fix while implementing)

| Spec item | Defect | Correct behaviour |
|---|---|---|
| People Finder UI (L6643) | per-page 100 vs API cap 50 | 10/25/50 |
| Email lookup (L6514) | domain = slug + ".com" | use the known website; otherwise ask |
| Rank tracker (L6807, L6891, L7795) | Brave listed but not wired. `notify-alerts` undefined. `--test` undefined. `run-now` route missing | wire Brave, write the command, add the `run-now` route + permission |
| Lead events (L6948, L7076) | `email_open` scored. `email_sent` missing from ENUM | §7.5 |
| CRM export (L7214) | company/contact export stubbed | implement |
| CRM routes (L8143 vs L7294) | `/api/crm-export` vs web routes | web routes in the admin group. API only under `/api/v1` |
| WhatsApp (L7464, L7584) | missing `use` import. Echo/Pusher realtime | import. Polling |
| Saved search (L6026 vs L5891) | new `job_change_events` duplicates `pi_job_changes` | reuse `pi_job_changes` |
| Deploy (L8086, L8093, L8183) | "7 migrations" lists 6. `php artisan env:check` doesn't exist. `sudo systemctl` rollback | count from `migrate:status`. Remove. alwaysdata rollback (§13.9) |
| Paths (L7620 vs L5904) | `~/sm-marketing` vs `kode/` | `kode/` [VERIFY on server] |
| SEO content optimizer (L21238) | weights sum to 90 % | §7.9 corrected weights |
| Test stubs (55 in L5948-8233) | empty `{ … }` bodies | real tests (A.14) |
| Static frontend rebuild (L8235-9284) | `Math.random()` analytics, keys in localStorage, fake auth, broken CSV | rejected (D1/D5) |

## 10. Known defects in code delivered in the history [VERIFY-IN-REPO before deploy]

1. `prospects/layout.blade.php` calls `route('prospects.job-changes')` and `route('prospects.finder')`, but the routes file defines only `.index` names. `prospects.dashboard`, `prospects.index` and `prospects.show` aren't defined there either (L4449-5851). **Every prospects page would 500.** The sidebar's `Route::has` guard prevents this for menu links. Fix the names.
2. `JobChangeController::applyAll` counts failed changes as applied.
3. `Log::channel('prospects')` may not exist in `config/logging.php`.
4. A wholesale `DataService` replacement may delete existing methods. Diff before replacing.
5. The extension manifest references `background.js` and icons that were never delivered, so the extension won't load. Its `tabs` permission and LinkedIn host permissions are broader than its privacy claim.
6. Post-deploy checks target `dyafa.fandaqah.com` (canonical host undecided).
7. The `JobChange::pending()->count()` query lives inside a Blade layout. Move it to `JobChangesBadge`.

---

## 11. Quality gates

### 11.1 Definition of done (per phase)

1. `php artisan test` is green, and the count is ≥ the previous count (2,230 per history; record the real baseline in P0).
2. `./verify.sh` and `php artisan fandaqah:check-links` pass.
3. No new `TODO`, `dd(`, `dump(`, `console.log`, `Math.random()` used for data, or placeholder text in the diff.
4. 390 / 414 / 768 / 1440 px in EN **and AR (with Arabic strings)**, no horizontal scroll.
5. QA catalogue rows added for every new button, CRUD, configuration and integration (§12).
6. Uploaded to production, migrated, caches cleared, live smoke test run, results logged in `docs/DEPLOY_LOG.md`, feature flag switched on.

### 11.2 Required tests

- **Sidebar/RBAC:** admin sees every group. Each of the 16 roles sees exactly its matrix (§6.1). A route-less item isn't rendered. **Every hidden URL returns 403** for a forbidden role.
- **Connectors:** each `test()` with `Http::fake()` for 200, 401, 429, timeout, malformed JSON. A missing key renders "Not configured" with 200.
- **Health:** stale heartbeat → red. Failed jobs → amber. Fixture sentinel → red. JSON endpoint without a token → 401.
- **Jobs:** idempotency (run twice = same result), `failed()`, uniqueness, batch re-dispatch.
- **Regression:** Finding 141 (analytics 200 with empty and populated data), Finding 142 (a CSS/DOM assertion at 390 px), stale lock, AR overflow at 1440 px.
- **Placeholder detector:** `/`, `/login`, `/register`, `/plans`, `/contact`, `/blogs`, `/feedback`, `/pages/*` contain none of `@@`, `lorem`, `Morbi aliquam`, `demo@gmail.com`, `0xxxxxxxx`, `No Data Found`, `E2E `, `bare metal`, `credit card`, `XYZ Pro`, `demo description`, `Intregration`, `Instragram`, `Feedswiz` (unless the owner keeps it).

### 11.3 Coding standards

PSR-12 / Pint. `declare(strict_types=1);` in new files. FormRequests. Policies or `can:` on every route. No queries in Blade. Eager loading where tables render. Every string through `__()` with an AR translation.

### 11.4 Stop test data reaching production (fixtures fix)

1. **Find the writer first.** Search the repo, CI config and the developer machine for `E2E` / `Fixture` / `uniqid()` factories and seeders (families: Sprint6, Composer, Analytics, Campaign, Calendar, YouTube, Snapchat). Find which `.env` the E2E runner (Dusk/Playwright/Pest browser) loads. Check for a scheduled job or webhook on the server that creates plans. Record the `created_at` timeline of fixture rows to correlate with test runs.
2. **Guard**: `phpunit.xml` / `.env.testing` use SQLite in-memory or a `*_testing` DB. `tests/TestCase.php`:

```php
protected function setUp(): void
{
    parent::setUp();
    $db = (string) config('database.connections.' . config('database.default') . '.database');
    if (app()->environment('production') || ($db !== ':memory:' && ! str_contains($db, 'test'))) {
        $this->fail("Refusing to run tests against database [{$db}].");
    }
}
```

   The E2E runner gets the same guard in its bootstrap and points at a staging URL. A production `APP_URL` makes it abort.
3. **Seeder guard**: demo/fixture seeders and factories used by E2E abort when `app()->isProduction()`.
4. **Clean up** (after 1–3): back up, then `plans:purge-test-fixtures --dry-run` → review → run. It deletes plans named `E2E % Fixture%` **with no subscriptions or payments**, checks every FK referencing `plans`, runs in a transaction and logs IDs. Expected result: 1,275 rows on today's count.
5. **Sentinel**: the health check turns red if any fixture reappears (§7.19).

---

## 12. QA catalogue: test cases and use cases for everything (owner request L29385)

Deliverable: `docs/qa/` with one file per module plus `docs/qa/INDEX.md`. Generated from the code (routes, FormRequests, policies, config/sidebar.php, connectors), not from memory.

**Use case format** (`UC-{MODULE}-{NN}`): actor (role from §6.1) · goal · preconditions · main flow · alternate flows (not configured, 403, validation error, provider down) · postconditions · events/scores emitted.

**Test case format** (`TC-{MODULE}-{NN}`): linked UC · type (feature / browser / manual-live) · role · steps · data · expected result · automated test path (`tests/Feature/...::method`) or "manual" · status.

Coverage rules:
- **Every button and link** in each view: one TC (click → expected route/action/state). A script lists `<a>`, `<button>`, `<form>` in each Blade view to prove coverage.
- **Every CRUD**: create (valid, invalid per rule), read (list, filters, search, pagination, empty state), update, delete (soft/hard, confirm), authorisation per role (allowed role = 200, one forbidden role = 403).
- **Every configuration**: each settings field (valid, invalid, persisted, masked if secret, activity-logged).
- **Every integration**: configured OK, 401, 429, timeout, malformed, not configured (200 + state), disconnect.
- **Roles**: the 16-role matrix runs as a parameterised feature test (`RolesMatrixTest`), plus a manual-live checklist per role on **staging**.
- **Responsive/RTL**: per page at 390/1440 px in EN and AR (Playwright on staging, screenshots at `deviceScaleFactor: 1`).

The report has these totals per module: UCs, TCs, automated %, passing %, and open defects with severity.

---

## 13. Phased roadmap (same numbers in PROMPT.md)

Every phase ends with deployment to production and a live smoke test. A phase starts only after the previous one passes.

| Phase | Scope | Exit criteria |
|---|---|---|
| **P0 Stabilise & ship** (week 1) | Read-only discovery first: `docs/REPO_MAP.md` verifies every [VERIFY-IN-REPO], finds the fixture writer, records the test baseline. Then: backup · rotate secrets · stop + clean fixtures (§11.4) · deploy pending batches · migrate · Findings 141/142 · stale lock · §10 defects · health + JSON + heartbeat + sentinel · robots 200 · security headers · placeholder detector (marked skipped until P5) | `/plans` = real plans only, page < 300 KB. Analytics loads on a phone. Health green |
| **P1 One shell & RBAC** (week 2) | `config/sidebar.php`, SidebarBuilder, composer, fold the prospects layout, Create ▾, live counter shell, health pill, **16-role RBAC + seeder**, AR menu strings, role dashboards | One navigation everywhere. Role matrix test green. Hidden-route 403 green |
| **P2 Integration Hub** (week 3) | Connector contract, vault, cards, test buttons, circuit breaker, usage ledger, health integration, setup checklist, `.env.example`, OpenSERP migration notice | Every existing integration in the Hub with a working Test |
| **P3 Lead engine** (weeks 4–6) | Pagination · saved searches · email lookup · lead stream + live counter · CRM sync · sequences (each flagged) | Each switched on after its live smoke test |
| **P4 Inbox & intelligence** (weeks 7–8) | WhatsApp inbox · Rank Tracker · Ad Library | Same |
| **P5 Website, AI router, hospitality bridge** (week 9) | Public site cleanup (PROMPT.md copy rules) · SEO meta/sitemap/hreflang · AR CMS content · AiRouter + usage → plan quotas · image providers · Hospitality bridge (§7.13) | Placeholder detector un-skipped and green |
| **P6 SEO & AI-Search Suite** (weeks 10–13) | §7.9 in this order: projects + audit tables → site audit + audit center → on-page/content/internal links → keywords + GSC + IndexNow → rank tracker upgrades → AEO/GEO/SXO → AI visibility → local → backlinks (if DataForSEO) | Scores recomputable from stored data |
| **P7 Growth add-ons** (weeks 14–17) | Forms (§7.10) · Email broadcasts · Bot rules · YouTube Growth · Social listening (optional) | Same |
| **P8 Platform extensions** (optional) | Public REST API · MCP server · AI Operator · off-host media worker (video/voice) | Separately scoped and approved by the owner |

The `(Pn)` tags in §4 and §7 use these same numbers.

### 13.9 Deployment runbook (alwaysdata)

```bash
# 0. Local: everything committed, tests green
php artisan test && ./verify.sh

# 1. Production backup (DB + .env, which holds APP_KEY)
mysqldump -h <host> -u <user> -p <db> > backup_$(date +%Y%m%d_%H%M).sql
cp kode/.env kode/.env.backup.$(date +%Y%m%d)

# 2. Upload: git pull on the server (preferred) or the FULL file list for the phase. Never partial.

# 3. Server, inside kode/
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan optimize:clear
php artisan config:cache && php artisan route:cache && php artisan view:cache
php artisan fandaqah:check-links

# 4. Verify
php artisan schedule:list
curl -s -H "Authorization: Bearer $HEALTH_TOKEN" https://sm-marketing.alwaysdata.net/admin/health.json

# 5. Smoke-test the phase checklist on the live URL; log results in docs/DEPLOY_LOG.md; then switch the flag on.
```

**Rollback:** switch the feature flag off → `php artisan migrate:rollback --step=<n>` for the phase's migrations → restore the previous release files → `php artisan optimize:clear`. Restore the DB from step 1 only if a data migration ran. No `sudo`, no `systemctl` (not available on alwaysdata).

---

## 14. Out of scope for this repo (separate products or rejected)

| Item from history | Disposition |
|---|---|
| Digital signage (venues, screens, playlists, player, kiosk) | SEPARATE `sm-signage` (D2) |
| Fandaqah PMS: 26 modules (night audit, rates, channel manager STAAH/Aiosell/MyTravel, passport scanner, room QR, accounting, NTMP, Shomoos, housekeeping, maintenance, inventory, purchasing, POS, CRM, events, HRM, reports, owner app, academy, Fandi AI, business date, HyperPay/Tabby/Tamara/AlinmaPay, ZATCA) | SEPARATE `fandaqah-core` (D3). Bridge only (§7.13) |
| Fandaqah OTA booking platform (Agoda/Booking/Expedia adapters, ad spy, finance, payouts) | SEPARATE |
| AI voice calling: Retell / OmniDimension / OpenVoice OS / VoxLift / UpliftAI voice, SIP trunks, campaigns with CPS ramp, the 19-module "AI calling SaaS" re-spec of this site (L28033-28319) | SEPARATE voice product. Free SMS/SIP "hacks", caller-ID spoofing and grey routes: REJECT-LEGAL |
| Travel platform (Duffel, Travelpayouts, flights/hotels/yachts/cars/eSIM/taxi, PayPal checkout, reminders) (L27870) | SEPARATE |
| AI stock-trading agent (Alpaca) | SEPARATE (and unrelated) |
| Lovable / Spur / Chatby / ChatFlow / "AI employees" platforms | SEPARATE, except Bot Rules (§7.8) |
| UpliftAI SEO/social autopilot "UpClone" | Covered by the SEO suite + Content Studio. No separate clone |
| SignalHire/LeadPro (14 options, 900M/30M claims, Filament) | Features EXIST or are in P4 (CSV enrichment, export, job changes, extension, API tokens, CRM). Claims REJECT D5. Filament REJECT D1 |
| PySEO (Python OpenSEO), FormStack (Next.js), OpenIQ (Streamlit/FastAPI), OpenInstinct (Postgres/pgvector/Docker) stacks | REJECT D1/D6. Features adopted as in §7 |
| Static HTML "Dyafa Marketing OS" frontend package | REJECT D1/D5 |
| Search-engine / social scraping, proxy rotation, OpenSERP, yt-dlp, Haraj/Apify scraping, LinkedIn profile scraping | REJECT D4 |
| Fabricated databases or counters | REJECT D5 |
| Docker/root installers, Supervisor, Reverb/Horizon on alwaysdata | REJECT D6 |
| "Every 15 minutes a backlink" / "1,000+ keywords ranked this month" demands (L29376-29380) | No tool can guarantee rankings. The suite supplies link-gap data and tracking (§7.9). Outreach and earning links stay a human process |

`COVERAGE_REGISTER.md` lists every individual item behind these rows, with line numbers.

---

## 15. Contradiction register (resolved)

| Topic | Conflicting statements | Resolution |
|---|---|---|
| Laravel version | "Laravel 10" (L8050) vs 11 (L19, L236) vs 12 (L1811, L24669) vs 13 (L26453) | Whatever `kode/composer.json` says. Write Laravel-10-compatible code unless the repo proves otherwise |
| Frontend | Livewire 3 / Tailwind 4 "LOCKED" (L19-21) vs D1 (L790, L1190). Tailwind listed as both current and rejected (L8050) | D1. Tailwind only if already compiled in the repo, never the CDN |
| Lead scoring | 6 models (L85-88, L340, L520, L950, L1269, L693) | Module C as built + additions (§7.5). Hot ≥ 70 |
| Lead statuses | New→Contacted→Qualified→Proposal→Won/Lost vs …→Booked→Lost | Keep whatever the repo has [VERIFY]. Add `booked` only for hospitality leads if missing |
| Job-change cadence | every 15 min vs daily vs weekly | Saved searches per their own frequency. Runner hourly |
| SERP source | OpenSERP/scraper (L24-26, L320, L498, L12577) vs D4 | D4: Serper → SerpApi → Brave |
| Installer PHP | 8.3 (L128) vs 8.2 (L926) | Read `composer.json` |
| Palette | `#0F4C81` / `#E8A33D` (L168-174) vs owner's `#e95a54` Coral, `#2a273c` Navy, `#f2f0eb` Beige, `#8f9793` Muted Green (L12520-12525) | The owner's palette for public site and marketing graphics. The admin keeps the template theme. OPEN Q6 for the admin accent |
| Canonical host | `sm-marketing.alwaysdata.net` vs `dyafa.fandaqah.com` | OPEN Q1 |
| Brand | Dyafa vs Feedswiz vs "DYAPA" (L9738) vs "Dyafa" as a booking source inside the Fandaqah spec (L17380) | "Dyafa Marketing OS". Feedswiz only as the AI Writer name if the owner keeps it (OPEN Q7) |
| Deployed status | "17 finished items live" (L5964) vs "zero live" (L1344) vs live audit (Module C routes 404 today) | Today's audit wins: assume undeployed until `REPO_MAP` + server check |
| Free AI tiers | Groq 1k vs 14.4k RPD, OpenRouter 50 vs 200 RPD, Pollinations keyless vs key required | Read live provider dashboards. Don't hard-code limits |
| OpenSEO facts | v0.0.x ~6k stars vs v0.1.13 ~23.5k stars | Irrelevant to the build. Feature list adopted, not code |
| Fixture count | "~60" (v1) vs 1,275 (today) | Today's audit |

---

## 16. Open questions the owner must answer

1. Which host is canonical: `sm-marketing.alwaysdata.net` or `dyafa.fandaqah.com`? (OAuth, QR, extension, landing links)
2. Which alwaysdata plan? Does it allow long-running Services (queue worker) and how much disk?
3. Single-tenant (one company) or multi-tenant SaaS (customers buy plans)? `/plans` and BeePost suggest SaaS. This changes scoping for every new table.
4. Which WhatsApp provider and which SMS provider are contracted?
5. HubSpot, Zoho, or both? Which Zoho data centre?
6. Admin accent colour: keep the template theme or apply the owner palette (`#e95a54` / `#2a273c` / `#f2f0eb` / `#8f9793`)?
7. Keep "Feedswiz" as the AI Writer's name, or remove it?
8. Usage billing: pass provider costs to customers with a markup (OpenSEO uses 28 %) or absorb them? Per-plan caps?
9. "ecommerce Manager" role: which e-commerce platform (Shopify, WooCommerce, Salla, Zid)? What should this role do in Dyafa?
10. DataForSEO budget: approve its pay-per-use plus the Backlinks subscription for the SEO suite? Without it, backlinks, domain overview and keyword volume show "unknown".
11. Is a Python/FastAPI OpenSEO clone ("PySEO") still wanted as a **separate** product, or is the in-app SEO suite (§7.9) enough?
12. SSO between Dyafa and fandaqah-core for hotel roles: wanted, and which side is the identity provider?
13. Confirm the KSA SMS rules for Ramadan windows and sender suffixes with the contracted SMS provider.
14. Which external worker host (VPS / Oracle Always-Free) can run MoneyPrinterTurbo, TTS and Ollama, if media and AI Operator browser tasks are wanted?
15. Naming collision: the Fandaqah PMS spec uses "Dyafa" for a **booking channel** ("AlinmaPay for Dyafa bookings", "Dyafa totals", SCTH sync of Dyafa reservations, L17380-17383). Is that channel this product, an unrelated platform, or should one of them be renamed?
16. Two requests in the history were never answered: an open-higgsfield-ai video request (L26280) and a travel platform on Duffel/Travelpayouts/PayPal (L27870). Both are logged as SEPARATE in COVERAGE_REGISTER. Confirm they stay outside this repo.
