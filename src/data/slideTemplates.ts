import type { JSONContent } from '@tiptap/core';
import type { SlideDecorTheme } from '../types/document';

export type SlideTemplateCategory = 'Kerja' | 'Pendidikan' | 'Bisnis' | 'Editorial';

export interface SlideDesignTemplate {
  id: string;
  name: string;
  category: SlideTemplateCategory;
  tags: string[];
  pageColor: string;
  accentColor: string;
  decorTheme: SlideDecorTheme;
  aspectRatio: '16:9' | '4:3';
  transition: 'none' | 'fade' | 'slide';
  slides: JSONContent[][];
}

export const SLIDE_TEMPLATE_CATEGORIES: Array<'Semua' | SlideTemplateCategory> = [
  'Semua',
  'Kerja',
  'Pendidikan',
  'Bisnis',
  'Editorial',
];

export const CURATED_SLIDE_SWATCHES: Array<{
  label: string;
  value: string;
  tone: 'light' | 'dark';
}> = [
  { label: 'Putih Bersih', value: '#FFFFFF', tone: 'light' },
  { label: 'Warm Paper', value: '#FAF8F5', tone: 'light' },
  { label: 'Cool Slate', value: '#F8FAFC', tone: 'light' },
  { label: 'Sage Ivory', value: '#F4F7F4', tone: 'light' },
  { label: 'Warm Sand', value: '#FFFDF7', tone: 'light' },
  { label: 'Obsidian Dark', value: '#0F172A', tone: 'dark' },
  { label: 'Midnight Navy', value: '#1E293B', tone: 'dark' },
  { label: 'Charcoal Ink', value: '#18181B', tone: 'dark' },
];

type TextMarkSpec = {
  bold?: boolean;
  italic?: boolean;
  color?: string;
  fontFamily?: string;
  fontSize?: string;
};

function txt(text: string, spec?: TextMarkSpec): JSONContent {
  const marks: Array<{ type: string; attrs?: Record<string, unknown> }> = [];
  if (spec?.bold) marks.push({ type: 'bold' });
  if (spec?.italic) marks.push({ type: 'italic' });
  const textStyleAttrs: Record<string, string> = {};
  if (spec?.color) textStyleAttrs.color = spec.color;
  if (spec?.fontFamily) textStyleAttrs.fontFamily = spec.fontFamily;
  if (spec?.fontSize) textStyleAttrs.fontSize = spec.fontSize;
  if (Object.keys(textStyleAttrs).length > 0) {
    marks.push({ type: 'textStyle', attrs: textStyleAttrs });
  }
  return marks.length > 0 ? { type: 'text', text, marks } : { type: 'text', text };
}

function eyebrow(
  label: string,
  color: string,
  align: 'left' | 'center' = 'left'
): JSONContent {
  return {
    type: 'paragraph',
    attrs: { textAlign: align },
    content: [txt(label.toUpperCase(), { bold: true, color, fontSize: '9.5pt' })],
  };
}

function h1(text: string, spec?: TextMarkSpec, align: 'left' | 'center' = 'left'): JSONContent {
  return {
    type: 'heading',
    attrs: { level: 1, textAlign: align },
    content: [txt(text, spec)],
  };
}

function h2(text: string, spec?: TextMarkSpec, align: 'left' | 'center' = 'left'): JSONContent {
  return {
    type: 'heading',
    attrs: { level: 2, textAlign: align },
    content: [txt(text, spec)],
  };
}

function p(
  text: string | JSONContent[],
  align: 'left' | 'center' | 'right' = 'left'
): JSONContent {
  return {
    type: 'paragraph',
    attrs: { textAlign: align },
    content: typeof text === 'string' ? [txt(text)] : text,
  };
}

function hr(): JSONContent {
  return { type: 'horizontalRule' };
}

function bullets(items: string[], color?: string): JSONContent {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [p(color ? [txt(item, { color })] : item)],
    })),
  };
}

function ordered(items: string[], color?: string): JSONContent {
  return {
    type: 'orderedList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [p(color ? [txt(item, { color })] : item)],
    })),
  };
}

function calloutBox(
  title: string,
  body: string,
  variant: 'info' | 'tip' | 'warning' | 'note' = 'note'
): JSONContent {
  return {
    type: 'callout',
    attrs: { variant },
    content: [
      { type: 'paragraph', content: [txt(title, { bold: true })] },
      { type: 'paragraph', content: [txt(body)] },
    ],
  };
}

function pillBadge(
  text: string,
  opts: {
    shape: 'pill' | 'outline-pill' | 'card';
    bgColor: string;
    borderColor?: string;
    textColor: string;
    fontSize?: string;
    bold?: boolean;
  }
): JSONContent {
  return {
    type: 'callout',
    attrs: {
      variant: 'info',
      shape: opts.shape,
      bgColor: opts.bgColor,
      borderColor: opts.borderColor || opts.bgColor,
      textColor: opts.textColor,
    },
    content: [
      {
        type: 'paragraph',
        attrs: { textAlign: 'center' },
        content: [
          txt(text, {
            bold: opts.bold ?? true,
            color: opts.textColor,
            fontSize: opts.fontSize || '11pt',
          }),
        ],
      },
    ],
  };
}

function quote(text: string, color?: string): JSONContent {
  return {
    type: 'blockquote',
    content: [p(color ? [txt(text, { color })] : text)],
  };
}

function cardRow(
  cells: Array<{
    bg: string;
    borderColor?: string;
    radius?: string;
    content: JSONContent[];
  }>
): JSONContent {
  return {
    type: 'table',
    attrs: { borderless: true, cardGrid: true },
    content: [
      {
        type: 'tableRow',
        content: cells.map((cell) => ({
          type: 'tableCell',
          attrs: {
            backgroundColor: cell.bg,
            ...(cell.borderColor ? { cellBorderColor: cell.borderColor } : {}),
            ...(cell.radius ? { cellRadius: cell.radius } : {}),
          },
          content: cell.content,
        })),
      },
    ],
  };
}

function dataTable(
  headers: string[],
  rows: string[][],
  opts?: { headerBg?: string; headerText?: string; cellText?: string }
): JSONContent {
  const headerBg = opts?.headerBg;
  const headerText = opts?.headerText;
  const cellText = opts?.cellText;
  return {
    type: 'table',
    content: [
      {
        type: 'tableRow',
        content: headers.map((h) => ({
          type: 'tableHeader',
          attrs: headerBg ? { backgroundColor: headerBg } : undefined,
          content: [
            p([
              txt(h, {
                bold: true,
                ...(headerText ? { color: headerText } : {}),
              }),
            ]),
          ],
        })),
      },
      ...rows.map((r) => ({
        type: 'tableRow',
        content: r.map((val, cIdx) => ({
          type: 'tableCell',
          content: [
            p([
              txt(val, {
                bold: cIdx === 0,
                ...(cellText ? { color: cellText } : {}),
              }),
            ]),
          ],
        })),
      })),
    ],
  };
}

export const SLIDE_DESIGN_TEMPLATES: SlideDesignTemplate[] = [
  {
    id: 'pendidikan-akademik',
    name: 'Presentasi Akademik',
    category: 'Pendidikan',
    tags: ['pendidikan', 'akademik', 'kuliah', 'kampus', 'seminar', 'skripsi', 'bauhaus', 'biru'],
    pageColor: '#FFFFFF',
    accentColor: '#0B4F9E',
    decorTheme: 'bauhaus-cobalt',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        pillBadge('INSTITUSI AKADEMIK · FAKULTAS', {
          shape: 'outline-pill',
          bgColor: '#FFFFFF',
          borderColor: '#0B4F9E',
          textColor: '#0F172A',
          fontSize: '10pt',
        }),
        eyebrow('PRESENTASI', '#0B4F9E', 'center'),
        h1('AKADEMIK', { color: '#0F172A', fontSize: '30pt' }, 'center'),
        pillBadge('Menggali Potensi dan Pengetahuan', {
          shape: 'pill',
          bgColor: '#0B4F9E',
          textColor: '#FFFFFF',
          fontSize: '12.5pt',
        }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#0B4F9E',
            radius: '9999px',
            content: [
              p([txt('Disusun oleh:', { color: '#334155', fontSize: '9.5pt' })], 'center'),
              p([txt('Rosa Maria Aguado', { bold: true, color: '#0F172A', fontSize: '11pt' })], 'center'),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#0B4F9E',
            radius: '9999px',
            content: [
              p([txt('Tanggal:', { color: '#334155', fontSize: '9.5pt' })], 'center'),
              p([txt('25 Februari 2026', { bold: true, color: '#0F172A', fontSize: '11pt' })], 'center'),
            ],
          },
        ]),
      ],
      [
        eyebrow('BAGIAN 01 · PENDAHULUAN', '#0B4F9E'),
        h2('Latar Belakang & Tujuan Pembelajaran', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#EFF6FF',
            borderColor: '#0B4F9E',
            radius: '12px',
            content: [
              p([txt('01 · RUMUSAN KAJIAN', { bold: true, color: '#0B4F9E', fontSize: '9.5pt' })]),
              p([txt('Memetakan konsep dasar, fenomena aktual, dan kesenjangan teori di lapangan.')]),
            ],
          },
          {
            bg: '#FFFBEB',
            borderColor: '#F59E0B',
            radius: '12px',
            content: [
              p([txt('02 · TARGET CAPAIAN', { bold: true, color: '#B45309', fontSize: '9.5pt' })]),
              p([txt('Mendorong penalaran kritis serta sintesis data ilmiah secara sistematis.')]),
            ],
          },
          {
            bg: '#EFF6FF',
            borderColor: '#0B4F9E',
            radius: '12px',
            content: [
              p([txt('03 · METODE EVALUASI', { bold: true, color: '#0B4F9E', fontSize: '9.5pt' })]),
              p([txt('Validasi studi kasus nyata dan diskusi terarah berbasis indikator terukur.')]),
            ],
          },
        ]),
        calloutBox(
          'Fokus Penelitian Semester Ini',
          'Mengintegrasikan observasi lapangan dengan kerangka teoretis mutakhir untuk menghasilkan simpulan yang dapat direplikasi.',
          'info'
        ),
      ],
      [
        eyebrow('BAGIAN 02 · KERANGKA ANALISIS', '#0B4F9E'),
        h2('Matriks Variabel & Metode Penelitian', { color: '#0F172A' }),
        dataTable(
          ['Komponen Studi', 'Pendekatan', 'Instrumen Data', 'Keluaran'],
          [
            ['Landasan Teori', 'Tinjauan Literatur Sistematis', 'Jurnal Terindeks 2021–2026', 'Sintesis Kerangka'],
            ['Pengumpulan Data', 'Survei & Observasi Lapangan', 'Kuesioner Tervalidasi (n=150)', 'Dataset Terbersih'],
            ['Analisis Statistik', 'Regresi & Uji Komparasi', 'Perangkat Lunak Statistik', 'Validasi Hipotesis'],
          ],
          { headerBg: '#0B4F9E', headerText: '#FFFFFF' }
        ),
        pillBadge('Validitas & Reliabilitas Data Diuji pada Signifikansi α = 0,05', {
          shape: 'outline-pill',
          bgColor: '#EFF6FF',
          borderColor: '#0B4F9E',
          textColor: '#0B4F9E',
          fontSize: '10pt',
        }),
      ],
      [
        eyebrow('BAGIAN 03 · PENUTUP', '#0B4F9E', 'center'),
        h1('Kesimpulan & Sesi Tanya Jawab', { color: '#0F172A' }, 'center'),
        pillBadge('Terima kasih atas perhatian Bapak/Ibu Dosen dan rekan peserta.', {
          shape: 'pill',
          bgColor: '#0B4F9E',
          textColor: '#FFFFFF',
          fontSize: '11.5pt',
        }),
        cardRow([
          {
            bg: '#FFFBEB',
            borderColor: '#F59E0B',
            radius: '9999px',
            content: [
              p([txt('Korespondensi: akademik@institusi.ac.id', { bold: true, color: '#92400E', fontSize: '10pt' })], 'center'),
            ],
          },
          {
            bg: '#EFF6FF',
            borderColor: '#0B4F9E',
            radius: '9999px',
            content: [
              p([txt('Lampiran Materi: Modul & Data Lengkap', { bold: true, color: '#0B4F9E', fontSize: '10pt' })], 'center'),
            ],
          },
        ]),
      ],
    ],
  },
  {
    id: 'kerja-eksekutif',
    name: 'Laporan Kinerja Kuartalan',
    category: 'Kerja',
    tags: ['kerja', 'laporan', 'kpi', 'kuartal', 'evaluasi', 'kantor', 'tim'],
    pageColor: '#FFFFFF',
    accentColor: '#1D4ED8',
    decorTheme: 'executive-navy',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        eyebrow('LAPORAN EKSEKUTIF · KUARTAL IV 2026', '#1D4ED8'),
        h1('Evaluasi Kinerja & Target Operasional', { color: '#0F172A' }),
        p([
          txt(
            'Ringkasan capaian unit kerja, efisiensi biaya operasional, dan fokus eksekusi kuartal mendatang.',
            { color: '#475569' }
          ),
        ]),
        hr(),
        cardRow([
          {
            bg: '#EFF6FF',
            borderColor: '#BFDBFE',
            radius: '10px',
            content: [
              p([txt('PERTUMBUHAN PENDAPATAN', { bold: true, color: '#1D4ED8', fontSize: '9pt' })]),
              h2('+28,4%', { color: '#1D4ED8' }),
              p([txt('Melampaui target awal 22%', { color: '#475569', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('RETENSI KLIEN AKTIF', { bold: true, color: '#475569', fontSize: '9pt' })]),
              h2('94,2%', { color: '#0F172A' }),
              p([txt('Naik 3,1 poin kuartalan', { color: '#475569', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#ECFDF5',
            borderColor: '#A7F3D0',
            radius: '10px',
            content: [
              p([txt('EFISIENSI ANGGARAN', { bold: true, color: '#047857', fontSize: '9pt' })]),
              h2('17,6%', { color: '#047857' }),
              p([txt('Optimalisasi alur pengadaan', { color: '#475569', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('CAPAIAN PER DIVISI · DATA AKTUAL', '#1D4ED8'),
        h2('Perbandingan Realisasi vs Target Kuartal', { color: '#0F172A' }),
        dataTable(
          ['Divisi Operasional', 'Target', 'Realisasi', 'Status'],
          [
            ['Penjualan Korporat', 'Rp 4,2 M', 'Rp 4,8 M', 'Terlampaui'],
            ['Layanan Mitra', '92% SLA', '96,4% SLA', 'Optimal'],
            ['Pengembangan Produk', '6 Rilis', '6 Rilis', 'Tepat Waktu'],
            ['Operasional Regional', '85 Wilayah', '91 Wilayah', 'Terlampaui'],
          ],
          { headerBg: '#1D4ED8', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('ANALISIS HAMBATAN & MITIGASI', '#1D4ED8'),
        h2('Tantangan Utama & Rencana Perbaikan', { color: '#0F172A' }),
        hr(),
        cardRow([
          {
            bg: '#FEF2F2',
            borderColor: '#FECACA',
            radius: '10px',
            content: [
              p([txt('KENDALA TERIDENTIFIKASI', { bold: true, color: '#991B1B', fontSize: '9.5pt' })]),
              bullets([
                'Waktu verifikasi dokumen kontrak rata-rata 4 hari kerja.',
                'Ketergantungan entri manual pada laporan cabang daerah.',
              ]),
            ],
          },
          {
            bg: '#F0FDF4',
            borderColor: '#BBF7D0',
            radius: '10px',
            content: [
              p([txt('LANGKAH MITIGASI Q1', { bold: true, color: '#166534', fontSize: '9.5pt' })]),
              bullets([
                'Standardisasi template surat & persetujuan elektronik.',
                'Integrasi rekap mingguan terpusat di ruang kerja tim.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('TINDAK LANJUT · PRIORITAS 90 HARI', '#1D4ED8'),
        h2('Agenda Eksekusi Kuartal Berikutnya', { color: '#0F172A' }),
        ordered([
          'Finalisasi anggaran operasional setiap kepala divisi sebelum tanggal 10.',
          'Pelatihan SOP alur persetujuan baru bagi koordinator wilayah.',
          'Audit kualitas layanan pasca-implementasi pada pekan ke-6.',
        ]),
        calloutBox(
          'Keputusan Rapat Manajemen',
          'Seluruh unit kerja melaporkan kemajuan indikator utama setiap hari Jumat pukul 15.00 WIB.',
          'info'
        ),
      ],
    ],
  },
  {
    id: 'kerja-sprint',
    name: 'Sprint Review & Roadmap',
    category: 'Kerja',
    tags: ['kerja', 'sprint', 'produk', 'teknologi', 'roadmap', 'engineering', 'dark'],
    pageColor: '#0F172A',
    accentColor: '#38BDF8',
    decorTheme: 'obsidian-grid',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        eyebrow('TINJAUAN PRODUK · SPRINT 14', '#38BDF8'),
        h1('Rilis Sistem & Prioritas Kuartal', { color: '#F8FAFC' }),
        p([
          txt('Dokumentasi capaian teknis, stabilitas infrastruktur, dan agenda pengembangan fase berikutnya.', {
            color: '#94A3B8',
          }),
        ]),
        hr(),
        cardRow([
          {
            bg: '#1E293B',
            borderColor: '#38BDF8',
            radius: '10px',
            content: [
              p([txt('LATENSI P95', { bold: true, color: '#38BDF8', fontSize: '9pt' })]),
              h2('142 ms', { color: '#F8FAFC' }),
              p([txt('Turun 38 ms dari sprint lalu', { color: '#CBD5E1', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#334155',
            radius: '10px',
            content: [
              p([txt('KETERSEDIAAN', { bold: true, color: '#38BDF8', fontSize: '9pt' })]),
              h2('99,96%', { color: '#F8FAFC' }),
              p([txt('Zero insiden kritis di produksi', { color: '#CBD5E1', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#1E293B',
            borderColor: '#334155',
            radius: '10px',
            content: [
              p([txt('UJI OTOMATIS', { bold: true, color: '#38BDF8', fontSize: '9pt' })]),
              h2('184 Kasus', { color: '#F8FAFC' }),
              p([txt('Lulus 100% di pipeline CI', { color: '#CBD5E1', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('DELIVERABLES · SPRINT 14', '#38BDF8'),
        h2('Daftar Fitur & Penyelesaian Modul', { color: '#F8FAFC' }),
        dataTable(
          ['Modul / Komponen', 'Penanggung Jawab', 'Status', 'Catatan'],
          [
            ['Sinkronisasi Dokumen Real-time', 'Tim Inti Web', 'Selesai', 'Lulus uji beban 1.000 pengguna'],
            ['Ekspor PDF & DOCX Presisi', 'Tim Rendering', 'Selesai', 'Margin A4/Letter terkalibrasi'],
            ['Antarmuka Panel Slide Baru', 'Tim Desain UI', 'Rilis Bertahap', 'Umpan balik beta sangat positif'],
            ['Audit Log Perubahan Tim', 'Tim Keamanan', 'Tahap QA', 'Jadwal rilis pekan depan'],
          ],
          { headerBg: '#1E293B', headerText: '#38BDF8', cellText: '#E2E8F0' }
        ),
      ],
      [
        eyebrow('ARSITEKTUR & OPTIMALISASI', '#38BDF8'),
        h2('Fokus Perbaikan Performa Sistem', { color: '#F8FAFC' }),
        hr(),
        bullets(
          [
            'Pemangkasan ukuran bundel aplikasi sebesar 24% melalui pemecahan modul dinamis.',
            'Penyederhanaan struktur cache lokal agar perpindahan tab dokumen berlangsung di bawah 30 ms.',
            'Penyeragaman komponen pratinjau slide antara panel samping kiri, kanan, dan mode layar penuh.',
          ],
          '#E2E8F0'
        ),
      ],
      [
        eyebrow('PETA JALAN · KUARTAL BERIKUTNYA', '#38BDF8'),
        h2('Target Milestone Sprint 15 – 18', { color: '#F8FAFC' }),
        ordered(
          [
            'Integrasi tanda tangan tersertifikasi & jejak audit dokumen legal.',
            'Dukungan kolaborasi komentar bersarang untuk tinjauan multi-departemen.',
            'Penyempurnaan alat pemindai dokumen fisik langsung ke format siap edit.',
          ],
          '#E2E8F0'
        ),
      ],
    ],
  },
  {
    id: 'kerja-proposal',
    name: 'Proposal Proyek & Anggaran',
    category: 'Kerja',
    tags: ['kerja', 'proposal', 'proyek', 'anggaran', 'timeline', 'tender'],
    pageColor: '#F8FAFC',
    accentColor: '#1E40AF',
    decorTheme: 'swiss-minimal',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        eyebrow('PROPOSAL PROYEK STRATEGIS', '#1E40AF'),
        h1('Modernisasi Alur Kerja & Tata Kelola Dokumen', { color: '#0F172A' }),
        hr(),
        quote(
          'Usulan implementasi platform kerja terpadu untuk memangkas waktu pemrosesan administrasi hingga 45% pada tahun anggaran berjalan.'
        ),
        pillBadge('Divisi Transformasi Operasional · Estimasi 16 Minggu', {
          shape: 'outline-pill',
          bgColor: '#FFFFFF',
          borderColor: '#1E40AF',
          textColor: '#1E40AF',
          fontSize: '10pt',
        }),
      ],
      [
        eyebrow('LINI MASA PELAKSANAAN', '#1E40AF'),
        h2('Tahapan Kerja Fase I sampai Fase IV', { color: '#0F172A' }),
        dataTable(
          ['Fase', 'Lingkup Pekerjaan', 'Durasi', 'Keluaran Utama'],
          [
            ['Fase I', 'Pemetaan alur dokumen & migrasi arsip', 'Minggu 1 – 3', 'Dokumen spesifikasi & skema'],
            ['Fase II', 'Konfigurasi workspace & standar kop/surat', 'Minggu 4 – 8', 'Lingkungan produksi internal'],
            ['Fase III', 'Uji coba terbatas di 3 divisi perintis', 'Minggu 9 – 12', 'Laporan evaluasi & perbaikan'],
            ['Fase IV', 'Peluncuran penuh & pelatihan pegawai', 'Minggu 13 – 16', 'Serah terima operasional'],
          ],
          { headerBg: '#1E40AF', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('ALOKASI ANGGARAN PROYEK', '#1E40AF'),
        h2('Rincian Estimasi Investasi & Operasional', { color: '#0F172A' }),
        dataTable(
          ['Komponen Biaya', 'Keterangan', 'Estimasi (IDR)'],
          [
            ['Infrastruktur & Lisensi Tahunan', 'Penyimpanan terenkripsi & pencadangan', 'Rp 65.000.000'],
            ['Implementasi & Migrasi Data', 'Pemindahan arsip aktif 3 tahun terakhir', 'Rp 40.000.000'],
            ['Pelatihan & Modul Panduan', '6 sesi lokakarya internal & video SOP', 'Rp 20.000.000'],
            ['Cadangan Kontinjensi (10%)', 'Penyesuaian integrasi khusus divisi', 'Rp 12.500.000'],
          ],
          { headerBg: '#E2E8F0', headerText: '#0F172A' }
        ),
      ],
      [
        eyebrow('KEPUTUSAN & PERSETUJUAN', '#1E40AF'),
        h2('Dampak Terukur & Langkah Selanjutnya', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#1E40AF',
            radius: '10px',
            content: [
              p([txt('PROYEKSI ROI', { bold: true, color: '#1E40AF', fontSize: '9pt' })]),
              h2('9 Bulan', { color: '#0F172A' }),
              p([txt('Titik balik modal penghematan cetak & jam kerja', { color: '#475569', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('PERSETUJUAN DIBUTUHKAN', { bold: true, color: '#1E40AF', fontSize: '9pt' })]),
              bullets([
                'Penetapan tim inti lintas divisi (IT, Legal, SDM).',
                'Penerbitan surat tugas pelaksanaan proyek Fase I.',
              ]),
            ],
          },
        ]),
      ],
    ],
  },
  {
    id: 'pendidikan-kuliah',
    name: 'Materi Kuliah & Silabus',
    category: 'Pendidikan',
    tags: ['pendidikan', 'kuliah', 'dosen', 'mahasiswa', 'materi', 'silabus', 'sekolah'],
    pageColor: '#FAF8F5',
    accentColor: '#9A3412',
    decorTheme: 'editorial-arch',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        eyebrow('MODUL KULIAH 03 · SEMESTER GANJIL', '#9A3412'),
        h1('Arsitektur Sistem & Pemodelan Informasi', { color: '#292524', fontFamily: 'Georgia, serif' }),
        hr(),
        cardRow([
          {
            bg: '#F2ECE1',
            borderColor: '#D6C7B2',
            radius: '10px',
            content: [
              p([txt('DOSEN PENGAMPU', { bold: true, color: '#9A3412', fontSize: '9pt' })]),
              p([txt('Dr. Rina Kusumawardani, M.Kom.', { bold: true, color: '#292524' })]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#D6C7B2',
            radius: '10px',
            content: [
              p([txt('KODE & BOBOT', { bold: true, color: '#9A3412', fontSize: '9pt' })]),
              p([txt('IF-304 · 3 SKS (Teori & Praktikum)', { bold: true, color: '#292524' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('CAPAIAN PEMBELAJARAN MATA KULIAH', '#9A3412'),
        h2('Tujuan Akademik Pertemuan Ke-3', { color: '#292524', fontFamily: 'Georgia, serif' }),
        ordered([
          'Mahasiswa mampu membedakan model konseptual, logis, dan fisik dalam perancangan sistem.',
          'Mahasiswa mampu mengevaluasi ketergantungan antar-entitas secara sistematis.',
          'Mahasiswa mampu menyusun diagram keterkaitan data tanpa redundansi kritis.',
        ]),
        calloutBox(
          'Bacaan Wajib Pekan Ini',
          'Bab 4: Dekomposisi Domain dan Pola Integrasi Sistem Informasi Enterprise (hlm. 82–114).',
          'note'
        ),
      ],
      [
        eyebrow('KERANGKA KONSEP INTI', '#9A3412'),
        h2('Perbandingan Pendekatan Monolitik vs Modular', { color: '#292524', fontFamily: 'Georgia, serif' }),
        cardRow([
          {
            bg: '#F2ECE1',
            borderColor: '#D6C7B2',
            radius: '10px',
            content: [
              p([txt('PENDEKATAN TERPUSAT', { bold: true, color: '#9A3412', fontSize: '9.5pt' })]),
              bullets([
                'Kompleksitas penerapan awal jauh lebih rendah.',
                'Transaksi data lintas modul konsisten secara atomik.',
                'Cocok untuk tim kecil hingga skala menengah.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#9A3412',
            radius: '10px',
            content: [
              p([txt('PENDEKATAN MODULAR', { bold: true, color: '#292524', fontSize: '9.5pt' })]),
              bullets([
                'Batas tanggung jawab antar-layanan tegas dan terpisah.',
                'Peningkatan skala dapat difokuskan pada titik beban tinggi.',
                'Memerlukan disiplin kontrak antarmuka & pemantauan.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('STUDI KASUS & EVALUASI MANDIRI', '#9A3412'),
        h2('Diskusi Kelompok & Tugas Terstruktur', { color: '#292524', fontFamily: 'Georgia, serif' }),
        hr(),
        quote(
          'Rancanglah struktur entitas untuk sistem peminjaman perpustakaan kampus dengan batas denda otomatis dan riwayat reservasi ruang baca.'
        ),
        bullets([
          'Kumpulkan rancangan skema maksimal 4 halaman PDF melalui portal akademik.',
          'Presentasi ringkas 5 menit per kelompok dilaksanakan pada pertemuan berikutnya.',
        ]),
      ],
    ],
  },
  {
    id: 'pendidikan-skripsi',
    name: 'Sidang Skripsi & Tesis',
    category: 'Pendidikan',
    tags: ['pendidikan', 'skripsi', 'tesis', 'disertasi', 'seminar', 'penelitian', 'kampus'],
    pageColor: '#FFFFFF',
    accentColor: '#065F46',
    decorTheme: 'emerald-scholar',
    aspectRatio: '16:9',
    transition: 'none',
    slides: [
      [
        eyebrow('SEMINAR HASIL PENELITIAN · STRATA 1', '#065F46'),
        h1('Pengaruh Tata Kelola Digital terhadap Produktivitas Organisasi Publik', {
          color: '#0F172A',
        }),
        hr(),
        cardRow([
          {
            bg: '#ECFDF5',
            borderColor: '#065F46',
            radius: '12px',
            content: [
              p([txt('PENELITI', { bold: true, color: '#065F46', fontSize: '9pt' })]),
              p([txt('Bagas Pratama · NIM 21041098', { bold: true, color: '#0F172A' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '12px',
            content: [
              p([txt('TIM PEMBIMBING', { bold: true, color: '#475569', fontSize: '9pt' })]),
              p([txt('1. Prof. Hendra Wijaya, Ph.D.\n2. Nadia Larasati, M.Sc.', { color: '#0F172A' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('BAB I · PENDAHULUAN', '#065F46'),
        h2('Latar Belakang & Rumusan Masalah', { color: '#0F172A' }),
        ordered([
          'Bagaimana tingkat kematangan adopsi sistem dokumentasi elektronik pada 12 unit layanan?',
          'Sejauh mana transparansi alur persetujuan memengaruhi waktu tunggu pelayanan publik?',
          'Apakah kompetensi digital pegawai memoderasi efektivitas implementasi sistem tersebut?',
        ]),
        calloutBox(
          'Kebaruan Penelitian',
          'Menggabungkan analisis log transaksi riil selama 6 bulan dengan survei persepsi 180 responden.',
          'tip'
        ),
      ],
      [
        eyebrow('BAB III · METODOLOGI PENELITIAN', '#065F46'),
        h2('Definisi Operasional Variabel & Instrumen', { color: '#0F172A' }),
        dataTable(
          ['Variabel', 'Dimensi Pengukuran', 'Skala', 'Sumber Data'],
          [
            ['Tata Kelola Digital (X1)', 'Kepatuhan SOP, audit berkas', 'Likert 1–5', 'Kuesioner 180 Pegawai'],
            ['Kompetensi Digital (X2)', 'Literasi alur kerja elektronik', 'Likert 1–5', 'Uji Praktik & Survei'],
            ['Produktivitas Layanan (Y)', 'Waktu penyelesaian berkas (jam)', 'Rasio', 'Log Sistem Kuartal II–III'],
          ],
          { headerBg: '#065F46', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('BAB IV & V · TEMUAN & KESIMPULAN', '#065F46'),
        h2('Ringkasan Uji Hipotesis & Implikasi', { color: '#0F172A' }),
        cardRow([
          {
            bg: '#ECFDF5',
            borderColor: '#065F46',
            radius: '10px',
            content: [
              p([txt('KOEFISIEN DETERMINASI', { bold: true, color: '#065F46', fontSize: '9pt' })]),
              h2('R² = 0,684', { color: '#065F46' }),
              p([txt('Signifikan pada p < 0,001 (n = 180)', { color: '#334155', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('KESIMPULAN UTAMA', { bold: true, color: '#0F172A', fontSize: '9pt' })]),
              bullets([
                'H1 diterima: Tata kelola digital memangkas waktu tunggu 31%.',
                'Pelatihan berbasis praktik lebih efektif dibanding modul teori.',
              ]),
            ],
          },
        ]),
      ],
    ],
  },
  {
    id: 'pendidikan-pelatihan',
    name: 'Lokakarya & Modul Pelatihan',
    category: 'Pendidikan',
    tags: ['pendidikan', 'pelatihan', 'workshop', 'guru', 'kursus', 'bootcamp', 'sekolah'],
    pageColor: '#F4F7F4',
    accentColor: '#14532D',
    decorTheme: 'botanical-sage',
    aspectRatio: '16:9',
    transition: 'slide',
    slides: [
      [
        eyebrow('LOKAKARYA TERAPAN · SERTIFIKASI PRAKTIK', '#14532D'),
        h1('Penyusunan Dokumen & Presentasi Terstruktur', { color: '#14532D' }),
        p([
          txt('Pelatihan intensif berbasis studi kasus nyata untuk meningkatkan kualitas komunikasi tertulis organisasi.', {
            color: '#374151',
          }),
        ]),
        hr(),
        cardRow([
          {
            bg: '#FFFFFF',
            borderColor: '#86EFAC',
            radius: '10px',
            content: [
              p([txt('DURASI PROGRAM', { bold: true, color: '#14532D', fontSize: '9pt' })]),
              p([txt('2 Hari · 12 Jam Tatap Muka', { bold: true })]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#86EFAC',
            radius: '10px',
            content: [
              p([txt('METODE BELAJAR', { bold: true, color: '#14532D', fontSize: '9pt' })]),
              p([txt('30% Prinsip Dasar · 70% Praktik', { bold: true })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('AGENDA SESI PELATIHAN', '#14532D'),
        h2('Struktur Materi Hari 1 & Hari 2', { color: '#14532D' }),
        dataTable(
          ['Sesi', 'Topik Inti', 'Durasi', 'Luaran Peserta'],
          [
            ['Sesi 1', 'Hierarki Informasi & Tipografi Dokumen', '90 Menit', 'Draf kerangka laporan resmi'],
            ['Sesi 2', 'Korespondensi & Format Surat Baku', '120 Menit', 'Surat dinas & kop tervalidasi'],
            ['Sesi 3', 'Visualisasi Data & Desain Slide Modern', '120 Menit', 'Deck presentasi 4 halaman'],
            ['Sesi 4', 'Simulasi Presentasi & Umpan Balik Rekan', '90 Menit', 'Evaluasi rubrik kelulusan'],
          ],
          { headerBg: '#14532D', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('AKTIVITAS PRAKTIK MANDIRI', '#14532D'),
        h2('Daftar Periksa Uji Kualitas Materi', { color: '#14532D' }),
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [p('Setiap slide hanya menyampaikan satu gagasan utama yang jelas.')],
            },
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [p('Kontras teks dengan warna latar minimal rasio 4,5:1.')],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [p('Tabel perbandingan memakai label kolom spesifik dan satuan eksplisit.')],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [p('Poin tindakan penutup mencantumkan penanggung jawab dan tenggat.')],
            },
          ],
        },
      ],
      [
        eyebrow('RUBRIK EVALUASI KOMPETENSI', '#14532D'),
        h2('Kriteria Kelulusan Peserta', { color: '#14532D' }),
        dataTable(
          ['Aspek Penilaian', 'Bobot', 'Standar Lulus'],
          [
            ['Kejelasan Struktur Gagasan', '35%', 'Alur logis dari masalah ke rekomendasi'],
            ['Kerapian Tata Letak & Tipografi', '30%', 'Konsisten tanpa elemen dekoratif berlebih'],
            ['Penyampaian Lisan & Tanya Jawab', '35%', 'Tepat waktu & argumentasi berbasis data'],
          ],
          { headerBg: '#DCFCE7', headerText: '#14532D' }
        ),
      ],
    ],
  },
  {
    id: 'bisnis-pitch',
    name: 'Pitch Deck & Strategi Pendanaan',
    category: 'Bisnis',
    tags: ['bisnis', 'pitch', 'startup', 'investor', 'pendanaan', 'keuangan', 'dark'],
    pageColor: '#1E293B',
    accentColor: '#F59E0B',
    decorTheme: 'amber-boardroom',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        eyebrow('RINGKASAN INVESTOR · PUTARAN SERI A', '#F59E0B'),
        h1('Otomasi Ruang Kerja Dokumen untuk Korporasi Asia Tenggara', { color: '#F8FAFC' }),
        p([
          txt('Menyatukan penyusunan dokumen resmi, spreadsheet operasional, dan presentasi eksekutif dalam satu platform.', {
            color: '#CBD5E1',
          }),
        ]),
        hr(),
        cardRow([
          {
            bg: '#0F172A',
            borderColor: '#F59E0B',
            radius: '10px',
            content: [
              p([txt('PENDAPATAN BERULANG (ARR)', { bold: true, color: '#F59E0B', fontSize: '9pt' })]),
              h2('Rp 6,4 M', { color: '#F8FAFC' }),
              p([txt('Tumbuh 3,2x dalam 12 bulan', { color: '#94A3B8', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#0F172A',
            borderColor: '#334155',
            radius: '10px',
            content: [
              p([txt('NET DOLLAR RETENTION', { bold: true, color: '#F59E0B', fontSize: '9pt' })]),
              h2('118%', { color: '#F8FAFC' }),
              p([txt('Ekspansi kursi per klien aktif', { color: '#94A3B8', fontSize: '10pt' })]),
            ],
          },
          {
            bg: '#0F172A',
            borderColor: '#334155',
            radius: '10px',
            content: [
              p([txt('KLIEN KORPORASI', { bold: true, color: '#F59E0B', fontSize: '9pt' })]),
              h2('34 Akun', { color: '#F8FAFC' }),
              p([txt('Rata-rata kontrak 24 bulan', { color: '#94A3B8', fontSize: '10pt' })]),
            ],
          },
        ]),
      ],
      [
        eyebrow('MASALAH PASAR VS SOLUSI KAMI', '#F59E0B'),
        h2('Mengapa Tim Enterprise Beralih Sekarang', { color: '#F8FAFC' }),
        cardRow([
          {
            bg: '#0F172A',
            borderColor: '#EF4444',
            radius: '10px',
            content: [
              p([txt('REALITA SAAT INI', { bold: true, color: '#F87171', fontSize: '9.5pt' })]),
              bullets(
                [
                  'Alur kerja terfragmentasi di 4–6 aplikasi berbeda.',
                  'Format surat resmi & laporan berkali-kali rusak saat ekspor.',
                  'Jejak persetujuan tidak terhubung dengan tenggat tugas tim.',
                ],
                '#E2E8F0'
              ),
            ],
          },
          {
            bg: '#0F172A',
            borderColor: '#10B981',
            radius: '10px',
            content: [
              p([txt('KEUNGGULAN CAKRAWALA', { bold: true, color: '#34D399', fontSize: '9.5pt' })]),
              bullets(
                [
                  'Satu antarmuka terpadu: Dokumen, Spreadsheet, dan Slide.',
                  'Standar cetak presisi + pemindai dokumen terintegrasi.',
                  'Pelacakan tugas & riwayat revisi terikat di level berkas.',
                ],
                '#E2E8F0'
              ),
            ],
          },
        ]),
      ],
      [
        eyebrow('PROYEKSI KEUANGAN · 3 TAHUN', '#F59E0B'),
        h2('Unit Ekonomi & Pertumbuhan Terukur', { color: '#F8FAFC' }),
        dataTable(
          ['Indikator Finansial', '2026 (Aktual)', '2027 (Proyeksi)', '2028 (Proyeksi)'],
          [
            ['Jumlah Klien Aktif', '34 Akun', '95 Akun', '240 Akun'],
            ['ARR Tahunan', 'Rp 6,4 M', 'Rp 18,5 M', 'Rp 46,0 M'],
            ['Margin Kotor (Gross Margin)', '76%', '81%', '84%'],
            ['Periode Balik Biaya Akuisisi', '11 Bulan', '8 Bulan', '6 Bulan'],
          ],
          { headerBg: '#0F172A', headerText: '#F59E0B', cellText: '#E2E8F0' }
        ),
      ],
      [
        eyebrow('RENCANA PENGGUNAAN DANA', '#F59E0B'),
        h2('Alokasi Investasi 18 Bulan Mendatang', { color: '#F8FAFC' }),
        dataTable(
          ['Pos Alokasi', 'Porsi', 'Target Spesifik'],
          [
            ['Pengembangan Produk & R&D', '45%', 'Ekspansi fitur kolaborasi real-time & integrasi ERP'],
            ['Penjualan Enterprise & Kemitraan', '35%', 'Ekspansi tim account executive di Jakarta & Singapura'],
            ['Infrastruktur Keamanan & Kepatuhan', '20%', 'Sertifikasi ISO 27001 & perluasan pusat data lokal'],
          ],
          { headerBg: '#0F172A', headerText: '#F59E0B', cellText: '#E2E8F0' }
        ),
      ],
    ],
  },
  {
    id: 'bisnis-direksi',
    name: 'Rapat Direksi & Tinjauan Bisnis',
    category: 'Bisnis',
    tags: ['bisnis', 'direksi', 'manajemen', 'keuangan', 'rapat', 'strategi'],
    pageColor: '#FFFDF7',
    accentColor: '#B45309',
    decorTheme: 'editorial-arch',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        eyebrow('RAPAT TINJAUAN MANAJEMEN', '#B45309'),
        h1('Evaluasi Strategis & Keputusan Ekspansi 2027', { color: '#1C1917' }),
        hr(),
        dataTable(
          ['Agenda Rapat', 'Pembawa Materi', 'Alokasi Waktu'],
          [
            ['1. Ikhtisar Keuangan Konsolidasi', 'Direktur Keuangan', '15 Menit'],
            ['2. Evaluasi Kanal Distribusi Baru', 'Kepala Komersial', '20 Menit'],
            ['3. Penetapan Matriks Keputusan Q1', 'Direktur Utama', '15 Menit'],
          ],
          { headerBg: '#FEF3C7', headerText: '#92400E' }
        ),
      ],
      [
        eyebrow('KINERJA KONSOLIDASI', '#B45309'),
        h2('Perbandingan Kuartal Berjalan vs Periode Lalu', { color: '#1C1917' }),
        dataTable(
          ['Metrik Utama', 'Kuartal Lalu', 'Kuartal Ini', 'Varians'],
          [
            ['Pendapatan Usaha', 'Rp 18,4 M', 'Rp 21,9 M', '+19,0%'],
            ['Laba Operasional (EBITDA)', 'Rp 4,1 M', 'Rp 5,3 M', '+29,2%'],
            ['Arus Kas Bebas', 'Rp 3,2 M', 'Rp 4,4 M', '+37,5%'],
            ['Biaya Akuisisi Rata-rata', 'Rp 8,2 Jt', 'Rp 7,1 Jt', '-13,4%'],
          ],
          { headerBg: '#FEF3C7', headerText: '#92400E' }
        ),
      ],
      [
        eyebrow('ARAHAN STRATEGIS', '#B45309'),
        h2('Tiga Fokus Utama Semester Depan', { color: '#1C1917' }),
        ordered([
          'Konsentrasi penetrasi sektor manufaktur dan logistik di Pulau Jawa & Sumatra.',
          'Pemangkasan siklus penagihan piutang dari 38 hari menjadi maksimal 25 hari.',
          'Peningkatan porsi pendapatan berulang berbasis kontrak tahunan minimal 60%.',
        ]),
      ],
      [
        eyebrow('MATRIKS KEPUTUSAN', '#B45309'),
        h2('Tindak Lanjut & Penanggung Jawab Resmi', { color: '#1C1917' }),
        dataTable(
          ['Keputusan Strategis', 'PIC Utama', 'Tenggat'],
          [
            ['Pembukaan kantor perwakilan Surabaya', 'VP Operasional Regional', '31 Maret'],
            ['Peluncuran paket layanan korporat menengah', 'Kepala Produk & Harga', '15 April'],
            ['Konsolidasi vendor infrastruktur IT', 'Manajer Pengadaan', '30 April'],
          ],
          { headerBg: '#FEF3C7', headerText: '#92400E' }
        ),
      ],
    ],
  },
  {
    id: 'editorial-monograf',
    name: 'Brief Kebijakan & Kajian Strategis',
    category: 'Editorial',
    tags: ['editorial', 'kebijakan', 'kajian', 'riset', 'policy', 'analisis'],
    pageColor: '#FAF8F5',
    accentColor: '#7F1D1D',
    decorTheme: 'monograph-ivory',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        eyebrow('KAJIAN KEBIJAKAN PUBLIK · EDISI NO. 08', '#7F1D1D'),
        h1('Transformasi Arsip Kertas ke Tata Kelola Digital Terverifikasi', {
          color: '#1E293B',
          fontFamily: 'Georgia, serif',
        }),
        hr(),
        quote(
          'Digitalisasi dokumen tanpa penyederhanaan prosedur persetujuan hanya memindahkan kemacetan birokrasi dari map kertas ke layar komputer.'
        ),
        p([txt('Tim Kajian Kebijakan Tata Kelola · Ringkasan Eksekutif', { color: '#64748B', italic: true })]),
      ],
      [
        eyebrow('PERBANDINGAN SKENARIO', '#7F1D1D'),
        h2('Evaluasi Dua Opsi Implementasi Kebijakan', {
          color: '#1E293B',
          fontFamily: 'Georgia, serif',
        }),
        cardRow([
          {
            bg: '#F3EEE5',
            borderColor: '#D6CFC2',
            radius: '10px',
            content: [
              p([txt('OPSI A · TRANSISI BERTAHAP', { bold: true, color: '#7F1D1D', fontSize: '9.5pt' })]),
              bullets([
                'Penerapan paralel dokumen fisik & digital selama 6 bulan.',
                'Risiko resistensi pengguna sangat rendah.',
                'Biaya pemeliharaan ganda selama masa transisi.',
              ]),
            ],
          },
          {
            bg: '#FFFFFF',
            borderColor: '#7F1D1D',
            radius: '10px',
            content: [
              p([txt('OPSI B · KONSOLIDASI PENUH', { bold: true, color: '#1E293B', fontSize: '9.5pt' })]),
              bullets([
                'Penghentian formulir kertas terhitung mulai Q2.',
                'Penghematan operasional langsung terasa sejak bulan pertama.',
                'Membutuhkan pendampingan lapangan intensif.',
              ]),
            ],
          },
        ]),
      ],
      [
        eyebrow('MATRIKS PROYEKSI DAMPAK', '#7F1D1D'),
        h2('Penilaian Dimensi Fiskal, Layanan & Risiko', {
          color: '#1E293B',
          fontFamily: 'Georgia, serif',
        }),
        dataTable(
          ['Dimensi Evaluasi', 'Opsi A (Bertahap)', 'Opsi B (Konsolidasi)'],
          [
            ['Efisiensi Biaya Tahunan', '+18% pada Tahun I', '+36% pada Tahun I'],
            ['Kecepatan Layanan Publik', 'Turun 1,5 hari kerja', 'Turun 3,0 hari kerja'],
            ['Kesiapan SDM Daerah', 'Tinggi (Adaptif)', 'Memerlukan pelatihan ekstra'],
          ],
          { headerBg: '#7F1D1D', headerText: '#FFFFFF' }
        ),
      ],
      [
        eyebrow('REKOMENDASI FINAL', '#7F1D1D'),
        h2('Usulan Kombinasi Terukur untuk 2027', {
          color: '#1E293B',
          fontFamily: 'Georgia, serif',
        }),
        calloutBox(
          'Rekomendasi Kebijakan Terpilih',
          'Mengadopsi Opsi B secara penuh pada 5 unit layanan primer, dan Opsi A untuk kantor wilayah dengan keterbatasan jaringan.',
          'warning'
        ),
      ],
    ],
  },
  {
    id: 'editorial-minimal',
    name: 'Minimalis Swiss Bersih',
    category: 'Editorial',
    tags: ['editorial', 'minimalis', 'bersih', 'keynote', 'seminar', 'modern'],
    pageColor: '#FFFFFF',
    accentColor: '#111827',
    decorTheme: 'swiss-minimal',
    aspectRatio: '16:9',
    transition: 'fade',
    slides: [
      [
        eyebrow('KEYNOTE · PRESENTASI UTAMA', '#64748B', 'center'),
        h1('Membangun Standar Kejelasan dalam Komunikasi Kerja', { color: '#111827' }, 'center'),
        pillBadge('Pembicara Utama · Departemen Desain & Strategi', {
          shape: 'outline-pill',
          bgColor: '#FFFFFF',
          borderColor: '#111827',
          textColor: '#111827',
          fontSize: '10.5pt',
        }),
      ],
      [
        eyebrow('PRINSIP DASAR', '#64748B', 'center'),
        h1('Kejelasan bukan sekadar estetika, melainkan kecepatan pengambilan keputusan.', {
          color: '#111827',
        }, 'center'),
        p(
          [txt('Setiap elemen pada slide harus mempercepat pemahaman audiens, bukan sekadar mengisi ruang kosong.', { color: '#64748B' })],
          'center'
        ),
      ],
      [
        eyebrow('DUA PILAR PENERAPAN', '#64748B'),
        h2('Disiplin Struktur & Kontras', { color: '#111827' }),
        cardRow([
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('01 · STRUKTUR DATA', { bold: true, color: '#111827', fontSize: '9.5pt' })]),
              p([txt('Gunakan tabel ringkas dan judul berbasis simpulan, bukan daftar istilah tanpa konteks.')]),
            ],
          },
          {
            bg: '#F8FAFC',
            borderColor: '#CBD5E1',
            radius: '10px',
            content: [
              p([txt('02 · HIRARKI VISUAL', { bold: true, color: '#111827', fontSize: '9.5pt' })]),
              p([txt('Satu angka kunci atau satu grafik utama per slide jauh lebih kuat daripada lima paragraf padat.')]),
            ],
          },
        ]),
      ],
      [
        eyebrow('PENUTUP', '#64748B', 'center'),
        h1('Terima Kasih — Sesi Diskusi Terbuka', { color: '#111827' }, 'center'),
        pillBadge('Tinjau Lampiran Data di Ruang Kerja', {
          shape: 'pill',
          bgColor: '#111827',
          textColor: '#FFFFFF',
          fontSize: '10.5pt',
        }),
      ],
    ],
  },
];
