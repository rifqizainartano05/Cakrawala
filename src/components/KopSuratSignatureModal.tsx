import React, { useEffect, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { Check, Eraser, FileText, ImagePlus, PenTool, Stamp, Upload, X } from 'lucide-react';

export type TemplateBuilderMode = 'kop' | 'surat' | 'signature' | null;

interface KopSuratSignatureModalProps {
  mode: TemplateBuilderMode;
  targetDocTitle?: string;
  onClose: () => void;
  onApplyNodes: (nodes: JSONContent[], placement: 'top' | 'cursor' | 'replace') => void;
}

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function todayIndonesianDate(): string {
  const now = new Date();
  return `${now.getDate()} ${ID_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

async function readImageFileAsPngDataUrl(file: File, maxDim = 560): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const w = img.naturalWidth || 320;
      const h = img.naturalHeight || 200;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(rawUrl);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

function cropCanvasTransparentPadding(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 12;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(width - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(height - sy, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = Math.max(180, sw);
  out.height = Math.max(70, sh);
  const outCtx = out.getContext('2d');
  if (!outCtx) return canvas.toDataURL('image/png');
  const offsetX = Math.round((out.width - sw) / 2);
  const offsetY = Math.round((out.height - sh) / 2);
  outCtx.drawImage(canvas, sx, sy, sw, sh, offsetX, offsetY, sw, sh);
  return out.toDataURL('image/png');
}

export const KopSuratSignatureModal: React.FC<KopSuratSignatureModalProps> = ({
  mode,
  targetDocTitle,
  onClose,
  onApplyNodes,
}) => {
  // Kop Surat states
  const [orgName, setOrgName] = useState('PT CAKRAWALA TEKNOLOGI NUSANTARA');
  const [unitName, setUnitName] = useState('Divisi Administrasi & Tata Naskah Resmi');
  const [orgAddress, setOrgAddress] = useState(
    'Jl. Jend. Sudirman Kav. 52–53, Jakarta Selatan 12190 · Telp. (021) 555-0192'
  );
  const [orgContact, setOrgContact] = useState('Email: surat@cakrawala.id · Laman: www.cakrawala.id');
  const [kopLayout, setKopLayout] = useState<'left' | 'center' | 'both'>('left');
  const [kopLogoDataUrl, setKopLogoDataUrl] = useState<string>('');
  const [letterNumber, setLetterNumber] = useState('001/SK/CKW/XI/2026');
  const [letterAttachment, setLetterAttachment] = useState('1 (Satu) Berkas');
  const [letterSubject, setLetterSubject] = useState('Pemberitahuan & Koordinasi Resmi');
  const [letterRecipient, setLetterRecipient] = useState('Bapak/Ibu Pimpinan Instansi Mitra\nDi Tempat');
  const [letterBody1, setLetterBody1] = useState(
    'Melalui surat ini, kami bermaksud menyampaikan pemberitahuan sekaligus permohonan koordinasi terkait pelaksanaan program kerja dan layanan operasional pada bulan berjalan agar setiap tahapan dapat berjalan sesuai rencana yang telah ditetapkan.'
  );
  const [letterBody2, setLetterBody2] = useState(
    'Besar harapan kami Bapak/Ibu dapat menindaklanjuti informasi ini sesuai jadwal yang tertera. Atas perhatian, dukungan, dan kerja sama yang baik, kami ucapkan terima kasih.'
  );

  // Signature states
  const [sigMethod, setSigMethod] = useState<'draw' | 'upload'>('draw');
  const [sigUploadDataUrl, setSigUploadDataUrl] = useState<string>('');
  const [sigCityDate, setSigCityDate] = useState(`Jakarta, ${todayIndonesianDate()}`);
  const [sigRole, setSigRole] = useState('Direktur Utama');
  const [sigName, setSigName] = useState('Dr. Raka Mahendra, M.Kom.');
  const [sigIdNumber, setSigIdNumber] = useState('NIP. 19880412 201503 1 004');
  const [sigAlign, setSigAlign] = useState<'right' | 'center' | 'left'>('right');
  const [penColor, setPenColor] = useState<'#0F172A' | '#1E3A8A'>('#0F172A');
  const [penWidth, setPenWidth] = useState<number>(2.6);
  const [hasStrokes, setHasStrokes] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!mode) return;
    if (mode === 'signature' || mode === 'surat') {
      setHasStrokes(false);
      window.requestAnimationFrame(() => {
        const cvs = canvasRef.current;
        const ctx = cvs?.getContext('2d');
        if (cvs && ctx) {
          ctx.clearRect(0, 0, cvs.width, cvs.height);
        }
      });
    }
  }, [mode]);

  if (!mode) return null;

  const handleUploadKopLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await readImageFileAsPngDataUrl(file, 360);
    setKopLogoDataUrl(dataUrl);
  };

  const handleUploadSignature = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await readImageFileAsPngDataUrl(file, 480);
    setSigUploadDataUrl(dataUrl);
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cvs = canvasRef.current;
    if (!cvs) return { x: 0, y: 0 };
    const rect = cvs.getBoundingClientRect();
    const scaleX = cvs.width / Math.max(1, rect.width);
    const scaleY = cvs.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const cvs = canvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (!cvs || !ctx) return;
    cvs.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    drawingRef.current = true;
    lastPtRef.current = pt;
    ctx.strokeStyle = penColor;
    ctx.fillStyle = penColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, penWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasStrokes(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    const prev = lastPtRef.current;
    if (!ctx || !prev) return;
    const pt = getCanvasPoint(e);
    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClearCanvas = () => {
    const cvs = canvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (cvs && ctx) ctx.clearRect(0, 0, cvs.width, cvs.height);
    setHasStrokes(false);
  };

  const buildKopHeaderOnlyNodes = (): JSONContent[] => {
    const nodes: JSONContent[] = [];
    const textCellParagraphs: JSONContent[] = [
      {
        type: 'paragraph',
        attrs: { textAlign: 'center', spaceAfter: '2pt' },
        content: [
          {
            type: 'text',
            marks: [{ type: 'bold' }, { type: 'textStyle', attrs: { fontSize: '15pt', color: '#0F172A' } }],
            text: orgName.trim() || 'NAMA INSTANSI / PERUSAHAAN',
          },
        ],
      },
    ];

    if (unitName.trim()) {
      textCellParagraphs.push({
        type: 'paragraph',
        attrs: { textAlign: 'center', spaceAfter: '2pt' },
        content: [
          {
            type: 'text',
            marks: [{ type: 'bold' }, { type: 'textStyle', attrs: { fontSize: '11.5pt', color: '#1E293B' } }],
            text: unitName.trim(),
          },
        ],
      });
    }

    if (orgAddress.trim()) {
      textCellParagraphs.push({
        type: 'paragraph',
        attrs: { textAlign: 'center', spaceAfter: '1pt' },
        content: [
          {
            type: 'text',
            marks: [{ type: 'textStyle', attrs: { fontSize: '9.5pt', color: '#475569' } }],
            text: orgAddress.trim(),
          },
        ],
      });
    }

    if (orgContact.trim()) {
      textCellParagraphs.push({
        type: 'paragraph',
        attrs: { textAlign: 'center', spaceAfter: '0pt' },
        content: [
          {
            type: 'text',
            marks: [{ type: 'textStyle', attrs: { fontSize: '9pt', color: '#64748B' } }],
            text: orgContact.trim(),
          },
        ],
      });
    }

    const logoNode: JSONContent | null = kopLogoDataUrl
      ? {
          type: 'image',
          attrs: {
            src: kopLogoDataUrl,
            alt: 'Logo Instansi',
            widthPct: kopLayout === 'center' ? '16%' : '82%',
            align: 'center',
          },
        }
      : {
          type: 'paragraph',
          attrs: { textAlign: 'center' },
          content: [
            {
              type: 'text',
              marks: [{ type: 'bold' }, { type: 'textStyle', attrs: { fontSize: '9pt', color: '#94A3B8' } }],
              text: '[LOGO]',
            },
          ],
        };

    if (kopLayout === 'center') {
      if (kopLogoDataUrl) {
        nodes.push({
          type: 'image',
          attrs: { src: kopLogoDataUrl, alt: 'Logo Instansi', widthPct: '16%', align: 'center' },
        });
      }
      nodes.push(...textCellParagraphs);
    } else if (kopLayout === 'both') {
      nodes.push({
        type: 'table',
        attrs: { borderless: true },
        content: [
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableCell',
                attrs: { colwidth: [90], verticalAlign: 'middle' },
                content: [logoNode],
              },
              {
                type: 'tableCell',
                attrs: { colwidth: [340], verticalAlign: 'middle' },
                content: textCellParagraphs,
              },
              {
                type: 'tableCell',
                attrs: { colwidth: [90], verticalAlign: 'middle' },
                content: [logoNode],
              },
            ],
          },
        ],
      });
    } else {
      nodes.push({
        type: 'table',
        attrs: { borderless: true },
        content: [
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableCell',
                attrs: { colwidth: [100], verticalAlign: 'middle' },
                content: [logoNode],
              },
              {
                type: 'tableCell',
                attrs: { colwidth: [420], verticalAlign: 'middle' },
                content: textCellParagraphs,
              },
            ],
          },
        ],
      });
    }

    nodes.push({ type: 'horizontalRule', attrs: { variant: 'kop' } });
    return nodes;
  };

  const buildSignatureNodes = (opts?: { omitDateRow?: boolean }): JSONContent[] => {
    const imgDataUrl =
      sigMethod === 'upload'
        ? sigUploadDataUrl
        : canvasRef.current
          ? cropCanvasTransparentPadding(canvasRef.current) || ''
          : '';

    const sigBlockNodes: JSONContent[] = [
      ...(opts?.omitDateRow
        ? []
        : [
            {
              type: 'paragraph',
              attrs: { textAlign: sigAlign === 'center' ? 'center' : 'left', spaceAfter: '2pt' },
              content: [{ type: 'text', text: sigCityDate.trim() || todayIndonesianDate() }],
            } as JSONContent,
          ]),
      {
        type: 'paragraph',
        attrs: { textAlign: sigAlign === 'center' ? 'center' : 'left', spaceAfter: '2pt' },
        content: [{ type: 'text', text: 'Hormat kami,' }],
      },
      {
        type: 'paragraph',
        attrs: { textAlign: sigAlign === 'center' ? 'center' : 'left', spaceAfter: '4pt' },
        content: [{ type: 'text', text: sigRole.trim() || 'Penandatangan' }],
      },
      ...(imgDataUrl
        ? [
            {
              type: 'image',
              attrs: {
                src: imgDataUrl,
                alt: `Tanda tangan ${sigName}`,
                widthPct: sigAlign === 'right' ? '72%' : '32%',
                align: sigAlign === 'center' ? 'center' : 'left',
              },
            } as JSONContent,
          ]
        : [
            {
              type: 'paragraph',
              attrs: { spaceAfter: '28pt' },
              content: [{ type: 'text', text: '' }],
            } as JSONContent,
          ]),
      {
        type: 'paragraph',
        attrs: { textAlign: sigAlign === 'center' ? 'center' : 'left', spaceAfter: '1pt' },
        content: [
          {
            type: 'text',
            marks: [{ type: 'bold' }, { type: 'underline' }],
            text: sigName.trim() || 'Nama Lengkap',
          },
        ],
      },
    ];

    if (sigIdNumber.trim()) {
      sigBlockNodes.push({
        type: 'paragraph',
        attrs: { textAlign: sigAlign === 'center' ? 'center' : 'left', spaceAfter: '0pt' },
        content: [
          {
            type: 'text',
            marks: [{ type: 'textStyle', attrs: { fontSize: '10pt', color: '#475569' } }],
            text: sigIdNumber.trim(),
          },
        ],
      });
    }

    if (sigAlign === 'right') {
      return [
        {
          type: 'table',
          attrs: { borderless: true },
          content: [
            {
              type: 'tableRow',
              content: [
                {
                  type: 'tableCell',
                  attrs: { colwidth: [300] },
                  content: [{ type: 'paragraph' }],
                },
                {
                  type: 'tableCell',
                  attrs: { colwidth: [220] },
                  content: sigBlockNodes,
                },
              ],
            },
          ],
        },
      ];
    }

    return sigBlockNodes;
  };

  const buildFullSuratOnePageNodes = (): JSONContent[] => {
    const recipientLines = (letterRecipient.trim() || 'Bapak/Ibu Pimpinan\nDi Tempat')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const nodes: JSONContent[] = [
      ...buildKopHeaderOnlyNodes(),
      {
        type: 'paragraph',
        attrs: { textAlign: 'right', spaceAfter: '4pt' },
        content: [{ type: 'text', text: sigCityDate.trim() || `Jakarta, ${todayIndonesianDate()}` }],
      },
      {
        type: 'table',
        attrs: { borderless: true },
        content: [
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableCell',
                attrs: { colwidth: [90] },
                content: [{ type: 'paragraph', attrs: { spaceAfter: '1pt' }, content: [{ type: 'text', text: 'Nomor' }] }],
              },
              {
                type: 'tableCell',
                attrs: { colwidth: [430] },
                content: [{ type: 'paragraph', attrs: { spaceAfter: '1pt' }, content: [{ type: 'text', text: `: ${letterNumber.trim() || '001/SK/XI/2026'}` }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableCell',
                attrs: { colwidth: [90] },
                content: [{ type: 'paragraph', attrs: { spaceAfter: '1pt' }, content: [{ type: 'text', text: 'Lampiran' }] }],
              },
              {
                type: 'tableCell',
                attrs: { colwidth: [430] },
                content: [{ type: 'paragraph', attrs: { spaceAfter: '1pt' }, content: [{ type: 'text', text: `: ${letterAttachment.trim() || '-'}` }] }],
              },
            ],
          },
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableCell',
                attrs: { colwidth: [90] },
                content: [{ type: 'paragraph', attrs: { spaceAfter: '1pt' }, content: [{ type: 'text', text: 'Perihal' }] }],
              },
              {
                type: 'tableCell',
                attrs: { colwidth: [430] },
                content: [
                  {
                    type: 'paragraph',
                    attrs: { spaceAfter: '1pt' },
                    content: [{ type: 'text', marks: [{ type: 'bold' }], text: `: ${letterSubject.trim() || 'Pemberitahuan Resmi'}` }],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        type: 'paragraph',
        attrs: { spaceAfter: '2pt' },
        content: [{ type: 'text', text: 'Kepada Yth.' }],
      },
      ...recipientLines.map((line, i) => ({
        type: 'paragraph',
        attrs: { spaceAfter: i === recipientLines.length - 1 ? '8pt' : '1pt' },
        content: [{ type: 'text', text: line }],
      })),
      {
        type: 'paragraph',
        attrs: { spaceAfter: '6pt' },
        content: [{ type: 'text', text: 'Dengan hormat,' }],
      },
      {
        type: 'paragraph',
        attrs: { spaceAfter: '6pt' },
        content: [{ type: 'text', text: letterBody1.trim() }],
      },
      {
        type: 'paragraph',
        attrs: { spaceAfter: '12pt' },
        content: [{ type: 'text', text: letterBody2.trim() }],
      },
      ...buildSignatureNodes({ omitDateRow: true }),
    ];

    return nodes;
  };

  return (
    <div
      data-testid="kop-signature-modal"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-lg border border-[var(--ide-border-strong)] bg-[var(--ide-bg-elevated)] shadow-2xl ${mode === 'surat' ? 'max-w-2xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-[var(--ide-border)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--ide-accent)]/15 text-[var(--ide-accent)]">
              {mode === 'kop' ? <Stamp className="h-4 w-4" /> : mode === 'surat' ? <FileText className="h-4 w-4" /> : <PenTool className="h-4 w-4" />}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ide-text)]">
                {mode === 'kop'
                  ? 'Buat Kop Surat (Bagian Atas)'
                  : mode === 'surat'
                    ? 'Buat Surat Resmi Full 1 Lembar'
                    : 'Buat Tanda Tangan (Upload / Coret-coret)'}
              </h2>
              <p className="text-[11px] text-[var(--ide-text-muted)]">
                {targetDocTitle
                  ? `Disisipkan ke dokumen: ${targetDocTitle}`
                  : mode === 'kop'
                    ? 'Kop instansi resmi di bagian atas dokumen tanpa isi/perihal'
                    : mode === 'surat'
                      ? 'Surat lengkap 1 halaman dari Kop Surat, Nomor/Perihal, Isi hingga Kolom Tanda Tangan'
                      : 'Gambar tanda tangan digital langsung atau upload file gambar PNG/JPG'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal kop/tanda tangan"
            className="rounded p-1 text-[var(--ide-text-muted)] hover:bg-[var(--ide-bg-hover)] hover:text-[var(--ide-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4 text-xs">
          {(mode === 'kop' || mode === 'surat') && (
            <>
              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                  Logo Instansi / Perusahaan
                </label>
                <div className="flex items-center gap-3 rounded border border-dashed border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] p-2.5">
                  {kopLogoDataUrl ? (
                    <img
                      src={kopLogoDataUrl}
                      alt="Preview Logo Kop"
                      className="h-12 w-12 rounded bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded border border-[var(--ide-border)] bg-[var(--ide-bg-panel)] text-[var(--ide-text-muted)]">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[var(--ide-accent)] px-3 py-1.5 text-[11px] font-semibold text-white hover:brightness-110">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        data-testid="kop-logo-upload-input"
                        onChange={handleUploadKopLogo}
                        className="hidden"
                      />
                    </label>
                    {kopLogoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setKopLogoDataUrl('')}
                        className="rounded border border-[var(--ide-border)] px-2.5 py-1.5 text-[11px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
                      >
                        Hapus Logo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                  Posisi Logo
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'left', label: 'Logo di Kiri' },
                      { id: 'center', label: 'Logo Tengah Atas' },
                      { id: 'both', label: 'Kiri & Kanan' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setKopLayout(opt.id)}
                      className={`rounded border py-1.5 text-[11px] font-medium transition ${
                        kopLayout === opt.id
                          ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                          : 'border-[var(--ide-border)] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                  Nama Instansi / Perusahaan
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                  Unit / Bidang (Opsional)
                </label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-3 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                    Alamat & Telepon
                  </label>
                  <input
                    type="text"
                    value={orgAddress}
                    onChange={(e) => setOrgAddress(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                    Email & Website
                  </label>
                  <input
                    type="text"
                    value={orgContact}
                    onChange={(e) => setOrgContact(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
              </div>

            </>
          )}

          {mode === 'surat' && (
            <div className="space-y-3 border-t border-[var(--ide-border)] pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ide-accent)]">
                Kepala &amp; Isi Surat (1 Lembar)
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Nomor</label>
                  <input
                    type="text"
                    value={letterNumber}
                    onChange={(e) => setLetterNumber(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Lampiran</label>
                  <input
                    type="text"
                    value={letterAttachment}
                    onChange={(e) => setLetterAttachment(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Perihal</label>
                  <input
                    type="text"
                    value={letterSubject}
                    onChange={(e) => setLetterSubject(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Kepada Yth. / Tujuan</label>
                <textarea
                  rows={2}
                  value={letterRecipient}
                  onChange={(e) => setLetterRecipient(e.target.value)}
                  className="w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 py-1.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Paragraf Pembuka &amp; Maksud Surat</label>
                <textarea
                  rows={3}
                  value={letterBody1}
                  onChange={(e) => setLetterBody1(e.target.value)}
                  className="w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 py-1.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">Paragraf Penutup</label>
                <textarea
                  rows={2}
                  value={letterBody2}
                  onChange={(e) => setLetterBody2(e.target.value)}
                  className="w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 py-1.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                />
              </div>
            </div>
          )}

          {(mode === 'signature' || mode === 'surat') && (
            <>
              {mode === 'surat' && (
                <div className="border-t border-[var(--ide-border)] pt-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--ide-accent)]">
                  Kolom Tanda Tangan
                </div>
              )}
              {/* Signature Method Selector */}
              <div className="grid grid-cols-2 gap-1 rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] p-1">
                <button
                  type="button"
                  data-testid="sig-tab-draw"
                  onClick={() => setSigMethod('draw')}
                  className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-[11.5px] font-medium transition ${
                    sigMethod === 'draw'
                      ? 'bg-[var(--ide-accent)] text-white'
                      : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                  }`}
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>Tanda Tangan Digital (Coret-coret)</span>
                </button>
                <button
                  type="button"
                  data-testid="sig-tab-upload"
                  onClick={() => setSigMethod('upload')}
                  className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-[11.5px] font-medium transition ${
                    sigMethod === 'upload'
                      ? 'bg-[var(--ide-accent)] text-white'
                      : 'text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Gambar TTD</span>
                </button>
              </div>

              {sigMethod === 'draw' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[var(--ide-text-muted)]">
                    <div className="flex items-center gap-2">
                      <span>Warna tinta:</span>
                      {(
                        [
                          { color: '#0F172A' as const, label: 'Hitam' },
                          { color: '#1E3A8A' as const, label: 'Biru' },
                        ]
                      ).map((c) => (
                        <button
                          key={c.color}
                          type="button"
                          onClick={() => setPenColor(c.color)}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] ${
                            penColor === c.color
                              ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-text)]'
                              : 'border-[var(--ide-border)]'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          {c.label}
                        </button>
                      ))}
                      <select
                        aria-label="Ketebalan pena"
                        value={penWidth}
                        onChange={(e) => setPenWidth(Number(e.target.value))}
                        className="rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-1.5 py-0.5 text-[10.5px] text-[var(--ide-text)]"
                      >
                        <option value={1.8}>Tipis</option>
                        <option value={2.6}>Sedang</option>
                        <option value={4.2}>Tebal</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      data-testid="signature-clear-btn"
                      onClick={handleClearCanvas}
                      className="inline-flex items-center gap-1 rounded border border-[var(--ide-border)] px-2 py-0.5 text-[10.5px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
                    >
                      <Eraser className="h-3 w-3" />
                      <span>Bersihkan</span>
                    </button>
                  </div>

                  <div className="relative overflow-hidden rounded-md border border-[var(--ide-border-strong)] bg-white">
                    {!hasStrokes && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                        Coret-coret tanda tangan Anda dengan mouse / sentuhan di sini…
                      </div>
                    )}
                    <canvas
                      ref={canvasRef}
                      data-testid="signature-draw-canvas"
                      width={460}
                      height={150}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="block h-[150px] w-full touch-none cursor-crosshair"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[var(--ide-border-strong)] bg-[var(--ide-bg-input)] p-4">
                  {sigUploadDataUrl ? (
                    <img
                      src={sigUploadDataUrl}
                      alt="Preview Tanda Tangan"
                      className="max-h-24 rounded bg-white p-2 object-contain"
                    />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-[var(--ide-text-muted)]" />
                  )}
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[var(--ide-accent)] px-3 py-1.5 text-[11px] font-semibold text-white hover:brightness-110">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Pilih Gambar Tanda Tangan</span>
                      <input
                        type="file"
                        accept="image/*"
                        data-testid="signature-upload-input"
                        onChange={handleUploadSignature}
                        className="hidden"
                      />
                    </label>
                    {sigUploadDataUrl && (
                      <button
                        type="button"
                        onClick={() => setSigUploadDataUrl('')}
                        className="rounded border border-[var(--ide-border)] px-2.5 py-1.5 text-[11px] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                    Kota & Tanggal
                  </label>
                  <input
                    type="text"
                    value={sigCityDate}
                    onChange={(e) => setSigCityDate(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                    Jabatan / Keterangan
                  </label>
                  <input
                    type="text"
                    value={sigRole}
                    onChange={(e) => setSigRole(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                    Nama Penandatangan
                  </label>
                  <input
                    type="text"
                    value={sigName}
                    onChange={(e) => setSigName(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                    NIP / Jabatan ID (Opsional)
                  </label>
                  <input
                    type="text"
                    value={sigIdNumber}
                    onChange={(e) => setSigIdNumber(e.target.value)}
                    className="h-8 w-full rounded border border-[var(--ide-border)] bg-[var(--ide-bg-input)] px-2.5 text-[var(--ide-text)] outline-none focus:border-[var(--ide-accent)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-[var(--ide-text-secondary)]">
                  Posisi Blok Tanda Tangan
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['right', 'center', 'left'] as const).map((al) => (
                    <button
                      key={al}
                      type="button"
                      onClick={() => setSigAlign(al)}
                      className={`rounded border py-1.5 text-[11px] font-medium capitalize transition ${
                        sigAlign === al
                          ? 'border-[var(--ide-accent)] bg-[var(--ide-bg-active)] text-[var(--ide-accent)]'
                          : 'border-[var(--ide-border)] text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]'
                      }`}
                    >
                      {al === 'right' ? 'Kanan' : al === 'center' ? 'Tengah' : 'Kiri'}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--ide-border)] bg-[var(--ide-bg-shell)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[var(--ide-border)] px-3 py-1.5 text-xs text-[var(--ide-text-secondary)] hover:bg-[var(--ide-bg-hover)]"
          >
            Batal
          </button>

          {mode === 'kop' ? (
            <button
              type="button"
              data-testid="kop-apply-btn"
              onClick={() => {
                onApplyNodes(buildKopHeaderOnlyNodes(), 'top');
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Sisipkan Kop Surat</span>
            </button>
          ) : mode === 'surat' ? (
            <button
              type="button"
              data-testid="surat-apply-btn"
              onClick={() => {
                onApplyNodes(buildFullSuratOnePageNodes(), 'replace');
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Sisipkan Surat 1 Lembar</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="signature-apply-btn"
              onClick={() => {
                onApplyNodes(buildSignatureNodes(), 'cursor');
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--ide-accent)] px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Sisipkan Tanda Tangan</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
