# Uchambuzi wa Mradi wa ZevPdf — Jinsi Maudhui Yanavyoonyeshwa

*Uchunguzi wa kusoma tu (read-only): hakuna faili iliyorekebishwa, kuundwa wala kufutwa wakati wa uchambuzi huu.*

## 1. Next.js version na router
- **Next.js `^16.4.6`** na **React `^19.3.1`** — ushahidi: `package.json`.
- **App Router tu** — miundombinu yote iko kwenye `src/app/` (vikundi `(public)`, `(dashboard)`, `(schools)`), na hakuna `src/pages/` wala `pages/` kabisa.

## 2. Maudhui yanahifadhiwa wapi? (mifumo 5 tofauti)

| Aina | Hifadhi | Ushahidi |
|---|---|---|
| **Blog** | **Hardcoded** kwenye TypeScript | `src/lib/blogPosts.ts` (posts 6, `body: string[]`), `src/lib/blogPostsExpansions.ts` |
| **Makala za SEO / Study Guides** | **Database** (`SeoArticle`, body ni HTML ndefu) | `prisma/schema.prisma` (model `SeoArticle`), inaundwa na `scripts/seo/generate.ts` |
| **Past Papers, Notes, Vitabu** | **Database + files kwenye R2/S3** | Models `PastPaper`, `Resource` (`prisma/schema.prisma`); file zinasomwa kupitia `fileUrl/paperUrl` |
| **Shule & Ajira** | **Database** | Models `School`, `Job`; zinaingizwa na scripts (`scripts/jobs/*`, ingestion za shule) |
| **Matokeo ya NECTA** | **DB (`ExamResultArchive`) + faili halisi za HTM** zilizohifadhiwa local/R2 | `src/app/(public)/results/page.tsx`, `scripts/results-server.mjs` |
| **CV module** | **Faili za JSON** (`content/cv/**`, faili 337) | `src/lib/cv/content.ts` (`loadCvJson`), `content/cv/locales/en|sw|fr.json` |

Hakuna CMS (kama WordPress/Strapi) wala Markdown/MDX kwenye tovuti.

## 3. Dynamic routes dhidi ya faili za pekee

Kuna **dynamic routes nyingi** — post moja, ukurasa mmoja wa template:

- `/blog/[slug]`, `/learn/[slug]`, `/jobs/[slug]`, `/notes/[id]`
- `/past-papers/[level]/[subject]/[paper]`, `/schools/school/[slug]`, `/schools/results/[year]/[type]/[school]`
- `/results/standard-4/[regionSlug]/[districtSlug]/[schoolSlug]` (na `form-2`)
- `/cv/[country]/…/[job]`, `/cv/[country]/letters/[type]`, `/cv/[country]/templates/[slug]`

Kila post **haina** faili yake ya `.tsx` — template moja inahudumia post zote za aina hiyo.

## 4. Data inavyoletwa na kuonyeshwa

- **Learn (SeoArticle):** Server Component inayouliza DB kwa `slug` (`prisma.seoArticle.findFirst`, `status: 'PUBLISHED'`), **ISR `revalidate = 300`**, na kuongeza FAQ/Breadcrumb JSON-LD — `src/app/(public)/learn/[slug]/page.tsx`.
- **Blog:** `generateStaticParams()` kutoka kwenye array ya hardcoded `blogPosts` (`src/app/(public)/blog/[slug]/page.tsx`) — SSG, hubadilika tu baada ya rebuild.
- **Jobs / Past Papers / Schools / Results:** Server Components zinazouliza Prisma moja kwa moja (Results ina `revalidate = 1`, kwa hiyo DB ikibadilika inaonekana karibu mara moja).
- **CV:** inasoma JSON files server-side kupitia `loadCvJson`.
- Maudhui makuu yote ni **server-rendered**; client-side fetch hutumika tu kwenye tools za mwingiliano (CV builder/checker, PDF tools).

## 5. Kuongeza post mpya — hatua halisi

- **Learn/SEO post:** ingiza row kwenye `SeoArticle` (kwa script za `scripts/seo/*` zinazoendesha kila siku na cron, au moja kwa moja DB) → inaonekana live ndani ya sekunde 300. **Hakuna rebuild.**
- **Blog post:** hariri `src/lib/blogPosts.ts` → **rebuild + deploy inahitajika** (SSG).
- **Past Paper / Note / Kitabu:** pakia faili kwenye R2 na ingiza row ya DB → Inaonekana (kuna flows za upload kwenye dashboard kwa watumiaji walioidhinishwa).

## 6. Admin panel

Ipo kwenye `src/app/(dashboard)/dashboard/admin/`:

- `content` — **moderation tu** (kuona kiasi cha maudhui na kufuta data ya watumiaji), **sio editor wa posts**.
- `seo` — inaonyesha keywords, scores, makala za karibuni na button ya kuendesha SEO (`SeoRunButton`), lakini **hakuna fomu ya kuandika/kuhariri makala**.
- Nyingine: `schools`, `cv-questions`, `users`, `plans`, `subscriptions`, `settings`, `owners`.

**Hitimisho:** hakuna UI ya kuongeza blog/learn posts bila code/scripts — uundaji wa makala hufanyika kupitia scripts za generation (DeepSeek/Gemini) zinazoendesha na cron.

## 7. Sections zinazotumia kurasa za pekee (sio "posts")

- **Kurasa za static za marketing:** Home, About, Contact, FAQ, Pricing, Privacy, Terms, Disclaimer (`src/app/(public)/*/page.tsx`, kila moja na faili yake).
- **Tools:** ukurasa wa `/tools` + ukurasa wa pekee kwa kila tool (33) — `src/app/(public)/tools/*/page.tsx`.
- **CV:** ukurasa wa hub + ukurasa wa pekee kwa kila tool ya CV (builder, checker, photo, organizer…) chini ya `src/app/(public)/cv/`.
- **Listings zenye template:** Schools (aina/mkoa/boarding/rankings), Results hub + browsers — ni kurasa za template zinazoendeshwa na data, si posts za mwandishi.

---

# Pendekezo: Mabadiliko Madogo Zaidi

**Lengo:** blog yote iwe database posts zinazohudumiwa na dynamic route, bila kubadilisha URL zozote.

1. **Ongeza columns chache tu** kwenye `SeoArticle` iliyopo: `author`, `readTime` (nullable) — hakuna model mpya, hakuna migration kubwa.
2. **Migration ya mara moja:** nakili posts 6 za `blogPosts.ts` kwenye `SeoArticle` (category = `Blog`), slug na tarehe zikiwa **ileile** (`/blog/how-to-study-for-necta-exams` itabaki sawa kabisa).
3. **Badilisha kurasa mbili za blog** (`src/app/(public)/blog/page.tsx` na `[slug]/page.tsx`) zisome DB kama `/learn/[slug]` inavyofanya (ISR `revalidate = 300`, `generateStaticParams` kutoka DB), badala ya ku-import `blogPosts`.
4. **Hakuna kilichobadilika kwingine:** articles za `/learn` zinaendelea kama zilivyo; static pages, tools, CV, schools na results hubaki kwenye miundombinu yao (ni tools/listings, si posts za mwandishi).
5. **Baadaye (hatua ya pili, si lazima sasa):** ongeza editor rahisi kwenye `/dashboard/dashboard/admin/seo` (fomu ya kuandika kichwa/body/FAQ na kuchapisha) ili posts ziweze kuongezwa bila kugusa code.

**Faida:** baada ya hapo, kuongeza blog post ni kuingiza row moja ya DB (au kwa editor) — inaonekana live ndani ya dakika 5, **bila rebuild**, na URL zote za zamani zinaendelea kufanya kazi.
