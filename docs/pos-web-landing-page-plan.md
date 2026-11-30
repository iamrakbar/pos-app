# SOEAT POS — Web Landing Page Launch Plan

> Execution-ready plan for launching the SOEAT POS marketing website as soon as possible.

## Document properties

| Property              | Value                                                          |
| --------------------- | -------------------------------------------------------------- |
| Project               | SOEAT POS landing page                                         |
| Status                | Ready for kickoff                                              |
| Priority              | P0                                                             |
| Last updated          | 8 August 2026                                                  |
| Launch approach       | Fast MVP, then iterative expansion                             |
| Primary language      | Bahasa Indonesia                                               |
| Secondary language    | English, after Indonesian launch                               |
| Target audience       | Indonesian F&B merchants                                       |
| Initial segment       | Single-outlet cafés, bakeries, and casual dining               |
| Primary conversion    | Request a demo / start pilot                                   |
| Product owner         | _TBD_                                                          |
| Design owner          | _TBD_                                                          |
| Web engineering owner | _TBD_                                                          |
| Content owner         | _TBD_                                                          |
| Commercial owner      | _TBD_                                                          |
| Source positioning    | [`sales-deck-draft.md`](./sales-deck-draft.md)                 |
| Delivery roadmap      | [`pos-product-project-plan.md`](./pos-product-project-plan.md) |
| Product roadmap       | [`pos-feature-roadmap.md`](./pos-feature-roadmap.md)           |

---

## 1. Objective

Launch a credible, fast, mobile-first landing page that:

1. explains SOEAT POS in under 10 seconds,
2. shows how it helps Indonesian F&B merchants,
3. demonstrates product value without overstating readiness,
4. captures qualified demo and pilot requests,
5. gives the sales team one canonical URL to share,
6. establishes a foundation for pricing, content, SEO, and campaign pages.

### Primary message

> **Operasional restoran lebih rapi. Pesanan lebih cepat. Data tetap milik merchant.**

### Supporting message

> Satu aplikasi untuk kasir, pesanan, meja, menu, pembayaran, struk, dan laporan harian.

### Recommended primary CTA

**Jadwalkan Demo**

### Recommended secondary CTA

**Lihat Cara Kerja**

Before a self-service signup and onboarding funnel are production-ready, the page should optimize for assisted demos and founding-merchant pilots rather than “Buy now.”

---

## 2. Launch strategy

### Phase 1 — Fast launch

**Goal:** publish a polished single page with a working conversion path.

**Target duration:** 3–5 focused working days after brand assets, domain access, and form destination are available.

Include:

- Responsive single-page website
- Hero and primary value proposition
- Merchant pain points
- Core current capabilities
- How it works
- QR table-ordering story
- Receipt and printer story
- Product screenshots or device mockups
- Target merchant segments
- Readiness-safe future vision for reports, KDS, and multi-outlet
- Founding-merchant pilot offer
- Lead form and WhatsApp/contact fallback
- FAQ
- Privacy and terms links
- Basic SEO, analytics, and conversion events

Do not block Phase 1 on:

- CMS
- Blog
- Customer login
- Self-service subscription purchase
- Full English localization
- Pricing calculator
- Interactive product tour
- KDS or multi-outlet product footage
- Complex animation

### Phase 2 — Conversion optimization

Start after the page has real traffic and at least 10–20 qualified leads.

- Publish validated package pricing
- Add real merchant logos and testimonials with consent
- Add measured case study
- Add demo booking calendar
- Add product video
- Add industry-specific variants for café, bakery, and restaurant
- Add English version if lead data supports it
- Add lead attribution and CRM automation
- Run copy and CTA experiments

### Phase 3 — Growth website

- SEO content hub
- Feature detail pages
- Pricing and comparison pages
- Hardware bundle pages
- Help center and onboarding content
- Partner/payment integration pages
- City and vertical campaign pages
- Self-service trial and subscription flow

---

## 3. Audience and jobs to be done

| Audience           | Current problem                           | Desired outcome                                    | Landing-page response                                      |
| ------------------ | ----------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------- |
| Owner/operator     | Cannot see daily performance clearly      | Know sales and order activity without manual recap | Show dashboard and reporting value                         |
| Cashier            | Slow or error-prone order entry           | Complete orders quickly and accurately             | Show catalog, category, cart, and add-ons                  |
| Restaurant manager | Table and order information is fragmented | Keep dine-in operations organized                  | Show areas, tables, order status, and QR flow              |
| Kitchen lead       | Tickets are verbal or disconnected        | Receive clear, ordered tickets                     | Present KDS as upcoming, not available now                 |
| Growing merchant   | Each outlet uses separate tools           | Control multiple outlets centrally                 | Present multi-outlet as roadmap/design-partner opportunity |
| Small F&B merchant | POS feels expensive or complicated        | Start with essential tools and support             | Emphasize guided setup and accessible pilot                |

### Primary visitor questions

The page must answer these in order:

1. What is SOEAT POS?
2. Is it made for a business like mine?
3. Which problem does it solve today?
4. What does the workflow look like?
5. Does it support dine-in, takeaway, QR ordering, payment, and printing?
6. What is available now versus coming later?
7. How much will it cost?
8. How do I try it or talk to someone?
9. Can I trust the company with my operations and data?

---

## 4. Information architecture

### Launch routes

| Route               | Purpose                            | Phase               |
| ------------------- | ---------------------------------- | ------------------- |
| `/`                 | Main Indonesian landing page       | Phase 1             |
| `/privacy`          | Privacy policy                     | Phase 1             |
| `/terms`            | Terms or service terms             | Phase 1             |
| `/thank-you`        | Lead confirmation and next step    | Phase 1             |
| `/pricing`          | Detailed package comparison        | Phase 2             |
| `/features/*`       | Feature-specific acquisition pages | Phase 2/3           |
| `/id/*` and `/en/*` | Explicit localized route model     | Phase 2 if required |

### Navigation

- Logo
- Fitur
- Cara Kerja
- Untuk Siapa
- Harga or Paket Pilot
- FAQ
- **Jadwalkan Demo** button

Keep navigation anchored to page sections for the first release.

---

## 5. Homepage section plan and draft copy

## Section 1 — Header

### Content

- SOEAT POS logo
- Short navigation
- Primary CTA
- Mobile menu

### Behavior

- Sticky after the visitor scrolls past the hero.
- CTA remains visible on desktop and mobile.
- Header must not consume excessive mobile viewport height.

---

## Section 2 — Hero

### Eyebrow

**POS untuk restoran dan UMKM kuliner Indonesia**

### Headline

# Operasional restoran lebih rapi. Pesanan lebih cepat.

### Supporting copy

Kelola kasir, pesanan, meja, menu, pembayaran, struk, dan laporan harian dalam satu aplikasi yang dibuat untuk alur bisnis F&B.

### CTAs

- Primary: **Jadwalkan Demo**
- Secondary: **Lihat Cara Kerja**

### Trust line

_Pilot untuk merchant terpilih • Setup didampingi • Cocok untuk ponsel dan tablet_

### Visual

Use one strong product composition:

- POS product grid on a tablet
- Order list or dashboard behind it
- Small table-QR card as supporting element

Do not show roadmap UI as though it is already live.

---

## Section 3 — Merchant pain points

### Headline

## Ramai belum tentu rapi

### Cards

1. **Pesanan mudah terlewat**  
   Catatan manual dan chat terpisah membuat informasi sulit dilacak.

2. **Kasir dan meja tidak terhubung**  
   Pelayan harus mengulang informasi dan pelanggan menunggu lebih lama.

3. **Laporan datang terlambat**  
   Pemilik baru memahami hasil usaha setelah rekapan selesai.

4. **Perangkat bekerja sendiri-sendiri**  
   Menu, pembayaran, printer, dan bukti transaksi tidak berada dalam satu alur.

### Transition copy

SOEAT POS menyatukan alur tersebut dari pesanan hingga laporan.

---

## Section 4 — Core value proposition

### Headline

## Semua yang dibutuhkan untuk menjalankan transaksi harian

### Feature groups

| Feature                     | Copy                                                                             | Readiness        |
| --------------------------- | -------------------------------------------------------------------------------- | ---------------- |
| Kasir cepat                 | Cari produk, pilih kategori, atur jumlah, dan tambahkan modifier dari satu layar | Available        |
| Dine-in dan takeaway        | Pilih tipe pesanan dan meja dalam alur checkout                                  | Available        |
| Menu mandiri                | Kelola produk, kategori, stok produk jadi, dan add-on                            | Pilot validation |
| Area dan meja               | Atur area, kapasitas, status meja, dan QR unik                                   | Pilot validation |
| Pembayaran                  | Catat pembayaran tunai dan elektronik                                            | Pilot validation |
| Pesanan                     | Pantau daftar, detail, pembayaran, dan status order                              | Available        |
| Struk dan printer           | Atur layout struk dan cetak melalui printer yang kompatibel                      | Pilot validation |
| Dashboard dan laporan dasar | Lihat ringkasan operasional dan pendapatan                                       | Available        |

The public page should not display internal readiness labels. The labels exist here to control what screenshots and claims may be used.

---

## Section 5 — How it works

### Headline

## Dari pilih menu sampai laporan, tetap dalam satu alur

### Steps

1. **Pilih pesanan**  
   Kasir memilih menu dan add-on, atau pelanggan memulai dari QR meja.

2. **Konfirmasi order**  
   Tentukan dine-in/takeaway, meja, pelanggan, dan catatan.

3. **Terima pembayaran**  
   Proses tunai atau pembayaran elektronik sesuai konfigurasi merchant.

4. **Cetak dan pantau**  
   Cetak struk, lihat status pesanan, dan pantau ringkasan usaha.

### Recommended visual

A horizontal desktop flow that becomes a vertical mobile timeline.

---

## Section 6 — QR ordering

### Headline

## Setiap meja punya jalur order sendiri

### Copy

Buat QR unik berdasarkan meja, preview sebelum digunakan, lalu download atau bagikan untuk dicetak. Ketika pelanggan scan, halaman order terbuka dengan konteks meja yang tepat.

### Benefits

- Mengurangi antrean dan waktu tunggu
- Mengurangi kesalahan nomor meja
- Membantu merchant membangun kanal pemesanan langsung
- QR dapat dibuat ulang dari pengaturan area dan meja

### CTA

**Lihat Demo QR Meja**

Only enable this CTA when a safe demo customer-order environment exists. Until then, scroll to or open the demo form.

---

## Section 7 — Receipt and printing

### Headline

## Bukti transaksi dalam format yang dibutuhkan merchant

### Current copy

Atur tampilan struk, ukuran kertas, logo, header, footer, dan printer yang digunakan outlet.

### Near-term digital-receipt copy

Preview struk dari detail pesanan, simpan sebagai PNG, atau bagikan melalui aplikasi pilihan merchant—tanpa menghilangkan alur cetak langsung.*

`*` Publish the download/share claim only after the Skia receipt export feature is production-ready. Before that, label it **Segera hadir**.

### Visual

- Side-by-side 58 mm and 80 mm receipt previews
- Print, Save Image, and Share actions
- Small “Segera hadir” badge on unimplemented actions

---

## Section 8 — Owner visibility

### Headline

## Dari transaksi menjadi keputusan bisnis

### Available today

- Dashboard summary
- Orders and payment status
- Earnings summary

### Roadmap vision

- Sales, payment, tax, product, category, cashier, and channel reports
- Date and outlet filters
- CSV/PDF export
- Scheduled owner summaries
- KDS preparation-time and bottleneck reporting
- Consolidated multi-outlet reporting

### Copy rule

Use **“Sedang dikembangkan”** or **“Bergabung sebagai design partner”** for advanced reporting until reconciled production reports are available.

---

## Section 9 — Built to grow

### Headline

## Mulai dari satu outlet. Bertumbuh tanpa mengganti fondasi.

### Three cards

#### Reports

Pantau performa penjualan, pembayaran, produk, dan outlet dari data transaksi yang konsisten.

#### Kitchen Display System

Hubungkan pesanan kasir dan QR ke station dapur dengan ticket timer, routing, dan status persiapan.

#### Multi-outlet

Kelola katalog, akses pengguna, konfigurasi outlet, dan consolidated reports dalam satu organisasi.

### Required label

**Roadmap / Design partner opportunity**

These cards communicate direction and collect design-partner demand; they must not appear under a “features available now” heading.

---

## Section 10 — Merchant segments

### Headline

## Dibuat untuk berbagai cara bisnis F&B bekerja

| Segment           | Highlight                                                |
| ----------------- | -------------------------------------------------------- |
| Kafe              | Menu visual, add-ons, dine-in, takeaway, and QR ordering |
| Bakery            | Product catalog, stock product, takeaway, and receipts   |
| Casual dining     | Areas, tables, order status, printer, and QR ordering    |
| Food court tenant | Fast checkout and clear order status                     |
| Cloud kitchen     | Order operations foundation and future KDS/delivery      |

Avoid claiming suitability for complex fine dining, franchise operations, or unreliable offline environments until the relevant workflows exist.

---

## Section 11 — Pilot offer

### Headline

## Jadilah founding merchant SOEAT POS

### Offer

- Guided setup for one outlet
- Menu, category, area, and table configuration support
- One online training session
- Direct feedback channel with the product team
- Product review on days 14, 30, and 60
- Founding-merchant commercial offer after successful validation

### CTA

**Daftar Pilot**

### Scarcity rule

Only display a fixed number of pilot slots if capacity is real and tracked.

---

## Section 12 — Pricing

### Phase 1 recommendation

Show **“Pilot package—contact us”** rather than binding public subscription prices until package limits, payment fees, taxes, and feature availability are approved.

Optionally show indicative pricing with explicit wording:

> Paket direncanakan mulai dari **Rp149.000/outlet/bulan** setelah masa pilot. Harga, fitur, dan ketentuan dapat berubah sebelum peluncuran umum.

### Phase 2 package cards

- Starter — Rp149.000/outlet/month
- Growth — Rp299.000/outlet/month
- Pro — Rp499.000/outlet/month
- Enterprise — Contact sales

Use the approved feature matrix from the sales deck. Roadmap features require an asterisk and availability note.

---

## Section 13 — Trust and readiness

### Headline

## Transparan tentang transaksi dan status sistem

### Points

- The backend remains the transaction source of truth.
- Network problems are shown rather than presented as successful transactions.
- Payment confirmation follows the backend/payment provider state.
- Sensitive payment information is not placed in push-notification payloads.
- Supported printers are validated by model.
- Pilot merchants receive a defined support and escalation channel.

Do not publish unverified uptime, certification, security, merchant-count, or revenue-improvement claims.

---

## Section 14 — FAQ

### Apakah SOEAT POS sudah dapat digunakan?

SOEAT POS sedang dibuka untuk merchant pilot terpilih. Tim akan membantu validasi perangkat, menu, pembayaran, dan printer sebelum digunakan untuk transaksi harian.

### Perangkat apa yang dibutuhkan?

SOEAT POS dirancang untuk ponsel dan tablet yang kompatibel. Printer bersifat opsional; tim akan memberikan daftar printer yang sudah diuji.

### Apakah mendukung dine-in dan takeaway?

Ya. Tipe pesanan dine-in dan takeaway tersedia, termasuk pemilihan meja untuk dine-in.

### Apakah pelanggan dapat memesan dari meja?

Merchant dapat membuat QR unik untuk setiap meja. Aktivasi penuh pemesanan dan pembayaran pelanggan mengikuti hasil validasi customer-order end-to-end.

### Apakah mendukung QRIS?

Alur pembayaran elektronik tersedia. Dukungan QRIS, rekonsiliasi, MDR, dan settlement akan mengikuti partner pembayaran yang digunakan merchant.

### Apakah dapat dipakai tanpa internet?

Saat ini aplikasi dapat mendeteksi gangguan jaringan, tetapi transaksi offline penuh belum tersedia. Koneksi internet yang stabil tetap diperlukan selama pilot.

### Apakah ada KDS dan multi-outlet?

KDS dan multi-outlet berada dalam roadmap. Merchant dengan kebutuhan tersebut dapat mendaftar sebagai design partner untuk membantu membentuk prioritas dan alur produk.

### Apakah struk dapat diunduh atau dibagikan?

Fitur preview, download PNG, dan share sedang disiapkan. Sampai fitur tersebut dirilis, merchant tetap dapat mengatur dan mencetak struk melalui printer yang kompatibel.

### Berapa harganya?

Harga pilot dan paket peluncuran akan dikonfirmasi setelah kebutuhan outlet, perangkat, printer, dan pembayaran dipahami.

---

## Section 15 — Final CTA and footer

### Final CTA headline

## Siap melihat alur SOEAT POS di bisnis Anda?

### Copy

Jadwalkan demo singkat dan simulasikan satu transaksi nyata dari pilih menu hingga struk.

### CTAs

- **Jadwalkan Demo**
- **Hubungi via WhatsApp**

### Footer

- Legal company name
- Business address
- Sales email
- WhatsApp/contact number
- Privacy
- Terms
- Social accounts
- Copyright

All legal identity and contact information must be approved before launch.

---

## 6. Lead-capture design

### Minimum form fields

- Full name
- Business name
- City
- Business type
- Number of outlets
- Estimated daily transactions
- Current POS, if any
- Primary need
- WhatsApp number
- Email, optional unless required by CRM
- Consent checkbox linking to privacy policy

### Primary-need options

- Kasir dan pembayaran
- Dine-in dan QR ordering
- Printer dan struk
- Reports
- Kitchen Display System
- Multi-outlet
- Other

### Form behavior

- Validate inline with Indonesian error copy.
- Preserve entered data after recoverable submission errors.
- Prevent duplicate rapid submission.
- Show clear loading and success states.
- Send visitors to `/thank-you` or display an equivalent confirmation.
- State expected response time only after sales capacity is approved.
- Track consent timestamp and source parameters.
- Never expose CRM or messaging credentials in browser code.

### Lead routing

```text
Landing form
    ↓
Validated server endpoint
    ↓
CRM / lead database
    ├── Sales notification
    ├── Confirmation message
    └── Source and campaign attribution
```

For the fastest safe launch, a managed form provider may be used temporarily if it supports Indonesian privacy needs, spam protection, exports, and server-side secret handling.

---

## 7. Visual direction

### Design principles

- Product-first rather than illustration-heavy
- Warm and appetizing without looking like a food marketplace
- High contrast and readable on inexpensive mobile screens
- Real UI and merchant workflow over abstract technology imagery
- Short sections, clear headings, and repeated conversion opportunities
- Subtle motion that never delays content or harms mobile performance

### Required assets

| Asset                         | Owner            |     Required for launch     |
| ----------------------------- | ---------------- | :-------------------------: |
| Approved SOEAT POS logo       | Brand            |             Yes             |
| Color and typography tokens   | Design           |             Yes             |
| POS hero screenshot           | Product/design   |             Yes             |
| Product grid screenshot       | Product/design   |             Yes             |
| Order list/detail screenshot  | Product/design   |             Yes             |
| Area/table and QR screenshot  | Product/design   |             Yes             |
| Receipt/printer screenshot    | Product/design   |             Yes             |
| Dashboard/earnings screenshot | Product/design   |             Yes             |
| KDS concept                   | Design           | No; only with roadmap label |
| Multi-outlet concept          | Design           | No; only with roadmap label |
| Merchant photography          | Marketing        |    Optional for Phase 1     |
| Customer logos/testimonials   | Commercial/legal |    Phase 2, with consent    |

### Screenshot rules

- Use realistic but fictional merchant and order data.
- Do not expose names, phones, addresses, IDs, tokens, or real payments.
- Keep locale and currency consistently Indonesian.
- Use the same visual theme throughout the page.
- Show mobile and tablet contexts where helpful.
- Label conceptual roadmap UI clearly.

---

## 8. Technical recommendation

### Platform decision

Choose the implementation with the shortest path to the existing deployment capability. If no web marketing stack exists, recommended options are:

1. **Next.js static-first site** when React expertise, future content routes, localization, and server-side lead handling are priorities.
2. **Astro static site** when maximum simplicity and minimal client JavaScript are priorities.
3. **Existing company CMS/site stack** when deployment, domain, analytics, and content ownership are already operational.

Do not introduce a CMS for the first release unless a non-engineering owner must change content weekly from day one.

### Phase 1 architecture

```text
Static-first pages
    ├── Responsive product sections
    ├── Optimized local images
    ├── Minimal interactive navigation/FAQ
    ├── Server-side lead endpoint
    ├── Analytics and consent
    └── Privacy, terms, and thank-you pages
```

### Required implementation qualities

- TypeScript
- Reusable section and CTA components
- Content separated from layout enough to support later localization
- Responsive design from 320 px upward
- Semantic HTML and keyboard navigation
- Server-rendered or statically generated primary content
- Optimized images with explicit dimensions
- No autoplay video in the initial hero
- Environment-specific analytics and form configuration
- Preview deployment for approval
- Production rollback path

### Repository decision

Decide at kickoff whether the landing page lives:

- in the existing corporate web repository,
- in a dedicated `soeat-pos-web` repository, or
- in a monorepo package managed with the broader SOEAT web stack.

Do not place a public web landing implementation inside the mobile app repository solely for convenience unless the deployment architecture intentionally supports it.

---

## 9. SEO plan

### Primary topic

**Aplikasi kasir restoran / POS restoran Indonesia**

### Supporting topics

- aplikasi kasir kafe
- aplikasi kasir UMKM kuliner
- POS restoran dengan QR menu/order
- aplikasi kasir dengan printer thermal
- sistem kasir dine-in dan takeaway
- kitchen display system Indonesia
- POS multi outlet restoran
- laporan penjualan restoran

### On-page requirements

- Unique title and meta description
- One clear H1
- Descriptive headings in logical order
- Canonical URL
- Open Graph and social preview image
- Organization and SoftwareApplication structured data after legal review
- Robots and sitemap
- Descriptive image alt text
- Internal links to privacy, terms, and later feature pages

### Draft metadata

**Title:** SOEAT POS — Aplikasi Kasir Restoran dan UMKM Kuliner

**Description:** Kelola kasir, pesanan, meja, menu, pembayaran, struk, dan laporan dalam satu aplikasi POS yang dibuat untuk bisnis F&B Indonesia.

Avoid creating low-value city keyword pages until the product has real local operations and useful location-specific content.

---

## 10. Analytics and measurement

### Funnel

```text
Landing view
    ↓
Feature / workflow engagement
    ↓
Demo CTA click
    ↓
Form start
    ↓
Qualified lead submission
    ↓
Demo completed
    ↓
Pilot activated
```

### Events

| Event                 | Trigger                                | Useful properties                |
| --------------------- | -------------------------------------- | -------------------------------- |
| `landing_viewed`      | Initial qualified page view            | source, campaign, device, locale |
| `nav_clicked`         | Header navigation                      | target section                   |
| `demo_cta_clicked`    | Any demo CTA                           | section, variant                 |
| `whatsapp_clicked`    | WhatsApp CTA                           | section, source                  |
| `feature_viewed`      | Feature section enters meaningful view | feature                          |
| `pricing_viewed`      | Pricing/pilot section viewed           | version                          |
| `lead_form_started`   | First field interaction                | source                           |
| `lead_form_submitted` | Server confirms submission             | lead category, outlet range      |
| `lead_form_failed`    | Submission fails                       | safe error category              |
| `faq_opened`          | FAQ disclosure opens                   | question ID                      |

Do not send phone, email, full name, or other personal data to general analytics platforms.

### Initial KPIs

| KPI                                  |    Initial benchmark | Review cadence |
| ------------------------------------ | -------------------: | -------------- |
| Mobile Lighthouse performance        |                 ≥ 90 | Every release  |
| Largest Contentful Paint             | ≤ 2.5 seconds at p75 | Weekly         |
| Cumulative Layout Shift              |         ≤ 0.1 at p75 | Weekly         |
| Lead-form completion                 |   Establish baseline | Weekly         |
| Landing-to-qualified-lead conversion |   Establish baseline | Weekly         |
| Qualified-lead-to-demo conversion    |   Establish baseline | Weekly         |
| Demo-to-pilot conversion             |   Establish baseline | Monthly        |

Do not set aggressive conversion targets without an initial traffic-source baseline.

---

## 11. Accessibility and performance acceptance

### Accessibility

- WCAG 2.2 AA target for launch-critical pages
- Keyboard-accessible navigation, FAQ, and form
- Visible focus indicators
- Correct labels, descriptions, and error association
- Sufficient text and button contrast
- No information communicated only by color
- Reduced-motion support
- Meaningful image alt text; decorative images ignored
- Logical heading order
- Touch targets appropriate for mobile

### Performance budgets

- Initial JavaScript kept minimal; target under 150 KB compressed where practical
- Hero image optimized and responsive
- No layout shift from images or web fonts
- Fonts subset and preloaded only when necessary
- Third-party scripts reviewed and deferred
- Analytics does not block interaction
- Lazy-load below-the-fold media
- Avoid background video in Phase 1

---

## 12. Privacy, security, and compliance

- Obtain approval for legal company identity and policies.
- Collect only fields required to qualify and contact a lead.
- Display consent language and link to privacy policy.
- Protect form endpoint with validation, rate limiting, and spam controls.
- Keep messaging, email, analytics, and CRM credentials server-side.
- Sanitize all submitted values.
- Define retention and deletion for lead data.
- Do not place sensitive data in URLs or analytics events.
- Use HTTPS and secure response headers.
- Complete a third-party script and cookie review before launch.
- Provide consent controls where required by selected analytics/advertising tools.

---

## 13. Five-day execution plan

This is an aggressive schedule and assumes one focused designer, one web engineer, rapid approvals, existing brand basics, and no unresolved legal/domain access.

| Day   | Product/content                             | Design                                  | Engineering                                    | Commercial/ops                              | Exit condition                |
| ----- | ------------------------------------------- | --------------------------------------- | ---------------------------------------------- | ------------------------------------------- | ----------------------------- |
| Day 0 | Approve scope, CTA, claims, and pilot offer | Confirm visual direction                | Select stack/repo/hosting                      | Confirm form destination and response owner | All blockers assigned         |
| Day 1 | Finalize homepage copy and FAQ              | Hero and core section layouts           | Scaffold app, tokens, routes, metadata         | Approve lead fields and contact details     | Content and structure frozen  |
| Day 2 | Review product accuracy                     | Complete responsive sections and assets | Build header, hero, features, workflow, FAQ    | Configure CRM/form workflow                 | Core page complete in preview |
| Day 3 | QA claims and readiness labels              | Polish states and mobile                | Implement form, analytics, privacy/terms, SEO  | Test lead routing and notification          | End-to-end lead succeeds      |
| Day 4 | Final content proof                         | Visual QA                               | Accessibility, performance, browser, device QA | Sales acceptance and response rehearsal     | Launch checklist passes       |
| Day 5 | Publish release note                        | Support launch assets                   | Production deploy, monitor, rollback ready     | Respond to leads and verify attribution     | Landing page live             |

If required inputs are not available, launch a smaller page with hero, core features, pilot CTA, FAQ, and legal links instead of slipping for optional sections.

---

## 14. Notion task database seed

| ID      | Task                                       | Owner               | Priority | Status      | Due                   | Dependency                            | Acceptance summary                    |
| ------- | ------------------------------------------ | ------------------- | -------- | ----------- | --------------------- | ------------------------------------- | ------------------------------------- |
| WEB-001 | Approve domain and public product name     | Product/brand       | P0       | Not started | Day 0                 | Decision makers                       | Domain and spelling documented        |
| WEB-002 | Approve primary CTA and pilot offer        | Product/commercial  | P0       | Not started | Day 0                 | Pilot capacity                        | One offer used across page            |
| WEB-003 | Approve feature readiness claims           | Product/engineering | P0       | Not started | Day 0                 | Current roadmap                       | No roadmap feature shown as live      |
| WEB-004 | Select repository, stack, and hosting      | Engineering         | P0       | Not started | Day 0                 | Existing web inventory                | Preview and production path confirmed |
| WEB-005 | Approve legal identity and contact details | Legal/commercial    | P0       | Not started | Day 1                 | Company information                   | Footer data verified                  |
| WEB-006 | Finalize Indonesian homepage copy          | Content/product     | P0       | Drafted     | Day 1                 | WEB-002/003                           | Copy approved in document             |
| WEB-007 | Produce screenshot dataset                 | Product/design      | P0       | Not started | Test account          | No real personal data present         |
| WEB-008 | Design responsive page                     | Design              | P0       | Not started | Brand assets and copy | Mobile/desktop approved               |
| WEB-009 | Build page shell and design tokens         | Engineering         | P0       | Not started | WEB-004/008           | Responsive foundation available       |
| WEB-010 | Build homepage sections                    | Engineering         | P0       | Not started | WEB-006/008/009       | All launch sections render correctly  |
| WEB-011 | Build privacy, terms, and thank-you pages  | Engineering/legal   | P0       | Not started | Approved policies     | Routes published                      |
| WEB-012 | Implement lead form endpoint               | Engineering         | P0       | Not started | CRM/form destination  | Valid submission stored and routed    |
| WEB-013 | Configure lead notifications and ownership | Commercial/ops      | P0       | Not started | WEB-012               | Test lead receives follow-up workflow |
| WEB-014 | Add analytics and conversion events        | Engineering/product | P1       | Not started | Analytics decision    | Events validated without PII          |
| WEB-015 | Add SEO metadata and sitemap               | Engineering/content | P1       | Not started | Domain and copy       | Preview passes metadata review        |
| WEB-016 | Accessibility review                       | Design/QA           | P0       | Not started | Code complete         | Keyboard and automated checks pass    |
| WEB-017 | Performance and browser QA                 | Engineering/QA      | P0       | Not started | Code complete         | Budgets and device matrix pass        |
| WEB-018 | Sales acceptance review                    | Commercial          | P0       | Not started | Preview complete      | Sales can explain claims and CTA      |
| WEB-019 | Production launch                          | Engineering         | P0       | Not started | Launch checklist      | Monitoring and rollback ready         |
| WEB-020 | Review first-week funnel                   | Product/commercial  | P1       | Not started | Seven days of data    | Insights and next actions documented  |

### Recommended Notion properties

- Task
- Status
- Priority
- Owner
- Team
- Start
- Due
- Dependency
- Page section
- Release phase
- Acceptance criteria
- Preview link
- Blocker

### Recommended views

- Launch board grouped by status
- Five-day timeline
- Blocked tasks
- Content approval
- Design QA
- Engineering and QA
- Post-launch optimization

---

## 15. Launch checklist

### Product and content

- [ ] Product name, domain, and company identity approved
- [ ] Claims match current readiness
- [ ] Roadmap features visibly labeled
- [ ] CTA and pilot offer approved
- [ ] Pricing wording approved or removed
- [ ] Indonesian copy proofread
- [ ] FAQ matches support policy

### Design and assets

- [ ] Mobile and desktop approved
- [ ] Product screenshots use fictional data
- [ ] Social preview image available
- [ ] Icons and images licensed
- [ ] Focus, hover, error, loading, and success states designed

### Engineering

- [ ] Production domain and HTTPS configured
- [ ] Form submission and spam protection verified
- [ ] CRM/lead destination verified
- [ ] Analytics events verified without PII
- [ ] Metadata, canonical, robots, and sitemap verified
- [ ] Security headers reviewed
- [ ] 404 and error behavior verified
- [ ] Rollback procedure confirmed

### Quality

- [ ] Chrome, Safari, and common mobile browsers tested
- [ ] 320 px mobile layout tested
- [ ] Keyboard flow tested
- [ ] Screen-reader spot check completed
- [ ] Broken-link check passes
- [ ] Performance budgets pass
- [ ] Form failure and retry tested
- [ ] Slow-network behavior reviewed

### Operations

- [ ] Lead-response owner and backup assigned
- [ ] Sales notification tested
- [ ] Response template prepared
- [ ] Demo environment ready
- [ ] Pilot qualification questions prepared
- [ ] First-week metrics review scheduled

---

## 16. Risks and mitigations

| Risk                                         | Impact                                    | Mitigation                                        |
| -------------------------------------------- | ----------------------------------------- | ------------------------------------------------- |
| Page promises unfinished capabilities        | Damaged trust and difficult sales handoff | Product approval and roadmap labels               |
| Launch blocked by optional content           | Lost time                                 | Ship smaller Phase 1 page                         |
| No owner responds to leads                   | Wasted conversion                         | Assign primary and backup before launch           |
| Form sends data nowhere                      | Lost leads                                | End-to-end test with production destination       |
| Real customer data appears in screenshots    | Privacy incident                          | Use fictional seeded account and review assets    |
| Performance harmed by product media          | Poor mobile conversion                    | Responsive images and strict budgets              |
| Public pricing changes prematurely           | Commercial confusion                      | Use pilot/contact pricing until approved          |
| KDS/multi-outlet concepts appear live        | Mis-selling                               | Visible roadmap/design-partner badge              |
| Analytics collects PII                       | Compliance and trust risk                 | Event schema review and server-side lead handling |
| Landing code placed in unsuitable repository | Deployment and ownership friction         | Decide architecture on Day 0                      |

---

## 17. Decisions required before Day 1

1. What is the approved public domain?
2. Does an existing SOEAT web repository and deployment platform already exist?
3. Who owns the page after launch?
4. Is the primary CTA a demo, pilot application, WhatsApp chat, or calendar booking?
5. Where are leads stored and who responds?
6. Which legal company name, address, email, and phone appear publicly?
7. Should indicative pricing appear during the pilot?
8. Which screenshots can be produced from a safe test merchant?
9. Which analytics platform is approved?
10. Which privacy and terms documents are approved for use?

---

## 18. Definition of launch complete

The landing page is launched only when:

- the production URL is accessible over HTTPS,
- the page communicates the product accurately on mobile and desktop,
- feature claims match approved readiness,
- lead submission reaches the assigned commercial owner,
- privacy and terms are accessible,
- conversion analytics work without exposing personal data,
- accessibility and performance acceptance passes,
- the sales team can use the URL in a real merchant conversation,
- monitoring and rollback are available,
- a first-week review is scheduled.

---

_The first release should be intentionally small. Its job is to explain SOEAT POS, establish trust, and generate qualified merchant conversations—not to reproduce the entire sales deck on one page._
