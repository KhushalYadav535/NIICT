import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  NIICT_LOGO_DATA_URI,
  NIICT_SEAL_DATA_URI,
  NIICT_AUTH_SIGNATURE_DATA_URI
} from './logoBase64';

const escapeHtml = (val) => {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

export const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
};

export const numberToIndianWords = (num) => {
  const n = Math.round(Math.max(0, Number(num) || 0));
  if (n === 0) return 'Zero Rupees Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x) => {
    if (x < 20) return ones[x];
    const t = Math.floor(x / 10);
    const o = x % 10;
    return tens[t] + (o ? ' ' + ones[o] : '');
  };

  const threeDigits = (x) => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    let res = '';
    if (h) res += ones[h] + ' Hundred';
    if (rem) res += (res ? ' ' : '') + twoDigits(rem);
    return res;
  };

  let remainder = n;
  const crore = Math.floor(remainder / 10000000);
  remainder %= 10000000;
  const lakh = Math.floor(remainder / 100000);
  remainder %= 100000;
  const thousand = Math.floor(remainder / 1000);
  remainder %= 1000;

  const parts = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (remainder) parts.push(threeDigits(remainder));

  return `Rupees ${parts.join(' ')} Only`;
};

const formatDateTime = (d) => {
  if (!d) return 'N/A';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return 'N/A';
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatShortDate = (d) => {
  if (!d) return 'N/A';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return 'N/A';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const getItemPeriodLabel = (it) => {
  if (it.monthLabel) return it.monthLabel;
  if (it.category === 'admission') return 'Admission';
  if (it.category === 'book') return 'Book / Study Kit';
  if (it.category === 'monthly') return 'Monthly';
  if (it.category === 'exam') return 'Exam Fee';
  if (it.category === 'lab') return 'Lab / Practical';
  if (it.category === 'certificate') return 'Certificate';
  return 'Custom / Other';
};

const buildReceiptCardHtml = (receipt = {}, studentFee = null) => {
  const isCancelled = receipt.status === 'cancelled';
  const receiptNo = escapeHtml(receipt.receiptNumber || 'NIICT-RCP-NEW');
  const studentName = escapeHtml((receipt.studentName || studentFee?.studentName || 'STUDENT').toUpperCase());
  const fatherName = escapeHtml((receipt.fatherName || studentFee?.fatherName || 'N/A').toUpperCase());
  const rollNumber = escapeHtml(receipt.rollNumber || studentFee?.rollNumber || 'N/A');
  const phone = escapeHtml(receipt.phone || studentFee?.phone || 'N/A');
  const courseName = escapeHtml(receipt.courseName || studentFee?.courseName || 'Computer Course');
  const session = escapeHtml(receipt.session || studentFee?.session || '2026-2027');
  const batchTiming = escapeHtml(studentFee?.batchTiming || 'Regular Batch');
  const paymentDate = formatDateTime(receipt.paymentDate || receipt.createdAt);
  const admDate = formatShortDate(studentFee?.admissionDate);
  const paymentMode = escapeHtml(receipt.paymentMode || 'Cash');
  const txnRef = escapeHtml(receipt.transactionRef || 'Counter Desk');
  const collectedBy = escapeHtml(receipt.collectedBy || 'Admin Office');
  const remarks = escapeHtml(receipt.remarks || '—');

  const items = Array.isArray(receipt.items) ? receipt.items : [];
  const subtotal = Number(receipt.subtotal) || 0;
  const discount = Number(receipt.discount) || 0;
  const totalAmount = Number(receipt.totalAmount) || 0;
  const amountWords = numberToIndianWords(totalAmount);

  const isCompactItems = items.length > 3;

  const qrPayload = JSON.stringify({
    receiptNo: receipt.receiptNumber,
    rollNo: receipt.rollNumber,
    student: receipt.studentName,
    father: receipt.fatherName,
    course: receipt.courseName,
    paid: totalAmount,
    mode: receipt.paymentMode,
    collectedBy: receipt.collectedBy || 'Admin Office',
    status: receipt.status || 'active',
    date: paymentDate
  });
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(qrPayload)}&margin=1`;

  return `
    <div class="border-frame ${isCancelled ? 'is-cancelled' : ''}">
      <div class="watermark ${isCancelled ? 'wm-cancelled' : ''}">
        ${isCancelled ? 'CANCELLED RECEIPT' : 'NIICT COMPUTER INSTITUTE'}
      </div>

      <div class="content">
        <!-- Header -->
        <table class="header-table">
          <tr>
            <td class="logo-cell">
              <img src="${NIICT_LOGO_DATA_URI}" alt="NIICT Logo" />
            </td>
            <td class="title-cell">
              <div class="hindi-name">NIICT सूचना प्रौद्योगिकी एवं कम्प्यूटर प्रबंधन संस्थान</div>
              <div class="inst-name">NIICT Institute of Information &amp; Computer Technology</div>
              <div class="inst-sub">Regd. Ministry of Corporate Affairs Govt. of India &bull; An ISO 9001:2015 Certified Organization</div>
              <div class="inst-contact">Janghai Station Road, Jaunpur (U.P.) - 222201 &bull; Helpline: +91 81828 38680 &bull; www.niict.in</div>
            </td>
            <td class="qr-cell">
              <div class="qr-box">
                <img src="${qrUrl}" alt="Receipt QR" />
              </div>
            </td>
          </tr>
        </table>

        <!-- Ribbon -->
        <div class="ribbon ${isCancelled ? 'ribbon-cancelled' : ''}">
          <span class="ribbon-meta">Receipt No: <strong>${receiptNo}</strong></span>
          <span class="ribbon-title">OFFICIAL FEE RECEIPT / शुल्क रसीद</span>
          <span class="status-badge ${isCancelled ? 'badge-cancelled' : ''}">${isCancelled ? 'CANCELLED / VOID' : 'PAID & VERIFIED'}</span>
        </div>

        <!-- Receipt Meta Bar -->
        <div class="info-bar">
          <span><strong>Paid Date:</strong> ${escapeHtml(paymentDate)}</span>
          <span><strong>Session:</strong> ${session}</span>
          <span><strong>Roll No:</strong> <strong style="color:#1e40af;">${rollNumber}</strong></span>
        </div>

        ${isCancelled ? `
          <div class="cancel-note">
            CANCELLED ON ${escapeHtml(formatDateTime(receipt.cancelledAt))}. Reason: ${escapeHtml(receipt.cancelReason || 'Cancelled by Admin')}
          </div>
        ` : ''}

        <!-- Student Details -->
        <table class="student-table">
          <tr>
            <td class="lbl">Student Name</td>
            <td class="val" style="font-weight:800; color:#1e3a8a;">${studentName}</td>
            <td class="lbl">Father&apos;s Name</td>
            <td class="val">${fatherName}</td>
          </tr>
          <tr>
            <td class="lbl">Course</td>
            <td class="val" style="font-weight:800;">${courseName}</td>
            <td class="lbl">Mobile No.</td>
            <td class="val">${phone}</td>
          </tr>
          <tr>
            <td class="lbl">Batch Timing</td>
            <td class="val">${batchTiming}</td>
            <td class="lbl">Adm. Date</td>
            <td class="val">${escapeHtml(admDate)}</td>
          </tr>
        </table>

        <!-- Fee Items -->
        <table class="items-table ${isCompactItems ? 'items-compact' : ''}">
          <thead>
            <tr>
              <th style="width: 6%;">S.No.</th>
              <th style="width: 44%;">Fee Particular / विवरण</th>
              <th style="width: 22%;">Month / Fee Type</th>
              <th style="width: 13%; text-align:right;">Disc. (₹)</th>
              <th style="width: 15%; text-align:right;">Paid (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((it, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td style="font-weight:600;">${escapeHtml(it.label)}</td>
                <td><strong style="color:#1e40af;">${escapeHtml(getItemPeriodLabel(it))}</strong></td>
                <td class="num">${(Number(it.discount) || 0) > 0 ? formatINR(it.discount) : '—'}</td>
                <td class="num" style="font-weight:700;">${formatINR(it.amount)}</td>
              </tr>
            `).join('')}
            ${discount > 0 ? `
              <tr>
                <td colspan="3" class="num" style="font-weight:600; color:#475569;">Gross Total (Before Discount)</td>
                <td class="num" style="color:#b45309; font-weight:700;">-${formatINR(discount)}</td>
                <td class="num" style="color:#475569;">${formatINR(subtotal)}</td>
              </tr>
            ` : ''}
            <tr class="total-row">
              <td colspan="4" class="num">NET AMOUNT RECEIVED (कुल प्राप्त राशि)</td>
              <td class="num">${formatINR(totalAmount)}</td>
            </tr>
          </tbody>
        </table>

        <div class="words-bar">
          Amount in Words: <span style="color:#1e3a8a;">${escapeHtml(amountWords)}</span>
        </div>

        <!-- Two Column Payment Details -->
        <div class="two-col">
          <div class="col-box">
            <div class="col-head">Payment Mode &amp; Reference (भुगतान माध्यम)</div>
            <table class="mini-table">
              <tr><td>Payment Mode</td><td class="num"><strong>${paymentMode}</strong></td></tr>
              <tr><td>Ref / UTR No.</td><td class="num">${txnRef}</td></tr>
              <tr><td>Payment Date</td><td class="num"><strong>${escapeHtml(formatShortDate(receipt.paymentDate || receipt.createdAt))}</strong></td></tr>
            </table>
          </div>
          <div class="col-box">
            <div class="col-head">Collection &amp; Remarks (कलेक्शन विवरण)</div>
            <table class="mini-table">
              <tr><td>Collected By</td><td class="num"><strong style="color:#1e40af;">${collectedBy}</strong></td></tr>
              ${studentFee && items.some((i) => i.category === 'book') ? `<tr><td>Study Books / Kit</td><td class="num"><strong>${studentFee.bookFee?.booksIssued ? 'Issued ✓' : 'Pending'}</strong></td></tr>` : ''}
              <tr><td>Remarks</td><td class="num">${remarks}</td></tr>
            </table>
          </div>
        </div>

        <!-- Signatures & Footer pushed to bottom of Half-A4 slot -->
        <div class="bottom-block">
          <table class="sign-table">
            <tr>
              <td>
                <div class="sign-area"></div>
                <div class="sign-line">Student / Depositor Signature</div>
                <div class="sign-sub">Verified Fee Details</div>
              </td>
              <td>
                <div class="sign-area">
                  <img src="${NIICT_SEAL_DATA_URI}" alt="Institute Seal" style="max-height:24px; max-width:48px; object-fit:contain; opacity:0.9;" />
                </div>
                <div class="sign-line">Official Institute Seal</div>
                <div class="sign-sub">NIICT Computer Institute</div>
              </td>
              <td>
                <div class="sign-area">
                  <img src="${NIICT_AUTH_SIGNATURE_DATA_URI}" alt="Authorized Signatory" style="max-height:22px; max-width:72px; object-fit:contain;" />
                </div>
                <div class="sign-line">Authorized Signatory</div>
                <div class="sign-sub">Accounts &amp; Fee Desk</div>
              </td>
            </tr>
          </table>

          <div class="footer-note">
            Computer Generated Official Receipt &bull; Fees once paid are non-refundable &bull; NIICT Computer Institute, Janghai, Jaunpur (U.P.) &bull; www.niict.in
          </div>
        </div>
      </div>
    </div>
  `;
};

const buildEmptySlotHtml = (messageText) => `
  <div class="empty-slot">
    <span class="keep-spacer">&nbsp;</span>
    <div class="empty-slot-inner">
      <span>${messageText}</span>
    </div>
  </div>
`;

/**
 * Generate printable HTML for 1 or many receipts.
 * options.placement (when 1 receipt): 'top' (default Half-A4 top), 'bottom' (Half-A4 bottom, top kept blank for re-feeding half-used A4), or 'a5' (exact 210x148mm cut half-sheet).
 */
export const generateMultiFeeReceiptsHtml = (entries = [], options = {}) => {
  const validEntries = (Array.isArray(entries) ? entries : []).filter((e) => e && e.receipt);
  const placement = validEntries.length === 1 ? (options.placement || 'top') : 'pair';

  if (validEntries.length === 0) {
    return '<!DOCTYPE html><html><body><p>No receipts selected.</p></body></html>';
  }

  const firstRcp = validEntries[0]?.receipt;
  const docTitle =
    validEntries.length === 1
      ? `Fee Receipt - ${escapeHtml(firstRcp?.receiptNumber || '')} - ${escapeHtml(firstRcp?.studentName || '')}`
      : `NIICT Fee Receipts (${validEntries.length} Receipts - 2 per A4 Sheet)`;

  const isA5Cut = placement === 'a5';
  let sheetsHtml = '';

  if (isA5Cut) {
    const entry = validEntries[0];
    sheetsHtml = `
      <div class="a5-sheet" data-mode="a5">
        <div class="receipt-slot">${buildReceiptCardHtml(entry.receipt, entry.studentFee || null)}</div>
      </div>
    `;
  } else if (placement === 'bottom') {
    const entry = validEntries[0];
    sheetsHtml = `
      <div class="a4-sheet" data-mode="bottom">
        <div class="receipt-slot">
          ${buildEmptySlotHtml('TOP HALF KEPT BLANK (Already Printed 1st Student) — Bottom Half will print below on this same A4 sheet')}
        </div>
        <div class="cut-line preview-only-cut">
          <div class="cut-dash"></div>
          <span class="cut-label">&#9986; Fold / Cut Line (Top Half Unprinted &bull; Bottom Half Prints Below)</span>
          <div class="cut-dash"></div>
        </div>
        <div class="receipt-slot">${buildReceiptCardHtml(entry.receipt, entry.studentFee || null)}</div>
      </div>
    `;
  } else {
    const pairs = [];
    for (let i = 0; i < validEntries.length; i += 2) {
      pairs.push([validEntries[i], validEntries[i + 1] || null]);
    }

    sheetsHtml = pairs
      .map(([topEntry, bottomEntry], pageIdx) => {
        const topHtml = buildReceiptCardHtml(topEntry.receipt, topEntry.studentFee || null);
        const hasBottom = Boolean(bottomEntry);
        const bottomHtml = hasBottom
          ? buildReceiptCardHtml(bottomEntry.receipt, bottomEntry.studentFee || null)
          : buildEmptySlotHtml(
              'BOTTOM HALF KEPT 100% BLANK — Reuse this A4 paper later for 2nd Student (select "Bottom Half" mode)'
            );

        return `
          <div class="a4-sheet" data-page="${pageIdx + 1}" data-mode="${hasBottom ? 'pair' : 'top'}">
            <div class="receipt-slot">${topHtml}</div>
            <div class="cut-line ${hasBottom ? 'printable-cut' : 'preview-only-cut'}">
              <div class="cut-dash"></div>
              <span class="cut-label">&#9986; ${hasBottom ? 'CUT HERE / यहाँ से काटें &bull; Top Receipt 1 &amp; Bottom Receipt 2' : 'Half-A4 Boundary (Not Printed — Bottom Half Kept Blank)'}</span>
              <div class="cut-dash"></div>
            </div>
            <div class="receipt-slot">${bottomHtml}</div>
          </div>
        `;
      })
      .join('\n');
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${docTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Noto+Sans:wght@400;500;600;700;800&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }

    body {
      background: #475569;
      font-family: 'Noto Sans', 'Segoe UI', Arial, sans-serif;
      color: #0f172a;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 14px 8px;
    }

    .a4-sheet {
      width: 210mm;
      height: 297mm;
      background: #ffffff;
      padding: 5mm;
      box-shadow: 0 12px 32px rgba(0,0,0,0.35);
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      overflow: hidden;
      page-break-after: always;
      break-after: page;
    }
    .a4-sheet:last-of-type {
      page-break-after: auto;
      break-after: auto;
    }

    .a5-sheet {
      width: 210mm;
      height: 148mm;
      background: #ffffff;
      padding: 5mm;
      box-shadow: 0 12px 32px rgba(0,0,0,0.35);
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      overflow: hidden;
    }

    .receipt-slot {
      width: 100%;
      height: 137.5mm;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
    }

    .cut-line {
      width: 100%;
      height: 10mm;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 2px;
      flex-shrink: 0;
    }
    .cut-dash {
      flex: 1;
      border-top: 1.5px dashed #94a3b8;
    }
    .cut-label {
      font-size: 8px;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      white-space: nowrap;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      padding: 1.5px 8px;
      border-radius: 10px;
    }

    .empty-slot {
      height: 137.5mm;
      width: 100%;
      border: 1.5px dashed #cbd5e1;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f8fafc;
      position: relative;
    }
    .keep-spacer {
      position: absolute;
      top: 0;
      left: 0;
      color: transparent;
      user-select: none;
      font-size: 1px;
    }
    .empty-slot-inner {
      font-size: 11px;
      color: #64748b;
      font-weight: 700;
      text-align: center;
      padding: 16px;
      max-width: 440px;
      line-height: 1.5;
    }

    .border-frame {
      border: 2.5px double #1e3a8a;
      outline: 1px solid #2563eb;
      outline-offset: -4px;
      padding: 6px 10px;
      height: 100%;
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background: #fff;
    }

    .watermark {
      position: absolute;
      top: 52%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-24deg);
      font-size: 30px;
      font-weight: 800;
      color: rgba(37, 99, 235, 0.045);
      text-transform: uppercase;
      letter-spacing: 4px;
      pointer-events: none;
      text-align: center;
      z-index: 1;
      width: 130%;
      user-select: none;
    }
    .watermark.wm-cancelled {
      font-size: 46px;
      color: rgba(220, 38, 38, 0.14);
    }

    .content {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 4px;
      height: 100%;
    }

    .header-table {
      width: 100%;
      border-collapse: collapse;
      border-bottom: 1.5px solid #1e3a8a;
    }
    .logo-cell { width: 52px; text-align: center; vertical-align: middle; padding-bottom: 3px; }
    .logo-cell img {
      width: 46px; height: 46px; object-fit: contain;
      border-radius: 6px; border: 1px solid #cbd5e1; padding: 1.5px; background: #fff;
    }
    .title-cell { text-align: center; vertical-align: middle; padding: 0 6px 3px; }
    .hindi-name { font-size: 10px; font-weight: 800; color: #1e40af; line-height: 1.15; }
    .inst-name {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 13.5px; font-weight: 800; color: #0f172a;
      text-transform: uppercase; letter-spacing: 0.3px; line-height: 1.15;
    }
    .inst-sub { font-size: 7.2px; font-weight: 600; color: #475569; margin-top: 1px; text-transform: uppercase; }
    .inst-contact { font-size: 7.4px; font-weight: 700; color: #1e3a8a; margin-top: 1px; }
    .qr-cell { width: 52px; text-align: center; vertical-align: middle; padding-bottom: 3px; }
    .qr-box { width: 46px; height: 46px; border: 1px solid #cbd5e1; padding: 1.5px; background: #fff; display: inline-block; }
    .qr-box img { width: 100%; height: 100%; object-fit: contain; }

    .ribbon {
      background: #1e3a8a;
      color: #ffffff;
      padding: 3px 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-radius: 3px;
    }
    .ribbon.ribbon-cancelled { background: #991b1b; }
    .ribbon-title { font-size: 10.5px; font-weight: 800; letter-spacing: 0.7px; text-transform: uppercase; }
    .ribbon-meta { font-size: 9px; font-weight: 700; }
    .status-badge {
      background: #10b981;
      color: #ffffff;
      padding: 1.5px 6px;
      border-radius: 3px;
      font-size: 8px;
      font-weight: 800;
      letter-spacing: 0.4px;
    }
    .status-badge.badge-cancelled {
      background: #fecaca;
      color: #7f1d1d;
    }

    .info-bar {
      display: flex;
      justify-content: space-between;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 3px;
      padding: 3px 8px;
      font-size: 9px;
    }

    .student-table { width: 100%; border-collapse: collapse; }
    .student-table td {
      border: 1px solid #cbd5e1;
      padding: 2.5px 6px;
      font-size: 9px;
      line-height: 1.25;
    }
    .lbl { background: #f8fafc; font-weight: 700; color: #475569; width: 17%; text-transform: uppercase; font-size: 8px; }
    .val { font-weight: 600; color: #0f172a; width: 33%; }

    .items-table { width: 100%; border-collapse: collapse; }
    .items-table th {
      background: #0f172a;
      color: #ffffff;
      font-size: 8.2px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 3px 6px;
      text-align: left;
      border: 1px solid #0f172a;
    }
    .items-table td {
      border: 1px solid #cbd5e1;
      padding: 2.5px 6px;
      font-size: 9px;
      line-height: 1.2;
    }
    .items-table.items-compact th,
    .items-table.items-compact td {
      padding: 1.8px 5px;
      font-size: 8px;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .total-row td {
      background: #ecfdf5;
      font-weight: 800;
      font-size: 9.8px;
      color: #065f46;
      border-top: 1.5px solid #059669;
    }

    .words-bar {
      background: #f8fafc;
      border: 1px dashed #94a3b8;
      padding: 2.5px 8px;
      font-size: 8.6px;
      font-weight: 700;
      color: #1e293b;
    }

    .two-col { display: flex; gap: 6px; }
    .col-box {
      flex: 1;
      border: 1px solid #cbd5e1;
      border-radius: 3px;
      overflow: hidden;
    }
    .col-head {
      background: #f1f5f9;
      padding: 2px 6px;
      font-size: 8px;
      font-weight: 800;
      color: #334155;
      text-transform: uppercase;
      border-bottom: 1px solid #cbd5e1;
    }
    .mini-table { width: 100%; border-collapse: collapse; }
    .mini-table td { padding: 2px 6px; font-size: 8.5px; border-bottom: 1px solid #f1f5f9; line-height: 1.2; }
    .mini-table tr:last-child td { border-bottom: none; }

    .cancel-note {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 3px 8px;
      border-radius: 3px;
      font-size: 8.5px;
      font-weight: 700;
    }

    .bottom-block {
      margin-top: auto;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .sign-table { width: 100%; border-collapse: collapse; }
    .sign-table td {
      border: 1px solid #cbd5e1;
      width: 33.33%;
      text-align: center;
      vertical-align: bottom;
      padding: 2px 5px;
      height: 44px;
      background: #fff;
    }
    .sign-area { height: 24px; display: flex; align-items: center; justify-content: center; }
    .sign-line { border-top: 1px solid #64748b; padding-top: 1.5px; font-size: 7.5px; font-weight: 700; color: #0f172a; text-transform: uppercase; }
    .sign-sub { font-size: 6.5px; color: #64748b; }

    .footer-note {
      text-align: center;
      font-size: 7px;
      color: #64748b;
      font-weight: 600;
      padding-top: 2px;
      border-top: 1px solid #e2e8f0;
    }

    @media print {
      @page { size: ${isA5Cut ? '210mm 148mm' : 'A4 portrait'}; margin: 5mm; }
      body {
        background: #fff !important;
        padding: 0 !important;
        gap: 0 !important;
        display: block !important;
      }
      .a4-sheet {
        width: 100% !important;
        height: 285mm !important;
        padding: 0 !important;
        box-shadow: none !important;
        margin: 0 !important;
      }
      .a5-sheet {
        width: 100% !important;
        height: 138mm !important;
        padding: 0 !important;
        box-shadow: none !important;
        margin: 0 !important;
      }
      .preview-only-cut {
        visibility: hidden !important;
      }
      .empty-slot {
        border-color: transparent !important;
        background: transparent !important;
      }
      .empty-slot-inner {
        display: none !important;
      }
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    }
  </style>
</head>
<body>
  ${sheetsHtml}
</body>
</html>`;
};

export const generateFeeReceiptHtml = (receipt = {}, studentFee = null, options = {}) => {
  return generateMultiFeeReceiptsHtml([{ receipt, studentFee }], options);
};

export const openMultiFeeReceiptsPrintWindow = (entries = [], options = {}) => {
  const htmlContent = generateMultiFeeReceiptsHtml(entries, options);
  const printWindow = window.open('', '_blank', 'width=920,height=1000');

  if (!printWindow) {
    alert('Please allow popups for this site to print the Fee Receipt.');
    return;
  }

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();

  const triggerPrint = () => {
    try {
      printWindow.focus();
      printWindow.print();
    } catch (err) {
      console.error('Print trigger error:', err);
    }
  };

  printWindow.onload = () => setTimeout(triggerPrint, 350);
  setTimeout(triggerPrint, 750);
};

export const openFeeReceiptPrintWindow = (receipt, studentFee = null, options = {}) => {
  openMultiFeeReceiptsPrintWindow([{ receipt, studentFee }], options);
};

const renderPdfReceiptSlot = (doc, receipt = {}, studentFee = null, topY = 6) => {
  const pageW = doc.internal.pageSize.getWidth();
  const isCancelled = receipt.status === 'cancelled';
  const slotH = 138;

  // Double outer border for Half-A4 slot
  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.6);
  doc.rect(7, topY, pageW - 14, slotH);
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(0.25);
  doc.rect(8.5, topY + 1.5, pageW - 17, slotH - 3);

  // Logo
  try {
    doc.addImage(NIICT_LOGO_DATA_URI, 'JPEG', 11, topY + 3, 13, 13);
  } catch {
    // skip logo if unsupported image format
  }

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('NIICT INSTITUTE OF INFORMATION & COMPUTER TECHNOLOGY', pageW / 2 + 5, topY + 7, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Regd. Ministry of Corporate Affairs Govt. of India  |  An ISO 9001:2015 Certified Organization',
    pageW / 2 + 5,
    topY + 10.8,
    { align: 'center' }
  );
  doc.setTextColor(30, 64, 175);
  doc.text(
    'Janghai Station Road, Jaunpur (U.P.) - 222201  |  Helpline: +91 81828 38680  |  www.niict.in',
    pageW / 2 + 5,
    topY + 14.3,
    { align: 'center' }
  );

  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.45);
  doc.line(11, topY + 17.5, pageW - 11, topY + 17.5);

  // Ribbon banner
  doc.setFillColor(isCancelled ? 153 : 30, isCancelled ? 27 : 58, isCancelled ? 27 : 138);
  doc.rect(11, topY + 19, pageW - 22, 6.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`RECEIPT NO: ${receipt.receiptNumber || ''}`, 13.5, topY + 23.2);
  doc.text('OFFICIAL FEE RECEIPT', pageW / 2, topY + 23.2, { align: 'center' });
  doc.text(isCancelled ? 'CANCELLED' : 'PAID & VERIFIED', pageW - 13.5, topY + 23.2, { align: 'right' });

  // Student info table
  const payDate = formatDateTime(receipt.paymentDate || receipt.createdAt);
  autoTable(doc, {
    startY: topY + 26.8,
    margin: { left: 11, right: 11 },
    theme: 'grid',
    styles: { fontSize: 7.4, cellPadding: 1.2, textColor: [15, 23, 42] },
    body: [
      [
        { content: 'Student Name', styles: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 28 } },
        { content: (receipt.studentName || '').toUpperCase(), styles: { fontStyle: 'bold', textColor: [30, 58, 138] } },
        { content: 'Roll Number', styles: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 26 } },
        { content: receipt.rollNumber || '', styles: { fontStyle: 'bold' } }
      ],
      [
        { content: "Father's Name", styles: { fontStyle: 'bold', fillColor: [248, 250, 252] } },
        (receipt.fatherName || studentFee?.fatherName || 'N/A').toUpperCase(),
        { content: 'Payment Date', styles: { fontStyle: 'bold', fillColor: [248, 250, 252] } },
        payDate
      ],
      [
        { content: 'Course', styles: { fontStyle: 'bold', fillColor: [248, 250, 252] } },
        { content: receipt.courseName || '', styles: { fontStyle: 'bold' } },
        { content: 'Mobile / Session', styles: { fontStyle: 'bold', fillColor: [248, 250, 252] } },
        `${receipt.phone || 'N/A'} (${receipt.session || '2026-2027'})`
      ]
    ]
  });

  // Fee Breakdown Table
  const items = Array.isArray(receipt.items) ? receipt.items : [];
  const itemRows = items.map((it, idx) => [
    String(idx + 1),
    it.label || '',
    getItemPeriodLabel(it),
    (Number(it.discount) || 0) > 0 ? `Rs. ${(Number(it.discount) || 0).toLocaleString('en-IN')}` : '-',
    `Rs. ${(Number(it.amount) || 0).toLocaleString('en-IN')}`
  ]);

  const totalAmount = Number(receipt.totalAmount) || 0;
  const discount = Number(receipt.discount) || 0;
  if (discount > 0) {
    itemRows.push([
      { content: 'Discount Applied', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
      { content: `-Rs. ${discount.toLocaleString('en-IN')}`, styles: { halign: 'right', textColor: [180, 83, 9], fontStyle: 'bold' } },
      { content: `Rs. ${(Number(receipt.subtotal) || 0).toLocaleString('en-IN')}`, styles: { halign: 'right' } }
    ]);
  }
  itemRows.push([
    { content: 'NET AMOUNT RECEIVED', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold', fillColor: [236, 253, 245], textColor: [6, 95, 70] } },
    { content: `Rs. ${totalAmount.toLocaleString('en-IN')}`, styles: { halign: 'right', fontStyle: 'bold', fillColor: [236, 253, 245], textColor: [6, 95, 70] } }
  ]);

  const compactPad = items.length > 3 ? 0.9 : 1.25;
  const compactFont = items.length > 3 ? 7.0 : 7.4;

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 2,
    margin: { left: 11, right: 11 },
    head: [['S.No.', 'Fee Particular', 'Month / Fee Type', 'Discount', 'Amount Paid']],
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: compactFont, cellPadding: compactPad },
    styles: { fontSize: compactFont, cellPadding: compactPad, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      2: { cellWidth: 30, fontStyle: 'bold', textColor: [30, 64, 175] },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 25, fontStyle: 'bold' }
    },
    body: itemRows
  });

  // Amount in words
  const wordsY = doc.lastAutoTable.finalY + 2;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(148, 163, 184);
  doc.rect(11, wordsY, pageW - 22, 5.4, 'FD');
  doc.setFontSize(7.4);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 58, 138);
  doc.text(`Amount in Words: ${numberToIndianWords(totalAmount)}`, 13.5, wordsY + 3.7);

  // Payment & Collection Summary Table
  autoTable(doc, {
    startY: wordsY + 6.8,
    margin: { left: 11, right: 11 },
    theme: 'grid',
    styles: { fontSize: 7.2, cellPadding: 1.1 },
    body: [
      [
        { content: 'Payment Mode', styles: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 28 } },
        receipt.paymentMode || 'Cash',
        { content: 'Payment Date', styles: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 26 } },
        formatShortDate(receipt.paymentDate || receipt.createdAt)
      ],
      [
        { content: 'Ref / UTR No.', styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } },
        receipt.transactionRef || 'Counter Desk',
        { content: 'Collected By', styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } },
        { content: receipt.collectedBy || 'Admin Office', styles: { textColor: [30, 64, 175], fontStyle: 'bold' } }
      ]
    ]
  });

  if (receipt.remarks) {
    const ry = doc.lastAutoTable.finalY + 2.8;
    if (ry < topY + 114) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);
      doc.text(`Remarks: ${receipt.remarks}`, 11, ry);
    }
  }

  // Signature block pinned neatly inside bottom of Half-A4 slot
  const sigLineY = topY + 127.5;
  try {
    doc.addImage(NIICT_SEAL_DATA_URI, 'PNG', pageW / 2 - 8, sigLineY - 11.5, 16, 10.5);
    doc.addImage(NIICT_AUTH_SIGNATURE_DATA_URI, 'PNG', pageW - 49, sigLineY - 10.5, 26, 9.5);
  } catch {
    // ignore if image type differs
  }

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(16, sigLineY, 62, sigLineY);
  doc.line(pageW / 2 - 23, sigLineY, pageW / 2 + 23, sigLineY);
  doc.line(pageW - 62, sigLineY, pageW - 16, sigLineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Student / Depositor Signature', 39, sigLineY + 3.4, { align: 'center' });
  doc.text('Official Institute Seal', pageW / 2, sigLineY + 3.4, { align: 'center' });
  doc.text('Authorized Signatory', pageW - 39, sigLineY + 3.4, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Computer Generated Official Receipt  |  Fees once paid are non-refundable  |  NIICT Computer Institute, Janghai, Jaunpur (U.P.)',
    pageW / 2,
    topY + 134.8,
    { align: 'center' }
  );
};

export const downloadMultiFeeReceiptsPdf = (entries = [], options = {}) => {
  const validEntries = (Array.isArray(entries) ? entries : []).filter((e) => e && e.receipt);
  if (validEntries.length === 0) return;

  const placement = validEntries.length === 1 ? (options.placement || 'top') : 'pair';

  if (placement === 'a5') {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a5' });
    const r = validEntries[0].receipt;
    renderPdfReceiptSlot(doc, r, validEntries[0].studentFee || null, 5);
    const safeRcp = (r.receiptNumber || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeName = (r.studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`${safeRcp}_${safeName}_HalfPage_A5.pdf`);
    return;
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  if (placement === 'bottom') {
    const r = validEntries[0].receipt;
    // Leave top half completely blank; render solely in bottom half (y = 153..291mm)
    renderPdfReceiptSlot(doc, r, validEntries[0].studentFee || null, 153);
    const safeRcp = (r.receiptNumber || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeName = (r.studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`${safeRcp}_${safeName}_BottomHalf_A4.pdf`);
    return;
  }

  for (let i = 0; i < validEntries.length; i += 2) {
    if (i > 0) doc.addPage();

    // Top receipt (y = 6..144mm)
    renderPdfReceiptSlot(doc, validEntries[i].receipt, validEntries[i].studentFee || null, 6);

    // Bottom receipt & cut line ONLY if a 2nd receipt exists on this sheet (keeping single-receipt bottom half 100% blank)
    if (validEntries[i + 1]) {
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.3);
      for (let x = 7; x < pageW - 7; x += 4.5) {
        doc.line(x, 148.5, Math.min(x + 2.5, pageW - 7), 148.5);
      }
      doc.setFillColor(255, 255, 255);
      doc.rect(pageW / 2 - 28, 146, 56, 5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('CUT HERE (2 RECEIPTS / A4)', pageW / 2, 149.4, { align: 'center' });

      renderPdfReceiptSlot(doc, validEntries[i + 1].receipt, validEntries[i + 1].studentFee || null, 153);
    }
  }

  if (validEntries.length === 1) {
    const r = validEntries[0].receipt;
    const safeRcp = (r.receiptNumber || 'Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeName = (r.studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`${safeRcp}_${safeName}_TopHalf_A4.pdf`);
  } else if (validEntries.length === 2) {
    const r1 = (validEntries[0].receipt.receiptNumber || 'R1').replace(/[^a-zA-Z0-9_-]/g, '_');
    const r2 = (validEntries[1].receipt.receiptNumber || 'R2').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`NIICT_2in1_A4_${r1}_${r2}.pdf`);
  } else {
    doc.save(`NIICT_Fee_Receipts_2perA4_${new Date().toISOString().slice(0, 10)}.pdf`);
  }
};

export const downloadFeeReceiptPdf = (receipt, studentFee = null, options = {}) => {
  downloadMultiFeeReceiptsPdf([{ receipt, studentFee }], options);
};

export const buildWhatsAppSummaryText = (receipt = {}) => {
  const itemsText = (receipt.items || [])
    .map((it) => `• ${it.label}: ₹${(Number(it.amount) || 0).toLocaleString('en-IN')}`)
    .join('\n');

  return [
    `*NIICT Computer Institute - Official Fee Receipt*`,
    `Receipt No: *${receipt.receiptNumber}*`,
    `Roll No: *${receipt.rollNumber}*`,
    `Student: *${receipt.studentName}*${receipt.fatherName ? ` (S/O ${receipt.fatherName})` : ''}`,
    `Course: ${receipt.courseName}`,
    `Date: ${formatShortDate(receipt.paymentDate || receipt.createdAt)}`,
    ``,
    `*Fee Particulars:*`,
    itemsText,
    ``,
    `Total Paid: *₹${(Number(receipt.totalAmount) || 0).toLocaleString('en-IN')}* (${receipt.paymentMode || 'Cash'})`,
    `Collected By: *${receipt.collectedBy || 'Admin Office'}*`,
    ``,
    `Thank you! - NIICT Janghai (www.niict.in)`
  ].join('\n');
};
