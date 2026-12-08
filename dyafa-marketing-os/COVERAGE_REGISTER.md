# COVERAGE_REGISTER.md: every item in the project history, with a disposition

Companion to `TECHNICAL_GUIDE.md` v2 and `PROMPT.md` v2. Source: the 29,401-line project history (`prompt.txt`). Each line number `Lnnnn` refers to that file. Each feature, rule, finding, commit and owner request has one row saying where it lands. Nothing is silently skipped: an item is either built (with a phase), already exists, belongs to a separate product, is rejected for a stated reason, is research only, or is an open question for the owner.

No secret values, passwords or developer machine paths appear in this file. Env keys are named only.

## Disposition codes

| Code | Meaning |
|---|---|
| `CORE-Pn` | Built as specified, in phase Pn |
| `ADAPT-Pn` | Built in phase Pn, changed to fit the decision log (e.g. official API instead of scraping, Blade instead of Livewire) |
| `EXISTS` | Already in the app. Verify, don't rebuild |
| `SEPARATE` | A different product (sm-signage, fandaqah-core PMS, voice, travel, trading…) |
| `REJECT-Dn` | Rejected by decision Dn in TECHNICAL_GUIDE §2 |
| `REJECT-LEGAL` / `REJECT-SAFETY` | Rejected for legal (spoofing, grey routes, ToS) or safety reasons |
| `RESEARCH` | Background information. Nothing to build |
| `OPEN` | Needs an owner decision (see TECHNICAL_GUIDE §16) |

Phases: P0 stabilise · P1 shell/sidebar/RBAC · P2 Integration Hub · P3 lead engine · P4 inbox + intelligence · P5 website + AI router + hospitality bridge · P6 SEO & AI-search suite · P7 growth add-ons · P8 platform extensions.

## Totals (1,476 rows)

| Disposition | Rows |
|---|---|
| ADAPT-P0 | 9 |
| ADAPT-P1 | 26 |
| ADAPT-P2 | 32 |
| ADAPT-P3 | 45 |
| ADAPT-P4 | 46 |
| ADAPT-P5 | 49 |
| ADAPT-P6 | 22 |
| ADAPT-P7 | 73 |
| ADAPT-P8 | 56 |
| CORE-P0 | 86 |
| CORE-P1 | 42 |
| CORE-P2 | 38 |
| CORE-P3 | 69 |
| CORE-P4 | 38 |
| CORE-P5 | 31 |
| CORE-P6 | 42 |
| CORE-P7 | 27 |
| CORE-P8 | 62 |
| EXISTS | 78 |
| OPEN | 82 |
| REJECT-D1 | 32 |
| REJECT-D10 | 1 |
| REJECT-D3 | 8 |
| REJECT-D4 | 46 |
| REJECT-D5 | 24 |
| REJECT-D6 | 18 |
| REJECT-D7 | 3 |
| REJECT-D8 | 1 |
| REJECT-LEGAL | 8 |
| REJECT-SAFETY | 13 |
| RESEARCH | 177 |
| SEPARATE | 192 |

Part A covers history lines 1–14720. Part B covers lines 14690–29401 (the overlap was checked by both). Each part ends with its own contradictions list; TECHNICAL_GUIDE §15 resolves them.

---

## Part A: Coverage Register A — history L1-14720 (inventories chunk_0 … chunk_4)

Scope: every product, module, feature, rule, finding, commit and owner request found in source lines 1-14720 of the chat history, with one disposition each. Dispositions use the brief's codes exactly. "Lines" are source-file line numbers taken from the chunk inventories. No secret values appear here; env keys are listed by name only.

Disposition codes: CORE-Pn, ADAPT-Pn, EXISTS, SEPARATE, REJECT-Dn / REJECT-LEGAL / REJECT-SAFETY, RESEARCH, OPEN.
Phases: P0 stabilise · P1 shell/sidebar/RBAC · P2 integration hub · P3 lead engine · P4 inbox + intelligence (WhatsApp inbox, rank tracker, ad library) · P5 website + AI router · P6 SEO/AEO/GEO toolbox · P7 growth add-ons (forms, email broadcasts, YouTube growth, social listening) · P8 platform extensions (public REST API, MCP server, AI Operator, off-host media worker).

---

### 1. "SM Marketing OS" build brief (signage + leads + competitor intel) — L1-217

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 1.01 | Mission: one self-hosted PHP system, "no external SaaS dependencies required" | L9-15 | ADAPT-P2 | Integrations allowed but each optional and degrades to "Not configured" (D9); the "no SaaS" absolute is dropped |
| 1.02 | Module A Hotel Digital Signage engine (whole module) | L39-56 | SEPARATE | sm-signage product (D2) |
| 1.03 | A: Venues/branches with multi-hotel branding | L41 | SEPARATE | sm-signage |
| 1.04 | A: Screens/devices registered by device key, auto-display on first boot | L42 | SEPARATE | sm-signage |
| 1.05 | A: Media library (images, mp4, PDF, URL, YouTube embed, HTML slides) | L43 | SEPARATE | sm-signage; Dyafa keeps only the BeePost post-media library |
| 1.06 | A: Playlists, drag-drop builder, day-parting, recurrence, emergency override | L44-47 | SEPARATE | sm-signage |
| 1.07 | A: "10+ hotel themes" signage templates (Lobby, Restaurant, Gym…) | L48 | SEPARATE | sm-signage |
| 1.08 | A: Player URL /play/{venue}/{screen}?key=, WebSocket refresh, service-worker offline loop | L49-50 | SEPARATE | sm-signage |
| 1.09 | A: One-Tap App (Add to Home Screen, kiosk full-screen) | L51-52 | SEPARATE | sm-signage |
| 1.10 | Stack "LOCKED": PHP 8.3, Laravel 11, Livewire 3, Tailwind 4 | L19-21 | REJECT-D1 | Dyafa stays Laravel 10 + Blade + Alpine + template CSS |
| 1.11 | MySQL 8 with SQLite installer option for shared hosting | L22 | OPEN | Should /install offer SQLite at all, or MySQL-only on alwaysdata? |
| 1.12 | Laravel Queue + Scheduler | L23 | EXISTS | Database queue drained by cron `schedule:run` on alwaysdata (no Supervisor) |
| 1.13 | Built-in multi-engine SERP scraper (Google/Bing/DDG/Yandex) with proxy rotation | L24-26 | REJECT-D4 | Rank data only from Serper/SerpApi/Brave official APIs (P4) |
| 1.14 | Self-hosted OpenSERP (Docker optional) as SERP source, env SERP_ENDPOINT | L24, L70, L136 | REJECT-D4 | Also D6 (no Docker); see section 19 OpenSERP card |
| 1.15 | Headers X-Cache / X-Fallback-Engine / X-Proxy-Mode; "never 503", stale data with warning badge | L25-28 | ADAPT-P4 | Keep "Last known position · Updated Xh ago" badge in rank tracker; drop proxy header |
| 1.16 | Pure HTML5/CSS/JS signage player | L29 | SEPARATE | sm-signage |
| 1.17 | Real-time via Laravel Reverb / Pusher | L30 | ADAPT-P4 | Short polling (15 s) — no long-running socket daemon on shared hosting |
| 1.18 | Email: Mailtrap (dev) / SMTP (prod) | L31 | EXISTS | Laravel mail/SMTP config in template; provider choice moves to integration hub P2 |
| 1.19 | Optional Stripe/PayPal "LEADS-only frictionless checkout" | L32 | OPEN | Does Dyafa sell anything beyond BeePost subscription plans? |
| 1.20 | Deploy /var/www/sm-marketing with Nginx, PHP-FPM, Let's Encrypt | L33 | REJECT-D6 | alwaysdata managed site + automatic SSL |
| 1.21 | Module B: Competitors CRUD (name, domain, logo, notes, status) + keyword assignment | L60 | EXISTS | Competitor Watch module (503 fix commit 6374941) |
| 1.22 | B: Keywords CRUD (intent, priority, target URL) + CSV bulk import | L61 | CORE-P4 | `tracked_keywords` (L6667) + CSV import |
| 1.23 | B: Daily rank tracker keyword × competitor, SERP features, 7d/30d/90d/1y history charts | L62-63 | CORE-P4 | `rank_snapshots` (L6694) |
| 1.24 | B: SerpService failover OpenSERP→Bing→DDG→DB cache, 6 h cache, alert after >2 failures | L64-66 | ADAPT-P4 | Chain becomes Serper→SerpApi→Brave→cache |
| 1.25 | B: Opportunity alerts (competitor enters/leaves top 3, new featured snippet) | L67-70 | CORE-P4 | `rank_alerts` (L6713) |
| 1.26 | "The broken page" /admin/competitors/{id}/keywords must open (CRUD, filters, charts) | L188, L217 | CORE-P0 | Verify on live, add regression test |
| 1.27 | Module C: drag-drop funnel builder, templates Welcome Offer / Free Breakfast / Spa Voucher / Event RSVP / Newsletter | L79-81 | EXISTS | Module C template landing pages (no drag-drop builder; templates only) |
| 1.28 | C: Forms with custom fields, validation, honeypot, UTM capture, source attribution, instant email/SMS confirmation | L82-84 | EXISTS | Module C covers honeypot/UTM/consent; SMS confirmation not built → P4 |
| 1.29 | C: Lead scoring +10 email open, +20 click, +30 visit>60 s, +50 form, +80 booking intent, +100 purchase; alert >70 | L85-88 | ADAPT-P3 | Built model minus email-open points (D7) |
| 1.30 | C: Status dropdown New→Contacted→Qualified→Proposal→Won/Lost; source dropdown; Hot/Warm/Cold auto | L90-92 | EXISTS | Module C lead status dropdown (verify value set) |
| 1.31 | C: QR generator per screen/campaign, dynamic, PNG/SVG/PDF | L93-95 | EXISTS | Campaign QR PNG+SVG built; PDF not built; per-screen QR is sm-signage |
| 1.32 | C: CRM Lite — notes, follow-up reminders, batch email sequences | L96-97 | CORE-P3 | Lead notes/tasks + follow-up sequences (Module C backlog #2) |
| 1.33 | C: Export to CSV / HubSpot / Zoho | L98 | CORE-P2 | CRM export connectors (section 11 item 6) |
| 1.34 | Module D sidebar: Dashboard, Venues, Screens, Playlists, Media, Competitors, Keywords, Ranks, Funnels, Leads, Campaigns, QR Codes, Settings, Health | L102 | ADAPT-P1 | Config-driven sidebar (D8) without the signage entries |
| 1.35 | D: Top-bar live lead counter (today / this month) | L104 | CORE-P3 | LeadEventService live count (L6969) |
| 1.36 | D: Top-bar system health (DB, Queue, Cron, SERP) green/yellow/red | L105 | CORE-P0 | Health pill (L1123) |
| 1.37 | D: Quick "Create" dropdown (Campaign / Landing Page / Screen / Competitor) | L106 | CORE-P1 | Top-bar Create dropdown (L7049), no Screen entry |
| 1.38 | D: Widgets — funnel traffic, top signage screens, ranking changes, pipeline chart, real-time signups | L108-111 | ADAPT-P3 | Drop "top signage screens"; polling instead of real-time |
| 1.39 | D: Dropdown URL selector Venue→Screens→Playlists→Player URL with copy + inline QR | L112-114 | ADAPT-P1 | Kept as Campaign→landing URL/QR + `url_shortcuts`; venue/screen chain is sm-signage |
| 1.40 | D: Activity log (Spatie Activitylog) | L116 | CORE-P1 | Audit log in admin shell |
| 1.41 | Module E install.sh (curl … bash, systemd/supervisord, Docker SERP, root) | L118-138 | REJECT-D6 | Web installer only |
| 1.42 | E: Web installer /install fallback for no-SSH hosting | L140 | EXISTS | Installer exists (L1005) |
| 1.43 | Seeded roles Super Admin / Manager / Receptionist | L131 | ADAPT-P1 | Merged into one Dyafa role set (see contradictions) |
| 1.44 | Sanctum + Spatie roles/permissions | L145 | CORE-P1 | RBAC in shell; Sanctum used for P8 API tokens |
| 1.45 | Optional 2FA (Google Authenticator) | L146 | CORE-P1 | Admin 2FA |
| 1.46 | Rate limiting | L147 | CORE-P0 | Throttle public forms, webhooks, login |
| 1.47 | reCAPTCHA v3 on forms | L148 | OPEN | Module C uses honeypot + min fill time; add reCAPTCHA? (conflicts with "no CAPTCHA for QR flow" L961) |
| 1.48 | GDPR: cookie consent, terms, data export/delete | L149 | CORE-P3 | Consent + DSAR export/erase on leads |
| 1.49 | Upload validation (mime, size) + "virus-scan placeholder" | L150 | CORE-P0 | Real validation; no placeholder (D5) |
| 1.50 | Forced HTTPS, HSTS, CSP | L151 | CORE-P0 | Security headers |
| 1.51 | "503 killer": every external call try/catch + queue + retry(3, backoff) | L157 | CORE-P2 | Standard integration-hub HTTP client |
| 1.52 | SERP down → last-known data "Updated 2h ago", admin notified once per day | L158 | CORE-P4 | Rank tracker behaviour |
| 1.53 | Queue worker dies → health check + auto-restart | L159 | ADAPT-P0 | Cron-run `queue:work --stop-when-empty`; health pill shows last run |
| 1.54 | DB lost → HandleDatabaseLoss middleware friendly maintenance page with ETA | L160 | CORE-P0 | Friendly error page instead of 500/503 (D9 spirit) |
| 1.55 | Fonts Inter / Plus Jakarta Sans | L169 | OPEN | Font not decided; owner said "follow patterns fonts" (L12520) |
| 1.56 | Colours #0F4C81 Corporate Blue / #E8A33D Hospitality Gold / #16A34A / #DC2626 | L170 | RESEARCH | Superseded by owner palette (L12520-12525) |
| 1.57 | Dark mode, hover lifts, skeletons, toasts | L171 | OPEN | Keep only if the template supports dark mode without new stack |
| 1.58 | Responsive 320 px to 4K, WCAG AA | L172-174 | CORE-P0 | Phone-layout finding 142 |
| 1.59 | README with architecture diagram and API docs | L180 | CORE-P0 | TECHNICAL_GUIDE.md; API docs at P8 |
| 1.60 | Seeders: demo hotel, screens, competitor keywords, leads | L183 | REJECT-D5 | No demo data in production |
| 1.61 | Postman/Insomnia collection | L184 | CORE-P8 | With public REST API |
| 1.62 | Default admin credentials written in the brief (force change on first login) | L185 | REJECT-SAFETY | Installer creates the admin; never ship default credentials |
| 1.63 | /admin/health all green | L186 | EXISTS | Endpoint exists (L1129) |
| 1.64 | Acceptance: junior receptionist can create a welcome campaign in <60 s, "never see an error, never lose data" | L192-203 | CORE-P0 | Acceptance criterion for D9 / friendly errors |
| 1.65 | "DO NOT output placeholders… DO NOT use mock data" | L202 | CORE-P0 | Working rule (D5) |
| 1.66 | Build order E→D→A→B→C | L214 | RESEARCH | Superseded by P0-P8 plan |
| 1.67 | Offer: separate prompt only for fixing /admin/competitors/{id}/keywords | L217 | CORE-P0 | Same as 1.26 |

### 2. "Fandaqah Platform — Full Upgrade Blueprint" (GCC hotel booking/OTA platform) — L220-729

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 2.01 | Product identity: GCC hotel booking & OTA management platform, AR/EN | L230-234 | SEPARATE | fandaqah-core (D3) |
| 2.02 | Architecture: Laravel 11, Livewire 3, Tailwind 4, Redis, multi-tenant team_id | L236-243 | REJECT-D1 | Not for Dyafa; fandaqah-core has its own stack |
| 2.03 | RTL-first Arabic default | L240 | CORE-P1 | AR/EN + RTL in admin shell (Module C already RTL) |
| 2.04 | PWA one-tap app | L241 | OPEN | Is a PWA manifest wanted for the Dyafa admin? |
| 2.05 | REST API + tokens for channel-manager partners | L242 | SEPARATE | fandaqah-core |
| 2.06 | A Auth & onboarding: roles Hotel Owner/Property Manager/Receptionist/Accountant, property wizard, KYC | L247-251 | SEPARATE | fandaqah-core |
| 2.07 | B Owner dashboard (today's rooms, arrivals, revenue, push via Firebase/OneSignal) | L253-258 | SEPARATE | fandaqah-core Owner App |
| 2.08 | C Rate & inventory engine (colour calendar, bulk rates, Eid/National Day templates, CTA/CTD) | L260-267 | SEPARATE | fandaqah-core Rate Management |
| 2.09 | D Booking management, unified booking inbox, per-booking WhatsApp chat, vouchers, refunds | L269-275 | SEPARATE | fandaqah-core; Dyafa's WhatsApp inbox is for leads only (P4) |
| 2.10 | E Reviews & reputation (reply AR/EN, auto request, competitor review comparison) | L277-282 | SEPARATE | fandaqah-core |
| 2.11 | E PSI (Property Service Index) widget | L282 | SEPARATE | fandaqah-core |
| 2.12 | F Analytics & revenue (ADR, RevPAR, occupancy, channel attribution) | L284-289 | SEPARATE | fandaqah-core |
| 2.13 | G Promotions & yield (flash sale, early bird, stacking, commission calculator) | L291-296 | SEPARATE | fandaqah-core |
| 2.14 | H Content & listing (photos, meal plans, Halal/Majlis amenity tags) | L298-303 | SEPARATE | fandaqah-core |
| 2.15 | I Channel manager (Agoda AEW, Booking.com Connectivity, Expedia EPS Rapid, SiteMinder/Cloudbeds bridge) | L305-315 | SEPARATE | fandaqah-core Channel Manager |
| 2.16 | J Ad Spy: Meta Ad Library by page_id (creative, copy, platforms, start date, impressions) | L320, L475 | ADAPT-P4 | Ad-library module via official Meta Ad Library API; needs Meta developer token (L1284) |
| 2.17 | J "Meta Ad Library scraper" wording | L320 | REJECT-D4 | API only |
| 2.18 | J Google Ads Transparency Center | L321, L476 | ADAPT-P4 | No official API: deep link + manual entry only, no scraping |
| 2.19 | J TikTok Ad Library / Creative Center API or manual entry | L322, L477 | ADAPT-P4 | Official TikTok commercial-content API where eligible, else manual entry |
| 2.20 | J Weekly competitor landing-page snapshot (screenshot + HTML diff via Browshot/Puppeteer) | L323, L478 | ADAPT-P8 | Off-host browser worker behind HTTP contract (D10); competitor's own public site, rate-limited |
| 2.21 | J Recommendation engine (Family/Business/Couples/Hajj-Umrah/Long-stay angles; >30-day ad = "High Priority Response") | L325, L479-481 | CORE-P5 | AI-router suggestion over ad-library data |
| 2.22 | J Keyword/SERP tracking reusing OpenSERP ("hotel in [city]", "ramadan offer [city]") | L327-330, L484 | ADAPT-P4 | Rank tracker on official SERP APIs |
| 2.23 | J Weekly competitor digest email | L332, L488 | CORE-P4 | Weekly digest from rank + ad-library data |
| 2.24 | Ad Spy UI: card grid, tabs Ads/Keywords/Landing Pages/Rate History/Notes, "Scan Now" | L485-488 | CORE-P4 | Competitor detail tabs on existing Competitor Watch |
| 2.25 | Ad Spy tables competitors, competitor_ads, competitor_keywords, competitor_keyword_ranks, competitor_snapshots, competitor_rate_history | L490-493 | ADAPT-P4 | Add `competitor_ads` (+ snapshots at P8) to existing Competitor model |
| 2.26 | Ad Spy jobs SpyMetaAds, SpyGoogleAds, SnapLandingPage, TrackSerpRanks, BuildWeeklyDigest | L494 | ADAPT-P4 | Cron jobs, official APIs only |
| 2.27 | Ad Spy "proxy rotation… include fallback scraping" | L496-498 | REJECT-D4 | — |
| 2.28 | Competitor rate history (rival room rates) | L493 | OPEN | Competitor Watch already scans "room rates" (L749): which source, and is it licensed/official (D4)? |
| 2.29 | K Funnel builder sections Hero/Gallery/Offer/Reviews/CTA | L337 | EXISTS | Module C templates |
| 2.30 | K QR per property/campaign/screen | L338 | EXISTS | Campaign QR (screen QR = sm-signage) |
| 2.31 | K UTM with first-touch and last-touch attribution | L339 | EXISTS | Module C UTM pinning |
| 2.32 | K Scoring +10 page view/+25 offer click/+40 phone/+60 WhatsApp/+100 booking | L340 | RESEARCH | Superseded by built Module C model (L1269) |
| 2.33 | K Sequences welcome / abandoned booking / post-stay review / win-back | L341 | ADAPT-P3 | Lead follow-up sequences only; booking/post-stay sequences are fandaqah-core |
| 2.34 | K WhatsApp Business API chatbot booking | L342 | SEPARATE | Booking chatbot = fandaqah-core; lead WhatsApp replies = Dyafa P4 |
| 2.35 | K SEO toolkit: AI meta title/description, sitemap, schema.org Hotel | L343 | ADAPT-P6 | Landing-page SEO (meta, sitemap, JSON-LD) in SEO toolbox |
| 2.36 | L Finance & payments (commission, payouts, KNET/Apple Pay/STC Pay/Tabby/Tamara, ZATCA VAT) | L345-352 | SEPARATE | fandaqah-core |
| 2.37 | M Staff & operations (housekeeping board, maintenance tickets, shift notes) | L354-358 | SEPARATE | fandaqah-core |
| 2.38 | N Settings: API keys manager, webhook log viewer, activity log | L360-364 | CORE-P2 | Integration hub key store + webhook log |
| 2.39 | N Daily DB dump with one-click restore | L365 | OPEN | Rely on alwaysdata backups, or build in-app restore? |
| 2.40 | N Health monitor (DB, queue, cron, storage, OTA) | L366 | CORE-P0 | Health pill/page (no OTA check) |
| 2.41 | N Update checker with one-click patch | L367 | OPEN | Wanted? Risky on shared hosting |
| 2.42 | Installer: Let's Encrypt if root, start SERP container | L369-381 | REJECT-D6 | — |
| 2.43 | Installer "NEVER fail silently — show clear error and rollback" | L381 | CORE-P0 | Installer error handling |
| 2.44 | URL chain Property→Room→Rate Plan→booking URL | L386 | SEPARATE | fandaqah-core |
| 2.45 | URL chain Campaign→landing URL/QR | L388 | EXISTS | Module C share dropdown |
| 2.46 | Empty states "Create your first X" | L390 | CORE-P1 | Shell UX standard |
| 2.47 | Arabic fonts IBM Plex Sans Arabic / Cairo | L394 | OPEN | Font decision with owner palette |
| 2.48 | Deliverables: ER diagram + admin manual | L398, L403 | CORE-P0 | TECHNICAL_GUIDE.md |
| 2.49 | Deliverables: OpenAPI + Postman | L399-400 | CORE-P8 | With public REST API |
| 2.50 | Deliverable: 10-minute setup video script | L402, L710 | OPEN | Wanted for Dyafa? |
| 2.51 | Seed data 3 properties / 10 rooms / 20 bookings / Riyadh-Jeddah-Dammam competitor set | L404 | REJECT-D5 | — |
| 2.52 | Quality bar: PestPHP tests for all CRUD | L407 | ADAPT-P0 | Existing PHPUnit suite (2,230 tests, L1253); tests per feature |
| 2.53 | Quality bar: dashboard <2 s; ad-spy jobs never block UI; full audit trail | L408-412 | CORE-P0 | Performance + async jobs rule |
| 2.54 | Execution order 1-9, "output ER schema first and wait for approval" | L414-425 | RESEARCH | — |
| 2.55 | Modular prompt Channel Manager (ChannelInterface, Booking/Agoda/Expedia adapters, channel_logs) | L432-465 | SEPARATE | fandaqah-core |
| 2.56 | Lead Gen modular: sections + templates Ramadan Package / Honeymoon | L507-510 | ADAPT-P3 | Add seasonal templates to Module C |
| 2.57 | Lead Gen: short URL https://fandaqah.com/f/{slug} | L513 | CORE-P3 | Short links on Dyafa domain (domain OPEN, see 10.20) |
| 2.58 | Lead Gen: QR 256/512/1024 in SVG/PNG/PDF | L515 | ADAPT-P3 | Add sizes + PDF to existing QR |
| 2.59 | Lead Gen: form fields check-in/check-out/guests/room type, conditional logic, honeypot + reCAPTCHA | L517 | ADAPT-P7 | Conditional logic belongs to forms builder |
| 2.60 | Lead Gen: auto-assign round-robin or nearest | L523 | CORE-P3 | Lead assignment |
| 2.61 | Lead Gen: notify via push/email/SMS | L524 | CORE-P3 | Email + in-app now; SMS at P4 |
| 2.62 | Lead Gen: funnel analytics (views, opt-ins, conversion %, top source) | L538 | CORE-P3 | Campaign analytics |
| 2.63 | Lead Gen: meta, sitemap.xml, robots.txt, Hotel JSON-LD on landing pages | L539 | ADAPT-P6 | SEO toolbox for landing pages |
| 2.64 | Finance modular prompt (commission fields, payouts, KNET/STC drivers, ZATCA QR, Fatoorah CSV) | L544-585 | SEPARATE | fandaqah-core |
| 2.65 | 90-day roadmap, OTA partner applications | L589-604 | SEPARATE | fandaqah-core |
| 2.66 | Server: Redis 7, Nginx, Supervisor, Node 20, Ubuntu 22.04 | L608-676 | REJECT-D6 | — |
| 2.67 | nwidart/laravel-modules (`module:make …`) | L621 | OPEN | Adopt a module package in kode/ or keep current folder structure? |
| 2.68 | Composer package "allenjd3v-each-downloads" (hallucinated) | L618 | REJECT-SAFETY | Supply-chain risk; never install |
| 2.69 | Cron list (channels, adspy hourly, serp daily 06:00, leads sequences 30 min, finance, weekly digest, backup) | L649-661 | ADAPT-P0 | Dyafa scheduler keeps serp/sequences/digest; OTA + finance jobs are fandaqah-core |
| 2.70 | Named queues via `supervisorctl start fandaqah-worker:*` | L663-669 | REJECT-D6 | Single database queue via cron |
| 2.71 | UptimeRobot on /health | L676 | CORE-P0 | Optional external uptime monitor |
| 2.72 | CMO playbook: intent data (SERP alert) + ad-spy angle | L682-684 | CORE-P4 | Rank alerts + ad library feed campaigns |
| 2.73 | CMO: social proof "X guests booked this week" | L686 | REJECT-D5 | Only with real booking counts from fandaqah-core API |
| 2.74 | CMO: urgency when inventory <20% → "Last chance" | L688 | SEPARATE | Needs PMS inventory (fandaqah-core) |
| 2.75 | CMO: "92% open rate in GCC" WhatsApp claim | L690 | REJECT-D5 | Unsourced claim |
| 2.76 | CMO: referral widget (10% next booking) | L692 | SEPARATE | Booking loyalty = fandaqah-core |
| 2.77 | CMO: score ≥80 → SMS to manager with "Call now" | L693 | ADAPT-P4 | Hot-lead alert channel SMS optional (threshold 70 as built) |
| 2.78 | One-shot prompt (11 steps, 50-property seed) | L697-716 | RESEARCH | — |
| 2.79 | Typo/brand "Fandagraha" throughout | L286, L346, L435 | RESEARCH | Naming hygiene only |

### 3. "PLATFORM AUDIT — Fandaqah / Competitor Watch" — L732-979

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 3.01 | Root cause of 503: full competitor scan (keywords, OSM, rivals, room rates) inside one HTTP request | L749 | EXISTS | Fixed in commit 6374941 |
| 3.02 | Async ScanRunner returns instantly, page reloads with results | L750-752 | EXISTS | Commit 6374941, branch fix/n8n-webhook-setup; not pushed/uploaded at L758 |
| 3.03 | Double-scan lock | L752 | EXISTS | Same commit |
| 3.04 | Scheduler fallback + same-process continue after response | L753 | EXISTS | Same commit |
| 3.05 | Settings lookup reduced 3×→1× per request | L754 | EXISTS | Same commit |
| 3.06 | 67 competitor tests + 1 new lock test pass; responsive verified | L754-756 | EXISTS | — |
| 3.07 | Batch 1 upload: CompetitorController, ScanRunner, ScanCompetitorsPending + optimize:clear | L766-770 | EXISTS | Pending upload |
| 3.08 | Batch 2: n8n webhook files "still waiting" | L773 | EXISTS | Pending upload |
| 3.09 | Competitor Watch "Save & search now" → "Scan started in the background" <2 s, "already running" | L775-779 | EXISTS | Smoke test L1047 |
| 3.10 | Cancelled: full SM Marketing OS rebuild | L789 | REJECT-D1 | — |
| 3.11 | Cancelled: Livewire 3 / Tailwind 4 frontend | L790 | REJECT-D1 | — |
| 3.12 | Cancelled: scraping Google/Bing | L791 | REJECT-D4 | — |
| 3.13 | Cancelled: "building it all at once" → phased delivery | L792, L970 | CORE-P0 | Working rule: one phase at a time |
| 3.14 | Allowed standalone: QR codes, campaign URL builder, lead capture | L794, L1194 | EXISTS | Delivered as Module C |
| 3.15 | P0-1 stale scan lock: `competitor_scan_lock:{hotelId}` with started_at, 10-min TTL, steal if older, release in finally (Prompt A) | L800-806, L888-899 | CORE-P0 | Two tests specified; "do not change any other behavior" |
| 3.16 | P0-2 upload both batches + optimize:clear | L808-812 | CORE-P0 | Deployment gap |
| 3.17 | P0-3 verify alwaysdata cron fires schedule:run every minute | L814-829, L879 | CORE-P0 | — |
| 3.18 | P0-4 health indicator pill | L830 | CORE-P0 | — |
| 3.19 | Hosting finding: ignore_user_abort/fastcgi_finish_request cannot beat fastcgi_read_timeout; alwaysdata lacks Supervisor | L829 | CORE-P0 | Design constraint (≤30 s requests, cron queue) |
| 3.20 | P1-1 Dropdown URL selector, "no new frontend framework" (Prompt B) | L833, L901-918 | ADAPT-P1 | Campaign/landing URL picker; venue/screen part is sm-signage |
| 3.21 | Prompt B: new table `url_shortcuts` (name, url, qr_path, created_by) | L914 | CORE-P1 | Reusable link picker |
| 3.22 | P1-2 web installer /install gated by APP_INSTALLED, locks after success (Prompt C) | L835, L921-936 | EXISTS | Installer exists; verify lock + requirements page |
| 3.23 | Prompt C: installer runs `migrate:fresh --seed` | L930 | REJECT-SAFETY | Destroys data on re-run; use `migrate --force`, no demo seed |
| 3.24 | P1-3 Qualified lead engine (Prompt D): leads, lead_events, lead_statuses, funnel_pages | L837, L939-964 | EXISTS | Delivered as Module C (campaign_leads/events) |
| 3.25 | Prompt D scoring email_open +10 | L950 | REJECT-D7 | — |
| 3.26 | Prompt D /lp/{slug} renders JSON sections; public form API | L960 | EXISTS | Module C LandingController |
| 3.27 | Prompt D "no CAPTCHA required for signage QR flow" | L961 | OPEN | Same question as 1.47 |
| 3.28 | P1-4 QR generator | L838 | EXISTS | Module C |
| 3.29 | P1-5 mobile-first owner dashboard | L839 | SEPARATE | fandaqah-core Owner App |
| 3.30 | P1-6 rate & inventory control | L840 | SEPARATE | fandaqah-core |
| 3.31 | P2 Arabic/RTL default | L847 | CORE-P1 | — |
| 3.32 | P2 KNET / Apple Pay / STC Pay | L848 | SEPARATE | fandaqah-core |
| 3.33 | P2 Eid / National Day presets | L849 | ADAPT-P3 | Seasonal campaign templates (rate presets stay in fandaqah-core) |
| 3.34 | P2 review management AR/EN | L850 | SEPARATE | fandaqah-core |
| 3.35 | P2 PSI score | L851 | SEPARATE | fandaqah-core |
| 3.36 | P2 channel sync "official APIs or certified partners, never screen-scrape" | L852-855 | SEPARATE | fandaqah-core (same principle as D4) |
| 3.37 | P3 promotions/yield, financial transparency, analytics suite | L859-864 | SEPARATE | fandaqah-core |
| 3.38 | P3 competitor ad spy "via approved ad libraries — not scraping" | L866 | CORE-P4 | Ad library module |
| 3.39 | Recommended sequence P0→P3 | L972-975 | RESEARCH | Superseded by P0-P8 |
| 3.40 | Offer: full developer spec for any P1 item | L979 | RESEARCH | — |

### 4. "EXECUTIVE RESPONSE TO THE PLATFORM AUDIT" — L981-1246

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 4.01 | Finished: CSV import of prospects | L999 | EXISTS | Committed; not live at L1344 |
| 4.02 | Finished: OpenStreetMap lead source | L999 | EXISTS | Committed |
| 4.03 | Finished: contact guide | L999 | EXISTS | Committed |
| 4.04 | Finished: n8n webhooks (7 workflows) | L999 | EXISTS | Commit 655d487 |
| 4.05 | Finished: 503 fix | L999 | EXISTS | Commit 6374941 |
| 4.06 | Finished: Fandaqah module fit — scores every lead against 24 modules | L999, L1216 | EXISTS | Committed |
| 4.07 | Deployment gap: 295 files in kode/ not live; 503 still live; large CSV import crashes; n8n points to nothing | L990, L1000 | CORE-P0 | Upload + verify |
| 4.08 | Finding 141: /admin/prospects/analytics server error (missing column / N+1 / chart key mismatch) | L1057-1076 | CORE-P0 | Reproduce with APP_DEBUG on staging, add test |
| 4.09 | Finding 142: phone layout 1425 px wide on 390 px screen (missing min-w-0 / overflow-x-auto) | L1080-1103 | CORE-P0 | Test 390/414/768 on every page |
| 4.10 | Bug: free-source fields | L1002 | CORE-P0 | — |
| 4.11 | Bug: untested providers | L1002 | CORE-P0 | Per-provider "Check connection" (P2) |
| 4.12 | Bug: stale check IDs | L1002 | CORE-P0 | — |
| 4.13 | Large CSV import: batches of 10-100 without timeout | L990, L1049 | CORE-P0 | Chunked import under 30 s |
| 4.14 | Deployment protocol: backup first ("Non-Negotiable") | L1011 | CORE-P0 | — |
| 4.15 | "Upload the entire list. Partial uploads are how production breaks." | L1022 | CORE-P0 | Upload checklist rule |
| 4.16 | Upload list file path containing developer's Windows username | L1019 | REJECT-SAFETY | Personal info; never publish |
| 4.17 | Server commands: composer install --no-dev, migrate --force (18 migrations), optimize:clear, fandaqah:check-links | L1026-1029 | CORE-P0 | Deploy runbook |
| 4.18 | Env key families PROSPECT_*, WHATSAPP_*, N8N_ENABLED, N8N_CALLBACK_SECRET (32+ chars) | L1035-1038 | CORE-P2 | Integration hub; names only in docs |
| 4.19 | Cron = alwaysdata scheduled task `schedule:run` every minute | L1040-1045 | CORE-P0 | — |
| 4.20 | Smoke tests (Competitor Watch <2 s, Fill 7 webhook URLs, CSV import batches) | L1047-1051 | CORE-P0 | — |
| 4.21 | Priority 1: landing pages + QR + UTM lead capture with module-fit scoring | L1109-1119 | EXISTS | Module C |
| 4.22 | Priority 1: score >70 alert assigned to a sales rep | L1117 | CORE-P3 | Assignment + alert |
| 4.23 | Priority 2: health pill (DB, queue, cron, SERP engine, n8n) from /admin/health | L1123-1132 | CORE-P0 | — |
| 4.24 | Priority 3: WhatsApp inbox + lead tracking via MSG91 or Twilio | L1136-1145 | CORE-P4 | Provider list widened in 11.62 |
| 4.25 | Dropdown URLs already done in n8n setup (auto-derived, live check, fill 7 workflows, token generator) | L1151-1159 | EXISTS | Commit 655d487 |
| 4.26 | HealthCheckController (database, queue, cron, serp, n8n, storage, env) + green/amber/red pill | L1163-1182 | CORE-P0 | — |
| 4.27 | Not doing: Livewire/Tailwind rebuild | L1190 | REJECT-D1 | — |
| 4.28 | Not doing: digital signage | L1191 | SEPARATE | sm-signage (D2) |
| 4.29 | Not doing: search-engine scraping | L1192 | REJECT-D4 | — |
| 4.30 | Already exists: fandaqah-core PMS | L1005 | SEPARATE | fandaqah-core |
| 4.31 | CMO funnel Awareness→Landing→Capture→Qualify→Nurture→Convert (CRM booking + channel sync) | L1214-1232 | CORE-P3 | Lead engine; "Convert" = deep link/API to fandaqah-core |
| 4.32 | Claim "best free hotel lead source in the GCC (OSM + DNS + website intelligence)" | L1216 | EXISTS | OSM + website intelligence built; marketing claim must be verifiable (D5) |
| 4.33 | Request: owner to send smoke-test results | L1242 | OPEN | Results never recorded in history range |

### 5. "MODULE C — Campaign landing pages, QR, scoring" approval — L1249-1352

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 5.01 | Module C scope: templates, forms, QR, UTM pinning, scoring, alerts, consent, bot protection, CSV hardening, Arabic RTL, responsive | L1261 | EXISTS | Committed in one commit; zero live (L1344) |
| 5.02 | CSV formula neutralisation | L1262 | EXISTS | — |
| 5.03 | Honeypot + minimum fill time + server-side 60-second credit validation | L1262 | EXISTS | — |
| 5.04 | Dedup by email/mobile; pre-form action attribution; first/last touch | L1263 | EXISTS | — |
| 5.05 | 7 new tests; 2,230 passing; real browser 1440/390 EN/AR | L1253, L1264 | EXISTS | — |
| 5.06 | Arabic 11,260 px width bug caught and fixed | L1265 | EXISTS | — |
| 5.07 | Scoring Opened 10 → Clicked 20 → 60 s stay 30 → Form 50 → Preferred date 80; hot at 70, single alert | L1269-1270 | ADAPT-P3 | Keep; confirm "Opened" is a page open, not an email open (D7) |
| 5.08 | Template "Fandaqah demo request" | L1324 | EXISTS | — |
| 5.09 | Share dropdown with Instagram option | L1325 | EXISTS | — |
| 5.10 | Lead shows score, source, status dropdown | L1327 | EXISTS | — |
| 5.11 | QR download PNG and SVG | L1328 | EXISTS | — |
| 5.12 | UI path Prospect Intelligence → "Campaigns & landing pages" → Create | L1323 | EXISTS | Moves into config-driven sidebar at P1 |
| 5.13 | Upload list (composer.json/lock, config/landing_campaigns.php, migration 2026_11_10_110000, models Campaign/CampaignLead/CampaignEvent, CampaignEngine, CampaignLinks, RendersProspectPages, 3 controllers, routes, views, landing.css) | L1293-1312 | EXISTS | Pending upload |
| 5.14 | `composer install` REQUIRED on server for the QR library | L1317 | CORE-P0 | Confirm composer runs on alwaysdata |
| 5.15 | Backlog #1: fix 141 + 142 | L1278 | CORE-P0 | — |
| 5.16 | Backlog #2: follow-up sequences 1 h/24 h/72 h WhatsApp + email | L1281 | CORE-P3 | Email part P3; WhatsApp part P4 |
| 5.17 | Backlog #3: Meta Ad Library competitor ads (needs Meta developer token from Fandaqah) | L1284 | CORE-P4 | Ad library |
| 5.18 | Backlog #4: work inside fandaqah-core (Channel Manager / Owner App) | L1285 | SEPARATE | fandaqah-core |
| 5.19 | Accountability: 7 features delivered, zero live | L1344 | CORE-P0 | Deployment gap |
| 5.20 | Reply "3" or "2" — numbering does not match backlog table | L1336, L1352 | OPEN | See contradictions |

### 6. SignalHire "ATS / CRM / Services Integrations — 25+ tools" page (pasted research) — L1355-1442

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 6.01 | Page claims "Connect with 25+ tools in a few clicks", "Skip coding" | L1355-1362 | RESEARCH | Marketing copy only |
| 6.02 | SourceOwls (jobs marketplace) | L1364 | RESEARCH | Recruiting tool; out of scope for hotel B2B marketing |
| 6.03 | Catsone / CATS (ATS) | L1366 | RESEARCH | Recruiting ATS; CSV preset idea only |
| 6.04 | Avionté (Compas) staffing suite | L1368 | RESEARCH | Recruiting |
| 6.05 | PcRecruiter (ATS) | L1370 | RESEARCH | Recruiting |
| 6.06 | Recruitee (hiring platform) | L1372 | RESEARCH | Recruiting |
| 6.07 | Reply.io (multichannel sales engagement) | L1374 | RESEARCH | Dyafa runs its own sequences (P3/P7); export via webhook possible |
| 6.08 | Zoho Recruit (ATS) | L1376 | RESEARCH | Recruiting |
| 6.09 | Salesforce (CRM) | L1378 | ADAPT-P2 | Signed webhook/CSV preset first; native connector after HubSpot/Zoho |
| 6.10 | Pipedrive (CRM) | L1380 | ADAPT-P2 | Same as Salesforce |
| 6.11 | HubSpot (CRM) | L1382 | CORE-P2 | HubSpot exporter (11.48) |
| 6.12 | JazzHR (recruitment) | L1384 | RESEARCH | Recruiting |
| 6.13 | Zoho CRM | L1386 | CORE-P2 | Zoho exporter (11.50) |
| 6.14 | Recruiterflow (ATS) | L1388 | RESEARCH | Recruiting |
| 6.15 | Crelate (talent) | L1390 | RESEARCH | Recruiting |
| 6.16 | JobAdder | L1392 | RESEARCH | Recruiting |
| 6.17 | Ceipal | L1394 | RESEARCH | Recruiting |
| 6.18 | Loxo (talent intelligence) | L1396 | RESEARCH | Recruiting |
| 6.19 | ActiveCampaign (email/CRM) | L1398 | ADAPT-P2 | Webhook/CSV preset; Dyafa's own broadcasts at P7 |
| 6.20 | Ashby (recruiting) | L1400 | RESEARCH | Recruiting |
| 6.21 | ClickUp (work OS) | L1402 | RESEARCH | Task export possible via n8n; no native connector |
| 6.22 | Workable (recruiting) | L1404 | RESEARCH | Recruiting |
| 6.23 | Salesloft (revenue orchestration) | L1406 | RESEARCH | Sales engagement; not planned |
| 6.24 | Interseller (email finding/sequences) | L1408 | RESEARCH | Superseded by Hunter/Snov/Tomba (P3) |
| 6.25 | Manatal (ATS) | L1410 | RESEARCH | Recruiting |
| 6.26 | Big Biller (ATS + CRM) | L1412 | RESEARCH | Recruiting |
| 6.27 | Clockwork (executive search) — omitted from later categorised table | L1414, L2615-2620 | RESEARCH | Recruiting |

### 7. SignalHire Person API "Candidate Object" documentation (pasted research) — L1444-1780

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 7.01 | Async callback delivery vs sync `withoutWaterfall: true` | L1447-1449 | ADAPT-P2 | Pattern for async provider jobs: request → callback/poll, never block >30 s |
| 7.02 | Top-level fields uid, fullName, gender, headLine, summary, photo, locations, skills, experienceYears | L1450-1560 | ADAPT-P3 | Field mapping reference for Prospect (no gender/photo stored) |
| 7.03 | contacts[] types (email, phone, link, skype, telegram, whatsapp…), rating 70/100, subType work/personal/mobile | L1560-1590 | ADAPT-P3 | Store contact confidence (as email-lookup confidence_score) |
| 7.04 | `withoutContacts: true` → contacts always [] | L1568 | RESEARCH | — |
| 7.05 | social[] type code table (li, fb, tw, x, ig, gh, yt … ~60 codes) | L1592-1644 | RESEARCH | Only LinkedIn/company website URL kept on prospects |
| 7.06 | experience[] (position, company, current, started/ended, companyUrl, size, industry) | L1645-1700 | ADAPT-P3 | Job-change detection uses current title + company only |
| 7.07 | education[], language, organization, certification, course, project, publication, patent, honorAward | L1700-1766 | RESEARCH | Not stored (data minimisation) |
| 7.08 | Occasional fields addresses[], dob, names[] | L1767-1780 | REJECT-LEGAL | Personal data beyond business contact (PDPL/GDPR minimisation) |
| 7.09 | Sample PII (fictional John Doe records) | L1454-1527 | RESEARCH | Documentation sample |
| 7.10 | SignalHire itself as a paid data provider (POST /api/v1/candidate/search) | L2466 | OPEN | Add as optional licensed provider (D4/D9), or never? |

### 8. "LeadPro" — SignalHire-style prospecting admin, 14 sidebar options (Filament) — L1783-2784

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 8.01 | Option 1: Bulk license · 900M+ profiles | L1813, L2244 | REJECT-D5 | Invented dataset size |
| 8.02 | Option 2: Custom contact details (manual lookup; masked reveal gated by `customContactReveal`, every reveal in RevealLog) | L1814, L2245, L2540-2555 | ADAPT-P3 | Masked contact fields + permission + reveal log in Prospect Intelligence |
| 8.03 | Option 3: Unlimited users (invite by email) | L1815, L2246 | ADAPT-P1 | Team invites under RBAC; "unlimited" label dropped, plan limits apply |
| 8.04 | Option 4: Access to 900M+ profiles | L1816 | REJECT-D5 | Show real per-source counts only |
| 8.05 | Option 5: Access to 30M+ companies | L1817 | REJECT-D5 | Real OSM/company record counts only |
| 8.06 | Option 6: Unlimited exports (no row cap) | L1818, L2250 | ADAPT-P3 | Chunked/streamed CSV export; no "unlimited" marketing claim |
| 8.07 | Option 7: Prospecting bulk show (bulk reveal with confirmation) | L1819, L2251 | ADAPT-P3 | Bulk reveal action + reveal log |
| 8.08 | Option 8: CSV enrichment (upload → map → enrich → download) | L1820, L2252, L2586-2610 | ADAPT-P3 | Extends existing CSV import with configured email-lookup providers, queued in small batches |
| 8.09 | Option 9: Team management (roles, activity log, seats) | L1821, L2253 | CORE-P1 | — |
| 8.10 | Option 10: CSV export of any resource | L1822, L2254 | CORE-P3 | Leads/prospects/companies export with audit row |
| 8.11 | Option 11: Browser extension (Chrome/Firefox MV3) | L1823, L2255 | EXISTS | "Dyafa Leads" extension delivered as code (section 10), pending upload |
| 8.12 | Option 12: ATS/CRM integration (toggles, webhook URL, secret, test button, field mapping) | L1824, L2256, L2129-2139 | CORE-P2 | HubSpot/Zoho + HMAC-signed outbound webhooks |
| 8.13 | Option 13: Job changes tracking | L1825, L2257 | EXISTS | `pi_job_changes` delivered (section 10) |
| 8.14 | Option 14: API access (Sanctum tokens issue/revoke, scopes, shown once, hashed) | L1826, L2258, L2141-2149 | CORE-P8 | Public REST API |
| 8.15 | Stack: Filament v4, Laravel 12, Livewire-based panel | L1789-1811, L2315, L2375 | REJECT-D1 | — |
| 8.16 | spatie/laravel-permission roles & permissions | L1793, L2027-2052 | CORE-P1 | RBAC (package choice to confirm against template) |
| 8.17 | Sidebar UX: collapsible desktop + mobile drawer, active highlight, count badges, permission-based visibility, keyboard accessible | L1841-1852, L2284-2301 | ADAPT-P1 | Config-driven Blade sidebar (D8) |
| 8.18 | `config/leadpro.php` data-driven menu; deleting a line removes the route | L2407-2460 | ADAPT-P1 | Same pattern for `config/sidebar.php` (D8) |
| 8.19 | Sidebar groups (Prospecting / Data & Exports / Team & Settings vs 4-group version) | L1846, L2440-2445 | ADAPT-P1 | Final grouping decided in P1 (see contradictions) |
| 8.20 | Native CSV export `streamDownload` + `chunk(200)` / `chunkById(500)` | L2057-2083, L2557-2584 | CORE-P3 | Export implementation pattern |
| 8.21 | EnrichCsvJob on database queue, enrichment_jobs table with status enum | L2085-2100, L2500 | ADAPT-P3 | Enrichment job table |
| 8.22 | Enrichment match order email > LinkedIn URL > name+company; confidence column | L2596-2605 | ADAPT-P3 | Same order as DataService upsert |
| 8.23 | Job changes v1 every 15 min / v2 CandidateObserver + daily 02:00 + saved-search subscriber emails | L2102-2117, L2624-2636 | RESEARCH | Dyafa uses upsert-time detection + saved searches (11.01-11.09) |
| 8.24 | Browser extension page with dummy zip and honest "live data needs a paid provider" note | L2119-2127 | RESEARCH | Honesty principle kept (D5) |
| 8.25 | Extension content script on linkedin.com/in/* with Bearer token calling /api/v1/candidates | L2638-2655 | REJECT-D4 | Dyafa Leads reads only tab URL/title on click |
| 8.26 | Candidate schema (candidates, contacts, social_profiles, experiences, import_jobs, enrichment_jobs, job_changes, exports, integrations) | L2469-2516 | RESEARCH | Dyafa keeps Prospect + Competitor + pi_job_changes models |
| 8.27 | `exports` log table (user, type, rows, filters, path) | L2510 | CORE-P3 | Export audit |
| 8.28 | `integrations` table typed ats/crm/engagement/ops seeded with partner list | L2512, L2612-2620 | ADAPT-P2 | Integration hub registry (configured providers only) |
| 8.29 | Bullhorn/CATS-style CSV column presets | L2622 | RESEARCH | — |
| 8.30 | Generic inbound receiver /webhooks/ats/{provider} | L2622 | ADAPT-P2 | Generic signed inbound webhook |
| 8.31 | API v1: GET /candidates, POST /candidates/find (100-id batch), GET /job-changes, POST /enrich | L2657-2666 | CORE-P8 | Public REST API resources |
| 8.32 | Roles super_admin / manager / recruiter / member (+ Admin/Manager/Recruiter v1) | L1862, L2675-2688 | ADAPT-P1 | One Dyafa role set (OPEN names) |
| 8.33 | `leadpro:install --seed --demo-count=50000`, BulkLicenseDemoJob/CompanyDemoJob | L2385-2398, L2696-2734 | REJECT-D5 | No demo generation |
| 8.34 | "Honesty switch" claims.mode=demo; 900M+/30M+ as config labels | L2381 | REJECT-D5 | No demo mode in production; show real counts |
| 8.35 | Hard constraint: NO SignalHire/Apollo/Clearbit/Hunter/ZoomInfo/Lusha/RocketReach, zero API keys | L1785, L1831, L2268 | RESEARCH | Superseded: optional licensed providers allowed (D4/D9), e.g. Hunter/Snov/Tomba |
| 8.36 | Hard constraint: no external CDN, no Google Fonts | L2270-2275 | CORE-P0 | Self-host assets (violated by Tailwind CDN L5324 and Google Fonts L8287) |
| 8.37 | Tests: sidebar labels match config; recruiter cannot see "API access"; streamed export | L2740-2761 | ADAPT-P1 | Sidebar/RBAC tests |
| 8.38 | Buggy sample code (invalid vendor:publish array, unbalanced quotes, fputcsv on path) | L2596, L2679, L2701-2713 | RESEARCH | Never imported |
| 8.39 | Answer truncated mid-generation with stray tool-call markup | L2367-2369 | RESEARCH | — |
| 8.40 | Offer: Horizon-free queue supervisor config | L2775, L2784 | REJECT-D6 | No supervisor on alwaysdata |

### 9. "FANDAQAH PMS — Master System Upgrade Prompt" (23 modules + gateways) — L2787-4446

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 9.01 | Scope claim: 23 modules + 3 gateways, 1,959 capabilities, 375 reports, 411 permissions; modular monolith, multi-tenant | L2804-2806, L4425-4446 | SEPARATE | fandaqah-core |
| 9.02 | Layers: Web PMS, Owner app, POS terminal, KDS, guest QR menu, room QR, employee self-service, Fandi AI, Academy | L2810-2830 | SEPARATE | fandaqah-core |
| 9.03 | External: NTMP, Shomoo, SCTH, ZATCA, STAAH/Aiosell/MyTravel, ZKTeco, HyperPay/Tabby/Tamara/AlinmaPay | L2826-2829 | SEPARATE | fandaqah-core |
| 9.04 | Module 01 Night Audit (states, 15 readiness checks, 12 reconciliations, 14 frozen PDFs, GL posting, Manager Flash) | L2851-2897 | SEPARATE | fandaqah-core (D3) |
| 9.05 | Module 02 Rate Management (derived plans, 9 restrictions, revenue control, calendar, bulk updates) | L2901-2937 | SEPARATE | fandaqah-core |
| 9.06 | Module 03 Channel Manager (STAAH, Aiosell, MyTravel; availability push 3 months) | L2940-2968 | SEPARATE | fandaqah-core |
| 9.07 | Module 04 Passport & ID scanner (MRZ, Iqama, Absher, in-browser only) | L2971-2997 | SEPARATE | fandaqah-core |
| 9.08 | Module 05 Room QR code (signed link, 6 request types) | L3000-3026 | SEPARATE | fandaqah-core |
| 9.09 | Module 06 Financial management & accounting (double entry, 37 tasks, bank reconciliation) | L3029-3089 | SEPARATE | fandaqah-core |
| 9.10 | Module 07 NTMP integration & NTMP financial | L3092-3125 | SEPARATE | fandaqah-core |
| 9.11 | Module 08 Shomoo's wallet (prepaid credits, Mada, ZATCA invoice) | L3128-3158 | SEPARATE | fandaqah-core |
| 9.12 | Module 09 Housekeeping | L3161-3197 | SEPARATE | fandaqah-core |
| 9.13 | Module 10 Maintenance (OOO/OOS blocks, assets, preventive) | L3200-3234 | SEPARATE | fandaqah-core |
| 9.14 | Module 11 Inventory | L3237-3275 | SEPARATE | fandaqah-core |
| 9.15 | Module 12 Purchasing | L3278-3317 | SEPARATE | fandaqah-core |
| 9.16 | Module 13 POS Pro (KDS, guest QR menu, 8 delivery platforms) | L3320-3361 | SEPARATE | fandaqah-core |
| 9.17 | Module 14 CRM (guest 360, segments, campaigns, providers) | L3364-3406 | SEPARATE | fandaqah-core guest CRM; Dyafa B2B lead CRM stays separate |
| 9.18 | Module 14 KSA marketing rules: SMS only 09:00-22:00 Riyadh, Ramadan 12:00-01:00 (Hijri), promo sender ends "- AD", opt-out line, STOP replies EN/AR | L3381-3385 | ADAPT-P4 | Dyafa SMS/WhatsApp send-window + sender-name + opt-out compliance |
| 9.19 | Module 14 provider lists — SMS Taqnyat/Msegat/OurSMS/Twilio/Rasil; WhatsApp Meta Cloud/Taqnyat/Twilio/360dialog/MSG91; email SMTP/Mailgun/SendGrid/SES/Postmark/Brevo | L3383 | ADAPT-P2 | Same provider catalogue in Dyafa integration hub (all optional) |
| 9.20 | Module 14 SMS segment counter 160/153 Latin, 70/67 Arabic | L3384 | ADAPT-P4 | Composer character counter |
| 9.21 | Module 14 PDPL masking of names/phones; guest data never exported | L3386-3388 | ADAPT-P3 | Masking + export permission for leads |
| 9.22 | Module 15 Events & banquets | L3409-3448 | SEPARATE | fandaqah-core |
| 9.23 | Module 16 HRM (ZKTeco, Saudi labour law, GOSI, WPS) | L3451-3500 | SEPARATE | fandaqah-core |
| 9.24 | Module 17 Reports Plus — hotel (165 reports) | L3503-3537 | SEPARATE | fandaqah-core |
| 9.25 | Module 18 Reports Plus — group & module reports | L3540-3566 | SEPARATE | fandaqah-core |
| 9.26 | Module 19 Owner App (read-only, approvals) | L3569-3616 | SEPARATE | fandaqah-core |
| 9.27 | Module 20 Fandaqah Academy (122 private videos, live demo with lead form, demo-leads CSV) | L3619-3657 | SEPARATE | fandaqah-core |
| 9.28 | Module 20 demo-lead capture could feed Dyafa | L3640-3650 | OPEN | Should Academy demo leads flow into Dyafa via API/webhook? |
| 9.29 | Module 21 Fandi guided tours, help, voice, Fandi AI chat | L3660-3693 | SEPARATE | fandaqah-core |
| 9.30 | Module 21 Fandi AI rules: "explains, never acts", history kept in browser, daily per-user/per-hotel limits, warns against sharing secrets | L3677-3690 | ADAPT-P8 | Guard-rail pattern for the constrained AI Operator |
| 9.31 | Module 22 Business date & timestamps | L3696-3719 | SEPARATE | fandaqah-core |
| 9.32 | Module 23 Other PMS enhancements (AlinmaPay Apple Pay, contracts, SCTH, sessions 1 week) | L3722-3741 | SEPARATE | fandaqah-core |
| 9.33 | Module 23 "AlinmaPay for Dyafa bookings", "Dyafa totals" fix | L3731, L3734 | OPEN | Name collision: "Dyafa" is also a booking channel in the PMS — confirm product naming |
| 9.34 | Module 24 HyperPay | L3744-3779 | SEPARATE | fandaqah-core |
| 9.35 | Module 25 Tabby BNPL | L3782-3817 | SEPARATE | fandaqah-core |
| 9.36 | Module 26 Tamara BNPL | L3820-3854 | SEPARATE | fandaqah-core |
| 9.37 | Part 3 cross-module integration matrix (~80 flows) | L3857-4005 | SEPARATE | fandaqah-core |
| 9.38 | Part 4 core schema (hotels, units, reservations, folios, GL…) | L4008-4075 | SEPARATE | fandaqah-core |
| 9.39 | Part 5 audit-trail fields user/hotel/action/entity/before/after JSON/reason/ip | L4120-4130 | ADAPT-P1 | Same fields for Dyafa audit log |
| 9.40 | Part 5 permission framework (411 permissions, per-report permissions) | L4078-4130 | SEPARATE | fandaqah-core |
| 9.41 | Encrypted credential columns, masked preview, keys never shown again, IBAN reveal logged | L3092-3854 (multiple) | ADAPT-P2 | Integration-hub secret storage pattern |
| 9.42 | Part 6 deployment: Cloudflare, Kong, Kubernetes, Next.js, Node, RabbitMQ, PostgreSQL 16 | L4134-4191 | SEPARATE | fandaqah-core stack; never Dyafa's |
| 9.43 | Part 6: 21 background workers | L4196-4218 | SEPARATE | fandaqah-core |
| 9.44 | Part 6: 23 per-hotel feature flags, all off by default | L4230-4256 | ADAPT-P1 | Module toggles in config-driven sidebar (D8/D9) |
| 9.45 | Part 7 checklist (10 phases, 18 weeks, CI/CD, Prometheus/Grafana/Sentry) | L4260-4349 | SEPARATE | fandaqah-core |
| 9.46 | Part 8 KPIs (uptime 99.9 %, API P95 <500 ms…) | L4353-4373 | SEPARATE | fandaqah-core |
| 9.47 | Internal count mismatches (reports 28 vs 18, billing states 9 vs 10, group reports 5 vs 4, fee terms 7 vs 6, CRM sections 7 vs 10) | L3073, L3143, L3553, L3761, L4431 | RESEARCH | fandaqah-core spec hygiene |

### 10. Prospect Intelligence package — job changes, "Dyafa Leads" browser extension, People-finder duplicate-company fix — L4449-5946

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 10.01 | Owner instruction "no questions, no partials, no skips" | L4449 | CORE-P0 | Working rule, bounded by D5 honesty (state what is not done) |
| 10.02 | Migration `2026_11_11_100000_create_pi_job_changes` (morphs changeable, changes/before/after JSON, status pending/applied/dismissed, reviewed_by) | L4456-4508 | EXISTS | Delivered as code; no commit hash; pending upload |
| 10.03 | Model App\Models\Prospects\JobChange (scopes, `summary` accessor) | L4513-4610 | EXISTS | Pending upload |
| 10.04 | DataService::upsertProspect (match email, then name+company) + detectJobChanges (normalised title/company → pending JobChange, `prospects` log) | L4614-4756 | EXISTS | Pending upload; file is "Replace/Extend" — merge, do not overwrite existing methods (L4636) |
| 10.05 | Optional JobChangeDetected event → bell notification | L4700-4730 | EXISTS | Fires only if class exists |
| 10.06 | JobChangeController index / apply (copies title/company, rescoreLeads) / dismiss / applyAll / pendingCount | L4760-4884 | EXISTS | Pending upload |
| 10.07 | Defect: applyAll counts failures as applied ($this->apply swallows errors) | L4859-4862 | CORE-P0 | Fix count |
| 10.08 | Defect: DataService `$fields` duplicate and unused; `changes` stores field names, not values | L4692, L4720 | CORE-P0 | Fix |
| 10.09 | View job_changes.blade.php (Apply All (N), old→new, Apply/Dismiss, empty state) | L5009-5156 | EXISTS | Pending upload |
| 10.10 | PeopleFinderController: prefill from query, search via PeopleSearch, store with find-or-create company (exact, then OSM LIKE, else create source people_finder) | L4888-5005 | EXISTS | Pending upload |
| 10.11 | Defect: company normalisation (punctuation → spaces) vs LOWER(name) compare misses names with punctuation; LIKE fallback only for source=osm | L4953-4973 | CORE-P0 | Fix normaliser on both sides |
| 10.12 | Defect: `$prospectData + ['source'=>'people_finder']` keeps caller source; index ignores `source=extension` | L4975-4990 | CORE-P0 | Make source handling explicit |
| 10.13 | Company autocomplete `companySuggestions` (≥2 chars, limit 10) | L4995-5004 | EXISTS | Pending upload |
| 10.14 | Prospect companies stored in the Competitor model (OSM-sourced) | L4951-4973 | OPEN | Keep companies in `competitors`, or introduce a companies table? |
| 10.15 | Extension info page prospects/extension.blade.php (download zip, 5 install steps, privacy note) | L5160-5304 | EXISTS | Pending upload |
| 10.16 | manifest.json requests `tabs` + LinkedIn host_permissions + background service worker | L5398-5431 | CORE-P0 | Reduce to `activeTab` to match the privacy claim |
| 10.17 | Missing extension files background.js and icons 16/48/128 (extension will not load) | L5420-5430, L5912-5923 | CORE-P0 | Ship them or remove from manifest |
| 10.18 | popup.html (380 px, Name/Title/Company, "Detect fields", "Check and save in Dyafa") | L5436-5594 | EXISTS | Pending upload; English only |
| 10.19 | popup.js: detect /in/ and /company/, strip tracking params (utm_*, li_at, trk…), parse tab title, open finder prefilled | L5598-5770 | EXISTS | Reads URL/title only on click — compliant with D4 |
| 10.20 | Hard-coded DYAAF_APP_URL = https://dyafa.fandaqah.com (live app is sm-marketing.alwaysdata.net) | L5610, L5893 | OPEN | Which production domain does the extension target? Make it configurable |
| 10.21 | Prospects layout.blade.php loads Tailwind from cdn.tailwindcss.com | L5308-5394 | REJECT-D1 | Replace with template layout/CSS in P0 |
| 10.22 | Defect: layout calls route('prospects.job-changes') and route('prospects.finder') but routes are named .index; also prospects.dashboard/index/show undefined in this file | L5336-5352, L5795-5820 | CORE-P0 | "Route not defined" crash |
| 10.23 | Routes file: job-changes (5 routes), extension, finder (index/search/store/company-suggestions) under auth+verified | L5774-5832 | EXISTS | Pending upload |
| 10.24 | `Log::channel('prospects')` requires channel in config/logging.php | L4740 | CORE-P0 | Add channel |
| 10.25 | Deploy commands (migrate, cache clears/caches, tinker count, zip extension, chmod 644) | L5855-5883 | CORE-P0 | Deploy runbook |
| 10.26 | Post-deploy checks (hasTable, 5 routes, zip returns 200, empty-state page) | L5887-5894 | CORE-P0 | — |
| 10.27 | Conditionally required "yesterday's People finder" files: config/people_search.php, Support/Prospects/PeopleSearch.php (OSM provider), finder.blade.php, Models/Competitor.php, admin/competitors/index.blade.php | L5898-5908 | EXISTS | Pending upload if not already |
| 10.28 | Lead rescoring after applying a job change | L5930-5940 | EXISTS | Via rescoreLeads() if present |
| 10.29 | Extension and views English-only | L5160-5770 | CORE-P1 | AR strings + RTL in shell i18n |
| 10.30 | "12 files, zero placeholders, deploy-ready" claim | L5944-5946 | OPEN | Claim contradicted by defects 10.07-10.24; verify before upload |

### 11. "SM MARKETING — FINAL DELIVERY DOCUMENT" (7 pending items, waiting-on-you, not-doing) — L5948-8233

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 11.00 | Status claim: "17 finished items (committed + tested)", live at sm-marketing.alwaysdata.net | L5964 | OPEN | Conflicts with "zero live" (L1344) and live audit (L8242-8253); verify on server |
| 11.01 | Item 1: saved People-finder searches — table `saved_people_searches` (filters JSON, frequency, run_day/hour, next_run_at, counts) | L5987-6010 | CORE-P3 | — |
| 11.02 | Item 1: `saved_search_results` (first/last seen, is_new, notified) | L6012-6024 | CORE-P3 | — |
| 11.03 | Item 1: `job_change_events` table (event_type hired/left/promoted/title/company) | L6026-6044 | OPEN | Duplicates existing `pi_job_changes`; merge into one table? |
| 11.04 | Item 1: SavedSearchService (run, upsert person, new-result detection, job-change detection, next-run calc) | L6049-6226 | CORE-P3 | Must call existing DataService, not a new Person model |
| 11.05 | Item 1: `saved-searches:run` hourly withoutOverlapping | L6231-6271 | CORE-P3 | Cron batch ≤30 s |
| 11.06 | Item 1: SavedSearchResultsNotification (email + in-app) | L6222 | CORE-P3 | — |
| 11.07 | Item 1: API (CRUD, run-now, results, mark-seen, job-changes review) | L6276-6290 | CORE-P8 | Internal web routes at P3; public API at P8 |
| 11.08 | Item 1: UI Save-search modal, saved list, job-changes feed | L6294-6298 | CORE-P3 | — |
| 11.09 | Item 1: 10 test stubs | L6305-6314 | CORE-P3 | Real tests required (no `{ ... }` stubs) |
| 11.10 | Item 2: work-email lookup — `email_lookup_logs` (provider, status, confidence, credits) | L6324-6341 | CORE-P3 | — |
| 11.11 | Item 2: `email_provider_credentials` encrypted per team | L6343-6355 | CORE-P2 | Integration hub key store |
| 11.12 | Item 2: EmailLookupService try-in-order Hunter→Snov→Tomba; "No email lookup provider configured" | L6360-6450 | CORE-P3 | Must degrade to "Not configured", never 500 (D9) |
| 11.13 | Item 2: HunterProvider (email-finder, 1 credit) with naive domain = slug(company)+".com" | L6452-6517 | ADAPT-P3 | Use stored company website/domain first |
| 11.14 | Item 2: SnovProvider (get-emails-from-url) | L6519-6520 | CORE-P3 | Optional provider |
| 11.15 | Item 2: TombaProvider (email-finder/{domain}/{first}/{last}) | L6521 | CORE-P3 | Optional provider |
| 11.16 | Item 2: API lookup-email, history, providers, provider test | L6525-6533 | CORE-P3 | — |
| 11.17 | Item 2: "Find work email" button with result badges + credit tooltip + history | L6537-6544 | CORE-P3 | — |
| 11.18 | Item 2: settings page — 3 provider cards, test connection, enable toggle, preferred provider, fallback toggle | L6548-6553 | CORE-P2 | Integration hub cards |
| 11.19 | Item 2: 8 test stubs | L6558-6565 | CORE-P3 | Real tests |
| 11.20 | Item 3: PeopleSearchProviderInterface search(filters, perPage≤50, page, maxPages) | L6574-6588 | CORE-P3 | — |
| 11.21 | Item 3: OSM provider pagination loop | L6590-6613 | CORE-P3 | Keep each request well under 30 s |
| 11.22 | Item 3: API caps per_page ≤50, max_pages ≤10 | L6618-6638 | CORE-P3 | — |
| 11.23 | Item 3: UI per-page 10/25/50/100, Load more, "Showing X of Y", progress bar | L6643-6648 | ADAPT-P3 | Drop 100 option (exceeds cap) |
| 11.24 | Item 3: 5 test stubs | L6653-6657 | CORE-P3 | Real tests |
| 11.25 | Item 4 Rank tracker: `tracked_keywords` (location default 'sa', language, device) | L6667-6680 | CORE-P4 | — |
| 11.26 | Item 4: `tracked_competitors` (domain, is_own_site) | L6682-6692 | ADAPT-P4 | Reuse existing Competitor records + own-site flag |
| 11.27 | Item 4: `rank_snapshots` (position null = not in top 100, serp_features, api_provider, api_cost_cents) | L6694-6711 | CORE-P4 | — |
| 11.28 | Item 4: `rank_alerts` (entered/left top 3, top 10, big drop/jump ≥5) | L6713-6725, L6840-6868 | CORE-P4 | — |
| 11.29 | Item 4: RankTrackerService Serper first, SerpApi fallback (Brave listed but not wired) | L6730-6868 | CORE-P4 | Wire Brave too; one SERP call per keyword reused for all competitors |
| 11.30 | Item 4: `rank-tracker:capture` daily 05:00 | L6872-6892 | CORE-P4 | Batch per cron run (≤30 s) |
| 11.31 | Item 4: `rank-tracker:notify-alerts` hourly (command not specified) | L6892 | CORE-P4 | Must be written |
| 11.32 | Item 4: `--test` flag and POST /rank-tracker/keywords/{id}/run-now referenced but undefined | L7795, L8143 | CORE-P4 | Define or remove |
| 11.33 | Item 4: API overview, keyword/competitor history, alerts, mark-read, export | L6897-6911 | CORE-P4 | — |
| 11.34 | Item 4: UI colour grid (≤3 green, 4-10 blue…), Chart.js inverted trend, alerts sidebar, keyword modal with top-100 snapshot, settings (provider/key/time/thresholds) | L6915-6921 | CORE-P4 | Provider/key settings live in integration hub (P2) |
| 11.35 | Item 4: 8 test stubs | L6926-6933 | CORE-P4 | Real tests |
| 11.36 | Item 5: `lead_events` with 26-value event_type ENUM | L6943-6964 | CORE-P3 | — |
| 11.37 | Item 5: ENUM includes `email_open` | L6948 | REJECT-D7 | Keep event only if score_delta = 0 |
| 11.38 | Item 5: hook uses `email_sent` which is not in the ENUM | L7076 | CORE-P3 | Add value |
| 11.39 | Item 5: LeadEventService record() + liveCount() cached 30 s (24 h distinct leads on submit/reply/inbound) | L6969-7009 | CORE-P3 | — |
| 11.40 | Item 5: top-bar live lead counter (Alpine, polls /api/leads/live-count every 15 s) | L7013-7045 | CORE-P3 | Fits D1 (Alpine) |
| 11.41 | Item 5: top-bar "Create" dropdown (Lead, Company, Person, Campaign, Landing Page, Task, Import) | L7049-7069 | CORE-P1 | Items from sidebar config |
| 11.42 | Item 5: event hooks in SendService, SMS/WhatsApp webhooks, LeadController, ScoreService | L7074-7080 | CORE-P3 | — |
| 11.43 | Item 5: API live-count, lead events, notes | L7084-7091 | CORE-P3 | — |
| 11.44 | Item 5: 7 test stubs | L7096-7102 | CORE-P3 | Real tests |
| 11.45 | Item 6 CRM export: `crm_export_connections` (encrypted OAuth tokens, portal_id) | L7112-7126 | CORE-P2 | — |
| 11.46 | Item 6: `crm_export_jobs` (status, attempts, external_id) | L7128-7145 | CORE-P2 | — |
| 11.47 | Item 6: `crm_export_field_mappings` (transforms lowercase/trim/e164/date_iso) | L7147-7155 | CORE-P2 | — |
| 11.48 | Item 6: HubSpotExporter contacts v3, 409 → search + PATCH, hot/warm/cold → hs_lead_status | L7160-7235 | CORE-P2 | — |
| 11.49 | Item 6: exportCompany/exportContact "/* similar */" stubs | L7214-7215 | CORE-P2 | Must be implemented (D5: no placeholders) |
| 11.50 | Item 6: ZohoExporter (CRM v3 Leads, Zoho-oauthtoken) | L7237-7238 | CORE-P2 | — |
| 11.51 | Item 6: `crm-export:sync` every 5 min, 5 attempts then failed | L7242-7287 | CORE-P2 | — |
| 11.52 | Item 6: OAuth connect/callback/test/disconnect for HubSpot + Zoho | L7292-7298 | CORE-P2 | — |
| 11.53 | Item 6: auto-queue export on lead create | L7302-7313 | CORE-P2 | — |
| 11.54 | Item 6: 8 test stubs | L7318-7325 | CORE-P2 | Real tests |
| 11.55 | Item 7 WhatsApp inbox: `whatsapp_conversations` (status, assigned_to, unread, tags) | L7335-7355 | CORE-P4 | — |
| 11.56 | Item 7: `whatsapp_messages` (direction, types, provider id, delivery status) | L7357-7379 | CORE-P4 | — |
| 11.57 | Item 7: `whatsapp_templates` (category, header, buttons, approval status) + template sync | L7381-7399, L7578 | CORE-P4 | — |
| 11.58 | Item 7: InboxService handleInbound (link lead by phone, unread++, whatsapp_reply event) / sendReply | L7404-7528 | CORE-P4 | Missing `use LeadEventService` (L7464) |
| 11.59 | Item 7: Saudi phone normalisation to +966 E.164 | L7521-7527 | CORE-P4 | — |
| 11.60 | Item 7: webhook verifies X-Hub-Signature-256, Meta Cloud payload, team by phone_number_id | L7533-7562 | CORE-P4 | — |
| 11.61 | Item 7: API conversations, reply, assign, resolve, link-lead; webhook /webhooks/whatsapp/{teamSlug} | L7566-7580 | CORE-P4 | — |
| 11.62 | Item 7: 3-pane inbox UI (list, thread, contact card, composer with templates/media/emoji) | L7584-7590 | CORE-P4 | Blade + Alpine |
| 11.63 | Item 7: real-time via Laravel Echo + Pusher/WebSockets | L7590 | ADAPT-P4 | Polling (no socket daemon) |
| 11.64 | Item 7: 9 test stubs | L7595-7603 | CORE-P4 | Real tests |
| 11.65 | n8n: import 7 workflows (lead capture, scoring, email follow-up, WhatsApp follow-up, saved-search runner, rank capture, CRM export), N8N_WEBHOOK_URL_<NAME> | L7894-7927 | EXISTS | n8n setup committed (655d487); workflow files to import |
| 11.66 | n8n workflows 05/06/07 duplicate Laravel-scheduled jobs | L7894-7927, L8113-8118 | OPEN | One scheduler owner per job: Laravel cron or n8n? |
| 11.67 | alwaysdata may need IP allow-list for n8n | L7927 | CORE-P2 | n8n connection check |
| 11.68 | Integrations "Check connection" panel (hunter, snov, tomba, serper, serpapi, brave, taqnyat, meta) | L7850-7890 | CORE-P2 | Integration hub cards |
| 11.69 | Wait 1: pull/upload commits f12022d, eb29205, 209ecfb, 26a6558 + migrate | L7617-7636 | CORE-P0 | — |
| 11.70 | Wait 2: cron on alwaysdata (dashboard → Advanced → Cron jobs) | L7665-7678 | CORE-P0 | — |
| 11.71 | Wait 3: .env keys (N8N_*, PROSPECT_*, HUNTER/SNOV/TOMBA, SMS_*, WHATSAPP_*, HUBSPOT_*, ZOHO_*, SERPER/SERPAPI/BRAVE) | L7699-7748 | CORE-P2 | Move to encrypted integration settings where possible |
| 11.72 | Prospect.io env PROSPECT_API_KEY / PROSPECT_API_URL | L7705-7706 | OPEN | What is Prospect.io used for, and is it needed? |
| 11.73 | Payment env keys HyperPay/Tabby/Tamara "if needed" | L7742-7748 | SEPARATE | Payments are fandaqah-core (D3) |
| 11.74 | Wait 4: provider sign-ups — Serper (2,500 free, $0.30/1k), SerpApi ($50/5k), Brave (2,000/month free) | L7773-7791 | RESEARCH | Pricing reference |
| 11.75 | Wait 4: Taqnyat SMS (Bearer, sender names SM-MKT / SM-MKT-AD), Msegat alternative | L7799-7815 | ADAPT-P4 | SMS provider; promo sender "-AD" rule (9.18) |
| 11.76 | Wait 4: Meta WhatsApp Cloud API app, template `lead_followup` EN+AR, webhook, subscribe messages/message_status | L7819-7848 | CORE-P4 | — |
| 11.77 | Which providers will the owner actually sign up for | L8221-8227 | OPEN | Owner decision; all remain optional (D9) |
| 11.78 | Wait 6: crm.fandaqah.com authorization request (scopes leads/contacts/companies/bookings/properties/reports, OAuth callback, webhook) | L7935-7964 | OPEN | Awaiting Fandaqah reply; integration lands in P2 when granted |
| 11.79 | Rotate exposed crm.fandaqah.com API key; purge from git history (BFG / filter-repo) | L7966-7990, L8222 | CORE-P0 | Security; value never recorded here |
| 11.80 | Wait 7: push branch fix/n8n-webhook-setup, optional merge to main | L8006-8024 | CORE-P0 | — |
| 11.81 | Not doing #1: Laravel 11 / Livewire / Tailwind / Filament rebuild ("6+ months"; 10→11 upgrade later as separate project) | L8050 | REJECT-D1 | — |
| 11.82 | Not doing #2: digital signage → separate product sm-signage | L8051 | SEPARATE | sm-signage (D2) |
| 11.83 | Not doing #3: Fandaqah PMS (23 modules, OTA, payments, night audit, HR) — integrate by API | L8052 | SEPARATE | fandaqah-core (D3) |
| 11.84 | Not doing #4: scraping Google/Bing/DDG, proxy rotation | L8053 | REJECT-D4 | — |
| 11.85 | Not doing #5: "900M+ profiles" demo data | L8054 | REJECT-D5 | — |
| 11.86 | Not doing #6: root install.sh with SSL and Docker | L8055 | REJECT-D6 | — |
| 11.87 | Not doing #7: email-open points; UI note "Email opens are unreliable; focus on clicks and replies" | L8056 | REJECT-D7 | Keep the UI note |
| 11.88 | Final checklist: `npm ci && npm run build` on server | L8068-8069 | OPEN | Is Node available on alwaysdata, or ship prebuilt assets? |
| 11.89 | Final checklist: `php artisan test` 0 failures | L8072 | CORE-P0 | — |
| 11.90 | `php artisan env:check` (non-standard command) | L8093 | CORE-P0 | Write it or drop from runbook |
| 11.91 | "7 new migrations ran" but 6 names listed | L8086 | CORE-P0 | Reconcile migration list |
| 11.92 | Health JSON {db, queue, cron, mail, n8n} | L8165-8166 | CORE-P0 | — |
| 11.93 | Rollback with `sudo systemctl status php-fpm/nginx` | L8183-8184 | REJECT-D6 | No root on alwaysdata |
| 11.94 | `.env.backup.<date>` copied inside app directory | L7691 | CORE-P0 | Keep backups outside web root |
| 11.95 | Success metrics (email lookup >60 %, ≥25 results/search, CRM export >95 %, WhatsApp first reply <5 min…) | L8192-8201 | RESEARCH | Targets only |
| 11.96 | Server path `~/sm-marketing` vs project folder kode/ | L7620, L7665, L5904 | OPEN | Confirm real deploy path |
| 11.97 | Fandaqah PMS upgrade referenced as delivered in a previous response | L5963, L8213 | SEPARATE | fandaqah-core |

### 12. "Dyafa Marketing OS — Complete Frontend Rebuild" (static HTML/vanilla-JS SPA) + live-site audit — L8235-9284

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 12.01 | Live audit: homepage shows credit-card template placeholder copy ~10× | L8242-8245 | CORE-P0 | Replace template copy with real Dyafa copy (D5) |
| 12.02 | Live audit: FAQ is Lorem Ipsum | L8246 | CORE-P0 | — |
| 12.03 | Live audit: every feature block repeats the same line | L8247 | CORE-P0 | — |
| 12.04 | Live audit: login page has unrelated copy ("bare metal server…"), no working auth flow | L8248-8249 | CORE-P0 | — |
| 12.05 | Live audit: no dashboard/app shell; /dashboard not served | L8250 | CORE-P0 | Verify real admin route; P1 shell |
| 12.06 | Live audit: advertised AI captions/images, Canva/Unsplash/GIPHY, analytics not functional — "unconverted template shell" | L8251-8253 | OPEN | Verify which BeePost features actually work on the server |
| 12.07 | Whole package: static HTML + vanilla JS + localStorage, no backend, hash router | L8259-8272, L9208-9209 | REJECT-D1 | Must be Blade in kode/ |
| 12.08 | Deploy static files to web root of sm-marketing.alwaysdata.net | L9237-9241 | REJECT-D1 | Would overwrite the Laravel app |
| 12.09 | Landing index.html (hero "one command center", 6 platforms, features, how-it-works, integrations, FAQ, CTA) | L8276-8416 | ADAPT-P5 | Website module: Blade landing with true copy |
| 12.10 | Landing pricing Starter $0 / Pro $29 / Agency $99 with seat/post limits | L8380-8395, L9175 | OPEN | Owner pricing decision |
| 12.11 | Landing testimonials (3 quotes, "2 % to nearly 5 %") | L8402-8404 | REJECT-D5 | Invented |
| 12.12 | Landing dashboard mock (128 scheduled, 96 published, 4.8 %) | L8330-8340 | REJECT-D5 | Use real screenshots |
| 12.13 | FAQ "bring your own OpenAI key in Settings" | L8391 | ADAPT-P5 | Server-side encrypted keys in AI router |
| 12.14 | login.html localStorage auth; "Forgot password?" only shows toast; "Use demo workspace" | L8420-8464 | REJECT-SAFETY | Fake auth/reset; use Laravel auth |
| 12.15 | Google Fonts Inter | L8287 | CORE-P1 | Self-host chosen font (no CDN) |
| 12.16 | main.css dark tokens (#0b1220, #6c5ce7, #00d2ff) | L8468-8629 | RESEARCH | Superseded by owner palette |
| 12.17 | Phone layout: sidebar becomes bottom tab bar below 980 px | L8620-8629 | ADAPT-P1 | Responsive shell pattern |
| 12.18 | "12 modules" claimed but 11 routes | L8263, L9211-9224 | RESEARCH | Count error |
| 12.19 | M1 Dashboard KPIs with hard-coded trends (▲12 %, ▲4 %, ▼2 %) | L8811-8836 | REJECT-D5 | Real KPIs only |
| 12.20 | M2 Compose (caption, platform chips, media preview, hashtags, date/time, schedule/draft/publish, AI generate, approval badge) | L8838-8892 | EXISTS | BeePost composer is the real one (verify); static copy rejected D1 |
| 12.21 | M2 "auto-approve publishing" vs "review required" approval flow | L8880, L9135 | OPEN | Is a post-approval workflow wanted in Dyafa? |
| 12.22 | M3 Calendar (month grid, drag-drop reschedule, CSV export) | L8894-8924 | OPEN | Does BeePost already have drag-reschedule + CSV? Add in P1 if not |
| 12.23 | M4 AI Studio caption generator (industry × tone), rule-based fake engine, "◦ credit" adds 25 credits | L8926-8974 | CORE-P5 | Real generation via AI router; fake engine rejected (D5) |
| 12.24 | M4 Hashtag generator (8 tags incl. #dyafa) | L8975-8977 | CORE-P5 | AI router |
| 12.25 | M4 Image-idea prompts (4:5, 1:1, 9:16) | L8978-8981 | CORE-P5 | AI router + image provider |
| 12.26 | M4 Content-ideas list (10 fixed ideas) | L8982 | CORE-P5 | Generated, not hard-coded |
| 12.27 | M5 Templates library (category chips, use/copy) | L8984-8999 | EXISTS | BeePost templates (live site advertises templates, L12200) |
| 12.28 | M6 Analytics with Math.random() metrics; CSV export of objects (broken columns) | L9001-9040 | REJECT-D5 | Real insights come from platform APIs (CORE-P4) |
| 12.29 | M7 Campaigns via prompt() dialogs, leads x/100 meter, demo limit 10 | L9042-9070 | ADAPT-P3 | Module C campaigns are the real implementation |
| 12.30 | M8 Social accounts: connect toggles random follower counts; "Sync" is a toast | L9072-9099 | REJECT-D5 | Real OAuth accounts exist in BeePost |
| 12.31 | M9 Team (Admin / Editor / Viewer, invite by email) | L9101-9124 | CORE-P1 | RBAC + invites |
| 12.32 | M10 Settings: brand name, timezone (Intl auto-detect), hosting detection | L9126-9145, L9226-9230 | CORE-P1 | Workspace settings |
| 12.33 | M10 OpenAI/Unsplash/GIPHY/Canva keys saved in localStorage; "Check connections" only checks presence | L9146-9167 | REJECT-SAFETY | Encrypted server-side keys with real tests (CORE-P2) |
| 12.34 | M10 Backup JSON / Import backup / Reset demo | L9153-9168 | REJECT-SAFETY | Backup leaks keys; import overwrites state; reset is demo-only |
| 12.35 | M11 Billing (plans, seats, invoices INV-2026-00x "PDF/CSV") with seeded data | L9170-9192 | REJECT-D5 | Real billing is BeePost subscription (OPEN 12.10) |
| 12.36 | Canva / Unsplash / GIPHY integrations | L8368-8370, L9146 | CORE-P2 | Optional connectors (D9) |
| 12.37 | Seed data (Dyafa Hotel accounts, posts, campaigns "Ramadan Offer", team Ali/Mona, invoices) | L8694-8740 | REJECT-D5 | — |
| 12.38 | Brief coverage matrix / acceptance claim "fully built" | L9252-9284 | REJECT-D5 | Overclaim |
| 12.39 | Local development path on the developer machine (Laragon) used for the static package | L8270, L9233 | RESEARCH | Path withheld; never publish developer machine paths |
| 12.40 | Calendar uses UTC toISOString (timezone off-by-one) | L8903, L8915 | RESEARCH | Not imported |

### 13. Fandaqah lead-intelligence blueprint (Python/Django + PostgreSQL version) — L9287-9735

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 13.01 | Target: Fandaqah cloud PMS buyers in KSA ("800+ hotel partners") | L9293 | CORE-P3 | Default ICP; "800+" must be sourced before any public use (D5) |
| 13.02 | ICP table (hotels/serviced apts/chalets, KSA→GCC, 10-200 rooms, Owner/GM/RM titles, negative: chains, <SAR 500/mo) + ICP JSON | L9310-9320 | CORE-P3 | `icp_profiles` |
| 13.03 | Tech signal: competitor PMS SiteMinder/Cloudbeds/Mews/RoomRaccoon or Excel | L9316 | ADAPT-P3 | Detected from prospect's own public website (website intelligence) |
| 13.04 | Python 3.14 / Django / Flask / PostgreSQL / Celery stack | L9326, L9634-9661 | REJECT-D1 | Laravel only |
| 13.05 | Classifieds: Mourjan via Apify Mourjan Scraper | L9379 | REJECT-D4 | — |
| 13.06 | Classifieds: Haraj.com.sa custom Playwright/Scrapy scraper | L9380, L9386 | REJECT-D4 | — |
| 13.07 | Classifieds: PropertyFinder UAE/KSA via Apify | L9381 | REJECT-D4 | — |
| 13.08 | Booking.com / Airbnb host listings via Apify booking_search / airbnb_listing | L9382 | REJECT-LEGAL | OTA ToS scraping |
| 13.09 | Arabic keyword filters (شقق مفروشة، فندق صغير، شاليه للإدارة، إدارة عقارات) | L9384 | ADAPT-P7 | Keyword sets for social listening |
| 13.10 | Signal: seller listing count >3 → multi-property operator | L9388 | REJECT-D4 | Depends on classifieds scraping |
| 13.11 | Reddit monitor via PRAW (subreddits r/saudiarabia, r/hospitality…, keywords PMS/overbooking/ZATCA/Shomoos) | L9396-9415 | ADAPT-P7 | Social listening via Reddit official API from PHP cron |
| 13.12 | Reddit intent phrases ("looking for", "switching from", "ASAP", "budget"); dedup author+subreddit 30 days; no DMs | L9408-9414 | ADAPT-P7 | Intent tagging rules |
| 13.13 | Quora via Apify Quora Lead Scraper / Bright Data Quora API | L9419-9434 | REJECT-D4 | No official API |
| 13.14 | LinkedIn Option A: Sales Navigator search + CSV export → import endpoint /api/leads/import/linkedin | L9438-9455 | ADAPT-P3 | Existing CSV import + LinkedIn column preset |
| 13.15 | LinkedIn outreach via HeyReach (approval before send) | L9444-9448 | REJECT-LEGAL | Automation against LinkedIn ToS |
| 13.16 | LinkedIn Option B: LinkNav MCP automation, 10-20 connections/day ("still violates ToS") | L9449-9451 | REJECT-LEGAL | Admitted ToS violation |
| 13.17 | Apify Social Lead Generator across 9 platforms (Reddit, HN, Dev.to, X, LinkedIn, Quora, SO, IndieHackers, ProductHunt) | L9459-9468 | REJECT-D4 | — |
| 13.18 | Enrichment step 1: email discovery Hunter/Apollo/Clearbit/Apify email-finder | L9480 | ADAPT-P3 | Hunter/Snov/Tomba official APIs (11.10-11.19); Apify rejected |
| 13.19 | Enrichment step 2: verification MX, SMTP handshake, disposable detection; NeverBounce/ZeroBounce | L9481 | ADAPT-P3 | MX + disposable list locally; SMTP check only via provider (port 25 not usable on shared host) |
| 13.20 | Enrichment step 3: firmographics Clearbit/Apollo/Clay | L9482 | OPEN | Which paid firmographic provider, if any? |
| 13.21 | Enrichment step 4: tech stack BuiltWith/Wappalyzer | L9483 | ADAPT-P3 | Website intelligence exists; BuiltWith API optional |
| 13.22 | Enrichment step 5: phone validation E.164 (`phonenumbers`) | L9484 | CORE-P3 | libphonenumber-for-php |
| 13.23 | Enrichment step 6: fuzzy social-profile matching | L9485 | RESEARCH | Not planned |
| 13.24 | Enrichment step 7: dedup ON CONFLICT + fuzzy job | L9486 | CORE-P3 | Dedup service |
| 13.25 | Canonical PostgreSQL `leads` schema (reddit_username, quora_profile_url, tech_stack[], generated total_score) | L9489-9515 | RESEARCH | Reference only |
| 13.26 | Scoring Fit 0-60 (+20 hospitality, +10 KSA, +10 size, +10 title, +10 no/competitor PMS, −20 large chain) | L9520-9540 | ADAPT-P3 | Merged with module-fit score |
| 13.27 | Scoring Intent 0-40 (+15 asks for PMS, +10 pain, +5 urgency, +5 decision maker, +5 comparison) | L9541-9548 | ADAPT-P3 | Applies to social-listening leads |
| 13.28 | Thresholds SQL 70-100, MQL 40-69, <40 disqualified (keep for lookalike) | L9549-9551 | ADAPT-P3 | Align with hot-at-70 |
| 13.29 | Monthly accuracy review, quarterly re-weighting | L9555-9561 | CORE-P3 | Scoring review report |
| 13.30 | MQL 5-email nurture; SQL 2-email direct sequence | L9565-9572 | CORE-P3 | Follow-up sequences |
| 13.31 | Email via Brevo / Mailgun / SendGrid | L9570 | CORE-P2 | Optional mail providers |
| 13.32 | LinkedIn SQL outreach via HeyReach webhook or manual (view → delay → note) | L9573-9576 | REJECT-LEGAL | Manual only, outside Dyafa |
| 13.33 | Slack SQL alert "🔥 SQL: [Name] at [Company] — Score 85…" | L9578 | CORE-P2 | Slack webhook as optional alert channel |
| 13.34 | Replies logged; positive → CRM task, negative → auto-suppress | L9580-9584 | CORE-P4 | Inbox + suppression list |
| 13.35 | Built-in CRM: pipeline New→Enriched→MQL→SQL→Demo→Proposal→Won/Lost, kanban, source performance | L9588-9600 | ADAPT-P3 | Lead statuses + kanban view; deals hand off to crm.fandaqah.com |
| 13.36 | HubSpot / Pipedrive two-way sync, HubSpot custom properties (ICP Score, Enrichment Source, AI Icebreaker) | L9601-9603 | ADAPT-P2 | One-way export first (11.45-11.54) |
| 13.37 | Analytics: volume by source, fit vs intent heatmap, Sent→Opened→Clicked→Replied→Meeting funnel, cost per SQL, SQL→Won accuracy | L9607-9617 | CORE-P3 | Funnel without "Opened" weighting (D7) |
| 13.38 | Weekly PDF/email report to CMO (top 10 leads, source breakdown) | L9615-9617 | CORE-P3 | Weekly email report; PDF optional |
| 13.39 | Compliance: business contacts only, opt-out link in every email, delete raw payloads after 12 months, encrypt backups, dedicated LinkedIn account | L9621-9630 | CORE-P3 | Retention + unsubscribe; LinkedIn account item dropped |
| 13.40 | Scheduled Python scripts (reddit hourly, classifieds 6 h, quora 12 h, enrichment/scoring 2 h) | L9654-9659 | REJECT-D1 | Laravel scheduler equivalents only for allowed sources |
| 13.41 | Prompt 1: extract ICP signals from text → JSON | L9680-9690 | ADAPT-P5 | Prompt registry |
| 13.42 | Prompt 2: LinkedIn connection note ≤300 chars | L9692-9700 | ADAPT-P5 | Draft only; user sends manually |
| 13.43 | Prompt 3: monthly scoring recalibration diff table | L9702-9710 | ADAPT-P5 | Prompt registry |
| 13.44 | Final checklist: scoring tested on 10 known-good / 10 known-bad leads; cron logs to extraction_runs | L9714-9731 | CORE-P3 | Scoring test fixture (real anonymised examples) |
| 13.45 | 8-week roadmap in 4 phases | L9665-9672 | RESEARCH | — |

### 14. "DYAPA MARKETING OS — Qualified-Lead Engine" build pack v1 and expanded v2 (PHP 8.3 + MySQL) — L9738-10726

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 14.01 | Recon finding: sm-marketing is "a social-posting template with no real backend yet" | L9741-9743 | RESEARCH | Supports live-audit findings 12.01-12.06 |
| 14.02 | Target "any B2B company in ANY country" (clinics, schools, salons…) | L9768 | OPEN | Scope: hospitality/KSA (Fandaqah) only, or multi-vertical global? |
| 14.03 | "Do NOT skip any module. Do NOT fake data." | L9775-9776 | CORE-P0 | Working rule (D5) |
| 14.04 | Framework-less PHP (php migrate.php, cron.php, worker.php, JWT REST) | L9856-9862, L10608-10631 | REJECT-D1 | Must be Laravel modules in kode/ |
| 14.05 | M0 T0-01 core tables sources/leads/lead_scores/raw_payloads/settings/audit_log/campaigns/sequence_steps/events | L9856 | RESEARCH | Laravel migrations already cover most |
| 14.06 | M0 T0-02 encrypted credentials, rate-limit table, feature flags | L9858 | ADAPT-P2 | Integration hub secrets + module toggles |
| 14.07 | M0 T0-03 REST + JWT + RBAC (admin/manager/agent) + Swagger docs | L9859 | CORE-P8 | Sanctum, not JWT |
| 14.08 | M0 T0-04 audit log with before/after diff, actor + IP, "replay any record's history" | L9860, L10055 | CORE-P1 | Audit log |
| 14.09 | M0 T0-05 cron daemon manager cron.php (lock files, timeout kill, per-job logs, alerts) | L10056 | ADAPT-P0 | Laravel scheduler withoutOverlapping + failure alert |
| 14.10 | M0 T0-06 DB-backed jobs queue with named queues and dead-letter | L9862, L10057 | EXISTS | Database queue + failed_jobs; DLQ view at P2 |
| 14.11 | M0 T0-07 i18n ar/en + RTL | L10058 | CORE-P1 | — |
| 14.12 | M0 T0-08 notification bus (in-app + email) + activity feed | L10059 | CORE-P1 | Bell + notifications |
| 14.13 | M1 SourceConnector interface fetch/parse/rate-limit/robots-check/legal-note | L10063 | ADAPT-P2 | Provider contract with legal note per provider |
| 14.14 | M1 Craigslist connector (RSS/HTML) | L10067 | REJECT-D4 | Classifieds scraping |
| 14.15 | M1 Gumtree SA/AE/UK/PL | L10068 | REJECT-D4 | — |
| 14.16 | M1 OLX .sa/.ae/.pk/.br/.in | L10069 | REJECT-D4 | — |
| 14.17 | M1 Locanto | L10070 | REJECT-D4 | — |
| 14.18 | M1 Kijiji | L9781 | REJECT-D4 | — |
| 14.19 | M1 Jumia Deals | L9781 | REJECT-D4 | — |
| 14.20 | M1 OpenSooq (Arabic) | L10071 | REJECT-D4 | — |
| 14.21 | M1 Haraj | L10072 | REJECT-D4 | — |
| 14.22 | M1 Expatriates.com | L10073 | REJECT-D4 | — |
| 14.23 | M1 UA rotation, polite delays, "0 bans in 48 h soak test" | L9869 | REJECT-D4 | Evasion technique |
| 14.24 | M1 `countries` config table (connector, language, currency, tax id) | L10074 | RESEARCH | — |
| 14.25 | M1 RawLead normaliser + business-vs-consumer classifier | L10075-10076 | ADAPT-P5 | AI classification of inbound text (social listening, forms) |
| 14.26 | M2 Reddit OAuth2 adapter (unauth .json blocked) | L9876, L10083 | ADAPT-P7 | Social listening |
| 14.27 | M2 Quora "permitted API or RSS" | L10084 | REJECT-D4 | No official API |
| 14.28 | M2 LinkedIn Sales Navigator CSV + licensed providers (Apollo, ZoomInfo/Crustdata) | L9877, L10085 | ADAPT-P3 | CSV import; providers optional |
| 14.29 | M2 LinkedIn public-post commenter extract via browser extension | L10085 | REJECT-D4 | — |
| 14.30 | M2 X API v2 filtered stream | L10086 | ADAPT-P7 | Paid official API, polled by cron (no stream daemon) |
| 14.31 | M2 Facebook Groups public capture, else CSV | L10087 | REJECT-D4 | — |
| 14.32 | M2 YouTube comments + community posts | L10088 | ADAPT-P7 | YouTube Data API commentThreads; community posts have no API → dropped |
| 14.33 | M2 intent taxonomy buying_now/comparing_vendors/problem_awareness/hiring/selling/irrelevant | L10089 | ADAPT-P7 | Social-listening tags via AI router |
| 14.34 | M2 geo inference ≥85 % | L10090 | ADAPT-P5 | AI router |
| 14.35 | M2 spam/bot filter <2 % | L10091 | ADAPT-P7 | — |
| 14.36 | M2 provenance (source_url, captured_at, method) on every lead | L10092 | CORE-P3 | Lead provenance columns |
| 14.37 | M3 ProviderInterface verify_email / enrich_company / find_email, failover + cost logging | L9888, L10096 | CORE-P2 | Integration-hub provider contract |
| 14.38 | M3 Apollo as primary data provider with credit caps | L10098 | OPEN | Add Apollo as optional provider? |
| 14.39 | M3 Clearbit / ZoomInfo / Lusha config-gated | L10100 | OPEN | Paid licensed providers — owner decision |
| 14.40 | M3 People Data Labs-style provider | L9888 | OPEN | Same |
| 14.41 | M3 Google Places | L10101 | ADAPT-P3 | Official API, optional; OSM remains default free source |
| 14.42 | M3 YellowPages / Yell / Yelp | L10102 | ADAPT-P3 | Yelp Fusion API only; Yell/YellowPages have no API → not built |
| 14.43 | M3 OpenCorporates + Saudi Ministry of Commerce + UAE DED | L10103 | OPEN | Official registry API availability/licence to confirm |
| 14.44 | M3 Crunchbase | L9888 | RESEARCH | Paid API; not planned |
| 14.45 | M3 provider health monitor (auto-disable if error >10 %) | L10104 | CORE-P2 | — |
| 14.46 | M3 `api_calls` cost ledger | L10105 | CORE-P2 | Per-call cost log |
| 14.47 | M4 structured JSON mode, OpenAI/Anthropic/DeepSeek selectable | L10114 | CORE-P5 | AI router |
| 14.48 | M4 entity extractor (F1 ≥0.93) | L10115 | ADAPT-P5 | Prompt registry |
| 14.49 | M4 intent detector (AWARENESS/COMPARISON/DECISION/ORDER) | L10116 | ADAPT-P5 | — |
| 14.50 | M4 Arabic dialect → MSA normaliser (Gulf/Egyptian/Levantine) | L10117 | ADAPT-P5 | — |
| 14.51 | M4 duplicate-post consolidator + 3-bullet summariser | L10118-10119 | ADAPT-P5 | — |
| 14.52 | M4 validate by regex/DB, re-prompt once then DLQ; confidence <0.75 → human review | L10120-10121 | CORE-P5 | — |
| 14.53 | M4 store prompt_version + model + temperature | L10122 | CORE-P5 | — |
| 14.54 | M5 ICP wizard → versioned `icp_profiles` | L10126 | CORE-P3 | — |
| 14.55 | M5 explainable score stored per lead ("+20 country, +30 intent, −10 no phone") | L9905, L10127-10128 | CORE-P3 | score_breakdown |
| 14.56 | M5 rule engine (industry=hotel AND country=SA AND intent>=buying) | L10129 | CORE-P3 | — |
| 14.57 | M5 hot-lead notify <5 min via Slack + email | L10130 | CORE-P3 | — |
| 14.58 | M5 negative scoring / suppress (competitors, students, spam, existing customers) | L10131 | CORE-P3 | Existing Fandaqah customers via API when crm.fandaqah.com authorised |
| 14.59 | M5 lookalikes top 20 via embeddings | L10132 | OPEN | Wanted? Needs embedding provider |
| 14.60 | Scoring formula S = 0.40·ICP + 0.30·Intent + 0.15·Data + 0.15·Readiness; Hot ≥85, Qualified 70-84 | L9839-9848 | ADAPT-P3 | One formula to be chosen (see contradictions) |
| 14.61 | M6 waterfall per country/industry, stop at first success, per-lead credit budget | L9907, L10139 | ADAPT-P3 | — |
| 14.62 | M6 email verify valid/risky/invalid/unknown (ZeroBounce) | L10143 | ADAPT-P3 | Optional provider |
| 14.63 | M6 phone check Twilio Lookup / Numverify | L10144 | ADAPT-P3 | Optional provider |
| 14.64 | M6 firmographics + BuiltWith, cost optimiser, enrichment history log | L10145-10147 | ADAPT-P3 | — |
| 14.65 | M7 dedup blocking keys (email, phone, domain, name+company), Jaro-Winkler >0.92 | L9909, L10151-10153 | CORE-P3 | — |
| 14.66 | M7 survivorship + merge preview UI with undo + identity "People" tab | L10154-10158 | CORE-P3 | — |
| 14.67 | M7 weekly dedupe stats email | L10159 | RESEARCH | Optional |
| 14.68 | M8 "Full CRM" (accounts, contacts, deals, custom fields, field permissions, global search) | L9911, L10163-10175 | OPEN | How much CRM in Dyafa vs crm.fandaqah.com? |
| 14.69 | M8 CSV/Excel import wizard with dry-run (10k rows) | L10166 | ADAPT-P3 | Extend existing CSV import with dry-run, chunked |
| 14.70 | M8 tasks/reminders | L10168 | CORE-P3 | — |
| 14.71 | M8 Google/Outlook calendar sync | L10170 | OPEN | — |
| 14.72 | M8 email BCC capture; Twilio call logging | L10171 | OPEN | — |
| 14.73 | M8 notes, @mentions, internal chat | L10172 | OPEN | — |
| 14.74 | M8 round-robin assignment + stage-change automation + 1-click convert with provenance | L10173-10175 | CORE-P3 | — |
| 14.75 | M9 sender abstraction SMTP/SendGrid/MSG91 SMS/Twilio WhatsApp | L10182 | CORE-P2 | — |
| 14.76 | M9 visual sequence builder | L10183 | ADAPT-P3 | Form-based step editor (no new JS framework, D1) |
| 14.77 | M9 A/B variants, winner after 50 sends | L10185 | CORE-P7 | Email broadcasts |
| 14.78 | M9 reply detection via message-id | L10186 | CORE-P4 | Inbox |
| 14.79 | M9 Calendly / HubSpot booking links | L10187 | CORE-P2 | Optional connectors |
| 14.80 | M9 daily caps, warm-up tracker, SPF/DKIM checker | L10188 | CORE-P7 | — |
| 14.81 | M9 unsubscribe sync + locale-aware compliance footer; send-time optimisation per timezone | L9911, L10189-10191 | CORE-P3 | — |
| 14.82 | M10 50+ prompt templates, brand voice (tone, vocabulary, banned words, CTA style), 3 drafts | L10195-10199 | CORE-P5 | AI router + brand voice |
| 14.83 | M10 hashtags & best-time-to-post | L10200 | CORE-P5 | — |
| 14.84 | M10 Buffer-style calendar + direct publishing Meta/LinkedIn/X | L10201-10202 | EXISTS | BeePost posting core (verify) |
| 14.85 | M10 link-in-bio landing pages | L10202 | CORE-P5 | Website module |
| 14.86 | M10 image prompts for Midjourney / DALL-E / "Eclipse" | L10204 | ADAPT-P5 | DALL-E/GPT Image via router; Midjourney has no official API (not built); "Eclipse" unidentified |
| 14.87 | M10 UTM builder + link shortener + click tracking | L10205 | CORE-P3 | Extends Module C UTM |
| 14.88 | M10 repurpose 1 long-form → 5 assets | L10206 | CORE-P5 | — |
| 14.89 | M11 events pipeline, funnel builder, source ROI, UTM content attribution | L10210-10214 | CORE-P3 | — |
| 14.90 | M11 cohort & lead-decay report | L10215 | CORE-P3 | — |
| 14.91 | M11 custom report builder with scheduled PDF/CSV | L10216 | OPEN | — |
| 14.92 | M11 predictive lead-to-deal logistic regression; team leaderboard | L9913, L10218 | OPEN | — |
| 14.93 | M12 sources.legal_basis / tos_url / robots_allowed; block ambiguous sources until admin accepts | L10005, L10223-10225, L10661 | ADAPT-P2 | Legal note per provider in integration hub |
| 14.94 | M12 do-not-scrape list default ON (LinkedIn profiles, FB private groups, Instagram, TikTok private) | L10669 | CORE-P0 | Policy text in TECHNICAL_GUIDE (D4) |
| 14.95 | M12 consent logging, DSAR portal 30-day SLA, retention per country, auto-anonymise after N days | L9919, L10227-10230 | CORE-P3 | — |
| 14.96 | M12 DPA generator + vendor registry + one-click compliance PDF; GDPR / Saudi PDPL / UAE PDPL checklists | L10231-10233 | OPEN | Wanted in-product or as documents? |
| 14.97 | M13 OpenAPI 3.1, API keys, per-plan rate limits | L10237-10238 | CORE-P8 | — |
| 14.98 | M13 outbound webhooks lead.created / lead.qualified / lead.enriched / campaign.reply / deal.won with backoff | L9925, L10239 | CORE-P2 | — |
| 14.99 | M13 Zapier + Make | L10240 | ADAPT-P2 | Via generic webhooks (n8n exists) |
| 14.100 | M13 Slack, Google Sheets, WhatsApp (Twilio) connectors | L10242 | ADAPT-P2 | Slack + Sheets optional |
| 14.101 | M13 ZATCA e-invoicing hook | L10243 | SEPARATE | fandaqah-core |
| 14.102 | M13 embeddable lead-capture widget (iFrame + JS) | L10244 | ADAPT-P7 | Forms builder embed |
| 14.103 | M14 roles Super Admin / Admin / Manager / SDR / Viewer, 40+ permissions, permission tester | L10251 | CORE-P1 | — |
| 14.104 | M14 plans (lead caps, seats, modules), Stripe/PayPal/PayTabs/Paddle/Tamara billing with dunning, usage metering | L9926, L10252-10253 | OPEN | Billing model for Dyafa |
| 14.105 | M14 white-label agency mode (logo, colours, CNAME, sender domain, favicon) | L10254 | OPEN | — |
| 14.106 | M14 VAT per country, multi-currency, ZATCA QR invoice template | L10255 | OPEN | Tied to billing decision |
| 14.107 | M15 6-step onboarding wizard (<15 min to first lead) | L10259 | CORE-P1 | — |
| 14.108 | M15 Shepherd.js / Driver.js product tours | L10263 | OPEN | Small JS lib acceptable under D1? |
| 14.109 | M15 help centre, changelog, public roadmap | L10264-10267 | OPEN | — |
| 14.110 | M15 sandbox with 200 sample leads / 5 countries | L10265 | REJECT-D5 | — |
| 14.111 | M15 admin docs at /docs | L10266 | CORE-P8 | API docs |
| 14.112 | Prompt v1 P-01 raw-to-structured extractor / P-02 ICP qualifier / P-03 contact hygiene / P-04 dedupe | L9951-9970 | ADAPT-P5 | Prompt registry |
| 14.113 | Prompt v1 P-05 cold email (≤60 words, subject <40 chars, A/B) | L9972-9975 | ADAPT-P5 | — |
| 14.114 | Prompt v1 P-06 LinkedIn note + comment ideas | L9977-9979 | ADAPT-P5 | Drafts only |
| 14.115 | Prompt v1 P-07 reply classifier / P-08 WhatsApp opener / P-09 content post / P-10 spam-legitimacy guard | L9981-9990 | ADAPT-P5 | — |
| 14.116 | Prompt v2 P-01 business-vs-consumer, P-02 entity schema, P-03 buying intent, P-04 Arabic normaliser, P-05 consolidator, P-06 summariser | L10271-10360 | ADAPT-P5 | — |
| 14.117 | Prompt v2 P-07 opener, P-08 3 variants, P-09 hashtags + time windows, P-10 ICP fit reasoner, P-11 reply classifier (INTERESTED…SPAM), P-12 campaign naming | L10362-10428 | ADAPT-P5 | — |
| 14.118 | DDL MySQL 8 tables (leads, lead_scores, source_scores, icp_profiles, campaigns, sequence_steps, events, sources, api_calls, audit_log, raw_payloads, jobs) | L10432-10602 | RESEARCH | Reference; Laravel migrations instead |
| 14.119 | Libraries: firebase/php-jwt, PHPMailer | L10613, L10706 | REJECT-D1 | Sanctum + Laravel Mail already |
| 14.120 | Libraries: SimpleHTMLDOM, symfony/dom-crawler (scraping) | L10613, L10706 | REJECT-D4 | — |
| 14.121 | Libraries: Guzzle, Monolog | L10613, L10706 | EXISTS | In Laravel |
| 14.122 | Default timezone Asia/Riyadh | L10616 | CORE-P1 | Workspace default |
| 14.123 | Weekly backup.php to S3 bucket | L10618 | OPEN | Off-site backup target? |
| 14.124 | Cron matrix with `--limit` batch sizes; alwaysdata may cap cron frequency | L10622-10632 | ADAPT-P0 | Batch sizes tuned to ≤30 s |
| 14.125 | CLI smoke tests (connector, enrich, score, end2end 200 leads) | L10646-10653 | ADAPT-P0 | Artisan smoke commands |
| 14.126 | WhatsApp opt-in evidence + quiet hours 9 am-9 pm local | L10664 | CORE-P4 | — |
| 14.127 | Every AI draft human-reviewed before first send (configurable) | L10665 | CORE-P5 | — |
| 14.128 | Mail only to corporate domains | L10663 | CORE-P3 | Rule in outreach |
| 14.129 | Field-level PII encryption, encrypted API keys, role-scoped access | L10666-10667 | CORE-P2 | — |
| 14.130 | Roadmaps v1/v2, KPI boards (≥2,000 raw leads/day, reply ≥5 %/≥8 %, ≤$0.40 per qualified lead…) | L10030-10041, L10673-10698 | RESEARCH | Targets only |
| 14.131 | "Do this today" 5 steps; offers of per-module code, prompt registry with OpenAI↔Anthropic↔DeepSeek fallback | L10045-10051, L10714-10726 | RESEARCH | Fallback idea → AI router P5 |
| 14.132 | Typos DYAPA/Dyapa, REDIIIT_CLIENT_ID | L9738, L10426, L10639 | RESEARCH | — |

### 15. LLM / image / video AI API research (7 repeated answers + "Worldwide AI API Directory 2026") — L10729-12196

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 15.01 | Cheap paid LLMs: GPT-5 Nano, Gemini 2.5 Flash-Lite, Claude Haiku 5.5, Mistral Small, Nemotron 49B, DeepSeek V4 Flash/Pro; batch/caching discounts | L10735-10746 | RESEARCH | Candidate low-cost tier for AI router (P5) |
| 15.02 | Cheapest-of-201 survey (Perplexity Decider Flash, DeepInfra, Novita, OpenRouter, Together) | L10811-10830 | RESEARCH | — |
| 15.03 | Keyless public endpoints: Pollinations, OVHcloud anon, Kilo Gateway, LLM7.io, KeylessAI, OpenZoo, PersorAI, ReadyServer, AI Horde | L10754-10905, L11119-11133 | REJECT-SAFETY | Not for customer/lead data or production (L11724, L12190) |
| 15.04 | Browser-automation bridges: token-free-gateway, openAdapter, @npcoder/puter-api, Qwen-Reverse, free-multimodal-proxy | L10770-10790, L10850-10860, L11050 | REJECT-LEGAL | Automates consumer chat sites against ToS (L12071) |
| 15.05 | Libraries llmf, freellmpool, aicortex-core, freellama, omniRoute | L10860-10870 | RESEARCH | — |
| 15.06 | Local runtimes Ollama, LM Studio, llama.cpp, GPT4All, Jan, KoboldCpp, vLLM, SGLang, LocalAI | L10875, L10905-10915, L12104-12120 | ADAPT-P8 | Only on an off-host worker behind HTTP contract (D10), never on alwaysdata |
| 15.07 | Free-forever table: 31 providers / 538+ endpoints (NVIDIA NIM, ModelScope, Cloudflare Workers AI, OpenCode Zen, Kilo, LLM7, Gemini, Ollama Cloud, OVH, Mistral, Groq, Cohere, Aion, HF, Zhipu, Cerebras, SiliconFlow, Agnes, Alibaba, Gonka, SambaNova, xAI, Cline, Chutes, Glhf, AI21, DeepSeek, Nscale, Nebius, OpenRouter) | L10930-10960, L11087-11109 | RESEARCH | Free tiers = development only, no SLA (L11829) |
| 15.08 | Groq, Google AI Studio (Gemini), OpenRouter, Cloudflare Workers AI as keyed providers | L11579-11605, L12196 | ADAPT-P5 | Optional AI-router providers with owner's own key (D9) |
| 15.09 | DeepSeek, Mistral, OpenAI, Anthropic as keyed providers | L10735-10746, L11859-11876 | ADAPT-P5 | AI-router provider adapters (OpenAI-compatible where possible) |
| 15.10 | China-region extras (InternLM, Ant-Ling, Baidu Qianfan ERNIE, Moonshot, 小红书 dots…) | L10959, L11232-11240 | RESEARCH | — |
| 15.11 | Aggregator FreeLLMAPI (pooled keys, "personal use") | L10984, L11452 | REJECT-SAFETY | Key pooling, personal-use terms |
| 15.12 | Aggregators/gateways LiteLLM, One API, Portkey, Requesty, Helicone, Vercel/Cloudflare AI Gateway, Eden AI | L10985-10988, L11924 | RESEARCH | Dyafa's AI router is in-app PHP; LiteLLM only if off-host (D10) |
| 15.13 | Premium models (Claude Opus/Sonnet 5.x, GPT-5/6 Sol/Terra/Astra, Gemini Pro/Argon, Grok 4.6, Bedrock) and prices | L11014-11030, L11158-11167, L11362-11371 | RESEARCH | Premium tier of router, used only when needed (L12190) |
| 15.14 | Recurring free tiers detail (Aion 15 RPM, ModelScope 2,000/day, Cohere eval 1,000/month, IBM watsonx Lite, Z.AI, SambaNova, NVIDIA, Bytez, SEA-LION, iFlytek, Requesty) | L11814-11829 | RESEARCH | — |
| 15.15 | Trial credits are not "free forever" (AI21, Alibaba, Bedrock, Azure, Vertex, Nebius, SiliconFlow, Scaleway, Infomaniak, Stability) | L11837-11851 | RESEARCH | Rule: never plan on trial capacity |
| 15.16 | Provider directory: general platforms (Reka, Liquid, Upstage, Sarvam, Inception…) | L11859-11876 | RESEARCH | — |
| 15.17 | Hosted inference / GPU (Together, Fireworks, DeepInfra, Novita, Baseten, Replicate, fal, Hyperbolic, Modal, RunPod, Vast, Lambda, Beam, BentoML) | L11880-11901 | RESEARCH | Candidate hosts for off-host worker (P8) |
| 15.18 | Global clouds (Bedrock, Foundry, Vertex, watsonx, OCI, Workers AI, OVH, Scaleway, Infomaniak, Alibaba, Tencent, Baidu, Volcano, Huawei, Databricks, Snowflake) | L11905-11922 | RESEARCH | — |
| 15.19 | Image-generation APIs and per-image prices (GPT Image 2/2.5, Gemini/Nano Banana, Imagen 4, Seedream, Grok Imagine, FLUX via fal/Cloudflare/BFL, Ideogram, Recraft, Runway, Stability, Runware, Leonardo, Firefly, Freepik…) | L11177-11184, L11417-11425, L11930-11974 | ADAPT-P5 | One image-provider adapter in AI router; start Recraft/Ideogram/FLUX/Google (L11976) |
| 15.20 | Video-generation APIs and prices (Veo 3.1, Kling V3, Seedance, MiniMax Hailuo, Wan, Runway Gen-4.5, Luma, Vidu, PixVerse, LTX, Grok Imagine) | L11190-11212, L11429-11441, L11986-12053 | ADAPT-P8 | Async jobs (submit → poll/webhook → download) through off-host media worker (D10) |
| 15.21 | Avatar/presenter video (HeyGen, Synthesia, D-ID, Tavus, Creatify, Hedra, Decart) | L12040-12053 | RESEARCH | — |
| 15.22 | Video limits pattern (duration, resolution, concurrency, minutes per clip, retries cost credits) | L12059-12067 | CORE-P8 | Media worker job contract |
| 15.23 | Keyless consumer websites (ChatGPT, Gemini, Copilot, Bing Image Creator, CapCut, InVideo…) — cannot be automated as an API | L12071-12096 | REJECT-LEGAL | — |
| 15.24 | Self-hosted image/video: ComfyUI, InvokeAI, A1111, Diffusers, Draw Things; local video Wan, LTX-Video, HunyuanVideo, CogVideoX, Mochi, SVD (licence + GPU check) | L11587-11588, L12104-12124 | ADAPT-P8 | Off-host worker option |
| 15.25 | In-browser inference WebLLM / Transformers.js | L11713-11714, L12110 | RESEARCH | — |
| 15.26 | Puter.js keyless "user-pays" text/image/video streaming example (ai-demo.html) | L11728-11802, L12172 | RESEARCH | Charges end users' Puter credits; not adopted |
| 15.27 | Streaming comparison (Groq 300-500 tok/s, fast modes, priority tiers) | L11463-11473 | RESEARCH | — |
| 15.28 | Rate-limit glossary (RPM/RPD/TPM/TPD/concurrency/IPM) + Cloudflare 300/720 RPM, Cohere 500 RPM | L12126-12154 | RESEARCH | Router must store per-provider limits |
| 15.29 | Stack A free dev / B no developer key / C low-cost production / D enterprise-sensitive | L12160-12188 | RESEARCH | — |
| 15.30 | Recommendation: Stack C with Stack D controls for customer data | L12190 | ADAPT-P5 | AI router design basis |
| 15.31 | Rule: never send guest, booking, financial or lead records to anonymous/public endpoints | L11724, L12190 | CORE-P5 | Router allow-list per data class |
| 15.32 | Gateway design: one authenticated backend gateway, per-user quotas, caching, billing alerts, logging, async video | L12187 | CORE-P5 | AI router |
| 15.33 | Google/Mistral free tiers may train on submitted data; Gemini free not in EU/UK/CH | L11055, L11275-11282 | CORE-P5 | Provider data-use note shown in integration card |
| 15.34 | Directories to monitor (OpenRouter models, HF, fal catalog, Replicate Explore, Artificial Analysis, awesome lists) | L11009, L11287-11289, L12194 | RESEARCH | — |
| 15.35 | Claims: Sora 2 API shutdown 24 Sep 2026; Gemini price doubling dates | L11278-11282, L11441 | RESEARCH | Unverified |

### 16. "dyafa-marketing-mcp" — Laravel MCP server build prompt — L12199-12517

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 16.01 | MCP server giving Claude Desktop/Code/Cursor/Windsurf access to Dyafa via its REST API | L12199-12220 | CORE-P8 | MCP server |
| 16.02 | Live-site capability summary: social posting, Optimization Engine, Canva/Unsplash/GIPHY, templates, Feedswiz AI, analytics/reviews, blogs, plans | L12200, L12222-12241 | OPEN | Advertised by the template; live audit (L8242-8253) says not functional — verify each |
| 16.03 | Coding rules: no placeholders/TODO, never truncate, no invented APIs, dependency order | L12205-12212 | CORE-P0 | Working rule |
| 16.04 | Stack PHP 8.3, Laravel 11 or 12, php-mcp/server + php-mcp/laravel-server attributes | L12243-12249, L12514 | ADAPT-P8 | Must run on kode/'s Laravel 10 + host PHP version; package compatibility to confirm |
| 16.05 | Separate repo `dyafa-mcp-laravel/`, Eloquent-independent pure API client | L12251-12291, L12488 | OPEN | In-app module in kode/ or separate package/repo? |
| 16.06 | Prerequisite: "public site doesn't expose API docs" → REST endpoints assumed | L12515 | CORE-P8 | Build public REST API first; MCP wraps it |
| 16.07 | config/mcp.php single endpoint registry; unknown key → "endpoint not configured" error | L12305-12348 | CORE-P8 | — |
| 16.08 | MarketingApiClient: Bearer, retries 429 (Retry-After)/5xx with jitter ×3, 5 s/30 s timeouts, auto-paginate, normalised errors | L12350-12366 | CORE-P8 | Same client standard as integration hub (P2); keep total under host limit |
| 16.09 | Tool conventions: snake_case, docblock descriptions, enum schemas, JSON text content, try/catch | L12368-12386 | CORE-P8 | — |
| 16.10 | PostsTool: create_post, list_posts, get_post, update_post, delete_post, schedule_post, publish_now, repost_post | L12390 | CORE-P8 | Over BeePost post API |
| 16.11 | OptimizationTool: get_optimization_rank, optimize_content | L12391 | CORE-P8 | Only if Optimization Engine really exists (16.02) |
| 16.12 | AnalyticsTool: get_engagement, get_analytics_summary, compare_posts (≥2 ids) | L12392, L12416 | CORE-P8 | — |
| 16.13 | ContentTool (Feedswiz): generate_caption, generate_image, summarize_content, product_to_post, suggest_hashtags | L12393, L12408-12414 | CORE-P8 | Backed by AI router (P5) |
| 16.14 | TemplatesTool: list_templates, get_template, apply_template (variables map) | L12394, L12415 | CORE-P8 | — |
| 16.15 | IntegrationsTool: search_unsplash, search_giphy, list_canva_designs, export_canva_design; graceful "not configured" | L12395, L12417 | CORE-P8 | D9 behaviour |
| 16.16 | BlogsTool: list_blogs, create_blog | L12396 | CORE-P8 | — |
| 16.17 | ReviewsTool: list_reviews, get_reviews_summary | L12397 | OPEN | Which "reviews" exist in Dyafa? (guest reviews are fandaqah-core) |
| 16.18 | PlansTool: list_plans, get_plan_usage | L12398 | CORE-P8 | — |
| 16.19 | AccountTool: get_profile, update_profile | L12399 | CORE-P8 | — |
| 16.20 | Tool safety: delete_post destructive warning; publish_now idempotent; schedule rejects past/non-ISO dates | L12403-12407 | CORE-P8 | — |
| 16.21 | Missing Dyafa-specific tools (leads, campaigns, prospects, competitors, rank tracker, job changes) | L12388-12401 | CORE-P8 | Add to inventory; MCP prompt only covers social posting |
| 16.22 | Resources posts://list, posts://{id}, analytics://summary, templates://list, blogs://list, plans://list, account://profile | L12419-12428 | CORE-P8 | — |
| 16.23 | Prompts create-social-campaign, analyze-performance, repurpose-winning-post | L12430-12437 | CORE-P8 | — |
| 16.24 | Transport stdio `php artisan mcp:serve` (logs to STDERR) | L12295-12300 | ADAPT-P8 | For local clients only; hosted server is HTTP |
| 16.25 | Transport Streamable HTTP POST /mcp (not legacy SSE) | L12439-12441 | CORE-P8 | — |
| 16.26 | Auth: Bearer MARKETING_MCP_TOKEN, 401 + WWW-Authenticate, /.well-known/oauth-protected-resource; OAuth 2.1 later; no public tools | L12443-12451 | CORE-P8 | Token value never in docs |
| 16.27 | Run via `php artisan serve` or Octane | L12470 | REJECT-D6 | alwaysdata serves the app; no Octane |
| 16.28 | McpSmokeTest (tool names, MockHandler bodies, DELETE, error shape, 401/200) | L12453-12460 | CORE-P8 | — |
| 16.29 | README: client configs Claude Desktop/Code (.mcp.json), Cursor, remote http; never commit .env, rotate tokens, HTTPS | L12462-12483 | CORE-P8 | — |
| 16.30 | Quality bar: strict_types, PSR-12, integration keys optional, server boots without them | L12485-12493 | CORE-P8 | — |
| 16.31 | Offer: no-SDK raw JSON-RPC version | L12516 | OPEN | May suit shared hosting better than the package |
| 16.32 | MCP tools for an AI Operator acting on Dyafa | L12199-12220 | ADAPT-P8 | AI Operator uses same tools with confirmation for destructive actions (cf. Fandi "explains, never acts", 9.30) |

### 17. Owner brand palette and design instruction — L12520-12525

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 17.01 | Coral Red #e95a54 | L12521 | CORE-P1 | Design tokens over template CSS |
| 17.02 | Dark Navy #2a273c | L12522 | CORE-P1 | — |
| 17.03 | Soft Beige #f2f0eb | L12523 | CORE-P1 | — |
| 17.04 | Muted Green #8f9793 | L12524 | CORE-P1 | — |
| 17.05 | "Use only these colours" | L12520 | OPEN | Status colours (error/success/warning) and WCAG contrast need a ruling |
| 17.06 | "Follow patterns, fonts etc" | L12520 | OPEN | Font family not specified |
| 17.07 | Corporate, professional look; stylish, eye-catching illustrations and infographics | L12525 | CORE-P5 | Website + launch visuals; admin shell P1 |

### 18. Launch channel posting plan for hotel owners — L12528-12574

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 18.01 | Audience: hotel owners, multi-property management | L12528-12574 | RESEARCH | GTM plan, not a product feature |
| 18.02 | Snapchat: vertical owner story, real app screens, 3-frame feature story, 3-4 story sets/week | L12530-12534 | RESEARCH | Snapchat publishing not in BeePost scope (OPEN if wanted) |
| 18.03 | Instagram: launch Reel, feature carousel, Stories, owner use cases, 3/week | L12536-12540 | RESEARCH | Can be scheduled in Dyafa by the user |
| 18.04 | Facebook: announcement, explainer video, benefit graphic, 2/week | L12542-12546 | RESEARCH | — |
| 18.05 | LinkedIn: executive announcement, multi-property demo, infographic, 2/week | L12548-12552 | RESEARCH | — |
| 18.06 | TikTok: 10-20 s authentic walkthroughs, 2/week | L12554-12557 | RESEARCH | — |
| 18.07 | X: concise bilingual release announcement, feature threads, support info, 3/week | L12559-12562 | RESEARCH | — |
| 18.08 | YouTube: 45 s launch film, 60 s demo, setup tutorial; launch then evergreen | L12564-12568 | RESEARCH | — |
| 18.09 | WhatsApp: permission-based invitation and direct assistance | L12570-12574 | CORE-P4 | Opt-in rule for WhatsApp sends |
| 18.10 | "Real app screens" requirement | L12531 | CORE-P0 | No mock screens (D5) |

### 19. OpenSERP connector card (self-hosted, experimental) — L12577-12586

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 19.01 | Connector card "OpenSERP (self-hosted, experimental)" with API Endpoint field + Enabled toggle | L12577-12585 | EXISTS | Present in deployed app settings |
| 19.02 | Using OpenSERP metasearch as rank-data source (upstream engines may prohibit automated access) | L12579 | REJECT-D4 | Also needs self-hosting (D6); rank data via Serper/SerpApi/Brave |
| 19.03 | Validation error: GitHub repo URL (github.com/karust/openserp) entered as endpoint | L12583-12584 | CORE-P2 | Detect repo URLs and explain "this is source code, not a running instance" |
| 19.04 | Owner request "auto detect and seeds link etc" | L12586 | ADAPT-P2 | Auto-detect = health probe of entered URL; no seeded public instance |
| 19.05 | Price note: infra, proxy, operational costs | L12580 | RESEARCH | — |
| 19.06 | Keep, hide or remove the OpenSERP card given D4 | L12577-12586 | OPEN | Owner decision |

### 20. "OpenIQ" — free vidIQ alternative, FastAPI edition — L12589-13785

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 20.01 | OpenIQ overall (vidIQ-class YouTube growth tool) | L12589-12595 | ADAPT-P7 | YouTube Growth module in Laravel on YouTube Data/Analytics APIs |
| 20.02 | vidIQ facts: extension + dashboard, AI coach, free credits, MCP with 50+ tools | L12595, L13769 | RESEARCH | — |
| 20.03 | F1 Channel audit (stats, health score, AI summary) | L12597 | ADAPT-P7 | YouTube Data API channels/videos + AI router |
| 20.04 | F2 "vidIQ Score" 0-100 heuristic + AI critique | L12598, L12999-13036 | ADAPT-P7 | Own heuristic, no vidIQ branding |
| 20.05 | F3 Keyword research (ytsearch mining + Google suggest, volume/competition, AI clusters) | L12599, L13088-13157 | ADAPT-P7 | search.list (quota-aware); Google suggest endpoint not used (D4) |
| 20.06 | F4 Tag generator | L12600 | CORE-P7 | AI router |
| 20.07 | F5 Title generator (8 angles) | L12601 | CORE-P7 | — |
| 20.08 | F6 Description generator (hooks, chapters, links) | L12602 | CORE-P7 | — |
| 20.09 | F7 Script writer (hook → body → CTA) | L12603 | CORE-P7 | — |
| 20.10 | F8 Daily ideas with view prediction | L12604, L13163-13178 | ADAPT-P7 | — |
| 20.11 | F9 AI thumbnail maker | L12605 | ADAPT-P7 | Image provider via AI router |
| 20.12 | F10 Thumbnail A/B preview (3 variants) | L12606 | ADAPT-P7 | — |
| 20.13 | F11 Competitor channel tracking / watchlist | L12607 | ADAPT-P7 | — |
| 20.14 | F12 Comment insights (sentiment, questions, complaints) | L12608 | ADAPT-P7 | commentThreads API + AI router |
| 20.15 | F13 Retention / average watch % | L12609, L13352 | ADAPT-P7 | Only via YouTube Analytics API for owner-connected channels (yt-dlp has no such field) |
| 20.16 | F14 Video velocity (views ÷ hours) | L12610 | ADAPT-P7 | — |
| 20.17 | F15 Best time to post | L12611, L13074-13083 | ADAPT-P7 | Use publishedAt timestamp (generated code bucketed date only) |
| 20.18 | F16 Trend alerts / niche trends | L12612 | ADAPT-P7 | — |
| 20.19 | F17 Outliers (median-based) | L12613 | ADAPT-P7 | — |
| 20.20 | F18 Subscriber insights via Innertube | L12614 | REJECT-D4 | Undocumented internal API |
| 20.21 | F19 CSV export | L12615 | CORE-P7 | — |
| 20.22 | F20 vidIQ-style MCP tools (audit, ideas, keywords, titles, tags) | L12616, L13486-13529 | CORE-P8 | Merged into Dyafa MCP server |
| 20.23 | F21 Chrome MV3 panel injected on YouTube ("OpenIQ Vision") | L12617, L13686-13701 | OPEN | Second extension, or extend Dyafa Leads? |
| 20.24 | Extras: description word count/link check, WPM, tag extraction from any video, bulk optimise (≤20), "Optimize" checklist | L12621, L13327-13370 | ADAPT-P7 | — |
| 20.25 | yt-dlp as YouTube data source | L12623, L12807-12861 | REJECT-D4 | Official API only |
| 20.26 | Python 3.12 / FastAPI / SQLModel / JWT auth stack | L12629-12643, L13447-13483 | REJECT-D1 | — |
| 20.27 | Hosting Render/Railway/Fly + Neon/Supabase/Upstash + Cloudflare Pages + GitHub Actions cron; Docker compose | L12641, L13705-13762 | REJECT-D6 | — |
| 20.28 | Pollinations text/image/video/TTS client | L12637-12638, L12865-12909 | ADAPT-P5 | Optional keyed provider only; anonymous use rejected (15.03) |
| 20.29 | Pollinations key passed as `token` query parameter in returned image URLs | L12901, L14531-14532 | REJECT-SAFETY | Key leakage |
| 20.30 | Seedance video, ElevenLabs TTS | L12639, L12908 | ADAPT-P8 | Off-host media worker |
| 20.31 | Discover models via GET /v1/models instead of hard-coding | L12643, L13563 | CORE-P5 | Router model list |
| 20.32 | Data tables User, Channel, Video, Keyword, WatchlistItem, Idea, Alert | L12732-12794 | ADAPT-P7 | Laravel migrations (yt_* tables) |
| 20.33 | Prompt persona "OpenIQ, senior YouTube strategist" | L12916 | ADAPT-P7 | Prompt registry (P5) |
| 20.34 | TITLE prompt (40-60 chars, keyword in first 3 words, predicted_ctr) | L12920 | ADAPT-P7 | — |
| 20.35 | TAGS prompt (3 head, 5 long-tail, 2 brand) | L12925 | ADAPT-P7 | — |
| 20.36 | DESC prompt (hook, 120-180 words, 5+ chapters, 3 hashtags) | L12930 | ADAPT-P7 | — |
| 20.37 | SCRIPT prompt (hook <45 s, interrupts every 20-40 s, [B-ROLL]/[TEXT OVERLAY]) | L12935 | ADAPT-P7 | — |
| 20.38 | IDEAS prompt (why_it_works, predicted views vs average, thumbnail concept) | L12945 | ADAPT-P7 | — |
| 20.39 | AUDIT prompt (score/10, 3 strengths, 5 fixes, next 5 topics) | L12950 | ADAPT-P7 | — |
| 20.40 | KEYWORD prompt; opportunity = volume × (100 − competition) / 100 | L12955 | ADAPT-P7 | — |
| 20.41 | COMMENT prompt (sentiment split, top questions/complaints) | L12960 | ADAPT-P7 | — |
| 20.42 | RETENTION prompt (hook/pacing scores, ideal length) | L12965 | ADAPT-P7 | — |
| 20.43 | THUMBNAIL prompt (≤5 words, high contrast) | L12970 | ADAPT-P7 | — |
| 20.44 | NAMEGEN channel-name prompt | L12975 | ADAPT-P7 | — |
| 20.45 | OUTLINE prompt | L12980 | ADAPT-P7 | — |
| 20.46 | SHORTS prompt (15-45 s clips from transcript) | L12985, L13230 | ADAPT-P7 | Transcripts only via captions API for owner channels |
| 20.47 | video_score checks (title 30-65, desc ≥120 words, ≥10 tags, chapters, hook words, 7-20 min, engagement ≥3 %) | L12999-13036 | ADAPT-P7 | — |
| 20.48 | Single-file dashboard (Tailwind CDN, Chart.js, Marked, amber palette) | L13601-13682 | REJECT-D1 | Blade views with owner palette |
| 20.49 | CORS "*", default JWT secret, weak docker Postgres credentials | L12703-12711, L13727-13745 | REJECT-SAFETY | — |
| 20.50 | Generated-code defects (`_sync(handle(` syntax, hard-coded user id 1, missing `ideas` import, no-op competition max, kw_front always true, hour from date, JSON vs query params, watchlist path mismatch, subscribers route missing) | L13011-13677 | RESEARCH | Never imported |
| 20.51 | Claim "21 vidIQ features cloned… Docker + free-tier deploy" | L13785 | RESEARCH | Overclaim |

### 21. OpenIQ — Streamlit Edition v2.0 ("finished product") — L13786-14720 (continues past range)

| # | Item | Lines | Disposition | Where it lands / note |
|---|---|---|---|---|
| 21.01 | Streamlit app, one-click Streamlit Community Cloud deploy | L13786-13869 | REJECT-D1 | Also D6 for hosting |
| 21.02 | 7 pages: Dashboard, Channel Audit, Keyword Research, AI Content Studio, Trend Monitor, Competitor Tracker, Settings | L13796-13811 | ADAPT-P7 | Sidebar group "YouTube Growth" in config sidebar (D8) |
| 21.03 | Metric cards "AI Models 6+", "Features Cloned 21", "Cost $0" | L13930-13960 | REJECT-D5 | Unverifiable claims |
| 21.04 | Footer "Not affiliated with vidIQ or Google" | L14010 | CORE-P7 | Keep a non-affiliation note; no vidIQ branding |
| 21.05 | UI tokens (bg #0b0f1a, amber #f59e0b, status pills, score badge) | L14036-14321 | RESEARCH | Superseded by owner palette |
| 21.06 | chat_json fallback: parse fenced JSON, else {"raw": text} | L14451-14544 | CORE-P5 | Router JSON validation (+ re-prompt, 14.52) |
| 21.07 | Expanded prompts (emotional hook angle, emerging-trend tags, MM:SS chapters, mid-roll spike, countdown ideas, "no small text" thumbnails) | L14551-14719 | ADAPT-P7 | Prompt registry |
| 21.08 | Defects: asyncio not imported; `modules/` missing from tree; broken " exporting" icon | L13796-13811, L13994, L14536-14543 | RESEARCH | Never imported |

---

## Contradictions found

1. **Framework/stack.** The brief "LOCKS" Laravel 11 + Livewire 3 + Tailwind 4 (L19-21) and the Fandaqah blueprint repeats it (L236-243). LeadPro uses Laravel 12 + Filament (L1811, L2375), the MCP prompt wants Laravel 11/12 (L12243), the build pack is framework-less PHP (L9856), and the Python blueprint/OpenIQ use Django/FastAPI/Streamlit (L9326, L12629, L13786). The audit cancels all rebuilds (L790, L1190, L8050). → Keep Laravel 10 + Blade + Alpine (D1). Build the MCP server against Laravel 10 or as a raw JSON-RPC endpoint.
2. **Tailwind status.** "No Livewire/Tailwind rebuild" (L790, L8050). L8050 also lists "Laravel 10 + Blade + Alpine.js + Tailwind" as the current stack. The delivered prospects layout loads the Tailwind CDN (L5324). → Template CSS only; remove the CDN in P0.
3. **Deployment status.** "7 features, zero live" (L1344). "17 finished items… live at sm-marketing" (L5964). The live audit calls the site an "unconverted template shell" (L8242-8253, L9743). → Treat as not deployed until it is verified on the server (P0).
4. **Production domain.** The extension and checks use dyafa.fandaqah.com (L5610, L5893). The webhooks, OAuth callbacks and MCP use sm-marketing.alwaysdata.net (L7735, L7830, L12218). → Owner decision (OPEN 10.20). Make the domain configurable.
5. **Lead scoring models.** At least six versions exist: L85-88 (opens +10, alert >70), L340, L520-521 (Hot ≥80), L950 (Hot ≥70), the built Module C model (L1269, hot at 70), Fit 60 + Intent 40 (L9520-9551, MQL band written as both 40-60 and 40-69), and the weighted 0.40/0.30/0.15/0.15 model with Hot ≥85 (L9839). → Keep built Module C (hot 70, no email-open points), and add fit/intent as sub-scores.
6. **Email opens.** D7 says opens score 0 (L8056). Yet `email_open` sits in the lead_events ENUM (L6948) and is scored in L85, L950 and L1269 ("Opened"). → Keep the event at 0 points, and confirm that Module C's "Opened" means a page open.
7. **Lead statuses.** Proposal→Won/Lost (L90, L946) vs Booked→Lost (L536) vs the MQL/SQL/Demo pipeline (L9592) vs hot/qualified/nurture/rejected buckets (L10456). → One status enum plus a separate score bucket.
8. **Roles.** Six different role sets: Super Admin/Manager/Receptionist (L131); Admin/Manager/Recruiter, later super_admin/manager/recruiter/member (L1862, L2682); admin/manager/agent (L9859); Super Admin/Admin/Manager/SDR/Viewer (L10251); Admin/Editor/Viewer (L9118). → Decide one set in P1.
9. **Job-change storage and cadence.** `pi_job_changes` (L4456) vs `job_change_events` (L6026). LeadPro runs every 15 min (L2107) vs daily (L2634). → Use one table, `pi_job_changes`; detect on upsert and on the saved-search run.
10. **Scheduling owner.** The Laravel scheduler runs saved-searches hourly, rank capture at 05:00 and crm-export every 5 min (L8113-8118). n8n workflows 05-07 run the same jobs (L7894-7927), and workflow 05 is weekly. → One owner per job.
11. **Installer PHP version.** 8.3+ (L128, L374) vs ≥8.2 (L926). The installer also runs `migrate:fresh --seed` (L930), which conflicts with "never lose data" (L196). → Match the host's PHP version; use `migrate --force` only.
12. **CAPTCHA.** reCAPTCHA v3 on all forms (L148, L517) vs "no CAPTCHA required for signage QR flow" (L961). Module C uses a honeypot plus minimum fill time (L1262). → OPEN 1.47.
13. **Rank-tracker inputs.** The UI offers per-page 100 but the API caps at 50 (L6643 vs L6626). Brave is in settings and the provider panel but is not wired into the service (L6807, L7887). The `run-now` route and `--test` flag are referenced but never defined (L7795, L8143). The "not doing" list says all SERP APIs cost "<$0.001/query", while SerpApi is $50 per 5,000 (L8053 vs L7780).
14. **"Not doing" count.** The header says 6 but the table lists 7 (L8046, L8211). The migration note says "7 new migrations" but names 6 (L8086).
15. **Hosting reality.** The no-root/no-Docker rule (L8055) conflicts with the rollback step `sudo systemctl` (L8183) and with Supervisor/Redis/Octane assumptions (L613, L663, L12470).
16. **Provider ban vs providers.** LeadPro bans Hunter/Apollo/Clearbit etc. and "zero API keys" (L2268). Later Hunter/Snov/Tomba lookup is specified (L6319), and the build pack makes Apollo primary (L10098). → Licensed providers are optional (D9).
17. **No-scrape vs scraping.** The build pack says "Official APIs first / do-not-scrape list" (L9813, L10669). Yet it specifies Craigslist/OLX/Haraj connectors with UA rotation (L9869, L10067-10073), Apify classifieds and Quora scraping (L9379-9434), a LinkedIn extension commenter extract (L10085) and OpenIQ yt-dlp (L12623). → D4 wins.
18. **CDN rule.** LeadPro says "No external CDN / Google Fonts" (L2270). The delivered layout uses Tailwind CDN (L5324), the static SPA uses Google Fonts (L8287) and OpenIQ uses Tailwind CDN + jsdelivr (L13601).
19. **Palettes.** #0F4C81/#E8A33D (L170), #6c5ce7/#00d2ff (L8468) and amber #f59e0b (L13611, L13833) vs the owner's strict four colours (L12520-12524). → The owner palette wins.
20. **Module C next step.** The recommendation says "start with 3 (fix 141/142), then 2" (L1336), but in the backlog table #1 is the 141/142 fix and #3 is Meta Ad Library (L1278-1284).
21. **Payments/channels inside Fandaqah specs.** The title says "3 payment gateways" but 4 are named (L2788, L2829). Two different channel-manager sets appear: Booking.com/Agoda/Expedia (L306) vs STAAH/Aiosell/MyTravel (L2943). This is fandaqah-core only, but it shows the PMS prompts are unreliable.
22. **AI research figures.** Pollinations is "keyless" (L10757) vs "requires API keys" (L11625). Cerebras is "free forever" (L10942) vs a "$5 trial credit" (L11684). Mistral is free (L10936) vs "billing activation" (L11692). Groq has 14,400 RPD (L10937) vs 1,000 RPD (L11599). OpenRouter allows 50 RPD (L10957) vs 200 RPD (L11509). FreeLLMAPI offers 7.4B tokens/month (L10984) vs 74B (L11452). → Verify against provider docs before building AI-router quotas.
23. **"Dyafa" naming.** Dyafa Marketing OS vs "SM Marketing" (L5949), "DYAPA" (L9738), and "Dyafa" as a booking source inside the Fandaqah PMS (L3731, L3734). → OPEN 9.33.
24. **Deploy path.** `~/sm-marketing` (L7620, L7665) vs the `kode/` project folder (L1026, L5904).
25. **Extension privacy claim.** It claims to read only the URL and title on click (L5295). The manifest asks for `tabs` + LinkedIn host permissions + a background worker (L5406-5430). → Reduce to `activeTab` (P0).

---

## Part B: history lines 14690–29401

Dispositions per REGISTER_BRIEF. "Dyafa" below means this project (the Laravel app in `kode/`). Fandaqah's own "Dyafa bookings" (a hotel booking channel, L17380-17383) is a different thing and is noted as such.

### OpenIQ (free vidIQ clone, Python/Streamlit + yt-dlp + Pollinations) — L14690-16178

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 1 | RETENTION_PROMPT: hook/pacing/drop-off diagnosis returning hook_score, pacing_score, fixes[], ideal_length | L14694-14704 | ADAPT-P7 | YouTube growth module, AI tool via the P5 AI router; input comes from the owner's own channel analytics (YouTube Analytics API), not scraped |
| 2 | THUMBNAIL_PROMPT (≤5-word text, high contrast, curiosity gap) | L14706-14719 | ADAPT-P7 | YouTube growth: thumbnail prompt generator; the image render goes to the D10 off-host media worker or an image API |
| 3 | NAMEGEN_PROMPT channel-name generator (name, rationale, domain_availability_guess) | L14721-14731 | ADAPT-P7 | YouTube growth tool; drop "domain_availability_guess" or label it a guess (D5: no invented claims) |
| 4 | OUTLINE_PROMPT (keyword map, 3 hooks, sections, CTA, description, 5 hashtags) | L14733-14745 | ADAPT-P7 | YouTube growth: video outline generator |
| 5 | SHORTS_PROMPT transcript → 15-45 s Shorts (hook, cut point, caption, predicted retention) | L14747-14760 | ADAPT-P7 | Text-only clip suggestions; label "predicted retention" as an AI estimate (D5); the actual cutting goes to the D10 media worker |
| 6 | video_score: 7-check heuristic (title 30-65, desc ≥120 words, ≥10 tags, chapters, hook words, 7-20 min, engagement ≥3%) + velocity, engagement, wpm | L14777-14827 | ADAPT-P7 | Video SEO checklist score for the owner's own videos via YouTube Data API v3 |
| 7 | audit_channel: subs, avg/recent/median views, top 5, outliers >2× median, publish/week, best_hour | L14830-14893 | ADAPT-P7 | Channel audit on YouTube Data API v3 (public stats are allowed by the API; no yt-dlp) |
| 8 | best_time_to_post buckets by weekday+hour (UTC) | L14896-14917 | ADAPT-P7 | Use YouTube Analytics data; the source code's hour is always 0 (bug, see row 25) |
| 9 | outlier_score and _norm log-scale 0-100 | L14920-14929 | ADAPT-P7 | Helper for the YouTube growth module |
| 10 | Cache layer TTLs (video/channel 3600 s, search 1800 s, comments 7200 s) | L14934-15023 | ADAPT-P7 | Laravel cache with the same TTLs, which also saves API quota |
| 11 | ai_tools: 13 generators (titles, tags, description, script, ideas, audit AI, keyword AI, comment AI, retention AI, thumbnail prompt, names, outline, shorts) | L15027-15120 | ADAPT-P7 | YouTube growth "AI Content Studio" running through the P5 AI router |
| 12 | Thumbnail images via Pollinations URL at 1280×720, seeded variants | L15111-15120 | ADAPT-P5 | Image provider is optional in the P5 AI router; Pollinations is one optional provider (D9) |
| 13 | Page 1 Dashboard: Pollinations model ping, "Features 21 / $0" tiles, architecture diagram | L15128-15179 | ADAPT-P2 | Integration Hub health check per provider; drop the hard-coded "21 features" claim (D5) |
| 14 | Page 2 Channel Audit + composite health score (clamped 30-95) + AI Coach (strengths, fixes, ideas) | L15183-15344 | ADAPT-P7 | YouTube growth: Channel Audit; do not clamp the score to fake a range (D5) |
| 15 | Page 3 Keyword Research: 5 search angles, volume/competition/opportunity formulas, scatter map, CSV export | L15348-15489 | ADAPT-P7 | YouTube keyword tool via YouTube Data API search (quota-metered); label scores as "estimated" |
| 16 | Page 4 AI Content Studio, 8 tabs (Titles, Tags, Description, Script, Thumbnail, Outline, Shorts, Channel Name) | L15493-15681 | ADAPT-P7 | One studio page with tabs, in Blade+Alpine (D1) |
| 17 | Page 5 Trend Monitor (niche search, velocity table, outliers >3× median) | L15685-15772 | ADAPT-P7 | YouTube growth: Trends, via the API search endpoint |
| 18 | Page 6 Competitor Tracker (watchlist, sub delta, recent videos) | L15776-15866 | ADAPT-P7 | Merge into Competitor Watch (existing module) as a YouTube channel type, persisted in the DB (the source keeps it in session only) |
| 19 | Page 7 Settings: Pollinations key, text models (gpt-5.4-mini, gemini-3.5-flash, deepseek-v4-flash, mistral), image models (flux, gpt-image, seedream, kontext) | L15870-15953 | ADAPT-P5 | AI router settings in the Integration Hub; encrypted key storage; never echo the key (the source prints it) |
| 20 | yt-dlp as the YouTube data source ("no key") | L15159, L16057 | REJECT-D4 | Scrapes YouTube outside the official API; use YouTube Data API v3 + Analytics API |
| 21 | Streamlit Community Cloud hosting / Python venv setup.sh | L16018-16134 | REJECT-D1 | Not a Laravel stack; the logic is ported into Laravel instead |
| 22 | .env keys POLLINATIONS_KEY / TEXT_MODEL / IMAGE_MODEL | L16091-16098 | ADAPT-P5 | Becomes DB-stored AI-router settings (D9: optional) |
| 23 | Claimed status "8-page dashboard", "fully finished, production-grade" | L16151-16173 | RESEARCH | Claim is false: 7 pages and syntax errors (see row 25); do not repeat it in docs |
| 24 | OWNER REQUEST: convert OpenIQ to Laravel, "amazing, unique, corporate", deploy 100% | L16174-16178 | CORE-P7 | The "YouTube growth / vidIQ-class" add-on in P7 |
| 25 | OpenIQ code bugs (json not imported; strptime hour always 0; walrus-with SyntaxError; stSpinner undefined; st.select_input missing; NameError on focus/pillar; settings don't persist; key printed in clear) | L14784-15921 | RESEARCH | Do not port the code directly; port the formulas only and re-test them |

### Spyglass × BigSpy creative-intelligence clone (M1-M28) — L16181-16434

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 26 | Spyglass product audit: Meta ads, IG/TikTok organic, landing pages, creators, AI Q&A, boards, alerts, team, pricing $20/$40/$80 | L16189-16206 | RESEARCH | Reference for the P4 Ad Library scope |
| 27 | BigSpy audit: 1B+ creatives, 11 ad platforms, 40 e-com sites, plans Free-$399 | L16208-16223 | RESEARCH | Reference only |
| 28 | M1 Unified Ad Creative Library, all 11 platforms | L16229 | ADAPT-P4 | Ad Library limited to official APIs: Meta Ad Library API (+ Google Ads Transparency only if a licensed/official route exists); the other 9 platforms are dropped (D4) |
| 29 | M2 Advanced filtering (geo, language, time, gender, industry, format, duration, aspect, engagement) | L16230 | ADAPT-P4 | Only the filters that the Meta Ad Library API exposes |
| 30 | M3 Keyword + semantic search | L16231 | ADAPT-P4 | MySQL FULLTEXT keyword search; semantic search is deferred (no pgvector on alwaysdata) |
| 31 | M4 Visual search (CLIP + pgvector ANN) | L16232, L16386 | REJECT-D10 | Needs GPU/vector DB; possible later only behind the off-host worker contract |
| 32 | M5 Feature/attribute search (hook, CTA, offer, layout) via OCR/ASR | L16233 | ADAPT-P8 | Only if OCR/ASR runs on the off-host media worker |
| 33 | M6 Dedupe/clustering (pHash/CLIP) | L16234 | ADAPT-P4 | Text-hash dedupe of ad copy only |
| 34 | M7 Ad detail view (copy, advertiser, stats, first/last seen) | L16235 | ADAPT-P4 | Ad Library detail page, with only the fields Meta returns (D5: no invented impressions) |
| 35 | M8 Organic content index (IG Reels/TikTok) | L16236, L16388 | REJECT-D4 | Needs scraping of social sites |
| 36 | M9 Landing-page capture + history (Playwright + urlscan, A/B diff) | L16237, L16389 | ADAPT-P8 | Screenshot via a licensed API (urlscan/ScreenshotOne) or the off-host worker; only pages the user enters |
| 37 | M10 Creator discovery (niche, audience geo, momentum, contact) | L16238, L16390 | REJECT-D4 | Needs social scraping or paid creator DBs (Modash/HypeAuditor); OPEN to license later |
| 38 | M11 Brand/advertiser profiles + FB page analysis | L16239 | ADAPT-P4 | Advertiser page inside the Ad Library from Meta API data; link to Competitor Watch |
| 39 | M12 Domain analysis / domain advertisers graph | L16240 | ADAPT-P6 | Merge into the SEO toolbox "domain insights" (licensed API) |
| 40 | M13 AI search, NL → typed filter AST, credit-metered | L16241, L16391 | ADAPT-P5 | AI router turns NL into Ad Library filters |
| 41 | M14 AI video copy recognition (faster-whisper ASR + OCR, 26 languages) | L16242, L16392 | ADAPT-P8 | Off-host media worker job (D10) |
| 42 | M15 AI video scene breakdown / 拉片 (scene cards, export PDF/CSV) | L16243, L16393 | ADAPT-P8 | Off-host media worker + vision model; optional |
| 43 | M16 Creative → AI prompt (subject, camera, style, CTA) | L16244, L16394 | ADAPT-P5 | AI router text tool working on ad copy/thumbnail |
| 44 | M17 Trend detection (ClickHouse 7/30/90-day aggregates, z-score) | L16245, L16395 | ADAPT-P4 | MySQL aggregates over the official ads the user has tracked; no ClickHouse |
| 45 | M18 Charts & rankings (TikTok Picks, mini-app/game charts, hot searches) | L16246, L16396 | REJECT-D4 | Needs TikTok scraping/partner-gated data |
| 46 | M19 Boards/swipe files + MV3 "Save to board" extension | L16247, L16397 | ADAPT-P4 | Boards in the Ad Library; "Save to board" added to the EXISTING Chrome MV3 extension; saves only what the user is viewing |
| 47 | M20 Tracking/watchlists with change detection, caps 20/100/500/1000 | L16248, L16398 | ADAPT-P4 | Merge with Competitor Watch tracking |
| 48 | M21 Alerts & automations (new creative, threshold, trend spike → Slack/email) | L16249, L16399 | ADAPT-P2 | Notification rules + n8n webhooks (existing n8n automation) |
| 49 | M22 Weekly briefs by email/Slack with AI summary | L16250, L16399 | ADAPT-P4 | Weekly digest from Competitor Watch + Ad Library, sent by scheduled cron |
| 50 | M23 Team workspace (org, seats, owner/member, audit log, invites) | L16251, L16400 | ADAPT-P1 | Already covered by the P1 RBAC/one shell work; nothing new |
| 51 | M24 Billing, plans, quotas, credits (Stripe metered, ledger) | L16252, L16401 | OPEN | Does Dyafa sell plans/credits (BeePost has subscription plans) or is it internal-only? |
| 52 | M25 Public REST API + MCP (search, get_creative, boards, trends) | L16253, L16402 | CORE-P8 | Public REST API + MCP server (P8) |
| 53 | M26 Downloads/export (signed URLs, quotas, watermark, PDF/CSV/XLSX) | L16254, L16403 | ADAPT-P4 | CSV/PDF export of Ad Library boards; no media downloads of third-party creatives (copyright) |
| 54 | M27 Special surfaces (playable ads, pre-registration, TikTok Shop) | L16255 | REJECT-D4 | No official data source |
| 55 | M28 Marketing site, programmatic SEO compare/use-case pages | L16256, L16404 | ADAPT-P5 | Website module (P5) can host landing/SEO pages; not "ad spy" pages |
| 56 | Blueprint tech stack (Next.js 15, React 19, Tailwind v4, NestJS/FastAPI, Temporal, Typesense, ClickHouse, Qdrant, Clerk, Kafka, etc.) | L16264-16345 | REJECT-D1 | Violates D1/D6; Laravel + MySQL + cron only |
| 57 | Data sources list (Meta Ad Library API official; TikTok partner-gated; YouTube v3; Sensor Tower; Bright Data/Oxylabs/IPRoyal proxies; Modash/HypeAuditor; urlscan/ScreenshotOne) | L16304-16345 | RESEARCH | Only the official APIs are usable; proxies are REJECT-D4 |
| 58 | Bright Data / Oxylabs / IPRoyal proxy rotation | L16330s | REJECT-D4 | No proxy rotation |
| 59 | Master generator prompt: typed entities, idempotent jobs, quota metering, RBAC, audit log, tests, OpenAPI | L16380 | ADAPT-P0 | Engineering rules (idempotent cron jobs, tests, audit log) apply across all phases |
| 60 | Creative row invariant (platform, brand_id, first/last_seen, impressions, country, formats, hash_cluster_id) | L16373 | ADAPT-P4 | Ad Library table schema, with fields nullable when the API doesn't give them |
| 61 | Roadmap P0/P1/P2 (6-26 weeks, 2-5 engineers + ML ops) | L16407-16413 | RESEARCH | Shows that a full clone is out of scope for shared hosting |
| 62 | Legal audit: official APIs + licensed vendors, "clone functionality not data", robots.txt, DMCA, GDPR/CCPA, budget alerts 70/90/100% | L16415-16422 | ADAPT-P0 | Adopted as policy; supports D4/D5 |
| 63 | OWNER REQUEST: list all libraries, clone + merge Spyglass/BigSpy into one website, Laravel "free way", Pollinations/no-API-key AI, "no skip any feature" | L16427-16434 | OPEN | A full clone conflicts with D4/D10. Accept the reduced P4 Ad Library (rows 28-55)? |
| 64 | OWNER REQUEST: OpenIQ / Spyglass / Fandaqah — modules inside Dyafa or separate? | L16174, L16434 | OPEN | Proposed: OpenIQ → P7 add-on; Spyglass → reduced P4; Fandaqah → SEPARATE (D3) |

### Fandaqah PMS — Master System Upgrade Prompt (26 modules, Saudi hotel PMS) — L16436-17660 (continues in chunk 6)

All Fandaqah modules are hotel PMS features, so under D3 they belong to **fandaqah-core**. Dyafa only links to them by API or deep link (the "Fandaqah module fit" already in the repo).

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 65 | Header/architecture: modular monolith, multi-tenant, 1959 capabilities, 375 reports, 411 permissions, Web PMS/Owner App/POS/KDS/QR/ESS/Fandi/Academy | L16449-16492 | SEPARATE | fandaqah-core |
| 66 | Design principles: Closed-Day Protection, Audit Trail Everywhere, Safe Retry, Saudi-First | L16480-16492 | SEPARATE | fandaqah-core; "Safe Retry" and "Audit Trail" are also worth adopting as Dyafa engineering rules (P0) |
| 67 | Module 01 Night Audit (state machine, 15 readiness checks, 12 reconciliations, 14 frozen PDF reports, backfill, Manager Flash email, 17 permissions) | L16500-16546 | SEPARATE | fandaqah-core (D3) |
| 68 | Module 02 Rate Management (derived rate formula, 9 restrictions, 5-step revenue-control wizard, rate calendar, bulk updates with undo) | L16550-16585 | SEPARATE | fandaqah-core |
| 69 | Module 03 Channel Manager (STAAH, Aiosell, MyTravel; all-or-nothing bookings; 3-month availability push) | L16589-16616 | SEPARATE | fandaqah-core (D3: OTA) |
| 70 | Module 04 Passport & ID Scanner (in-browser MRZ/Iqama/Absher OCR, Hijri DOB, Shomoo field check) | L16620-16645 | SEPARATE | fandaqah-core |
| 71 | Module 05 Room QR Code (signed QR, 6 request types, live alerts) | L16649-16675 | SEPARATE | fandaqah-core; Dyafa's own QR module (Module C) stays marketing-only |
| 72 | Module 06 Financial Management & Accounting (CoA/USALI, journals, posting rules/queue, AR/AP, budgets, bank reconciliation, 37 tasks) | L16678-16737 | SEPARATE | fandaqah-core (D3: accounting) |
| 73 | Module 07 NTMP Integration & NTMP Financial (73 error codes, 30-minute safety net, two-person control) | L16741-16773 | SEPARATE | fandaqah-core |
| 74 | Module 08 Shomoo's Wallet (prepaid credits via Mada, ZATCA invoices, held requests) | L16777-16806 | SEPARATE | fandaqah-core |
| 75 | Module 09 Housekeeping (room board, 5 task types, auto-assign, 14 reports) | L16810-16845 | SEPARATE | fandaqah-core (D3) |
| 76 | Module 10 Maintenance (work orders, OOO/OOS blocks, assets, preventive schedules, MTTR) | L16849-16882 | SEPARATE | fandaqah-core |
| 77 | Module 11 Inventory (14 units, 9 document types, never-negative stock, Hijri GRN) | L16886-16923 | SEPARATE | fandaqah-core |
| 78 | Module 12 Purchasing (3-way match, VAT number rule, encrypted IBAN, PO PDF, Owner App approvals) | L16927-16965 | SEPARATE | fandaqah-core |
| 79 | Module 13 POS Pro (4 order types, KDS timers, X/Z reports, guest QR menu, 8 delivery platforms, ZATCA QR receipts) | L16969-17009 | SEPARATE | fandaqah-core (D3: POS) |
| 80 | Module 14 CRM (guest 360, segments, campaigns with approval, SMS/WhatsApp/email providers, opt-outs, PDPL masking) | L17013-17054 | SEPARATE | fandaqah-core guest CRM; Dyafa keeps marketing leads/campaigns and links to the guest profile by API. Overlaps Dyafa P4 WhatsApp inbox and P7 email broadcasts; see row 81 |
| 81 | KSA marketing rules: SMS only 09:00-22:00 Riyadh (Ramadan 12:00-01:00 from the Hijri calendar), "- AD" sender suffix, auto opt-out line, STOP in EN/AR, 160/153 vs 70/67 SMS counter | L17026-17040 | ADAPT-P7 | Adopt as send-window/compliance rules in Dyafa email broadcasts and any SMS/WhatsApp campaigns (P4/P7) |
| 82 | SMS providers Taqnyat/Msegat/OurSMS/Twilio/Rasil; WhatsApp Meta Cloud/Taqnyat/Twilio/360dialog/MSG91; email SMTP/Mailgun/SendGrid/SES/Postmark/Brevo | L17036-17038 | RESEARCH | Candidate provider list for the Dyafa Integration Hub (P2); each optional (D9) |
| 83 | Module 15 Events & Banquets (venues, layouts, BEO, option expiry) | L17058-17096 | SEPARATE | fandaqah-core |
| 84 | Module 16 HRM (Saudization, ZKTeco BioTime, Labour Law leave, Art. 107 overtime, GOSI, WPS file) | L17100-17148 | SEPARATE | fandaqah-core (D3: HR) |
| 85 | Module 17 Reports Plus: hotel reports (165 reports, KPI engine, Opera-style PDF) | L17152-17185 | SEPARATE | fandaqah-core |
| 86 | Module 18 Reports Plus: group & module reports (154 reports, USALI TrevPAR/MPI/ARI/RGI, pace heatmap) | L17189-17214 | SEPARATE | fandaqah-core |
| 87 | Module 19 Owner App (20 screens, read-only except purchase approvals, Android/iOS) | L17218-17264 | SEPARATE | fandaqah-core mobile app |
| 88 | Module 20 Fandaqah Academy (122 videos, live demo with lead capture, demo AI) | L17268-17305 | SEPARATE | fandaqah-core; demo-lead capture could feed Dyafa leads by API (P3) |
| 89 | Module 21 Fandi guided tours, user guide, Fandi AI (explains only, never acts; 10-turn memory; daily limits; prompt-injection guard) | L17309-17341 | SEPARATE | fandaqah-core; the "explain-only, daily limits, injection guard" rules are a good pattern for the Dyafa AI Operator (P8) |
| 90 | Module 22 Business Date & Timestamps (business_date on 62 record types) | L17345-17367 | SEPARATE | fandaqah-core |
| 91 | Module 23 Other PMS enhancements (AlinmaPay/Apple Pay, contracts, SCTH sync of every source, ZATCA Phase 2 fields, Questo, 1-week sessions) | L17371-17389 | SEPARATE | fandaqah-core |
| 92 | "AlinmaPay for Dyafa bookings" / "Dyafa totals (amount before tax)" / SCTH sync including Dyafa | L17380-17383 | OPEN | Is Fandaqah's "Dyafa" booking channel the same brand as this project? If so, Dyafa needs a booking-push API to fandaqah-core; if not, rename to avoid confusion |
| 93 | Module 24 HyperPay (Mada/Visa/MC/Apple Pay, payment links by SMS/WhatsApp/email, server-side validation, settlement options, strict CSP) | L17393-17427 | SEPARATE | fandaqah-core |
| 94 | Module 25 Tabby BNPL | L17431-17466 | SEPARATE | fandaqah-core |
| 95 | Module 26 Tamara BNPL | L17469-17503 | SEPARATE | fandaqah-core |
| 96 | Part 3 integration matrix (~80 from→to flows) | L17506-17654 | SEPARATE | fandaqah-core; the only Dyafa ↔ Fandaqah flows should be lead/guest/booking APIs (D3) |
| 97 | OWNER REQUEST: "laravel code upgrade … no skip any feature" for Fandaqah | L16434 | SEPARATE | Build in the fandaqah-core repo, not in kode/ |
| 98 | Spec internal inconsistencies (23 vs 26 modules; 75 vs 43+2+1 permissions; "Reports (28)" lists 18; "Group Reports (5)" lists 4; Shomoo custom min unspecified) | L16443-17202 | RESEARCH | For the fandaqah-core owner; see Contradictions |

### Fandaqah PMS master prompt, Parts 3-8 (tail) — L17630-18095

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 99 | Integration matrix tail (Reports Plus, Owner App, Academy, Fandi, Business Date, HyperPay/Tabby/Tamara flows) | L17630-17653 | SEPARATE | fandaqah-core |
| 100 | Part 4 DB schema: core tables (hotels, users, roles JSONB, units, reservations, guests, folios, CoA, posting_queue, tax_codes) + per-module table families (hk_, mnt_, inv_, pur_, pos_, crm_, ev_, hr_, fandi_, academy_, payments) | L17655-17724 | SEPARATE | fandaqah-core (PostgreSQL) |
| 101 | Part 5 permission model: 411 permissions, 319 per-report, typed confirmation, separation of duties | L17727-17766 | SEPARATE | fandaqah-core; typed-confirmation for destructive actions is a pattern worth reusing in Dyafa RBAC (P1) |
| 102 | Audit-trail fields (user, hotel, action, entity, before/after JSON, reason, IP) | L17770-17779 | ADAPT-P1 | Dyafa audit log for admin actions uses the same field set (scoped per workspace) |
| 103 | Part 6 deployment: Cloudflare, Kong, Kubernetes, Next.js/Node, RabbitMQ, PostgreSQL 16, S3 | L17783-17841 | SEPARATE | fandaqah-core infra; not applicable to Dyafa on alwaysdata (D6) |
| 104 | Background workers (1-min posting queue, BioTime, campaign dispatcher, payment retry; 5-min channel push; 30-min SCTH safety net) | L17845-17867 | SEPARATE | fandaqah-core |
| 105 | Environments: dev mock gateways / staging sandboxes / production | L17871-17875 | SEPARATE | fandaqah-core; Dyafa must not use mock gateways in production (D5) |
| 106 | 23 per-hotel feature flags, all Off by default | L17881-17905 | ADAPT-P1 | Dyafa's config-driven sidebar (D8) + "every integration optional" (D9) follow the same Off-by-default pattern |
| 107 | Part 7 implementation checklist, 10 phases / 18 weeks | L17909-17998 | SEPARATE | fandaqah-core |
| 108 | Part 8 KPIs (26/26 modules, 99.9% uptime, P95 <500 ms, etc.) | L18002-18022 | SEPARATE | fandaqah-core |
| 109 | Final checklist + "100% complete, production-ready" claim | L18026-18095 | SEPARATE | fandaqah-core; the claim conflicts with the owner's own "no false 100%" rule (L18140) |

### Dyafa / SM Marketing OS owner directive "Execute the complete prompt.txt" — L18097-18146

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 110 | Execute all of prompt.txt; "do not ask me to select pending tasks" | L18098 | CORE-P0 | Governing instruction; the master docs are the execution plan |
| 111 | Project isolation: only `…\Social-Media-Marketing\` and sm-marketing.alwaysdata.net; never touch fandaqah-core or other client projects (frontend, backend, DB, config, integrations, deploy) | L18100-18110, L18130, L18142 | CORE-P0 | Binding rule; matches D3 |
| 112 | Req 1: read the full current prompt.txt and audit every requirement against the real codebase | L18114 | CORE-P0 | This coverage register is the evidence |
| 113 | Req 2: keep completed/committed/tested work; fix regressions, don't rebuild | L18115 | CORE-P0 | P0 stabilise |
| 114 | Pending 1: weekly saved People Finder searches + automatic Job Changes tracking | L18117 | CORE-P3 | Lead engine; scheduled cron re-runs saved searches; People Finder (OSM) and Job Changes already exist |
| 115 | Pending 2: one-click work-email lookup via configured providers | L18118 | CORE-P3 | Lead engine; provider is optional and licensed (Hunter/Apollo-class API), "Not configured" state (D9). Provider choice is OPEN (row 129) |
| 116 | Pending 3: People Finder pagination beyond 10 results | L18119 | CORE-P3 | Lead engine; uses the API's paging, no scraping |
| 117 | Pending 4: daily competitor keyword rank tracking + history charts + top-3 alerts | L18120 | CORE-P4 | Rank tracker in P4 via a licensed SERP/rank API (D4: no SERP scraping); shares data with the P6 SEO toolbox |
| 118 | Pending 5: lead events, live lead counter, top-bar "Create" dropdown | L18121 | CORE-P3 | Lead engine (events + counter); the Create dropdown belongs to the P1 shell |
| 119 | Pending 6: HubSpot and Zoho CRM export | L18122 | CORE-P2 | Integration Hub connectors (OAuth, optional) |
| 120 | Pending 7: WhatsApp shared inbox with full lead tracking | L18123 | CORE-P4 | WhatsApp Cloud API inbox (official API only) |
| 121 | "All seven, not just the recommended two" | L18116 | CORE-P0 | Scope rule; all 7 are mapped to phases above |
| 122 | Req 4: finish all other unfinished in-scope work (backend, UI, APIs, migrations, queues, cron, permissions, notifications, config, tests) | L18124 | CORE-P0 | Tracked per phase |
| 123 | Req 5: follow existing architecture + DECISIONS.md; no Laravel/Livewire/Filament/frontend-stack rewrite | L18125 | CORE-P0 | Same as D1 |
| 124 | Req 6: no mock production data, fake contacts, fabricated rankings, dead buttons, placeholder integrations, misleading completion claims | L18126 | CORE-P0 | Same as D5 |
| 125 | Req 7-9: responsive, secure, accessible, integrated with admin; test every route/form/API/job/migration/export/webhook; run the full test suite | L18127-18129 | CORE-P0 | Definition of done for every phase |
| 126 | Req 10 + deploy rules: keep data and credentials; verify git, migrations, .env, queue, scheduler, n8n, health; no deploy or credential rotation without authorization; name exact external blockers | L18130-18134 | CORE-P0 | Deployment checklist (alwaysdata, cron queue) |
| 127 | Final delivery: item-by-item report (files, commits, migrations, tests, deploy verification, blocked items); no "100%" unless verified | L18138-18140 | CORE-P0 | Reporting rule |
| 128 | Owner request: extra roles "receptionist, housekeeping, hotel managers etc."; write enhance.md / remaining.md / notstart.md; "think and act like CMO" | L18146 | OPEN | Are these Dyafa marketing roles for hotel staff (e.g. receptionist captures leads, GM sees reports) or PMS roles (D3, fandaqah-core)? Proposed: Dyafa P1 RBAC gets marketing-scoped hotel roles only |
| 129 | Which work-email lookup provider(s) | L18118 | OPEN | Owner to choose (Hunter, Apollo, Snov, etc.) and supply keys |

### Spyglass × BigSpy blueprint — second copy — L18149-18392

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 130 | Repeat of the M1-M28 blueprint, same audit, stack, legal notes (adds: DDL/OpenAPI offer L18392) | L18149-18392 | RESEARCH | Same dispositions as rows 26-63; no new features |

### Lovable clone — build sheet + 136-connector catalog — L18394-18810

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 131 | 3 connection types (app+chat shared, chat/MCP personal, app-user per-user OAuth) + custom connector/MCP/any API | L18405-18414 | ADAPT-P2 | Integration Hub models: workspace-level connection vs per-user OAuth connection |
| 132 | Connector gateway: injects credentials, refreshes tokens, returns credential_refresh_token_expired | L18412-18414, L18495-18510 | ADAPT-P2 | Integration Hub token-refresh service + "Reconnect" status (D9) |
| 133 | Approval cards (allow once / always / skip) before an agent uses a connector | L18500-18505 | ADAPT-P8 | AI Operator confirmation step before any write action |
| 134 | Static egress IPs for connectors | L18505 | RESEARCH | Not possible on shared hosting; note for allow-listing APIs |
| 135 | 20 prebuilt chat/MCP connectors (Amplitude, Atlassian, Canva, n8n, Notion, PostHog, Sentry, Supermetrics…; only 19 named) | L18419 | RESEARCH | Candidate list; only n8n is already in Dyafa |
| 136 | App-user connectors (Google Workspace, Microsoft 365, GitHub, Slack, Salesforce, HubSpot, Snowflake, Workday…) | L18424-18428 | RESEARCH | Candidates for P2; Google (GSC, GA4, GBP, Sheets) and HubSpot/Zoho are the relevant ones |
| 137 | App+chat connectors (Stripe, Shopify, Twilio, SendGrid, Resend, Firecrawl, Airtable…) | L18435 | RESEARCH | Firecrawl is a scraper (D4 if used on social/search sites) |
| 138 | "400+ connectors via n8n and MCP" | L18437 | ADAPT-P2 | Dyafa's n8n integration is the long-tail connector path; do not build 400 native connectors |
| 139 | Builder core (Plan/Build/Chat modes, /goal, subagents, visual edits, version history, code mode, remix, imports from Replit/Bolt/v0) | L18447-18452 | REJECT-D1 | An AI app builder is not Dyafa; the P5 Website module stays template-based |
| 140 | Lovable Cloud (Postgres+RLS, Auth incl. SAML/OIDC, Storage, Edge Functions, Realtime) | L18455 | REJECT-D6 | Not available on alwaysdata; Dyafa uses MySQL + Laravel auth |
| 141 | Publish & platform (*.lovable.app hosting, custom domains, error_class taxonomy, REST API, MCP server, Slack/Telegram bots, SSO/SCIM, SOC 2) | L18458 | ADAPT-P5 | Custom domains for Dyafa landing pages/websites (P5); error_class taxonomy is useful for integration errors (P2); REST/MCP → P8 |
| 142 | AI routing with cost/latency scoring and fallback on 429/5xx | L18530-18540 | CORE-P5 | AI router (P5) |
| 143 | docker-compose self-host acceptance | L18557 | REJECT-D6 | No Docker on alwaysdata |
| 144 | $0 architecture (React/Vite, Supabase, Groq+Gemini+OpenRouter :free, pgvector, Typesense, Hono) | L18563-18573 | REJECT-D1 | Only the free-LLM provider list is reusable (row 146) |
| 145 | 136-connector catalog in 8 categories (A docs 33, B pipelines 16, C billing 15, D agents/scrapers 13, E warehouses 28, F messaging 14, G location 5, H storage/observability 12) | L18582-18642 | RESEARCH | Shortlist for Dyafa P2: Google Ads, GA4, GSC, GBP, HubSpot, Zoho CRM, Pipedrive, Apollo, Semrush, WhatsApp Business, LinkedIn, TikTok, X, Brevo, Mailgun, Resend, Twilio, Telegram, Google Maps, n8n |
| 146 | Free/cheap LLM list (Gemini, Groq, OpenRouter :free, NVIDIA NIM, Cloudflare Workers AI, Chinese pools, freellmapi.co) + paid per-1M prices + image models | L18464-18489 | RESEARCH | Input to the P5 AI router provider list; each provider optional (D9) |
| 147 | Built-in capabilities: site analytics (visitors, bounce, sources, devices), security checker, PII scan, Lighthouse, SEO/AEO auto metadata | L18650-18660 | ADAPT-P5 | Website module: auto meta + basic analytics; Lighthouse/SEO checks go to P6 site audit |
| 148 | Clone prompt #2 screens (Landing, Pricing, Dashboard, Editor, Publish, /connect, Marketplace, Settings, API docs, MCP, OAuth callbacks) | L18678-18794 | ADAPT-P2 | Only "/connect" (Integration Hub page) and OAuth callbacks are relevant |
| 149 | Publish with DNS verification and password protection | L18740s | ADAPT-P5 | Website/landing-page custom-domain verification |
| 150 | Webhooks; roles owner/admin/member; data models (workspaces, connections, credentials, api_keys, automations, audit_logs…) | L18760-18790 | ADAPT-P2 | Connections/credentials/api_keys tables for the Integration Hub; API keys for P8 |
| 151 | 7-phase roadmap (top-20 connectors in phase 4, ~110 more in phase 7) | L18800-18808 | RESEARCH | Dyafa builds a short connector list + n8n for the rest |

### AI Stock Trading Dashboard / AI Stock Agent (Python side project) — L18812-20605

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 152 | Implementation checklist v1.0 (paper $100k, SL 7%, daily 4%, 6 positions, Streamlit deploy, safety S1-S6) — duplicated | L18812-19047 | SEPARATE | trading tool |
| 153 | v1 files (requirements, config.json, .gitignore, structure, features recap) | L19051-19185 | SEPARATE | trading tool |
| 154 | Streamlit app.py continued (candlestick + SMA, sidebar scan, portfolio, signals, manual trades, journal) + README | L19187-19569 | SEPARATE | trading tool |
| 155 | v2.0 "Professional" (yfinance, pandas-ta, textblob, config with risk 1.5%, telegram/email/alpaca blocks, dark CSS, signal scoring) | L19571-20015 | SEPARATE | trading tool |
| 156 | "Complete AI Trading System" system prompt + Version A (no API, PRAW Reddit) + Version B (Alpaca) + mobile app picks | L20017-20075 | SEPARATE | trading tool |
| 157 | "Full AI Stock Agent" master prompt (12 hard rules, 9 BUY / 7 SELL rules, JSON schema, human_review_required) | L20077-20184 | SEPARATE | trading tool |
| 158 | API route map (yfinance, Reddit RSS, Google News, SEC EDGAR, GDELT, Telegram; brokers Alpaca/IBKR/TradeStation/Robinhood/Webull/moomoo) | L20184-20210 | SEPARATE | trading tool; Google News "site:quora.com" scraping would be D4 if ever moved into Dyafa |
| 159 | stock_agent.py (config, technicals, RSS news, build_signal …) | L20216-20605 | SEPARATE | trading tool |
| 160 | Trading code defects (placeholder social sentiment, qty 999999 close, no holiday calendar, "ET" label on local time, broken markdown URLs/GDELT branch) | L19237-20539 | RESEARCH | For the trading tool owner only |
| 161 | Trading risk numbers conflict across versions (SL 7% vs 2.5%; daily 4/3/2.5%; position 8/10/5%; cash $100k/$25k/$10k) | L19070-20035 | RESEARCH | For the trading tool; see Contradictions |

### AI Stock Agent `stock_agent.py` (tail) + owner request to add "AI trading" sidebar — L20570-21112

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 162 | stock_agent.py tail: build_signal, analyze_all, state/journal, Telegram/email notify, position sizing, trailing stop, Alpaca bracket orders, process_portfolio, CLI with --live --confirm-live | L20570-21063 | SEPARATE | trading tool |
| 163 | Rule: live_auto_buy only after ≥90 days or 60 paper trades; 12-item safety checklist | L21065, L21091-21104 | SEPARATE | trading tool |
| 164 | Inventory of existing trading tools (Robinhood Agents, Webull, moomoo, Alpaca, IBKR, TradeStation, TrendSpider, Trade Ideas, StockHero, Composer, AltIndex, Stocktwits, Unusual Whales/Quiver, Benzinga, Finviz, trading-mcp, Apify Reddit Scraper) | L21069-21087 | RESEARCH | trading tool reference |
| 165 | Bugs: mangled Telegram/Alpaca URLs, dead `state_positions` code, daily loss stop not enforced, `-> None` returns trade | L20634-20879 | RESEARCH | trading tool owner |
| 166 | OWNER REQUEST: "easy live streamlit.io" deploy of the trading app | L21105 | SEPARATE | trading tool (Streamlit) |
| 167 | OWNER REQUEST: add "one sidebar AI trading" to the Social-Media-Marketing (Dyafa) project; second path `usama-bot-ai-agent` | L21112 | OPEN | Proposed SEPARATE (trading tool, own repo); at most a sidebar deep link if the owner insists. Does not belong in a marketing OS |

### SEO / AEO / GEO / SXO sidebar toolbox (Elmo + OpenSEO + Surfer/Clearscope + SXO) — L21114-21424

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 168 | Elmo (elmohq/elmo) as source: brand mention/citation tracking across ChatGPT, Claude, Perplexity, Gemini, AI Overviews; share of voice; sentiment 100/50/0; query fan-out; raw answers kept | L21120-21122 | ADAPT-P6 | P6 AI Visibility tracker, using official model APIs only |
| 169 | OpenSEO "99-tool" suite as source (audits, ranks, keywords, competitors, backlinks, AI visibility, BYO keys, saved-keyword workflow) | L21123, L21260, L21303 | CORE-P6 | P6 is the OpenSEO-class toolbox; full OpenSEO breakdown in chunk 9 rows |
| 170 | Sidebar groups SEO / CONTENT / AI SEARCH / REPORTS with "New" badges; "never flat-list 20+ items" | L21131-21156 | CORE-P1 | Config-driven grouped sidebar (D8) |
| 171 | Blade snippet with hard-coded `$menu` array in sidebar.blade.php | L21158-21186 | REJECT-D8 | Menu comes from config, not hard-coded Blade (contradicts L21433) |
| 172 | AI Visibility Tracker: tables prompts / ai_responses (raw answer kept) / brand_mentions; RunPrompt job; judge LLM JSON; metrics visibility, sentiment, position, SOV | L21201-21232, L21388-21405 | CORE-P6 | P6 AI Visibility |
| 173 | AI Visibility data via "scrape (browser automation)" of chat UIs | L21212, L21424 | REJECT-D4 | Only official model APIs (OpenAI, Anthropic, Gemini, Perplexity API); no scraping of AI chat UIs or AI Overviews |
| 174 | AI Visibility sub-pages: Prompts, Runs & Responses, Share of Voice, Citations (grouped mine/competitor/social/google/institutional), Query Fan-out, Opportunities (competitor mentioned, brand not) | L21140-21150, L21398-21405 | CORE-P6 | P6 AI Visibility sub-pages |
| 175 | Prompt onboarding: enter domain → suggest prompts, tags, competitors | L21400 | CORE-P6 | P6 "Prompt research" |
| 176 | On-Page Keywords checker (title, meta, slug, H1, first 100 words, H2; density 1-2%, >3% stuffing) | L21234-21236, L21345-21349 | CORE-P6 | P6 on-page tool |
| 177 | Content Optimizer 0-100 (7 categories: keyword 15, entities 15, depth 15, structure 10, media 10, readability 10, links/EEAT 15) from top-10 SERP | L21238-21252, L21351-21356 | ADAPT-P6 | Top-10 SERP must come from a licensed SERP API (DataForSEO), not the "scraping fallback" (D4). Weights sum to 90% — fix to 100% (see Contradictions) |
| 178 | Internal Linking (crawl own sitemap, crawl_pages/crawl_links, orphans, no-outbound, broken links, suggestions CSV) | L21254-21256, L21367-21372 | CORE-P6 | P6; crawling the user's OWN site is allowed (not D4) |
| 179 | High-Traffic Keyword Suggestions via Google autocomplete `suggestqueries.google.com`, PAA, related searches | L21258-21260, L21358-21365 | ADAPT-P6 | Autocomplete/PAA scraping is D4; use DataForSEO/licensed keyword API; without a key show "Not configured" instead of estimated volumes (D5/D9) |
| 180 | Keyword library: saved_keywords + tag pivot, CSV export, language filter | L21260, L21362-21365 | CORE-P6 | P6 keyword research "saved keywords" |
| 181 | Complete SEO Audit (status codes, titles/meta, H1, canonical/robots, sitemap, schema, redirect chains, alt text, CWV via PageSpeed API) — crawl ≤100 URLs, concurrency ≤3 | L21262-21263, L21337-21343 | CORE-P6 | P6 site audit; crawl must be chunked per cron tick (~30 s limit) |
| 182 | AEO checker (FAQ/HowTo schema, 40-60-word answer blocks, PAA coverage, cited sources, author/date) | L21265-21267, L21374-21386 | CORE-P6 | P6 |
| 183 | GEO checker (entity consistency, stat blocks, quotes, original data, third-party corroboration, cross-ref AI responses) | L21268-21269, L21374-21386 | CORE-P6 | P6 |
| 184 | SXO checker (page type vs SERP consensus, <3 s load, mobile, single CTA, intent; uses GSC CTR) | L21270-21271, L21374-21386 | ADAPT-P6 | Page-type comparison needs licensed SERP data; GSC via official API |
| 185 | Audit Center: audit_runs / audit_issues (severity, metric, current/target, fix_tutorial, status) / audit_scores; 4 score cards; mark fixed → re-run; CSV | L21273-21274, L21318-21324, L21407-21410 | CORE-P6 | P6 Audit Center (shared issue table for all audits) |
| 186 | Content Briefs, Rank Tracker, Backlink Monitor sidebar entries (stubs) | L21131-21156 | CORE-P6 | P6 (rank tracker data shared with P4); backlinks via licensed API |
| 187 | Constraints: don't break auth/tests; all analysis as queued jobs (database queue); "never show a black-box number"; cache external calls ≥24 h; config/seotools.php with optional PAGESPEED_KEY / DATAFORSEO_KEY / OPENROUTER_KEY and "not configured" state; README "how each metric is computed" | L21306-21314, L21412-21421 | CORE-P6 | Adopted as P6 rules; matches D5/D9 |
| 188 | Implementation order (schema+sidebar → audit+Audit Center → on-page → optimizer → keywords → internal links → AEO/GEO/SXO → AI visibility) | L21278-21283 | CORE-P6 | P6 build order |

### Config-driven sidebar + free AI media pipeline (MoneyPrinterTurbo, Ollama, Edge TTS, Pollinations, Veida) — L21427-21568

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 189 | `config/sidebar.php` + SidebarService/MenuBuilder, permission-filtered, active_when, View Composer, collapsible icon mode, top "Create" quick-action group, optional DB `menus` table | L21433-21450, L21513-21520 | CORE-P1 | One shell + config-driven sidebar (D8); the "Create" group matches pending feature 5 (row 118) |
| 190 | Sidebar groups Create (Video, Image, Content Writer) / Analyze (Social Monitor, Analytical Reports) / Manage (Template Management, AI Content Create) | L21516-21518 | CORE-P1 | Sidebar IA input |
| 191 | Video via MoneyPrinterTurbo FastAPI sidecar (POST /api/v1/videos, GET /tasks/{id}, Docker :8080), VideoGenerationService, PollVideoTaskJob with backoff up to 10 min | L21452-21464, L21522-21528 | CORE-P8 | Off-host media worker behind HTTP contract (D10); Dyafa only calls it if configured |
| 192 | Image providers via interface: Pollinations (default, no key), Veida anonymous (fresh x-anon-id), HF Inference, Cloudflare Workers AI; ai_assets table | L21466-21474, L21529-21533 | ADAPT-P5 | P5 AI router image drivers; drop Veida "fresh anon ID per request" (evades per-IP limits — REJECT-SAFETY) |
| 193 | Content via Ollama (`halilcosdu/laravel-ollama`) with fallback to AI Studio / Mistral / OpenRouter free | L21476-21480, L21535-21538 | ADAPT-P5 | P5 AI router; Ollama only as a remote URL (cannot run on alwaysdata) |
| 194 | TTS via Edge TTS PHP packages (`bestmomo/laravel-edge-tts`, `nosun/edge-tts`) | L21482-21484, L21540-21541 | ADAPT-P8 | Voice/TTS goes to the off-host worker (D10); Edge TTS is an unofficial endpoint — OPEN licensing check |
| 195 | Security: permission on every AI action, prompt ≤2000 chars, strip control chars, never log full prompts, per-user rate limit, try/catch external HTTP | L21543-21548 | CORE-P5 | AI router rules |
| 196 | Tests: sidebar filtering by permission, Http::fake per provider, PollVideoTaskJob success/failure/timeout | L21550-21553 | CORE-P1 | Test plan items (P1 sidebar, P5/P8 providers) |
| 197 | Risk: MPT+Ollama too heavy for shared alwaysdata — needs a VPS | L21559-21564 | CORE-P8 | Confirms D10 |

### Dyafa Marketing OS upgrade blueprint (MoneyPrinterTurbo guide + FACELESS_VIDEO_SKILL.md) — L21570-21848

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 198 | Owner shared Google Drive file + Google Doc (MoneyPrinterTurbo Setup Guide PDF, FACELESS_VIDEO_SKILL.md), both behind login | L21570-21583 | OPEN | Owner to make them readable if their content must be covered |
| 199 | Claim "site is a static landing page with placeholder copy" | L21585 | RESEARCH | Wrong: the app has admin modules (e.g. /admin/linkedin-agent/outreach, L22472); see Contradictions |
| 200 | Two-tier architecture: Laravel on alwaysdata (auth, sidebar, queue, MySQL) + Pollinations API + MPT on Oracle Always-Free/VPS/Colab | L21599-21613 | CORE-P8 | Matches D10 off-host worker |
| 201 | Free tool stack: Content Writer, AI Image (Flux/GPT-Image/Kontext), AI Short Video (Seedance/Wan-Fast 5-15 s), Faceless Video Factory (MPT), Voiceover/TTS, Thumbnail/Canvas designer (HTML5 canvas + Unsplash), Scheduler (cron-job.org + Meta/Telegram) | L21621-21629 | ADAPT-P5 | Content Writer + Image in P5 AI router; Video/Faceless/Voice in P8 media worker; Thumbnail canvas in P7 YouTube growth; scheduling already EXISTS in BeePost posting core |
| 202 | Option A: AiService (text gpt-5.4-mini, image flux, video seedance), GenerateVideo job (QUEUE_CONNECTION=database), generated_assets table, Tailwind sidebar "⚡ Dyafa AI" | L21639-21713 | ADAPT-P5 | Keep the service + job + assets table; the Tailwind CDN sidebar is REJECT-D1 (use template CSS) |
| 203 | Option B: Filament admin panel for back office | L21715-21727 | REJECT-D1 | No Filament |
| 204 | MPT wiring: services.moneyprinter.base (MPT_URL), POST /faceless/generate, status polling, `<video>` preview, or Streamlit WebUI iframe "Faceless Studio"; hide menu if MPT_URL empty | L21731-21744, L21775 | CORE-P8 | Off-host worker; menu hidden when not configured (D9) |
| 205 | Free-way fixes: 30 s limit → queued jobs via cron; store remote URLs only (disk quota); keys only in .env; Cache::remember by prompt hash; fallback chain; nginx proxy for iframe; replace landing copy garbage | L21750-21757 | CORE-P0 | Hosting rules; landing copy cleanup → P5 website |
| 206 | Upgrade prompt: 100% free; generation >5 s must be a job; uploads <2 MB; incremental behind /dashboard; generated_assets enum (content/image/video/audio/thumbnail); GenerateAsset retry 3×; pint + phpstan L5; "ask before any paid dependency" | L21763-21837 | ADAPT-P5 | Adopt rules; Breeze/Jetstream auth, Livewire and Tailwind CDN parts are REJECT-D1 (auth already exists in BeePost) |
| 207 | Landing copy cleanup ("Discover the power of our secure…" placeholder text) | L21757, L21833 | CORE-P5 | Website module; D5 no placeholder claims |
| 208 | OWNER REQUEST: upgrade sidebar with more tools to generate videos, images, content "free way", take ideas from the gits, give a prompt | L21848 | CORE-P5 | P5 AI router (text/image) + P8 media worker (video/voice) |

### `dyafa-mcp` MCP "Easy Manage System" — L21850-22008

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 209 | Site described as "Dyafa Marketing OS" under the "Feedswiz" template brand (captions/images, summarise, engagement tracking, re-share, Canva/Unsplash/GIPHY) | L21850 | EXISTS | BeePost-based template features (status: deployed on sm-marketing.alwaysdata.net per history) |
| 210 | dyafa-mcp server in TypeScript/Node ≥20, stdio + Streamable HTTP, SQLite→PostgreSQL, Docker compose, OAuth 2.1+PKCE CLI | L21883-21892 | ADAPT-P8 | MCP server built in Laravel as an HTTP endpoint on the same host (no Node/Docker on alwaysdata, D6); tools call the existing Dyafa services |
| 211 | MCP tools 1-3: list_accounts, connect_channel, disconnect_channel [confirm] | L21905-21908 | CORE-P8 | MCP server tool set |
| 212 | MCP tools 4-7: compose_post, generate_variants, summarize_content, templates (create/list/render) | L21909-21913 | CORE-P8 | MCP server, uses P5 AI router |
| 213 | MCP tools 8-11: schedule_post (tz-aware), update/cancel_schedule [confirm], list_calendar, publish_now [confirm] | L21914-21918 | CORE-P8 | MCP server over the EXISTING BeePost scheduler |
| 214 | MCP tools 12-14: get_analytics, find_top_posts (7/30/90 d), reshare_post | L21919-21921 | CORE-P8 | MCP server |
| 215 | MCP tools 15-17: search_content, asset_search (Unsplash/GIPHY), create_design_draft (Canva) | L21922-21924 | CORE-P8 | MCP server; Unsplash/GIPHY/Canva connectors optional (D9) |
| 216 | MCP tools 18-20: get_pricing_plans, team_list/team_invite [confirm], audit_log | L21925-21926 | CORE-P8 | MCP server |
| 217 | Behavioural contract: {ok,id,status,next_step_hint} / {ok:false,code,message,retryable,hint}; optimistic locking; token bucket per channel; UTC+IANA; UUIDv7 | L21928-21936 | CORE-P8 | Shared contract for MCP + public REST API |
| 218 | Security: scopes read/write/dm/admin, 90-day audit CSV, PII redaction, dry_run on every mutation, confirm:true, bulk ack "BULK_DELETE_n", AES-256-GCM vault, redact Bearer tokens | L21938-21943, L22006-22008 | CORE-P8 | MCP + API security rules; also apply to the AI Operator |
| 219 | Client configs (Claude Desktop stdio, mcp-remote, `claude mcp add`, ChatGPT Streamable HTTP) + acceptance tests + example prompts | L21946-22001 | CORE-P8 | MCP docs page |

### OmniDimension (omnidim.io) deep dive + alternatives — L22011-22200

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 220 | Agent creation (prompt-to-agent, conversational builder, drag-and-drop flow editor, templates, web search) | L22023 | SEPARATE | voice-agent product |
| 221 | Voice & language (1000+ voices, 90+ languages incl. Arabic, cloning, <500 ms) | L22024 | SEPARATE | voice-agent product |
| 222 | Use-case templates (lead gen, booking, support, negotiation, collections, sales, IVR, e-commerce, receptionist, travel) | L22025 | SEPARATE | voice-agent product; lead-gen outcomes can post to Dyafa leads via API (P3) |
| 223 | Calling & telephony (24/7 inbound, bulk outbound, local numbers, BYO SIP, transfer, voicemail detection, spam filter, live monitoring) | L22026 | SEPARATE | voice-agent product |
| 224 | Messaging (WhatsApp, SMS, web chat widget, omnichannel journeys) | L22027 | ADAPT-P4 | WhatsApp official inbox (P4) covers the WhatsApp part; SMS optional; web chat widget → OPEN (row 233) |
| 225 | Knowledge & training (FAQs, documents, call recordings, persona, RAG KB) | L22028 | SEPARATE | voice-agent product; a small text KB for the P8 AI Operator is separate |
| 226 | Monitoring & analytics (dashboard, transcripts, sentiment, conversion, outcomes) | L22029 | SEPARATE | voice-agent product |
| 227 | Integrations (Salesforce, HubSpot, Zoho, Sheets, Calendar/Cal.com, Slack, Zapier/Make/n8n, REST, webhooks, Twilio/Exotel/RingCentral/Vonage) | L22030 | RESEARCH | Confirms HubSpot/Zoho/n8n choice for Dyafa P2 |
| 228 | API & embedding (REST, `@omnidim-ai/sdk`, API key, iframe embed, version history) | L22031, L22041-22079 | RESEARCH | Option to embed a third-party agent in Dyafa via iframe/deep link if owner subscribes — OPEN (row 233) |
| 229 | Pricing v1 ($0.063/min, enterprise $0.035/min) | L22035-22037 | RESEARCH | |
| 230 | Agent strategy (receptionist, sales, e-commerce, travel, WhatsApp, support; build master agent then clone) | L22083-22093 | SEPARATE | voice-agent product |
| 231 | Telephony/SMS provider list + prices (Twilio, Plivo, Telnyx, Vonage, Sinch, Bandwidth, Infobip KSA, MessageBird, Exotel, 360dialog) | L22103-22127 | RESEARCH | Provider shortlist for optional SMS in Dyafa; Infobip/Taqnyat for KSA |
| 232 | Open-source voice frameworks (LiveKit Agents, Pipecat, Dograh, FireRedChat, TEN) + WhatsApp frameworks (whatsapp-web.js, Baileys unofficial; official Meta API; n8n) | L22164-22177 | RESEARCH | Unofficial WhatsApp libs = REJECT-LEGAL (ToS, bans); only Meta Cloud API in Dyafa P4 |
| 233 | Should Dyafa embed a website chat/voice agent (OmniDimension iframe or own widget) on Dyafa landing pages? | L22031, L22079 | OPEN | Proposed: optional embed field on P5 landing pages; building our own voice agent = SEPARATE |

### "AI employees" multi-agent platform + legal cheap-comms playbook — L22203-22470 and L22478-22733

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 234 | Safety boundary: refuses login/scrape of the private admin, "free SMS/SIP hacks", number spoofing, grey routes, carrier billing bypass, unofficial WhatsApp | L22205, L22099, L22130, L22269, L22548 | REJECT-SAFETY | Adopt as a Dyafa rule (with D4) |
| 235 | OWNER REQUEST: "free sms hack and calling free sip", Twilio-like APIs, sales/receptionist/support/e-commerce/WhatsApp/travel agents, API-key + iframe integration, KB training, upgrade sidebar, reverse-engineer omnidim.io/agents | L22474 | SEPARATE | voice-agent product; the "free SMS hack" part is REJECT-SAFETY (fraud/spoofing) |
| 236 | OWNER REQUEST: list all gits, LLMs, models, websites "we need" | L22476 | RESEARCH | Answered by provider lists (rows 146, 231, 251, 268-275, 337, 493) |
| 237 | Dashboard KPIs (conversations, qualified leads, bookings, tickets, minutes, SMS spend, CSAT, cost/resolution) | L22216 | SEPARATE | voice-agent product; lead KPIs also in Dyafa P3 dashboard |
| 238 | Agents module (SDR, receptionist, support, e-commerce, WhatsApp bot, travel, billing/FAQ, appointment setter, review responder; persona, tools, escalation, hours) | L22217, L22336-22345, L22609-22618 | SEPARATE | voice-agent product; "review responder" fits Dyafa P4 intelligence only as AI-drafted replies, human-approved |
| 239 | Knowledge Base (PDF/DOCX/URLs/Notion/Drive, chunking, hybrid vector+BM25, rerank, eval sets, citations; 10-step pipeline) | L22218, L22353-22362, L22662-22671 | SEPARATE | voice-agent product |
| 240 | Campaigns/outreach (CSV import, dedupe, validation, enrichment, cadences call→SMS→WhatsApp→email, A/B, opt-out, lead scoring, booking) | L22219 | ADAPT-P7 | Dyafa: CSV import + scoring EXIST; email broadcasts P7; WhatsApp template sends P4; no calls (SEPARATE) |
| 241 | Channels (WhatsApp API, SMS, voice/SIP, IG DM, Messenger, web chat, email, Telegram, TikTok) | L22220 | ADAPT-P4 | P4 inbox: WhatsApp first; IG DM/Messenger via official Meta APIs later; voice SEPARATE |
| 242 | Voice/call center (IVR, queues, recordings, live listen/whisper/barge, click-to-call) + numbers/DID (caller-ID rotation, pooling) | L22221-22222 | SEPARATE | voice-agent product; caller-ID rotation is REJECT-SAFETY unless compliant |
| 243 | Flow builder (intent → slot → API → confirm → handoff) | L22223 | SEPARATE | voice-agent product; Dyafa uses n8n for flows |
| 244 | Integrations/API keys (scoped keys `sk_live_`/`pk_`, scopes, expiry, IP allowlist, spend caps, HMAC webhooks with replay window) | L22224, L22370-22372, L22628-22635 | CORE-P8 | Dyafa public REST API key design |
| 245 | iframe widget pattern (short-lived embed token bound to origin, sandbox, postMessage resize/handoff, CSP frame-ancestors) | L22376-22394, L22639-22656 | ADAPT-P5 | For embedding Dyafa forms/landing widgets on client sites (P5/P7 forms) |
| 246 | Prompts/skills/tools (versions, variables, MCP tools) + memory/database | L22225-22226 | ADAPT-P8 | AI Operator prompt versioning |
| 247 | Usage/billing/upgrade (metering, credits, PAYG, seats, spend caps, upgrade card) + upgrade triggers per module | L22227, L22679-22697 | OPEN | Same question as row 51: does Dyafa sell plans/credits? |
| 248 | Analytics/QA (dropout funnel, hallucination flags, attribution) + compliance module (consent, DNC, retention, PII redaction, AI disclosure) | L22228-22229, L22437-22442 | ADAPT-P3 | Consent/opt-out/DNC suppression fields on Dyafa leads; AI disclosure in WhatsApp bot replies (P4) |
| 249 | Reference architecture (API gateway, orchestrator, LLM router, MCP tool bus, RAG, channel adapters, FreeSWITCH/Asterisk/Kamailio) | L22237-22253 | SEPARATE | voice-agent product |
| 250 | Self-hosted voice (FreeSWITCH, mod_callcenter, WebRTC softphone, licensed SIP trunk, fail2ban, TLS/SRTP) | L22273-22281 | SEPARATE | voice-agent product |
| 251 | LLM router strategy + pseudocode v1/v2 (lanes groq_free, gemini_flash_free, openrouter_free, cerebras_free, cheap, mid, strong; cache 24 h; human handoff; free tiers are not SLAs, keep a paid fallback lane) | L22289-22330, L22578-22601 | CORE-P5 | P5 AI router design |
| 252 | Twilio examples (SMS curl with STOP text; TwiML Media Stream; Dial statusCallback) + webhook hygiene | L22402-22429 | RESEARCH | Reference for optional SMS (P7) |
| 253 | OmniDimension pricing v2 (Free/Starter $20/Jump Starter $60/Growth $200/Enterprise; $0.006/msg; numbers $5; concurrency $6.74; reseller $55, white-label OmniRelay $100) | L22494-22515 | RESEARCH | |
| 254 | SMS price comparison (Twilio, Plivo, Telnyx, Bandwidth) + "free SIP" meaning + free LLM tier limits table | L22535-22571 | RESEARCH | |
| 255 | MVP→scale phases, monetization levers, GTM sequence | L22448-22456, L22691-22718 | RESEARCH | voice-agent product planning |

### Retell AI reverse-engineering + "OpenVoice OS" Laravel clone + Part C setup — L22736-23304, L23456-23540

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 256 | Retell definition (telephony→STT→LLM→TTS, ~600 ms, turn-taking, 50+ languages); claim that sm-marketing is "a generic low-quality template placeholder" | L22738-22745 | RESEARCH | The claim is wrong (see Contradictions) |
| 257 | Agent types: single-prompt, conversation flow, multi-prompt, transfer, speech-to-speech, chat, GPT Live | L22750-22756, L23466-23473 | SEPARATE | voice-agent product |
| 258 | Build features: agent builder, flow canvas (DTMF/SMS nodes), voice cloning, pronunciation dictionary, dynamic variables, KB RAG, tool calling, guardrails | L22762-22770 | SEPARATE | voice-agent product |
| 259 | Test features: playground, simulation testing, regression from real calls, A/B, Conductor copilot | L22772-22777 | SEPARATE | voice-agent product |
| 260 | Deploy: numbers, BYO SIP, web voice widget, Web SDK, concurrency, outbound campaigns with voicemail drop | L22779-22784 | SEPARATE | voice-agent product |
| 261 | Monitor/QA: live listen/barge, history, AI QA (Retell Assure), post-call extraction → CRM (Salesforce, HubSpot, Dynamics, GoHighLevel, Zoho), webhooks, IVR navigation | L22786-22796 | SEPARATE | voice-agent product; post-call lead write-back to Dyafa via P8 REST API |
| 262 | Enterprise: HIPAA, SOC 2, GDPR, ISO 27001, SSO, module RBAC, PII redaction, agencies/resellers, PAYG billing | L22798-22803 | SEPARATE | voice-agent product |
| 263 | Mega-prompt v1 "OpenVoice OS": Laravel 12 + Python Pipecat/LiveKit, Reverb/Soketi WebSocket, Livewire+Tailwind, Filament v4 sidebar (PLATFORM 18 items, WORKSPACE 9, PUBLIC 6), full DB schema, modules 3.1-3.11, free stack, docker-compose deliverables | L22815-23005 | SEPARATE | voice-agent product; conflicts with D1/D6 if put in kode/ |
| 264 | Mega-prompt v2 fragment (Calls, Chats, QA, Conversations 360, Contacts consent/merge, post-call extraction, webhooks HMAC, MCP, agentic handoffs, billing, workspaces; data model; voice pipeline; agent features; NFRs p50<800 ms; 13 deliverables) | L23054-23248 | SEPARATE | voice-agent product |
| 265 | Part C setup (14 steps: Docker, 16 GB RAM, Ollama qwen2.5:14b, Twilio inbound webhook, whisper-local, Piper voices, Caddy TLS, Horizon) + cost reality ($0.07→$0.13/min real; self-host ≈$0; hybrid $0.02-0.06) | L23012-23053, L23250-23304 | SEPARATE | voice-agent product |
| 266 | Retell audit v3: flow JSON (nodes, edges, global nodes), LLM catalog per-minute prices, ASR per language, 8 TTS engines + prices, KB 2.0 auto-refresh 24 h, 512-token chunking, tool tiers, guardrail categories, CERT/CC VU#649739 "Excessive Agency", managed numbers $2/mo, BYO SIP, concurrency $8, Retell Dialer, post-call extraction update modes, HubSpot scope, webhooks + X-Retell-Signature, voice infra $0.055/min | L23456-23540 | SEPARATE | voice-agent product; the "Excessive Agency" guardrail note also applies to the Dyafa AI Operator (P8) |
| 267 | "Do not copy Retell's proprietary UI assets/name; reproduce features not branding"; BYOK, doesn't call Retell API | L23002, L23456 | RESEARCH | Policy note for any clone work |

### Free SIP trunk inventory (Tiers A-F, 40 items) — L23306-23439

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 268 | Tier A free DID + inbound SIP (IPKall, Callcentric, Anveo, sipgate, FreePhoneLine, FlyNumber, TollFreeForwarding) | L23325-23331 | RESEARCH | voice-agent product |
| 269 | Tier B free SIP-to-SIP (sip2sip.info, Linphone.org, iptel.org, OnSIP, sipgate) | L23341-23345 | RESEARCH | voice-agent product |
| 270 | Tier C trial/PAYG (Plivo, Twilio, Telnyx, SignalWire, Voximplant, Flowroute/Vonage/Bandwidth, Exotel/Knowlarity/Gupshup, voip.ms, VoIPBuster family) | L23355-23363 | RESEARCH | voice-agent product |
| 271 | Tier D self-hosted (FreeSWITCH, Asterisk/FreePBX, Kamailio, OpenSIPS, FusionPBX, 3CX, Issabel, Jitsi/LiveKit, Yate, sipXecs) | L23375-23384 | RESEARCH | voice-agent product |
| 272 | Tier E softphones/test tools (Linphone, MicroSIP, 3CX, Bria, Zoiper…, SIPp, pyVoIP, SIPStress) | L23394-23402 | RESEARCH | voice-agent product |
| 273 | Tier F AI voice stack (LiveKit/Pipecat, Whisper.cpp/faster-whisper/Vosk, Piper/Coqui/espeak, Ollama/LM Studio/vLLM, Silero, Twilio Media Streams) | L23408-23417 | RESEARCH | voice-agent product |
| 274 | "No provider gives unlimited, free, both-way PSTN" | L23317 | RESEARCH | Answers the owner's "free SIP" request |
| 275 | Laravel plug-in plan: sip_trunks.provider + free_tier, seed order mock→sip2sip→ipkall→voip.ms→plivo/twilio→telnyx/signalwire, "Free options" tab | L23435-23439 | SEPARATE | voice-agent product |

### Owner's open-source idea list — L23440-23453

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 276 | OpenWhispr (dictation / voice-to-text) | L23441 | ADAPT-P8 | Optional voice-to-text input for the AI Operator via the off-host worker (D10) |
| 277 | Open Generative AI (anil-matcha, image & video generation) | L23442 | ADAPT-P8 | Media worker reference (D10) |
| 278 | Voice Studio (debpalash, local voice cloning/TTS/dubbing) | L23443 | ADAPT-P8 | Media worker reference; voice cloning only with consent (REJECT-SAFETY otherwise) |
| 279 | AppFlowy (workspace/docs/projects) | L23444 | REJECT-D1 | Not a marketing OS feature; no Notion-clone |
| 280 | Formbricks (open-source form & survey builder) | L23445 | CORE-P7 | P7 forms builder (detailed in chunk 9 matrix) |
| 281 | Cal.diy (self-hosted Cal.com) | L23446 | ADAPT-P7 | Booking link/embed on landing pages (Cal.com API/embed, optional); not self-hosted on alwaysdata |
| 282 | OpenSEO (openseo.so, SEO & AI search tools + MCP) | L23446 | CORE-P6 | P6 toolbox (chunk 9 has the full breakdown) |
| 283 | ComfyUI (node-based AI workflows) | L23447 | ADAPT-P8 | Possible backend of the off-host media worker; never on alwaysdata |
| 284 | Coolify (self-hosted PaaS) | L23448 | RESEARCH | Option for hosting the off-host worker on a VPS |
| 285 | Chatwoot (support / live chat) | L23449 | ADAPT-P4 | Reference for the P4 shared inbox UX (assignment, labels, canned replies); not embedded |
| 286 | ScrapeGraphAI (AI scraper) | L23450 | REJECT-D4 | Scraping |
| 287 | Agent-Reach (read/search Twitter, Reddit, YouTube, GitHub, Bilibili, XiaoHongShu with "zero API fees") | L23451 | REJECT-D4 | Social-site scraping without official APIs |
| 288 | Scrapling (scraping framework) | L23452 | REJECT-D4 | Scraping |
| 289 | OWNER REQUEST with the list: "do something amazing … deploy fully 100% finish every thing" | L23453 | CORE-P0 | Governed by the "no false 100%" rule (row 127) |

### Existing Dyafa evidence in this slice

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 290 | Live admin route `/admin/linkedin-agent/outreach` (LinkedIn agent outreach page) | L22472 | EXISTS | Deployed on sm-marketing.alwaysdata.net. LinkedIn automation must stay on official API/manual assist (D4) — OPEN: confirm what this page does (automated LinkedIn actions would violate D4) |
| 291 | Claimed existing modules: AI Content Create endpoint, Social Monitor, Analytical Reports, Template Management | L21427-21431, L21516 | EXISTS | BeePost template modules (deployed); to be mapped into the P1 sidebar |

### Retell AI — audit doc 1 tail + "Master Clone Specification" (Node/Go) — L23510-24347

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 292 | Tool tiers (integration tool, custom function, code tool) with workspace-scoped OAuth | L23511-23519 | SEPARATE | voice-agent product; "one OAuth connection per workspace serves all features" also suits the Dyafa P2 Integration Hub |
| 293 | Guardrails (input jailbreak topic, 7 output categories, placeholder replacement) + CERT/CC VU#649739 "Excessive Agency" | L23521-23523, L24102-24114 | ADAPT-P8 | AI Operator input/output guardrails + least-privilege tool list |
| 294 | Telephony ($2 numbers, BYO SIP, local presence, caller-ID rotation, concurrency $8) | L23525-23527 | SEPARATE | voice-agent product |
| 295 | Retell Dialer (calls+SMS, retries, DNC, tag auto-enrolment, outcome write-back e.g. lead_status=qualified, CPS caps) | L23529-23531, L24118-24130 | SEPARATE | voice-agent product; outcome write-back to Dyafa lead status via P8 REST API |
| 296 | Post-call extraction + CRM sync (Overwrite / Fill if empty / Merge; 4 flows; HubSpot scope fails silently) | L23533-23537, L24134-24153 | ADAPT-P2 | Dyafa HubSpot/Zoho export (row 119) should offer the same 3 update modes and "fail loudly" on a missing scope (L24312) |
| 297 | Webhooks with signed header, HMAC(t.body), 5-min replay window, retry 1m/5m/15m/1h/6h | L23539-23541, L24157-24178 | CORE-P8 | Dyafa outbound webhook signing + retry schedule (cron-driven) |
| 298 | Pricing table (voice infra $0.055, TTS, LLM, telephony, KB $8, burst, 4,000-token surcharge, silence billed) | L23543-23557, L24182-24207 | RESEARCH | |
| 299 | Stack/SDK (React+TS, GCP+AWS, retell-sdk, OpenAPI, rate-limit headers, 34 subprocessors) + security posture (SOC 2, ISO, HIPAA, no PCI; Postman audit 0/25) | L23559-23567 | RESEARCH | |
| 300 | Clone sidebar: Overview, Agents (wizard, flows, chat, duplex), Knowledge (KBs, chunk inspector, RAG settings), Tools & Integrations, Telephony, Outbound, Analytics & QA, Webhooks, Guardrails, Voices, Settings (roles owner/admin/developer/viewer, API keys, SSO, IP allowlist) | L23590-23645 | SEPARATE | voice-agent product |
| 301 | Clone DB schema PostgreSQL (workspaces, agents, conversation_flows, knowledge_*, tools, calls with cost_breakdown/latency_trace, campaigns, crm_connections, contacts, webhook_endpoints/deliveries) | L23649-23842 | SEPARATE | voice-agent product |
| 302 | Clone REST + WebSocket API (agents, flow validate, calls, chat, KB, tools, campaigns, webhooks; WSS /ws/call, /ws/llm) | L23846-23928 | SEPARATE | voice-agent product |
| 303 | Flow JSON schema + validation (reachability, global nodes, safe equation parser, never eval) | L23932-23990 | SEPARATE | voice-agent product; "never eval" applies to the Dyafa lead-scoring rules (Module C) too |
| 304 | Runtime (stateless orchestrator, Redis, ASR/LLM/TTS routers with failover, 3 s LLM parallel fallback) + provider adapters | L23994-24087 | SEPARATE | voice-agent product |
| 305 | KB/RAG (512-token chunks, 10-15% overlap, hybrid BM25+vector, auto-refresh with content-hash diff, chunk inspector) | L24091-24098 | SEPARATE | voice-agent product |
| 306 | UI: dashboard gauge, agent builder tabs, flow canvas, call detail with latency waterfall, campaign builder, guardrails console | L24211-24219 | SEPARATE | voice-agent product |
| 307 | Recommended stack (LiveKit/FreeSWITCH, Node/Go, Postgres+pgvector, Redis, BullMQ, React Flow, Keycloak) + setup (docker compose, whsec_, HubSpot scopes) + tiers (MVP 6-10 wk … Enterprise) + OSS starts (Dograh, openring, mudabbir/xerk) | L24225-24345 | SEPARATE | voice-agent product |

### Retell AI — "Deep Audit & Reverse-Engineering Report" (doc 2) — L24350-24591

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 308 | Agent types incl. Custom LLM and GPT Live; response_engine retell-llm/custom-llm | L24362-24377 | SEPARATE | voice-agent product |
| 309 | LLM per-minute catalog, chat per-message prices, speech-to-speech prices, 22 platform voices + ElevenLabs tiers | L24381-24447 | RESEARCH | Model names (GPT 6.x, Claude 5.5, Tell 1) are unverified |
| 310 | Feature inventory: LLM options, dynamic vars, call screening, voice_prompt 15k tokens, tools (end call, transfer, warm transfer, DTMF, agent swap, SMS), KB limits (500 URLs/50 texts/25 files, 30-day quotas, 24 h refresh), post-call fields, channels, telephony billing, live monitoring, 10 dashboards, AI QA, retention 1 day-2 years | L24451-24515 | SEPARATE | voice-agent product |
| 311 | Developer platform (TS/Python/Web SDK, webhooks incl. transfer_*, chat_*, 10 s timeout, ≤3 retries, IP allowlist, MCP server 40+ tools, reCAPTCHA v3 public keys) | L24519-24530 | RESEARCH | MCP-with-many-tools pattern is input for P8 MCP server |
| 312 | Integrations (TTS vendors, LLMs, Drive/OneDrive/Notion, HubSpot/Pipedrive/Zendesk/Salesforce, Twilio, Zapier, Vanta) + compliance (HIPAA, SOC 2, ZDR, PII scrubbing tiers) + observed stack + plans/add-ons + gaps | L24534-24585 | RESEARCH | |

### Retell → Laravel "OpenVoice OS" mega-prompt (doc 3) — L24593-24910

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 313 | Third copy of the OpenVoice OS mega-prompt (Part A audit, Laravel 12 + Python voice service, Filament v4 sidebar PLATFORM/WORKSPACE/PUBLIC, tables, modules 3.1-3.11, free stack, deliverables, quality bar, Part C cost reality and setup) | L24593-24910 | SEPARATE | voice-agent product (same as rows 263-265); Livewire/Filament/Reverb/Docker conflict with D1/D6 for kode/ |
| 314 | Claim that sm-marketing.alwaysdata.net is "a generic low-quality marketing template placeholder (credit-card/social-post boilerplate, no real product)" | L24595 | RESEARCH | Third-party AI opinion; contradicted by real admin modules (rows 290-291) |
| 315 | OWNER REQUEST: "update sidebar features no skip any; deeply audit; generate test cases and use cases for every button, function, CRUD, configuration and integration; full report" | L24911-24912 | CORE-P0 | Test-case/use-case catalogue per module is a deliverable of every phase (P0 starts with existing modules) |

### OmniDimension — versions 1-3 repeated — L24914-25628

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 316 | Repeat of OmniDimension v1 feature table, pricing, SDK/iframe/webhook samples (+96655 number), agent strategy, telephony/SMS/LLM/OSS lists | L24914-25106 | SEPARATE | Same as rows 220-233 |
| 317 | Repeat of v2 plans/add-ons, sidebar checklist, SMS 2026 table, "free SIP" explained, LLM router, 8 agent templates, API key + iframe, KB 10-step pipeline, upgrade sidebar, monetisation, GTM, roadmap | L25109-25358 | SEPARATE | Same as rows 234-255; P5 AI router and P8 API key rows already capture the reusable parts |
| 318 | v3 notice "omnidim.io/agents did not return readable content; mapped from comparables (Omnichat, IntellAgents, Alibaba console)" | L25365 | RESEARCH | See Contradictions (feature list was inferred, not fetched) |
| 319 | v3 additions: Memory/Database module (session + long-term customer memory), omni:checkout postMessage, consent banner, CSP/X-Frame-Options for white-label | L25373-25551 | SEPARATE | voice-agent product |
| 320 | Twilio webhook hygiene: verify signature, timestamp, dedupe MessageSid/CallSid, queue, one central opt-out table | L25555-25588 | ADAPT-P4 | Apply to WhatsApp Cloud API webhooks (dedupe by message id, central opt-out table shared with P7 email) |
| 321 | Compliance rules: consent record (source, timestamp, language, campaign), STOP/HELP, DNC, verified sender, approved WhatsApp templates, AI disclosure, retention/deletion, no fake scarcity, no scraping private communities | L25592-25599 | ADAPT-P3 | Consent fields on leads (P3), opt-out table (P4/P7), "no fake scarcity" in landing pages (D5) |
| 322 | OWNER REQUEST (repeat) behind OmniDimension answers: free SMS hack, free SIP, agents, API-key + iframe, KB, upgrade sidebar | L25628 | SEPARATE | Same as row 235; "free SMS hack" REJECT-SAFETY |

### SpurNow / Spur (spurnow.com) conversational commerce — v1 L25632-25958, v2 L25960-26278

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 323 | Shared inbox for WhatsApp, Instagram DM, Messenger, live chat, email; assignment AI/human, internal notes, comments, takeover, first-response time | L25638-25660, L25974-25976 | ADAPT-P4 | P4 WhatsApp shared inbox (pending feature 7); IG/Messenger later via official Meta APIs; live chat OPEN |
| 324 | WhatsApp Business API features: template broadcasts, catalogs, in-chat payments, WhatsApp Flows forms, WhatsApp Calling | L25642-25646 | ADAPT-P4 | Templates + broadcasts in P4/P7; catalogs/payments/calling are e-commerce/voice → not for a hotel marketing OS (RESEARCH) |
| 325 | Instagram auto-DM on comments/keywords/story mentions/live comments; Click-to-Instagram-Direct ads | L25648-25650 | ADAPT-P4 | Only via Instagram Graph API messaging permissions after Meta review; optional |
| 326 | AI agent trained on site/FAQ/catalog; 100+ languages; AI answers are drafts reviewed by a human | L25652-25656, L25977 | ADAPT-P4 | WhatsApp inbox "AI draft reply" via P5 AI router, human approves before send |
| 327 | 7 Shopify actions (order lookup, product search, details, inventory, collections, customer history, checkout link) | L25654 | REJECT-D3 | E-commerce/PMS-type transactional data; for hotels, booking lookups belong to fandaqah-core via API |
| 328 | AI credits (1 per reply/action; no rollover vs ~3-month carry-over) | L25653, L25978 | OPEN | Same billing/credits question as row 51 |
| 329 | Broadcasts with sent/delivered/read, revenue attribution, retry held messages; types one-off, evergreen discount, sign-up, abandoned cart, browse abandonment | L25660, L25980 | ADAPT-P7 | P7 email broadcasts + P4 WhatsApp template broadcasts with delivery stats; revenue attribution only with real booking data (D5) |
| 330 | Automation flows (welcome, price drop, back in stock, shipment, abandoned cart, COD, reviews, loyalty; delays, conditions, exits) | L25662-25666, L25979 | ADAPT-P2 | Use existing n8n automation + cron flow runner for simple lead follow-ups; no new canvas UI (D1) |
| 331 | Segments (tags, message activity, workflow state, website events, CSV cohorts) | L25981 | ADAPT-P3 | Lead segments in the lead engine |
| 332 | Ad tools (Click-to-WhatsApp ads, abandoned cart, COD confirmation) | L25982 | ADAPT-P4 | Click-to-WhatsApp deep links + UTM on landing pages/QR (Module C); ad buying not in scope |
| 333 | Analytics (agent analytics, first response time, AI resolution rate, revenue) | L25983 | ADAPT-P4 | Inbox analytics (FRT, resolution) |
| 334 | Spur MCP tools (update_contact, create_campaign, run_automation, list_segments, list_campaigns; later get_shopify_order, get_product, search_products) | L25984, L26117 | ADAPT-P8 | Dyafa MCP server tools for leads/segments/campaigns (Shopify tools not applicable) |
| 335 | Pricing (AI Acquire $15, AI Start $39 / $31 or $31.20 annual, 700 credits, 2 seats, 25 flows; extra channel $15; credits $12/1,000; 14-day trial) | L25668-25673, L26006-26015 | RESEARCH | |
| 336 | Clone stack Laravel 11/12 + Livewire 3 + Reverb + Breeze/Jetstream; `namu/wirechat` chat package | L25682-25704 | REJECT-D1 | Livewire-based; the inbox is built in Blade+Alpine with polling (no Reverb daemon on alwaysdata) |
| 337 | AI packages: Cortex `manik/cortex`, `laradevsumon/laravel-ai-chatbot`, `halilcosdu/laravel-ollama`, `knackline/laravel-olm`; Ollama llama3.1 8B/3.2 3B, nomic-embed-text; roleplay models "not necessary" | L25706-25722 | RESEARCH | Candidate packages for the P5 AI router; check PHP/Laravel 10 compatibility; Ollama only remote |
| 338 | RAG on PostgreSQL + pgvector; Symfony DomCrawler ingestion | L25724-25731 | REJECT-D6 | No Postgres/pgvector on the current alwaysdata MySQL setup |
| 339 | Flow engine tables flows / flow_steps / flow_runs; broadcasts / broadcast_recipients; scheduler AdvanceFlowRuns every minute; DispatchBroadcastBatch | L25733-25743, L25887-25913 | ADAPT-P7 | Broadcast tables + cron batch dispatch for P7 email broadcasts / P4 WhatsApp templates |
| 340 | Webhooks POST /webhooks/whatsapp, /instagram, /shopify outside CSRF, signature check → DTO → ProcessIncomingMessageJob | L25876-25878 | CORE-P4 | WhatsApp webhook endpoint design (signature verify, queue job) |
| 341 | Sidebar spec: workspace switcher, Inbox (unread / AI-held badge), AI Agents, Broadcasts, Flows, Contacts, Analytics, channel status panel, Settings; collapsible, mobile drawer, live badges, sidebar search | L25760-25783 | ADAPT-P1 | Config-driven sidebar with badge counts + channel status (D8); badges via polling, not Reverb |
| 342 | Spur v2 sidebar tree (Inbox, Contacts→Segments, Campaigns→Broadcasts/Templates, Automations→Flows/Triggers/Runs, Ads & Setup, AI Studio→Agent config/Knowledge/Prompts/Draft review, Analytics, Shopify, Integrations→MCP/Webhooks/API keys, Settings→Business hours/Language/Referrals; usage meter) | L26077-26091 | ADAPT-P1 | IA reference for P1 sidebar groups (Shopify/Referrals dropped) |
| 343 | Master prompt rules: persistent left sidebar, "do not use a top nav", single LLMClient contract with routing by task, free by default, no TODO stubs, Pest tests for ledger/automation/MCP/inbox; "Do not stop early. Do not ask questions" | L26046-26144 | ADAPT-P5 | LLMClient contract = P5 AI router; left sidebar matches D8 |
| 344 | Phases 0-10 (tenancy/billing, inbox with SLA/business hours, Shopify, AI Studio with draft review queue, automation engine, campaigns, analytics, MCP JSON-RPC POST /mcp with OAuth bearer, ads, hardening GDPR export/delete, 2FA) | L26094-26125 | ADAPT-P4 | Business hours + SLA timers in the P4 inbox; GDPR export/delete for leads (P3); MCP endpoint design (P8) |
| 345 | Clone matrix P0/P1/P2 + schema (~50 tables incl. message_drafts, conversation_assignments, credit_ledger, usage_events, cod_verifications) | L26146-26186 | ADAPT-P4 | Take conversations / messages / message_drafts / conversation_assignments / notes for the inbox; skip commerce tables |
| 346 | Free model/infra table (Qwen2.5-7B, Llama 3.x, bge-reranker, faster-whisper, LibreTranslate, Llama Guard, LiteLLM, Langfuse, Meilisearch) | L26188-26205 | RESEARCH | P5 provider reference |
| 347 | Sidebar Blade with Livewire + credit meter; setup with docker compose Postgres/Redis/Meilisearch; Hetzner/Fly/Render hosts | L26207-26261 | REJECT-D6 | Docker/Postgres/Redis not on alwaysdata |
| 348 | Cost/compliance: WhatsApp is never free (Meta conversation fees in usage_events), opt-in, template approval, audit trail, AI-draft human review | L26263-26268 | ADAPT-P4 | Record Meta conversation costs per send in the P4 inbox; no "free WhatsApp" claims (D5) |
| 349 | Spur facts conflict: $31 vs $31.20 annual; credits no rollover vs 3-month carry-over | L25653-25673, L25978-26010 | RESEARCH | See Contradictions |

### open-higgsfield-ai (github.com/sunnychase/open-higgsfield-ai) — L26280-26282

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 350 | OWNER REQUEST: "add sidebar more enhance" from open-higgsfield-ai (AI image/video generation studio) | L26280-26282 | OPEN | Never answered in history (the reply that follows is about UpliftAI). Proposed: P8 off-host media worker feature (D10); owner to confirm which Higgsfield features are wanted |

### UpliftAI (upliftai.org voice; upliftai.co SEO) → "VoxLift" clone — L26283-26480 (continues in chunk 9)

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 351 | Two brands: Uplift AI SEO/Content (upliftai.co: article generation, GEO, local SEO, WordPress/Shopify, $49-99/mo) — not inventoried | L26287-26296 | ADAPT-P6 | Its SEO features overlap the P6 toolbox (AI article/GEO/local SEO); no separate inventory exists — OPEN if owner wants a content-writer clone |
| 352 | Voice Agent Builder (UI/API, outbound/web/phone), real-time assistants (WebRTC/LiveKit, TTL), configurable STT/TTS/LLM, tools via RPC/MCP | L26302-26306 | SEPARATE | voice-agent product |
| 353 | Webhooks, campaigns with business-hours scheduling, contacts import from Google Sheets/files with per-contact prompt personalisation | L26307-26310 | SEPARATE | voice-agent product |
| 354 | Dynamic configuration, public vs private assistants (widget without keys vs backend session), multi-channel web/phone, session management (room IDs, JWT) | L26311-26318 | SEPARATE | voice-agent product |
| 355 | Phrase Replacement API (brand names, transliteration) | L26315 | ADAPT-P5 | Useful AI-router post-processor for Arabic brand spellings (Dyafa/hotel names) |
| 356 | Urdu-first TTS (80+ voices, Nastaliq only) + open models (Aegis ONNX, Urdu VITS, SpeechT5, Orpheus, EveryVoice, Libra) | L26316, L26322-26329 | SEPARATE | voice-agent product; Arabic TTS for Dyafa would go to the P8 media worker |
| 357 | Providers (Soniox, Groq whisper, Cerebras free Qwen3/GPT-OSS, OpenRouter 35+ free, LiveKit) + SDKs (@upliftai/sdk-js, assistants-react, assistant-widget) + plans (Free, $5, $50, $300; 12 PKR/min) | L26322-26359 | RESEARCH | |
| 358 | Clone architecture (Laravel monolith + LiveKit PHP SDK + whisper.cpp + FastAPI TTS) + feature map (salimi-my admin template, /v1/audio/speech, laravel-ai-suite, Laravel Excel, Telescope/PostHog) | L26365-26422 | SEPARATE | voice-agent product; the admin template swap is REJECT-D1 for Dyafa |
| 359 | VoxLift code-gen prompt: Laravel 13 / PHP 8.4, Livewire 3 or Inertia+React; sidebar Dashboard/Assistants/Sessions/Campaigns/Contacts/Tools/Settings; assistant builder fields; create-session / create-public-session endpoints | L26424-26484 | SEPARATE | voice-agent product; Laravel 13/Inertia conflicts with D1 if placed in kode/ |

### VoxLift (UpliftAI Voice clone) prompt tail + setup — L26450-26690

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 360 | Assistant builder (instructions Urdu/English, greeting, TTL, room prefix, public/private, STT/TTS/LLM per assistant, tools, live updates) | L26476-26480 | SEPARATE | voice-agent product |
| 361 | Real-time sessions via LiveKit PHP SDK; create-session (JWT) / create-public-session | L26481-26485 | SEPARATE | voice-agent product |
| 362 | AI orchestration with driver interfaces and fallback chain Groq → OpenRouter → Cerebras → Ollama | L26486-26491, L26531-26535 | CORE-P5 | Same fallback-chain pattern as the P5 AI router (text only) |
| 363 | Tool registry (JSON-schema params, HTTP or internal class execution) | L26492-26495 | ADAPT-P8 | AI Operator tool registry (whitelisted internal actions only) |
| 364 | Per-assistant webhooks (call.completed, call.analyzed, tool.invoked); campaigns with time windows; contacts with CSV/Google Sheets import; phrase replacement; public widget `<voxlift-assistant>`; API mirror with Sanctum | L26496-26522 | SEPARATE | voice-agent product |
| 365 | Setup guide (Docker LiveKit, whisper.cpp, TTS server, PostgreSQL 16, Redis; AdminSeeder credentials) + enhancements table + caveats (Urdu TTS experimental, TURN server, PTA compliance, don't copy UpliftAI branding) | L26551-26690 | SEPARATE | voice-agent product |

### Uplift AI (upliftai.co) SEO + social autopilot → "UpClone" Laravel clone — L26692-27081

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 366 | Positioning: $49/mo per website, "nothing publishes until the owner approves", weekly ~2-minute review loop, agencies, managed plans, 4.7/5 claims | L26700-26709 | RESEARCH | "Approve before publish" is adopted as a P6/P7 rule (row 377) |
| 367 | AI SEO Agent: audit vs 4 competitors, ~6 questions/week, detect→draft→message→approve/edit/skip→publish, learns brand voice from edits | L26717-26724 | ADAPT-P6 | P6 "SEO agent" weekly task list with approval queue; competitors come from Competitor Watch |
| 368 | AI Blog Writer (topic from customer questions, headings, FAQ, internal links, meta, publish/draft) | L26726-26727 | ADAPT-P6 | P6 content brief + draft writer via P5 AI router; publishing to the P5 website module or WordPress |
| 369 | Autoblog (posting days, write-ahead buffer, schedule to WordPress/Shopify/Webflow/Wix/Framer) | L26728 | ADAPT-P6 | Draft-only autoblog with approval; WordPress connector optional (P2); others OPEN |
| 370 | Keyword Research Tool (volume, intent learn/compare/buy, clustering, to-do list) | L26729 | CORE-P6 | P6 keyword research (licensed data; GSC for own queries) |
| 371 | Auto Linking (internal link suggestions in plain sentences, approve, push to CMS) | L26730 | CORE-P6 | Same as row 178 |
| 372 | E-commerce/Shopify content (buying guides, product answers, category enrichment) | L26731 | REJECT-D3 | Commerce; hotels use room/offer pages in P5 instead |
| 373 | Multilingual 150+ languages | L26732 | ADAPT-P5 | AI router generates AR/EN (hotel market); more languages optional |
| 374 | Local SEO + GBP (completeness, local posts, review requests, AI review replies with negatives held, reviews→social posts, neighbourhood reach map, calls/directions metrics, multi-location) | L26734-26736 | ADAPT-P6 | P6 Local SEO via official Google Business Profile API; AI review replies human-approved |
| 375 | Backlinks module incl. "high-DR backlinks on autopilot" | L26736 | ADAPT-P6 | Backlink profile + gap via licensed API (DataForSEO/Ahrefs-class); "backlinks on autopilot" = REJECT-LEGAL (Google link-scheme policy) |
| 376 | Social: IG/FB/LinkedIn/X, 30-day plan, per-channel captions, branded images + 4-6 slide carousels, logo frequency, style references, promotions, review-to-post, approve → auto-publish | L26738-26740 | ADAPT-P5 | Posting already EXISTS (BeePost core); add AI 30-day plan + carousel generator via P5 AI router and approval toggle |
| 377 | Rule: nothing publishes without approval (global + per-module toggle); failures keep reason, retry once, then manual | L26888-26894 | CORE-P5 | Applies to AI-generated posts/content in P5-P7 |
| 378 | AI visibility (questions to answer engines, diffs over time, fixes, weekly re-check) | L26742-26744 | CORE-P6 | Same as row 172 (official APIs only) |
| 379 | Reporting (GSC 90 days, rankings vs baseline, AI mentions, leads, monthly plain-language report) | L26746-26748 | CORE-P6 | P6 reports (GSC official API) + lead counts from P3 |
| 380 | Plans/agency: multi-client, white label (logo, colours, domain), team invites, client portal | L26750-26752 | OPEN | Same billing/white-label question as row 51 |
| 381 | URL map + landing-page template (hero, how it works, before/after, included, pricing, guides, FAQ, CTA) as LandingPage + LandingSection models | L26759-26763 | ADAPT-P5 | Website/landing-page builder sections (Module C landing pages EXIST; extend sections) |
| 382 | Inferred AI stack: answer-engine checks via "provider APIs or headless scraping"; SEO data DataForSEO/Semrush/SerpApi | L26767-26781 | ADAPT-P6 | APIs only; headless scraping = REJECT-D4 |
| 383 | Integrations: WordPress plugin+key, Shopify, Webflow, Wix, Framer, custom API; GBP, GSC, IG/FB/LinkedIn/X; Stripe; Rewardful; failed jobs stay queued with reason | L26785-26791 | ADAPT-P2 | Integration Hub: WordPress, GBP, GSC first; others optional |
| 384 | Gaps to beat: BYOK/free models, transparent model + cost, export everything, white label, webhooks "destinations", show data source + freshness, Free Forever tier | L26810-26818 | ADAPT-P5 | "Show data source + freshness" on every metric (D5); BYOK in P5 router; export in all modules |
| 385 | UpClone stack (Laravel 11, Filament v3, Livewire v3, Meilisearch, Horizon, MinIO, LiteLLM, Ollama, ComfyUI) | L26824-26865 | REJECT-D1 | Filament/Livewire/Docker; reuse only the data model ideas |
| 386 | Data model (websites, business_profiles, brand_assets, keywords/clusters, contents + versions, approvals with diffs, publications with external_id, internal_links, backlinks, gbp_*, reviews, social_*, ai_queries/answers/citations, serp_snapshots, seo_audits, audit_issues, reports, landing_pages/sections) | L26844, L26896-26909 | ADAPT-P6 | P6 tables (contents/approvals/publications shared with P5) |
| 387 | Content state machine draft→in_review→approved→scheduled→publishing→published→failed(reason); idempotent publish by external ID | L26846 | CORE-P5 | Content/publication state machine |
| 388 | Cron map (crawl daily, keywords weekly, drafts nightly, publish every 5 min, GBP weekly, AI checks weekly, social hourly, metering daily, backoff + dead-letter) | L26848, L26990-26997 | ADAPT-P6 | alwaysdata cron schedule; each job chunked to fit ~30 s |
| 389 | Free LLM strategy (llm_tasks task→model map, per-workspace override, cost ceiling, fallback chain, "paused — add a key", BYOK, per-run cost preview) | L26852-26865 | CORE-P5 | P5 AI router |
| 390 | SEO volume "estimated" from GSC + Bing Webmaster + own crawler | L26860 | ADAPT-P6 | Allowed only if labelled "estimate" with source (D5) |
| 391 | App shell: workspace switcher, Add website, Cmd+K search, notifications, credits meter; sidebar of 19 entries (Overview … Settings) | L26911-26933 | ADAPT-P1 | Cmd+K search + notifications in the one shell (P1); sidebar entries mapped to P5/P6 |
| 392 | Page specs A-P (onboarding wizard with 4 competitors, AI agent inbox, approvals with send-back LLM rewrite, content editor with local SEO score, autoblog calendar, keywords, internal links, backlinks outreach list, GBP review inbox, social composer, AI visibility, SEO reports with "Fix Pack" PDF, integrations with field mapping + test send + logs, agency, billing, AI settings with test-call widget) | L26935-26976 | ADAPT-P6 | Covered by rows 367-379 + P2 integrations "test send + logs" + P5 AI settings "test call" |
| 393 | AI pipeline: JSON schema + retry, versioned prompt templates in DB with token/cost logs, brief→outline→sections→FAQ→meta chain, similarity check, factual claims flagged | L26978-26988 | CORE-P5 | AI router: versioned prompts + cost log + "flag factual claims" (D5) |
| 394 | Public API /api/v1 (websites, contents, approvals, …) + outbound webhooks content.published etc. | L26999-27003 | CORE-P8 | Public REST API |
| 395 | Security (encrypted casts, workspace scope, rate limits, CSP, GDPR export/delete, webhook signatures, per-workspace queue isolation) | L27005-27008 | CORE-P0 | Baseline security checklist |
| 396 | Deliverables incl. seeded demo (14 landing pages, 9 case studies, 20 keywords …) | L27010-27020 | REJECT-D5 | No demo/seed data in production |
| 397 | Setup (docker compose with litellm/ollama) + phased checklist with exit tests ("Free plan works with Ollama only") | L27033-27074 | REJECT-D6 | Docker; exit-test idea kept for phase gates |

### Instinct (instinct.com, Spear Street Technology) — research, two answers — L27084-27150, L27427-27590

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 398 | Product: personal AI agent over iMessage/WhatsApp/SMS/phone/email/Mac app; "no new interfaces"; Reflexion; microVM cloud browser; firewall/gatekeeper + hallucination detector; persistent memory | L27088-27110 | RESEARCH | Basis for the constrained P8 AI Operator |
| 399 | Capabilities: book flights/hotels/transport, groceries, cancel subscriptions, browser automation of no-API sites, price tracking, support mediation, decks/spreadsheets, web artifacts, proactive triggers, Trusted Person Network, Stripe Link one-time cards | L27110-27130 | REJECT-D4 | Browser automation of third-party sites and consumer purchasing are out of scope for a marketing OS; only internal Dyafa actions are allowed for the AI Operator |
| 400 | Integrations (Google Workspace, Notion, Slack, iMessage, WhatsApp, SMS, Stripe Link/Shop Pay, WHOOP, Resy, Composio); no public API (Duffel via Google Sheets workaround) | L27132-27144 | RESEARCH | |
| 401 | Business facts (invite-only, ~50% travel commission, $1B volume, 14 people; founder Noah Shinn; ~100k users; funding to $10B valuation; GMV $10B+) | L27146-27150, L27433-27450 | RESEARCH | Figures unverified |
| 402 | Interaction surfaces: own phone number/email/cloud PC, tapbacks as approvals, group chats, proactive calls only when deadline-critical, Concierge outbound calls | L27452-27470 | ADAPT-P8 | AI Operator: approvals from the admin UI (and optionally WhatsApp reply to the owner's own number); no outbound calls |
| 403 | Privacy: Google Limited Use, Connected Services ledger, Vault excluded from training, training opt-out | L27472-27480 | ADAPT-P8 | AI Operator data-flow ledger + "no training on customer data" setting |
| 404 | Trust features: virtual/limited cards, goal pursuit, HITL approvals, I2I weighted permissions with breach alerts | L27482-27495 | ADAPT-P8 | Only HITL approvals + spend caps on paid API usage; cards/I2I = SEPARATE (not marketing) |
| 405 | Failed trust events (irrevocable licence clause, Gmail summarised 3 h after disconnect, deletion refused, $200 cancellation fee) | L27496-27502 | RESEARCH | Lessons: disconnect must stop + purge; deletion must work (adopt in P2/P8) |
| 406 | Design principles: channel-zero UI, just-in-time interruptions, gradual trust escalation, inference routing, model-independent action safety | L27535-27540 | ADAPT-P8 | AI Operator: action safety enforced in code, not by the model |
| 407 | Weaknesses → differentiation: zero-retention default + cryptographic deletion, data-flow ledger, policy engine with cost ceilings, inbound content firewall, self-hosted | L27582-27590 | ADAPT-P8 | AI Operator policy engine + prompt-injection filter on inbound content |

### "Instinct Clone" (Laravel, answer 1) — L27153-27425

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 408 | Architecture: channels (Twilio WhatsApp, Telegram, IMAP/SMTP, web), orchestrator, Horizon/Redis, Postgres+pgvector memory, Docker Playwright sandbox per agent, vault | L27159-27196 | REJECT-D6 | Docker/Redis/Postgres not on alwaysdata |
| 409 | Stack: Blade + Livewire 3 + Tailwind, custom PHP ReAct agent (or phpClaw), symfony/panther / playwright-php, HashiCorp Vault, Composio, Stripe Issuing | L27200-27213 | REJECT-D1 | Livewire/Tailwind; agent loop idea kept (row 411) |
| 410 | LLM routing (Llama 70B via Groq for reasoning, 8B for subtasks, ModernBERT/Qwen 1.5B hallucination detector, DeepSeek/Qwen Coder for code) | L27219-27232 | ADAPT-P5 | P5 AI router lanes |
| 411 | AgentService ReAct loop (max iterations, guardrail inspect, tool dispatcher, memory store) + LLMService provider interface | L27290-27340 | ADAPT-P8 | AI Operator loop in PHP, run as short cron-driven steps (≤30 s each) |
| 412 | GuardrailService: payment needs approval (PendingApprovalException), faithfulness threshold (HallucinationException), RateLimiter 30/min per user+tool | L27370-27395 | CORE-P8 | AI Operator guardrails |
| 413 | AgentSidebar (Conversations, Active Tasks, Memory, Connected Apps, Safety & Approvals, Settings, Trusted Network, quick compose) | L27342-27360 | ADAPT-P8 | AI Operator entries in the config-driven sidebar (Livewire version REJECT-D1) |
| 414 | Webhooks POST /webhook/twilio, /webhook/telegram → AgentDispatchJob; IMAP via Webklex/laravel-imap | L27238-27250, L27362 | ADAPT-P8 | Only WhatsApp (P4 inbox) as an owner command channel; Telegram/IMAP optional |
| 415 | BrowserAutomationService + Docker sandbox replicas, StripeIssuingService virtual cards, AgentFederationService A2A JWT, WhoopService | L27238-27250, L27365-27368 | REJECT-D4 | Browser automation of third-party sites / payments / federation out of scope (D4, D6) |
| 416 | Design decisions: messaging-first, constrained loop for free models, retry-with-reflection, never store raw card numbers, right-to-erasure endpoint | L27397-27407 | ADAPT-P8 | Keep constrained loop + reflection retry + erasure endpoint |
| 417 | Feature → clone file map (TwilioController, BrowserService, MemoryService, HallucinationDetector, ProactiveTriggerListener…) | L27411-27423 | RESEARCH | |

### "OpenInstinct" master build prompt — 19-item sidebar + must-implement A-L — L27594-27866

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 418 | Hard constraints: Laravel 12, Postgres+pgvector+PostGIS, Livewire Volt, Filament, Reverb, Horizon, Python sidecar, multi-tenant, AES-256-GCM vault, HMAC signed tool tokens, read-only tools by default, free-first router, ≥80% coverage, 7 docs | L27607-27631 | ADAPT-P8 | Keep: read-only-by-default tools, signed short-TTL tool tokens, free-first router, encrypted vault, docs. Reject: Livewire/Filament/Reverb/Postgres (D1/D6) |
| 419 | Non-goals: no credential stuffing, CAPTCHA bypass, KYC circumvention, surveillance | L27633-27635 | REJECT-SAFETY | Adopted as hard limits for the AI Operator |
| 420 | Phase 0 entities (conversations, tasks, approvals, tool_calls, memory, vault_items, connectors, trust_*, goals, wallet_cards, spend_rules, usage_ledger) + approval policy DSL (allow/deny/confirm/confirm_if_under/allowlist/ratchet-down) | L27637-27648 | ADAPT-P8 | AI Operator tables: tasks, approvals, tool_calls, usage_ledger; policy DSL subset (allow/deny/confirm) |
| 421 | Sidebar 1 Overview (usage, spend, active tasks, trust health) | L27652 | ADAPT-P8 | AI Operator overview card on the Dyafa dashboard |
| 422 | Sidebar 2 Chat (per-channel threads, reactions as approval, voice notes, E2E passcode) | L27653 | ADAPT-P8 | AI Operator chat page in admin; voice notes via D10 worker; E2E passcode dropped |
| 423 | Sidebar 3 Agents (personality, model binding, autonomy suggest/approve/execute, boundaries) | L27654 | ADAPT-P8 | One operator profile with autonomy levels; default "suggest" |
| 424 | Sidebar 4 Tasks (list/board, resume/cancel/retry, step timeline, evidence) | L27655 | CORE-P8 | AI Operator task log with step timeline |
| 425 | Sidebar 5 Approvals (inbox, reason, budget caps) | L27656 | CORE-P8 | AI Operator approvals inbox |
| 426 | Sidebar 6 Inbox (unified triage, needs reply/action) | L27657 | ADAPT-P4 | Merged into the P4 shared inbox |
| 427 | Sidebar 7 Calendar | L27658 | ADAPT-P5 | Content calendar EXISTS in BeePost; no personal calendar agent |
| 428 | Sidebar 8 Email (agent's own address, send/as-draft rules) | L27659 | ADAPT-P7 | Email drafts via P7 broadcasts module; no autonomous agent mailbox |
| 429 | Sidebar 9 Vault (zero-knowledge, item ACL, auto-expiry, logged reads) | L27660 | ADAPT-P2 | Integration Hub encrypted credential store with read logging; never exposed to the model |
| 430 | Sidebar 10 Connected Services (disconnect = stop + purge) | L27661 | CORE-P2 | Integration Hub disconnect purges tokens and cached data |
| 431 | Sidebar 11 Memory (facts/events/entities, hybrid search, forget/edit/export) | L27662 | ADAPT-P8 | Simple operator memory (facts table, MySQL FULLTEXT) with forget/export |
| 432 | Sidebar 12 Tools & Plugins (registry, MCP client, n8n/webhook, cost tags) | L27663 | CORE-P8 | Tool registry; n8n webhook tools reuse the existing n8n integration |
| 433 | Sidebar 13 Concierge & Calls (scripts, recording consent, transcripts) | L27664 | SEPARATE | voice-agent product |
| 434 | Sidebar 14 Trusted Network (edges, weights, scopes, expiry, revoke, anomaly alerts) | L27665 | REJECT-D3 | Agent-to-agent federation is not in Dyafa scope; OPEN if owner wants hotel-to-hotel sharing later |
| 435 | Sidebar 15 Notifications (routing, quiet hours, urgent-call policy) | L27666 | ADAPT-P1 | Notification preferences + quiet hours in the shell (no calls) |
| 436 | Sidebar 16 Payments & Wallet (virtual-card policy, per-task caps, refund watch) | L27667 | REJECT-D3 | No payments by the agent; spend caps only for API cost (row 404) |
| 437 | Sidebar 17 Goals | L27668 | ADAPT-P8 | Marketing goals (e.g. leads/month) the operator tracks; read-only |
| 438 | Sidebar 18 Insights (subscriptions detection, spend leaks, duplicate charges) | L27669 | REJECT-D3 | Personal finance/accounting, not marketing |
| 439 | Sidebar 19 Settings (profile, privacy, models & budget, channels, passkeys/2FA/sessions, billing, API keys, audit log, danger zone) | L27670-27675 | ADAPT-P1 | Covered by shell settings (P1) + AI router budget (P5) + API keys (P8) |
| 440 | Admin panel (teams, users, channels inventory, provider config, policy editor, usage & cost, audit, feature flags, system health) | L27676-27680 | ADAPT-P1 | Admin shell pages; policy editor in P8 |
| 441 | Must-implement A: channel adapters (Twilio SMS, WhatsApp Cloud API, BlueBubbles iMessage, EmailEngine/IMAP-IDLE, Reverb web chat, Telegram/Slack) | L27684-27687 | ADAPT-P4 | WhatsApp Cloud API only (P4); BlueBubbles/iMessage bridges = REJECT-LEGAL (unofficial); Reverb REJECT-D6 |
| 442 | Must-implement B: voice (Twilio/Telnyx → faster-whisper → agent → Piper/Kokoro; barge-in; proactive call engine) | L27688-27690 | SEPARATE | voice-agent product |
| 443 | Must-implement C: agent loop (context → plan → policy → approval → execute → verify (screenshot/DOM diff/receipt) → summarise → notify) | L27691-27693 | CORE-P8 | AI Operator loop (verify step = re-read DB state, not screenshots) |
| 444 | Must-implement D: computer/browser use (Playwright farm, noVNC/Guacamole, per-session Docker, Vault logins, QR handshake) | L27694-27696 | REJECT-D4 | Browser automation of third-party sites; also D6/D10 |
| 445 | Must-implement E: proactive engine (weekly digest, urgent alert, quiet hours, token budget) | L27697-27699 | ADAPT-P8 | Weekly operator digest by cron + token budget |
| 446 | Must-implement F: Vault item types (password, card, note, file, cookie, recovery codes), per-team data key, autofill without exposing to model | L27700-27702 | ADAPT-P2 | Only API keys/OAuth tokens in the Integration Hub store; no cookies/passwords of third-party sites (D4) |
| 447 | Must-implement G: Trusted Network scopes + I2I envelopes (find_slot, share_file, propose_plan…) | L27703-27706 | REJECT-D3 | Out of scope (row 434) |
| 448 | Must-implement H: payments (Stripe test links, virtual card emulation = spend rule + one-time approval token, receipt capture) | L27707-27709 | REJECT-D3 | No agent payments |
| 449 | Must-implement I: memory (chunking, embeddings, recency decay, GDPR forget, export JSON/Markdown) | L27710-27712 | ADAPT-P8 | Simplified memory without vector DB (row 431) |
| 450 | Must-implement J: safety (prompt-injection firewall, PII redaction, independent approver agent, domain allowlist, immutable audit, kill switch, idempotency keys) | L27713-27715 | CORE-P8 | AI Operator safety layer (all items) |
| 451 | Must-implement K: admin/ops (Filament resources, encrypted provider creds, policy editor, spend dashboards, feature flags, self-host updater, backup verification) | L27716-27717 | ADAPT-P1 | Same features in the Blade admin shell (Filament REJECT-D1) |
| 452 | Must-implement L: legal pages (Terms, Privacy, agentic-commerce disclosure, deletion within 30 days) | L27718 | ADAPT-P5 | Terms/Privacy on the P5 website; AI disclosure text |
| 453 | Model/provider requirements (Ollama, llama.cpp, vLLM, TGI, LM Studio, OpenAI-compatible; per-task class; usage_ledger; budget circuit breaker; exact + semantic cache; BYOK page with health check + fallback order) | L27720-27727 | CORE-P5 | P5 AI router (exact cache in DB; semantic cache dropped) |
| 454 | External labour contract: browser path, concierge call script with consent, Mock Sandbox provider | L27729-27734 | ADAPT-P8 | Only a test-mode "dry run" for operator actions; no mock providers in production (D5) |
| 455 | Connector SDK (OAuth2Connector, ApiKeyConnector, IMAccessConnector, WebhookConnector <200 LoC), MCP client + server, webhooks task.*, i18n, dark mode, PWA | L27736-27742 | ADAPT-P2 | Integration Hub connector base classes (OAuth2, API key, webhook); MCP server P8 |
| 456 | Acceptance: docker compose (Reverb, Postgres, Meilisearch, MinIO, Browserless, Playwright), scenario test, 200 users p95 <900 ms | L27744-27752 | REJECT-D6 | Docker; keep an end-to-end scenario test for the operator |
| 457 | Recommended stack, repo layout, model cheat-sheet, setup guide, roadmap M0-M5, risk/compliance, sources | L27765-27866 | RESEARCH | |

### Owner travel-platform request (ktemia, Duffel, Travelpayouts) — L27870-27872

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 458 | OWNER REQUEST: travel search/compare for flights, hotels, yachts, cars, eSIM, taxi via Duffel, Travelpayouts, ktemia API, "Google no-key data"; AI travel plan; reminders by email/SMS/WhatsApp; rate-change alerts; PayPal checkout; API routes; sidebar | L27870-27872 | SEPARATE | travel product (own repo). Never answered in history. "Google no-key data" = REJECT-D4 scraping |

### Retell AI outbound calling video transcript — L27876-28031

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 459 | Batch calling (CSV with country codes, {{first_name}} variables, send now/schedule in recipient local time) | L27920-27935 | SEPARATE | voice-agent product |
| 460 | Retell does NOT support Gulf numbers (UAE, Saudi Arabia) | L27898 | RESEARCH | Important for KSA: Retell-class calling can't serve Saudi numbers directly |
| 461 | Concurrency 20 included, $8/line; CPS limits (Twilio 5, Telnyx 16); spam-likely mitigation (verified number $10/mo, branded call $0.10, daytime calling, list hygiene, iPhone screening prompt) | L27937-27960 | RESEARCH | voice-agent product |
| 462 | Google Sheets → auto-call → write result back (service account, Retell webhook, Modal hosting, dedupe, poll every 2 min) built with Claude Code | L27965-28005 | SEPARATE | voice-agent product; Google Sheets import already relates to Dyafa CSV import (EXISTS) |
| 463 | Costs (7-31 ¢/min; telephony by country) + alternatives Vapi, Bland, ElevenLabs | L28011 | RESEARCH | |
| 464 | Legal: FCC 2024 AI voice = artificial voice → prior express consent; UK disclosure; UAE strict telemarketing; "permission first, call second" | L28013-28025 | RESEARCH | Supports keeping AI calling out of Dyafa (SEPARATE) |

### Dyafa Marketing OS — "Deep Audit + Reverse Engineering of sm-marketing.alwaysdata.net" (AI calling + social SaaS clone) — L28033-28319

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 465 | Audit finding: public pages `/`, `/login`, `/register`, `/contact` live; `/about`, `/pricing`, `/services`, `/faq`, `/blog`, `/team` empty/null; dynamic sections show "No Data Found !!" | L28039, L28055-28060 | EXISTS | Deployed (BeePost/Feedswiz template front pages). P0 task: fill or hide empty public pages (D5) |
| 466 | Observed landing sections (hero slider, "300+ Our Customers", "Transforming Social With Wealth Management", "Optimization Engine Rank" ×5, Canva/Unsplash/GIPHY, Feedswiz templates, FAQ/Team/Pricing/Reviews/Blog) | L28043-28051 | REJECT-D5 | Template placeholder claims ("300+ customers", wealth-management copy) must be removed or replaced with real content in P5 |
| 467 | Proposed 19-module sidebar: Dashboard, Workspace switcher, Leads, Lists/Segments, Agents, Campaigns, Live Call, Call Logs, Recordings, Phone Numbers, Anti-Spam Shield, AI Brain, Content Studio (Feedswiz), Templates, Social Accounts, Scheduler, Automations, Integrations, Webhooks, Billing, Team & Roles, Settings, Audit Log | L28069 | ADAPT-P1 | Marketing items map to the P1 sidebar; calling items (Agents, Live Call, Call Logs, Recordings, Numbers, Anti-Spam) = SEPARATE voice-agent product |
| 468 | Multi-tenant workspaces + roles Owner/Admin/Agent; auth with 2FA-ready + API tokens | L28072-28073 | ADAPT-P1 | P1 RBAC (see the 16 role accounts, rows 603-618) |
| 469 | Dashboard Chart.js (calls/day, outcomes, connect rate, cost per contact, lead funnel) | L28074, L28167-28170 | ADAPT-P3 | Lead funnel + live lead counter in P3; call charts SEPARATE |
| 470 | Leads: CSV + Google Sheets import with column mapping, dedupe, DNC/suppression, quality score, tags, export, inline edit | L28075, L28171-28175 | EXISTS | CSV import + scoring EXIST (Module C/Prospect Intelligence); P3 adds Google Sheets import, DNC/suppression list |
| 471 | Lists/Segments with smart filters (tag, quality, last outcome) | L28176 | CORE-P3 | Lead segments |
| 472 | Agents (persona, language en/ur/hi/ar, voice, greeting, test call), Numbers (buy/verify/brand caller ID, KYC, spam-flag rotation), Live Call, Call Logs/Recordings, Anti-Spam Shield | L28076-28081, L28177-28193 | SEPARATE | voice-agent product; "spam-flag auto-rotation" of caller IDs is REJECT-SAFETY |
| 473 | Campaigns wizard (local-time quiet hours 09:00-20:00, concurrency pool, CPS ramp, 48 h duplicate guard, pause/resume) | L28077, L28180-28184 | ADAPT-P7 | Quiet hours + duplicate guard reused for email/WhatsApp campaigns; call concurrency SEPARATE |
| 474 | AI Brain (Ollama/Groq/OpenRouter/Gemini/Cloudflare, dynamic model list, prompt editor with variables, test chat, token meter) | L28082, L28194-28195 | CORE-P5 | P5 AI router settings page |
| 475 | Content Studio (Feedswiz): AI caption/image, gallery, Canva/Unsplash/GIPHY, bulk scheduler FB/IG/X/LinkedIn/TikTok/YouTube/Pinterest, approval queue, analytics | L28083, L28196-28198 | EXISTS | BeePost core posting + AI content (deployed); P5 adds approval queue + router-backed generation |
| 476 | Social Accounts (OAuth/API token, health, refresh, disconnect) | L28199 | EXISTS | BeePost social accounts; P2 adds health/refresh status |
| 477 | Automations IF trigger THEN action (new lead, call outcome, meeting booked, sheet row → webhook, email, Slack, tag, assign, SMS) | L28084, L28200-28201 | ADAPT-P2 | Simple trigger rules + n8n (EXISTS) for the rest |
| 478 | Integrations page with cards (Twilio, Telnyx, Google Sheets, Canva, Unsplash, GIPHY, Meta, Stripe, Slack, n8n/Make/Zapier, HubSpot/Salesforce/Zoho/Pipedrive/GoHighLevel) + Enable/Configure modal + test-connection | L28202-28203 | CORE-P2 | Integration Hub (each card optional, "Not configured" never 500 — D9) |
| 479 | Webhooks (outbound log + inbound receiver) | L28204 | CORE-P2 | Integration Hub webhooks log |
| 480 | Billing/Plans (free + paid, metering, Stripe/Paddle/Razorpay, invoices, downgrade guard) | L28085, L28205 | OPEN | Same as row 51 (BeePost already has plans/subscriptions — keep as-is or extend?) |
| 481 | Team (invites, permissions matrix), Settings (company profile, SMTP, encrypted API keys, consent/TCPA/GDPR text, locale/currency, danger zone), Audit Log (actor/IP/time) | L28086, L28205 | CORE-P1 | P1 shell + RBAC + audit log |
| 482 | Master prompt stack: Laravel 11 + Tailwind + Alpine + Chart.js, fixed dark slate-900 sidebar, Breeze, database queue, REST + Sanctum | L28142-28158 | REJECT-D1 | Stack rewrite (Laravel 11, Tailwind, Breeze) conflicts with D1 and "no rewrite" (row 123); keep Laravel 10 + template CSS |
| 483 | Landing routes /about /features /service /templates /faq /team /pricing /reviews /blog /contact + support ticket | L28160-28165 | ADAPT-P5 | Website module CMS for these pages; support ticket OPEN (not in phase list) |
| 484 | Live call pipeline (Twilio Media Streams → WebSocket Ratchet/Reverb → faster-whisper → LLM → Piper → Twilio; outcomes enum) | L28207-28214 | SEPARATE | voice-agent product (also D10) |
| 485 | Required migrations incl. dnc_entries, suppression_rules, templates_cms, blog_posts, faqs, testimonials, tickets | L28221-28224 | ADAPT-P3 | dnc_entries/suppression_rules → P3; blog/faq/testimonial CMS → P5 |
| 486 | Seeders: demo workspace, demo admin, 200 demo leads, sample calls/transcripts | L28225-28226 | REJECT-D5 | No demo data in production |
| 487 | Acceptance: demo login `demo@dyafa.test` (password redacted); mock-mode test call without Twilio keys | L28236-28240 | REJECT-D5 | No demo accounts/mock mode in production |
| 488 | Setup on alwaysdata: PHP 8.2, MySQL, docroot public/, cron `schedule:run` every minute + `queue:work --daemon` long task, Let's Encrypt; `php artisan sheet:sync` | L28245-28294 | ADAPT-P0 | Deploy guide: cron-driven queue (`queue:work --stop-when-empty` per cron tick), no daemon/Supervisor on alwaysdata |
| 489 | $0 cost map (alwaysdata free, local LLM/STT/TTS, telephony not free ≈$10-20) | L28298-28307 | RESEARCH | "Local LLM/STT/TTS" is impossible on alwaysdata (D10) |

### Chatby / bychat.io — Chinese-language chatbot builder clone — L28324-28589

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 490 | Clarification: chatby.io points to bychat.io, a vibe-coding app builder (apps, sites, slides, logos; OpenAI, Supabase, GitHub, n8n) | L28324 | RESEARCH | |
| 491 | Chatbot builder functions: sidebar history/new chat/bot switch, multi-LLM, RAG upload/chunk/vector, memory, SSE streaming, tool calling, multi-tenant quotas, failover, admin, embeddable widget, Slack/WhatsApp/Telegram/Zapier/n8n | L28330-28342 | ADAPT-P8 | AI Operator chat (internal) + optional website chat widget (OPEN, row 233); no separate chatbot SaaS |
| 492 | Packages: easybdit/laraveleasyai (Laravel 9-13, built-in /ai-chat, pgvector RAG), sumeetghimire/laravel-ai-orchestrator (fallback, chaining, cost tracking), sentix/ai-chatbot (7 drivers, SSE, failover, no CSS framework) + Larachat, Vizra ADK, etc. | L28348-28379 | RESEARCH | Candidates for the P5 AI router on Laravel 10 (sentix has no CSS framework → D1-friendly) |
| 493 | Free LLM table (Ollama, Groq, OpenRouter 35+, Gemini 2.5 Flash, Cerebras, Mistral Large 3, GitHub Models) | L28385-28393 | RESEARCH | P5 provider list |
| 494 | Build prompt: chat features (SSE, markdown, citations, stop/regenerate, feedback, attachments, token counter), provider priority with failover on 429/5xx, RAG chunk 800/overlap 100/top-k 4, HMAC guest token, encrypted keys | L28401-28467, L28471-28582 | ADAPT-P8 | AI Operator chat UI features in Blade+Alpine; RAG without pgvector; Livewire/Supervisor parts REJECT-D1/D6 |

### ChatFlow — chatby.io (LATAM omnichannel chat SaaS) clone — L28591-28730

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 495 | Audit: Spanish SMB AI chat SaaS; WhatsApp/Instagram/Messenger ("7+ channels"); ChatGPT/Gemini/DeepSeek; no-code builder; site serves no content | L28596-28615 | RESEARCH | |
| 496 | Shared inbox (assignment, tags, notes, SLA timers) + contacts/CRM | L28623-28625 | CORE-P4 | WhatsApp shared inbox (pending feature 7) |
| 497 | AI chatbot builder (drag-drop flows, keyword triggers, fallback, handoff, KB, model per bot) | L28626 | ADAPT-P4 | Keyword auto-replies + AI-drafted replies with human handoff in the P4 inbox; no drag-drop canvas (D1) |
| 498 | Channels (WhatsApp Cloud API, Messenger/IG Graph, web widget, Telegram, email IMAP/SendGrid, SMS Twilio) | L28627 | ADAPT-P4 | WhatsApp first; others optional connectors (D9) |
| 499 | Campaigns (opt-in broadcasts, sequences, abandoned cart, templates with approval flow) | L28628, L28700 | ADAPT-P7 | WhatsApp template broadcasts (P4) + email sequences (P7); abandoned cart not applicable |
| 500 | Agents/Tickets with CSAT surveys; agent leaderboard; priority scoring | L28629, L28700 | ADAPT-P4 | Inbox conversation status + optional CSAT; tickets OPEN |
| 501 | Schema (conversations, messages with provider_msg_id + ai_generated, bots, bot_flows, knowledge_*, canned_replies, tickets, usage_logs with tokens/cost) | L28654-28671 | ADAPT-P4 | Inbox tables (conversations, messages, canned_replies); usage_logs → P5 AI cost log |
| 502 | Stack Laravel 12 + Filament 3 + Livewire + Reverb + spatie/laravel-permission | L28641-28647, L28716-28726 | REJECT-D1 | Filament/Livewire/Reverb; spatie/laravel-permission is fine if already compatible (OPEN for P1) |
| 503 | UI English/Spanish; widget `<script src="/widget.js" data-token>`; "Use free local AI" one-click | L28700-28710 | ADAPT-P5 | Dyafa needs Arabic/English (RTL) instead of Spanish; widget pattern for P5/P7 embeds |

### OpenSEO (openseo.so) — complete feature inventory — L28733-28804, L29128-29145

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 504 | Keyword research: seed expansion; volume/KD/CPC/intent/trend hydration, bulk up to 700 keywords | L28743-28744 | CORE-P6 | P6 keyword research via DataForSEO (licensed, optional key) |
| 505 | Striking-distance queries from GSC (positions 5-20) | L28744 | CORE-P6 | P6 "quick wins" from the owner's own GSC data (official API, 0 credits) |
| 506 | Saved keywords with tags (`topic:`, `intent:`, `page:`) + clustering by intent → map to pages | L28745 | CORE-P6 | P6 keyword library (row 180) + clustering |
| 507 | Rank tracking settings: desktop + mobile, country/city + language, SERP depth 1/5/10 pages, daily/weekly/monthly, live vs queued checks, ≤1,000 keywords per tracker, history, add/remove, change schedule, archive, SERP features, cost estimator before run | L28746 | CORE-P6 | P6 rank tracker (shared with P4 competitor rank tracking, row 117); licensed SERP API, never scraping (D4) |
| 508 | Competitor/domain insights: domain overview, ranked keywords with filters (maxRank, minSearchVolume, excludeBrandTerms, organic only, exact_url), SERP competitor comparison | L28747 | CORE-P6 | P6 domain insights (DataForSEO Labs); links to Competitor Watch |
| 509 | Backlinks: overview, referring domains, new/lost, target URLs, quality signals, top pages (DataForSEO Backlinks $20/mo) | L28748 | CORE-P6 | P6 backlinks (optional paid key; "Not configured" otherwise) |
| 510 | Site audit: crawl, status codes, titles, meta, headings, indexability, alt coverage, links, response time, optional Lighthouse, sitemap + nav crawl, scheduled audits, JSON/PDF report | L28749 | CORE-P6 | P6 site audit (row 181) |
| 511 | AI visibility: trackers (prompts, competitors, engines ChatGPT/Gemini/Perplexity/AI Overviews, market), scheduled + manual checks, sources, answers, trends, cost estimator | L28750 | CORE-P6 | P6 AI visibility (row 172); AI Overviews only via licensed SERP API (DataForSEO AI Overview endpoint), not scraping |
| 512 | AI Prompt Research + `explore_prompt` (citations + fan-out queries) | L28750 | CORE-P6 | P6 prompt research |
| 513 | Local SEO `search_local_businesses` (minRating, minReviews, isClaimed; unclaimed for prospecting; cid, coordinates) | L28755 | ADAPT-P3 | Via licensed API (DataForSEO Business Data / Google Places API) — feeds lead prospecting (P3) and P6 local; People Finder (OSM) EXISTS as the free source |
| 514 | Local SEO `get_local_serp_results` | L28756 | CORE-P6 | Licensed local SERP API |
| 515 | Local SEO `get_business_profile` | L28757 | CORE-P6 | GBP API for own profile; licensed API for competitors |
| 516 | Local SEO `get_business_reviews` (queued, poll 30-60 s, owner-replied flag) | L28758 | CORE-P6 | Async job polled by cron; own reviews via GBP API |
| 517 | Local SEO `get_business_updates` (posts) | L28759 | CORE-P6 | |
| 518 | Local SEO `get_google_business_questions` | L28760 | CORE-P6 | Only if the licensed API still offers it (Google retired GBP Q&A API) — OPEN data source |
| 519 | Local SEO `get_local_rank_grid` (3×3 = 9 searches; 5×5 wide) | L28761 | CORE-P6 | Geo-grid via licensed SERP API with per-run cost estimate |
| 520 | Local SEO `list_business_categories` + GBP audit vs competitors + LocalBusiness schema handoff | L28762 | CORE-P6 | P6 GBP audit + Hotel/LocalBusiness JSON-LD generator for P5 websites |
| 521 | GSC performance (clicks, impressions, CTR, position by query/page/country/device/date, 16 months) — 0 credits | L28765-28766 | CORE-P6 | Google Search Console API (OAuth, P2) |
| 522 | GSC URL Inspection (≤10 URLs per call) | L28767 | CORE-P6 | Official URL Inspection API, rate-limited |
| 523 | List GSC sites + GA properties, bind to project | L28768 | CORE-P2 | Integration Hub Google connection |
| 524 | IndexNow submission (Bing; Google doesn't use it) | L28769 | CORE-P6 | Free; auto-submit on P5 page publish |
| 525 | MCP server (Streamable HTTP + OAuth/API key; ~38 tool files / ~76 tool definitions) | L28771-28773 | CORE-P8 | Dyafa MCP server exposes the P6 tools (row 533 catalog) |
| 526 | Agent skill `seo-project-setup` | L28775 | ADAPT-P8 | Guided AI Operator playbook over P6 tools |
| 527 | Agent skill `seo-coach` | L28775 | ADAPT-P8 | Operator playbook |
| 528 | Agent skill `keyword-research` (1-5 seeds/call, 150 results, metrics ≤700, output table Keyword/Intent/Volume/KD/CPC/Priority/Notes) | L28775, L29043-29080 | ADAPT-P8 | Operator playbook |
| 529 | Agent skill `keyword-clustering` | L28775 | ADAPT-P8 | Operator playbook |
| 530 | Agent skill `competitive-landscape` | L28775 | ADAPT-P8 | Operator playbook (uses Competitor Watch) |
| 531 | Agent skill `competitor-analysis` | L28775 | ADAPT-P8 | Operator playbook |
| 532 | Agent skill `link-prospecting` | L28775 | ADAPT-P8 | Operator playbook; outreach drafts only, no automated link schemes |
| 533 | Agent skill `seo-audit` | L28775 | ADAPT-P8 | Operator playbook |
| 534 | Agent skill `local-seo` | L28775 | ADAPT-P8 | Operator playbook |
| 535 | Agent skill `ai-prompt-research` | L28775 | ADAPT-P8 | Operator playbook |
| 536 | Agent skill `ai-visibility-audit` | L28775 | ADAPT-P8 | Operator playbook |
| 537 | In-app agent SAM (OpenRouter-backed, reuses MCP tool definitions, server-side polling) | L28777 | CORE-P8 | The AI Operator is Dyafa's SAM: same tool definitions as the MCP server |
| 538 | Shared project context (business overview, positioning, competitors, key pages) + research log with 30-day reuse rule | L28778 | CORE-P6 | project_context + research_log tables; operator reuses research <30 days old (saves API cost) |
| 539 | Reports (HTML get/save, set_report_sharing, per-project templates) | L28779 | CORE-P6 | P6 reports with share link |
| 540 | Credits/pricing (Base $10, Pro $30, Max $100; provider cost +28% rounded to 0.1¢; trial $0.50; top-ups never expire; auto-reload cap; unlimited projects) | L28783-28791 | OPEN | Does Dyafa meter API cost per workspace (credits) or pass keys through (BYOK)? Proposed: BYOK + per-run cost estimate, no resale |
| 541 | Cost model (rank tracking ~$1-2/mo per 100 kw weekly; keyword research 150≈$0.035; domain overview $0.0201; backlinks ~$0.04/domain; AI brand lookup ≤$0.85) | L28795-28802 | RESEARCH | Inputs for P6 cost estimator |
| 542 | Repo facts: every-app/open-seo, MIT, TypeScript, ~23.5k stars v0.1.13 (vs "v0.0.x ~6k stars" at L29088); DataForSEO required; GSC OAuth; optional GA/Ahrefs DR; Docker port 3001, Cloudflare Workers; first visitor = admin; orgScope; telemetry on by default | L29131-29145 | RESEARCH | Self-hosting OpenSEO itself = REJECT-D6 (Docker); answer truncated at L29145 |
| 543 | OWNER REQUEST: "openseo.so more similar features … websites list percentage; list all features no skip; merge; plan; technical prompt python techstack" | L29123-29126, L29193 | CORE-P6 | P6 scope = this OpenSEO breakdown; Python stack REJECT-D1 (see row 556) |

### OpenSEO competitor / similar-tools lists — L28806-28825, L29095-29120

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 544 | All-In-One-Free-SEO-Tool (96 tools; "no paid APIs, own crawler pool"; agent auto-fix; white label) ~85-90% | L28810, L29097 | RESEARCH | "Own crawler pool" for SERP data = D4 concern |
| 545 | SEO Panel (~70-85%), SEOpen (~65-80%; audit ≤500 pages, GSC/GA4, MCP 54 tools, AGPL), crawlseo (~75%; ≤2000 pages, CWV, BYOK, MCP 10 tools) | L28811-28813, L29098-29115 | RESEARCH | |
| 546 | SerpBear (~55-65%, rank tracking + email alerts), SEONaut (~45-55%), LibreCrawl (~40-50%, Screaming Frog alternative) | L28814-28816 | RESEARCH | |
| 547 | SEOMachine (~45%), toprank (~40%, Claude Code SEO + Ads), Surfeo.ai (~35%) | L28817-28819 | RESEARCH | |
| 548 | Semrush (~30%, $139+/mo, MCP), Ahrefs (~30%, $129+/mo), SE Ranking (~25%), Mangools (~20%), Haloscan (~15%), Matomo/Plausible (~10-20%) | L28820-28825 | RESEARCH | Semrush/Ahrefs APIs are licensed alternatives to DataForSEO for P6 |

### PySEO — Python OpenSEO-like build plan — L28829-29092

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 549 | Architecture Next.js → FastAPI → FastMCP + Celery → DataForSEO/GSC/LLMs/Playwright/IndexNow; Postgres, Redis, S3 | L28833-28849 | REJECT-D1 | Python/Next.js stack; Dyafa builds P6 in Laravel 10 |
| 550 | 10-phase plan, 6-8 months team / 3-4 months solo; ship keywords + rank tracking + MCP first | L28853-28865, L29085-29090 | ADAPT-P6 | P6 internal order: keywords → rank tracking → GSC → audit → AI visibility → local |
| 551 | Data model (projects, project_context, competitors, key_pages, research_log, keywords, rank_*, domain_*, backlink_*, audits, ai_*, gsc_*, reports, credits_ledger, api_keys) | L28871-28881 | ADAPT-P6 | P6 MySQL tables |
| 552 | Credit engine (proxy cost × 1.28, check balance first, `credit_feature: none` for free ops) | L28886-28889 | OPEN | Same as row 540 |
| 553 | MCP tool catalog (session, keywords, SERP, domain, backlinks, rank tracking CRUD + cost estimate, audit, AI visibility 11 tools, local 8, Search Console 5, IndexNow, project context 7, reports 5) | L28893-28907 | CORE-P8 | Dyafa MCP tool names follow this catalog for P6 data |
| 554 | Rule: MCP tool requires approval when projected cost > $0.20; errors `{error, retriable}` | L29000-29012 | CORE-P8 | MCP/Operator cost gate |
| 555 | SAM system prompt rules: ground in tool output, whoami first, run cost estimator, reuse research <30 days, GSC positions 5-20 first, never recommend copying content, money honesty, decision-first output | L29017-29038 | CORE-P8 | AI Operator system prompt rules |
| 556 | Python stack (FastAPI, FastMCP, SQLAlchemy, Celery, Scrapy/Playwright, WeasyPrint, pytest, VCR) | L28913-28929 | REJECT-D1 | Not Laravel |
| 557 | 11 SKILL.md template (frontmatter → goal → inputs → tools → workflow → output → guardrails; "Never invent metrics; write 'unknown'") | L28937-28996 | CORE-P8 | Operator playbook format; "never invent metrics" = D5 |

### Backlink intelligence / competitor link research — L29146-29192

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 558 | Tools: Ahrefs checker, Semrush Backlink Gap (5 competitors), Majestic (TF/CF, Clique Hunter), Moz Link Intersect, CrawlGraph (MCP on Common Crawl webgraph, open source), Linkody/Seobility monitoring | L29146-29170 | RESEARCH | Licensed/open data sources for P6 backlinks; CrawlGraph (Common Crawl) is a legal free option to evaluate |
| 559 | 3 key reports: referring domains, link gap/intersect (≥2 competitors not you), new/lost history | L29172-29176 | CORE-P6 | P6 backlinks: gap report vs Competitor Watch domains |
| 560 | Scrapers for link data (Apify Backlink/Broken Link/Contact Finder actors, Bright Data SERP + proxies, Firecrawl, Scrapy/Playwright, ParseHub/Octoparse) | L29178-29180 | REJECT-D4 | Scraping/proxies |
| 561 | 7-step workflow: competitors → referring domains → gap filter → score (dofollow, niche, DR/TF, drop PBNs) → reverse tactic → find emails (Hunter/Apollo/Snov) → outreach (Mailshake/Pitchbox/Lemlist) → monitor | L29182-29188 | ADAPT-P6 | P6 "link prospecting" list + outreach drafts; email finding via the same licensed provider as pending feature 2 (row 115); sending through P7 email with opt-out |
| 562 | "No budget" combo (Ahrefs free + Semrush Gap + Moz Intersect + CrawlGraph + GSC) + compliance (public data, robots.txt, ToS, GDPR) | L29190-29192 | RESEARCH | |

### Formspree alternatives — OpnForm, Formizee, Form.io, HeyForm, OhMyForm, Formbricks → "FormStack" — L29196-29365

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 563 | OpnForm (Laravel + Nuxt; unlimited forms, many inputs, file upload, embed, email, Slack/webhooks/Discord, logic, CAPTCHA, analytics, PDF templates, MCP; AGPLv3 + proprietary EE) | L29201-29203, L29358 | ADAPT-P7 | Feature reference for the P7 forms builder (Laravel is compatible but its Nuxt UI is not — D1); copying AGPL code would force source publication — OPEN licence decision |
| 564 | Formizee (developer form endpoint, alt to Formspree; designer, analytics, SDK/API; Node/TS) | L29204 | RESEARCH | Endpoint model reference |
| 565 | Form.io (drag-drop, auto REST API per form, RBAC, logic, email/webhook actions, CSV/JSON export, `<formio>` element; OSL-3.0; Node+Mongo) | L29205-29206 | RESEARCH | |
| 566 | HeyForm (conversational surveys/quizzes/polls, picture choice, logic + URL redirects, webhooks, Zapier/Make, drop-off analytics, custom CSS; AGPL, ~8.6k stars) | L29207-29208 | ADAPT-P7 | One-question-at-a-time mode for guest surveys |
| 567 | OhMyForm (11 question types, start/end pages, XLS/JSON/CSV export; MIT but unmaintained) | L29209-29210 | REJECT-D1 | Unmaintained; avoid |
| 568 | Formbricks (in-app/website/link/email surveys, targeting, partial submissions, webhooks + REST, Slack/Notion/Zapier/n8n, multilingual; AGPLv3; Next.js) | L29211 | ADAPT-P7 | Survey features (link + email surveys, partial submissions) reference for P7 |
| 569 | Matrix 1: raw HTML `<form action>` endpoint (Formspree-style) | L29216 | CORE-P7 | Public POST endpoint per form with CORS, honeypot, captcha, rate limit |
| 570 | Matrix 2: no-code form builder | L29217 | CORE-P7 | Blade+Alpine field builder (D1) |
| 571 | Matrix 3: field types incl. file upload | L29218 | CORE-P7 | Uploads small (alwaysdata disk quota); store files outside public |
| 572 | Matrix 4: conditional logic (show/hide, jumps, AND/OR, regex/date/number) | L29219 | CORE-P7 | |
| 573 | Matrix 5: multi-step / conversational forms | L29220 | CORE-P7 | |
| 574 | Matrix 6: template library | L29221 | ADAPT-P7 | Hotel templates (booking enquiry, event RFP, feedback); no fake sample submissions (D5) |
| 575 | Matrix 7: theme + custom CSS | L29222 | CORE-P7 | Uses template CSS variables |
| 576 | Matrix 8: multi-language | L29223 | CORE-P7 | Arabic/English with RTL |
| 577 | Matrix 9: submission storage + dashboard | L29224 | CORE-P7 | Submissions create/attach Dyafa leads (P3) |
| 578 | Matrix 10: email notifications (SMTP) | L29225 | CORE-P7 | |
| 579 | Matrix 11: Slack / Discord / Teams notifications | L29226 | ADAPT-P2 | Optional connectors in the Integration Hub |
| 580 | Matrix 12: signed webhooks | L29227 | CORE-P7 | HMAC-signed outbound webhooks (same as row 297) |
| 581 | Matrix 13: Zapier / n8n / Make | L29228 | ADAPT-P2 | n8n EXISTS; Zapier/Make via generic webhook |
| 582 | Matrix 14: analytics dashboard (views, submissions) | L29229 | CORE-P7 | |
| 583 | Matrix 15: completion / drop-off analytics | L29230 | CORE-P7 | Needs partial-submission tracking |
| 584 | Matrix 16: export CSV / JSON / XLS | L29231 | CORE-P7 | |
| 585 | Matrix 17: embed via iframe / script | L29232 | CORE-P7 | Embeds on P5 landing pages and external sites; also QR (Module C) |
| 586 | Matrix 18: in-app popup / JS widget SDK | L29233 | ADAPT-P7 | Simple popup script; no SDK |
| 587 | Matrix 19: teams / workspaces / RBAC | L29234 | ADAPT-P1 | Reuses Dyafa workspaces + RBAC |
| 588 | Matrix 20: SSO / OIDC (Authelia, Keycloak, Authentik) | L29235 | OPEN | Does Dyafa need SSO at all? Not in any phase |
| 589 | Matrix 21: Docker self-host | L29236 | REJECT-D6 | |
| 590 | Matrix 22: licence row (AGPL vs MIT vs OSL) | L29237-29238 | RESEARCH | Build own code in Laravel to avoid AGPL obligations |
| 591 | Formspree parity: hosted action URL → email + integrations, spam protection, file uploads, dashboard, custom thank-you page, custom domains | L29244-29257 | CORE-P7 | Forms builder acceptance criteria |
| 592 | Plan option A adopt (licence audit) vs B build; stack Next.js 15 + Hono + Drizzle + BullMQ + Auth.js + Docker | L29261-29270 | REJECT-D1 | Build in Laravel 10 instead |
| 593 | Data model (forms with schema/settings/theme JSON, submissions with meta + partial flag, attachments, integrations encrypted, events, form_stats) + public API (/f/:slug, submit, upload via signed URL, redirect) + private API + export | L29272-29290 | CORE-P7 | P7 forms tables + routes |
| 594 | FormStack prompt: 11 required features incl. field types (rating/slider/NPS, matrix, address, hidden, honeypot), ≥20 templates, embeds (modal/popup/full page/QR/share URL), custom domain, GDPR erasure, PDF export, Teams/Discord, keyword analysis, GA, SSO, retention, AI/MCP "draft form" endpoint | L29299-29353 | ADAPT-P7 | Same as rows 569-591; NPS field useful for guest feedback; AI "draft a form" via P5 router; MCP tool in P8 |
| 595 | 6-project comparison table (repo, stack, licence, verdict) | L29358-29363 | RESEARCH | |
| 596 | OWNER REQUEST: "list down feature list and merge and generate plan detailed explain prompt" (forms) | L29365 | CORE-P7 | Answered by rows 563-594 |

### Owner link-building and SEO-results demands — L29367-29382

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 597 | "Where is CSVs competitor-wise public links for link building" | L29367 | ADAPT-P6 | P6 backlink gap export to CSV (licensed backlink API key required — blocked until owner supplies one) |
| 598 | "Competitors link building scrape, extract strategies, reverse engineering; only share links with number; work non-stop" | L29369-29373 | REJECT-D4 | Scraping competitor backlinks is D4; use licensed API (row 597) |
| 599 | "Every 15 minutes give me link building links as per Google policy"; "after 24 hours still no link received"; "don't be lazy" | L29376-29378 | REJECT-LEGAL | An assistant cannot create backlinks on a schedule; automated/bulk link creation breaks Google's link-spam policy. Deliver prospect lists + outreach drafts only (row 561) |
| 600 | "Strategy for 1000+ organic keyword ranks this month, check today" | L29380 | RESEARCH | Unrealistic as a commitment (D5: no invented outcome claims); P6 reporting shows real GSC rankings |
| 601 | "Concise task agent" style | L29382 | CORE-P0 | Reporting tone preference |

### Dyafa owner final request + 16 role accounts — L29385-29401

| # | Item (feature/requirement, specific) | Lines | Disposition | Where it lands in Dyafa / note |
|---|---|---|---|---|
| 602 | OWNER REQUEST: implement + deploy 100%; update sidebar features; deep audit; test cases and use cases for every button, function, CRUD, configuration, integration; full report | L29385 | CORE-P0 | Same as row 315; test/use-case catalogue per module, role-based test runs with the accounts below |
| 603 | Role: Administrator ("all permissions, no skip") | L29386 | CORE-P1 | Super-admin role |
| 604 | Role: Marketing Manager | L29387 | CORE-P1 | All marketing modules + approvals |
| 605 | Role: Marketer | L29388 | CORE-P1 | Create/edit content, campaigns; no settings |
| 606 | Role: adsspy | L29389 | CORE-P1 | Access to the P4 Ad Library (Spyglass/BigSpy-reduced) |
| 607 | Role: vidiq | L29390 | CORE-P1 | Access to the P7 YouTube growth module (OpenIQ/vidIQ-class) |
| 608 | Role: Sales | L29391 | CORE-P1 | Leads, People Finder, Job Changes, WhatsApp inbox |
| 609 | Role: Receptionist | L29392 | OPEN | Marketing meaning? Proposed: capture walk-in leads/enquiries + view inbox; no PMS front-desk features (D3) |
| 610 | Role: Housekeeping (read-only) | L29393 | OPEN | No housekeeping features exist in Dyafa (D3). Proposed: read-only viewer or drop the role |
| 611 | Role: Viewer (read-only) | L29394 | CORE-P1 | Read-only role |
| 612 | Role: Hotel Owner | L29395 | CORE-P1 | Read-only dashboards/reports across properties + approvals |
| 613 | Role: Hotel Manager | L29396 | CORE-P1 | Property-scoped manager of marketing modules |
| 614 | Role: instint Manager | L29397 | CORE-P1 | Access to the P8 AI Operator (Instinct-class, constrained) |
| 615 | Role: email marketing Manager | L29398 | CORE-P1 | P7 email broadcasts + forms |
| 616 | Role: night audit Manager | L29399 | REJECT-D3 | Night audit is a fandaqah-core PMS function; Dyafa has no night audit module. OPEN only if the owner wants a read-only deep link to fandaqah-core |
| 617 | Role: ecommerce Manager | L29400 | OPEN | Dyafa has no e-commerce module; meaning unclear (hotel packages/vouchers shop?) |
| 618 | Role: bot automation Manager | L29401 | CORE-P1 | n8n automations + WhatsApp bot rules (P2/P4) |
| 619 | 16 accounts on `@sm-marketing.local` with plaintext passwords pasted in chat (values not reproduced) | L29386-29401 | OPEN | Security: rotate these passwords; seed them only in dev/staging, never commit; production needs real users (D5) |

---

## Contradictions found

1. **What the live site is.** One answer says it "returned an empty response" (L21116). Others call it a "static landing page with placeholder copy" (L21585) or "a generic low-quality template placeholder, no real product" (L22738, L24595). Another says it "already has AI content create and social monitoring modules" (L21427). The owner links a working `/admin/linkedin-agent/outreach` page (L22472). The audit at L28039 says only `/`, `/login`, `/register` and `/contact` are live and other public pages show "No Data Found !!". **Resolution:** trust the repo and history commits, not outside AI opinions. The app is BeePost-based and has deployed admin modules, but its public template pages are partly empty. P0: fill those pages or hide them (D5).
2. **Sidebar build method.** Hard-coded `$menu` arrays in Blade (L21158-21186, L21695-21704) versus "never hard-code; use config/sidebar.php + SidebarService" (L21433, L21513-21520). **Resolution:** config-driven sidebar (D8).
3. **Framework and stack.** Different blueprints specify Laravel 10/11 (L21116), 11-13 (L21478), 12 (L22820, L24677, L27608, L28641), 13 / PHP 8.4 (L26453), and Laravel 11 + Tailwind + Breeze for the "Dyafa" clone itself (L28142). They also recommend Livewire/Filament/Reverb (L21715, L21789, L24683, L25686, L27612, L28641). The owner's directive says "no unnecessary Laravel, Livewire, Filament or frontend-stack rewrite" (L18125). **Resolution:** stay on Laravel 10 + Blade + Alpine + template CSS (D1). Every blueprint stack row is REJECT-D1/D6.
4. **"100% free / local models" versus hosting reality.** Several answers promise a 100% free stack with Ollama, MoneyPrinterTurbo, faster-whisper and Piper on the same host (L21771, L28216, L28298). Other answers say alwaysdata cannot run Docker, Ollama or MPT (L21563, L21589-21595). **Resolution:** D10. Heavy AI runs off-host behind an HTTP worker contract. On alwaysdata, AI means remote APIs called through the P5 router.
5. **Content Optimizer weights.** Described as a 0-100 score, but the 7 category weights (15/15/15/10/10/10/15) sum to 90% (L21244-21250, L21353-21355). **Resolution:** rebalance to 100 before building, e.g. readability 15 and media 15, and document the formula (the "no black-box number" rule, L21313).
6. **OmniDimension source quality.** Presented as "Reverse-Engineered & Documented" (L22019), while another version admits omnidim.io/agents "did not return readable public content" and was mapped from comparable products (L22208, L25365). **Resolution:** RESEARCH only; no feature claims about OmniDimension in Dyafa docs.
7. **Groq free-tier limits.** 1K req/day (L22140, L25046) versus 14,400 req/day (L22569, L25196, L26328, L28388). **Resolution:** keep provider limits in config, not in code or docs; check the live docs when building P5.
8. **Fandaqah spec internal counts.** "23 Modules + 3 Payment Gateways", but modules 01-26 are listed with 4 gateways (L16443, L16478). 75 permissions versus 43+2+1 (L16681, L16723). "Reports (28)" lists 18 (L16722). "Group Reports (5)" lists 4 (L17202). **Resolution:** for the fandaqah-core owner; not Dyafa scope (D3).
9. **"100% complete" claims.** The Fandaqah prompt says "100% complete, production-ready" (L18071), and OpenIQ claims "fully finished, production-grade" (L16173) despite syntax errors. The owner's rule is "do not report 100% unless verified" (L18140). **Resolution:** the owner's rule wins. Docs report verified status only.
10. **Hotel roles versus isolation.** The owner asks for receptionist, housekeeping, hotel manager (L18146) and night-audit, e-commerce and housekeeping accounts (L29392-29400). The same directive forbids touching fandaqah-core (L18100-18110), and D3 keeps PMS features out of Dyafa. **Resolution:** create marketing-scoped hotel roles. Night audit is REJECT-D3; housekeeping, e-commerce and receptionist are OPEN (rows 609, 610, 616, 617).
11. **The name "Dyafa".** Fandaqah Module 23 uses "Dyafa bookings" and "Dyafa totals" as a booking channel (L17380-17383). That may or may not be this project. **Resolution:** OPEN (row 92). Settle the naming before writing integration docs.
12. **AI visibility data source.** "Scrape (browser automation) or call model API" (L21212, L21424); UpliftAI uses "provider APIs or headless scraping" (L26767-26781). D4 forbids scraping. **Resolution:** official model APIs only. AI Overviews data comes only through a licensed SERP API.
13. **Keyword data source.** Google autocomplete/PAA scraping with "estimate" fallback (L21258-21260, L21358-21365) versus "never invent metrics; write 'unknown'" (L28991, L29021) and D4/D5. **Resolution:** licensed API, or "Not configured". No guessed volumes.
14. **MCP server language.** TypeScript/Node `dyafa-mcp` with Docker (L21883-21892) versus MCP inside Laravel (L22957, L26117 "JSON-RPC 2.0 at POST /mcp"). **Resolution:** a Laravel HTTP endpoint on the same host (D6).
15. **MoneyPrinterTurbo wiring names.** Config key `moneyprinterturbo.base_url` (L21523) versus `moneyprinter.base` / `MPT_URL` (L21737). Jobs PollVideoTaskJob / GenerateFromMPT / GenerateVideo / GenerateAsset. Tables video_tasks / ai_tasks / ai_assets / generated_assets. **Resolution:** define one worker contract in P8: one config key `media_worker.base_url`, one `worker_jobs` table and one `ai_assets` table.
16. **Spyglass clone stack versus owner constraint.** The blueprint needs Next.js/NestJS/ClickHouse/OpenAI/Stripe (L16264-16345, ~$2-10k/mo of data vendors), but the owner wants "laravel techstack free way … pollinations … without apikey" (L16431). **Resolution:** the reduced P4 Ad Library on the official Meta Ad Library API (rows 28-55).
17. **OpenSEO facts.** "v0.0.x, ~6k stars" (L29088) versus "MIT, ~23.5k stars, v0.1.13" (L29131). The competitor similarity percentages differ across three tables (L28810 vs L29095 vs L29111). **Resolution:** RESEARCH; check the repo at build time and do not cite the percentages.
18. **OpenSEO clone stack.** The owner explicitly asks for a "python techstack" (L29126, L29193), which conflicts with D1. **Resolution:** build P6 in Laravel. OPEN only if the owner wants a separate off-host Python service (that would fall under the D10 pattern).
19. **Where rank tracking lives.** Pending feature 4 (competitor keyword rank tracking, top-3 alerts, L18120) is in P4, while OpenSEO-class rank tracking is in P6. **Resolution:** build one rank-tracker service in P4 and extend it with OpenSEO settings (device, depth, schedule, cost estimate) in P6. Do not build two trackers.
20. **"Free SMS hack / free SIP" requests versus safety answers.** The owner asks for these (L22474, L25628). The answers refuse spoofing, grey routes and billing evasion, and say "no provider gives unlimited free PSTN" (L22205, L23317, L25362). **Resolution:** REJECT-SAFETY. Voice/SMS calling stays SEPARATE.
21. **Link-building expectations.** "Every 15 minutes give me link building links" and "1000+ keyword ranks this month" (L29376-29380) conflict with Google's link-spam policy and with D5 (no promised outcomes). **Resolution:** P6 prospect lists, outreach drafts and real GSC reporting only.
22. **Spur facts.** $31 vs $31.20 annual; credits "no rollover" vs "~3-month carry-over" (L25653/L25673 vs L25978/L26010). Retell: SOC 2 Type II vs Type 1&2 (L23567 vs L24552); webhook retries 5 vs ≤3 (L24178 vs L24527). Instinct: GMV $1B vs $10B+ (L27149 vs L27443); "Stripe Issuing free to start" vs "isn't free — emulate" (L27212 vs L27569). **Resolution:** RESEARCH only; nothing in Dyafa depends on these numbers.
23. **Trading tool risk parameters.** Stop-loss 7% vs 2.5%, daily limit 4/3/2.5%, position cap 8/10/5% (L19070-20035). **Resolution:** for the separate trading-tool repo only.
24. **Seeded demo data.** Blueprints require demo seeds, demo logins and mock-mode calls (L27010-27020, L28225-28240). D5 and owner Req 6 (L18126) forbid this. **Resolution:** seeders for local/test environments only; never in production.
