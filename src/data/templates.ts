import type { DocumentTemplate } from '../types/document';

export const STARTER_WELCOME_TEMPLATE: DocumentTemplate = {
  id: 'product-spec',
  name: 'Product Specification',
  description: 'Technical spec with tables, checklists, callouts, and structured sections.',
  category: 'Work',
  title: 'Q4 Core Editor Architecture & Rollout Plan',
  content: {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: 'Q4 Core Editor Architecture & Rollout Plan' }],
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            marks: [{ type: 'textStyle', attrs: { color: '#4B5563', fontSize: '12pt' } }],
            text: 'Prepared by Product Infrastructure · Last reviewed November 2026',
          },
        ],
      },
      {
        type: 'callout',
        attrs: { variant: 'info' },
        content: [
          {
            type: 'paragraph',
            content: [
              { type: 'text', marks: [{ type: 'bold' }], text: 'Executive Summary: ' },
              {
                type: 'text',
                text: 'This document outlines the typography system, lossless export pipelines (.docx, .pdf, Markdown), and collaborative review workflows for the upcoming document workspace release.',
              },
            ],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: '1. Objectives & Success Metrics' }],
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'Our primary goal is zero-friction writing paired with deterministic document fidelity across web viewing, print layouts, and external exports. Every formatting primitive in the toolbar maps directly to structured AST nodes.',
          },
        ],
      },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', marks: [{ type: 'bold' }], text: 'Fidelity: ' },
                  {
                    type: 'text',
                    text: 'Exported Word (.docx) and vector PDF documents preserve headings, tables, lists, inline colors, and page margins.',
                  },
                ],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', marks: [{ type: 'bold' }], text: 'Speed: ' },
                  {
                    type: 'text',
                    text: 'Sub-16ms keystroke latency even in 10,000-word specifications with active outline extraction and live word counting.',
                  },
                ],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [
                  { type: 'text', marks: [{ type: 'bold' }], text: 'Review & Sharing: ' },
                  {
                    type: 'text',
                    text: 'Instant anchored inline comments, version snapshots, and portable permission-aware share links.',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: '2. Milestone & Delivery Matrix' }],
      },
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Workstream' }] }],
              },
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Owner' }] }],
              },
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Target' }] }],
              },
              {
                type: 'tableHeader',
                attrs: { backgroundColor: '#F3F4F6' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Status' }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Rich Text Schema & Tables' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Editor Core' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Week 2' }] }] },
              {
                type: 'tableCell',
                attrs: { backgroundColor: '#ECFDF5' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#059669' } }, { type: 'bold' }], text: 'Complete' }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'DOCX & Vector PDF Pipeline' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Document IO' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Week 4' }] }] },
              {
                type: 'tableCell',
                attrs: { backgroundColor: '#EFF6FF' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#2563EB' } }, { type: 'bold' }], text: 'In Verification' }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Comments & Version History' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Collaboration' }] }] },
              { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Week 5' }] }] },
              {
                type: 'tableCell',
                attrs: { backgroundColor: '#FFFBEB' },
                content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#D97706' } }, { type: 'bold' }], text: 'Review Ready' }] }],
              },
            ],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: '3. Launch Readiness Checklist' }],
      },
      {
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: true },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Validate A4, US Letter, and US Legal page dimension scaling' }] }],
          },
          {
            type: 'taskItem',
            attrs: { checked: true },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Verify .docx import via Mammoth and lossless .docx export' }] }],
          },
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    marks: [{ type: 'comment', attrs: { commentId: 'comment-sample-1' } }],
                    text: 'Confirm final keyboard shortcut mapping across Windows and macOS',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        type: 'blockquote',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: '“Simplicity is about subtracting the obvious and adding the meaningful.” — John Maeda',
              },
            ],
          },
        ],
      },
    ],
  },
};

export const BLANK_DOCUMENT_TEMPLATE: DocumentTemplate = {
  id: 'blank',
  name: 'Dokumen Kosong',
  description: 'Kanvas A4 bersih siap tulis dengan margin standar.',
  category: 'General',
  docKind: 'document',
  title: 'Untitled Document',
  content: {
    type: 'doc',
    content: [{ type: 'paragraph' }],
  },
};

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'resume',
    name: 'Resume',
    description: 'Resume ringkas satu kolom ramah ATS untuk lamaran kerja.',
    category: 'Personal',
    docKind: 'document',
    title: 'Resume Profesional',
    pageSetup: { marginPreset: 'narrow', margins: { top: 0.6, right: 0.65, bottom: 0.6, left: 0.65 } },
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Nadia Pratama' }] },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              marks: [{ type: 'textStyle', attrs: { color: '#374151', fontSize: '10pt' } }],
              text: 'Jakarta, Indonesia | nadia.pratama@email.com | +62 812-0000-0000 | linkedin.com/in/npratama',
            },
          ],
        },
        { type: 'horizontalRule' },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'RINGKASAN PROFESIONAL' }] },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Software Engineer berpengalaman 5+ tahun dalam membangun aplikasi web modern, antarmuka responsif, dan sistem kolaboratif berskala tinggi.',
            },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'PENGALAMAN KERJA' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Senior Frontend Engineer — PT Nusantara Digital' },
            { type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#4B5563' } }], text: ' | Jan 2023 – Sekarang' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mengembangkan editor dokumen kolaboratif dengan performa render <16ms.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Memangkas waktu ekspor dokumen PDF & DOCX hingga 60%.' }] }] },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'KEAHLIAN & PENDIDIKAN' }] },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'TypeScript, React, Node.js, PostgreSQL · S1 Teknik Informatika (2019)' }],
        },
      ],
    },
  },
  {
    id: 'cv',
    name: 'CV (Curriculum Vitae)',
    description: 'Daftar riwayat hidup lengkap beserta riwayat pendidikan, proyek, dan keahlian.',
    category: 'Personal',
    docKind: 'document',
    title: 'Curriculum Vitae (CV)',
    pageSetup: { marginPreset: 'normal', margins: { top: 0.75, right: 0.8, bottom: 0.75, left: 0.8 } },
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'CURRICULUM VITAE' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Raka Mahendra, S.Kom.' },
            { type: 'text', text: ' — Bandung, Jawa Barat · raka.mahendra@email.com · +62 813-1111-2222' },
          ],
        },
        { type: 'horizontalRule' },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '1. Data Pribadi & Profil' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Lulusan Ilmu Komputer dengan fokus pada manajemen produk digital, riset pengguna, dan pengembangan perangkat lunak.' },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '2. Riwayat Pendidikan' }] },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'S1 Ilmu Komputer' }, { type: 'text', text: ' — Universitas Padjadjaran (2018 – 2022) · IPK 3.82' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'SMA Negeri 3 Bandung' }, { type: 'text', text: ' (2015 – 2018)' }] }] },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '3. Pengalaman & Sertifikasi' }] },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Product Analyst — Studio Cakrawala (2022 – Sekarang)' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Sertifikasi Manajemen Proyek Digital & UI/UX Research (2023)' }] }] },
          ],
        },
      ],
    },
  },
  {
    id: 'brosur',
    name: 'Brosur',
    description: 'Brosur promosi produk atau layanan lengkap dengan tabel paket & kontak.',
    category: 'Work',
    docKind: 'document',
    title: 'Brosur Produk & Layanan',
    pageSetup: { marginPreset: 'narrow', margins: { top: 0.65, right: 0.7, bottom: 0.65, left: 0.7 } },
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1, textAlign: 'center' },
          content: [{ type: 'text', text: 'CAKRAWALA WORKSPACE PRO' }],
        },
        {
          type: 'paragraph',
          attrs: { textAlign: 'center' },
          content: [
            { type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#2563EB' } }], text: 'Solusi Terpadu Penulisan Dokumen, Kolaborasi Tim & Ekspor Instan' },
          ],
        },
        {
          type: 'callout',
          attrs: { variant: 'info' },
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Promo Khusus Bulan Ini: ' },
                { type: 'text', text: 'Gratis uji coba 30 hari untuk tim pendidikan, startup, dan UMKM.' },
              ],
            },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Keunggulan Utama' }] },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Tata letak halaman presisi siap cetak ke PDF & DOCX.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Pembagian tugas kolaboratif & penomoran halaman fleksibel.' }] }] },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Pilihan Paket' }] },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableHeader', attrs: { backgroundColor: '#EFF6FF' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Paket' }] }] },
                { type: 'tableHeader', attrs: { backgroundColor: '#EFF6FF' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Fitur Utama' }] }] },
                { type: 'tableHeader', attrs: { backgroundColor: '#EFF6FF' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Harga' }] }] },
              ],
            },
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Personal' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Dokumen & ekspor tak terbatas' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Gratis' }] }] },
              ],
            },
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Tim / Bisnis' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Kolaborasi tautan, tugas & template kustom' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Rp 79.000/bln' }] }] },
              ],
            },
          ],
        },
        { type: 'paragraph', attrs: { textAlign: 'center' }, content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Hubungi Kami: halo@cakrawala.id · +62 21-555-0199' }] },
      ],
    },
  },
  {
    id: 'surat',
    name: 'Surat Resmi (1 Lembar)',
    description: 'Format surat resmi 1 lembar penuh dari kop surat tebal, perihal, hingga kolom tanda tangan.',
    category: 'General',
    docKind: 'document',
    title: 'Surat Resmi',
    pageSetup: { marginPreset: 'normal', margins: { top: 0.7, right: 0.85, bottom: 0.7, left: 0.85 } },
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { textAlign: 'center', spaceAfter: '2pt' },
          content: [
            {
              type: 'text',
              marks: [{ type: 'bold' }, { type: 'textStyle', attrs: { fontSize: '15pt', color: '#0F172A' } }],
              text: 'PT CAKRAWALA TEKNOLOGI NUSANTARA',
            },
          ],
        },
        {
          type: 'paragraph',
          attrs: { textAlign: 'center', spaceAfter: '2pt' },
          content: [
            {
              type: 'text',
              marks: [{ type: 'bold' }, { type: 'textStyle', attrs: { fontSize: '11pt', color: '#1E293B' } }],
              text: 'Divisi Administrasi & Tata Naskah Resmi',
            },
          ],
        },
        {
          type: 'paragraph',
          attrs: { textAlign: 'center', spaceAfter: '4pt' },
          content: [
            {
              type: 'text',
              marks: [{ type: 'textStyle', attrs: { fontSize: '9.5pt', color: '#475569' } }],
              text: 'Jl. Jend. Sudirman Kav. 52–53, Jakarta Selatan 12190 · Telp. (021) 555-0192 · surat@cakrawala.id',
            },
          ],
        },
        { type: 'horizontalRule', attrs: { variant: 'kop' } },
        { type: 'paragraph', attrs: { textAlign: 'right', spaceAfter: '6pt' }, content: [{ type: 'text', text: 'Jakarta, 30 November 2026' }] },
        { type: 'paragraph', attrs: { spaceAfter: '2pt' }, content: [{ type: 'text', text: 'Nomor   : 014/SR/XI/2026' }] },
        { type: 'paragraph', attrs: { spaceAfter: '2pt' }, content: [{ type: 'text', text: 'Lampiran: 1 (Satu) Berkas' }] },
        { type: 'paragraph', attrs: { spaceAfter: '10pt' }, content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Perihal : Permohonan Kerja Sama / Undangan Resmi' }] },
        { type: 'paragraph', attrs: { spaceAfter: '8pt' }, content: [{ type: 'text', text: 'Kepada Yth.\nBapak/Ibu Pimpinan\nDi Tempat' }] },
        { type: 'paragraph', attrs: { spaceAfter: '6pt' }, content: [{ type: 'text', text: 'Dengan hormat,' }] },
        {
          type: 'paragraph',
          attrs: { spaceAfter: '6pt' },
          content: [
            {
              type: 'text',
              text: 'Melalui surat ini, kami bermaksud menyampaikan permohonan koordinasi dan kerja sama terkait agenda pelaksanaan program kerja triwulan mendatang agar dapat berjalan lancar sesuai target bersama.',
            },
          ],
        },
        {
          type: 'paragraph',
          attrs: { spaceAfter: '14pt' },
          content: [
            {
              type: 'text',
              text: 'Demikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.',
            },
          ],
        },
        {
          type: 'table',
          attrs: { borderless: true },
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', attrs: { colwidth: [310] }, content: [{ type: 'paragraph' }] },
                {
                  type: 'tableCell',
                  attrs: { colwidth: [210] },
                  content: [
                    { type: 'paragraph', attrs: { spaceAfter: '2pt' }, content: [{ type: 'text', text: 'Hormat kami,' }] },
                    { type: 'paragraph', attrs: { spaceAfter: '28pt' }, content: [{ type: 'text', text: 'Direktur Utama' }] },
                    { type: 'paragraph', attrs: { spaceAfter: '1pt' }, content: [{ type: 'text', marks: [{ type: 'bold' }, { type: 'underline' }], text: 'Dr. Raka Mahendra, M.Kom.' }] },
                    { type: 'paragraph', attrs: { spaceAfter: '0pt' }, content: [{ type: 'text', marks: [{ type: 'textStyle', attrs: { fontSize: '9.5pt', color: '#475569' } }], text: 'NIP. 19880412 201503 1 004' }] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'catatan',
    name: 'Catatan',
    description: 'Catatan rapat atau catatan materi harian dengan poin ringkas dan daftar tugas.',
    category: 'Personal',
    docKind: 'document',
    title: 'Catatan Rapat & Materi',
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Catatan Rapat Mingguan' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'textStyle', attrs: { color: '#6B7280' } }], text: 'Tanggal: 30 November 2026 · Peserta: Tim Inti · Lokasi: Ruang Diskusi' },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Poin Pembahasan' }] },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Evaluasi progres mingguan dan kendala teknis lapangan.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Penjadwalan ulang tenggat penyusunan laporan akhir.' }] }] },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Daftar Tindak Lanjut' }] },
        {
          type: 'taskList',
          content: [
            { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Finalisasi bahan presentasi utama' }] }] },
            { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bagikan tautan dokumen ke seluruh anggota' }] }] },
          ],
        },
      ],
    },
  },
  {
    id: 'proposal',
    name: 'Proposal',
    description: 'Proposal kegiatan atau bisnis terstruktur lengkap dengan latar belakang & rincian anggaran.',
    category: 'Work',
    docKind: 'document',
    title: 'Proposal Kegiatan & Proyek',
    headerFooter: {
      showPageNumbers: true,
      pageNumberPosition: 'footer',
      pageNumberFormat: 'arabic',
      hidePageNumberOnFirstPage: true,
    },
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'PROPOSAL KEGIATAN & PENGEMBANGAN' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Diajukan Oleh: Tim Pelaksana Program · November 2026' }] },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '1. Latar Belakang' }] },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Proposal ini disusun untuk memberikan gambaran komprehensif mengenai tujuan, metode pelaksanaan, jadwal kerja, serta kebutuhan anggaran proyek.',
            },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '2. Tujuan Pelaksanaan' }] },
        {
          type: 'orderedList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Meningkatkan efisiensi alur kerja dokumentasi.' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Menyediakan standar laporan dan evaluasi yang terukur.' }] }] },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '3. Rincian Anggaran Biaya (RAB)' }] },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableHeader', attrs: { backgroundColor: '#F3F4F6' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Komponen' }] }] },
                { type: 'tableHeader', attrs: { backgroundColor: '#F3F4F6' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Volume' }] }] },
                { type: 'tableHeader', attrs: { backgroundColor: '#F3F4F6' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Estimasi Biaya' }] }] },
              ],
            },
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Persiapan & Operasional' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '1 Paket' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Rp 5.000.000' }] }] },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'laporan',
    name: 'Laporan',
    description: 'Laporan kerja atau laporan kemajuan resmi dengan tabel progres & penomoran halaman.',
    category: 'Work',
    docKind: 'document',
    title: 'Laporan Progres & Evaluasi',
    headerFooter: {
      showPageNumbers: true,
      pageNumberPosition: 'footer',
      pageNumberFormat: 'arabic',
    },
    content: {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'LAPORAN PELAKSANAAN KERJA' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Periode: November 2026 · Disusun oleh Tim Operasional' }] },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '1. Ringkasan Eksekutif' }] },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Seluruh target utama pada periode berjalan berhasil dicapai sebesar 95% sesuai indikator kinerja yang ditetapkan.',
            },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '2. Tabel Pencapaian' }] },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableHeader', attrs: { backgroundColor: '#F3F4F6' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Kegiatan' }] }] },
                { type: 'tableHeader', attrs: { backgroundColor: '#F3F4F6' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Target' }] }] },
                { type: 'tableHeader', attrs: { backgroundColor: '#F3F4F6' }, content: [{ type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'Status' }] }] },
              ],
            },
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Penyusunan Dokumentasi' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '100%' }] }] },
                { type: 'tableCell', attrs: { backgroundColor: '#ECFDF5' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Selesai' }] }] },
              ],
            },
          ],
        },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '3. Kesimpulan & Rekomendasi' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Pertahankan ritme evaluasi berkala dan dokumentasi terstandar untuk periode berikutnya.' }] },
      ],
    },
  },
  {
    id: 'skripsi',
    name: 'Skripsi',
    description: 'Struktur penulisan skripsi (Halaman Judul, Kata Pengantar, Bab I) dengan halaman terpisah.',
    category: 'General',
    docKind: 'document',
    title: 'Naskah Skripsi',
    pageSetup: { marginPreset: 'custom', margins: { top: 1.18, right: 1.18, bottom: 1.18, left: 1.57 } },
    headerFooter: {
      showPageNumbers: true,
      pageNumberPosition: 'footer',
      pageNumberFormat: 'arabic',
      hidePageNumberOnFirstPage: true,
    },
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1, textAlign: 'center' },
          content: [{ type: 'text', text: 'ANALISIS PENGEMBANGAN SISTEM DOKUMEN KOLABORATIF BERBASIS WEB' }],
        },
        {
          type: 'paragraph',
          attrs: { textAlign: 'center' },
          content: [{ type: 'text', marks: [{ type: 'bold' }], text: 'SKRIPSI' }],
        },
        {
          type: 'paragraph',
          attrs: { textAlign: 'center' },
          content: [{ type: 'text', text: 'Diajukan untuk Memenuhi Salah Satu Syarat Memperoleh Gelar Sarjana\n\nOleh:\nNama Mahasiswa\nNIM. 2022010001\n\nPROGRAM STUDI TEKNIK INFORMATIKA\nFAKULTAS ILMU KOMPUTER\n2026' }],
        },
        { type: 'pageBreak' },
        { type: 'heading', attrs: { level: 2, textAlign: 'center' }, content: [{ type: 'text', text: 'KATA PENGANTAR' }] },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Puji syukur ke hadirat Tuhan Yang Maha Esa atas terselesaikannya naskah skripsi ini. Penulis mengucapkan terima kasih kepada dosen pembimbing, keluarga, serta seluruh pihak yang telah membantu penyusunan penelitian ini.',
            },
          ],
        },
        { type: 'pageBreak' },
        { type: 'heading', attrs: { level: 2, textAlign: 'center' }, content: [{ type: 'text', text: 'BAB I\nPENDAHULUAN' }] },
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: '1.1 Latar Belakang' }] },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Perkembangan teknologi pengolahan dokumen menuntut tata letak halaman yang konsisten antara tampilan editor dan dokumen cetak.',
            },
          ],
        },
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: '1.2 Rumusan Masalah' }] },
        {
          type: 'orderedList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bagaimana merancang tata letak dokumen dengan penomoran halaman yang konsisten?' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bagaimana memastikan hasil ekspor PDF dan DOCX tetap presisi?' }] }] },
          ],
        },
      ],
    },
  },
];
