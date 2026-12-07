# Yuristim — Project Source

> 08.12.2026 | Asosiy loyiha hujjati | Stage 03–14 Owner tomonidan tasdiqlangan; Stage 15 Integration & Testing bajarilmoqda.

Yuristim — O‘zbekiston uchun AI yordamidagi huquqiy ekotizim: veb-sayt, Telegram Mini App va Telegram bot, alohida web Admin Panel. Ushbu README yagona loyiha spetsifikatsiyasi va qarorlar reyestri. Loyiha egasi yakuniy qarorlarni tasdiqlaydi. Quyidagi matn tasdiqlangan qarorlarning konspekti, to‘liq suhbat stenogrammasi emas. 10.02–10.16 faqat umumiy darajada tasdiqlangan; batafsil texnik yechimlar implementatsiyada tekshiriladi.

## Mundarija
1. [Mahsulot](#1-mahsulot)
2. [AI](#2-ai)
3. [Yurist-topish](#3-yurist-topish)
4. [Yuridik izlanish](#4-yuridik-izlanish)
5. [Interaktiv xizmatlar](#5-interaktiv-xizmatlar)
6. [Hisob](#6-hisob)
7. [Admin](#7-admin)
8. [Moliya](#8-moliya)
9. [Design System](#9-design-system)
10. [Arxitektura](#10-arxitektura)
11. [Roadmap](#11-roadmap)
12. [Ishlash qoidalari](#12-ishlash-qoidalari)

## 1. Mahsulot
- №001: Yagona hisob, yagona backend, to‘rtta asosiy xizmat: Yuristim AI, Yurist topish, Yuridik izlanish, Interaktiv xizmatlar. Kengaytiriladigan arxitektura.
- Tillar: o‘zbek, rus, ingliz. Valyuta UZS, vaqt Asia/Tashkent.
- Platforma huquqiy axborot beradi, natijani kafolatlamaydi; zarur hollarda mutaxassisga yo‘naltiradi.

## 2. AI
- №002: Lite — kundalik huquqiy savol-javob; Pro — chuqur tahlil, hujjat, fayl, rasm, ovoz. Ikkalasida tarix va tekshirilgan manbalar.
- №003: Ichki qonunchilik bazasi + rasmiy internet qidiruvi; hujjat, modda, havola, amaldagi tahrir; Pro kengroq tadqiqot.
- №004–005: iOS uslubidagi chat, hamburger, markaziy model segmenti, profil, logo, pastki composer. Yangi chat, tarix, nomlash, o‘chirish, edit, regenerate, copy/share/rate/stop. №084 bo‘yicha model nomlari Lite / Pro, Chat / Work emas.
- №006: Pro professional tools avtomatik yoki qo‘lda, aniqlashtirish, bosqichlar, progress, editor, eksport.
- №007: PDF/DOCX/DOC/TXT/JPG/JPEG/PNG tahlili, OCR, taqqoslash, xato va risk darajalari, manbalar, maxfiy saqlash, o‘chirish.
- №008: Ariza, da’vo, shartnoma, shikoyat, ishonchnoma va boshqa hujjatlar; chat/shablon/mavjud fayl, tahrirlash, autosave, versiyalar, PDF/DOCX, chop etish. Uydirma ma’lumot yo‘q; avtomatik sudga yuborish yo‘q.
- №009: Ovozli input, read aloud, live voice, interrupt/mute/subtitr/transkript; UZ/RU/EN; audio roziliksiz doimiy saqlanmaydi. Provayder va limitlar keyin.
- №010: Tarix, qidiruv, pin/archive/delete, rozilik asosida xotira, temporary chat, Pro professional task memory, alohida ishlar izolyatsiyasi.
- №011: Lite qisqa, Pro tahlil/risk/yechim/xulosa; manba kartasi hujjat/modda/band/tahrir/tekshiruv sanasi/rasmiy link. Fakt va AI xulosasi ajratiladi.
- №012–017: Kredit va tarif qoidalari 8-bo‘limda; barcha AI funksiyalari kredit yetarli bo‘lsa Free tarifda ham ochiq, Research bundan mustasno.
- №018: Lite Google Gemini API, Pro OpenAI GPT API. Model registry; aniq model ID va voice/OCR provayderlari keyin tekshiriladi.
- №019: Qonunchilik avtomatik va admin orqali yangilanadi: soatlik o‘zgarishlar, kunlik tekshiruv/backup, tarixiy va kelajakda kuchga kiruvchi tahrirlar. Lex.uz, Sud.uz va boshqa rasmiy manbalar; kirish huquqi tekshiriladi.
- №020: Shifrlash, izolyatsiya, maxfiy kalitlar, 2FA admin, audit, rozilik, eksport/o‘chirish. Oddiy chat/hujjat/xotira o‘chirilguncha, temporary max 24h, upload 30d, moliya qonuniy muddat. Lokalizatsiya va retention huquqiy tekshiruv talab qiladi.
- №021: Profil, til, tema, notification, voice, tarif, tarix, privacy/security/help. Javob tili, hajmi, uslubi, darajasi, custom instructions, memory; tema qurilmaga xos.

## 3. Yurist topish
- №022: Katalog, profil, verifikatsiya, qidiruv, AI tavsiya, telefon/Telegram, sevimlilar, sharhlar. Ichki chat, buyurtma, video yoki xizmat to‘lovi yo‘q.
- №023: Yurist/advokat qo‘lda verifikatsiya; ariza, maxfiy hujjatlar, admin tasdiq/rad/sabab/qayta topshirish/revoke/audit.
- №024: Ism, foto, maqom, soha, tajriba, hudud, bio, kontakt, ta’lim, tillar, xizmatlar; narx/ofis/sertifikat ixtiyoriy. Muhim o‘zgarish qayta tekshiriladi. Ko‘rish/kontakt bosish/sevimlilar statistikasi mijozlar soni emas.
- №025: Fuqarolik, jinoyat, oila, mehnat, iqtisodiy, ma’muriy, soliq, yer, uy-joy, meros, bank-moliya, korporativ, IP, xalqaro, migratsiya, bojxona, ijtimoiy ta’minot, ijro, iste’molchi, boshqa. Hudud/soha/tajriba/til/rating/narx/masofaviy filtr; relevance default.
- №026: Kontakt tugmasi bosilgan bo‘lishi kerak (xizmat isboti emas), 1–5 yulduz, ixtiyoriy matn/anonimlik, bir faol sharh, edit/delete/reply/moderation; arifmetik o‘rtacha; soxta sharh taqiqlanadi.
- №027: V1 bepul, komissiya va pullik rating yo‘q; kelajak reklama belgilangan.
- №028: Professional kabinet, profil, xizmatlar, statistika 7/30/90, verifikatsiya, sharhlar; web/Mini App to‘liq, bot qisqa.
- №029: Shikoyat, dalil, ID, ikki taraf, asosli qaror, ogohlantirish/yashirish/blok/revoke/apellyatsiya. Platforma xizmat shartnomasining tarafi emas.

## 4. Yuridik izlanish
- №030: Mustaqil AI Deep Research, milliy/xorijiy huquq, ilmiy maqola, kitob, dissertatsiya, sud amaliyoti, xalqaro manbalar, statistika.
- №031: Source Finder, Deep Research, Academic Research. Reja → tasdiq → parallel qidiruv → tekshiruv → tahlil → hisobot → citation audit. Background job, stop, progress, bildirishnoma.
- №032: OpenAlex/Crossref/Semantic Scholar/Unpaywall/Lex.uz/ichki baza/web search; DOAJ va xalqaro manbalar qo‘shimcha. DOI, muallif, nashr, retraction, relevance, metodologiya, full-text tekshiruvi. Paywall bypass yo‘q; abstract-only belgilanadi.
- №033: Hisobot, literature review, taqqoslash, bibliography, research gap; APA/OSCOLA/Chicago/GOST; PDF/DOCX/BibTeX/RIS/TXT/MD; editor, autosave, versiya, eksport. Uydirma manba yoki o‘qilmagan matnni o‘qilgan deb ko‘rsatish yo‘q.
- №034: Eng kuchli mavjud OpenAI reasoning modeli, maksimal reasoning, yashirin downgrade yo‘q. Xarajat bahosi, rozilik, rezerv, haqiqiy sarf, ortiqcha rezerv qaytariladi.
- №035: Loyihalar, kutubxona, notes, folders/tags, izolyatsiyalangan xotira. Faol Pro obuna + kredit barcha pullik amallar uchun; Free oldingi natijalarni ko‘rish/nusxalash/link/o‘chirish/balans. Jamoa funksiyasi V1 yo‘q. AI/API va bevosita infra ×4.
- №036: Mavzu, rejim, til, geografiya, davr, manba turi, full text, citation style, max budget; Pro 3 concurrent, 50MB/file, 10/upload. 30/100/300 manba va 3/15/40 daqiqa faqat taxminiy maqsad. Real progress, stop, intermediate result, idempotent retry.
- №037: Saqlash xarajati davriy 30d; Pro tugasa read-only, 1–30d grace, 31–90d archive/storage, 90d dan keyin to‘lanmagan fayllar ogohlantirish bilan o‘chiriladi; asosiy hisobot matni/metadata saqlanadi. Manfiy balans yo‘q.
- №038: Izlanish/Loyihalar/Kutubxona/Tarix, web/Mini App to‘liq, bot start/monitor/report/notify.
- №039: Admin sifat, manba, model, xarajat, storage, monitoring; OpenAI outage pause, budget stop, citation audit, maxfiylik.

## 5. Interaktiv xizmatlar
№040–049: 8 ta deterministik, bepul, 0 kredit xizmat; TypeScript Workers + D1 versioned legal parameters, rasmiy manba, BHM/MHEKM, tarixiy sana, UZ/RU/EN. AI alohida.
| Qaror | Xizmat | Qamrov |
|---|---|---|
| 041 | Aliment | Ulush, minimum, qat’iy summa, qarz, indeksatsiya, jadval |
| 042 | Davlat boji | Sud/notarial, foiz/fixed/min-max, imtiyoz, kechiktirish, qaytarish |
| 043 | Mehnat | Ish haqi, ta’til, kompensatsiya, overtime/tun/bayram, termination |
| 044 | Huquqiy muddatlar | Protsessual, da’vo, apellyatsiya, mehnat, meros; bayram, suspension/interruption; eslatma 30/7/3/1/0 kun |
| 045 | Meros | Qonun/vasiyat, majburiy ulush, er-xotin mulki, navbat, qarz, representation/transmission |
| 046 | Jarimalar | Yo‘l/ma’muriy/mehnat/soliq va boshqa; modda, BHM, chegirma, takroriy, apellyatsiya |
| 047 | Sudlovlilik | Predmet/hududiy/alternativ/mutlaq/shartnomaviy/bog‘liq; sud katalogi va huquqiy asos |
| 048 | Ipoteka | Boshlang‘ich to‘lov, annuitet/differensial, jadval, taqqoslash, muddatidan oldin to‘lash |
| 049 | Umumiy boshqaruv | Xizmatlar/Tarix/Eslatmalar, versioning, admin tasdiq, rollback, legal+technical tests |
Formulalar va stavkalar amaldagi qonunchilik bo‘yicha tekshirilmaguncha productionga chiqmaydi. Davlat jarimalarini shaxsiy tekshirish/to‘lash, bank API va arizalar keyin.

## 6. Hisob
- №050: Faqat Telegram auth. Bot /start, Mini App server-side initData verification, web secure Telegram auth. Telegram ID + internal ID, username identifikator emas. Replay protection, sessiyalar, audit.
- №051: Onboarding faqat “Sizni kim deb chaqirsak bo‘ladi?”; Free, 2000 weekly, auto language, system theme. Terms/privacy consent huquqiy tekshiruv.
- №052: Telegram orqali recovery, web 30d renewable, device sessions/revoke/new device alert; HttpOnly Secure SameSite cookies, admin TOTP. Telegram hisobini yo‘qotish access yo‘qotishiga olib kelishi mumkin.
- №053: Yagona kabinet: profil, kredit/ledger, tarif, obuna, personalization, memory, voice, til/tema, notifications, privacy/security, sessions, export/delete, professional cabinet, help/logout. Tema lokal.
- №054: Bepul ZIP/JSON export, background, secure download 24h; account deletion reauth+confirmation, darhol disable/revoke, irreversible deletion job, moliyaviy qonuniy retention, backup max30d. Security logs 90d. Refund va lokalizatsiya tekshiriladi.

## 7. Admin
- №055: Alohida responsive web admin, Telegram+TOTP, RBAC, bot alerts, Mini App admin yo‘q.
- №056: Owner yagona, Super Admin/Admin/Moderator/Support; least privilege, default deny, Owner tarif/koeffitsiyent/Super Admin nazorati, audit, maxfiy access asoslangan/vaqtli, secrets masked.
- №057: User metadata, ledger, usage, sessions, support; warning/restrict/suspend/ban/unblock, credit correction ledger, Pro grant, revoke. Impersonation/direct balance edit/ledger deletion yo‘q. Antifraud, appeal.
- №058: Revenue/cost/margin/service/model/user/tariff/resource, XLSX/CSV/PDF, overhead alohida, Owner pricing/budgets.
- №059: Model registry, API key rotate/test/disable, prompt version/draft/test/approve/rollback, quality/citations, outage pause, no double charge.
- №060: Legal Knowledge Center: hujjat/tahrir/modda/kuchga kirish sanasi, diff, impact, index, quarantine, hybrid FTS/vector/RAG, rasmiy matnni asossiz o‘zgartirmaslik.
- №061: Infra monitoring, independent emergency stop, dev/staging/prod, daily backup max30d, monthly restore test; RPO15min/RTO60min faqat tekshirilmagan maqsad.
- №062: Notification center, bot/web/Mini App, consent Web Push, UZ/RU/EN, templates, campaigns, schedule, dedup, marketing max2/week, news1/day, quiet22–08 (urgent/user reminders mustasno).
- №063: FAQ + human tickets, status Open/Assigned/In Progress/Pending/Resolved/Closed/Reopened; Pro priority same severity. Ish vaqtidagi SLA maqsad P0 15min/P1 1h/P2 6h/P3 24h, kafolat emas.
- №064: WAF/DDoS/rate/auth/RBAC/isolation/prompt injection/antifraud/audit, SEV1–5; security logs90d/API30d/audit365d qonuniy tekshiruv bilan; Owner emergency recovery protokoli keyin. Pentest prelaunch/major.
- №065: Global settings, feature flags, rollout, maintenance, versioned terms/consent, config approval/rollback, D1 authoritative, KV noncritical.
- №066: DAU/WAU/MAU, activation, conversion, retention, churn, funnel/cohort, A/B safety cheklovlari, minimal events, no private content, export PDF/XLSX/CSV/JSON.
- №067: 14 admin modul: Dashboard, Users, AI, Lawyers, Research, Interactive, Finance, Legal Knowledge, Infrastructure, Notifications, Support, Security, Analytics, Settings. Desktop-first, emerald, Inter, Lucide, light/dark/system, UZ/RU/EN; React/TS/shadcn/Tailwind/Recharts/TanStack taklif.

## 8. Moliya
- №012–017: 1 kredit = 1 so‘m nominal; actual API va bevosita infra ×4. Free haftasiga 2000, dushanba 00:00 Tashkent reset, foydalanilmagan weekly expire. Pro 49 000 so‘m/30d, 70 000 kredit + weekly 2000; subscription credits expire, purchased never expire. Free file5MB/3 per message/1 concurrent Pro task; Pro50MB/10/5 concurrent; Research alohida 3 concurrent. Chat unlimited, AI/voice balance-dependent, Pro priority. Balance breakdown/ledger/expiry/refunds.
- №068: To‘lovlar va haqiqiy xarid V1 hozircha “Ishlanmoqda”, backend flags off. Soxta payment yo‘q. Admin test grant audit bilan.
- №069: Paketlar 10k/25k/50k/100k/250k/500k, custom5k–5m integer, 1:1 UZS, bonus0%, purchased expire qilmaydi.
- №070: Manual renewal, early renewal keyingi siklga queue, overlap yo‘q, reminders7/3/1/0, expiry downgrade, Research read-only. Admin grant revenue emas.
- №071: Append-only ledger, correction linked, reserve expense emas, money/credit separate, actual cost settlement, consent before exceeding, no negative, atomic/idempotent. Payment lifecycle Created/Pending/Verified/Processing/Completed/Failed/Cancelled/Expired/Refunded/Disputed (disabled).
- №072: System/provider no-result error100% credit compensation; duplicate/wrong-price difference; user stop actual cost; quality review. Original bucket; expired weekly/sub compensation7d; purchased nonexpire. Claim free, internal30d, 24/72 working-hour targets. Money refund keyin.
- №073: Promo/trial, promo default30d; spending weekly → compensation7d → promo/bonus → subscription → purchased; earliest expiry within bucket. Trial configurable, no automatic70k, no auto-payment. Code/budget/limits/antifraud.
- №074: Referral inviter2000/invitee1000, 30d bonus, 100 rewarded/month, 3 successful AI operations +72h review, one inviter, no self/multilevel/cashout. Max direct750 UZS at ×4 excluding other costs.
- №075: Cost Engine versioned prices, measured vs allocated, daily CBU FX, last verified fallback alert, 1 credit=1m integer microcredit units, estimate/reserve/settle, budget alerts50/75/90/100%, stop new affected jobs, unknown cost restrict.
- №076: Forecast, break-even, MRR/ARPU/ARPPU/CAC/LTV/churn/burn/runway; target direct margin≥60%, operating≥25%, conversion≥5%, LTV/CAC≥3, reserve3mo. Targets not measured.
- №077: Credit/Subscription/Cost/Pricing/Promo/Referral/Compensation/Budget/Reservation/Payment Adapter/Reconciliation/Analytics modules. D1 authoritative ledger, no cached balance, concurrency/idempotency/expiry/restore tests. Valid reserved credits survive expiry for approved task; unused expired not restored.

## 9. Design System
- №078: Original geometric emerald logo, premium iOS style, white/light gray, grouped settings, sidebar, center model selector, bottom composer; no fake device chrome.
- №079: Brand #00865F, #005C40, #DDF5E9, #F0FAF5. Light #FFFFFF/#F5F6F8/#101114/#606878/#E5E7EB. Dark #101312/#171B19/#202523/#F5F7F6/#A1ABA6/#303934/#153D2E/#34C997/#23A77C. Semantic success #00865F, warning #A16207, error #DC2626, info #2563EB, Pro #7C3AED.
- №080: Apple native system font where available, Inter otherwise/admin; display36/44 700, H1 28/36 700, H2 24/32 600, H3 20/28 600, title18/24 600, body16/24 400, button16/24 500, secondary14/20, caption12/16. Docs Times New Roman or suitable alternative. No SF Pro redistribution.
- №081: React TS Tailwind shared accessible components; button36/44/52, touch44, radius4/8/12/16/24/full, spacing4/8/12/16/20/24/32/40/48/64; mobile padding16. Inputs/cards/sheets/dialogs/segments/all states.
- №082: Original logo unchanged, Lucide outline SVG16/20/24/32/48 stroke1.8, sticker transparent1:1 SVG/WebP/PNG, master1024/display64–160, WebP target≤100KB, lazy, kebab-case, alt/decorative, Asset Registry. Supplied ZIP technical audit passed in Stage 06; ownership/licence confirmation remains pending.
- №083: Motion button100ms/icon150/switch200/model200/tooltip150/sidebar280/page300/sheet300/modal250/success500/splash400; CSS/Motion/Lottie, haptic supported, Reduce Motion, real progress, target60FPS, assets≤150KB guideline.
- №084: Lite/Pro labels; sidebar logo/AI/Lawyers/Research/Interactive/recent/history/profile; default AI, no global bottom nav. Mobile overlay85% max340, desktop280/72, header56/64. Lawyers Katalog/Sevimlilar/Kabinet; Research Izlanish/Loyihalar/Kutubxona/Tarix; Tools Xizmatlar/Tarix/Eslatmalar. Bot /start /menu /new /balance /profile /help /cancel. Authenticated deep links.
- №085: Mobile-first breakpoints320–479/480–767/768–1023/1024–1279/1280–1535/1536+, grids4/8/12, padding16/24/32, gutters12/16/24, safe area, keyboard, orientation, desktop split editor/research.
- №086: Light/Dark/System default System, device-local, prefers-color-scheme, Telegram themeChanged, explicit override, no flash/reload, 150ms transition/reduced motion, official docs white/black, no AMOLED/custom color V1. Dark prototype tokens differ from №079 (#101114/#1C1E22/#F5F6F8/#A1A8B3/#30343B/#42C99A/#153D30); reconcile with Owner before implementation.
- №087: WCAG2.2 AA target, 14–24px text, line1.5–2, 200% zoom/400% reflow, contrast4.5:1 normal/3:1 large/relevant UI, screen readers, keyboard/focus/skip links, touch44, high contrast, reduce motion, haptic/subtitles, accessible alternatives. Free settings; voice API existing credit rules. Audit required.
- №088: Loading/skeleton/empty/no results/offline/error/success/credits/access/maintenance/coming soon. Indicator after200ms, explanation after10s, real progress, toast3–5s, critical persistent. Safe drafts, no uncontrolled private cache, offline calculators trusted version/date only. Safe error ID, no secrets, server authoritative finance, 0 credit display.
- №089: Shared tokens/UI/icons/assets/motion/themes/accessibility/localization/layout/adapters for web/Mini/admin; bot native brand/translations. React/TS/Tailwind/Radix/shadcn/Lucide/Motion/Lottie/Storybook/Vitest/Playwright/axe-core/pnpm/GitHub Actions. Semver/changelog/Owner approval, visual/unit/accessibility/responsive/performance tests. No separate documentation files per Owner instruction; update this README.

## 10. Arxitektura
№090: Cloudflare-first Modular Serverless, API-first, TypeScript, REST+SSE, WebSocket when needed, provider adapters, monorepo, GitHub Actions, isolated dev/staging/prod. 16 logical modules, not necessarily 16 Workers: Account, Auth, AI, Research, Lawyer, Interactive, Financial, Knowledge, Document, Storage, Notification, Support, Admin, Analytics, Security, Job.

Client (Bot/Mini/Web/Admin) → Cloudflare Edge (DNS/TLS/WAF/rate limit) → API Gateway (auth/RBAC/routing) → business modules → infrastructure/external adapters.

| Resource | Purpose |
|---|---|
| Workers | Backend/API |
| D1 | Relational authoritative data |
| R2 | Private files/exports/archives |
| Vectorize | Semantic retrieval |
| Queues | Async tasks |
| Workflows | Multi-stage jobs |
| Cron | Scheduled operations |
| KV | Noncritical cache |
| Durable Objects | Coordination only if needed |
| AI Gateway | Monitoring subject to privacy review |
| Analytics Engine | Minimal analytics |
| Secrets | Server-side keys |
| Static Assets | Future frontend hosting option |

AI pipeline: authenticate → authorize → model selection → estimate/reserve → legal retrieval → provider → validate citations → settle actual cost → result/history. Streaming may precede final settlement, clearly marked.

### 10.01–10.16 scope
10.01 Core System Architecture detailed approval. Remaining topics approved in principle only:
10.02 Cloudflare Infrastructure; 10.03 Backend; 10.04 Database; 10.05 Storage; 10.06 API Gateway; 10.07 AI Integration; 10.08 Legal Knowledge/RAG; 10.09 Jobs/Workflows; 10.10 Real-time/Sync; 10.11 Security; 10.12 Performance/Scalability; 10.13 DevOps/CI/CD; 10.14 Testing/QA; 10.15 Disaster Recovery/Backup; 10.16 Production Deployment.

### Database and API boundaries
Detailed schema and endpoint contracts not yet approved or implemented. Required domains: users/sessions/RBAC, conversations/messages/memory, documents/files, lawyers/verifications/reviews/complaints, research/jobs/sources/projects, legal documents/versions/articles, calculators/reminders, credit buckets/ledger/reservations/subscriptions/costs/promos/referrals, notifications/support/audit/config. Design atomic finance and idempotency first. Version APIs, validate inputs, authorize every resource, safe errors, pagination, rate limits, no client-trusted balances. Exact tables/routes require audit and tests.

## 11. Roadmap
Har bir bosqich faqat uning bo‘limidagi real test va deployment dalillari doirasida bajarilgan hisoblanadi.
- [x] Product decisions 001–089 and core architecture 090; remaining architecture topics approved in principle.
- [x] New canonical repository selected: Yuristim27.11.2026.
- [x] Repository/infrastructure audit and old migration inventory.
- [x] Backend foundation and isolated staging.
- [x] Telegram auth/account/session foundation; real credential integrations deferred.
- [x] Financial Core and ledger tests; real payments remain disabled.
- [x] Design System implementation and supplied asset technical audit; ownership/licence and browser visual audit remain pending.
- [x] AI Lite/Pro va Legal Knowledge/RAG backend foundation; real provider, pricing, corpus va durable execution Stage 15 blokida.
- [x] Lawyer directory va manual verification foundation; real catalogue va private verification storage launchgacha ochiq vazifa.
- [x] Research foundation; real AI execution, durable jobs va export Stage 15 blokida.
- [x] Eight interactive services contractlari; tasdiqlanmagan yuridik registr/formulalar fail-closed va Stage 15 blokida.
- [x] New shared web/Mini App frontend; real Telegram E2E, staging assets va final accessibility matrix Stage 15 blokida.
- [x] Telegram bot integration — Stage 13 Owner tomonidan tasdiqlangan va PR #11 `main` branchga merge qilingan; real staging credentials va E2E Stage 15 blokida.
- [x] Admin Panel — Stage 14 Owner tomonidan tasdiqlangan, PR #12 main branchga merge qilingan; ochiq integratsiyalar Stage 15 reyestrida.
- [ ] Integration, security, accessibility, load and recovery tests.
- [ ] Production release approval.

### Open blockers
- Existing migration branch, draft PR #21 and staging D1 were referenced for the previous repository; do not assume they exist here. Audit before reuse. Do not modify old repo or old frontend without Owner instruction.
- API keys to be connected later; no secrets in Git. Rotate any previously shared bot token before real use.
- Payments disabled until Owner/legal/payment provider approval.
- Uzbekistan personal-data localization, retention, provider terms, official source access, legal formulas, cloud limits/prices, model IDs, document processing feasibility require verification.
- Supplied logo/sticker pack technical audit passed; ownership/licence provenance still requires Owner confirmation. No separate animation binary pack was found because approved motion is code-native. Historical mockups conflict with №050/078/084 and are reference-only. №079/086 dark-token conflict is provisionally resolved in favor of №079 until Owner review.
- No claim of WCAG compliance, RPO/RTO, actual margin or production readiness before tests.

## 12. Ishlash qoidalari
- Owner is final decision maker. Implement approved scope; material changes require approval. Record changes here with date, decision ID and reason.
- Never expose secrets, tokens, private user data or sensitive logs. This repository is public.
- Do not invent completed work, test results, legal citations, API access or infrastructure.
- No destructive changes, production deployment or real payments without appropriate authorization.
- Keep old frontend untouched. New frontend development is separate from previous backend migration.
- Before changes inspect existing files and branch; avoid overwriting unrelated work. Small reviewable commits, tests, rollback plan, environment separation.
- Report changed paths, commit, tests actually run, blockers, next step. Update README as the single documentation source.
- This README is a condensed project baseline, not a verbatim transcript; consult Owner/project conversation for ambiguity rather than silently inventing requirements.

### Changelog
- 27.11.2026: Decisions 001–090 summarized; 10.02–10.16 marked general approval; new repository selected; Owner requests all documentation in README.md only.


## 13. Development Stage 02 — Infrastructure Audit (27.11.2026)
Status: initial read-only inventory completed; functional/security audit pending.
- New repo: main only, README.md only, no Actions runs at audit time. Old migration branch and PR #21 returned 404 at previously referenced repository; recovery/access not confirmed.
- Cloudflare: 5 existing Workers, 4 D1 databases. Existing Workers and databases preserved; no deployment or resource changes.
- Workers: bot staging, P1 API staging, P1 frontend staging, KDF benchmark, V2 staging. All five have zero Cron schedules. Existing deployment history is not evidence of functional readiness.
- D1 application table counts (excluding Cloudflare internal table): P1 staging 17, V2 staging 31, production 3, staging 3. Read-only schema-name inventory; no personal records read. Legacy marketplace, Founding100 and special-login tables require compatibility review; no deletion authorized.
- R2 disabled (HTTP 403, code 10042; enable in Dashboard). KV, Queues, Workflows, AI Gateway, Pages list empty; no Vectorize index found.
- Next recommendation: isolated new staging foundation, preserve legacy resources; assess source recovery and schema compatibility before reuse. Do not use real personal data until localization/security requirements verified. R2 activation required before document storage; not required for initial health/API scaffold. Rotate previously exposed bot token before use.
- Pending: full source recovery, endpoint tests, schema constraints/migrations, billing/limits, DNS/WAF, backups/restore, deployment provenance, secrets validity and legal localization. No production readiness claim.

## 14. Development Stage 03 — Backend Foundation (27.11.2026)

Status: **Completed for the approved Stage 03 scope; Project Manager/Owner audit and merge are pending.** Stage 04 has not started.

### 14.1 Architecture and module boundaries

- Implemented a TypeScript/pnpm modular serverless monorepo with one Hono API Worker. The 16 approved domains remain logical modules rather than separate Workers.
- Dependency direction is explicitly registered and cycle-tested: Security is foundational; Account depends on Security; Auth depends on Security and Account; provider-facing AI/Research depend on Auth, Financial, Knowledge and Document boundaries; Admin depends on Auth, Security and Analytics. HTTP transport, configuration, repositories, security ports, logging and contracts are separated.
- Authentication, Telegram initData verification, session management and admin TOTP are ports only. The protected `/api/v1/account` boundary is registered with a default-deny authenticator and returns `401`; no temporary bypass exists.
- Financial business logic and tables were not implemented. The foundation preserves integer-safe/idempotent and append-only patterns for later ledger work through scoped idempotency keys, prepared repositories and append-only audit events.
- Rate limiting is represented by a transport-independent decision port and standardized `429` error. No unreliable in-isolate counter or unnecessary KV/DO resource was introduced; distributed enforcement is deferred until a concrete policy is approved.

### 14.2 Repository structure and stack

```text
apps/api/                 Worker entrypoint, routes, middleware, services and runtime tests
packages/config/          environment parsing and feature flag keys
packages/contracts/       standard API envelopes
packages/core/            16-module dependency graph
packages/database/        prepared D1 repositories and readiness check
packages/errors/          centralized error taxonomy
packages/logger/          structured JSON logging and redaction
packages/security/        auth/RBAC/rate-limit/Telegram/TOTP ports and secure headers
packages/validation/      Zod validation adapter
migrations/               ordered D1 SQL migrations
scripts/                  migration validation and tracked-file secret scan
.github/workflows/        quality gates and manually controlled staging deploy
```

Pinned foundation versions: Node.js 24, pnpm 11.25.0, TypeScript 6.0.3, Wrangler 4.168.0, Hono 4.13.23, Zod 4.6.7, Vitest 5.1.2 and `@cloudflare/vitest-plugin` 1.9.2. The lockfile is committed. Hono/Zod and the Workers test integration were verified by typecheck, Worker-runtime tests and a real staging deployment.

### 14.3 API Gateway and endpoints

Gateway capabilities implemented: cryptographic request IDs, routing, Zod input validation, authentication/authorization ports, empty-by-default CORS allowlist, a 1 MiB header plus bounded streamed-body limit, extensible rate-limit port, centralized safe errors, structured redacted logs, runtime environment validation, D1-authoritative feature flags, standardized D1 deadline/request cancellation handling and secure response headers.

| Method | Endpoint | Staging result | Purpose |
|---|---|---:|---|
| GET | `/health` | 200 | Fast Worker liveness; no D1 dependency |
| GET | `/ready` | 200 | Real D1 `SELECT 1` readiness |
| GET | `/api/v1/status` | 200 | Stage/environment status |
| GET | `/api/v1/version` | 200 | Application and API version |
| GET | `/api/v1/config/public` | 200 | Safe locales/timezone/currency/auth and public capability states |
| GET | `/api/v1/services` | 200 | Real availability; unimplemented services are `disabled` or `coming_soon` |
| GET | `/api/v1/openapi.json` | 200 | OpenAPI 3.1 contract in the standard response envelope |
| GET | `/api/v1/account` | 401 | Stage 04 protected boundary, default deny |
| GET | unknown route | 404 | Standard `NOT_FOUND` response |
| POST | `/health` | 405 | Standard `METHOD_NOT_ALLOWED` response |

Success and error responses use the approved `{ success, data/error, meta.requestId }` contract. Standard categories cover validation, unauthorized, forbidden, not found, conflict, payload too large, rate limited, feature disabled, service unavailable and internal errors. Stack traces, SQL and secrets are never returned.

Staging URL: <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev>

### 14.4 Database foundation

- Created isolated D1 `yuristim-db-v3-staging` (`01d72d07-1fd7-41f7-9550-3cb58333b3e3`), primary location hint EEUR, read replication disabled. No legacy data was copied.
- Applied and verified `0001_system_foundation.sql` and `0002_seed_feature_flags.sql` locally and remotely. `d1_migrations` contains both ordered records.
- Tables: `system_settings`, `feature_flags`, append-only `audit_events`, and `idempotency_keys`; strict tables, JSON checks, indexes, unique constraints, a self-referencing audit foreign key and prepared queries are used.
- All eight required high-risk flags are seeded disabled: AI execution, research execution, real payments, credit purchases, Pro purchases, public lawyer registration, document uploads and production Telegram webhook.
- Recovery baseline: versioned forward migrations and Cloudflare D1 Time Travel capability are available. Export-before-risky-change and restore drills remain mandatory for later production readiness; no restore drill or RPO/RTO claim was made in Stage 03.

### 14.5 Cloudflare resources

Created only the resources required now:

| Resource | Name | State |
|---|---|---|
| Worker | `yuristim-api-v3-staging` | deployed, workers.dev enabled, observability enabled |
| D1 | `yuristim-db-v3-staging` | migrations applied, readiness verified |

Not created: Bot Worker, KV, Queue, Vectorize, Workflows or Durable Objects. They are unnecessary for the Stage 03 executable scope. R2 remains disabled at account level (`HTTP 403`, code `10042`) and was not enabled because that requires Dashboard/billing action. Existing five Workers and four legacy D1 databases were read-only inventoried and were not changed, redeployed, cleared or joined to V3.

Workers Logs are enabled with full staging sampling; automatic traces are enabled at 1% sampling. Application logs contain request ID, timestamp, environment, method, path, status, duration and error category only; authorization, cookies, tokens, Telegram initData, documents, private conversations and PII are redacted or never logged.

### 14.6 Environments and commands

- Development: local Workers runtime and local D1 state; placeholder-only `.env.example` and `.dev.vars.example`.
- Staging: isolated Worker/D1 above; browser origins denied until an approved frontend origin exists.
- Production: configuration contract exists, but no production resource or deployment was created.

Verified project commands:

```bash
pnpm install
pnpm dev
pnpm build
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm test:integration
pnpm db:migrate:local
pnpm db:migrate:staging
pnpm deploy:staging
```

`db:migrate:staging` and `deploy:staging` are valid Wrangler commands and require protected Cloudflare credentials. During this run the connected Cloudflare API was used instead of exposing a token to the shell. The restricted executor cannot call Node.js `os.networkInterfaces()` (`uv_interface_addresses`, errno 1), so the long-running `pnpm dev` smoke check is executed on the GitHub Ubuntu runner; Worker-runtime tests use the same generated binding configuration locally.

### 14.7 CI/CD and security checks

- `quality.yml` runs on pull requests and the Stage 03 branch: frozen install, formatting, ESLint, TypeScript, migration validation/local apply, a real `pnpm dev`/`/health` smoke check on the GitHub runner, all Worker-runtime tests, dry-run bundle, tracked-file secret scanning and high-severity production dependency audit.
- `deploy-staging.yml` is manual-only. A trusted branch checkout validates that the input is a full lowercase 40-character SHA, that GitHub contains the exact commit, and that it is an ancestor of the approved Stage 03 branch head before any input-selected checkout. The deploy job then targets the GitHub `staging` environment, so configured required reviewers must approve it, requires protected Cloudflare credentials, re-runs quality gates, applies remote migrations and deploys staging. Missing credentials fail the workflow. There is no production auto-deploy.
- GitHub Actions have `contents: read` only, concurrency controls and timeouts. External setup actions are pinned to reviewed commit SHAs rather than moving tags.
- No API key, Telegram token, Cloudflare token, session secret or personal data is committed. The previously disclosed Telegram token was not used.

### 14.8 Actual test results

Local final quality run:

| Check | Result |
|---|---:|
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate` | passed, 2 ordered files |
| `pnpm db:migrate:local` | passed, 2 migrations |
| `pnpm test` | 32 passed, 0 failed, 0 skipped (28 Worker + 4 deployment-policy tests) |
| `pnpm build` | passed, Wrangler dry-run bundle |
| `pnpm security:secrets` | passed, 64 non-lock tracked files scanned before documentation commit |
| `pnpm audit --prod --audit-level=high` | passed, no known vulnerabilities |

Test distribution: API/integration 8 passed; security 10 passed; database 9 passed; module graph 1 passed; deployment policy/workflow 4 passed. Coverage now also includes a body stream larger than 1 MiB without `Content-Length`, pre-start and in-flight request cancellation, D1 deadline behavior, malicious/partial deployment SHA rejection, exact commit verification policy, approved-branch ancestry statuses and workflow input interpolation regression checks.

Real deployment checks passed for Worker availability, `/health`, D1-backed `/ready`, all public endpoints, disabled features, OpenAPI, protected default deny, 404, 405 and rejected CORS. No fake deployment or simulated staging result is recorded.

### 14.9 Important implementation decisions

1. One modular API Worker was selected to minimize deployment and operational complexity; module seams allow later extraction only when scaling or isolation requires it.
2. D1 is the only new persistence resource. Feature flags are authoritative in D1; no noncritical KV cache was created prematurely.
3. CORS is deny-all in staging until an approved web/Mini App origin is known. Non-browser server requests remain available.
4. Authentication is a locked interface, not a stub identity. This prevents Stage 03 from accidentally exposing protected data.
5. No module-level mutable limiter was used because Worker isolates cannot provide reliable global limits. The rate-limit port can later bind to Cloudflare native rules or a coordinated store.
6. Current Cloudflare Vitest integration (`@cloudflare/vitest-plugin`) was selected over the older pool configuration and executes tests inside workerd with a real local D1 binding.
7. R2/Queue/Vectorize/Bot resources were deferred because uploads, background jobs, retrieval and Telegram webhook execution are explicitly outside Stage 03.

### 14.10 Blockers and Stage 04 readiness

- R2 must be enabled by the Owner in Cloudflare Dashboard before private document storage work; no action is needed for Stage 03.
- GitHub staging environment secrets must be configured before the manual Actions deploy workflow can be proven end-to-end. Direct connected-API staging deployment is verified.
- The workflow is wired to the `staging` environment approval gate, but this connection cannot read repository environment protection settings. The Owner must confirm that required reviewers are configured in GitHub Environment settings before relying on human approval enforcement.
- Uzbekistan personal-data localization, retention, legal-source access and production observability pricing/privacy still require legal/Owner review before real user data.
- D1 restore drill, WAF/rate policy tuning, custom domain, production secrets and production deployment remain later audited work.

Stage 04 may build Telegram-only initData verification, replay protection, account/session tables, secure cookies, session revoke flows and admin TOTP on these ports and migrations. Stage 04 must not begin until this draft PR is audited and approved.

GitHub delivery: branch `development/stage-03-backend-foundation`, foundation code commit `3840f7c1b30761575853b78d744d153d888f5d17`, audit-correction code commit `c8825c62c1be4c2119d4868af706df744a020b25`, draft PR <https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/1>. Main remains unchanged.

### 14.11 Project Manager audit corrections — BF-001–004

| Finding | Correction | Verification |
|---|---|---|
| BF-001 | `Content-Length` remains an early rejection hint, but every present request body is also read through a bounded stream before routing. At most 1 MiB of accepted chunks are retained; the reader is cancelled immediately on overflow and the verified body is replayed to downstream handlers. | Headerless 17 × 64 KiB stream returns standardized `413`; the same chunked request returned `413` on V3 staging. |
| BF-002 | Manual deployment validates a full lowercase SHA, retrieves the exact commit through GitHub API, and accepts only `identical`/`ahead` comparison states proving that commit is on the approved branch history. Validation runs from a trusted branch checkout before input-selected checkout. The deploy job is behind the `staging` GitHub Environment gate. | Regression tests passed; GitHub compare returned `identical` for the deployed commit and branch head. Environment required-reviewer configuration remains an Owner-verification item. |
| BF-003 | Dispatch input is passed only through an environment variable to the validator. Shell commands contain no direct `${{ inputs.commit_sha }}` interpolation; the deploy command receives only the validated hex output and quotes the environment variable. | Injection strings, partial SHA, uppercase SHA, direct shell interpolation and direct input checkout regression tests passed. |
| BF-004 | All API D1 calls now use one `runD1Operation` policy with a positive timeout and request `AbortSignal`. It refuses to start after cancellation and returns standardized `503` on timeout/cancellation. | Three deadline/cancellation tests passed and `/ready` remained `200` against staging D1. Current D1 binding methods expose no `AbortSignal`; therefore a timeout stops awaiting the query but cannot forcibly cancel an already-started server-side D1 operation. |

Audit correction evidence: GitHub Quality run #10 (`45945342119`) completed successfully with all steps passed. V3 deployment `18d4576fa765450db84901af0dba1331` serves commit `c8825c62c1be4c2119d4868af706df744a020b25`; health, readiness/D1, all public routes, default-deny auth, 404, 405, rejected CORS and headerless chunked oversize enforcement were rechecked successfully. Legacy Cloudflare Worker modification timestamps remained unchanged.

### Stage 03 changelog

- 27.11.2026: Stage 03 TypeScript monorepo, API Gateway, D1 foundation, security/logging/configuration, Worker-runtime tests, CI/CD, isolated V3 staging deployment and real endpoint validation completed; Stage 04 explicitly not started.
- 27.11.2026: Project Manager findings BF-001–004 corrected, regression-tested, passed GitHub Quality run #10 and redeployed to isolated V3 staging; PR #1 remains draft and unmerged.


### Stage 03 — Owner acceptance (27.11.2026)
Project Manager accepted BF-001–004 within the documented audit scope; Owner explicitly approved Stage 03 and PR #1. GitHub merge succeeded: `f0c352a42797e2a36860477f7613c260290ff1ba`. Stage 03 closed; Stage 04 Authentication & Account next. Environment reviewer protection and manual deployment secrets remain unverified; no production deployment authorized. Preserve Stage 03 branch for existing deployment policy until a reviewed replacement is implemented.

## 15. Development Stage 04 — Authentication & Account

Status on 27.11.2026: **Partial — implementation and isolated V3 staging deployment complete; real Telegram login is blocked by missing credentials.** Stage 05 has not started.

### 15.1 Authentication and account architecture

- Telegram remains the only identity provider. A stable internal UUID is the account key; the verified numeric Telegram user ID is unique and Telegram username is metadata only.
- Mini App login verifies `initData` server-side using Telegram's HMAC-SHA256 construction, validates `auth_date`, rejects duplicate fields and stores one-time replay hashes.
- Website login uses Telegram OpenID Connect Authorization Code flow with PKCE S256, state cookie, nonce, RS256/JWKS signature verification and strict issuer/audience/time checks. The deprecated username-based Telegram Login Widget is not used.
- The bot identity adapter accepts only timestamped HMAC-signed internal requests and rejects expired or replayed requests. Telegram recovery challenges are single-use, short-lived and issued only through this trusted adapter.
- Web/Mini App sessions use 256-bit opaque tokens stored only as SHA-256 hashes, `Secure`/`HttpOnly`/`SameSite=Lax` cookies, double-submit CSRF tokens, 30-day sliding expiry, device metadata, individual revoke, logout and logout-all. Bot sessions use opaque bearer tokens.
- All authentication routes use persistent D1 rate limits keyed by HMAC-pseudonymized client IP. IP and user-agent values are never stored in clear text. Missing credentials fail closed with `503`; protected endpoints remain default deny.
- Admin access requires a verified Telegram account, an assigned RBAC role and TOTP. TOTP secrets are AES-256-GCM encrypted, codes have a ±1 step window, used steps cannot be replayed and admin elevation expires after 12 hours.

Transport, authentication/security services, repository access and provider adapters remain separated inside the Stage 03 modular Worker. No additional Worker or paid Cloudflare service was created.

### 15.2 API contract

All routes remain below `/api/v1` and use the standard success/error envelope. The OpenAPI 3.1 document is available at `/api/v1/openapi.json`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/telegram/mini-app` | Verify Mini App `initData` and create the unified account/session |
| POST | `/auth/web/start` | Create OIDC state, nonce and PKCE authorization request |
| POST | `/auth/web/callback` | Exchange code and verify Telegram OIDC ID token |
| POST | `/auth/telegram/bot/session` | Authenticate a trusted bot identity adapter request |
| POST | `/auth/recovery/telegram/issue` | Issue a one-time recovery challenge through the bot adapter |
| POST | `/auth/recovery/telegram/complete` | Consume recovery challenge and create a web session |
| POST | `/auth/logout`, `/auth/logout-all` | Revoke current or all sessions |
| GET | `/account` | Current unified profile and settings |
| PATCH | `/account/onboarding` | Record “Sizni kim deb chaqirsak bo‘ladi?” |
| PATCH | `/account/profile` | Update display name, locale and notification settings |
| GET/POST | `/account/consents` | Read or record versioned consent |
| GET/DELETE | `/account/sessions[/:sessionId]` | Device/session inventory and revocation |
| GET | `/account/security-events` | Account security event history |
| POST | `/account/export` | Record export request; execution is blocked until private storage exists |
| POST | `/account/deletion` | Disable account, revoke sessions and record reversible deletion request foundation |
| GET | `/account/financial-context` | Stage 05 account-status/ledger-eligibility contract |
| POST | `/admin/auth/totp/setup`, `/confirm`, `/verify` | Admin TOTP lifecycle |
| GET | `/admin/auth/context` | TOTP-gated RBAC roles and permissions |

### 15.3 Database and configuration

Remote and local D1 now track four ordered migrations. `0003_authentication_account.sql` adds strict account, settings, consent, role, session, challenge, replay, rate-limit, encrypted TOTP, append-only security-event and privacy-request tables with foreign keys, unique constraints and indexes. `0004_seed_authentication_flags.sql` adds disabled export/deletion execution flags. Staging verification found all four migration records and zero accounts; no real or synthetic user was written to staging.

Required staging secrets are intentionally absent from source control: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_OIDC_CLIENT_ID`, `TELEGRAM_OIDC_CLIENT_SECRET`, `TELEGRAM_OIDC_REDIRECT_URI`, `BOT_ADAPTER_SECRET`, `AUTH_ENCRYPTION_KEY` and optional `OWNER_TELEGRAM_ID`. They must be added through Cloudflare Secrets after credential provisioning. Placeholder-only local examples are provided. Previously disclosed tokens were not used.

### 15.4 Security and tests

The Stage 04 regression suite covers Mini App signature/freshness/replay, unified identity, bot HMAC, Telegram recovery one-time use, OIDC PKCE/state and RS256 claims, opaque sessions, CSRF, onboarding/profile/consent, session inventory, export/deletion foundations, account-state denial, RBAC, TOTP replay prevention, D1 constraints and the Stage 05 contract.

Final local gates:

| Check | Result |
|---|---:|
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate` | passed, 4 ordered files |
| `pnpm db:migrate:local` | passed, 4 migrations |
| `pnpm test` | 42 passed, 0 failed, 0 skipped (38 Worker + 4 deployment-policy tests) |
| `pnpm build` | passed, Wrangler dry-run bundle |
| `pnpm security:secrets` | passed, no known secret pattern |
| `pnpm audit --prod --audit-level=high` | passed, no known vulnerability |

The manual staging deployment policy now authorizes only full SHAs on `development/stage-04-authentication-account`, keeps the GitHub `staging` environment approval boundary, uses minimal permissions and never interpolates dispatch input directly into shell commands. Production auto-deploy remains absent.

### 15.5 Staging deployment and blockers

The existing isolated `yuristim-api-v3-staging` Worker was deployed with application version `0.4.0` and Git commit `0f73d1fc14123090941391767038ae93dc09897c`; deployment ID `3aabd465a6464c64a9707b70a86f4ce6`. The existing `yuristim-db-v3-staging` received migrations 0003–0004. Observability remains enabled, query strings are now redacted, and all legacy Workers/D1 databases were left untouched.

Real checks at <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev> returned: `/health` `200`, D1-backed `/ready` `200`, `/api/v1/version` `200` with `0.4.0` and the deployed SHA, `/api/v1/config/public` `200`, protected `/api/v1/account` `401`, OpenAPI `200` with 22 paths, and Mini App login `503` because authentication secrets are deliberately not configured. This is fail-closed behavior, not a successful real Telegram login.

Remaining blockers:

1. Owner must provision fresh Telegram bot and OIDC credentials, set the Cloudflare secrets, register the exact web redirect URI and provide the verified Owner Telegram ID before real Mini App/web/bot/admin login can be tested.
2. R2 is still unavailable, so export execution remains `blocked_storage`; no billing-dependent service was enabled.
3. Final irreversible deletion/anonymization, legal retention rules and export artifact generation remain later privacy/legal work; Stage 04 only supplies the safe request and immediate account-disable foundation.
4. GitHub staging required-reviewer settings and Actions Cloudflare secrets remain Owner-verification items. Direct connected-API deployment is verified.

### 15.6 Stage 05 readiness

`AccountFinancialContext` and `/api/v1/account/financial-context` expose only internal account ID, status and ledger eligibility. This lets Stage 05 enforce active-account and no-deletion-pending rules without depending on Telegram identity or session tables. No ledger, credits, balance or payment logic was started.


### Stage 04 — Owner acceptance
Owner approved Stage 04 implementation with outstanding integrations deferred. PR #2 merged into main: `f647ac69d6908cadde1b7b8a1f123b5f0af667f5`. Real Telegram authentication, R2 export, final deletion/retention and deployment environment verification remain pending; no production authorization. Stage 05 Financial Core may begin. Per Owner direction, use concise stage reports and defer comprehensive audit to integration/testing, without deferring critical security fixes.

## 16. Development Stage 05 — Financial Core

Status on 28.11.2026: **Completed within the authorized Stage 05 scope; Owner audit is pending.** Real payments, credit purchases, Pro purchases and AI provider execution remain disabled by design. Stage 06 has not started.

### 16.1 Financial architecture and invariants

- `AccountFinancialContext` is the account boundary: only active, ledger-eligible Stage 04 accounts may enter Financial Core.
- One append-only ledger and typed credit buckets implement weekly, compensation, promo/referral, subscription, purchased and admin bonus credit sources. The spending order is weekly → compensation → promo/referral/bonus → subscription → purchased, then earliest expiry.
- One credit is represented as `1,000,000` integer microcredits. Provider and direct infrastructure cost is converted to UZS and multiplied by four before reservation; floating-point balances are never stored.
- Reservation, top-up, settlement, release, expiry and grants use D1 transactional batches, prepared statements, database constraints and operation-scoped idempotency. Bucket accounting enforces `initial = available + reserved + consumed + expired`, so negative or duplicated credit cannot be committed.
- Valid reservations survive source-bucket expiry. When such a reservation settles or expires, unused credit from an already-expired bucket moves to expired credit rather than becoming spendable again.
- Weekly `2,000` credits are granted at Monday 00:00 Asia/Tashkent (`0 19 * * SUN` UTC) exactly once per account/week. Hourly maintenance releases abandoned reservations and processes expiry, subscriptions and eligible referrals.
- The official CBU JSON adapter verifies USD/EUR/RUB rate, nominal and effective date daily at 00:10 Asia/Tashkent. Provider failure is safely logged and the last verified rate is used with an explicit stale-rate marker.

### 16.2 Engines and API

Implemented engines: Credit/Ledger, Weekly Credits, Free/Pro Subscription, Cost/Pricing, Reservation, Promo/Trial, Referral, Compensation, Budget, disabled Payment Adapter foundation, Reconciliation and Financial Analytics. Pro is modelled as 49,000 UZS per 30 days with a 70,000-credit bucket; early renewal is queued without overlapping the active term. Admin/trial grants never create revenue.

User routes below `/api/v1/financial` include balance, ledger history, subscription state, cost estimate, reservation create/read/settle/cancel, promo redemption, referral code/apply and the disabled payment-intent boundary. Admin routes below `/api/v1/admin/financial` manage versioned pricing, controlled grants/trials, promos, linked compensation, budgets, verified FX rates, referral activity, reconciliation and analytics. All routes are present in the OpenAPI 3.1 contract.

Financial administration requires authenticated RBAC plus current TOTP elevation. Pricing, FX and budget changes are Owner-only. Payment intent creation is server-side feature-disabled; no request header or client flag can enable payments or purchases.

### 16.3 Database and staging configuration

`0005_financial_core.sql` and `0006_seed_financial_flags.sql` are applied locally and to the existing isolated `yuristim-db-v3-staging`. Remote `d1_migrations` contains six ordered records and 20 Financial Core tables. Append-only ledger triggers, foreign keys, unique idempotency constraints, reservation guards, indexes and strict tables are active.

Financial reservation, promo redemption, reviewed referral reward and weekly grant flags are enabled. `real_payments`, `credit_purchases` and `pro_subscription_purchases` remain disabled. No account, fake payment, fake revenue or fake provider price was inserted into staging. Current USD/EUR/RUB rows were seeded only from the official CBU response and future rows are refreshed by the daily cron.

The existing V3 Worker was updated; no new Worker, D1, R2, KV, Queue, Vectorize or paid service was created. Legacy Cloudflare resources were not addressed by any write operation.

### 16.4 Tests and deployment evidence

Final local gates:

| Check | Result |
|---|---:|
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate` | passed, 6 ordered migrations |
| `pnpm test` | passed: 60 Worker tests + 4 deployment-policy tests, 0 failed/skipped |
| `pnpm build` | passed, Wrangler dry-run bundle |
| `pnpm security:secrets` | passed, 92 tracked files scanned |
| `pnpm audit --prod --audit-level=high` | passed, no known vulnerability |

The suite covers parallel reservation overspend, idempotent grants/settlement/compensation, bucket expiry while reserved, abandoned release, spending order, promo capacity races, referral 3-operation + 72-hour eligibility, Pro renewal, budget stop, CBU conversion/fallback, reconciliation, append-only ledger and disabled real payments. GitHub Actions Quality run #19 (`46072813060`) passed for commit `36469101d90eb632114d3f572fdca6e57a526553`.

V3 staging deployment `4fead69f24b64f4e9b137a00e7916300` serves application `0.5.0` at <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev>. Real checks returned `/health` 200, D1-backed `/ready` 200, `/api/v1/version` 200 with the deployed commit, `/api/v1/services` 200 with Financial Core available and payments disabled, OpenAPI 200 with 28 paths, protected financial routes 401 without credentials, unknown route 404, unsupported method 405 and rejected CORS 403.

### 16.5 Remaining integration boundaries and Stage 06 readiness

1. Deferred Stage 04 Telegram credentials are still absent, so authenticated financial transactions were verified in workerd integration tests but not through a real Telegram-authenticated staging session. The deployed boundary fails closed with 401/503 as applicable.
2. No AI/provider contract currently supplies real usage or provider prices. Therefore no fake production pricing version was seeded; Stage 07+ integrations must publish an Owner-approved version before real reservations are created.
3. Real payment provider verification, webhooks, refunds/disputes and revenue recognition remain disabled until a later Owner-approved payment integration. The lifecycle and idempotent adapter boundary are ready.
4. Production reconciliation policy, accounting/tax review, D1 restore drills and operator alert routing require Owner/legal review before real money or production users.

Stage 06 Design System can consume the documented balance, subscription, estimate and reservation contracts without embedding financial rules in the client. Stage 06 must not start and this branch must not merge until Owner review approves the draft PR.


### Stage 05 — Owner acceptance
Owner approved Financial Core implementation and deferred remaining integrations. PR #3 merged into main: `b4e452f19dad9212226b128fda8dc2c98e230226`. Real Telegram-authenticated financial flows, provider pricing, payments/refunds/disputes/revenue recognition, production accounting/tax/reconciliation/recovery remain pending. Payments remain disabled. Stage 06 Design System may begin. Comprehensive audit remains deferred to integration/testing per Owner direction.

## 17. Development Stage 06 — Design System

Status on 28.11.2026: **Partial; implementation, supplied asset technical audit and automated gates pass; Owner provenance/dark-token decisions and real-browser visual audit remain pending.** No product frontend, backend business rule, database, Cloudflare resource or production deployment was added or changed.

### 17.1 Architecture and packages

- `@yuristim/design-tokens` is the framework-neutral source for approved brand/light/dark/semantic colors, typography, spacing, radii, shadows, motion durations, breakpoints and layout dimensions. CSS custom properties expose the same source to every client.
- `@yuristim/ui` is the shared React layer for Web, Telegram Mini App and Admin Panel. It uses typed composition, Radix primitives, Lucide outline icons, Motion adapters and Tailwind CSS utilities without embedding account, AI or Financial Core business logic.
- `@yuristim/design-preview` is a Vite component catalog instead of a full product application. It presents tokens, Light/Dark/System controls, UZ/RU/EN switching, responsive navigation, components, feedback states and asset availability in one review surface.
- Bot clients remain native; the package exports the same UZ/RU/EN brand and feedback translations for reuse. Platform-specific behavior is isolated behind theme, Telegram viewport, haptic and asset adapters.

The package version is `0.6.0`. Public imports are intentionally routed through each package root; product applications must not import internal component files.

### 17.2 Implemented component and platform contracts

| Area | Implemented contracts |
|---|---|
| Primitives | Button (36/44/52 and icon), Input, Textarea, SearchField, Card |
| Interaction | Composer, Modal, Sheet, Dropdown, Switch, Tabs, SegmentedControl |
| Navigation | Sidebar 280/72, mobile sheet max 340/85%, Header 56/64, Lite/Pro selector, local navigation, profile control |
| Layout | Mobile-first 4/8/12-column grid, AppShell, skip link, responsive padding/gutters, safe-area and Telegram viewport wrappers |
| Theme | Light/Dark/System, local device preference, `prefers-color-scheme`, Telegram theme adapter, no-flash boot script, reduced-motion-safe transition |
| Localization | Typed Uzbek/Russian/English common, navigation, theme, model and feedback strings |
| Motion | Approved duration tokens, CSS/Motion reduced-motion policy and optional Telegram haptic adapter |
| Feedback | Loading, skeleton, empty, error, offline, success, insufficient credits, access denied and maintenance |
| Assets | Original logo source, 512 WebP/256 PNG sticker variants, kebab-case/duplicate/source/weight validation and policy-aware Asset Registry |

Only `Lite` and `Pro` are exposed as model labels. There is no global bottom navigation. CSS safe-area variables and 44 px touch targets are applied at the shared layer. Focus-visible styles, keyboard-compatible Radix behavior, labels, live regions and a skip link support the WCAG 2.2 AA target.

### 17.3 Decisions made during implementation

1. The custom Vite catalog was selected as the Storybook-equivalent preview because it adds no separate documentation tree and exercises the exact production package/build path.
2. №079 is the provisional canonical dark palette. The conflicting №086 prototype palette is not mixed into the implementation and still requires explicit Owner resolution.
3. Theme preference is device-local by design; it is not written to the account API. System is the default and an inline bootstrap script prevents an initial wrong-theme flash.
4. The supplied sticker archive (`SHA-256 f943995b…`) contains the original logo plus 11 stickers. The exact original JPEG (`SHA-256 2a61ce2f…`), a transparent 1024 PNG, runtime 512 WebP and 256 PNG fallbacks were retained. All 512 WebP files are 1:1, alpha-enabled and ≤100 KB. `special-login` and `secure-login` remain packaged for provenance but are policy-prohibited because №050 permits Telegram-only authentication.
5. The supplied historical mockup archive (`SHA-256 1d3531b4…`) was not imported into runtime code: it contains fake device chrome, `Chat/Work` labels and password/six-digit login flows that conflict with №050/078/084. It served only as a visual reference.
6. No separate animation binary archive was available or required. Approved animation behavior is implemented code-first through CSS/Motion duration and reduced-motion contracts; no animation was fabricated.
7. Financial values and availability remain server-authoritative. Feedback components accept already-authorized display data and contain no credit calculation or feature-flag bypass.

### 17.4 Development and quality evidence

Run `pnpm design:dev` for the catalog, `pnpm design:build` for its production bundle and `pnpm design:preview` to serve the built catalog. Root `pnpm build` now builds both the unchanged API Worker bundle and the catalog.

Final local gates:

| Check | Result |
|---|---:|
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate && pnpm db:migrate:local` | passed; 6 ordered migrations, no new migration |
| `pnpm test:api` | passed: 60 tests |
| `pnpm test:design` | passed: 15 tests in 5 files |
| `pnpm test:workflow` | passed: 4 tests |
| `pnpm build` | passed; Worker dry run + catalog build (397.65 kB JS, 125.92 kB gzip; 35.79 kB CSS, 7.45 kB gzip) |
| `pnpm security:secrets` | passed; 153 tracked files scanned |
| `pnpm audit --prod --audit-level=high` | passed; no known vulnerability |

Design tests cover exact tokens and primary-theme contrast, component state/keyboard behavior, theme resolution, translation parity, asset validation, representative axe-core rules, skip-link/grid/safe-area contracts and the absence of a global bottom navigation. The axe `color-contrast` browser rule is disabled only in jsdom; equivalent approved token pairs have programmatic contrast assertions.

### 17.5 Preview, blockers and Stage 07 readiness

The catalog production build is functional and can be reviewed locally at `pnpm design:dev`. It shows the original logo, audited sticker gallery and policy labels alongside the emerald token palette, component states, Lite/Pro navigation, Light/Dark/System and UZ/RU/EN controls, responsive shell and all feedback patterns. No public/staging preview was deployed because Stage 06 does not authorize new Cloudflare resources or a production product frontend.

Remaining blockers:

1. Owner must confirm original logo/sticker ownership and licence provenance. Technical dimensions, alpha, file weight, naming and archive hashes are verified.
2. Owner must choose the final dark palette between №079 and №086; №079 remains the explicit provisional source.
3. The current execution image has a broken Chromium installation, so real-browser screenshot, Playwright, 200% zoom/400% reflow and cross-browser screen-reader audits were not run. Automated DOM, axe, responsive-contract and production-build tests passed, but this is not presented as a completed visual accessibility audit.
4. Inter font files are not bundled; non-Apple clients use installed Inter when available and fall back to the approved system stack. Font licensing/loading can be finalized with the first product frontend.

Stage 07 can consume tokens, shared components, `Lite`/`Pro` model selection, composer, loading/progress/error/insufficient-credit states and reduced-motion adapters without owning UI primitives. AI provider execution, conversation state, streaming and Financial Core settlement were not started. Stage 07 must not start and this branch must not merge until Owner review approves the draft PR.


### Stage 06 — Owner acceptance
Owner approved Design System implementation. PR #4 merged into main: `94ff9ef82ca962c8d777ab401b13f9edb0f7f372`. Owner confirmed decision 079 dark palette as authoritative over conflicting 086 examples. Asset ownership/licence provenance remains pending and must be resolved before public distribution; Inter font integration deferred to Stage 12; real browser accessibility audit deferred to Stage 15; no public component preview deployment. Stage 07 Yuristim AI may begin. Comprehensive audit remains deferred per Owner direction.

## 18. Development Stage 07 — Yuristim AI

Status on 28.11.2026: **Partial — backend foundation, synthetic regression suite, V3 migrations, deployment and public endpoint verification are complete; the real Gemini probe did not pass.** The bounded Google provider request ended with `SERVICE_UNAVAILABLE` / cancellation at the 45-second timeout after the request contract was aligned with the official Interactions API. OpenAI credentials, approved provider pricing, R2 and a durable background queue are not available, so the affected capabilities remain fail-closed. Stage 08 has not started.

### 18.1 Architecture and provider boundaries

- `@yuristim/ai` owns provider-neutral request/result/stream contracts, prompt-injection guards, safe legal-response notices and the official REST adapters. `GeminiInteractionsAdapter` uses Google Gemini Interactions API with `store: false`; `OpenAIResponsesAdapter` uses OpenAI Responses API with `store: false`. Provider credentials are optional Worker secret bindings and are never read from repository files.
- The only user-visible model names are `Lite` and `Pro`. D1 `ai_model_registry` maps them to Google and OpenAI provider model IDs, versioned maximum-output configuration, streaming state and Financial Core price keys. Admin model changes require Owner role plus recent TOTP. Free/Pro tariff state never changes model eligibility: credit, technical limits and provider readiness are evaluated separately.
- `apps/api/src/services/ai.ts` executes the guarded pipeline: authenticated active account → account-owned conversation → feature/model/provider checks → conservative unit estimate → Stage 05 credit reservation → provider call or SSE → provider-reported usage → idempotent settlement → history/usage event. Missing pricing, secret or usage fails closed. An uncertain provider outcome is marked `reconciliation_required`; the reservation is retained until reconciliation/expiry rather than silently releasing possibly incurred cost.
- Legal answers are always returned as `unverified`, with an explicit caution and an empty verified-citation collection. Stage 07 does not promote model-generated citations. Verified citations and authoritative retrieval remain the Stage 08 Legal Knowledge Base contract.
- Provider tools are not passed through from users. The tool registry response lists document analysis/comparison as blocked by storage, legal lookup as Stage 08 pending and Deep Research as Stage 10 pending. Durable background execution is blocked until Queue/Workflow billing and architecture are authorized.

### 18.2 D1 migrations and data isolation

Migrations `0007_yuristim_ai.sql` and `0008_seed_ai_foundation.sql` introduce strict, indexed tables for model registry, prompt versions, conversations, messages, idempotent runs, consent-bound memories, tool progress, document/version metadata, citations and append-only usage events. All user records include `account_id`; repository queries require both account and object identifiers to prevent cross-account access. Temporary conversations receive a 24-hour deletion deadline and the hourly Worker task redacts message content before soft deletion.

The seed enables the guarded AI execution flag and registers current configurable provider model IDs, but **does not seed provider pricing**. Real user generations therefore remain closed until Owner-approved Gemini/OpenAI price items and verified currency inputs are activated through Financial Core. No fake price, credit, revenue, citation or provider result is created.

### 18.3 API surface

All routes below are under `/api/v1`, use the standard response envelope and default-deny authentication unless explicitly marked as an operational probe.

| Method | Route | State |
| --- | --- | --- |
| GET/POST | `/ai/conversations` | List/search and create Lite/Pro, temporary or persistent conversations |
| GET/PATCH/DELETE | `/ai/conversations/:conversationId` | History, rename, archive, memory preference and soft deletion |
| POST | `/ai/conversations/:conversationId/messages` | Non-stream generation with idempotency and financial settlement |
| POST | `/ai/conversations/:conversationId/stream` | SSE delta/stop/error/completion contract with final settlement |
| PATCH/POST | `/ai/conversations/:conversationId/messages/:messageId` and `/regenerate` | User edit version and controlled regeneration |
| POST | `/ai/runs/:runId/stop` | Persisted cancellation request; stream polls and cancels provider reading |
| GET/POST/DELETE | `/ai/memory` | Explicit-consent persistent memory and user deletion |
| GET | `/ai/models`, `/ai/tools`, `/ai/voice/capabilities`, `/ai/legal-sources/status` | Safe capability discovery without secrets or fake availability |
| POST | `/ai/documents/create` | D1 draft/version foundation; export remains blocked |
| POST | `/ai/documents/upload`, `/ai/documents/:id/export` | Fail-closed while private R2 is unavailable |
| GET/PATCH/POST | `/admin/ai/*` | TOTP/RBAC model registry, prompts, usage and emergency disable |
| POST | `/ops/ai/gemini/probe` | Staging-only, fixed-content, separately secret-authenticated and rate-limited real provider health probe; not a user auth bypass |

### 18.4 Security and privacy

- Sessions, CSRF, active-account checks, request-body limits and CORS from Stage 03–04 are preserved. AI generation adds per-account D1 rate limits and requires an `Idempotency-Key` before any external execution.
- High-risk prompt-injection patterns are rejected server-side. Provider tools are absent from ordinary Lite/Pro requests, so user content cannot authorize arbitrary execution. Conversation/message/memory queries are account-scoped and cross-tenant access returns not found.
- Provider responses use a 25-second abort signal. SSE supports client disconnect, provider cancellation and persisted stop requests; because a remote provider may already have incurred cost before cancellation, unknown-usage runs are held for reconciliation. D1 timeouts retain the Stage 03 limitation: they bound Worker waiting but cannot guarantee cancellation of an already accepted remote database operation.
- Prompts, document contents, conversation contents, authorization headers, Telegram data and API keys are excluded from structured logs. OpenAI and Gemini request persistence is disabled. Emergency model disable requires Owner + TOTP and writes a security event containing only a reason hash.

### 18.5 Testing and operational state

Local Cloudflare Workers tests currently report **72 passed, 0 failed** before the staging deployment pass. The suite covers official provider request privacy, provider-secret fail-closed behavior, prompt-injection rejection, authentication, CSRF, tenant isolation, conversation lifecycle/search, explicit memory consent/deletion, Pro without OpenAI, Lite reservation/usage/settlement/idempotency, SSE final settlement, the protected operational probe boundary, blocked R2 upload, migrations, constraints, append-only records and all previous Auth/Financial regressions. MSW Cloudflare outbound mocks are synthetic and are not described as real Gemini/OpenAI results.

GitHub Actions Quality run [`46137409745`](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/actions/runs/46137409745) passed for commit `ae6b32e37fdf62b2249c26fa454da1200a6b9c74`: formatting, lint, typecheck, local migration, development smoke test, all tests, build, tracked-file secret scan and production dependency audit succeeded. D1 migrations `0007` and `0008` are recorded on staging; `PRAGMA foreign_key_check` returned zero violations, while the absence of an active `ai.*` pricing item keeps real user execution closed.

V3 deployment `e44cb6f9-fc04-45b8-bdd7-31b714a43ce3` (Worker version `f1e34af4-cb5e-4043-a418-c00a39d6b0c1`) serves application `0.7.0` at <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev>. Real checks returned `/health` 200, D1-backed `/ready` 200, `/api/v1/version` 200 with the deployed commit, `/api/v1/services` 200 with Yuristim AI `coming_soon` and documents disabled, OpenAPI 200, and protected `/api/v1/ai/models` 401 without credentials. The separately secret-authenticated real Gemini probe returned 503 after its bounded provider timeout; it is **not** counted as passed and no provider output or cost was represented as real.

V3 resource audit reconfirmed Worker `yuristim-api-v3-staging` and D1 `yuristim-db-v3-staging`; all previous Workers and D1 databases remain unchanged. Only `GEMINI_API_KEY` and the operational probe credential were added as Worker Secrets; no OpenAI secret was added. R2 still returns Cloudflare code `10042` and was not enabled. No Queue, Workflow, Vectorize or paid monitoring resource was created. The repository retains its full-SHA/approved-branch manual staging workflow and GitHub `staging` environment boundary; this deployment used the connected Cloudflare API because the cloud-browser GitHub session was not authenticated.

### 18.6 Blockers and Stage 08 readiness

1. Gemini credentials are present only as a Cloudflare Secret, but the bounded real provider probe timed out/cancelled and remains unverified. Lite user execution must remain fail-closed until provider connectivity and an approved price version both pass.
2. OpenAI API key is absent; Pro architecture is implemented but provider execution remains fail-closed.
3. Owner-approved provider prices are absent; real user AI calls cannot create a financially valid reservation yet. The isolated operational Gemini probe does not create user credits or revenue and is used only for the explicitly authorized staging connectivity check.
4. R2 is disabled, so PDF/DOCX/DOC/TXT/image upload, OCR inputs and PDF/DOCX export cannot be enabled. Existing D1 text-draft/version metadata is not a substitute for private file storage.
5. Durable background jobs require Queue/Workflow authorization; no paid resource was enabled. Voice adapters expose a closed capability contract until a provider/security/cost decision is approved.
6. Stage 08 can consume the model/prompt registry, account-isolated chat context, citation verification states and legal-source status contract. Stage 08 must not begin until Stage 07 Owner review and merge.


### Stage 07 — Owner acceptance
Owner approved the partial AI backend implementation. PR #5 merged into main: `debdde7c56f7d2396b167e74b407cb3cd0c0f9ed`. Gemini operational timeout, OpenAI credentials and verified provider pricing deferred to Stage 15; R2, document analysis/creation and voice execution to be completed by Stage 15; Queue/Workflow activation as needed in later stages subject to authorization. Real user AI execution remains disabled until prerequisites are verified. Stage 08 Legal Knowledge Base may begin. No production authorization; comprehensive audit deferred per Owner direction.

## 19. Development Stage 08 — Legal Knowledge Base

Status on 28.11.2026: **Partial — the verified registry, versioned D1 schema, real FTS5 search, citations, AI retrieval boundary, administration APIs, local quality gates, V3 migrations and deployment are implemented. The complete legislation corpus, automatic full-document ingestion and semantic Vectorize search are not enabled.** Stage 09 has not started.

### 19.1 Architecture and trust model

- `@yuristim/knowledge` owns framework-neutral legal authority/status/completeness types, the exact official-domain allowlist, safe FTS query construction, citation context formatting and the fail-closed semantic-search state.
- `D1LegalKnowledgeRepository` separates database access from HTTP transport. It uses prepared statements and the existing Stage 03 timeout/cancellation policy for source status, effective-date document selection, FTS retrieval, bounded manual imports, ingestion history, quarantine review and reindexing.
- Legal sources are classified as normative registry, judicial authority or official publisher. Documents separately identify normative force, judicial practice and official guidance. A source being official does not turn metadata, commentary or court-practice listings into normative text.
- Versions carry `current`, `historical`, `repealed`, `future` or `quarantined` status, effective date range, source/content hashes, verification state and `full`/`partial`/`metadata_only` completeness. Search never mixes a version outside the requested `asOf` date and excludes quarantined/unverified content.
- AI-grade retrieval excludes `metadata_only` rows. Lite and Pro receive at most five verified D1 passages plus canonical citation metadata. Generated AI text remains `unverified`; only citations resolved from the Legal Knowledge Base are stored as `verified`. No model-generated law or citation is promoted automatically.
- Semantic retrieval is explicitly `blocked_vectorize_not_authorized`; D1 FTS5 remains operational. Vectorize, R2, Queue and Workflow adapters are future boundaries only, and no paid resource was created.

### 19.2 Database, ingestion and update engine

Migrations `0009_legal_knowledge_base.sql` and `0010_seed_verified_legal_sources.sql` add strict/indexed tables for sources, documents, versions, provisions, relations, ingestion runs, change events and quarantine, plus a trigger-maintained D1 FTS5 index. Foreign keys, one-current-version uniqueness, version date checks, source/external-ID uniqueness and provision path uniqueness are enforced.

The initial verified import intentionally contains only **4 real official records**:

| Official source | Imported record | Completeness |
| --- | --- | --- |
| [Lex.uz](https://lex.uz) | Oʻzbekiston Respublikasi Konstitutsiyasi, current 25.07.2026 version; verified 1, 2 and 15-moddalar | `partial` |
| [Sud.uz](https://sud.uz/la/plenum-la/documents-civil-la/) | Oliy sud Plenumi civil-practice decisions №35/2020, №20/2024 and №18/2026 | `metadata_only` |

The database therefore contains 2 sources, 4 documents, 4 verified versions, 6 indexed provisions/metadata rows and 2 completed manual ingestion runs. This is a functional verification corpus, **not the complete Uzbek legislation database**. Sud.uz listing entries are searchable only when `includeMetadata=true` and are never supplied as AI-grade legal text.

Lex.uz and Sud.uz were checked as official sources. Lex.uz exposes official documents and RSS/update metadata, but an explicit bulk automated-ingestion permission/API contract was not established during this stage. Sud.uz public Plenum paths are available, but full-document extraction still requires a stable reviewed adapter. Accordingly, both sources use `manual_verified`, `auto_sync_enabled=0`; hourly and daily scheduler boundaries exist but safely skip remote fetching until access/format approval. No access restriction, robots rule or rate control is bypassed.

### 19.3 API, administration and AI integration

Authenticated user routes:

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/v1/legal/status` | Registry counts, FTS and semantic/ingestion availability |
| GET | `/api/v1/legal/search` | Rate-limited verified FTS5 search with type, authority and effective-date filters |
| GET | `/api/v1/legal/documents/:documentId` | One verified version effective at the requested date |
| GET | `/api/v1/ai/legal-sources/status` | Stage 07 compatibility and verified-source availability |

Administration below `/api/v1/admin/legal` requires an authenticated admin role plus recent TOTP. Source/run/quarantine reads allow `admin`; imports, reindex and quarantine decisions require `owner` or `super_admin`. Manual import accepts only bounded validated content for the registered exact HTTPS domain, computes hashes server-side and writes document/version/provisions/run atomically through D1 batch. It does not fetch arbitrary user-provided URLs.

Search is server-side feature controlled by `legal_knowledge_search`; client headers cannot enable it. `legal_semantic_search` remains disabled. FTS input is normalized and each token is quoted before `MATCH`, so raw SQLite/FTS operators are never executed. Search is limited to 25 rows and 30 requests/account/minute.

The Stage 07 generation pipeline retrieves legal context before credit estimation, includes that context in the billed provider input estimate, binds citation identity/version/provision into the AI request hash and stores verified citations after successful settlement. Missing relevant material produces an explicit “verified source not found” instruction rather than a fabricated legal answer.

### 19.4 Testing, staging and operational evidence

Final local quality gates:

| Check | Result |
| --- | ---: |
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate` | passed, 10 ordered migrations |
| `pnpm test:api` | passed: 87 tests |
| `pnpm test:design` | passed: 15 tests |
| `pnpm test:workflow` | passed: 4 tests |
| `pnpm build` | passed: Worker dry run and Design Preview production build |
| `pnpm security:secrets` | passed |
| `pnpm audit --prod --audit-level=high` | passed, no known high/critical vulnerability |

The new suite covers registry counts, verified citation shape, current/effective-date selection, metadata isolation, feature-flag enforcement, authentication/RBAC/TOTP import, exact-domain SSRF protection, FTS/SQL injection input, FTS triggers/reindex, migration tracking, foreign keys, unique current versions, semantic fail-closed state and all previous backend/design/deployment regressions.

Staging migrations `0009` and `0010` are recorded on `yuristim-db-v3-staging`. Remote verification returned 2 sources, 4 documents, 4 verified versions, 6 provisions, 6 FTS rows, a real FTS match for Constitution 2-modda and zero foreign-key violations. The existing `yuristim-api-v3-staging` Worker deployment `a065e49b73bf4b52aeec7111428679b8` (Worker version `a065e49b-73bf-4b52-aeec-7111428679b8`) serves repository commit `0c1a58030fe47e120505015f66ae40e8d51e6c3d` at <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev>. The schedule contains weekly credits, hourly maintenance/update checks, daily CBU sync and daily legal sync boundaries.

Real staging checks returned `/health` 200, D1-backed `/ready` 200, `/api/v1/status` 200 with `legal_knowledge_base`, `/api/v1/version` 200 with application `0.8.0` and the exact commit, `/api/v1/services` 200 with Legal Knowledge available, OpenAPI 200 with five legal paths, protected legal status/search 401 without a session, unknown route 404, unsupported method 405 and rejected untrusted CORS 403. Authenticated legal search was verified through workerd integration tests and direct staging D1 FTS because no real Telegram-authenticated staging session is available. No other Worker or D1 database was written.

### 19.5 Blockers and Stage 09 readiness

1. The full Constitution and the remaining codes, laws, presidential/cabinet acts and Plenum texts are not imported. A source-owner-approved API/feed/bulk-access method, parser fixtures, integrity sampling and operational rate policy are required before automatic population.
2. Hourly change checks and daily synchronization are wired to bounded scheduled adapters but remote fetch is deliberately skipped while source `auto_sync_enabled=0`. This is not presented as completed continuous synchronization.
3. Vectorize and an approved embedding provider are absent; semantic retrieval/reranking remains blocked. Lexical D1 FTS5, metadata filters and authority/effective-date ranking continue without it.
4. R2 is unavailable for immutable raw snapshots and large source artifacts. Current verified text/hash/version rows fit D1, but this is not a substitute for the approved long-term evidence archive.
5. Gemini connectivity, OpenAI credentials and provider pricing remain the accepted Stage 07 blockers. Legal retrieval works independently, while real Lite/Pro generation remains fail-closed under the existing prerequisites.

Stage 09 Yurist topish can consume the shared official-source/citation contracts without changing Authentication, Financial Core or AI provider boundaries. This branch must remain unmerged until Owner review, and Stage 09 must not start before that approval.


### Stage 08 — Owner acceptance
Owner authorized proceeding to Stage 09 and acceptance of the partial Legal Knowledge Base foundation. PR #6 merged: `e49f65f9f964485ab81aafdba283734b1208d907`. Full legal corpus, authorized Lex.uz/Sud.uz bulk access and stable parsers, automatic ingestion/update, Vectorize/embeddings, R2 evidence archive and authenticated end-to-end tests remain open. Investigate authorized source access early; resolve production-critical coverage and verification before launch. Stage 07 blockers remain. Stage 09 Lawyer Directory may begin. No production authorization.

## 20. Development Stage 09 — Yurist topish

Status on 29.11.2026: **Partial — professional registration/profile, manual verification workflow, verified-only directory, deterministic recommendation foundation, favorites, contact metrics, reviews, cabinet analytics, complaints/moderation/appeals, migrations, automated gates and V3 deployment are implemented. Private verification-document upload and provider-backed AI reranking remain fail-closed.** Stage 10 has not started.

### 20.1 Architecture and trust boundaries

- `@yuristim/lawyer` owns the exact 20 approved specialization codes, UZ/RU/EN locale contracts, critical-profile-change rules, safe directory query normalization, issue-to-specialization matching and explicit storage/provider capability states. It contains no HTTP or D1 code.
- `D1LawyerRepository` owns prepared database operations for profiles, verification, directory queries, favorites, contact events, reviews, complaints, moderation, appeals and cabinet/admin statistics. HTTP routes validate input and enforce authentication, CSRF, rate limits, feature flags and RBAC/TOTP before calling it.
- Registration reuses an existing active Yuristim account. There is one professional profile per account. Only `verification_status=verified`, `directory_status=active` profiles whose verified revision equals the current profile revision can appear publicly.
- Changes to professional type, name, status, region or licence identity automatically hide the profile and require reverification. A database trigger independently enforces this rule if a future code path bypasses the service layer.
- Public directory projections deliberately exclude account IDs, licence identifiers, verification case/document records and moderation evidence. Private-document upload returns `FEATURE_DISABLED` while R2 is unavailable; D1 is not used as an unsafe file substitute.
- Recommendation first maps the submitted issue to the approved registry and queries only current verified profiles. Provider reranking is reported as `blocked_provider_prerequisites`; it never invents a professional and ordinary search/filtering remains independent of AI providers.

### 20.2 Database and service behavior

Migrations `0011_lawyer_directory.sql` and `0012_seed_lawyer_directory.sql` add 16 strict/indexed tables for specializations, professional profiles/languages, verification cases/documents/actions, favorites, views, contact events, reviews/history/replies, complaints, moderation and appeals. Eight append-only triggers protect verification actions, contact events, review history and moderation actions. Foreign keys, one-profile-per-account, one primary specialization, one active review per reviewer/profile and one appeal per moderation action are database-enforced.

Exactly 20 specializations from decision №025 are seeded in Uzbek, Russian and English. No real professional, rating, review, contact, client or service-completion record is seeded. Contact clicks are idempotent metrics and explicitly return `serviceConfirmed: false`; a contact action is required before review creation, but it is not proof that legal service was delivered. Self-review and duplicate active reviews are rejected.

Verification remains manual: an applicant submits the current profile revision, and an Owner/Super Admin/Admin with a recent TOTP can approve or reject it with a reason. Rejection, resubmission, revocation and every decision are retained in audit history. Moderators can record reasoned warnings, restrictions, blocks, verification revocation and review hide/restore actions; professionals can appeal, and privileged admins decide appeals. Cabinet statistics expose only views, contact clicks, favorites, review count and average rating for 7/30/90-day windows and do not label them as clients.

### 20.3 API surface

All routes use `/api/v1`, the standard response envelope and server-side feature enforcement. Specialization discovery is public; directory and all account actions require an authenticated active account. Administrative routes additionally require RBAC and recent TOTP.

| Area | Routes |
| --- | --- |
| Registry/directory | `GET /lawyers/specializations`, `GET /lawyers/directory`, `GET /lawyers/directory/:profileId`, `POST /lawyers/directory/:profileId/view` |
| Recommendation | `POST /lawyers/recommendations` |
| Professional | `POST /lawyers/professional/registration`, `GET/PATCH /lawyers/professional/profile`, `POST /lawyers/professional/verification/submit`, `GET /lawyers/professional/cabinet` |
| Private documents | `POST /lawyers/professional/verification/documents` — fail-closed while R2 is disabled |
| Favorites/contact | `GET /lawyers/favorites`, `PUT/DELETE /lawyers/favorites/:profileId`, `POST /lawyers/directory/:profileId/contact` |
| Reviews | `GET/POST /lawyers/directory/:profileId/reviews`, `PATCH/DELETE /lawyers/reviews/:reviewId`, `PUT /lawyers/reviews/:reviewId/reply` |
| Trust/safety | `POST /lawyers/complaints`, `POST /lawyers/appeals` |
| Administration | `/admin/lawyers/verifications`, `/complaints`, `/appeals`, `/moderation/actions`, `/statistics` and decision endpoints |

OpenAPI application version is `0.9.0`. The service registry reports `lawyers` as available, while private document storage and provider-backed recommendation enhancement expose their blocked prerequisites rather than fabricated results.

### 20.4 Testing, staging and operational evidence

Final local gates for the deployed code tree:

| Check | Result |
| --- | ---: |
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate && pnpm db:migrate:local` | passed; 12 ordered migrations |
| `pnpm test:api` | passed: 92 tests |
| `pnpm test:design` | passed: 15 tests |
| `pnpm test:workflow` | passed: 4 tests |
| `pnpm build` | passed: Worker dry run and Design Preview production build |
| `pnpm security:secrets` | passed; no known secret pattern |
| `pnpm audit --prod --audit-level=high` | passed; no known vulnerability |

The Stage 09 suite covers 20-specialization seeding, verified-only visibility, private-field exclusion, R2 fail-closed behavior, manual TOTP-protected approval, filtered search, registry-bound recommendation, favorites, idempotent contact tracking, service-confirmation disclaimer, review prerequisites/uniqueness, complaints, reasoned moderation, critical-change reverification, append-only records and foreign-key constraints. All previous Backend, Authentication, Financial, AI, Legal Knowledge, Design System and deployment-policy regressions also pass.

GitHub Actions Quality run [#37](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/actions/runs/46192988109) passed for deployed source commit `b6abf7902cc05396ae967c45476ce87462e2360d`: formatting, lint, typecheck, migration/local D1, development smoke test, all tests, build, secret scan and dependency audit succeeded.

Staging D1 records migrations `0011` and `0012`; remote checks returned 16 Lawyer Directory tables, 20 active specializations, 8 append-only triggers and zero foreign-key violations. Existing Worker deployment `99491e40-4053-4b5d-8066-e661ad19c5e9` (version `da2623cd-8493-47cf-91fd-780126ce10b8`) serves application `0.9.0` and exact deployed commit `b6abf7902cc05396ae967c45476ce87462e2360d` at <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev>.

Real staging checks returned `/health` 200, D1-backed `/ready` 200, `/api/v1/version` 200, `/api/v1/status` 200, `/api/v1/services` 200 with Yurist topish available, `/api/v1/lawyers/specializations?locale=uz` 200 with 20 entries and OpenAPI 200. Protected directory access returned 401 without a session; unknown route returned 404, unsupported method 405 and an untrusted CORS origin 403. Authenticated professional and moderation flows were verified with synthetic workerd integration data, not represented as real staging users.

No new Worker, D1, R2, Queue, Workflow, Vectorize or paid service was created. Only `yuristim-api-v3-staging` and `yuristim-db-v3-staging` were written. The five legacy Workers and four legacy D1 databases remain present and were not modified.

### 20.5 Remaining blockers and Stage 10 readiness

1. Cloudflare R2 still returns code `10042` (not enabled). Identity/licence/evidence file upload must remain blocked until the Owner explicitly enables billing and a private bucket, retention policy, malware/file validation and signed-access rules are approved.
2. Gemini connectivity, OpenAI credentials and approved provider pricing remain the accepted Stage 07 blockers. The deterministic verified-profile matcher works without them; provider-backed semantic reranking is not presented as active AI recommendation.
3. No real Telegram-authenticated staging session or real professional verification was used. End-to-end authenticated staging checks remain pending valid non-disclosed Telegram credentials and approved synthetic operator accounts.
4. The staging catalogue is intentionally empty until a real applicant is manually verified. No fake professional, rating or contact data was inserted.
5. Production launch still requires privacy/retention review for verification evidence, moderation operations and account deletion/export effects, plus a recovery drill and real accessibility/client integration tests.

Stage 10 Yuridik izlanish can reuse authenticated accounts, the Stage 05 reservation boundary, Stage 07 model gateway and Stage 08 verified legal retrieval without depending on Lawyer Directory state. This Draft PR must remain unmerged until Owner review, and Stage 10 must not begin before approval.


### Stage 09 — Owner acceptance
Owner approved partial Lawyer Directory backend. PR #7 merged into main: `980dee4938fc1fdd757816b63cce9c7ea5f867e8`. R2 private verification storage and provider-backed AI recommendation deferred until Stage 15 or earlier; authenticated Telegram E2E deferred to Stage 15. Real catalogue onboarding remains pending before launch; no fake profiles. Earlier blockers remain open. Stage 10 Research Engine may begin. No production or paid-resource authorization.

## 21. Development Stage 10 — Yuridik izlanish

Status on 29.11.2026: **Partial — account-isolated research workspace, Pro/budget gates, source/provider contracts, versioned schema, Financial Core boundary, administration controls, local tests and V3 deployment are implemented. Real OpenAI research execution and durable background processing remain fail-closed because approved OpenAI credentials/pricing and Queue/Workflow are absent.** Stage 11 has not started.

### 21.1 Architecture and execution safety

- `@yuristim/research` owns framework-neutral Source Finder, Deep Research and Academic Research modes; APA/OSCOLA/Chicago/GOST citation contracts; the 3 concurrent job, 50 MB/file and 10 files/upload limits; bounded provider response handling; source normalization; and explicit infrastructure states.
- `D1ResearchRepository` separates prepared D1 operations from HTTP transport. Projects, folders, tags, memory, plans, jobs, checkpoints, source links, reports, versions, notes, citation audits and exports are scoped by `account_id`; cross-account reads return `404`. Database triggers reject cross-account links throughout the plan/job/report/note/organization graph.
- A new research plan requires an active Pro subscription. Existing projects remain readable/manageable after Pro expiry. Daily lifecycle processing moves expired subscriptions to `read_only`, then archive after the configured grace boundary, and expires file references after 90 days while report text/metadata remain retained.
- Planning records the selected mode, topic, clarification, geography, period, source types, citation style, source target and estimated units. Cost estimation uses the existing versioned `research.openai.reasoning` price key. Missing verified pricing records a visible `blocked` plan rather than inventing a price.
- Approval rechecks active Pro, the 3-job limit, OpenAI secret, enabled Research model, `research_execution`, durable Queue binding and versioned price before calling the Stage 05 atomic reservation. The user-approved maximum cannot be exceeded. Approval and reservation are idempotent, so a retried request cannot create a second job or debit; Queue delivery failure releases only the reservation created by that request and marks the job failed. No hidden weaker-model fallback exists.
- Jobs expose only persisted `completedSteps/totalSteps`, discovered and verified source counts. Checkpoints and append-only job events support cancellation/retry foundations; synthetic percentages are not generated. Cancelling a queued job immediately settles it at zero actual cost and returns the unused reserve, while running work enters `cancel_requested` for an executor to checkpoint and settle actual usage. Since Queue/Workflow is not authorized, staging does not execute jobs.
- OpenAI Responses adapter sends the exact admin-configured model and `high`/`max` reasoning, disables provider storage, requires provider usage metadata and never substitutes Gemini. OpenAI execution is not activated in staging.
- Manual staging deployment accepts only a full 40-character commit SHA that exists on GitHub and belongs to `development/stage-10-research-engine`; workflow inputs enter the shell only through a validated environment variable, and the GitHub `staging` environment remains the approval boundary.

### 21.2 Sources, verification and reports

The source registry contains six explicit adapters/boundaries:

| Source | State | Trust/usage boundary |
| --- | --- | --- |
| OpenAlex | enabled metadata adapter | Bounded public metadata search; no full-text claim |
| Crossref | enabled metadata adapter | DOI/publisher/abstract metadata; retraction remains `indeterminate` unless verified |
| Semantic Scholar | enabled metadata adapter | Shared-throttle metadata search; optional key is secret-only |
| Unpaywall | disabled pending contact email | DOI open-access lookup only; no paywall bypass |
| Legal Knowledge Base | enabled curated boundary | Only Stage 08 verified versions/provisions |
| Lex.uz | enabled official-link boundary | No unapproved scraping or access-control bypass |

Provider responses are streamed into a bounded 2 MB parser; declared or actual oversized bodies are cancelled. Normalized sources record `metadata`, `abstract` or `full_text` scope, so an abstract-only source cannot be represented as fully reviewed. Conservative verification records DOI syntax, author/publisher presence, HTTPS location, retraction state and review scope without pretending that a stored URL was fetched. DOI/provider-ID deduplication and append-only source checks are available. Citation text is built only from stored source fields. No paper, author, DOI, legal rule or quotation is synthesized by the source layer.

Report tables support source collection, analytical report, literature review, legal comparison, bibliography and research-gap types with appendable Markdown versions and content hashes. User edits append a new immutable version. TXT/Markdown/BibTeX/RIS inline exports use stored report/source metadata and append a citation audit; PDF/DOCX and private uploaded files return `FEATURE_DISABLED` until private R2 is authorized. A completed report with at least one included, verified and non-retracted source is required before any export is returned.

Direct public-API connectivity probes on 29.11.2026 returned valid HTTP 200 metadata responses from OpenAlex and Crossref. Semantic Scholar returned HTTP 429, confirming that shared public throttling must be treated as a retryable provider limit rather than fabricated success. No probe response was stored or represented as a completed research result. Adapter behavior, bounded parsing and normalization were also tested with deterministic synthetic HTTP fixtures.

### 21.3 API and administration

All user routes require an authenticated active account and server-side CSRF/session controls. Workspace routes are independently feature-controlled; plan creation additionally requires Pro. Administration requires RBAC plus a recent TOTP, and model/source mutation or emergency stop is Owner-only.

| Area | Routes |
| --- | --- |
| Capabilities | `GET /api/v1/research/capabilities` |
| Workspace | project list/create/read/update/archive; consent-bound project memory; project library; folders, tags, organization; note list/create/update/delete |
| Planning | `POST /api/v1/research/plans`, `GET /plans/:planId`, `POST /plans/:planId/approve` |
| Execution control | `GET /api/v1/research/jobs/:jobId`, `POST /jobs/:jobId/cancel` |
| Reports/export | report list/read/edit/version history; `POST /reports/:reportId/exports`; `POST /api/v1/research/files` remains R2-blocked |
| Administration | `GET /api/v1/admin/research/status`, source registry reads/updates, model update, emergency stop |

Emergency stop disables the Research model and execution feature flag and writes an append-only audit event without retaining the operator's raw reason in general metadata. Source registry changes do not grant arbitrary URL access. OpenAPI application version is `0.10.1`; the service registry reports the research workspace as available while provider-backed execution and private storage expose their blocked prerequisites.

### 21.4 Database, testing and staging

Migrations `0013_research_engine.sql`, `0014_seed_research_foundation.sql` and `0015_research_workspace_hardening.sql` add strict/indexed registries and workspace/execution/report tables, full ownership constraints, append-only job/source/citation evidence, source trust metadata, folder/tag organization and safe initial feature states. They do not seed a research result, report, DOI, usage event, payment or revenue record.

Final local gates for the deploy candidate:

| Check | Result |
| --- | ---: |
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate` | passed; 15 ordered migrations |
| `pnpm test:api` | passed: 102 tests |
| `pnpm test:design` | passed: 15 tests |
| `pnpm test:workflow` | passed: 4 tests |
| `pnpm test:integration` | passed: 69 tests |
| `pnpm test:security` | passed: 15 tests |
| `pnpm build` | passed: Worker dry run and Design Preview production build |
| `pnpm security:secrets` | passed; no known secret pattern |
| `pnpm audit:dependencies` | passed; no known high vulnerability |

The Stage 10 regression suite covers approved modes/limits, all four citation styles, conservative source verification/deduplication, oversized provider bodies, Pro-only planning, explicit pricing blocker, account isolation, workspace organization/memory/notes, report versioning and verified-source exports, unauthenticated default deny, R2 fail-closed behavior, migration tracking, ownership triggers and DOI uniqueness. Synthetic fixtures remain test-only and are never represented as real research.

Staging D1 records migrations `0013`–`0015`. Remote verification returned the four workspace-hardening tables, 10 research ownership triggers, four new append-only source/citation triggers and zero foreign-key violations. No synthetic research result, report, source, financial transaction or user was inserted.

Existing Worker `yuristim-api-v3-staging` deployment `d6e4bbd4-7155-4d87-8244-58be690554d3` (version `dd44aeb5-4e2c-4015-a650-4146a5a6ff63`) serves application `0.10.1` and exact GitHub commit `6a02737b721c3611e7825f05080c57ead7aa5d9d` at <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev>. Existing D1 and secret bindings were preserved; observability, logs, traces and query-string redaction remain enabled.

Real staging checks returned `/health` 200, D1-backed `/ready` 200, `/api/v1/version` 200, `/api/v1/status` 200, `/api/v1/services` 200 and OpenAPI 200. Protected Research capabilities/projects returned 401 without a session; an unknown route returned 404, an unsupported method 405 and an untrusted CORS origin 403. No authenticated real-user research was executed. No Worker, D1, R2, Queue, Workflow, Vectorize or paid service was created.

### 21.5 Blockers and Stage 11 readiness

1. OpenAI secret and Owner-approved `research.openai.reasoning` price are absent. Real reasoning calls, usage settlement, report generation and AI-assisted editing remain disabled; Gemini is not used as a substitute.
2. Queue/Workflow authorization is absent. Durable parallel discovery, retry, checkpoint resume, notification and long-running cancellation execution remain blocked, even though their D1 state/contract boundaries exist.
3. R2 remains unavailable. Private 50 MB files, ten-file uploads, PDF/DOCX exports and the 90-day file lifecycle cannot execute; D1 does not store binary documents as a workaround.
4. Vectorize/embedding is absent. Stage 08 verified D1 FTS remains usable as a legal-source boundary, but semantic research reranking is not active.
5. OpenAlex and Crossref public connectivity was confirmed, while Semantic Scholar returned HTTP 429 under its shared throttle. No real OpenAI result or completed research was produced. Provider retry/backoff, provenance sampling and approved production request policies remain required before enabling discovery at scale.
6. Full report/editor/export execution depends on verified sources plus the blocked durable/AI/storage prerequisites. Database/API boundaries are present, but these functions are not represented as completed user-facing research.

Stage 11 Interaktiv huquqiy xizmatlar can reuse Authentication, Financial Core, versioned configuration and the verified Legal Knowledge Base independently of these research blockers. This Draft PR must remain unmerged until Owner review, and Stage 11 must not begin before approval.


### Stage 10 — Owner acceptance
Owner approved partial Research Engine backend foundation. PR #8 merged into main: `05dd56f8c40bb01210ee83ef50ca217c1d66692a`. Resolve remaining blockers by Stage 15: OpenAI credentials and approved pricing, durable Queue/Workflow execution, private R2 storage and PDF/DOCX exports, Semantic Scholar rate-limit/backoff, approved Unpaywall contact email, authenticated real-user E2E, real AI report generation and rewriting, and remaining research lifecycle requirements. Earlier blockers remain open. Stage 11 Interactive Legal Services may begin. No production or paid-resource authorization.

## 22. Development Stage 11 — Interaktiv huquqiy xizmatlar

Status on 29.11.2026: **Partial — all eight deterministic service contracts, versioned legal rules/parameters, calculation history, reminder boundary, administration controls, migrations and automated tests are implemented. Only formulas confirmed from the cited official sources are active; unverified state-duty/fine tables and other incomplete legal branches fail closed. Stage 12 has not started.**

### 22.1 Deterministic engine and safety boundaries

- `@yuristim/interactive` contains framework-neutral, AI-free TypeScript calculators. Every result states its formula, applied parameters, legal basis, effective date, limitations, `creditCost: 0` and `aiUsed: false`.
- All eight services are available to authenticated Free and Pro accounts without a subscription or Financial Core reservation. D1 independently constrains every stored calculation to zero credit and no AI usage.
- UZS inputs are non-negative integer strings and are calculated with `BigInt` where the legal result is an integer amount. Rate inputs are bounded, schedules have hard limits and unsupported/invalid values are rejected. Mortgage amortization permits at most 600 months and only values inside JavaScript's exact integer range before its bounded rate calculation.
- Each mutable legal coefficient is read from the selected approved rule version. A rule from another service cannot be selected. Historical effective-date selection uses approved/superseded versions with timezone-safe SQLite date comparison; rollback makes the selected approved version authoritative again.
- An unapproved or absent rule produces a persisted `blocked` result, not a guessed rate. Complex factual/legal branches return `requires_professional_review` or `blocked` and retain intermediate values where safe.
- Requests require an authenticated active account, CSRF protection where applicable and a unique account-scoped `Idempotency-Key`. Replays return the existing result; reuse with different input is rejected. Persistent anti-abuse is 60 calculations/account/minute.
- Calculation history and reminders are account-isolated. Reminder records use `Asia/Tashkent`; delivery remains `blocked_notification` until the existing Notification boundary has an authorized implementation.
- The service/parameter catalog returns Uzbek, Russian or English titles through a validated `locale` selector. Calculation values and formulas are stable machine-readable contracts; final client-side explanatory localization belongs to Stage 12 UI work.

### 22.2 Implemented service state

| Service | Implemented verified scope | Explicitly blocked/review-required scope |
| --- | --- | --- |
| Aliment | 1 child `1/4`, 2 children `1/3`, 3+ children `1/2`; per-child MHEKM minimum; fixed-amount indexation; supplied fixed amount, debt aggregation and schedule | Court discretion and factual debt adjustments require review; the calculator never invents a fixed amount |
| Davlat boji | Versioned fixed-UZS, BHM and percentage formula engine with minimum/maximum and repeat controls | Rate registry, exemptions, deferment, instalments and refunds remain blocked until the complete current official annex is verified |
| Mehnat | Ordinary pay; first two overtime hours and later hours; night and holiday/rest-day multipliers; payroll-supplied leave/unused-leave and termination totals | Delayed-payment compensation and source-dependent average-pay/severance derivation remain blocked/review-required |
| Huquqiy muddatlar | Day, business-day, month and year arithmetic; next-day start; month-end correction; non-working end-day rollover; suspension days; `Asia/Tashkent` | Result remains review-required while the applicable approved holiday calendar and case-specific restoration/suspension rules are incomplete |
| Meros | Verified spouse common-property separation, debts/expenses, equal legal share and mandatory-share minimum | Heir queues, will effects, unworthy/refusing heirs, representation and transmission require case-specific verified rules |
| Jarimalar | Same safe versioned BHM/fixed/min-max/repeat formula engine | No offence-rate table is seeded; real fine lookup/payment is outside scope and all rate calculations remain blocked |
| Sudlovlilik | Verified civil subject-matter foundation; connected civil/economic claims; prohibition on combining civil/administrative claims | Territorial, alternative, exclusive, contractual and exact-court selection remain blocked/review-required until complete rules/catalog are verified |
| Ipoteka | Down payment, principal, annuity/differential schedule, total interest/payment, comparison-ready output and monthly prepayment | Uses only user-supplied contract terms; no bank application, offer, insurance, fee, penalty or variable-rate decision |

### 22.3 Verified legal basis and central parameters

The initial registry contains only the following reviewed foundations:

- Family Code, articles 99 and 144: child-count shares, minimum per child and MHEKM-proportional indexation — <https://lex.uz/docs/-104720>.
- Labour Code, articles 262–264: overtime, holiday/rest-day and night-work minimum multipliers — <https://lex.uz/docs/-6257288>.
- Civil Procedure Code, articles 151–152 and 26–27: general deadline arithmetic and the verified connected-claim jurisdiction branches — <https://lex.uz/docs/-3517337>.
- Civil Code, articles 1142–1143, and the notarial instruction's paragraph 148: mandatory inheritance share and verified spouse-property boundary — <https://lex.uz/docs/-180552> and <https://lex.uz/docs/-4138215>.
- Presidential Decree PF-115 of 23.06.2026: effective from 01.09.2026, BHM `440000` UZS and MHEKM `1360000` UZS — <https://lex.uz/docs/-8283656>.

The mortgage schedule is deterministic financial mathematics based only on user-entered bank terms and is not presented as a legal rate. No law article is attached to it. The State Duty Law is registered as a source boundary, but incomplete annex extraction is not used as a calculation rule. No fine table, court directory entry, holiday date, real fine, bank offer or synthetic legal result is seeded.

### 22.4 Versioned D1 model, API and administration

Migrations `0016_interactive_services.sql` and `0017_seed_interactive_foundation.sql` add strict/indexed tables for rule sets/versions, central parameters/versions, holidays, courts, calculations, reminders and append-only administration actions. Database triggers require current rule/parameter pointers to reference approved versions and prevent administration audit update/delete.

Authenticated user routes:

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/v1/interactive/services` | Eight services, localized titles, availability and zero-credit policy |
| GET | `/api/v1/interactive/parameters` | Approved BHM/MHEKM snapshot for `asOf` and `locale` |
| POST | `/api/v1/interactive/calculate/:service` | Idempotent deterministic calculation or explicit blocked result |
| GET | `/api/v1/interactive/history` | Account-isolated calculation history |
| GET/POST/DELETE | `/api/v1/interactive/reminders` | Account-isolated reminder records; delivery capability remains blocked |

Administration under `/api/v1/admin/interactive` requires admin RBAC plus recent TOTP. Admin can inspect rules/parameters, create drafts and use Owner/Super Admin approval, rollback and per-service emergency stop/resume. Legal-basis URLs are restricted to approved official domains; reasons are stored as hashes in append-only audit actions. The OpenAPI application version is `0.11.0`.

### 22.5 Testing and V3 staging evidence

Final local gates for the deployed source tree:

| Check | Result |
| --- | ---: |
| `pnpm format:check` | passed |
| `pnpm lint` | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate && pnpm db:migrate:local` | passed; 17 ordered migrations |
| `pnpm test:api` | passed: 119 tests |
| `pnpm test:design` | passed: 15 tests |
| `pnpm test:workflow` | passed: 4 tests |
| `pnpm test:integration` | passed: 77 tests |
| `pnpm test:security` | passed: 15 tests |
| `pnpm build` | passed: Worker dry run and Design Preview production build |
| `pnpm security:secrets` | passed; no known secret pattern |
| `pnpm audit:dependencies` | passed; no known vulnerability |

The Stage 11 suite covers all eight calculators, verified legal multipliers/formulas, rule-version-driven coefficients, money bounds, schedules, deadline rollover, historical effective-date selection, cross-service rule rejection, zero-credit/AI-free persistence, idempotency, fail-closed state-duty/fine behavior, account-isolated history/reminders, RBAC/TOTP, append-only administration actions and all previous backend/design/deployment regressions.

Staging D1 records migrations `0016` and `0017`. Remote verification returned 8 rule sets, 6 approved rule versions, 2 central parameters and versions, 4 protection triggers and zero foreign-key violations. Calculation, reminder, holiday and court tables remain empty: no synthetic user result or unverified legal/calendar/catalog record was inserted.

Existing Worker deployment `bf7a221c-ceff-412d-9e7e-c324df9fb787` (version `70f62d7a-afbb-4ec4-9224-c57ad0142aa5`) serves application `0.11.0` and GitHub commit `90f7ba21a76153dd75698e60dca2c0f98e30a54e` at <https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev>. Existing D1 and secret bindings were preserved; observability, persistent logs/traces and query-string redaction remain enabled.

Real staging checks returned `/health` 200, D1-backed `/ready` 200, `/api/v1/version` 200 with the exact commit, `/api/v1/status` 200, `/api/v1/services` 200 and OpenAPI 200. Protected Interactive Services returned 401 without a session; unknown route returned 404, unsupported method 405 and untrusted CORS 403. Authenticated calculations and administration were verified with isolated synthetic workerd fixtures, not represented as real staging users or legal results.

No new Worker, D1, R2, Queue, Workflow, Vectorize or paid service was created. Only `yuristim-api-v3-staging` and `yuristim-db-v3-staging` were written; legacy and production resources were not modified.

### 22.6 Current blockers and Stage 12 boundary

1. The complete official State Duty annex/rate taxonomy has not been verified into atomic rule versions. State-duty calculations therefore remain fail-closed.
2. No complete current official offence/fine registry is imported. Fine calculations remain fail-closed; state-database lookup and payment are intentionally out of scope.
3. The nationwide court catalog and the territorial/alternative/exclusive/contractual rule graph are absent, so the service never invents an exact court.
4. An approved Uzbekistan holiday/non-working-day calendar and all domain-specific deadline rules are incomplete. Generic deadline results remain marked for professional review.
5. Inheritance queues, representation, transmission and will-specific distribution; labour delayed-payment compensation and authoritative payroll derivation; state-duty exemptions/refunds/deferment still require verified atomic rule sets.
6. Notification delivery is not configured; reminders are safely stored as blocked. Earlier OpenAI, Queue/Workflow, R2, Vectorize and authenticated staging E2E blockers remain unchanged and do not affect deterministic calculations.
7. Full user-facing UZ/RU/EN explanatory copy and the calculator interfaces belong to Stage 12; this stage exposes localized catalogs and language-neutral calculation contracts only.

Stage 12 Frontend Development may consume these APIs after Owner review and merge. This Draft PR must remain unmerged until Owner approval, and Stage 12 must not begin before that approval.


### Stage 11 — Owner acceptance
Owner approved partial Interactive Legal Services backend. PR #9 merged into main: `151675f601a39355322baa6edeb39acb0a87ccbe`. Resolve by Stage 15: official state duty and fine registries, verified holiday calendar, court directory, remaining inheritance/labor/deadline/jurisdiction rules, notification adapter, and final legal verification of all formulas and effective-dated parameters. Unsupported calculations remain fail-closed. Earlier blockers remain open. Stage 12 Web and Telegram Mini App frontend development may begin using the approved Stage 06 design system and existing APIs. No production or paid-resource authorization.

## 23. Development Stage 12 — Frontend Development

Status on 29.11.2026: **Partial — the shared Web/Telegram Mini App frontend, real API integration boundary, responsive product shell, primary service interfaces, frontend tests and isolated staging deployment configuration are implemented. Real Telegram login, AI/research execution, private uploads/exports, payments and some legal calculators remain visibly blocked by their existing backend prerequisites. Stage 13 has not started.**

### 23.1 Frontend architecture

- `@yuristim/frontend` is a React 19, TypeScript, Vite and Tailwind CSS application that reuses `@yuristim/design-tokens` and `@yuristim/ui`. Web and Telegram Mini App share routes, query/cache state, typed API envelopes, error handling and business-capability rendering.
- Platform-specific code is isolated in the Telegram adapter. It calls `WebApp.ready()`/`expand()`, uses verified `initData` only through `/api/v1/auth/telegram/mini-app`, and passes Telegram theme state into the shared theme provider. Website login uses the existing OIDC start/callback APIs. No password, email, SMS, Google or special-code authentication was added.
- The production frontend calls same-origin `/api/v1`. The new `yuristim-frontend-v3-staging` Worker serves static assets and proxies `/api/*` to the existing `yuristim-api-v3-staging` through a Service Binding. Browser secrets and provider keys are absent; cookies remain Secure/HttpOnly where the backend sets them, and mutating requests use the existing CSRF cookie/header contract.
- TanStack Query supplies server-state caching and invalidation. React Router supplies SPA routes. The Static Assets configuration uses SPA fallback and Worker-first handling only for `/api/*`.
- A clearly labelled `DEVELOPMENT PREVIEW` fixture exists only behind Vite's development guard and `?preview=synthetic`. It is used for visual QA and never presents its empty/synthetic state as real backend data.

### 23.2 Implemented product surfaces

| Surface | Implemented state |
| --- | --- |
| Authentication/onboarding | Telegram Web OIDC start/callback, Mini App initData exchange, safe unauthenticated/error states, one-question onboarding and secure logout |
| Global shell | Original logo, desktop 280/72 sidebar, mobile 85% drawer, Yuristim AI default route, no global bottom navigation, Lite/Pro segmented control and profile entry |
| Yuristim AI | New chat, model/capability check, maximum budget, Temporary Chat/Memory controls, SSE delta handling, stop, history/search surface, blocked upload/voice states and no automatic model fallback |
| Yurist topish | Verified-directory search/filter shell, specialization catalog, empty real-catalog state, professional registration/cabinet entry points, favorites/contact/review presentation boundaries |
| Yuridik izlanish | Source Finder/Deep Research/Academic Research cards, capability/Pro/execution gate, projects/library/notes/reports tabs and explicit read-only/blocked execution state |
| Interaktiv services | Eight individual service cards; dynamic server-submit forms for currently verified aliment, labour, deadline, inheritance, jurisdiction and mortgage inputs; state-duty/fine UIs fail closed; results reserve formula/parameter/legal-basis/limitation areas |
| Profile/finance | Profile, balance/ledger/subscription queries, UZ/RU/EN selector foundation, Light/Dark/System, notifications, sessions, privacy/export/delete boundaries, help/about and disabled real-payment `Ishlanmoqda` state |

The frontend does not reproduce legal calculation formulas. It sends validated form values to `/api/v1/interactive/calculate/:service` with an idempotency key and renders the backend result. It does not create fake users, credits, lawyers, AI answers, research sources or legal results in production.

### 23.3 Responsive, localization and accessibility state

- Mobile-first layout includes safe-area values, sticky headers, virtual-keyboard-safe composer placement, desktop/mobile sidebar variants, 44 px shared touch targets, responsive grids and reduced-motion rules.
- Stage 06 UZ/RU/EN common dictionaries and typed application navigation copy are connected to the account locale. The architecture and locale selector are complete, but full translation of every Stage 12 feature-specific explanatory paragraph remains an integration item; Uzbek is the complete primary copy in this stage.
- Light/Dark/System uses the approved №079 palette and no-flash bootstrap. The original logo geometry is unchanged; the shared sidebar now constrains its visual size without editing the asset.
- Keyboard labels, semantic headings, live regions, skip link, focus-visible states and representative axe-core checks support the WCAG 2.2 AA target. This is not a final WCAG conformance claim; cross-browser, screen-reader, 200% zoom and 400% reflow certification remains Stage 15 work.

### 23.4 Capability truth and remaining backend blockers

The frontend reads public service/capability status and authenticated capability endpoints before enabling operations. Missing backend prerequisites are shown as unavailable, restricted or `Ishlanmoqda` rather than simulated success.

1. Real Telegram OIDC/bot credentials are still absent, so real Web/Mini App login and authenticated staging E2E remain blocked. The frontend authentication flow itself is wired to the real Stage 04 endpoints.
2. Gemini connectivity, OpenAI credentials and approved provider pricing remain absent; Lite/Pro generation stays disabled. The UI does not silently switch models.
3. Queue/Workflow, R2 and Vectorize are not authorized. Research execution, durable jobs, private document upload, OCR, PDF/DOCX export and voice providers remain blocked.
4. Real payments and credit/Pro purchases remain disabled and are labelled `Ishlanmoqda`.
5. State-duty/fine registries, court catalog, holiday calendar and remaining Stage 11 legal branches remain fail-closed according to backend status.
6. Complete RU/EN feature copy and the final real-device accessibility/browser matrix remain open.

### 23.5 Build, tests and deployment policy

New commands: `pnpm frontend:dev`, `frontend:build`, `frontend:preview`, `frontend:types`, `frontend:deploy:staging` and `test:frontend`. Root `build` and `test` include the product frontend. Frontend tests cover API-envelope/error/idempotency behavior, all eight zero-credit deterministic service surfaces, fail-closed state-duty UI, no password/global-bottom-nav policy, same-origin Service Binding policy and representative axe-core rules.

The manual `deploy-frontend-staging.yml` workflow accepts only a full SHA proven to belong to `development/stage-12-frontend`, uses the existing GitHub `staging` environment and deploys only `yuristim-frontend-v3-staging`. It does not apply D1 migrations or redeploy the API Worker. Production deployment is absent. Final commit/PR, staging deployment URL and exact final test counts are recorded after the deploy candidate is committed and verified.

Stage 13 Telegram Bot Development must not begin, and this branch must not merge, until Owner review approves the Stage 12 Draft PR.

### 23.6 Continuation verification — 06.12.2026

The Stage 12 continuation connects additional product workflows to existing V3 endpoints without introducing production fixtures or frontend-owned legal formulas:

- Yuristim AI supports document creation plus conversation rename, archive and delete. Pin remains explicitly unavailable because the current conversation contract has no pin mutation.
- Interactive Services exposes account-isolated calculation history and reminder create/delete workflows. Reminder delivery is still labelled unavailable until the notification adapter exists.
- Legal Research allows real project creation even while AI execution is capability-blocked, preserving the projects/library read-management boundary.
- Lawyer discovery supports real favorites, audited telephone/Telegram contact, deterministic recommendations and professional registration. Verification-document upload remains blocked by the existing private-storage prerequisite.
- Profile and security support session revocation, AI memory deletion and the existing account-deletion request flow. Export and irreversible background deletion retain their backend capability warnings.

Final local verification for the current continuation candidate:

| Check | Result |
| --- | ---: |
| `pnpm format:check` | passed |
| ESLint with a 4 GB local Node heap | passed |
| `pnpm typecheck` | passed |
| `pnpm test:api` | passed: 119 tests |
| `pnpm test:design` | passed: 15 tests |
| `pnpm test:frontend` | passed: 9 tests |
| `pnpm test:workflow` | passed: 5 tests |
| `pnpm build` | passed: API dry run, Design Preview and frontend production build |
| `pnpm security:secrets` | passed: no known secret pattern in 243 tracked files |
| production dependency audit | passed: no known vulnerability |

Branch `development/stage-12-frontend` is represented by Draft PR [#10](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/10). The isolated staging target is <https://yuristim-frontend-v3-staging.diyorbeknematov28042007.workers.dev>, but it is **not a usable preview yet**: the existing Worker has no static assets and returns Cloudflare's not-found page. The required GitHub `staging` environment values `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are absent, so no remote write was attempted. The deployment workflow remains manual, full-SHA validated and limited to the isolated V3 frontend Worker. Legacy and production Cloudflare resources were not modified.

Mobile and desktop screenshots therefore remain blocked rather than being fabricated from development fixtures. Local browser verification was also unavailable because the installed Chromium wrapper has no executable and the browser download endpoint was inaccessible from the execution environment. Screenshots and authenticated real-device E2E must be completed after the isolated staging assets and real Telegram credentials are available.

### Stage 12 — Owner acceptance (06.12.2026)

Owner approved the partial Stage 12 frontend implementation. PR [#10](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/10) was squash-merged into `main` as `708944c9be88dfdb4fdca81ba000fac0a8ea6397`. The following work remains explicitly deferred to Stage 15: deploy usable static assets to the isolated V3 frontend staging target; verify real Telegram Web/Mini App authentication end to end; capture mobile and desktop evidence; complete cross-browser, real-device, screen-reader, 200% zoom and 400% reflow checks; complete all feature-specific Russian and English copy. Earlier provider/pricing, R2, voice/OCR, durable research execution, payment and official legal-registry prerequisites remain open and fail closed. Stage 13 Telegram Bot Development may begin. No production authorization was granted.

## 24. Development Stage 13 — Telegram Bot Development

Status on 06.12.2026: **Partial — the Telegram-native bot Worker, unified-account authentication, onboarding, commands, guarded Lite/Pro chat bridge, Mini App deep links, profile/finance views, localization foundation, update deduplication and automated security gates are implemented. Real Telegram staging E2E and AI/file/voice execution remain blocked by credentials or earlier backend prerequisites. This Draft PR must remain unmerged until Owner approval; Stage 14 has not started.**

### 24.1 Architecture and unified account

- `@yuristim/bot` owns framework-neutral Telegram update, command, locale, message-splitting and approved `startapp` contracts. `@yuristim/bot-app` is a TypeScript Cloudflare Worker using the Telegram Bot API and an explicit Service Binding to `yuristim-api-v3-staging`.
- The bot creates no user database. Telegram identity is verified by the existing Stage 04 bot adapter, then mapped to the same `accounts`, `account_identities`, sessions, credit buckets, subscriptions, conversations and service records used by Web and Mini App.
- Private-chat bot sessions are reused through an encrypted, server-side credential record bound to the account, Telegram user and chat. Session secrets are never stored in plaintext or sent to the Telegram API. Web, Mini App and bot therefore share account, profile, balance and conversation state.
- Migration `0018_telegram_bot.sql` adds only bot update receipts, account-owned chat state and encrypted reusable session credentials. Database triggers and repository predicates reject cross-account conversation or credential association.
- The internal bot boundary uses signed HMAC requests with timestamp, nonce and body digest. Replay nonces, service authentication, per-account persistent rate limits and normal authenticated API authorization are all enforced before state access.

### 24.2 Telegram UX, commands and onboarding

The Worker implements `/start`, `/menu`, `/new`, `/balance`, `/profile`, `/help` and `/cancel`. A new Telegram account receives the existing one-question onboarding, locale selection and Financial Core initial weekly grant; no synthetic balance is introduced. Uzbek, Russian and English command descriptions and concise native keyboards are provided. Reply keyboard is limited to stable top-level navigation; contextual actions use inline buttons.

`/menu` exposes Yuristim AI, Yurist topish, Yuridik izlanish, Interaktiv xizmatlar, profile and balance. Complex workflows open the main Mini App with allow-listed `startapp` parameters. The frontend maps those parameters to internal routes before first render; arbitrary redirects are rejected. The integration uses Telegram `initData` through the existing server-side verification route rather than trusting client fields.

### 24.3 AI, finance and capability truth

- Lite/Pro selection, new conversation, streamed legal response, stop, regenerate and verified citation rendering use the existing AI and Financial Core APIs. The bot sets a bounded maximum credit budget and relies on the backend reservation/settlement/idempotency contracts; it never calculates or deducts credits locally.
- Profile, locale, credit balance, active tariff/subscription and transaction history use existing endpoints. Payments and plan purchase remain disabled and are never presented as successful.
- File/document and voice-message execution return a localized unavailable response because the approved private R2, OCR/document and voice-provider prerequisites do not exist. Research execution and unsupported legal calculations follow the same backend fail-closed capability status. No fake AI answer, lawyer, source, transaction or legal result is created.
- Long Telegram answers are split on safe boundaries within the platform message limit. Legal source links are rendered only from the backend citation contract.

### 24.4 Security and reliability

- `/webhook` accepts only POST requests carrying the constant-time verified `X-Telegram-Bot-Api-Secret-Token`. The body is streamed with a 512 KiB hard limit even when `Content-Length` is absent, then schema-checked before processing. Only private, human-user updates are accepted.
- D1-backed update receipts provide atomic claim leases, completed deduplication and retry-safe failure release. This prevents duplicate Telegram delivery and duplicate AI/credit execution. Bot chat state is always read and written through the authenticated account.
- Telegram token, webhook secret, internal adapter secret and encryption key are Worker/GitHub secrets only. Structured error logs exclude message content, token, chat/user identifiers and private backend payloads.
- The manual deployment workflow validates an exact full commit SHA and branch ancestry, targets only `yuristim-bot-v3-staging`, then configures commands and webhook with an allowed-update list and secret token. It contains no production target, remote database migration or legacy resource name.

### 24.5 Verification and delivery state

Local verification for the Stage 13 candidate:

| Check | Result |
| --- | ---: |
| `pnpm format:check` | passed |
| ESLint with a 4 GB local Node heap | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate` and local migration through `0018` | passed: 18 ordered migrations |
| `pnpm test:api` | passed: 122 tests |
| `pnpm test:design` | passed: 15 tests |
| `pnpm test:frontend` | passed: 9 tests |
| `pnpm test:bot` | passed: 8 tests |
| `pnpm test:workflow` | passed: 6 tests |
| Full automated test total | passed: 160 tests |
| `pnpm build` | passed: API, Design Preview, frontend and bot production builds |
| Bot Worker dry run | passed: 40.17 KiB / 10.05 KiB gzip |
| `pnpm security:secrets` | passed: no known secret pattern in 264 tracked files |
| Production dependency audit | passed: no known vulnerability |

Branch `development/stage-13-telegram-bot` is represented by Draft PR [#11](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/11). No remote migration, bot webhook change or Worker deployment was attempted: the fresh V3 staging bot token, webhook secret, bot username and Cloudflare staging credentials are not available. The API Worker must also receive the matching bot adapter secret, Telegram bot token and auth-encryption key before real E2E.

### 24.6 Stage 15 backlog and Stage 14 boundary

1. Provision or confirm a fresh **staging-only** Telegram bot and rotate any historically shared token; configure the matching API/bot secrets without committing them.
2. Deploy migration `0018`, API `0.13.0`, frontend start-parameter handling and `yuristim-bot-v3-staging` only after the exact Draft PR commit is approved for staging; then verify webhook, onboarding, session reuse, duplicate delivery, balance, Lite/Pro, stop/regenerate and Mini App deep links with a real Telegram account.
3. Resolve approved AI provider credentials/pricing/connectivity before real Lite/Pro answers. Complete R2-backed private files, document/OCR and voice providers before enabling those messages.
4. Add durable post-webhook Queue/Workflow processing if the real Telegram/AI latency test shows the synchronous acknowledgement boundary cannot stay safe; this requires separate infrastructure authorization.
5. Complete full feature-level RU/EN copy, real-device accessibility checks and the remaining Stage 12 staging evidence. Retain payment functions disabled and unsupported legal calculations fail-closed.

This Draft PR must not merge until Owner review. Stage 14 must not begin without explicit Owner approval. Legacy Cloudflare resources, the production bot and the independent Yuristim landing-page project were not modified.

### Stage 13 — Owner acceptance (06.12.2026)

Owner approved the partial Stage 13 Telegram Bot implementation. PR [#11](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/11) was merged into `main` as merge commit `5aeffd9f0c0068d0f32b174d42450718edf6f46a`. The following work remains explicitly deferred to Stage 15: provision a fresh staging-only Telegram bot and matching secrets; apply migration `0018` and verify real webhook/onboarding/session reuse/deduplication; verify balance, Lite/Pro, stop/regenerate and Mini App deep links with a real Telegram account; finish approved provider credentials/pricing, private R2 files, OCR/document and voice execution; add Queue/Workflow processing only if measured webhook latency requires it; finish RU/EN copy and real-device evidence. Payments remain disabled and unsupported legal calculations remain fail-closed. Stage 14 Admin Panel Development may begin. No production authorization was granted.

## 25. Development Stage 14 — Admin Panel Development

Status on 06.12.2026: **Partial — a separate protected Admin application, canonical five-role RBAC model, mandatory TOTP boundary, real D1 dashboard/users/security/support data, existing domain administration surfaces, append-only administration evidence and isolated staging deployment policy are implemented. Provider-backed notifications, complete infrastructure telemetry, real admin Telegram E2E, remote staging deployment and screenshots remain blocked by missing approved adapters or credentials. This Draft PR must remain unmerged until Owner approval; Stage 15 has not started.**

### 25.1 Architecture and protected administration boundary

- `@yuristim/admin-app` is a desktop-first React 19, TypeScript, Vite and Tailwind application. It uses the approved Stage 06 tokens/UI/logo, TanStack Query, Recharts and Lucide, with responsive mobile navigation, Light/Dark/System support and route-level code splitting.
- `@yuristim/admin` is the canonical server/client-safe policy package. It defines `owner`, `super_admin`, `admin`, `moderator` and `support` roles with explicit permissions. Unknown roles add no permission. Owner-only pricing, role-management and system-setting powers are absent from every delegated role.
- The application uses Telegram Web OIDC as first factor and the existing admin TOTP APIs as mandatory second factor. Every `/api/v1/admin/panel/*` route independently verifies authenticated session, admin role, recent TOTP and the required permission on the server; sidebar visibility is only a UX projection and never an authorization control.
- Reconfiguring an existing TOTP credential now requires a recently TOTP-verified admin session. This prevents a first-factor-only session from replacing established 2FA. Owner role is immutable and cannot be assigned, removed or delegated through the API.
- The Admin Worker serves static assets and proxies only same-origin `/api/*` calls to the existing V3 API through a Service Binding. It has no provider key or database binding and uses the existing secure cookie/CSRF contract. The API and OpenAPI application version are `0.14.0`.

### 25.2 Real data, management modules and fail-closed state

Dashboard values are calculated from current D1 records: total/DAU/WAU/MAU/new/Free/Pro users, AI requests/errors, issued/consumed credits, direct API cost, recognized payment revenue, security/research errors, seven-day activity and platform sessions. Infrastructure cost remains `null` because no authoritative cost adapter exists. Empty production tables render empty states; no synthetic chart point, user, lawyer, ticket, transaction, source or alert is generated.

The protected UI exposes:

| Area | Implemented state |
| --- | --- |
| Dashboard and analytics | Real D1 aggregate snapshot, seven-day activity, platform sessions and health/error counters |
| Users | Search/status/plan filters, real profile, masked Telegram identity, justified 15-minute sensitive-access grant, sessions, read-only ledger, audited status changes and session revocation with confirmations |
| AI | Existing Lite/Pro registry, provider capability, usage/cost/error and emergency-control APIs; keys never returned; no automatic fallback |
| Lawyers | Existing registration/verifications/statistics/complaints administration APIs, preserving decision history and no fake catalogue |
| Research | Existing status/source/job/cost controls and fail-closed Queue/R2/provider capability state |
| Interactive services | Existing server-side rule/parameter versions, approval/rollback and emergency controls; no legal formula is copied into the frontend |
| Finance | Existing analytics, append-only ledger operations and readable reconciliation history; pricing remains Owner-only and payment intents remain disabled |
| Legal Knowledge Base | Existing official sources, ingestion runs and quarantine APIs; unavailable storage/vector capabilities stay unavailable |
| Infrastructure | Only current API Worker/D1 and configured bindings are reported available; R2, Queues, Vectorize and Workflows remain unavailable when unbound |
| Notifications/support | UZ/RU/EN template storage, explicit unavailable delivery status, real support queue/assignment/status history foundation |
| Security/settings | Active sessions, rate-limit windows, security events, append-only audit, RBAC registry, maintenance and feature-flag APIs |
| Development Tracker | Sixteen-stage projection, PR links, status and Stage 15 backlog; `README.md` remains the named source of truth |

Generic domain cards intentionally remain read-only where the existing backend has no approved mutation or provider adapter. They display `unavailable` or the real API error instead of simulating a successful operation.

### 25.3 Immutable evidence and financial safety

Migration `0019_admin_panel.sql` adds `admin_actions`, time-limited `admin_sensitive_access_grants`, support tickets/events, localized notification templates and the maintenance setting. Database triggers reject update/delete of administration actions, sensitive-access grants and support history. Audit rows therefore cannot be deleted by Owner or any other administrator through the application or normal D1 statements.

Existing financial ledger rows remain immutable. Admin corrections continue through compensating transactions and existing idempotent financial operations; no endpoint for direct balance edit or ledger deletion was added. Reconciliation runs are persisted and now have a read-only history endpoint. Real payment systems and tariff purchases stay disabled. Pricing versions, tariff coefficients, maintenance mode, role management and feature-flag changes preserve Owner-only or explicit approved permissions and auditable reasons.

### 25.4 Accessibility, tests and delivery policy

- The UI includes semantic tables/headings, labelled controls, skip navigation, visible focus, live/error states, 44 px mobile controls, reduced-motion handling and representative axe checks toward WCAG 2.2 AA. This is not a final conformance claim; real screen-reader/browser/zoom/reflow certification remains Stage 15 work.
- Loading, empty, error and unavailable states are explicit. Destructive user/session actions require confirmation and material administration actions require a reason recorded as a non-reversible hash plus request metadata.
- `deploy-admin-staging.yml` is manual, accepts only a full SHA proven to belong to `development/stage-14-admin-panel`, uses the GitHub `staging` environment and targets only `yuristim-admin-v3-staging`. It cannot deploy production, alter legacy resources or apply a remote D1 migration.
- Patched transitive versions are pinned for the current `cross-spawn` and `ws` high/critical advisories. The remaining dependency-audit finding is low severity; the configured high-severity gate passes.

Final local verification for the current Stage 14 candidate:

| Check | Result |
| --- | ---: |
| `pnpm format:check` | passed |
| ESLint with a 4 GB local Node heap | passed |
| `pnpm typecheck` | passed |
| `pnpm db:validate && pnpm db:migrate:local` | passed: 19 ordered migrations |
| `pnpm test:api` | passed: 126 tests |
| `pnpm test:design` | passed: 15 tests |
| `pnpm test:frontend` | passed: 9 tests |
| `pnpm test:bot` | passed: 8 tests |
| `pnpm test:admin` | passed: 9 tests |
| `pnpm test:workflow` | passed: 7 tests |
| Full automated test total | passed: 174 tests |
| `pnpm build` | passed: API, Design Preview, frontend, bot and route-split Admin production builds |
| `pnpm security:secrets` | passed: no known secret pattern in 295 tracked files |
| High/critical dependency audit | passed; one low-severity transitive finding remains |

Branch `development/stage-14-admin-panel` is represented by Draft PR [#12](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/12). No remote migration or Worker deployment was attempted: Cloudflare staging credentials and an approved Admin-origin Telegram OIDC callback are unavailable. Consequently real admin login/TOTP E2E, remote data verification and trustworthy screenshots remain blocked rather than being fabricated from fixtures. Legacy Cloudflare resources, production and the independent landing-page project were not modified.

### 25.5 Stage 15 backlog and Stage 14 boundary

1. Register the isolated Admin staging origin/callback in Telegram OIDC, provision approved staging credentials, apply migration `0019` and deploy API/Admin exact approved SHAs; then execute Owner/Super Admin/Admin/Moderator/Support E2E with real accounts.
2. Add authoritative Cloudflare usage/deployment/log telemetry and infrastructure-cost ingestion. Keep R2, Queues, Workflows and Vectorize unavailable until they are separately authorized and bound.
3. Connect the approved notification delivery adapter and complete Telegram/system notification campaigns, delivery receipts and real escalation tests. Until then templates may be stored but delivery remains unavailable.
4. Complete provider credentials/pricing, private R2/OCR/document/voice work, durable research jobs, legal corpus/Vectorize ingestion and official legal registries carried from earlier stages. Payments remain disabled pending separate Owner, legal and provider approval.
5. Complete full feature-level RU/EN administration copy, browser/real-device/screen-reader/200% zoom/400% reflow verification, load/recovery/security review and capture authenticated staging screenshots.
6. Expand currently read-only domain cards into approved mutation workflows only where matching protected backend contracts and legal/operational policy exist; do not add frontend-only business rules or synthetic data.

This Draft PR must not merge until Owner review. Stage 15 must not begin without explicit Owner approval. No production or paid-resource authorization is granted by this implementation.


### Stage 14 — Owner acceptance (06.12.2026)

Owner approved the partial Stage 14 Admin Panel implementation and explicitly authorized merging PR [#12](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/12). Quality run `47663409420` passed for head `fd7ea4e6697c1a4362b7d764bd629d3a9a815a69`; PR #12 merged as `7ca6701590d171786883e6c511a70b71ec668bed`. Stage 14 is closed within its documented partial scope. Its six backlog groups in §25.5, all earlier blockers and unverified real integrations carry into Stage 15. Stage 15 is authorized; this does not authorize its PR merge, any paid-service activation, production deployment or Stage 16 execution.

## 26. Development Stage 15 — Integration & Testing

Status on 08.12.2026 (Asia/Tashkent): **IN PROGRESS / production NO-GO.** Owner authorized this staging integration/audit and PR #12 merge. Branch: `development/stage-15-integration-testing`. Stage 15 itself must remain a Draft PR until Owner approval; Stage 16 has not started. Sections 13–25 retain historical evidence; this section supersedes their stale environment/blocker assumptions. The original §10 schema-planning paragraph is historical: the current implementation has 22 ordered migrations. §26.11 records the latest implementation checkpoint and supersedes earlier resource/configuration statements.

### 26.1 Audit scope and corrections

All of README.md, the monorepo module/package/configuration boundaries, migrations 0001–0020, client adapters, API/service/repository boundaries, workflow policies and existing regression suites were examined. The lexical source inventory is reproducible with `pnpm audit:inventory`; `evidence/stage15/source-inventory.json` distinguishes unfinished markers, capability/configuration guards, development fixtures and UI placeholders. A matched error message is not automatically an unimplemented feature. No production fixture, fake account, fake payment or fake legal result was seeded remotely.

| ID | Severity | Finding and resulting behavior | State |
| --- | --- | --- | --- |
| S15-01 | Critical | Authenticated users could submit actual usage or cancel an AI/research reservation through generic Financial API routes. `/financial/reservations/:id/settle` and `/cancel` now always reject session callers; owning server services settle/release via the repository. AI stop and Research cancellation retain their dedicated guarded APIs. | Fixed; HTTP rejection and internal settlement tests |
| S15-02 | High | Parallel TOTP confirmations could both verify the same step before an unconditional update. TOTP consumption now uses a conditional atomic D1 update and requires one changed row. Rotation atomically clears every session's admin elevation. TOTP throttling is account-scoped so five administrators behind one IP do not consume a shared five-attempt allowance. | Fixed; concurrent replay/rotation regression |
| S15-03 | High | Moderator session revocation lacked the administrator/Owner protection already present on status changes. Owner sessions and other administrators are protected from delegated moderation. | Fixed; Moderator → Owner denial regression |
| S15-04 | High | Web/Admin proxies stripped Origin before validating the browser boundary. They now reject foreign/null origins and cross-site requests before invoking the Service Binding. Existing API CSRF/session authorization remains mandatory. | Fixed; both proxy surfaces use the same tested policy |
| S15-05 | High | AI messages/runs/memory relied on service predicates for ownership, while Pro-task concurrency was not database-enforced. Migration 0020 rejects cross-account graph/reservation links and ownership reassignment; Pro tasks are capped atomically at Free 1 / active Pro 5. Financial ledger insertion also checks account consistency with bucket and operation. | Fixed; concurrent limit and cross-account DB tests |
| S15-06 | High | Reconciliation checked only the bucket conservation equation, which SQL already constrains. It now compares all four snapshot components with append-only ledger sums and checks operation/bucket ownership. A balanced but ledger-divergent snapshot is detected. | Fixed; drift/restoration regression |
| S15-07 | High | One OIDC redirect configuration could not correctly serve separate Web/Admin cookie origins. Start accepts only an exact configured redirect allowlist; the selected URI is encrypted into the one-time state challenge and reused at exchange. No arbitrary redirect is accepted. | Code fixed; real Telegram registration/login remains blocked |
| S15-08 | Medium | StrictMode could submit one-time OIDC/Mini App exchanges twice; Admin callback also retained cached unauthenticated context. Each mount now exchanges once and Admin invalidates its context before navigation. | Fixed; synthetic Admin callback lifecycle test |
| S15-09 | Medium | Telegram SDK was absent from product HTML; stable viewport/safe-area/theme changes were not wired. Official SDK is loaded; safe/content insets, stable height and theme changes are connected; fullscreen is capability/user-gesture guarded. Admin's theme bootstrap now uses the shared storage key. | Code fixed; real native Telegram device validation pending |
| S15-10 | Medium | Static surfaces lacked explicit response policy. CSP with a hashed theme bootstrap, no-referrer/no-store, MIME protection, HSTS and Admin frame denial are supplied through native asset headers; frontend permits Telegram embedding. | Implemented; browser verification below |
| S15-11 | Medium | AI preparation failures could leave a newly created reserve; disabled streaming was checked after reservation; already-aborted signals and unbounded SSE frames were mishandled. Preparation releases only a reserve created by that attempt; streaming checks precede reserve; cancellation/stream size/empty output are guarded. | Fixed; provider regressions retained; authenticated staging streaming still blocked |
| S15-12 | High | Research raw REST parsing expected the SDK-only `output_text` convenience property. The adapter now collects `output_text` parts across `output` message items, excludes reasoning items and rejects empty output/negative usage. | Fixed; raw REST contract fixture regression; real OpenAI unavailable |
| S15-13 | High | Default D1 SQL export failed on FTS5. A table-filtered export plus reconstruction of the rebuildable FTS index restored the actual staging snapshot successfully into disposable local SQLite. | Recovery method verified locally; durable daily backups and remote restore drill remain open |
| S15-14 | Low | Remaining development dependency advisory GHSA-3924-r96c-gp9w affected minimatch 11.0.9. Compatible 11.0.10 is pinned; all dependency scopes are audited. | Fixed; final audit below |
| S15-15 | High | Remote API was 0.11.0 with 17 migrations; frontend existed without assets; Admin and V3 bot Workers did not exist. | Staging remediation/evidence recorded below |
| S15-16 | High | The uploaded V3 frontend still returned Cloudflare 404 because its workers.dev endpoint was disabled. The endpoint was enabled only for `yuristim-frontend-v3-staging`; public probes now require both frontend and Admin to serve their real module bundles and security headers. | Fixed; real HTTP/browser verification |
| S15-17 | Medium | Loading the official Telegram SDK creates a WebApp object even in an ordinary browser. Its default light theme overrode website System Dark and invoked native viewport methods outside Telegram. The adapter now requires a nonempty initData context hint before native integration; only the API can authenticate that hint. | Fixed; website/native-context regression tests and staging theme checks |
| S15-18 | Medium | Stage 15 deployment did not run secret/dependency gates; browser evidence was not retained in Actions; API-only smoke checks could miss a broken client deployment. The manual workflow now includes those gates, exact deployed API SHA verification, client bundle/header probes and retained anonymous screenshots/results. | Fixed in workflow; Actions credentials/protection remain OA-05 |
| S15-19 | High | The release-restricted webhook flag guard used `telegram_production_webhook`, while the actual seeded key is `production_telegram_webhook`. Both spellings are now rejected, and the adversarial test checks that the real D1 flag stays disabled after the Owner's request. | Fixed; staging API redeployment and targeted regression |

No claim is made that this bounded review is a complete external penetration test or that no undiscovered vulnerability exists. Prompt-string guards are defense in depth; tenant authorization, absence of arbitrary provider tools, bounded parsing and secret exclusion are the effective trust boundaries.

### 26.2 Consolidated backlog and readiness blockers

These are software and operational gaps, not solely missing keys. They remain part of Stage 15; they are not silently deferred to an authorized Stage 16 implementation.

| ID | Severity | Incomplete scope / accepted decisions | Required closure |
| --- | --- | --- | --- |
| B15-01 | High | Real Telegram Web/Mini App/bot/Admin identity, Owner bootstrap, all-role real-account E2E (№050–056) | Real bot/Web/Admin/Owner TOTP and a shared-account signed native login verified (§26.10). New fast-path device acceptance, native startup latency, viewport/account switching and all-role positive/negative E2E remain open |
| B15-02 | High | Actual API pricing (№018/034/075) | Input/cached-input/output component metering and immutable reservation-rate snapshots implemented (§26.7). Real approved model prices, FX, special tool/cache-write dimensions and invoice-grade reconciliation still required. No guessed price seeded |
| B15-03 | High | Pro, document/OCR/voice and Lite production eligibility (№002–011/018) | Approved keys/model capabilities/privacy tier and real usage/stream/stop/regenerate tests; complete document analysis/export/OCR and all voice adapters, not just configuration |
| B15-04 | High | Durable Research execution (№030–039) | D1 outbox/leased cron executor and checkpointed academic-metadata adapter implemented; execution stays disabled. No Queue/Workflow provisioned, complete official-law/full-text/source-filter coverage and real provider recovery/cancellation/settlement proof still absent. This interim executor does not close the approved architecture gate |
| B15-05 | High | Private storage, professional evidence, exports and deletion (№007/008/020/023/054) | Owner approved R2 activation; two private Standard buckets, encrypted chunk API, attachment downloads, retention and ZIP export worker implemented. Binary files remain quarantined; real malware/OCR/professional evidence/Research file consumption, full deletion/anonymization and restore-policy work remain |
| B15-06 | High | Legal KB coverage and monitoring (№003/019/060) | Only 4 documents / 6 indexed records exist. Authorized source acquisition, complete reviewed text, effective-date/version parsing, raw evidence archive, quarantine, update detection and actual embedding/Vectorize indexing remain incomplete |
| B15-07 | High | Legal calculators (№040–049) | Verified ordinary 2026 five/six-day calendars added, including working-day transfers; procedural results remain review-required. State-duty/fine tables, court directory and remaining inheritance/labor/deadline/jurisdiction rules are incomplete; unsupported results must stay blocked/review-required |
| B15-08 | High | Reliability/security/operations (№061–065/090) | Encrypted daily R2 backup with 30-day retention and local/isolated remote restore verified (§26.8). External alert delivery/runbooks, Zero Trust, domain/TLS/DNS, authenticated load/CPU/memory/queue failure tests and formal RTO/RPO remain open; targeted checks are not an OWASP certification |
| B15-09 | Medium | Notifications/support (№062/063) | Templates/tickets exist, but campaign/scheduled/user-reminder delivery, receipts, quiet hours, limits, support user intake and escalation adapters are incomplete |
| B15-10 | Medium | Full client feature and locale parity (№021/028/033/053/067/084–088) | Full feature-level RU/EN, complete professional verification/reviews/complaints UI, Research report/editor flows, remaining read-only Admin mutations, history pin/share/rating and real device/screen-reader/browser matrix |
| B15-11 | High | Legal/privacy/provenance approvals (№020/054/082) | Data localization/provider terms, retention/consent/export/deletion policy and asset provenance must be resolved before real personal data/public launch |
| B15-12 | Low | Hosting/telemetry refinements | Inter font distribution, verified Cloudflare cost ingestion, performance budgets and measured bundle/route optimizations |

Real payments, credit purchases, Pro purchases and production webhook activation remain disabled. Even Owner's generic feature-flag UI cannot activate those release-restricted flags. No model fallback, new identity provider, separate account database or frontend legal formula was added.

### 26.3 Provider verification and legal-service verification

Official references were opened on 06.12.2026; these are reference prices, not activated Yuristim tariffs:

| Configured model | Official Standard USD / 1M tokens | Implication |
| --- | --- | --- |
| Lite: `gemini-3.8-flash` | Input 0.75; output including thinking 3.75 through 31.12.2026; published 01.01.2027 rates 1.50 / 7.50; cached input/storage/tools separate | Effective-dated component pricing and tier/privacy review required; free-tier content-use policy differs from paid tier |
| Pro: `gpt-6.2-astra` | Input 8.00; output 40.00; cached input 0.40 under Standard short-context listing; speed/region/background/context terms can change costs | Raw Responses adapter uses `store:false`; reasoning consumes billed output. Research must retain the approved strongest model/effort without hidden downgrade |

Sources: [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing), [Gemini model](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash), [OpenAI pricing](https://developers.openai.com/api/docs/pricing), [OpenAI model](https://developers.openai.com/api/docs/models/gpt-6.2-astra), [Responses text extraction](https://developers.openai.com/api/docs/guides/text). Keys, invoice tier, current account entitlements, Gemini connectivity and real OpenAI responses are not inferred from these pages. The existing Gemini secret is present; absence of approved pricing keeps user execution closed. OpenAI credentials are absent.

| Service | Technical verification | Current legal boundary |
| --- | --- | --- |
| Aliment | Shares/minimum/indexation/debt unit and API regressions | Family Code 99/144; 1/4, 1/3, 1/2 and per-child 26.5% MHEKM foundation rechecked; court discretion remains explicit |
| Davlat boji | Formula engine and fail-closed API tested | Full rate annex/exemptions/refunds not verified/imported; service stays blocked |
| Mehnat | Wage/overtime/night/holiday/payroll-supplied totals tested | Labour Code 262–264 foundation rechecked (first two overtime hours ≥1.5, subsequent ≥2); unfavorable conditions/alternate rest/derived payroll branches need case-specific rules |
| Protsessual muddatlar | Date arithmetic, rollover and historical rules tested | Civil Procedure Code 151–152 foundation reviewed; verified holiday/domain exceptions absent, professional review required |
| Meros | Simple spouse/debt/equal/mandatory-share arithmetic tested | Civil Code 1142–1143 and notarial instruction 148 reviewed as source boundaries; complete heir queues/wills/representation/transmission absent |
| Jarimalar | Versioned rate engine and fail-closed behavior tested | No verified current offence-rate registry; blocked |
| Sudlovlilik | Approved civil/connected-claim foundation tested | Civil Procedure Code 26–27 source boundary reviewed; no exact court selection without territorial rules/catalog |
| Ipoteka | Deterministic annuity/differential/prepayment tests | User-entered terms only; not a legal/bank offer or approval |

Official legal sources: [Family Code](https://lex.uz/docs/-104720), [Labour Code](https://lex.uz/docs/-6257288), [Civil Procedure Code](https://lex.uz/docs/-3517337), [Civil Code II](https://lex.uz/docs/-180552), [Notarial instruction](https://lex.uz/docs/-4138215), [PF-115](https://lex.uz/docs/-8283656). PF-115 confirms BHM 440,000 UZS and MHEKM 1,360,000 UZS from 01.09.2026. Future-dated revisions must not be applied before their effective date. These bounded source comparisons do not certify the entire calculator suite or expand its legal scope. No unverified holiday/court/fine/state-duty record was seeded.

### 26.4 Owner Action Center

Do not paste secret values into chat, README, issue, PR, commit or logs. Use Cloudflare Worker **Settings → Variables and Secrets** and GitHub **Settings → Environments → staging → Secrets**. Confirm the exact V3 Worker name before each change. Report only completion/secret names, never values.

| Action | What / why | Safe setup and acceptance |
| --- | --- | --- |
| OA-01: Fresh staging Telegram bot | Separate identity for Web/Mini App/bot integration; no production token reuse | Create via BotFather, rotate historically disclosed tokens. Set `TELEGRAM_BOT_TOKEN` on API and V3 bot; set bot `BOT_USERNAME`, independently generated `TELEGRAM_WEBHOOK_SECRET`; configure commands/menu/webhook only for `yuristim-bot-v3-staging` using existing guarded script. Verify getMe identifies the staging bot before setWebhook |
| OA-02: Internal auth secrets | Session privacy, signed bot requests and Owner bootstrap | API already has `AUTH_ENCRYPTION_KEY`; retain it rather than rotating without a ciphertext migration plan. Provision an independent long `BOT_ADAPTER_SECRET` matching API/bot and set verified numeric `OWNER_TELEGRAM_ID` on API. TOTP secret is created inside authenticated Admin and must never be committed |
| OA-03: Telegram OIDC | Real Web and separate Admin callbacks | Register `https://yuristim-frontend-v3-staging.diyorbeknematov28042007.workers.dev/auth/callback` and `https://yuristim-admin-v3-staging.diyorbeknematov28042007.workers.dev/auth/callback`; set API `TELEGRAM_OIDC_CLIENT_ID`, `TELEGRAM_OIDC_CLIENT_SECRET`, and comma-separated exact `TELEGRAM_OIDC_REDIRECT_URIS`. State cookies remain host-only; verify both origins independently |
| OA-04: Providers and costs | Pro/Research key, Lite connectivity, accurate cost basis | Set restricted project `OPENAI_API_KEY` on API; confirm existing Gemini key/tier/privacy terms and approved spend limits. Approve model IDs, reasoning, price components, FX and effective dates after B15-02 is implemented. Never publish an invented total-token price to make a probe pass |
| OA-05: GitHub deployments | Reproducible protected CI/CD | Configure least-privilege `CLOUDFLARE_API_TOKEN` and account ID in GitHub staging environment; require reviewers and confirm protection settings. Connector permissions are not evidence that Actions secrets exist. Use the new full-SHA Stage 15 workflow; no automatic production deployment |
| OA-06: Paid/optional infrastructure | R2 activation explicitly approved and two V3 Standard buckets created; other optional services remain unprovisioned | R2 uses free allowances with billable overage under Owner approval. Decide free/paid entitlement, limits, privacy and budget for other products. No other billing-dependent activation is authorized. Provision only V3 staging resources after explicit approval and implement missing executors/retention before enabling flags; no temporary D1 binary-storage workaround |
| OA-07: Domains/DNS/Access | Protected administrative staging and later release endpoints | Confirm owned zone/domain and allowed operator identities; enable/configure Access only after plan/terms review. Route only new V3 targets; require OIDC+TOTP underneath Access. Existing legacy resources and independent landing page remain outside scope |
| OA-08: External sources/notifications/legal signoff | Authorized Lex.uz/Sud.uz acquisition, academic contact/quotas and alert delivery | Obtain source access/format policy, Unpaywall contact email, optional Semantic Scholar/OpenAlex credentials, notification destination and reviewed legal registries. Approve localization/retention/consent/assets and test operator accounts; no bulk scraping or live personal data before approval |

### 26.5 Evidence, deployment and production gate

Continuation verified on 06.12.2026 (Asia/Tashkent). Delivery remains Draft PR [#13](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/pull/13). Code fixes are committed as `28435096fc98adddb8acb739846acccf2f9e5ab2` and `429d7002cc71907eb4645d28ba1a2ac837319e36`; evidence/documentation follow separately. PR #12 was already merged as `7ca6701590d171786883e6c511a70b71ec668bed`; no second merge was attempted. Stage 15 remains incomplete and **production NO-GO**.

| Check actually executed | Result / scope |
| --- | --- |
| Frozen dependency install | Passed with Node 24.22.3 and pnpm 11.25.0 |
| Format, ESLint, TypeScript | Passed; ESLint used a 4 GB heap; final API guard received a targeted lint/typecheck pass |
| Migration validation/local application | Passed: 20 ordered migrations applied to fresh local D1 |
| API runtime tests | 139 passed |
| Design / frontend / bot / Admin / workflow tests | 15 / 11 / 8 / 10 / 8 passed; combined automated total **191** |
| Integration/database subset | 84 passed; included in the API total |
| Security subset | 27 passed, including five administrator roles with local synthetic identities and real TOTP calculations; canonical webhook guard rechecked after its correction |
| Build | API dry run, Design Preview, frontend, bot and Admin passed; corrected API separately rebuilt |
| Known-pattern secret scan | Passed; includes tracked and nonignored pending evidence; no secret values published |
| Dependency audit, all scopes | No known vulnerabilities found; this is an advisory-database result, not proof against unknown vulnerabilities |
| Real staging HTTP checks | 14/14 API checks and 2/2 static client bundle/header checks passed; API response reports exact commit `429d7002…` |
| Chromium Playwright staging checks | **24 passed** across desktop 1440×1000, tablet 768×1024, mobile 390×844 and 320×800 reflow; anonymous routes only |
| Real staging D1 | 20 migrations; foreign-key check returned no violations; 0 accounts and 0 ledger entries; 4 legal documents / 6 provisions |
| Real export → local recovery | Actual 20-migration staging export restored into disposable SQLite; integrity `ok`, 0 FK violations, 6 rebuilt FTS rows; **0.587 s** local restore |

The API integration/security subsets overlap the 139 API tests and are not additional tests. Workerd fixtures are synthetic, isolated local data. An empty staging ledger does not prove real provider settlement or reconciliation under production traffic. The earlier recovery evidence used 17 migrations; it has been replaced with the current 20-migration export. Raw exports, decrypted secrets, auth cookies and private database contents are excluded from Git.

| V3 staging target | Address | Serving source / Worker version |
| --- | --- | --- |
| API | [Open API](https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev/health) | `429d7002…` / `e25325d6-d010-4d70-8966-52af3dca8e17` |
| Web / Mini App assets | [Open frontend](https://yuristim-frontend-v3-staging.diyorbeknematov28042007.workers.dev) | `28435096…` / `dff0fbf5-e19a-46b4-94e9-1c317cebda88` |
| Admin | [Open Admin](https://yuristim-admin-v3-staging.diyorbeknematov28042007.workers.dev) | Initial Stage 15 `faf05005…` / `7ef9f811-3ce4-4ef2-81a9-d675e0ccfc04`; latest tracker projection awaits next protected deployment |
| Bot Worker | [Worker address](https://yuristim-bot-v3-staging.diyorbeknematov28042007.workers.dev) | Initial Stage 15 `faf05005…` / `354d6f2e-8ed0-4ef9-aa83-a813106d7737`; no fresh bot credentials or live webhook configured |

All four workers.dev endpoints are enabled. Frontend/Admin use Service Bindings to the same V3 API. API secrets were retained during redeployment; only names/presence were inspected. API Cron expressions remain `0 19 * * SUN`, `5 * * * *`, `10 19 * * *`, `15 19 * * *`, `25 19 * * *`; these cover weekly credits, maintenance, FX and legal/research lifecycle boundaries, not a completed daily-backup system. Observability/logs and query-string redaction are enabled; traces sample 1%. R2 still returns 403/code 10042, Access reports not enabled, and Queues/Workflows/Vectorize lists are empty. No paid service was activated. GitHub [Quality run #61](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/actions/runs/47670854150) passed for `28435096…`; [Quality run #63](https://github.com/diyorbeknematov28042007-dotcom/Yuristim27.11.2026/actions/runs/47671145930) also passed for the deployed API fix `429d7002…`.

Measured bounded liveness smoke after API redeployment: **24 requests, concurrency 4, 0 failures, p50 16 ms, p95 2,906 ms, max 2,984 ms**. These measurements include this executor's network proxy and are not a capacity/SLA estimate. No AI/provider latency, CPU/memory usage, authenticated load, Queue recovery or RPO/RTO measurement is claimed. SQL read timings and row counts are retained in the database evidence. Frontend entry bundle is 493.12 kB (153.58 kB gzip); Admin entry is 365.67 kB (115.95 kB gzip), with a separate dashboard chunk of 375.80 kB (109.54 kB gzip). These are build sizes, not measured user loading times.

Browser checks use the real deployed assets and API, without route interception, synthetic login, seeded users or development fixtures. They verify 401 protection, rejected foreign origins, keyboard focus, no horizontal overflow, computed-style axe WCAG A/AA checks on anonymous login pages, System Dark and explicit Light override, and production rejection of `?preview=synthetic`. Screenshots show these actual anonymous pages, not an authenticated dashboard. Chromium uses the executor's explicitly configured proxy and trusted local proxy CA; HTTPS validation was not globally disabled. Native Telegram, iOS/Safari, Firefox, screen readers and browser zoom remain untested. A 320 px viewport is reflow evidence, not a complete 400% zoom certification.

| Captured evidence | Frontend | Admin |
| --- | --- | --- |
| Desktop Light | [Screenshot](evidence/stage15/browser/desktop-frontend-login.png) | [Screenshot](evidence/stage15/browser/desktop-admin-login.png) |
| Mobile Light | [Screenshot](evidence/stage15/browser/mobile-frontend-login.png) | [Screenshot](evidence/stage15/browser/mobile-admin-login.png) |
| Desktop Dark | [Screenshot](evidence/stage15/browser/desktop-frontend-dark.png) | [Screenshot](evidence/stage15/browser/desktop-admin-dark.png) |
| Mobile Dark | [Screenshot](evidence/stage15/browser/mobile-frontend-dark.png) | [Screenshot](evidence/stage15/browser/mobile-admin-dark.png) |

Tablet/reflow screenshots are in the same [evidence directory](evidence/stage15/browser). Machine-readable evidence: [staging probes](evidence/stage15/staging-results.json), [database checks](evidence/stage15/database.json), [infrastructure](evidence/stage15/infrastructure.json), [recovery](evidence/stage15/recovery.json), [source inventory](evidence/stage15/source-inventory.json), [test summary](evidence/stage15/verification.json). These are test artifacts; this README remains the only primary project document.

| Mandatory production gate | Current decision |
| --- | --- |
| Critical/High security closure | Targeted S15 fixes pass; full authenticated/native/operational validation remains open, so release security clearance is incomplete |
| Mandatory migrations | PASS for V3 staging through 0020; production migration/restore has not been authorized |
| Real authentication and all-role staging E2E | BLOCKED: fresh staging Telegram/OIDC/Owner setup absent (OA-01–03) |
| Correct real financial billing | BLOCKED: component pricing/metering and real provider settlement remain B15-02/03 |
| Primary services and four-platform integration | PARTIAL: real anonymous assets/API available; AI, durable Research, private files/voice and authenticated Bot/native Mini App execution unverified/incomplete |
| Monitoring and backup | PARTIAL: logs/traces and one local restore verified; alert delivery, durable backup retention and isolated remote restore absent |
| Staging E2E | PARTIAL: 24 anonymous Chromium checks pass; mandatory authenticated workflows remain blocked |
| Legal verification | PARTIAL: limited KB and reviewed formula foundations only; unverified calculators/branches remain blocked or review-required |
| Deployment/rollback plan | Planning recorded in §26.6; production rehearsal, write-freeze/restore policy and Owner release approval still required |

**NO-GO.** B15-01–B15-11 remain explicit software/configuration/legal/operational work. Anonymous browser success does not close those blockers. Payments and the production webhook flag are disabled; PR #13 is still draft and unmerged; production, the production bot, old resources and the independent landing page were not modified. Stage 16 has not started.

### 26.6 Stage 16 deployment plan (planning only)

1. Close B15-01–B15-11 as applicable; rerun exact-SHA quality/security/migration/reconciliation/browser/native-device/load/restore gates and retain reviewed evidence. Require zero unresolved Critical/High security findings and all mandatory production gates passed.
2. Obtain explicit Owner approval of the final Stage 15 PR and production release. Keep payments disabled unless separately authorized. Stage 16 cannot start through this README update alone.
3. Prepare isolated production resources/secrets, legal-approved retention/localization, verified domains, monitoring/alerts and an encrypted recoverable backup. Record exact Worker versions, assets manifests, D1 bookmark and schema compatibility before release.
4. Apply additive forward migrations, deploy a small controlled cohort and verify real auth, all primary services, financial reconciliation and legal provenance. Stop rollout on elevated auth/errors, ledger mismatch, incorrect legal output or provider spend breach.
5. Roll code/assets back to a recorded compatible Worker version when safe. Code rollback does not restore D1 or cancel provider charges. Prefer tested forward repair for additive migrations; a database Time Travel restore requires an isolated restore drill, write freeze, declared data-loss interval, idempotency/queue replay review and explicit operational approval. Never delete the append-only financial/audit history to force a reconciliation pass.


### 26.7 Stage 15 continuation — 07.12.2026 (Asia/Tashkent)

This is an implementation checkpoint, not Stage 15 acceptance. **Production remains NO-GO; PR #13 remains draft and unmerged; Stage 16 has not started.** Existing deployments/evidence in §26.5 are historical and must not be read as authenticated acceptance of the new code.

Implemented and locally verified:

- Migration `0021_private_storage_operations.sql`: account-owned private-file metadata/chunks, atomic pending-upload quotas, immutable token price snapshots, durable task leases/checkpoints/retry states, operational checks/incidents and a database-enforced three-job Research limit. Migration `0022_verified_calendar_2026.sql`: versioned ordinary five/six-day workweek calendars with dated official-source provenance. Both applied successfully to **only** `yuristim-db-v3-staging` (22 migrations total). Pre-change D1 Time Travel bookmarks: `00000112-00000000-00005139-e16f064b7fd178a91b3896ba9b6e4e3c` and `00000112-00000002-00005139-c7f377467bfe6f9d4d30e54cd638b17e`. Bookmarks are recovery references, not a completed remote restore drill or durable off-platform backup.
- `/api/v1/files`: authenticated, account-scoped, CSRF-protected creation/chunks/completion/download/deletion; 512 KiB chunks preserve the gateway's 1 MiB request limit. Free/Pro file sizes remain 5/50 MiB. AES-GCM uses random IVs and account/file/chunk associated data; ciphertext is useless under a different owner/object identity. Conflicting retries fail and matching upload intents are idempotent. Downloads are private attachments, never public bucket URLs. UTF-8 text is validated across chunk boundaries; PDF/DOCX/images stay quarantined until a real scanner is integrated. Storage alone does not implement OCR, legal analysis or professional verification.
- Account exports: guarded durable task creation, five requests/day, reuse of a pending task, an immutable encrypted snapshot, resumable ZIP generation, explicit owner-filtered JSON projections and authenticated download expiring after 24 hours. Credentials/session hashes/TOTP are excluded. Above 10,000 rows per section or 20 MiB JSON, execution fails explicitly rather than silently truncating. Full paginated large-account export and client UI remain open. Export execution remains feature-gated until real authenticated acceptance.
- Research: approval and D1 task outbox commit atomically. Five-minute cron owns leases, checkpoints and bounded exponential retry (five attempts); uncertain provider outcomes park for reconciliation and are not automatically submitted twice. Known output usage is settled before cancellation completes; unresolved provider checkpoints are excluded from automatic reserve expiry. Academic metadata discovery uses the existing OpenAlex/Crossref/Semantic Scholar adapters. Identifier/link checks, bibliography, versioned reports and explicit incomplete full-text audit evidence are implemented. Research remains **disabled**: Lex.uz/internal-KB/Unpaywall/full-text/filter parity, external-source authorization, Queue/Workflow architecture, real provider recovery and complete quality/refund acceptance remain open. Metadata eligibility is not legal authority or full-text verification.
- Financial metering: separate input/cached-input/output prices in `million_tokens`, same-version/provider/service checks, cached tokens treated as an input subset, BigInt rational arithmetic with one final rounding, immutable per-reservation rates and safe-range checks. OpenAI output usage includes reasoning without double-addition; Gemini total output includes thought usage. The approved markup remains **4**, and **1 credit = 1 UZS**. No fallback model or real provider price was activated. Special tool/cache-write dimensions and invoice reconciliation still block real billing eligibility.
- Monitoring/backup code: five-minute FK/ledger/task/backup-age checks, deduplicated incidents, private Admin operations API, expired-file cleanup and daily encrypted D1 SQL export to R2. The exporter excludes rebuildable FTS shadow tables, validates the download origin, records a SHA-256 manifest and verifies decrypted restore downloads. Daily export needs a restricted `D1_BACKUP_TOKEN` with D1 Edit/Write export permission; alert delivery and a remote restore drill are still blocked. A successful code build is not evidence of a successful daily backup. Provider URL traces are disabled to avoid capturing Telegram token paths; structured Worker logs remain enabled.
- OIDC identity hardening: account linking requires the signed Telegram `id` profile claim; the client-scoped `sub` is never accepted as a Bot API identity. Expired/nonfinite timestamps are rejected. RS256, exact redirects, state, PKCE, nonce and signature checks remain mandatory.

Actual infrastructure/Telegram evidence:

| Check | Observed result |
| --- | --- |
| Owner R2 authorization | Owner explicitly approved billing activation; no other paid product authorized |
| Private R2 buckets | `yuristim-files-v3-staging` and `yuristim-backups-v3-staging`, Standard, r2.dev disabled; no public/custom bucket URL configured |
| Native R2 lifecycle | `private/` 30 days, `exports/` 24 hours, `daily/` backups 30 days; API metadata expiry additionally denies reads |
| Secret configuration | Bot token is `secret_text` on API and bot, matching independent adapter secrets; webhook secret on bot. No secret values recorded here |
| Real Telegram identity | getMe verified `@Yuristim_webbot` before any webhook mutation |
| Real Telegram webhook | Fixed V3 bot `/webhook` verified by getWebhookInfo; pending updates were not dropped; seven commands configured |
| Real user test | Owner sent `/start` and confirmed a reply; D1 contained one real account and one completed bot update. No synthetic remote account seeded |
| Temporary setup boundary | Staging-only secret-authenticated setup endpoint verified; temporary setup secret removed immediately after use. Missing/wrong credentials deny before network calls |
| OIDC/native Mini App | Owner saved BotFather OIDC configuration. API client ID/secret now `secret_text`; frontend and Admin `/api/v1/auth/web/start` each returned 200, correct Telegram authorization host and Secure state cookie. Real consent/callback/session linking, TOTP and native safe-area/initData tests still pending |

Official calendar sources: [Labour Code article 208](https://lex.uz/docs/-6257288), [PF-257](https://lex.uz/uz/docs/-7938920), [Ramazon Hayiti decision](https://president.uz/oz/lists/view/9019), [Qurbon Hayiti decision](https://gov.uz/oz/mfa/news/view/168327). Ordinary 2026 five/six-day calendars include the officially dated Hayit days, additional rest days and transfers. **12 December is a working Saturday for a five-day week**, with rest moved to 31 December. Uninterrupted/shift operations and court-specific schedules are outside this snapshot. A result leaving 2026 is marked calendar-unverified; no 2027 calendar was invented. A nonempty ad-hoc holiday list can no longer mark a procedural calculation verified. State-duty source was rechecked at [Law O‘RQ-600](https://lex.uz/docs/-4680944), but complete rates/exemptions were not imported; its service remains blocked.

Current local gates: **162 API tests, 15 design, 11 frontend, 12 bot, 10 Admin, 8 deployment-policy tests** passed (218 total); API suite includes database/integration/security tests. Format, typecheck, full build, secret scan and dependency audit passed. Lint required a larger local Node heap after the default 2 GiB run exhausted memory; rerun with `NODE_OPTIONS=--max-old-space-size=6144` passed. New meaningful cases cover concurrent private intents/quota, account isolation, authenticated HTTP uploads, CSRF denial, ciphertext/AAD, chunk-boundary UTF-8, quarantine/expiry, durable claim ownership/uncertain outcome, export ZIP exclusion of credentials, component metering and calendar transfers. These are local synthetic regressions, not real provider, native Telegram, authenticated browser, load or invoice tests.

Owner configuration sequence (never paste secrets into chat, README, PR or logs):

1. **Telegram Web/Admin OIDC (in progress):** BotFather Mini App → staging bot → Login Widget → Switch to OpenID Connect Login. This replaces the staging bot's legacy widget, not Mini App initData. Under Redirect URIs add the exact frontend and Admin `/auth/callback` URLs listed in OA-03; Trusted Origins contain the two origins without a path; Advanced signing stays RS256. Save Client ID/Client Secret as `TELEGRAM_OIDC_CLIENT_ID` / `TELEGRAM_OIDC_CLIENT_SECRET` Secrets on API Worker. Operator configures the exact server redirect allowlist. Validate real Web login first, then Admin bootstrap/TOTP; never grant Owner to the first arbitrary signup.
2. **Backup least-privilege token (next):** Cloudflare profile → API Tokens → Create Token → Custom Token. Use account D1 Edit (API permission D1 Write) for the Yuristim account, a short expiry, no DNS/Workers write or other account access. Cloudflare requires Write for SQL export because export temporarily locks the database; a D1 Read token cannot perform this operation. Cloudflare's D1 API token permission is account-scoped; it cannot narrow this permission to one database. Save directly as API Worker Secret `D1_BACKUP_TOKEN`. Exporter code pins the V3 account/database IDs. Run guarded Admin operations, verify an encrypted R2 artifact and restore it into an isolated disposable database before closing B15-08.
3. **Provider activation:** configure restricted OpenAI project key, confirm Google privacy/spend terms and approve exact official model/component pricing/FX/effective dates before enabling paid calls. Complete real streaming/stop/regenerate/research metering evidence; no automatic fallback.
4. Remaining OA-05/OA-07/OA-08 work still applies: protected Actions credentials, owned domain/Access identity policy, legal acquisition/privacy signoff and notification destination. These do not prevent independent code/tests from progressing.

Deployment verification:

| Evidence | Latest observation |
| --- | --- |
| Code commits | Integration `c4034b055e50381ffca5a1aa2d6cee4a0c65c24d`; staging diagnostics/config `420a3a4addb2629e0104fd29613536bac2041b24` |
| API | `https://yuristim-api-v3-staging.diyorbeknematov28042007.workers.dev`, code `420a3a4addb2629e0104fd29613536bac2041b24`; `PRIVATE_FILES` and `BACKUPS` bound to the two V3 buckets; five-minute operations cron configured |
| Bot | `https://yuristim-bot-v3-staging.diyorbeknematov28042007.workers.dev`, canonical UTF-8 module from `c4034b055e50381ffca5a1aa2d6cee4a0c65c24d`; real V3 webhook/commands verified |
| Frontend / Admin | Existing real assets remain at the V3 URLs in OA-03; API calls use the updated Service Binding |
| Real private R2 | Both buckets passed encrypted write/read/decrypt/integrity/delete using fixed, random `probes/` objects; no account records touched. Probe objects were deleted; operational secret removed after use |
| Real monitoring | Manual guarded staging run: foreign keys, ledger reconciliation and durable-task inventory **passed**; backup freshness and daily export **blocked**, not passed |
| Staging HTTP / smoke | 14/14 API checks, 2/2 real asset/header probes; exact API SHA checked. 24 `/health` requests at concurrency 4: zero failures, p50 25 ms, p95 2576 ms, max 2626 ms. Proxy/cold-start influenced wall time; not authenticated capacity/CPU/memory evidence |
| Browser evidence | 24/24 anonymous real Chromium checks across desktop/tablet/mobile/320 px; fresh screenshots in `evidence/stage15/browser/`. Initial local run failed because Chromium did not trust the execution proxy CA; imported the provided local CA into NSS, then all passed without disabling TLS validation |
| Artifacts | `evidence/stage15/continuation-2026-12-07.json`, `private-operations-2026-12-07.json`, `staging-results.json` and refreshed browser screenshots. These contain no real credentials or user content |

The staging diagnostic routes require a separate minimum-32-character operational secret, staging environment and a five-call/15-minute throttle. They cannot mint sessions or impersonate accounts. Missing/wrong credentials deny; temporary setup/operations secrets were removed. A source upload race briefly selected an earlier gzip bundle during diagnostic deployment; the missing probe was detected and the final built module was uploaded and verified before successful probes. No migration or user data was rolled back. Cloudflare token-management permissions are unavailable through this connection, so the restricted backup token remains an Owner action rather than an invented successful backup.

Private storage/account export and Research user execution flags remain disabled pending authenticated acceptance; binary scanning is unavailable. Unrecorded deployment or authenticated checks must remain pending. Full all-surface acceptance, binary scanning/OCR/voice, complete Research source coverage, legal/privacy approval, alerts, backup/remote restore and performance/load verification remain blockers. **NO-GO.**


07.12.2026 follow-up: Owner completed real Web Telegram OIDC login and confirmed success. Staging D1 verified one consumed OIDC challenge, one active Web session and one active bot session belonging to the **same single account**; no duplicate account was created. This closes only the basic real Web login/account-linking check. Admin OIDC, Owner bootstrap, TOTP, Mini App initData and the complete authenticated E2E matrix remain pending. Owner designation requires an explicitly identified verified Telegram account; the first signup is not automatically made Owner. The five-minute scheduled operations run was observed at 22:30 UTC on 06.12.2026 (03:30 Asia/Tashkent on 07.12.2026): FK, ledger and durable-task checks passed; backup freshness remained blocked. Production remains **NO-GO**.


Owner/Admin follow-up: the explicitly supplied Owner Telegram username matched the already verified shared Web/bot account. Its numeric ID was saved directly as API Secret `OWNER_TELEGRAM_ID`, with no identifier/secret committed. A subsequent real Admin OIDC login activated the existing bootstrap path; Owner completed TOTP setup and entered Admin. D1 verified one Owner, one confirmed TOTP credential and one elevated Owner session. Ordinary roles still require separate positive/negative real-account tests. Initial bootstrap predated transactional role-grant auditing; this gap is corrected in the new implementation with an atomic role insertion plus one append-only audit event (duplicate logins must not duplicate the grant event). A retrospective observation, if recorded, must be labelled as an observation rather than fabricated historical grant evidence.

Backup permission correction: the earlier D1 Read instruction was incorrect. [Cloudflare's official D1 debugging guidance](https://developers.cloudflare.com/d1/observability/debug-d1/) states export requires **D1 Write**, exposed as **Account → D1 → Edit** in the dashboard. Token scope covers D1 within the selected account; the exporter itself pins the V3 database/account IDs and exposes no arbitrary API path/SQL to callers. Use a finite expiry, store only as Secret and exclude every unrelated permission. Backup remains blocked until an actual successful artifact and recovery test are recorded.


The initial existing Owner grant was subsequently recorded as `auth.owner_bootstrap_observed`, with metadata explicitly stating the role already existed and that no historical grant timestamp was inferred. No role or financial history was rewritten. New bootstrap grants use transactional `auth.role_bootstrap` events, tested against concurrent verified logins. A temporary staging-only recovery-download route was added under the independent operational credential to retrieve only the latest successful V3 encrypted backup for an isolated drill; no caller-supplied database/object path, session minting or account impersonation is supported. It remains inaccessible without that temporary credential; remove the credential after recovery verification.


Backup execution follow-up: Owner provisioned `D1_BACKUP_TOKEN`; the staging operator converted its dashboard plaintext binding to Secret without exposing the value. The first real run reported failure rather than a successful backup. A Workerd regression reproduced unsupported `fetch` redirect mode `error` during artifact download; the downloader now uses `manual` and explicitly rejects non-2xx responses, with tests proving a redirect is not followed to a foreign origin. Safe diagnostics record only the failing stage, bounded error category and HTTP/numeric Cloudflare error code, never a raw response, signed URL or credential. Four backup regressions pass; API suite is 160 tests. Real rerun and recovery remain pending until their artifacts are recorded. Production stays **NO-GO**.


Recovery test found a material backup gap: the actual 161,947-byte encrypted SQL artifact (SHA-256 `c2fcccfc157156fdd32ea538fb923a434df9058e3de785ce8106868a8404bbda`) decrypted and restored locally with integrity OK, zero FK violations, 120 tables, 186 indexes, 22 migrations and the real Owner/TOTP records, but **zero triggers**, compared with 71 on source. That earlier artifact is not a complete recovery artifact; its operational status was changed to failed recovery validation, while the immutable artifact was retained. Recovery format `d1-recovery-sql-v2` now captures trigger/view/FTS definitions, compares schema hashes before/after export to reject racing migrations, appends idempotent security/ledger trigger restoration and FTS rebuild SQL, and does not skip an old-format artifact merely because it is recent. Tests execute recovered SQL and prove the restored mutation guard rejects deletion; foreign redirects and racing DDL are also rejected. API suite: 162 passed. Actual v2 rerun/local and isolated remote recovery must still be recorded before this gate closes. Production remains **NO-GO**.


### 26.8 Verified recovery and Mini App checkpoint — 07.12.2026 (Asia/Tashkent)

This checkpoint supersedes the pending backup/Admin statements in §26.5–26.7. **Production remains NO-GO. Draft PR #13 is unmerged; Stage 16 has not started.** API recovery code deployed to the existing V3 API Worker is `70d815cb27c85fb7f5b9a81dc833ab28ec9cdf70`.

| Check | Actual result and boundary |
| --- | --- |
| Encrypted daily backup | Successful `d1-recovery-sql-v2` artifact in private `yuristim-backups-v3-staging`, 183,760 bytes; SHA-256 `ab0757d29a63b86d86bcfd1bb1587a961e859b2318805ca7c9044c3197f6bcf2`. Thirty-day lifecycle configured. The earlier zero-trigger artifact remains rejected as incomplete |
| Local recovery | Actual decrypted artifact restored: integrity `ok`, 0 FK violations, 22 migrations, 71 triggers, 186 indexes, 6 FTS rows; audit and ledger mutation guards enforced, 0 ledger mismatches |
| Isolated remote D1 recovery | Restored to newly created `yuristim-restore-v3-staging-20261207`, without Worker bindings. All 120 logical table counts matched the local snapshot (306 rows, 0 mismatches); `quick_check` returned `ok`, 0 FK violations, 71 triggers, 22 migrations, 6 FTS rows. Actual audit/ledger deletion attempts were rejected on this disposable database |
| Recovery cleanup | Only that disposable recovery database was deleted and confirmed absent from active Cloudflare inventory. Source staging database retained one account and 0 FK violations. Temporary operational credential removed; no claim about provider physical erasure |
| Scheduled monitoring | Latest observed five-minute cron at 07.12.2026 16:20 Asia/Tashkent: FK, ledger, durable-task inventory, daily backup and backup freshness all passed |
| Real identity | Owner confirmed bot response, Web OIDC and Admin entry after TOTP. D1 confirms a unified account and elevated Owner session. Ordinary administrator-role acceptance remains unverified |
| Mini App | Owner supplied the correct frontend root URL in BotFather. Earlier inline launch with an existing account does not prove fresh initData authentication. Owner initially confirmed opening, then reported a new account receives a login-required error with no recovery button and an existing account remains on the white loader. A subsequent inventory contained no `mini_app` session. Native launch/authentication remains **FAILED / under remediation**, not accepted |
| Latest exact-SHA public checks | 14/14 API checks and 2/2 frontend/Admin asset/header checks passed against deployed API `70d815cb…`. Bounded health smoke: 24 requests, concurrency 4, 0 failures, p50 23 ms, p95 6,188 ms, max 6,190 ms. These proxy-influenced wall times do not establish capacity or a latency SLA |
| Native bridge diagnostic | Real staging assets loaded in mobile Chromium with an **emulated** native bridge and intentionally invalid synthetic initData. SDK emitted `web_app_ready` and `web_app_expand`; real backend rejected the invalid signature with 401. No page/network errors observed. This checks bootstrap/rejection, not physical Telegram acceptance |

Evidence: [backup/recovery results](evidence/stage15/backup-recovery-2026-12-07.json), [continuation results](evidence/stage15/continuation-2026-12-07.json), and [emulated native bridge screenshot](evidence/stage15/browser/miniapp-invalid-initdata-bootstrap.png). No SQL dump, credential, signed download URL, TOTP material or real user content is included. Latest implementation suite: 162 API + 15 design + 11 frontend + 12 bot + 10 Admin + 8 workflow = **218 local tests**; the bridge diagnostic is separate from that count.

The successful recovery uses one small snapshot and does not establish capacity, formal RTO/RPO, external alert delivery or privacy/retention signoff. B15-08 therefore remains partially open. Private-file/export feature flags remain disabled until authenticated acceptance; Research remains disabled. AI pricing/credentials, real provider settlement, native/all-role E2E, legal-source/calculator completeness, remaining client features and the other §26.2 gates still prevent GO.

Owner setup status: OA-01 staging bot, OA-02 internal/Owner bootstrap and OA-03 Web/Admin OIDC/TOTP have working evidence. Owner confirmed the BotFather Main Mini App opens on the physical device; fresh initData authentication and remaining viewport/fullscreen checks are still pending. `D1_BACKUP_TOKEN` is configured as a Secret and recovery succeeded; it is no longer a pending Owner action. Next external actions are OA-04 restricted provider project/approved costs, OA-05 protected staging Actions, OA-07 owned domain/Access and OA-08 source/privacy/notification decisions. Secret values must stay in the relevant service secret stores. These open decisions do not block independent Stage 15 fixes. Stage 16 remains planning-only under §26.6.


Mini App regression follow-up: Owner's later two-account report supersedes the initial launch confirmation. An independent review against [Telegram's bot-token validation rules](https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app) found that the HMAC canonicalizer incorrectly excluded `signature` alongside `hash`; excluding both belongs to third-party Ed25519 verification. Bot-token HMAC now covers every field except `hash`. A Node `createHmac` regression independent of the production signer verifies a payload containing `signature` and rejects a changed signature; shared auth fixtures now include this field. The full API suite passes 163 tests. This fixes a confirmed signature-validation defect, but the physical-device white loader is not yet proven resolved.

The Mini App rejection screen now offers a retry, an explicit existing Telegram OIDC login action, and a safe request ID. Frontend API requests have a 15-second transport bound and a recoverable network-error message. The StrictMode regression covers a single automatic exchange, visible recovery controls, a real invocation of the OIDC start action, and successful retry/refetch. These changes remain subject to staging deployment and physical-device acceptance; no successful native authentication is claimed.


Native loading follow-up: initialization previously called Telegram `ready()` only when `initData` was non-empty. A native SDK context (`platform` other than `unknown`) with missing initData could therefore retain Telegram's loading overlay even while the ordinary login screen rendered behind it. Initialization now releases that overlay without accepting any identity; missing initData still cannot authenticate. A native-iOS/empty-initData regression checks readiness and continued absence of authentication. Ordinary-browser SDK behavior remains unchanged. Physical-device white-screen root cause/acceptance remains pending.


Mini App remediation deployment: existing V3 API serves HMAC fix `50ac96ba18ed183d054a73af2e473d3051d0ba70`; existing V3 frontend serves login recovery/native readiness fix `05cb7f479043f743ee70e53246e745066db60232`. No migrations or identity records were rewritten. The complete local suite passed **221 tests** (163 API, 15 design, 13 frontend, 12 bot, 10 Admin, 8 workflow), changed-file lint/typecheck and API/frontend builds passed. Real staging browser diagnostics then passed both invalid-initData and missing-initData cases with an emulated iOS bridge: readiness/expand emitted, explicit Telegram login visible, invalid signatures still rejected with 401, retry visible on rejection, and zero page errors. See [results](evidence/stage15/miniapp-recovery-2026-12-07.json), [invalid-data recovery screen](evidence/stage15/browser/miniapp-invalid-initdata-bootstrap.png) and [missing-data login screen](evidence/stage15/browser/miniapp-missing-initdata-login.png). Owner physical-device retest is pending; these diagnostics do not certify a valid native login or resolve the complete account-switching acceptance matrix. Temporary local plaintext recovery copies and transport keys were removed after verification. **NO-GO** remains.


### 26.9 Native white-loader remediation — 07.12.2026

Owner reports that the physical Mini App still remains on Telegram's white loading overlay; the earlier successful emulated bridge checks therefore do not close B15-01. Both existing V3 Workers are enabled and serve their expected commits. A controlled browser experiment delaying the external Telegram SDK reproduced a startup stall: HTML remained `loading`, `#root` did not exist and no readiness signal was sent. This proves the parser-blocking failure mode; it does **not** identify the Owner's exact network/device cause. Evidence: [before-fix SDK-delay diagnostic](evidence/stage15/miniapp-sdk-delay-before.json).

The frontend now renders an independent early loading/recovery shell, signals native UI readiness without authenticating or trusting initData, and loads the SDK asynchronously. Browser SDK requests use the same V3 frontend origin. A fixed-path Worker route fetches only the reviewed official `https://telegram.org/js/telegram-web-app.js?65`, with no forwarded browser cookies, headers, query or identity data. It rejects redirects, bounds upstream time to five seconds and streamed size to 256 KiB, verifies SHA-256 `baa788a6f686f4238db1b82ce8e76470930af7411b18b521ebb95a2c1480a267`, then caches the verified SDK for one day. Upstream bytes are not committed or exposed if verification fails; updating the SDK requires a reviewed hash update. This uses the existing frontend Worker/cache, without a new paid product.

SDK failure/stall exposes recovery actions after at most seven seconds (Y01); a missing main bundle exposes them after twelve seconds (Y02); initialization failures use Y03 and caught React render failures use Y04. No raw exception, initData, cookie or identity is displayed. The early readiness event is only a UI signal. Authentication still requires the server's Telegram signature/freshness/replay checks. Local regressions cover stalled and early-failed SDK, successful bootstrap, React render failure, upstream redirect/privacy boundaries, integrity rejection and streamed-size cancellation. Complete local suite: **228 tests passed** (163 API, 15 design, 20 frontend, 12 bot, 10 Admin, 8 workflow). Typecheck, changed-file lint and frontend build passed. Staging/browser/native acceptance follows separately; **NO-GO** remains.


White-loader deployment verified: existing V3 frontend serves `4254657982f96f3fa116b3eabeaa0f485538c934`; API remains at HMAC fix `50ac96ba…`. Four controlled staging-browser scenarios passed with an emulated iOS bridge: blocking all browser traffic to `telegram.org` still loaded the pinned same-origin SDK (200, full SHA verified) and reached the invalid-signature login recovery; stalling the SDK, returning SDK 503, or aborting the main JS bundle exposed visible recovery controls and emitted native readiness. The three failure cases sent **no account/auth API request**, so a failed startup does not silently continue authentication. All four produced zero page errors. [Machine-readable results](evidence/stage15/miniapp-loader-after-2026-12-07.json); [SDK stall screenshot](evidence/stage15/browser/same_origin_sdk_stalled.png); [SDK failure](evidence/stage15/browser/same_origin_sdk_failed.png); [missing bundle](evidence/stage15/browser/main_bundle_failed.png); [external Telegram blocked](evidence/stage15/browser/external_telegram_blocked.png). These tests verify recovery behavior, not a valid physical Telegram login. Owner has been asked to retest using a fresh launch; no device success is assumed.


Post-deployment browser regression: **24/24** real anonymous Chromium tests passed on deployed frontend `4254657982f96f3fa116b3eabeaa0f485538c934` across desktop, tablet, mobile and 320 px reflow. This includes same-origin backend rejection, keyboard/axe checks, theme preferences, screenshots and public-proxy foreign-origin denial. TLS validation remained enabled; the executor's supplied proxy CA was imported locally. Together with the four controlled startup tests, this verifies browser startup/recovery behavior, not a signed physical-device Mini App session. Screenshot changes are retained in `evidence/stage15/browser/`. Physical Owner acceptance remains pending; production **NO-GO**, PR #13 draft/unmerged and Stage 16 not started.


### 26.10 Physical-device failure remains unresolved

Owner reports that the Mini App still does not open after §26.9. Browser recovery checks therefore do **not** establish a fix on the physical iPhone. Read-only Cloudflare telemetry showed only two iPhone API requests in the preceding two-hour window (account and Mini App auth, both 401, from an older frontend version); that does not identify the current failure because static asset requests previously bypassed the Worker invocation logs.

At `2026-12-07T13:35:20.650Z`, only the existing V3 frontend's asset-routing configuration was temporarily changed to invoke its unchanged Worker before all asset paths. Code, assets, API, bot credentials and user records were unchanged. Invocation logging is enabled and query strings remain redacted. A fixed operator connection-check path returned current HTML with HTTP 200/no-store and appeared in telemetry, proving the diagnostic path is observable. Owner has been asked for one paired Safari/native launch so request arrival, navigation type, resource progression and HTTP failures can be checked directly. No current device root cause or successful physical login is claimed. Restore the normal `run_worker_first` API/SDK path list after this diagnosis. Production remains **NO-GO**; PR #13 stays draft/unmerged.


Owner clarified the failure as **more than 30 seconds to open**, rather than permanent inability to open. The paired live test then produced a genuine iPhone WebView request sequence: current HTML/assets/SDK 200, account 401, valid signed Mini App exchange 200, account 200 and service/model/tool responses 200. D1 confirms one active Mini App session on the existing Owner account shared with Web/bot. The first document request to the last service request spanned 2,670 ms; Worker wall times were 13 ms for HTML, 25 ms for SDK, 122 ms for the initial account rejection, 706 ms for native login and 192 ms for the subsequent account read. These timestamps exclude the delay between tapping Telegram and the first server request and do not measure device paint. They cannot explain the reported 30+ seconds alone.

A temporary same-origin startup timing receiver now accepts only a bounded numeric Navigation/Resource/Paint timing allowlist, a random per-load correlation ID, phase and native-context boolean. It rejects foreign origins, unknown/private fields, nonnumeric data and bodies over 2 KiB; ingestion is disabled unless the operator enables `STARTUP_TIMING_UNTIL`, and stops at that epoch-millisecond deadline. The staging operator uses a 15-minute observation window. Reports omit credentials and contain no URL, initData, Telegram user data, account identifier or raw exception. They are asynchronous and do not gate login. The client reports early shell, SDK completion and authenticated shell commit so DNS/TCP/TLS/response and app startup can be distinguished. Twenty-three frontend tests, typecheck and changed-file lint pass. Physical timing collection is pending; no 30-second root cause or latency improvement is claimed yet.


Startup timing observation is deployed on frontend `570884594feeb5ee6bff51808a0dc7b8503712ee`; the latest temporary ingestion deadline is `2026-12-07T14:06:01.966Z`. The credential-free browser smoke produced accepted 204 timing reports. Managed browser requests omitted Origin, so ingestion now accepts absent Origin only with `Sec-Fetch-Site: same-origin`; explicit foreign/null origins, cross-site metadata and missing provenance still reject. Four dedicated timing receiver regressions pass; the complete unchanged-plus-updated local suite is **232 passed** (163 API, 15 design, 24 frontend, 12 bot, 10 Admin, 8 workflow). At `2026-12-07T13:54:36.365Z`, no physical iPhone timing report had arrived after the measurement invitation. Operator-browser timings are not substituted for Owner-device measurements. The 30+ second bottleneck is still unconfirmed; this instrumentation is not a claimed speed improvement.


### 26.11 Startup performance implementation — 08.12.2026 (Asia/Tashkent)

The 30+ second physical-device complaint remains an unconfirmed end-to-end latency issue. This checkpoint fixes three concrete implementation costs; it does not attribute all 30 seconds to them:

- Global `Cache-Control: no-store` previously applied even to Vite content-hashed public JS/CSS/images. The frontend Worker now gives only successful, cookie-free, content-hashed public assets with a matching script/style/image/font MIME type one-year immutable browser caching. HTML, unversioned bootstrap scripts, protected APIs, cookie-setting responses and missing-asset HTML fallbacks remain no-store. Worker-first routing is retained so this policy actually executes.
- All product features previously entered the initial bundle. Route modules now load on demand with a visible Suspense state. Build entry size falls from approximately 495 KB / 154 KB gzip to approximately 436 KB / 139 KB gzip. Separate route downloads remain required when first opened; this is a byte reduction, not proof of a 30-second device speedup.
- Native authentication previously performed account GET → signed login POST → account GET. It now verifies the current native identity first, returns the allowlisted public profile in the login response and seeds the account query without either GET. This also prevents displaying an account cached by a different Telegram profile before the current identity is verified. Onboarding/profile invalidation still refreshes account data normally.

An existing native session resumes only after valid Telegram signature verification, same-account opaque cookie validation and CSRF proof. Signed context may be older than the five-minute new-login window only when reusing that same still-active native session, and never older than the configured session lifetime. Creating any new credential still requires fresh proof; stale context with an absent, expired or foreign cookie is rejected. This reuses the current credential rather than creating a new grant/session; unauthenticated/foreign-session replay remains rejected, as do tampering and inactive accounts. Replay detection is bound to the canonical authenticated MAC so reordering URL parameters cannot create a new replay nonce. Local regressions cover resume/no-extra-session, missing CSRF, foreign-session replay, account switching, blocked accounts and parameter-order replay. Private Telegram numeric IDs/credentials are excluded from the returned public profile. These are additive API fields: deploy API before frontend; a coordinated rollback restores frontend before API.

Temporary timing posts are now explicitly opt-in (`?timing=1` or native `start_param=timing15`) instead of running on ordinary launches. The receiver still requires its short operator-enabled observation window. An optional timing hook cannot break an older bootstrap object. No private profile is cached in public assets and no staging fixture/account is created remotely.

Local checks: **239 tests passed** (165 API, 15 design, 29 frontend, 12 bot, 10 Admin, 8 workflow); typecheck, changed-file lint, formatting and full build passed. Before-deployment Chromium/CDP evidence confirms the old bundle transferred roughly 158 KB on **both** cold and warm anonymous launches because it was no-store, and ordinary launches made two now-unnecessary timing posts. [Before cache evidence](evidence/stage15/cache-before-2026-12-08.json). Staging after-deployment cache/network verification is recorded below. Executor/proxy timing is not Owner iPhone timing. **NO-GO**, Draft PR #13 unmerged, no production/Stage 16 execution.


Staging rollout verified: frontend `216fb9e318116a39ed3fda6944d8f6e91630044d` and API `eda7ad041510f23aafeae3ca01040be66f1eb86e` are deployed on the existing V3 Workers. The API follow-up preserves reload with older signed context only for the same active native cookie plus CSRF; tests reject stale context without a cookie and with another account’s cookie, and confirm no extra session is minted. All 165 API tests passed before the final foreign-cookie assertion; the complete nine-test authentication integration file passed again after it. Changed-file lint, typecheck, API build and secret scan passed; dependency audit reports no known vulnerabilities. Frontend/build dependencies did not change.

| Measured anonymous browser check | Before | After |
| --- | --- | --- |
| Main JS transfer on cold load | 157,908 bytes | 141,406 bytes |
| Main JS transfer on warm load | 157,826 bytes; not cached | 0 bytes; CDP confirms cache hit |
| Ordinary startup timing POSTs per launch | 2 | 0 |
| Cold login-visible time | 4,051 ms | 4,755 ms |
| Warm login-visible time | 309 ms | 256 ms |

These are one cold and one warm run per version through the executor/proxy, using the same browser context for each pair. **Cold time did not improve in this sample**; these figures establish cache behavior and reduced transferred bytes, not an iPhone latency guarantee. Route chunks may still download when first used. See [after cache evidence](evidence/stage15/cache-after-2026-12-08.json) and [startup checkpoint](evidence/stage15/startup-performance-2026-12-08.json).

Post-rollout validation: **24/24 real anonymous Chromium E2E tests** passed across desktop, tablet, mobile and 320 px reflow with screenshot, keyboard, axe, theme and proxy-boundary checks; no TLS bypass. Latest exact-API-SHA public checks passed **14/14**, plus **2/2** frontend/Admin surface/header checks. Bounded health smoke: 24 requests, concurrency 4, 0 failures, p50 20 ms, p95 2,857 ms, max 2,886 ms; proxy-influenced results do not establish capacity. [Public results](evidence/stage15/staging-results.json) and screenshots under `evidence/stage15/browser/` are retained. The prior genuine Owner native login remains valid evidence of the previous flow; physical-device acceptance and tap-to-visible timing of this new one-request flow remain **unverified**. B15-01 stays open for those checks. No new Owner configuration is required for this rollout. Other §26.2 production gates remain open: **NO-GO**, Draft PR #13 unmerged, no production or Stage 16 execution.
