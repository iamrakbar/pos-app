# SOEAT POS — Copy-Paste-Ready Web Development Draft

> Developer handoff for the Phase 1 landing page. This document contains approved-ready draft copy, page structure, content data, form fields, metadata, analytics events, and implementation notes.

## Usage

1. Copy the TypeScript content object into the selected web project.
2. Connect each content group to the component tree below.
3. Replace every `TODO_*` token before production deployment.
4. Use real product screenshots containing fictional merchant data.
5. Keep roadmap badges on receipt export, advanced reports, KDS, and multi-outlet until those features become production-ready.

### Source documents

- [`pos-web-landing-page-plan.md`](./pos-web-landing-page-plan.md)
- [`sales-deck-draft.md`](./sales-deck-draft.md)
- [`pos-product-project-plan.md`](./pos-product-project-plan.md)
- [`skia-receipt-preview-export-spec.md`](./skia-receipt-preview-export-spec.md)

---

## 1. Production tokens to replace

Search for `TODO_` before launch.

```text
TODO_PUBLIC_DOMAIN
TODO_LOGO_PATH
TODO_OG_IMAGE_PATH
TODO_HERO_IMAGE_PATH
TODO_POS_IMAGE_PATH
TODO_QR_IMAGE_PATH
TODO_RECEIPT_IMAGE_PATH
TODO_DASHBOARD_IMAGE_PATH
TODO_COMPANY_LEGAL_NAME
TODO_COMPANY_ADDRESS
TODO_SALES_EMAIL
TODO_WHATSAPP_NUMBER
TODO_WHATSAPP_URL
TODO_FORM_ENDPOINT
TODO_PRIVACY_URL
TODO_TERMS_URL
TODO_ANALYTICS_ID
```

Recommended WhatsApp URL format:

```text
https://wa.me/62XXXXXXXXXXX?text=Halo%20Soeat%2C%20saya%20tertarik%20demo%20SOEAT%20POS.
```

Use an Indonesian country-code number without `+`, spaces, or punctuation.

---

## 2. Suggested file structure

```text
src/
├── app-or-pages/
│   ├── home
│   ├── privacy
│   ├── terms
│   └── thank-you
├── components/
│   ├── site-header
│   ├── site-footer
│   ├── section-heading
│   ├── call-to-action
│   ├── feature-card
│   ├── step-card
│   ├── roadmap-card
│   ├── faq-list
│   └── lead-form
├── content/
│   └── landing-id.ts
├── lib/
│   ├── analytics.ts
│   ├── lead-schema.ts
│   └── whatsapp.ts
└── styles/
    └── landing.css
```

Adapt `app-or-pages` to the chosen router. Keep page copy in a dedicated content file instead of embedding large strings throughout components.

---

## 3. Component tree

```tsx
<LandingPage>
  <SiteHeader />
  <main>
    <HeroSection />
    <ProblemSection />
    <CoreFeaturesSection />
    <WorkflowSection />
    <QrOrderingSection />
    <ReceiptSection />
    <ReportsSection />
    <RoadmapSection />
    <SegmentsSection />
    <PilotSection />
    <PricingSection />
    <TrustSection />
    <FaqSection />
    <FinalCtaSection />
  </main>
  <SiteFooter />
</LandingPage>
```

The Phase 1 page may omit `<PricingSection />` until pricing is commercially approved. Do not omit the pilot CTA, FAQ, legal links, or lead form.

---

## 4. TypeScript content types

```ts
export type LinkItem = {
  label: string;
  href: string;
};

export type Cta = LinkItem & {
  event: "demo_cta_clicked" | "whatsapp_clicked";
  variant: "primary" | "secondary";
};

export type ContentCard = {
  id: string;
  title: string;
  description: string;
  icon?: string;
  badge?: string;
};

export type FeatureCard = ContentCard & {
  bullets?: string[];
  image?: {
    src: string;
    alt: string;
  };
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type LandingContent = {
  metadata: {
    title: string;
    description: string;
    canonicalUrl: string;
    ogImage: string;
  };
  announcement: {
    text: string;
    link: LinkItem;
  };
  navigation: {
    links: LinkItem[];
    cta: Cta;
  };
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    primaryCta: Cta;
    secondaryCta: Cta;
    trustLine: string;
    image: { src: string; alt: string };
  };
  problems: {
    eyebrow: string;
    title: string;
    description: string;
    items: ContentCard[];
  };
  features: {
    eyebrow: string;
    title: string;
    description: string;
    items: FeatureCard[];
  };
  workflow: {
    eyebrow: string;
    title: string;
    description: string;
    steps: ContentCard[];
  };
  qrOrdering: FeatureCard & {
    eyebrow: string;
    cta: Cta;
  };
  receipt: FeatureCard & {
    eyebrow: string;
    note: string;
  };
  reports: {
    eyebrow: string;
    title: string;
    description: string;
    available: string[];
    roadmap: string[];
    note: string;
  };
  roadmap: {
    eyebrow: string;
    title: string;
    description: string;
    items: ContentCard[];
  };
  segments: {
    eyebrow: string;
    title: string;
    description: string;
    items: ContentCard[];
  };
  pilot: {
    eyebrow: string;
    title: string;
    description: string;
    benefits: string[];
    cta: Cta;
  };
  pricing: {
    eyebrow: string;
    title: string;
    description: string;
    price: string;
    suffix: string;
    disclaimer: string;
    cta: Cta;
  };
  trust: {
    eyebrow: string;
    title: string;
    description: string;
    items: ContentCard[];
  };
  faq: {
    eyebrow: string;
    title: string;
    items: FaqItem[];
  };
  finalCta: {
    title: string;
    description: string;
    primaryCta: Cta;
    secondaryCta: Cta;
  };
  footer: {
    description: string;
    productLinks: LinkItem[];
    legalLinks: LinkItem[];
    contactLinks: LinkItem[];
    copyright: string;
  };
};
```

---

## 5. Complete Indonesian content object

```ts
import type { LandingContent } from "./landing-types";

export const landingContentId = {
  metadata: {
    title: "SOEAT POS — Aplikasi Kasir Restoran dan UMKM Kuliner",
    description:
      "Kelola kasir, pesanan, meja, menu, pembayaran, struk, dan laporan dalam satu aplikasi POS yang dibuat untuk bisnis F&B Indonesia.",
    canonicalUrl: "https://TODO_PUBLIC_DOMAIN/",
    ogImage: "/TODO_OG_IMAGE_PATH",
  },

  announcement: {
    text: "Program founding merchant sedang dibuka",
    link: {
      label: "Daftar pilot",
      href: "#pilot",
    },
  },

  navigation: {
    links: [
      { label: "Fitur", href: "#fitur" },
      { label: "Cara Kerja", href: "#cara-kerja" },
      { label: "Untuk Siapa", href: "#untuk-siapa" },
      { label: "Roadmap", href: "#roadmap" },
      { label: "FAQ", href: "#faq" },
    ],
    cta: {
      label: "Jadwalkan Demo",
      href: "#demo",
      event: "demo_cta_clicked",
      variant: "primary",
    },
  },

  hero: {
    eyebrow: "POS untuk restoran dan UMKM kuliner Indonesia",
    title: "Operasional restoran lebih rapi. Pesanan lebih cepat.",
    description:
      "Kelola kasir, pesanan, meja, menu, pembayaran, struk, dan laporan harian dalam satu aplikasi yang dibuat untuk alur bisnis F&B.",
    primaryCta: {
      label: "Jadwalkan Demo",
      href: "#demo",
      event: "demo_cta_clicked",
      variant: "primary",
    },
    secondaryCta: {
      label: "Lihat Cara Kerja",
      href: "#cara-kerja",
      event: "demo_cta_clicked",
      variant: "secondary",
    },
    trustLine: "Pilot untuk merchant terpilih • Setup didampingi • Cocok untuk ponsel dan tablet",
    image: {
      src: "/TODO_HERO_IMAGE_PATH",
      alt: "Tampilan SOEAT POS pada tablet dengan katalog produk dan ringkasan pesanan",
    },
  },

  problems: {
    eyebrow: "Masalah operasional",
    title: "Ramai belum tentu rapi",
    description:
      "Ketika pesanan, pembayaran, meja, dan laporan berjalan di tempat berbeda, tim menghabiskan lebih banyak waktu untuk menyamakan informasi.",
    items: [
      {
        id: "missed-orders",
        title: "Pesanan mudah terlewat",
        description:
          "Catatan manual dan chat terpisah membuat informasi sulit dilacak saat outlet ramai.",
        icon: "clipboard-alert",
      },
      {
        id: "disconnected-tables",
        title: "Kasir dan meja tidak terhubung",
        description:
          "Informasi harus diulang dan pelanggan menunggu lebih lama untuk memesan atau membayar.",
        icon: "table-restaurant",
      },
      {
        id: "late-reports",
        title: "Laporan datang terlambat",
        description: "Pemilik baru memahami hasil usaha setelah rekapan manual selesai dibuat.",
        icon: "chart-clock",
      },
      {
        id: "separate-tools",
        title: "Perangkat bekerja sendiri-sendiri",
        description: "Menu, pembayaran, printer, dan bukti transaksi tidak berada dalam satu alur.",
        icon: "devices",
      },
    ],
  },

  features: {
    eyebrow: "Fitur utama",
    title: "Semua yang dibutuhkan untuk menjalankan transaksi harian",
    description:
      "Mulai dari pilih menu hingga melihat ringkasan usaha, SOEAT POS menjaga setiap langkah tetap terhubung.",
    items: [
      {
        id: "fast-pos",
        title: "Kasir cepat dan visual",
        description:
          "Cari produk, pilih kategori, atur jumlah, dan tambahkan modifier dari satu layar yang responsif.",
        bullets: ["Katalog produk visual", "Pencarian dan kategori", "Keranjang dan add-on"],
        icon: "point-of-sale",
        image: {
          src: "/TODO_POS_IMAGE_PATH",
          alt: "Katalog produk dan keranjang pada aplikasi SOEAT POS",
        },
      },
      {
        id: "dine-in-takeaway",
        title: "Dine-in dan takeaway",
        description:
          "Tentukan tipe pesanan, meja, pelanggan, dan catatan langsung dari alur checkout.",
        bullets: ["Area dan meja", "Kapasitas meja", "Data pelanggan dan guest"],
        icon: "restaurant",
      },
      {
        id: "menu-management",
        title: "Menu yang mudah dikelola",
        description:
          "Atur produk, kategori, harga, status aktif, stok produk jadi, dan pilihan add-on.",
        bullets: ["Produk dan kategori", "Modifier dan harga tambahan", "Status aktif"],
        icon: "menu-book",
      },
      {
        id: "orders-payments",
        title: "Pesanan dan pembayaran",
        description:
          "Pantau daftar order, detail, status pembayaran, serta perkembangan pesanan dalam satu aplikasi.",
        bullets: ["Tunai dan elektronik", "Detail order", "Status pesanan"],
        icon: "receipt-long",
      },
      {
        id: "receipt-printer",
        title: "Struk dan printer",
        description:
          "Sesuaikan layout struk, ukuran kertas, logo, header, footer, dan printer yang digunakan outlet.",
        bullets: ["Format 58 mm dan 80 mm", "Printer termal kompatibel", "Diagnostic print"],
        icon: "print",
      },
      {
        id: "basic-insight",
        title: "Ringkasan untuk pemilik",
        description:
          "Lihat dashboard, daftar pesanan, status pembayaran, dan pendapatan dasar tanpa menunggu rekapan manual.",
        bullets: ["Dashboard", "Order monitoring", "Earnings summary"],
        icon: "monitoring",
        image: {
          src: "/TODO_DASHBOARD_IMAGE_PATH",
          alt: "Dashboard dan ringkasan pendapatan SOEAT POS",
        },
      },
    ],
  },

  workflow: {
    eyebrow: "Cara kerja",
    title: "Dari pilih menu sampai laporan, tetap dalam satu alur",
    description:
      "Alur yang jelas membantu kasir bergerak cepat dan memberi pemilik data transaksi yang lebih konsisten.",
    steps: [
      {
        id: "select-order",
        title: "1. Pilih pesanan",
        description: "Kasir memilih menu dan add-on, atau pelanggan memulai dari QR meja.",
        icon: "touch-app",
      },
      {
        id: "confirm-order",
        title: "2. Konfirmasi order",
        description: "Tentukan dine-in atau takeaway, meja, pelanggan, dan catatan.",
        icon: "fact-check",
      },
      {
        id: "receive-payment",
        title: "3. Terima pembayaran",
        description: "Proses tunai atau pembayaran elektronik sesuai konfigurasi merchant.",
        icon: "payments",
      },
      {
        id: "print-monitor",
        title: "4. Cetak dan pantau",
        description: "Cetak struk, lihat status pesanan, dan pantau ringkasan usaha.",
        icon: "task-alt",
      },
    ],
  },

  qrOrdering: {
    id: "qr-ordering",
    eyebrow: "QR ordering",
    title: "Setiap meja punya jalur order sendiri",
    description:
      "Buat QR unik berdasarkan meja, preview sebelum digunakan, lalu download atau bagikan untuk dicetak. Ketika pelanggan scan, halaman order terbuka dengan konteks meja yang tepat.",
    bullets: [
      "Mengurangi antrean dan waktu tunggu",
      "Mengurangi kesalahan nomor meja",
      "Membangun kanal pemesanan langsung",
      "QR dapat dibuat ulang dari pengaturan meja",
    ],
    icon: "qr-code-scanner",
    image: {
      src: "/TODO_QR_IMAGE_PATH",
      alt: "Preview QR pemesanan unik untuk meja restoran",
    },
    cta: {
      label: "Jadwalkan Demo QR Meja",
      href: "#demo",
      event: "demo_cta_clicked",
      variant: "primary",
    },
  },

  receipt: {
    id: "digital-receipt",
    eyebrow: "Struk digital",
    title: "Bukti transaksi dalam format yang dibutuhkan merchant",
    description:
      "Atur tampilan struk, ukuran kertas, logo, header, footer, dan printer yang digunakan outlet. Preview dari detail pesanan, simpan sebagai PNG, atau bagikan melalui aplikasi pilihan merchant.",
    bullets: [
      "Preview 58 mm dan 80 mm",
      "Cetak melalui printer termal",
      "Download gambar PNG",
      "Bagikan melalui share sheet perangkat",
    ],
    badge: "Segera hadir",
    icon: "receipt",
    image: {
      src: "/TODO_RECEIPT_IMAGE_PATH",
      alt: "Preview struk digital SOEAT POS dengan tombol simpan, bagikan, dan cetak",
    },
    note: "Fitur download dan share sedang disiapkan. Pengaturan dan pencetakan struk tetap tersedia selama program pilot.",
  },

  reports: {
    eyebrow: "Laporan",
    title: "Dari transaksi menjadi keputusan bisnis",
    description:
      "Mulai dengan ringkasan harian, lalu berkembang menuju laporan operasional dan finansial yang lebih lengkap.",
    available: [
      "Dashboard operasional",
      "Daftar dan detail order",
      "Status pembayaran",
      "Ringkasan pendapatan",
    ],
    roadmap: [
      "Laporan penjualan, pembayaran, pajak, produk, kategori, dan kasir",
      "Filter tanggal, outlet, perangkat, kanal, dan metode pembayaran",
      "Export CSV dan PDF",
      "Ringkasan terjadwal untuk pemilik",
      "KDS preparation time dan bottleneck",
      "Consolidated report lintas outlet",
    ],
    note: "Advanced reports sedang dikembangkan. Merchant dapat bergabung sebagai design partner untuk membantu menentukan prioritas laporan.",
  },

  roadmap: {
    eyebrow: "Dibuat untuk bertumbuh",
    title: "Mulai dari satu outlet. Bertumbuh tanpa mengganti fondasi.",
    description:
      "SOEAT POS dikembangkan bertahap dari transaksi harian menuju kendali dapur, laporan, dan organisasi multi-outlet.",
    items: [
      {
        id: "advanced-reports",
        title: "Reports",
        description:
          "Pantau performa penjualan, pembayaran, produk, kasir, dan outlet dari data transaksi yang konsisten.",
        badge: "Roadmap",
        icon: "analytics",
      },
      {
        id: "kds",
        title: "Kitchen Display System",
        description:
          "Hubungkan pesanan kasir dan QR ke station dapur dengan ticket timer, routing, dan status persiapan.",
        badge: "Roadmap",
        icon: "skillet",
      },
      {
        id: "multi-outlet",
        title: "Multi-outlet",
        description:
          "Kelola katalog, akses pengguna, konfigurasi outlet, dan consolidated reports dalam satu organisasi.",
        badge: "Roadmap",
        icon: "storefront",
      },
    ],
  },

  segments: {
    eyebrow: "Untuk siapa",
    title: "Dibuat untuk berbagai cara bisnis F&B bekerja",
    description:
      "Fokus awal SOEAT POS adalah merchant single-outlet yang membutuhkan alur kasir dan dine-in yang lebih terstruktur.",
    items: [
      {
        id: "cafe",
        title: "Kafe",
        description: "Menu visual, add-on, dine-in, takeaway, printer, dan QR ordering.",
        icon: "local-cafe",
      },
      {
        id: "bakery",
        title: "Bakery",
        description: "Katalog produk, stok produk jadi, takeaway, pembayaran, dan struk.",
        icon: "bakery-dining",
      },
      {
        id: "casual-dining",
        title: "Casual dining",
        description: "Area, meja, status pesanan, printer, dan pemesanan melalui QR meja.",
        icon: "restaurant",
      },
      {
        id: "food-court",
        title: "Food court tenant",
        description: "Checkout cepat, katalog yang mudah diperbarui, dan status order yang jelas.",
        icon: "store",
      },
    ],
  },

  pilot: {
    eyebrow: "Founding merchant",
    title: "Bantu bentuk SOEAT POS untuk operasional nyata",
    description:
      "Kami membuka program pilot untuk merchant terpilih yang ingin mencoba alur SOEAT POS dengan pendampingan langsung dari tim.",
    benefits: [
      "Guided setup untuk satu outlet",
      "Bantuan konfigurasi menu, kategori, area, dan meja",
      "Satu sesi training online",
      "Kanal feedback langsung dengan tim produk",
      "Review penggunaan pada hari ke-14, 30, dan 60",
      "Penawaran founding merchant setelah validasi berhasil",
    ],
    cta: {
      label: "Daftar Pilot",
      href: "#demo",
      event: "demo_cta_clicked",
      variant: "primary",
    },
  },

  pricing: {
    eyebrow: "Rencana paket",
    title: "Mulai ringan, upgrade saat bisnis bertumbuh",
    description:
      "Paket final akan disesuaikan berdasarkan kebutuhan outlet, perangkat, printer, pembayaran, dan hasil program pilot.",
    price: "Rp149.000",
    suffix: "/outlet/bulan",
    disclaimer:
      "Harga indikatif setelah masa pilot. Harga, fitur, pajak, MDR, dan ketentuan dapat berubah sebelum peluncuran umum.",
    cta: {
      label: "Tanyakan Paket Pilot",
      href: "#demo",
      event: "demo_cta_clicked",
      variant: "primary",
    },
  },

  trust: {
    eyebrow: "Keandalan",
    title: "Transparan tentang transaksi dan status sistem",
    description:
      "SOEAT POS dirancang agar merchant memahami kapan transaksi berhasil, menunggu konfirmasi, atau perlu dicoba kembali.",
    items: [
      {
        id: "source-of-truth",
        title: "Backend sebagai sumber transaksi",
        description:
          "Status order dan pembayaran direkonsiliasi dengan data backend, bukan hanya notifikasi perangkat.",
        icon: "verified",
      },
      {
        id: "visible-network",
        title: "Kondisi jaringan terlihat",
        description:
          "Gangguan koneksi ditampilkan dan tidak disamarkan sebagai transaksi yang berhasil.",
        icon: "wifi-off",
      },
      {
        id: "tested-printers",
        title: "Printer divalidasi per model",
        description:
          "Tim membantu mengecek kompatibilitas printer sebelum merchant menggunakan alur cetak harian.",
        icon: "print-connect",
      },
      {
        id: "guided-pilot",
        title: "Pilot dengan pendampingan",
        description: "Merchant memiliki jalur bantuan dan evaluasi terjadwal selama program pilot.",
        icon: "support-agent",
      },
    ],
  },

  faq: {
    eyebrow: "FAQ",
    title: "Pertanyaan yang sering ditanyakan",
    items: [
      {
        id: "availability",
        question: "Apakah SOEAT POS sudah dapat digunakan?",
        answer:
          "SOEAT POS sedang dibuka untuk merchant pilot terpilih. Tim akan membantu validasi perangkat, menu, pembayaran, dan printer sebelum digunakan untuk transaksi harian.",
      },
      {
        id: "devices",
        question: "Perangkat apa yang dibutuhkan?",
        answer:
          "SOEAT POS dirancang untuk ponsel dan tablet yang kompatibel. Printer bersifat opsional; tim akan memberikan daftar printer yang sudah diuji.",
      },
      {
        id: "order-types",
        question: "Apakah mendukung dine-in dan takeaway?",
        answer:
          "Ya. Tipe pesanan dine-in dan takeaway tersedia, termasuk pemilihan meja untuk dine-in.",
      },
      {
        id: "table-ordering",
        question: "Apakah pelanggan dapat memesan dari meja?",
        answer:
          "Merchant dapat membuat QR unik untuk setiap meja. Aktivasi penuh pemesanan dan pembayaran pelanggan mengikuti hasil validasi customer-order end-to-end.",
      },
      {
        id: "qris",
        question: "Apakah mendukung QRIS?",
        answer:
          "Alur pembayaran elektronik tersedia. Dukungan QRIS, rekonsiliasi, MDR, dan settlement akan mengikuti partner pembayaran yang digunakan merchant.",
      },
      {
        id: "offline",
        question: "Apakah dapat dipakai tanpa internet?",
        answer:
          "Saat ini aplikasi dapat mendeteksi gangguan jaringan, tetapi transaksi offline penuh belum tersedia. Koneksi internet yang stabil tetap diperlukan selama pilot.",
      },
      {
        id: "kds-multi-outlet",
        question: "Apakah ada KDS dan multi-outlet?",
        answer:
          "KDS dan multi-outlet berada dalam roadmap. Merchant dengan kebutuhan tersebut dapat mendaftar sebagai design partner untuk membantu membentuk prioritas dan alur produk.",
      },
      {
        id: "receipt-export",
        question: "Apakah struk dapat diunduh atau dibagikan?",
        answer:
          "Fitur preview, download PNG, dan share sedang disiapkan. Sampai fitur tersebut dirilis, merchant tetap dapat mengatur dan mencetak struk melalui printer yang kompatibel.",
      },
      {
        id: "pricing",
        question: "Berapa harganya?",
        answer:
          "Harga pilot dan paket peluncuran akan dikonfirmasi setelah kebutuhan outlet, perangkat, printer, dan pembayaran dipahami.",
      },
    ],
  },

  finalCta: {
    title: "Siap melihat alur SOEAT POS di bisnis Anda?",
    description:
      "Jadwalkan demo singkat dan simulasikan satu transaksi nyata dari pilih menu hingga struk.",
    primaryCta: {
      label: "Jadwalkan Demo",
      href: "#demo",
      event: "demo_cta_clicked",
      variant: "primary",
    },
    secondaryCta: {
      label: "Hubungi via WhatsApp",
      href: "TODO_WHATSAPP_URL",
      event: "whatsapp_clicked",
      variant: "secondary",
    },
  },

  footer: {
    description:
      "Aplikasi kasir dan operasional yang dibuat untuk restoran dan UMKM kuliner Indonesia.",
    productLinks: [
      { label: "Fitur", href: "#fitur" },
      { label: "Cara Kerja", href: "#cara-kerja" },
      { label: "Roadmap", href: "#roadmap" },
      { label: "FAQ", href: "#faq" },
    ],
    legalLinks: [
      { label: "Kebijakan Privasi", href: "TODO_PRIVACY_URL" },
      { label: "Syarat Layanan", href: "TODO_TERMS_URL" },
    ],
    contactLinks: [
      { label: "TODO_SALES_EMAIL", href: "mailto:TODO_SALES_EMAIL" },
      { label: "WhatsApp", href: "TODO_WHATSAPP_URL" },
    ],
    copyright: `© ${new Date().getFullYear()} TODO_COMPANY_LEGAL_NAME. Seluruh hak cipta dilindungi.`,
  },
} satisfies LandingContent;
```

### Content implementation note

If build-time determinism is required, do not call `new Date()` in the content module. Pass the current year from the page/layout or replace it with a build environment value.

---

## 6. Exact section IDs

Use stable IDs so navigation, campaign links, and analytics remain consistent.

```ts
export const sectionIds = {
  hero: "beranda",
  problems: "masalah",
  features: "fitur",
  workflow: "cara-kerja",
  qrOrdering: "qr-ordering",
  receipt: "struk-digital",
  reports: "laporan",
  roadmap: "roadmap",
  segments: "untuk-siapa",
  pilot: "pilot",
  pricing: "harga",
  trust: "keandalan",
  faq: "faq",
  demo: "demo",
} as const;
```

Add `scroll-margin-top` to anchored sections to account for the sticky header.

---

## 7. Lead form implementation

### TypeScript model

```ts
export const businessTypes = [
  "cafe",
  "bakery",
  "casual_dining",
  "food_court",
  "cloud_kitchen",
  "warung_kedai",
  "other",
] as const;

export const outletRanges = ["1", "2_3", "4_10", "more_than_10"] as const;

export const transactionRanges = [
  "under_50",
  "50_100",
  "101_300",
  "301_500",
  "more_than_500",
  "unknown",
] as const;

export const primaryNeeds = [
  "pos_payment",
  "dine_in_qr",
  "printer_receipt",
  "reports",
  "kds",
  "multi_outlet",
  "other",
] as const;

export type LeadFormInput = {
  fullName: string;
  businessName: string;
  city: string;
  businessType: (typeof businessTypes)[number];
  outletRange: (typeof outletRanges)[number];
  dailyTransactionRange: (typeof transactionRanges)[number];
  currentPos?: string;
  primaryNeed: (typeof primaryNeeds)[number];
  whatsapp: string;
  email?: string;
  notes?: string;
  consent: true;
  source?: string;
  medium?: string;
  campaign?: string;
  landingPath: string;
};
```

### Zod schema

```ts
import { z } from "zod";

const optionalShortText = z
  .string()
  .trim()
  .max(200, "Maksimal 200 karakter")
  .optional()
  .or(z.literal(""));

export const leadFormSchema = z.object({
  fullName: z.string().trim().min(2, "Masukkan nama lengkap").max(100, "Maksimal 100 karakter"),
  businessName: z.string().trim().min(2, "Masukkan nama bisnis").max(120, "Maksimal 120 karakter"),
  city: z.string().trim().min(2, "Masukkan kota operasional").max(100, "Maksimal 100 karakter"),
  businessType: z.enum(businessTypes, {
    error: "Pilih jenis bisnis",
  }),
  outletRange: z.enum(outletRanges, {
    error: "Pilih jumlah outlet",
  }),
  dailyTransactionRange: z.enum(transactionRanges, {
    error: "Pilih perkiraan transaksi harian",
  }),
  currentPos: optionalShortText,
  primaryNeed: z.enum(primaryNeeds, {
    error: "Pilih kebutuhan utama",
  }),
  whatsapp: z
    .string()
    .trim()
    .regex(/^(?:\+62|62|0)8[1-9][0-9]{6,11}$/, "Masukkan nomor WhatsApp Indonesia yang valid"),
  email: z
    .string()
    .trim()
    .email("Masukkan alamat email yang valid")
    .max(254, "Alamat email terlalu panjang")
    .optional()
    .or(z.literal("")),
  notes: z.string().trim().max(1000, "Maksimal 1.000 karakter").optional().or(z.literal("")),
  consent: z.literal(true, {
    error: "Persetujuan diperlukan agar kami dapat menghubungi Anda",
  }),
  source: optionalShortText,
  medium: optionalShortText,
  campaign: optionalShortText,
  landingPath: z.string().trim().min(1).max(300),
});
```

Server-side validation remains mandatory even when the same schema runs in the browser.

### Form field copy

| Field                   | Label                        | Placeholder/helper                                                        |
| ----------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| `fullName`              | Nama lengkap                 | Contoh: Andi Pratama                                                      |
| `businessName`          | Nama bisnis                  | Contoh: Kopi Sudut Kota                                                   |
| `city`                  | Kota operasional             | Contoh: Jakarta Selatan                                                   |
| `businessType`          | Jenis bisnis                 | Pilih jenis bisnis                                                        |
| `outletRange`           | Jumlah outlet                | Pilih jumlah outlet                                                       |
| `dailyTransactionRange` | Perkiraan transaksi per hari | Pilih rentang transaksi                                                   |
| `currentPos`            | POS yang digunakan saat ini  | Opsional                                                                  |
| `primaryNeed`           | Kebutuhan utama              | Apa yang paling ingin Anda perbaiki?                                      |
| `whatsapp`              | Nomor WhatsApp               | Contoh: 081234567890                                                      |
| `email`                 | Email                        | Opsional                                                                  |
| `notes`                 | Ceritakan kebutuhan Anda     | Opsional, maksimal 1.000 karakter                                         |
| `consent`               | Persetujuan                  | Saya setuju data ini digunakan untuk menghubungi saya mengenai SOEAT POS. |

### Select option labels

```ts
export const leadFormLabels = {
  businessType: {
    cafe: "Kafe",
    bakery: "Bakery",
    casual_dining: "Casual dining",
    food_court: "Food court tenant",
    cloud_kitchen: "Cloud kitchen",
    warung_kedai: "Warung atau kedai",
    other: "Lainnya",
  },
  outletRange: {
    "1": "1 outlet",
    "2_3": "2–3 outlet",
    "4_10": "4–10 outlet",
    more_than_10: "Lebih dari 10 outlet",
  },
  dailyTransactionRange: {
    under_50: "Kurang dari 50",
    "50_100": "50–100",
    "101_300": "101–300",
    "301_500": "301–500",
    more_than_500: "Lebih dari 500",
    unknown: "Belum tahu",
  },
  primaryNeed: {
    pos_payment: "Kasir dan pembayaran",
    dine_in_qr: "Dine-in dan QR ordering",
    printer_receipt: "Printer dan struk",
    reports: "Reports",
    kds: "Kitchen Display System",
    multi_outlet: "Multi-outlet",
    other: "Lainnya",
  },
} as const;
```

### Submit states

```ts
export const leadFormMessages = {
  submit: "Kirim Permintaan Demo",
  submitting: "Mengirim…",
  successTitle: "Terima kasih—permintaan demo sudah diterima.",
  successDescription:
    "Tim SOEAT POS akan meninjau kebutuhan bisnis Anda dan menghubungi melalui kontak yang diberikan.",
  errorTitle: "Permintaan belum terkirim.",
  errorDescription:
    "Periksa koneksi dan coba lagi. Jika masalah berlanjut, hubungi kami melalui WhatsApp.",
  duplicate: "Permintaan dengan data yang sama baru saja diterima. Tim kami akan menghubungi Anda.",
} as const;
```

Do not promise a response time until the commercial team approves and staffs it.

---

## 8. Lead endpoint contract

### Request

```http
POST TODO_FORM_ENDPOINT
Content-Type: application/json
```

```json
{
  "fullName": "Andi Pratama",
  "businessName": "Kopi Sudut Kota",
  "city": "Jakarta Selatan",
  "businessType": "cafe",
  "outletRange": "1",
  "dailyTransactionRange": "101_300",
  "currentPos": "Spreadsheet",
  "primaryNeed": "dine_in_qr",
  "whatsapp": "081234567890",
  "email": "andi@example.com",
  "notes": "Membutuhkan QR untuk 20 meja.",
  "consent": true,
  "source": "instagram",
  "medium": "paid_social",
  "campaign": "founding_merchant",
  "landingPath": "/"
}
```

### Success response

```json
{
  "ok": true,
  "leadId": "public-safe-reference",
  "message": "Lead received"
}
```

### Validation response

```json
{
  "ok": false,
  "code": "VALIDATION_ERROR",
  "fieldErrors": {
    "whatsapp": ["Masukkan nomor WhatsApp Indonesia yang valid"]
  }
}
```

### Required server behavior

- Validate and normalize inputs.
- Rate-limit by a privacy-conscious combination of request signals.
- Apply bot/spam protection.
- Deduplicate rapid repeated submissions.
- Store consent timestamp, source, and policy version.
- Route the lead to the approved CRM/database.
- Notify the assigned sales owner without exposing secrets to the browser.
- Return a public-safe reference only.
- Never include submitted personal data in logs or analytics events.

---

## 9. Metadata implementation

### Next.js example

```ts
import type { Metadata } from "next";
import { landingContentId } from "@/content/landing-id";

const { metadata } = landingContentId;

export const pageMetadata: Metadata = {
  title: metadata.title,
  description: metadata.description,
  alternates: {
    canonical: metadata.canonicalUrl,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: metadata.canonicalUrl,
    siteName: "SOEAT POS",
    title: metadata.title,
    description: metadata.description,
    images: [
      {
        url: metadata.ogImage,
        width: 1200,
        height: 630,
        alt: "SOEAT POS untuk bisnis F&B Indonesia",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: metadata.title,
    description: metadata.description,
    images: [metadata.ogImage],
  },
};
```

### Structured data draft

Do not add ratings, price offers, merchant counts, or operating claims that cannot be verified.

```ts
export const softwareApplicationJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SOEAT POS",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Android, iOS",
  inLanguage: "id-ID",
  description: "Aplikasi kasir dan operasional untuk restoran dan UMKM kuliner Indonesia.",
  url: "https://TODO_PUBLIC_DOMAIN/",
  publisher: {
    "@type": "Organization",
    name: "TODO_COMPANY_LEGAL_NAME",
    url: "https://TODO_PUBLIC_DOMAIN/",
  },
};
```

If the app is not publicly available on both operating systems at launch, adjust or omit `operatingSystem` after review.

---

## 10. Analytics contract

```ts
export type LandingEvent =
  | {
      name: "landing_viewed";
      properties: {
        path: string;
        source?: string;
        medium?: string;
        campaign?: string;
      };
    }
  | {
      name: "nav_clicked";
      properties: { target: string };
    }
  | {
      name: "demo_cta_clicked";
      properties: { section: string; label: string };
    }
  | {
      name: "whatsapp_clicked";
      properties: { section: string };
    }
  | {
      name: "feature_viewed";
      properties: { feature: string };
    }
  | {
      name: "pricing_viewed";
      properties: { version: "pilot_indicative_v1" };
    }
  | {
      name: "lead_form_started";
      properties: { path: string };
    }
  | {
      name: "lead_form_submitted";
      properties: {
        businessType: string;
        outletRange: string;
        primaryNeed: string;
      };
    }
  | {
      name: "lead_form_failed";
      properties: { category: "validation" | "network" | "server" | "rate_limit" };
    }
  | {
      name: "faq_opened";
      properties: { questionId: string };
    };
```

### Analytics restrictions

Never send these to general analytics:

- Full name
- Business name
- Phone or WhatsApp number
- Email
- Free-text notes
- Exact address
- Lead ID that can be joined directly to personal data

---

## 11. Minimal semantic section example

Use this as a structural reference, not a visual-system requirement.

```tsx
type FeatureSectionProps = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  items: Array<{
    id: string;
    title: string;
    description: string;
    badge?: string;
    bullets?: string[];
  }>;
};

export function FeatureSection({ id, eyebrow, title, description, items }: FeatureSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <div>
        <p>{eyebrow}</p>
        <h2 id={`${id}-title`}>{title}</h2>
        <p>{description}</p>
      </div>

      <ul role="list">
        {items.map((item) => (
          <li key={item.id}>
            {item.badge ? <span>{item.badge}</span> : null}
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            {item.bullets?.length ? (
              <ul>
                {item.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
```

Do not use clickable cards unless the cards have real destinations. Static content cards should remain non-interactive.

---

## 12. Responsive layout specification

| Area          | Mobile                          | Tablet                      | Desktop                              |
| ------------- | ------------------------------- | --------------------------- | ------------------------------------ |
| Header        | Logo, compact CTA, menu trigger | Logo, selected links, CTA   | Full navigation and CTA              |
| Hero          | Copy first, stacked visual      | Two-column if space permits | 5/7 or 6/6 copy/visual grid          |
| Problem cards | One column                      | Two columns                 | Four columns                         |
| Core features | One column                      | Two columns                 | Three columns                        |
| Workflow      | Vertical timeline               | Two columns                 | Four steps in one row                |
| QR/receipt    | Copy then visual                | Two columns                 | Alternating two-column layout        |
| Roadmap       | One column                      | Three columns if readable   | Three columns                        |
| Segments      | Two columns                     | Four columns                | Four columns                         |
| Lead form     | One column                      | Two-column fields           | Two-column card with supporting copy |
| Footer        | Stacked groups                  | Two columns                 | Four columns                         |

### Layout constants

```css
:root {
  --page-max-width: 1200px;
  --content-max-width: 760px;
  --header-height: 72px;
  --section-space-mobile: 72px;
  --section-space-desktop: 112px;
  --card-radius: 20px;
  --control-radius: 12px;
}

html {
  scroll-behavior: smooth;
}

section[id] {
  scroll-margin-top: calc(var(--header-height) + 16px);
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
}
```

Replace color and typography values with approved SOEAT brand tokens rather than inventing a separate landing-page theme.

---

## 13. Asset manifest

| Filename suggestion        | Ratio        | Minimum size | Purpose                  |
| -------------------------- | ------------ | -----------: | ------------------------ |
| `soeat-pos-og.jpg`         | 1.91:1       |     1200×630 | Social preview           |
| `soeat-pos-hero.webp`      | 4:3 or 16:10 | 1600 px wide | Hero product composition |
| `soeat-pos-catalog.webp`   | 4:3          | 1200 px wide | POS feature section      |
| `soeat-pos-table-qr.webp`  | 4:3          | 1200 px wide | QR ordering              |
| `soeat-pos-receipt.webp`   | 4:3          | 1200 px wide | Receipt section          |
| `soeat-pos-dashboard.webp` | 4:3          | 1200 px wide | Reports/owner insight    |
| `soeat-pos-icon.svg`       | 1:1          |       Vector | Favicon/app mark         |

### Image rules

- Provide AVIF/WebP plus a fallback if the framework does not handle this automatically.
- Set explicit dimensions to avoid layout shift.
- Use responsive `srcset`/image components.
- Do not lazy-load the primary hero image if it is the LCP element.
- Lazy-load below-the-fold screenshots.
- Keep embedded text in screenshots large enough to remain legible.
- Remove all real merchant and customer information.

---

## 14. Roadmap-claim switches

The public copy must be easy to update when a feature becomes available. Use explicit flags rather than editing conditions across multiple components.

```ts
export const publicFeatureFlags = {
  receiptImageExport: false,
  advancedReports: false,
  kds: false,
  multiOutlet: false,
  publicPricing: false,
  qrDemoEnvironment: false,
} as const;
```

### Expected rendering

| Flag                 | `false`                              | `true`                            |
| -------------------- | ------------------------------------ | --------------------------------- |
| `receiptImageExport` | Show “Segera hadir” and roadmap note | Remove badge and use active claim |
| `advancedReports`    | Separate available and roadmap lists | Present validated report list     |
| `kds`                | Roadmap/design-partner card          | Link to live KDS feature/demo     |
| `multiOutlet`        | Roadmap/design-partner card          | Link to live multi-outlet page    |
| `publicPricing`      | Pilot/contact language               | Show approved package cards       |
| `qrDemoEnvironment`  | CTA opens demo form                  | CTA opens safe QR demo            |

These are marketing-site flags, not product entitlements or security controls.

---

## 15. Thank-you page copy

### Metadata

**Title:** Permintaan Demo Diterima — SOEAT POS

**Description:** Terima kasih telah menghubungi SOEAT POS.

Add `noindex` to this page.

### Page copy

**Eyebrow:** Permintaan diterima

# Terima kasih—kami sudah menerima kebutuhan bisnis Anda.

Tim SOEAT POS akan meninjau informasi yang dikirimkan dan menghubungi Anda melalui kontak yang diberikan.

Sambil menunggu, siapkan informasi berikut agar sesi demo lebih relevan:

- Jenis dan jumlah outlet
- Perkiraan transaksi harian
- Daftar perangkat dan printer yang digunakan
- Metode pembayaran yang ingin digunakan
- Alur dine-in, takeaway, atau QR ordering yang dibutuhkan

**Primary CTA:** Kembali ke Beranda

**Secondary CTA:** Hubungi via WhatsApp

Do not state a response SLA unless the commercial team has approved it.

---

## 16. Error and empty-state copy

```ts
export const landingUiCopy = {
  menuOpen: "Buka menu",
  menuClose: "Tutup menu",
  skipToContent: "Lewati ke konten utama",
  imageUnavailable: "Preview produk belum tersedia",
  formUnavailableTitle: "Form sedang tidak tersedia",
  formUnavailableDescription: "Silakan hubungi tim SOEAT POS melalui WhatsApp atau email.",
  retry: "Coba Lagi",
  roadmapBadge: "Roadmap",
  comingSoonBadge: "Segera hadir",
  externalLinkLabel: "Membuka halaman baru",
} as const;
```

---

## 17. Launch-time content checklist

- [ ] Replace all `TODO_*` tokens.
- [ ] Confirm the primary CTA destination.
- [ ] Confirm whether indicative pricing may be published.
- [ ] Ensure digital receipt export remains “Segera hadir” until released.
- [ ] Ensure advanced reports, KDS, and multi-outlet remain “Roadmap.”
- [ ] Replace placeholder screenshots with privacy-safe assets.
- [ ] Confirm QR CTA behavior against `qrDemoEnvironment`.
- [ ] Approve company identity, email, WhatsApp, privacy, and terms.
- [ ] Review Indonesian capitalization and terminology.
- [ ] Verify that every feature claim is supported by the current product.
- [ ] Confirm lead success/error copy with commercial operations.
- [ ] Confirm no response-time promise is shown without staffing.

---

## 18. Development acceptance criteria

### Structure

- Every navigation link points to a unique, existing section ID.
- Page has one H1 and a logical heading hierarchy.
- Roadmap features cannot accidentally render as available without changing their explicit flag.
- Pricing can be removed without breaking layout or navigation.

### Lead conversion

- Client and server validation use compatible rules.
- Rapid repeat submission does not create duplicate notifications.
- Recoverable submission errors preserve user input.
- Success is shown only after server confirmation.
- Consent, policy version, and attribution are stored.
- Personal data never enters general analytics.

### Quality

- Responsive from 320 px through large desktop widths.
- Keyboard navigation and focus visibility pass.
- Reduced-motion preference is respected.
- Core page remains readable without client JavaScript where the stack allows.
- Mobile Lighthouse targets at least 90 for performance, accessibility, best practices, and SEO under agreed test conditions.
- LCP target is at most 2.5 seconds at p75 after real-user data is available.
- CLS target is at most 0.1 at p75.

### Release

- Preview deployment is approved by product, design, engineering, commercial, and legal owners.
- Production form destination and notifications are tested.
- Analytics events are validated without PII.
- Privacy, terms, sitemap, robots, canonical, and social metadata are live.
- Monitoring and rollback are documented.

---

_This draft is intentionally content-first and framework-friendly. Once the web repository and stack are selected, convert the component contracts into the project’s existing design system rather than creating parallel primitives._
