import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { FileText, Printer, ShieldCheck, X } from 'lucide-react';

export interface B2bInvoicePayment {
  id: string;
  studentEmail: string;
  studentName: string;
  programCode: string;
  programName: string;
  className?: string;
  institutionName?: string;
  studentCount?: number;
  amount: number;
  currency: string;
  paymentMethod: string;
  paymentProofNote?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface B2bBankAccount {
  name: string;
  accountNumber?: string;
  accountHolder?: string;
  instructions?: string;
}

interface B2bInvoiceModalProps {
  payment: B2bInvoicePayment | null;
  bankAccount?: B2bBankAccount | null;
  onClose: () => void;
}

function formatMoney(amount: number, currency = 'IDR'): string {
  if (!Number.isFinite(amount) || amount <= 0) return currency === 'USD' ? '$0' : 'Rp 0';
  if (currency === 'USD') return `$${Math.round(amount).toLocaleString('en-US')}`;
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function terbilangCore(n: number): string {
  if (n < 12) return SATUAN[n] || '';
  if (n < 20) return `${terbilangCore(n - 10)} Belas`;
  if (n < 100) {
    const puluh = Math.floor(n / 10);
    const sisa = n % 10;
    return `${SATUAN[puluh]} Puluh${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 200) {
    const sisa = n - 100;
    return `Seratus${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1000) {
    const ratus = Math.floor(n / 100);
    const sisa = n % 100;
    return `${SATUAN[ratus]} Ratus${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 2000) {
    const sisa = n - 1000;
    return `Seribu${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000) {
    const ribu = Math.floor(n / 1000);
    const sisa = n % 1000;
    return `${terbilangCore(ribu)} Ribu${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const juta = Math.floor(n / 1_000_000);
    const sisa = n % 1_000_000;
    return `${terbilangCore(juta)} Juta${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000_000_000) {
    const miliar = Math.floor(n / 1_000_000_000);
    const sisa = n % 1_000_000_000;
    return `${terbilangCore(miliar)} Miliar${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  return n.toLocaleString('id-ID');
}

function terbilangCurrency(amount: number, currency = 'IDR'): string {
  const rounded = Math.max(0, Math.round(Number(amount) || 0));
  const unit = currency === 'USD' ? 'Dolar AS' : 'Rupiah';
  if (rounded === 0) return `Nol ${unit}`;
  return `${terbilangCore(rounded).replace(/\s+/g, ' ').trim()} ${unit}`;
}

function formatOfficialVerifier(raw?: string | null): string {
  const clean = String(raw || '').trim();
  if (!clean || /^(super\s*admin(istrator)?|admin(istrator)?|system|root)$/i.test(clean)) {
    return 'Divisi Keuangan & Billing ELINGWAY';
  }
  return `${clean} (Finance Verification)`;
}

export const B2bInvoiceModal: React.FC<B2bInvoiceModalProps> = ({
  payment,
  bankAccount,
  onClose,
}) => {
  const [poNumber, setPoNumber] = useState('');
  const [includePpn, setIncludePpn] = useState(false);
  const [includeMeteraiBox, setIncludeMeteraiBox] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const doc = useMemo(() => {
    if (!payment) return null;
    const rawDate = payment.status === 'Approved' && payment.reviewedAt ? payment.reviewedAt : payment.createdAt;
    const dateObj = rawDate ? new Date(rawDate) : new Date();
    const validDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;
    const year = validDate.getFullYear();
    const monthRoman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][
      validDate.getMonth()
    ];
    const issuedDate = validDate.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const dueObj = new Date(validDate.getTime() + 14 * 86400_000);
    const dueDate = dueObj.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const numericId = String(payment.id).replace(/\D/g, '') || '1';
    const progCode = (payment.programCode || 'PRG')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 8);
    const isPaid = payment.status === 'Approved';
    const isVoid = payment.status === 'Rejected';
    const prefix = isPaid ? 'KWT' : 'INV';
    const docNumber = `${prefix}/${numericId.padStart(4, '0')}/ELW-${progCode}/${monthRoman}/${year}`;

    const qty = Math.max(1, Number(payment.studentCount || 1));
    const subtotal = Math.max(0, Number(payment.amount || 0));
    const unitPrice = Math.round(subtotal / qty);
    const ppnAmount = includePpn ? Math.round(subtotal * 0.11) : 0;
    const grandTotal = subtotal + ppnAmount;
    const terbilang = terbilangCurrency(grandTotal, payment.currency);

    const verifiedByLabel = formatOfficialVerifier(payment.reviewedBy);

    return {
      docNumber,
      issuedDate,
      dueDate,
      qty,
      subtotal,
      unitPrice,
      ppnAmount,
      grandTotal,
      terbilang,
      isPaid,
      isVoid,
      verifiedByLabel,
      titleId: isPaid ? 'KWITANSI PEMBAYARAN RESMI' : 'INVOICE TAGIHAN RESMI',
      titleEn: isPaid ? 'OFFICIAL PAYMENT RECEIPT' : 'PROFORMA BILLING INVOICE',
      stampText: isPaid ? 'LUNAS / PAID' : isVoid ? 'BATAL / VOID' : 'BELUM LUNAS',
      showMeterai: includeMeteraiBox && (grandTotal >= 5_000_000 || isPaid),
    };
  }, [payment, includePpn, includeMeteraiBox]);

  useEffect(() => {
    if (!payment || !doc) {
      setQrDataUrl('');
      return;
    }
    const payload = [
      `DOC:${doc.docNumber}`,
      `STATUS:${doc.stampText}`,
      `CLIENT:${payment.institutionName || 'Partner Institution'}`,
      `PROGRAM:${payment.programCode} (${doc.qty} seats)`,
      `TOTAL:${formatMoney(doc.grandTotal, payment.currency)}`,
      `DATE:${doc.issuedDate}`,
    ].join(' | ');

    let cancelled = false;
    QRCode.toDataURL(payload, {
      width: 140,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [payment, doc]);

  if (!payment || !doc) return null;

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=940,height=1100');
    if (!win) {
      window.print();
      return;
    }

    const stampColor = doc.isPaid ? '#047857' : doc.isVoid ? '#be123c' : '#b45309';

    const bankHtml = bankAccount
      ? `<div class="bank-box">
          <div class="box-title">${doc.isPaid ? 'Metode Pembayaran Diterima' : 'Instruksi Transfer Rekening Resmi'}</div>
          <p class="bank-name">${escapeHtml(bankAccount.name)}</p>
          ${bankAccount.accountNumber ? `<p class="acc-no">No. Rekening: <strong>${escapeHtml(bankAccount.accountNumber)}</strong></p>` : ''}
          ${bankAccount.accountHolder ? `<p>Atas Nama: <strong>${escapeHtml(bankAccount.accountHolder)}</strong></p>` : ''}
          ${bankAccount.instructions ? `<p class="muted">${escapeHtml(bankAccount.instructions)}</p>` : ''}
        </div>`
      : `<div class="bank-box">
          <div class="box-title">Metode Pembayaran</div>
          <p class="bank-name">${escapeHtml(payment.paymentMethod || 'Transfer Bank')}</p>
          ${payment.paymentProofNote ? `<p class="muted">Ref: ${escapeHtml(payment.paymentProofNote)}</p>` : ''}
        </div>`;

    win.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(doc.docNumber)} — ELINGWAY</title>
  <style>
    @page { size: A4; margin: 15mm 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: #0f172a;
      background: #fff;
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
      font-size: 11.5px;
      line-height: 1.5;
    }
    .sheet {
      border: 1.5px solid #cbd5e1;
      padding: 22px 26px;
      position: relative;
      background: #fff;
    }
    .letterhead {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 14px;
      border-bottom: 3px solid #0f172a;
      position: relative;
    }
    .letterhead::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -6px;
      height: 1.5px;
      background: #c89b3c;
    }
    .brand { display: flex; align-items: center; gap: 13px; }
    .brand img { height: 46px; width: auto; }
    .brand-name { font-size: 17px; font-weight: 900; letter-spacing: 0.06em; color: #0f172a; margin: 0; }
    .brand-sub { font-size: 10.5px; color: #475569; margin: 2px 0 0; }
    .brand-contact { font-size: 9.5px; color: #64748b; margin: 2px 0 0; }
    .doc-badge { text-align: right; }
    .doc-title-id { font-size: 14.5px; font-weight: 900; letter-spacing: 0.05em; color: #0f172a; margin: 0; }
    .doc-title-en { font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; color: #64748b; margin: 1px 0 5px; }
    .doc-no { display: inline-block; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 3px 9px; font-family: 'Courier New', monospace; font-size: 11px; font-weight: 700; color: #0f172a; }

    .receipt-meta {
      margin-top: 22px;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      overflow: hidden;
    }
    .meta-row {
      display: grid;
      grid-template-columns: 185px 14px 1fr;
      padding: 8px 14px;
      border-bottom: 1px solid #f1f5f9;
      align-items: baseline;
    }
    .meta-row:last-child { border-bottom: none; }
    .meta-label { font-size: 10.5px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.04em; }
    .meta-colon { font-weight: 700; color: #94a3b8; }
    .meta-val { font-size: 12px; color: #0f172a; font-weight: 600; }
    .terbilang-box {
      background: #f8fafc;
      border: 1px dashed #94a3b8;
      padding: 7px 12px;
      font-family: Georgia, 'Times New Roman', serif;
      font-style: italic;
      font-size: 12.5px;
      font-weight: 700;
      color: #0f172a;
      border-radius: 4px;
    }

    table.items { width: 100%; border-collapse: collapse; margin-top: 18px; }
    table.items th {
      background: #0f172a;
      color: #fff;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 8px 10px;
      text-align: left;
    }
    table.items th.num, table.items td.num { text-align: right; }
    table.items td {
      padding: 10px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }

    .summary-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      margin-top: 16px;
    }
    .bank-box {
      flex: 1;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 11px 13px;
    }
    .box-title { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin-bottom: 5px; }
    .bank-name { font-weight: 800; color: #0f172a; margin: 0 0 2px; }
    .bank-box p { margin: 2px 0; }
    .acc-no { font-family: 'Courier New', monospace; font-size: 12px; }
    .muted { color: #64748b; font-size: 10.5px; }

    .totals { width: 280px; }
    .tot-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 11.5px; color: #334155; }
    .tot-grand {
      margin-top: 6px;
      padding: 9px 12px;
      background: #0f172a;
      color: #fff;
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13.5px;
      font-weight: 900;
    }

    .sign-area {
      display: grid;
      grid-template-columns: 1fr 140px 210px;
      gap: 16px;
      align-items: end;
      margin-top: 26px;
      padding-top: 14px;
      border-top: 1px solid #e2e8f0;
    }
    .qr-verify { display: flex; align-items: center; gap: 10px; }
    .qr-verify img { width: 76px; height: 76px; border: 1px solid #cbd5e1; padding: 3px; border-radius: 6px; }
    .qr-text { font-size: 9.5px; color: #475569; line-height: 1.4; }
    .qr-text strong { color: #0f172a; display: block; font-size: 10px; margin-bottom: 2px; }

    .stamp-wrap { text-align: center; }
    .official-stamp {
      display: inline-block;
      border: 2.5px double ${stampColor};
      color: ${stampColor};
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 900;
      letter-spacing: 0.1em;
      transform: rotate(-8deg);
      opacity: 0.9;
    }

    .signature-block { text-align: center; }
    .sign-date { font-size: 10.5px; color: #475569; margin-bottom: 6px; }
    .meterai-space {
      height: 54px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 4px 0;
    }
    .meterai-box {
      border: 1px dashed #94a3b8;
      color: #94a3b8;
      font-size: 8.5px;
      padding: 8px 12px;
      border-radius: 4px;
      line-height: 1.25;
    }
    .sign-line { border-bottom: 1px solid #0f172a; margin: 4px 12px 5px; }
    .sign-name { font-weight: 800; font-size: 11.5px; color: #0f172a; }
    .sign-role { font-size: 10px; color: #64748b; }

    .footnote {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      font-size: 9.5px;
      color: #64748b;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="letterhead">
      <div class="brand">
        <img src="${window.location.origin}/image/brand/logo-icon.png" alt="ELINGWAY" />
        <div>
          <p class="brand-name">ELINGWAY</p>
          <p class="brand-sub">AI-Powered Digital English Village · Institutional B2B Consortium</p>
          <p class="brand-contact">billing@elingway.id · www.elingway.id · Divisi Keuangan &amp; Administrasi</p>
        </div>
      </div>
      <div class="doc-badge">
        <p class="doc-title-id">${escapeHtml(doc.titleId)}</p>
        <p class="doc-title-en">${escapeHtml(doc.titleEn)}</p>
        <span class="doc-no">No. ${escapeHtml(doc.docNumber)}</span>
      </div>
    </div>

    <div class="receipt-meta">
      <div class="meta-row">
        <span class="meta-label">${doc.isPaid ? 'Telah Terima Dari' : 'Ditagihkan Kepada'}</span>
        <span class="meta-colon">:</span>
        <span class="meta-val">
          <strong>${escapeHtml(payment.institutionName || 'Partner Institution')}</strong>
          <span class="muted"> — ${escapeHtml(payment.studentEmail)}</span>
        </span>
      </div>
      ${
        poNumber.trim()
          ? `<div class="meta-row">
              <span class="meta-label">Nomor PO / Referensi</span>
              <span class="meta-colon">:</span>
              <span class="meta-val">${escapeHtml(poNumber.trim())}</span>
            </div>`
          : ''
      }
      <div class="meta-row">
        <span class="meta-label">Uang Sejumlah</span>
        <span class="meta-colon">:</span>
        <div class="terbilang-box"># ${escapeHtml(doc.terbilang)} #</div>
      </div>
      <div class="meta-row">
        <span class="meta-label">Untuk Pembayaran</span>
        <span class="meta-colon">:</span>
        <span class="meta-val">
          Program ${escapeHtml(payment.programName)} (${escapeHtml(payment.programCode)}) — Batch ${escapeHtml(payment.className || payment.studentName)} (${doc.qty} Peserta)
        </span>
      </div>
      <div class="meta-row">
        <span class="meta-label">${doc.isPaid ? 'Tanggal Pelunasan' : 'Tanggal / Jatuh Tempo'}</span>
        <span class="meta-colon">:</span>
        <span class="meta-val">${
          doc.isPaid
            ? `${escapeHtml(doc.issuedDate)} · Diverifikasi oleh ${escapeHtml(doc.verifiedByLabel)}`
            : `${escapeHtml(doc.issuedDate)} (Jatuh tempo: ${escapeHtml(doc.dueDate)})`
        }</span>
      </div>
    </div>

    <table class="items">
      <thead>
        <tr>
          <th style="width:48%">Rincian Layanan / Program</th>
          <th class="num" style="width:12%">Qty</th>
          <th class="num" style="width:20%">Harga Satuan</th>
          <th class="num" style="width:20%">Jumlah</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>${escapeHtml(payment.programName)} (${escapeHtml(payment.programCode)})</strong><br />
            <span class="muted">Lisensi Akses LearnSpace, Meet Eling AI, SMF Monitoring &amp; Sertifikat QR — Batch ${escapeHtml(payment.className || payment.studentName)}</span>
          </td>
          <td class="num">${doc.qty} Seats</td>
          <td class="num">${escapeHtml(formatMoney(doc.unitPrice, payment.currency))}</td>
          <td class="num"><strong>${escapeHtml(formatMoney(doc.subtotal, payment.currency))}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="summary-bar">
      ${bankHtml}
      <div class="totals">
        <div class="tot-row">
          <span>Subtotal</span>
          <span>${escapeHtml(formatMoney(doc.subtotal, payment.currency))}</span>
        </div>
        ${
          includePpn
            ? `<div class="tot-row">
                <span>PPN / VAT (11%)</span>
                <span>${escapeHtml(formatMoney(doc.ppnAmount, payment.currency))}</span>
              </div>`
            : ''
        }
        <div class="tot-grand">
          <span>${doc.isPaid ? 'TOTAL DITERIMA' : 'TOTAL TAGIHAN'}</span>
          <span>${escapeHtml(formatMoney(doc.grandTotal, payment.currency))}</span>
        </div>
      </div>
    </div>

    <div class="sign-area">
      <div class="qr-verify">
        ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR Verifikasi Dokumen" />` : ''}
        <div class="qr-text">
          <strong>Verifikasi Dokumen Keuangan</strong>
          Pindai QR untuk mencocokkan nomor dokumen, nominal, dan status pelunasan resmi ELINGWAY.
        </div>
      </div>

      <div class="stamp-wrap">
        <div class="official-stamp">${escapeHtml(doc.stampText)}</div>
      </div>

      <div class="signature-block">
        <div class="sign-date">Diterbitkan, ${escapeHtml(doc.issuedDate)}</div>
        <div class="meterai-space">
          ${
            doc.showMeterai
              ? `<div class="meterai-box">e-Meterai / Meterai<br/>Rp 10.000</div>`
              : ''
          }
        </div>
        <div class="sign-line"></div>
        <div class="sign-name">Finance &amp; Billing Director</div>
        <div class="sign-role">ELINGWAY Digital English Village</div>
      </div>
    </div>

    <div class="footnote">
      Kwitansi/Invoice ini diterbitkan secara resmi oleh sistem ELINGWAY Enterprise Billing. Harap simpan sebagai bukti administrasi &amp; keuangan yang sah.
    </div>
  </div>

  <script>
    window.onload = function() { setTimeout(function() { window.print(); }, 280); };
  </script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Official B2B Receipt and Invoice Preview"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Action Bar */}
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0F172A] text-amber-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">{doc.titleId}</h3>
              <p className="text-[11px] font-mono text-slate-500">No. {doc.docNumber}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Simpan PDF (A4)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:bg-slate-200/70 cursor-pointer"
              aria-label="Close receipt modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Finance Options Bar */}
        <div className="px-5 py-2.5 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <label htmlFor="b2b-po-input" className="font-bold text-slate-600 shrink-0">
              No. PO / SPJ:
            </label>
            <input
              id="b2b-po-input"
              type="text"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              placeholder="Opsional, misal: PO/USH/2026/088"
              className="flex-1 max-w-[240px] px-2.5 py-1 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includePpn}
                onChange={(e) => setIncludePpn(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>PPN 11%</span>
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeMeteraiBox}
                onChange={(e) => setIncludeMeteraiBox(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Kolom Meterai</span>
            </label>
          </div>
        </div>

        {/* Official Document Sheet Preview */}
        <div className="p-5 sm:p-7 overflow-y-auto bg-slate-100/80">
          <div className="bg-white border border-slate-300 rounded-xl shadow-xs p-5 sm:p-7 space-y-5">
            {/* Official Letterhead with Navy + Gold Double Line */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-[3px] border-[#0F172A] relative">
              <div className="flex items-center gap-3">
                <img
                  src="/image/brand/logo-icon.png"
                  alt="ELINGWAY"
                  className="h-11 w-auto object-contain"
                />
                <div>
                  <p className="text-base font-black tracking-widest text-[#0F172A]">ELINGWAY</p>
                  <p className="text-[11px] font-semibold text-slate-600">
                    AI-Powered Digital English Village · Institutional B2B Consortium
                  </p>
                  <p className="text-[10px] text-slate-400">
                    billing@elingway.id · www.elingway.id · Divisi Keuangan &amp; Administrasi
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-black tracking-wide text-[#0F172A]">{doc.titleId}</p>
                <p className="text-[9.5px] font-bold tracking-[0.16em] text-slate-400 uppercase">
                  {doc.titleEn}
                </p>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[10.5px] font-bold text-slate-800">
                  No. {doc.docNumber}
                </span>
              </div>
              <div className="absolute left-0 right-0 -bottom-[6px] h-[1.5px] bg-[#C89B3C]" />
            </div>

            {/* Indonesian Formal Receipt Fields (Telah Terima Dari + Terbilang) */}
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs mt-2">
              <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] gap-1 px-4 py-2.5">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  {doc.isPaid ? 'Telah Terima Dari' : 'Ditagihkan Kepada'}
                </span>
                <div className="font-bold text-slate-900">
                  {payment.institutionName || 'Partner Institution'}{' '}
                  <span className="font-normal text-slate-500">({payment.studentEmail})</span>
                </div>
              </div>

              {poNumber.trim() && (
                <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] gap-1 px-4 py-2.5">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    Nomor PO / SPJ
                  </span>
                  <span className="font-bold text-slate-800">{poNumber.trim()}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] gap-1.5 px-4 py-3 items-center">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  Uang Sejumlah
                </span>
                <div className="px-3.5 py-2 rounded-lg bg-slate-50 border border-dashed border-slate-400 font-serif italic font-bold text-[13px] text-[#0F172A]">
                  # {doc.terbilang} #
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] gap-1 px-4 py-2.5">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  Untuk Pembayaran
                </span>
                <span className="font-semibold text-slate-800">
                  Program {payment.programName} ({payment.programCode}) — Batch{' '}
                  {payment.className || payment.studentName} ({doc.qty} Peserta)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[165px_1fr] gap-1 px-4 py-2.5">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  {doc.isPaid ? 'Tanggal Pelunasan' : 'Tanggal / Jatuh Tempo'}
                </span>
                <span className="font-semibold text-slate-800">
                  {doc.isPaid
                    ? `${doc.issuedDate} · Diverifikasi oleh ${doc.verifiedByLabel}`
                    : `${doc.issuedDate} (Jatuh tempo: ${doc.dueDate})`}
                </span>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#0F172A] text-white text-[10px] uppercase tracking-wider">
                    <th className="py-2.5 px-3 text-left">Rincian Layanan / Program</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Harga Satuan</th>
                    <th className="py-2.5 px-3 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900">
                        {payment.programName} ({payment.programCode})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Lisensi Akses LearnSpace, Meet Eling AI, SMF Monitoring &amp; Sertifikat QR — Batch{' '}
                        {payment.className || payment.studentName}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                      {doc.qty} Seats
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                      {formatMoney(doc.unitPrice, payment.currency)}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatMoney(doc.subtotal, payment.currency)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Bank Details + Total Box */}
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
              <div className="flex-1 w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  {doc.isPaid ? 'Metode Pembayaran Diterima' : 'Rekening Transfer Resmi'}
                </p>
                <p className="font-extrabold text-slate-900">
                  {bankAccount?.name || payment.paymentMethod || 'Transfer Bank'}
                </p>
                {bankAccount?.accountNumber && (
                  <p className="font-mono font-bold text-slate-800">{bankAccount.accountNumber}</p>
                )}
                {bankAccount?.accountHolder && (
                  <p className="text-slate-600">a.n. {bankAccount.accountHolder}</p>
                )}
                {bankAccount?.instructions && (
                  <p className="text-[11px] text-slate-500">{bankAccount.instructions}</p>
                )}
              </div>

              <div className="w-full sm:w-72 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600 px-1">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-semibold">
                    {formatMoney(doc.subtotal, payment.currency)}
                  </span>
                </div>
                {includePpn && (
                  <div className="flex justify-between text-slate-600 px-1">
                    <span>PPN / VAT (11%)</span>
                    <span className="tabular-nums font-semibold">
                      {formatMoney(doc.ppnAmount, payment.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center px-3.5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-black">
                  <span>{doc.isPaid ? 'TOTAL DITERIMA' : 'TOTAL TAGIHAN'}</span>
                  <span className="tabular-nums">{formatMoney(doc.grandTotal, payment.currency)}</span>
                </div>
              </div>
            </div>

            {/* Footer: QR Verification + Official Stamp + Signature/Meterai */}
            <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-[1.2fr_0.7fr_1fr] gap-4 items-end">
              <div className="flex items-center gap-3">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt="QR Verifikasi Dokumen"
                    className="w-16 h-16 rounded-lg border border-slate-300 p-1 shrink-0"
                  />
                )}
                <div className="text-[10.5px] text-slate-500 leading-snug">
                  <p className="font-extrabold text-slate-800 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verifikasi Keuangan</span>
                  </p>
                  <p className="mt-0.5">
                    Pindai QR untuk mencocokkan nomor dokumen, nominal, dan status pelunasan resmi.
                  </p>
                </div>
              </div>

              <div className="flex justify-center py-2">
                <span
                  className={`inline-block px-3 py-1.5 rounded-md border-[2.5px] border-double text-[11px] font-black tracking-widest -rotate-6 ${
                    doc.isPaid
                      ? 'border-emerald-700 text-emerald-700 bg-emerald-50/40'
                      : doc.isVoid
                        ? 'border-rose-700 text-rose-700 bg-rose-50/40'
                        : 'border-amber-700 text-amber-700 bg-amber-50/40'
                  }`}
                >
                  {doc.stampText}
                </span>
              </div>

              <div className="text-center text-xs">
                <p className="text-[10.5px] text-slate-500">Diterbitkan, {doc.issuedDate}</p>
                <div className="h-14 flex items-center justify-center my-1">
                  {doc.showMeterai && (
                    <span className="px-3 py-1.5 rounded border border-dashed border-slate-400 text-[9px] font-semibold text-slate-400 leading-tight">
                      e-Meterai / Meterai
                      <br />
                      Rp 10.000
                    </span>
                  )}
                </div>
                <div className="border-b border-slate-900 mx-4 mb-1" />
                <p className="font-extrabold text-slate-900">Finance &amp; Billing Director</p>
                <p className="text-[10px] text-slate-500">ELINGWAY Digital English Village</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
