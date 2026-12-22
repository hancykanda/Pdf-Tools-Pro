# Portal checklists — source verification log (Module 3, CV Phase 2)

Research date: **2026-12-22** (same day the `lastVerified` values in
`content/cv/portal-checklists/*.json` refer to).

Accuracy policy applied:

- Every checklist `item.sourceUrl` is on an official government domain
  (`*.go.tz`, `*.go.ke`, `*.go.ug`, `*.gov.rw`).
- Every item carries `lastVerified: "2026-12-22"`.
- Anything that could **not** be read from an official reachable page is either
  **omitted** or replaced by an explicit *"check the official advert"* item.
  No file size, file format, photo rule or attachment list was invented.
- Copy is original; no text or images were copied from third-party sites.

How the checks were made: direct `webfetch` / `curl` of the official pages
below (HTTP status recorded), plus the public JSON API of the Ajira portal.

---

## 1. Ajira Portal — `ajira` (Tanzania)

| What was checked | Result |
| --- | --- |
| `https://www.ajira.go.tz/` | HTTP 200, Nuxt SPA, HTML title `PO-PSRS`. Page body is an empty shell — application requirements live behind JS/login. |
| `https://www.ajira.go.tz/_nuxt/D-EmIKsT.js` | Route inventory read: `/vacancies`, `/track`, `/auth/login`, `/register`, `/news`, `/articles`, `/whoarewe`. |
| `https://www.ajira.go.tz/api/v1/about` | HTTP 200. Official EN + SW description of PSRS: independent government department established by **s.32(1) Public Service Act, Cap. 298 R.E. 2023**, with vision, mission and statutory functions. |
| `https://www.ajira.go.tz/api/v1/vacancies` | HTTP 200. Current adverts are **PDF attachments** with `published_at` and `expires_at` (closing date) per advert. |
| `https://www.ajira.go.tz/api/v1/news`, `/api/v1/articles`, `/api/v1/useful-links` | HTTP 200 (news, newsletter PDFs, official useful links). |
| `https://ajira.tamisemi.go.tz/` | HTTP 200 — the Ajira link published by TSC (see §2). |
| Advert PDF body (`/baseattachments/advertisementattachments/…`) | **Not readable**: request returns the SPA HTML shell instead of the PDF (download token), so no advert text was used. |

**Verified items (5):** read/download the advert PDF; note the closing date shown on
the vacancies list; register or sign in to apply; prepare files named in the advert;
track the application on the portal's tracking page. **Placeholder (1):** check the
advert for file types and size limits. FAQ facts: who PSRS is and the legal basis, where
the closing date appears, that no public size limit is published, how to follow up.

**Omitted (not verifiable on an official public page):** exact upload size in
MB, accepted file formats, passport photo requirements, ID/passport
requirements for the online form, number of attachments, notification wording.

---

## 2. Teachers Service Commission — `tsc` (Tanzania)

| Page | What was verified |
| --- | --- |
| `https://www.tsc.go.tz/` | HTTP 200. Site navigation, announcements, "Nifanyaje?" how-to section, Ajira Portal link. |
| `https://www.tsc.go.tz/howdois/apply-for-teaching-post` | HTTP 200. Official text: *"Baada ya Serikali kutangaza Ajira, unaweza kuomba bonyeza hapa → https://ajira.tamisemi.go.tz/"* (after the Government announces vacancies you apply via the Ajira Portal). |
| `https://www.tsc.go.tz/pages/appointment-and-registration` | HTTP 200. Official text: appointment/registration procedure set out in **Regulation No. 3(a)–(d) of the TSC Regulations, 2016**; a posted teacher fills the employment contracts with the employer; TSC verifies the contracts and their important attachments; registration then issues a **registration number (TSC Na.)** at district level. |
| `https://www.tsc.go.tz/announcements` | HTTP 200 — where TSC publishes vacancy announcements. |
| `https://www.tsc.go.tz/faqs` | HTTP 200 — official FAQ hub (Maswali na Majibu). |

**Verified items:** apply via the Ajira Portal (TSC's own how-to link); read the
TSC vacancy announcement; know the 2016 regulations; keep the TSC registration
number; complete contracts and attachments after appointment; check documents
before submitting; check the TSC FAQs. Placeholder item: file types/size →
"check the official advert" (`https://ajira.tamisemi.go.tz/`).

**Omitted:** any list of documents a teaching applicant must attach (only
written inside each advert), upload limits, photo requirements, TSC-number
mandatory wording for a specific advert.

---

## 3. PSC Kenya — `psckjobs` (Kenya)

| Page | What was verified |
| --- | --- |
| `https://www.psckjobs.go.ke/` | HTTP 200. **"Quick Guiding Steps" 1–5**: register with ID/Passport number, surname, current e-mail, password; log in to apply; provide personal details, professional and academic qualifications, experience, membership of professional bodies, referees and other relevant information before submitting — *incomplete applications will not be considered*; print/keep the Feedback Report (application summary); amend/revisit the application any time before the advert closure date. Disclaimer quoting **s.100(4) Public Service Commission Act 2017** (fine ≤ Kshs 200,000 and/or ≤ 2 years). Inquiries: `contactcentre@publicservice.go.ke`, landline +254 (0)20 2223901 / 254 20 2227471, call centre 020 4865000. |
| `https://www.psckjobs.go.ke/IdentityVerification.aspx` | HTTP 200. Register/Sign-up flow asks for ID number (digits only), **serial number printed on the ID card**, names, date of birth, sex. |
| `https://www.psckjobs.go.ke/ActiveJobsAdverts.aspx` | HTTP 200. Advert table columns: advert number, position, job scale, ministry, number of vacancies, **years of experience required**, advert category, advert date, **advert close date**, "Advert Details" (detail view needs a postback/session, so its contents were not read). |
| `https://www.psckjobs.go.ke/OtherDocs/OnlinInterviewsInstructions.pdf` | HTTP 200, text extracted: official video-interview rules — smart device with working front camera and good audio, headphones where possible, Cisco Webex Meetings app, reliable internet, lit and quiet room, open the address five minutes early, sign in with ID number + first name + surname. |
| `https://pscims.publicservice.go.ke/puio/` | HTTP 200 — separate system for public universities and independent offices jobs. |

**Verified items (9):** registration fields; sign-in to apply; open Advert Details
and note the closing date; complete all sections before submitting; only true
information (statutory penalty); save the application summary; amend before
closing; read the official video-interview instructions; use the separate PU/IO
system. **Placeholder (1):** check the advert for attachments/limits.

**Omitted:** upload size limits, accepted file formats, photo requirements,
certificate-attestation rules, the exact document list inside an individual
advert.

---

## 4. Uganda Public Service Commission — `uganda-psc` (Uganda)

| Page | What was verified |
| --- | --- |
| `https://psc.go.ug/` | HTTP 200. "ORAMIS: apply for jobs and lodge appeals online"; *"The Commission does not charge any fee to apply, to be shortlisted, to be interviewed or to be appointed"*; a shortlist notice asking shortlisted applicants to check the venue and bring their national ID and original academic documents. |
| `https://psc.go.ug/vacancies` | HTTP 200. *"Posts advertised by the Commission. Read the details here, then apply on ORAMIS before the closing date. Applying is free: anyone who asks you for money is a fraudster."* Advert search by post/keyword and ministry. |
| `https://psc.go.ug/recruitment` | HTTP 200. Full official process: read advert (minimum qualifications, experience, closing date — *"If you do not meet the minimum requirements, you will not be shortlisted"*); create ORAMIS account with **NIN, e-mail, phone** (*"One person, one account"*); complete profile and **upload clear scans of National ID, academic certificates and transcripts, professional certificates**; foreign qualifications verified/equated by **NCHE or UNEB**; submit before closing date and time (ORAMIS confirms); shortlisting published under Shortlists and results with ORAMIS notification; aptitude/practical tests before oral interview; bring National ID and original documents; results published, appointment letter issued by the Permanent Secretary or Head of Department. **Documents to prepare** table: identity — National ID (or NIN); academic — certificates and transcripts from O Level upwards; professional — registration/practising certificates where the job needs them; experience — appointment letters or employer references. Local government jobs go to District/City Service Commissions; teachers and health workers to Education/Health Service Commissions. |
| `https://psc.go.ug/faqs` | HTTP 200. Free to apply (report fraudsters); where jobs are advertised (site, ORAMIS, national newspapers); how to apply (account → profile → academic documents + National ID → submit before deadline; *the website does not accept applications*); more than one post allowed unless the advert says otherwise, separate application each; foreign qualification equating; shortlist notification; interview documents — **National ID, original academic and professional certificates and transcripts, and any other document named in the invitation**; interview dates fixed. |
| `https://vacancies.psc.go.ug/` | HTTP 200. "Finding and Applying for Uganda Government Jobs — Create or View your profile and apply for Jobs. Please beware, there is never an application fee to apply for a Uganda Government job. Register as a new user." |
| `https://vacancies.psc.go.ug/ors` (linked from the Ministry site) | **HTTP 404** at verification time — recorded here; the checklist therefore points users at `vacancies.psc.go.ug` directly. |
| `https://www.publicservice.go.ug/` | HTTP 200. Ministry home links "Apply for jobs" → `vacancies.psc.go.ug/ors`. |

**Verified items (10):** read advert for qualifications/experience/closing date;
create ORAMIS account with NIN; complete profile and upload clear scans
(document list above); verify foreign qualifications first; submit before the
deadline through ORAMIS; separate application per post; never pay anyone;
bring National ID + originals if shortlisted; local-government jobs via Service
Commissions; start from an official government link. **Placeholder (1):** check
the advert for attachments/limits.

**Omitted:** upload size limit and accepted file formats for ORAMIS (not
published on the public pages read).

---

## 5. MIFOTRA — `mifotra` (Rwanda)

| Page | What was verified |
| --- | --- |
| `https://www.mifotra.gov.rw/` | HTTP 200. Site navigation with **E-RECRUITMENT** entry → `https://e-recruitment.mifotra.gov.rw/#/e-recruitment`; quick links (Rwanda National Internship Programme, Ingazi, LMIS, Graduate Tracking System). |
| `https://www.mifotra.gov.rw/services` | HTTP 200. Official service description: **"Rwanda Civil Service Recruitment Portal — Do you want to become a public servant in Rwanda? Find a job that matches your skills and qualification and apply online."** → `https://recruitment.mifotra.gov.rw/`. |
| `https://recruitment.mifotra.gov.rw/` | HTTP 200 — SPA shell ("E-Recruitment – Rwanda Recruitment System Portal, you need to enable JavaScript"). No readable requirements. |
| `https://e-recruitment.mifotra.gov.rw/` | HTTP 200 — React SPA shell; no readable requirements without login/JS. |

**Verified items (5):** apply through the official recruitment portal named by
the ministry; start from the ministry's E-RECRUITMENT entry; choose a post
matching your skills and qualifications (ministry's own wording); internship
programme link; keep a copy and follow the ministry's Updates.
**Placeholder (1):** check the advert for documents, formats and file limits.

**Omitted:** every concrete requirement (attachments, formats, sizes, photo,
language of application, deadlines) — none of it is readable on the public
pages, so nothing was guessed.

---

## Summary — verified vs omitted

| Portal | Verified items | Placeholder "check the official advert" | Omitted claims |
| --- | --- | --- | --- |
| `ajira` (TZ) | 5 | 1 (file types/size) | upload MB, formats, photo, ID rules, attachment count |
| `tsc` (TZ) | 7 | 1 (file types/size) | per-advert document list, upload limits, photo rules |
| `psckjobs` (KE) | 9 | 1 (attachments/limits) | upload MB, formats, photo, attestation rules |
| `uganda-psc` (UG) | 10 | 1 (attachments/limits) | ORAMIS upload size and formats |
| `mifotra` (RW) | 5 | 1 (documents/formats/limits) | all concrete requirements, application language, deadlines |

Total: **36 verified items + 5 explicit "check the official advert" placeholders**
(41 items overall), each with an official-domain `sourceUrl` and
`lastVerified: 2026-12-22`.

Re-check procedure for a future session: re-fetch the URLs in the tables above,
confirm the wording still exists, and bump `lastVerified` only for items whose
page still shows the statement.
