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
        ${isCancelled ? 'CANCELLED RECEIPT' : 'NIICT COMPUTER INSTITUTE JANGHAI'}
      </div>

      <div class="content">
        <!-- Header -->
        <table class="header-table">
          <tr>
            <td class="logo-cell">
              <img src="${NIICT_LOGO_DATA_URI}" alt="NIICT Logo" />
            </td>
            <td class="title-cell">
              <div class="hindi-name">एनआईआईसीटी कंप्यूटर इंस्टीट्यूट जंघई</div>
              <div class="inst-name">NIICT Computer Institute Janghai</div>
              <div class="inst-sub">Regd. Ministry of MSME, Govt. of India (Udyam: UP-03-0008358) &bull; An ISO 9001:2015 Certified Organization</div>
              <div class="inst-contact">Janghai, Prayagraj (U.P.) - 212401 &bull; Helpline: +91 81828 38680 &bull; www.niict.in</div>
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
          <span><strong>Roll No:</strong> <strong>${rollNumber}</strong></span>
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
            <td class="val" style="font-weight:800;">${studentName}</td>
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
                <td><strong>${escapeHtml(getItemPeriodLabel(it))}</strong></td>
                <td class="num">${(Number(it.discount) || 0) > 0 ? formatINR(it.discount) : '—'}</td>
                <td class="num" style="font-weight:700;">${formatINR(it.amount)}</td>
              </tr>
            `).join('')}
            ${discount > 0 ? `
              <tr>
                <td colspan="3" class="num" style="font-weight:600; color:#374151;">Gross Total (Before Discount)</td>
                <td class="num" style="color:#111827; font-weight:700;">-${formatINR(discount)}</td>
                <td class="num" style="color:#374151;">${formatINR(subtotal)}</td>
              </tr>
            ` : ''}
            <tr class="total-row">
              <td colspan="4" class="num">NET AMOUNT RECEIVED (कुल प्राप्त राशि)</td>
              <td class="num">${formatINR(totalAmount)}</td>
            </tr>
          </tbody>
        </table>

        <div class="words-bar">
          Amount in Words: <strong>${escapeHtml(amountWords)}</strong>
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
              <tr><td>Collected By</td><td class="num"><strong>${collectedBy}</strong></td></tr>
              ${studentFee && items.some((i) => i.category === 'book') ? `<tr><td>Study Books / Kit</td><td class="num"><strong>${studentFee.bookFee?.booksIssued ? 'Issued ✓' : 'Pending'}</strong></td></tr>` : ''}
              <tr><td>Remarks</td><td class="num">${remarks}</td></tr>
            </table>
          </div>
        </div>

        <!-- Official Terms & Instructions filling space above signatures -->
        <div class="terms-box">
          <div class="terms-head">Important Instructions &amp; Terms (महत्वपूर्ण निर्देश एवं शर्तें)</div>
          <ul class="terms-list">
            <li>Please preserve this official fee receipt safely for fee verification, ID card &amp; examination admit card.</li>
            <li>Monthly tuition fee should be deposited on or before the <strong>10th</strong> of every month.</li>
            <li>Fees once deposited are strictly <strong>non-refundable</strong> and non-transferable under any circumstances.</li>
            <li>Verify this receipt anytime by scanning the QR code above or visiting <strong>www.niict.in</strong>.</li>
          </ul>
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
                <div class="sign-sub">NIICT Computer Institute Janghai</div>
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
            Computer Generated Official Receipt &bull; Fees once paid are non-refundable &bull; NIICT Computer Institute Janghai, Prayagraj (U.P.) &bull; www.niict.in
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
      color: #4b5563;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      white-space: nowrap;
      background: #ffffff;
      border: 1px dashed #9ca3af;
      padding: 1.5px 8px;
      border-radius: 10px;
    }

    .empty-slot {
      height: 137.5mm;
      width: 100%;
      border: 1.5px dashed #9ca3af;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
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
      color: #4b5563;
      font-weight: 700;
      text-align: center;
      padding: 16px;
      max-width: 440px;
      line-height: 1.5;
    }

    .border-frame {
      border: 1.5px solid #111827;
      outline: 1px solid #4b5563;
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
      color: rgba(0, 0, 0, 0.035);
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
      color: rgba(153, 27, 27, 0.1);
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
      border-bottom: 1.5px solid #111827;
    }
    .logo-cell { width: 52px; text-align: center; vertical-align: middle; padding-bottom: 3px; }
    .logo-cell img {
      width: 46px; height: 46px; object-fit: contain;
      border-radius: 6px; border: 1px solid #9ca3af; padding: 1.5px; background: #fff;
    }
    .title-cell { text-align: center; vertical-align: middle; padding: 0 6px 3px; }
    .hindi-name { font-size: 10px; font-weight: 800; color: #111827; line-height: 1.15; }
    .inst-name {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 13.5px; font-weight: 800; color: #000000;
      text-transform: uppercase; letter-spacing: 0.3px; line-height: 1.15;
    }
    .inst-sub { font-size: 7.2px; font-weight: 600; color: #374151; margin-top: 1px; text-transform: uppercase; }
    .inst-contact { font-size: 7.4px; font-weight: 700; color: #111827; margin-top: 1px; }
    .qr-cell { width: 52px; text-align: center; vertical-align: middle; padding-bottom: 3px; }
    .qr-box { width: 46px; height: 46px; border: 1px solid #9ca3af; padding: 1.5px; background: #fff; display: inline-block; }
    .qr-box img { width: 100%; height: 100%; object-fit: contain; }

    /* Eco Ink-Saver Outlined Ribbon (no solid ink block) */
    .ribbon {
      background: #ffffff;
      color: #111827;
      border-top: 1.5px solid #111827;
      border-bottom: 1.5px solid #111827;
      padding: 2.5px 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-radius: 0;
    }
    .ribbon.ribbon-cancelled {
      background: #ffffff;
      color: #991b1b;
      border-top-color: #991b1b;
      border-bottom-color: #991b1b;
    }
    .ribbon-title { font-size: 10.5px; font-weight: 800; letter-spacing: 0.7px; text-transform: uppercase; }
    .ribbon-meta { font-size: 9px; font-weight: 700; }
    .status-badge {
      background: #ffffff;
      color: #111827;
      border: 1px solid #111827;
      padding: 1px 6px;
      border-radius: 3px;
      font-size: 7.8px;
      font-weight: 800;
      letter-spacing: 0.4px;
    }
    .status-badge.badge-cancelled {
      background: #ffffff;
      color: #991b1b;
      border-color: #991b1b;
    }

    .info-bar {
      display: flex;
      justify-content: space-between;
      background: #ffffff;
      border: 1px solid #9ca3af;
      border-radius: 3px;
      padding: 3px 8px;
      font-size: 9px;
      color: #111827;
    }

    .student-table { width: 100%; border-collapse: collapse; }
    .student-table td {
      border: 1px solid #9ca3af;
      padding: 2.5px 6px;
      font-size: 9px;
      line-height: 1.25;
      background: #ffffff;
    }
    .lbl { background: #ffffff; font-weight: 700; color: #374151; width: 17%; text-transform: uppercase; font-size: 8px; }
    .val { font-weight: 600; color: #000000; width: 33%; }

    .items-table { width: 100%; border-collapse: collapse; }
    .items-table th {
      background: #ffffff;
      color: #111827;
      font-size: 8.2px;
      font-weight: 800;
      text-transform: uppercase;
      padding: 3px 6px;
      text-align: left;
      border: 1px solid #9ca3af;
      border-bottom: 1.5px solid #111827;
    }
    .items-table td {
      border: 1px solid #9ca3af;
      padding: 2.5px 6px;
      font-size: 9px;
      line-height: 1.2;
      background: #ffffff;
      color: #111827;
    }
    .items-table.items-compact th,
    .items-table.items-compact td {
      padding: 1.8px 5px;
      font-size: 8px;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .total-row td {
      background: #ffffff;
      font-weight: 800;
      font-size: 9.8px;
      color: #000000;
      border-top: 1.5px solid #111827;
      border-bottom: 1.5px solid #111827;
    }

    .words-bar {
      background: #ffffff;
      border: 1px dashed #6b7280;
      padding: 2.5px 8px;
      font-size: 8.6px;
      font-weight: 700;
      color: #111827;
    }

    .two-col { display: flex; gap: 6px; }
    .col-box {
      flex: 1;
      border: 1px solid #9ca3af;
      border-radius: 3px;
      overflow: hidden;
      background: #ffffff;
    }
    .col-head {
      background: #ffffff;
      padding: 2px 6px;
      font-size: 8px;
      font-weight: 800;
      color: #111827;
      text-transform: uppercase;
      border-bottom: 1px solid #9ca3af;
    }
    .mini-table { width: 100%; border-collapse: collapse; }
    .mini-table td { padding: 2px 6px; font-size: 8.5px; border-bottom: 1px solid #e5e7eb; line-height: 1.2; color: #111827; }
    .mini-table tr:last-child td { border-bottom: none; }

    .cancel-note {
      background: #ffffff;
      border: 1px solid #991b1b;
      color: #991b1b;
      padding: 3px 8px;
      border-radius: 3px;
      font-size: 8.5px;
      font-weight: 700;
    }

    .terms-box {
      flex: 1;
      min-height: 0;
      border: 1px solid #9ca3af;
      border-radius: 3px;
      background: #ffffff;
      padding: 4px 8px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      overflow: hidden;
    }
    .terms-head {
      font-size: 7.8px;
      font-weight: 800;
      color: #111827;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      border-bottom: 1px dashed #cbd5e1;
      padding-bottom: 2px;
      margin-bottom: 3px;
    }
    .terms-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .terms-list li {
      font-size: 7.6px;
      color: #374151;
      line-height: 1.3;
      padding-left: 10px;
      position: relative;
    }
    .terms-list li::before {
      content: '•';
      position: absolute;
      left: 1px;
      top: 0;
      color: #111827;
      font-weight: 800;
    }

    .bottom-block {
      margin-top: auto;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .sign-table { width: 100%; border-collapse: collapse; }
    .sign-table td {
      border: 1px solid #9ca3af;
      width: 33.33%;
      text-align: center;
      vertical-align: bottom;
      padding: 2px 5px;
      height: 44px;
      background: #fff;
    }
    .sign-area { height: 24px; display: flex; align-items: center; justify-content: center; }
    .sign-line { border-top: 1px solid #4b5563; padding-top: 1.5px; font-size: 7.5px; font-weight: 700; color: #111827; text-transform: uppercase; }
    .sign-sub { font-size: 6.5px; color: #4b5563; }

    .footer-note {
      text-align: center;
      font-size: 7px;
      color: #374151;
      font-weight: 600;
      padding-top: 2px;
      border-top: 1px solid #9ca3af;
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

  // Double outer border for Half-A4 slot (Eco Ink-Saver Charcoal)
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.5);
  doc.rect(7, topY, pageW - 14, slotH);
  doc.setDrawColor(107, 114, 128);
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
  doc.setTextColor(17, 24, 39);
  doc.text('NIICT COMPUTER INSTITUTE JANGHAI', pageW / 2 + 5, topY + 7, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(55, 65, 81);
  doc.text(
    'Regd. Ministry of MSME, Govt. of India (Udyam: UP-03-0008358)  |  An ISO 9001:2015 Certified Organization',
    pageW / 2 + 5,
    topY + 10.8,
    { align: 'center' }
  );
  doc.setTextColor(17, 24, 39);
  doc.text(
    'Janghai, Prayagraj (U.P.) - 212401  |  Helpline: +91 81828 38680  |  www.niict.in',
    pageW / 2 + 5,
    topY + 14.3,
    { align: 'center' }
  );

  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.45);
  doc.line(11, topY + 17.5, pageW - 11, topY + 17.5);

  // Eco Outlined Banner (no dark solid fill to save printer ink)
  doc.setDrawColor(isCancelled ? 153 : 17, isCancelled ? 27 : 24, isCancelled ? 27 : 39);
  doc.setLineWidth(0.35);
  doc.rect(11, topY + 19, pageW - 22, 6.2, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(isCancelled ? 153 : 17, isCancelled ? 27 : 24, isCancelled ? 27 : 39);
  doc.text(`RECEIPT NO: ${receipt.receiptNumber || ''}`, 13.5, topY + 23.2);
  doc.text('OFFICIAL FEE RECEIPT', pageW / 2, topY + 23.2, { align: 'center' });
  doc.text(isCancelled ? 'CANCELLED' : 'PAID & VERIFIED', pageW - 13.5, topY + 23.2, { align: 'right' });

  // Student info table (pure white background, crisp lines)
  const payDate = formatDateTime(receipt.paymentDate || receipt.createdAt);
  autoTable(doc, {
    startY: topY + 26.8,
    margin: { left: 11, right: 11 },
    theme: 'grid',
    styles: { fontSize: 7.4, cellPadding: 1.2, textColor: [17, 24, 39], lineColor: [156, 163, 175], fillColor: [255, 255, 255] },
    body: [
      [
        { content: 'Student Name', styles: { fontStyle: 'bold', cellWidth: 28 } },
        { content: (receipt.studentName || '').toUpperCase(), styles: { fontStyle: 'bold' } },
        { content: 'Roll Number', styles: { fontStyle: 'bold', cellWidth: 26 } },
        { content: receipt.rollNumber || '', styles: { fontStyle: 'bold' } }
      ],
      [
        { content: "Father's Name", styles: { fontStyle: 'bold' } },
        (receipt.fatherName || studentFee?.fatherName || 'N/A').toUpperCase(),
        { content: 'Payment Date', styles: { fontStyle: 'bold' } },
        payDate
      ],
      [
        { content: 'Course', styles: { fontStyle: 'bold' } },
        { content: receipt.courseName || '', styles: { fontStyle: 'bold' } },
        { content: 'Mobile / Session', styles: { fontStyle: 'bold' } },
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
      { content: `-Rs. ${discount.toLocaleString('en-IN')}`, styles: { halign: 'right', fontStyle: 'bold' } },
      { content: `Rs. ${(Number(receipt.subtotal) || 0).toLocaleString('en-IN')}`, styles: { halign: 'right' } }
    ]);
  }
  itemRows.push([
    { content: 'NET AMOUNT RECEIVED', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold', fillColor: [255, 255, 255], textColor: [0, 0, 0] } },
    { content: `Rs. ${totalAmount.toLocaleString('en-IN')}`, styles: { halign: 'right', fontStyle: 'bold', fillColor: [255, 255, 255], textColor: [0, 0, 0] } }
  ]);

  const compactPad = items.length > 3 ? 0.9 : 1.25;
  const compactFont = items.length > 3 ? 7.0 : 7.4;

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 2,
    margin: { left: 11, right: 11 },
    theme: 'grid',
    head: [['S.No.', 'Fee Particular', 'Month / Fee Type', 'Discount', 'Amount Paid']],
    headStyles: { fillColor: [255, 255, 255], textColor: [17, 24, 39], fontStyle: 'bold', lineWidth: 0.3, lineColor: [17, 24, 39], fontSize: compactFont, cellPadding: compactPad },
    styles: { fontSize: compactFont, cellPadding: compactPad, textColor: [17, 24, 39], lineColor: [156, 163, 175], fillColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      2: { cellWidth: 30, fontStyle: 'bold' },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 25, fontStyle: 'bold' }
    },
    body: itemRows
  });

  // Amount in words (outline only, pure white background)
  const wordsY = doc.lastAutoTable.finalY + 2;
  doc.setDrawColor(107, 114, 128);
  doc.rect(11, wordsY, pageW - 22, 5.4, 'S');
  doc.setFontSize(7.4);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 24, 39);
  doc.text(`Amount in Words: ${numberToIndianWords(totalAmount)}`, 13.5, wordsY + 3.7);

  // Payment & Collection Summary Table
  autoTable(doc, {
    startY: wordsY + 6.8,
    margin: { left: 11, right: 11 },
    theme: 'grid',
    styles: { fontSize: 7.2, cellPadding: 1.1, textColor: [17, 24, 39], lineColor: [156, 163, 175], fillColor: [255, 255, 255] },
    body: [
      [
        { content: 'Payment Mode', styles: { fontStyle: 'bold', cellWidth: 28 } },
        receipt.paymentMode || 'Cash',
        { content: 'Payment Date', styles: { fontStyle: 'bold', cellWidth: 26 } },
        formatShortDate(receipt.paymentDate || receipt.createdAt)
      ],
      [
        { content: 'Ref / UTR No.', styles: { fontStyle: 'bold' } },
        receipt.transactionRef || 'Counter Desk',
        { content: 'Collected By', styles: { fontStyle: 'bold' } },
        { content: receipt.collectedBy || 'Admin Office', styles: { fontStyle: 'bold' } }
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

  // Official Terms & Instructions box in space above signature block
  const afterInfoY = receipt.remarks ? Math.min(doc.lastAutoTable.finalY + 5, topY + 114) : doc.lastAutoTable.finalY + 3;
  const sigLineY = topY + 127.5;
  const termsTop = afterInfoY;
  const termsBottom = sigLineY - 13;
  if (termsBottom - termsTop >= 14) {
    const termsH = termsBottom - termsTop;
    doc.setDrawColor(156, 163, 175);
    doc.setLineWidth(0.25);
    doc.roundedRect(9, termsTop, pageW - 18, termsH, 1, 1, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(17, 24, 39);
    doc.text('IMPORTANT INSTRUCTIONS & TERMS', 12, termsTop + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(55, 65, 81);
    const termsLines = [
      '• Preserve this official fee receipt safely for verification, ID card & exam admit card.',
      '• Monthly tuition fee should be deposited on or before the 10th of every month.',
      '• Fees once deposited are non-refundable and non-transferable under any circumstances.',
      '• Scan the QR code above or visit www.niict.in for receipt verification.'
    ];
    let ly = termsTop + 7.8;
    for (const line of termsLines) {
      if (ly <= termsBottom - 1.5) {
        doc.text(line, 12, ly);
        ly += 3.3;
      }
    }
  }

  // Signature block pinned neatly inside bottom of Half-A4 slot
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
    'Computer Generated Official Receipt  |  Fees once paid are non-refundable  |  NIICT Computer Institute Janghai, Prayagraj (U.P.)',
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
    `*NIICT Computer Institute Janghai - Official Fee Receipt*`,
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
    (Number(receipt.balanceAfterPayment) || 0) > 0
      ? `Remaining Balance: *₹${Number(receipt.balanceAfterPayment).toLocaleString('en-IN')}*`
      : `Balance Status: *All Clear ✓*`,
    `Collected By: *${receipt.collectedBy || 'Admin Office'}*`,
    ``,
    `Thank you! - NIICT Janghai, Prayagraj (www.niict.in)`
  ].join('\n');
};

export const buildMonthlyDueWhatsAppText = (studentRow = {}, targetMonth = '') => {
  const prevLines = (studentRow.previousMonthsSummary || []).length > 0
    ? studentRow.previousMonthsSummary
        .map((m) => `  • ${m.monthLabel}: *${formatINR(m.amount)}*`)
        .join('\n')
    : '';

  const lines = [
    `*NIICT Computer Institute Janghai - Monthly Fee Statement*`,
    `Month: *${targetMonth}*`,
    `Student: *${studentRow.studentName}* (${studentRow.rollNumber})`,
    studentRow.fatherName ? `S/O: ${studentRow.fatherName}` : null,
    `Course: ${studentRow.courseName}`,
    ``,
    studentRow.previousDue > 0
      ? `*Previous Months Due (पिछला बकाया): ${formatINR(studentRow.previousDue)}*${prevLines ? `\n${prevLines}` : ''}`
      : `Previous Arrears: *₹0*`,
    `Current Month (${targetMonth}): *${formatINR(studentRow.currentMonthDue || 0)}*`,
    `--------------------------------`,
    `*TOTAL PAYABLE DUE: ${formatINR(studentRow.totalDue || 0)}*`,
    ``,
    `कृपया अपनी फीस 10 तारीख तक NIICT ऑफिस में जमा करें। धन्यवाद!`
  ].filter((x) => x !== null);

  return lines.join('\n');
};

export const openMonthlyDueRegisterPrintWindow = (report = {}, filteredRows = null) => {
  const rows = Array.isArray(filteredRows) ? filteredRows : (report.students || []);
  const targetMonth = escapeHtml(report.targetMonth || '');
  const summary = report.summary || {};

  const totPrev = rows.reduce((s, r) => s + (Number(r.previousDue) || 0), 0);
  const totCurr = rows.reduce((s, r) => s + (Number(r.currentMonthDue) || 0), 0);
  const totDue = rows.reduce((s, r) => s + (Number(r.totalDue) || 0), 0);

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>NIICT Monthly Fee Due Register - ${targetMonth}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; margin: 0; font-size: 11px; }
    .hdr { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0F2B6B; padding-bottom: 8px; margin-bottom: 10px; }
    .hdr-left { display: flex; align-items: center; gap: 10px; }
    .hdr-left img { width: 44px; height: 44px; object-fit: contain; border-radius: 6px; border: 1px solid #CBD5E1; }
    .inst { font-size: 15px; font-weight: 800; color: #0F2B6B; }
    .sub { font-size: 10px; color: #475569; margin-top: 2px; }
    .hdr-right { text-align: right; }
    .badge { display: inline-block; background: #0F2B6B; color: #fff; font-weight: 800; padding: 4px 10px; border-radius: 4px; font-size: 11px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
    .kpi { border: 1px solid #CBD5E1; border-radius: 6px; padding: 7px 10px; background: #F8FAFC; }
    .kpi .lbl { font-size: 9.5px; color: #475569; font-weight: 700; text-transform: uppercase; }
    .kpi .val { font-size: 14px; font-weight: 800; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #0F2B6B; color: #fff; text-align: left; padding: 6px 7px; font-size: 10px; text-transform: uppercase; border: 1px solid #0F2B6B; }
    td { padding: 5px 7px; border: 1px solid #CBD5E1; vertical-align: top; }
    tr:nth-child(even) td { background: #F8FAFC; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .prev-tags { font-size: 9.5px; color: #991B1B; margin-top: 2px; }
    .tot-row td { background: #EFF6FF !important; font-weight: 800; border-top: 2px solid #0F2B6B; font-size: 11.5px; }
    .print-note { margin-top: 8px; font-size: 9.5px; color: #64748B; display: flex; justify-content: space-between; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div class="hdr-left">
      <img src="${NIICT_LOGO_DATA_URI}" alt="NIICT" />
      <div>
        <div class="inst">NIICT COMPUTER INSTITUTE JANGHAI — STUDENT-WISE MONTHLY FEE DUE REGISTER</div>
        <div class="sub">Janghai, Prayagraj (U.P.) - 212401 &bull; Official Monthly Fee &amp; Arrears Ledger</div>
      </div>
    </div>
    <div class="hdr-right">
      <div class="badge">BILLING MONTH: ${targetMonth}</div>
      <div class="sub" style="margin-top:4px;">Generated: ${escapeHtml(formatDateTime(new Date()))} &bull; Students: ${rows.length}</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="lbl">Previous Months Arrears</div><div class="val" style="color:#DC2626;">${escapeHtml(formatINR(totPrev))}</div></div>
    <div class="kpi"><div class="lbl">Current Month Due (${targetMonth})</div><div class="val" style="color:#D97706;">${escapeHtml(formatINR(totCurr))}</div></div>
    <div class="kpi"><div class="lbl">Grand Total Receivable</div><div class="val" style="color:#0F2B6B;">${escapeHtml(formatINR(totDue))}</div></div>
    <div class="kpi"><div class="lbl">${targetMonth} Collected So Far</div><div class="val" style="color:#059669;">${escapeHtml(formatINR(summary.totalCurrentMonthCollected || 0))}</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:4%;">S.No</th>
        <th style="width:11%;">Roll No</th>
        <th style="width:20%;">Student &amp; Father Name</th>
        <th style="width:10%;">Mobile</th>
        <th style="width:13%;">Course / Batch</th>
        <th style="width:20%;">Previous Months Breakup</th>
        <th class="num" style="width:7%;">Prev Due</th>
        <th class="num" style="width:7%;">Curr Due</th>
        <th class="num" style="width:8%;">Total Due</th>
      </tr>
    </thead>
    <tbody>
      ${rows.map((r, idx) => {
        const prevBreakup = (r.previousMonthsSummary || [])
          .map((m) => `${escapeHtml(m.monthLabel)} (${escapeHtml(formatINR(m.amount))})`)
          .join(', ');
        return `<tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(r.rollNumber)}</strong></td>
          <td><strong>${escapeHtml(r.studentName)}</strong><br/><span style="color:#475569;font-size:9.5px;">S/O ${escapeHtml(r.fatherName || 'N/A')}</span></td>
          <td>${escapeHtml(r.phone || '')}</td>
          <td>${escapeHtml(r.shortCode || r.courseName)}<br/><span style="color:#475569;font-size:9.5px;">${escapeHtml(r.batchTiming || '')}</span></td>
          <td>${prevBreakup ? `<span class="prev-tags">${prevBreakup}</span>` : '<span style="color:#64748B;">—</span>'}</td>
          <td class="num" style="color:${r.previousDue > 0 ? '#DC2626' : '#64748B'};font-weight:${r.previousDue > 0 ? '700' : '400'};">${escapeHtml(formatINR(r.previousDue || 0))}</td>
          <td class="num" style="color:${r.currentMonthDue > 0 ? '#B45309' : '#059669'};font-weight:700;">${escapeHtml(formatINR(r.currentMonthDue || 0))}</td>
          <td class="num" style="font-weight:800;color:${r.totalDue > 0 ? '#0F172A' : '#059669'};">${escapeHtml(formatINR(r.totalDue || 0))}</td>
        </tr>`;
      }).join('')}
      <tr class="tot-row">
        <td colspan="6" class="num">TOTAL (${rows.length} Students)</td>
        <td class="num" style="color:#DC2626;">${escapeHtml(formatINR(totPrev))}</td>
        <td class="num" style="color:#B45309;">${escapeHtml(formatINR(totCurr))}</td>
        <td class="num" style="color:#0F2B6B;">${escapeHtml(formatINR(totDue))}</td>
      </tr>
    </tbody>
  </table>

  <div class="print-note">
    <span>Note: Oldest dues are settled first (FIFO) upon collection.</span>
    <span>NIICT Fee Desk &bull; www.niict.in</span>
  </div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1050,height=740');
  if (!win) {
    alert('Popup blocked! Please allow popups to print the Monthly Fee Due Register.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
};

/**
 * 1-Click Coaching-Wide Pending Fee Register PDF (A4 Landscape with Tick Box column for manual offline tracking)
 */
export const downloadMonthlyDueRegisterPdf = (report = {}, rowsOverride = null, fallbackMonth = '') => {
  const allRows = Array.isArray(rowsOverride) ? rowsOverride : (report.students || []);
  const pendingRows = allRows.filter((r) => (Number(r.totalDue) || 0) > 0);
  const targetMonth = report.targetMonth || fallbackMonth || 'Current Month';

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();

  // Header
  doc.setDrawColor(15, 43, 107);
  doc.setLineWidth(0.7);
  doc.line(10, 21, pageW - 10, 21);

  try {
    doc.addImage(NIICT_LOGO_DATA_URI, 'JPEG', 10, 5.5, 13, 13);
  } catch {
    // ignore logo load error
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 43, 107);
  doc.text('NIICT COMPUTER INSTITUTE JANGHAI', 26, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Janghai, Prayagraj (U.P.) - 212401  |  Coaching-Wide Pending Fee Checklist Register', 26, 16);

  // Right badge
  doc.setFillColor(15, 43, 107);
  doc.roundedRect(pageW - 72, 6, 62, 7.5, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`PENDING LIST: ${targetMonth.toUpperCase()}`, pageW - 41, 10.9, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Printed: ${new Date().toLocaleDateString('en-IN')} | Pending Students: ${pendingRows.length}`, pageW - 10, 17.5, { align: 'right' });

  const totPending = pendingRows.reduce((s, r) => s + (Number(r.totalDue) || 0), 0);

  const tableBody = pendingRows.map((r, idx) => {
    const monthsList = [];
    (r.previousMonthsSummary || []).forEach((m) => {
      monthsList.push(`${m.monthLabel} (Rs.${(Number(m.amount) || 0).toLocaleString('en-IN')})`);
    });
    if ((Number(r.currentMonthDue) || 0) > 0) {
      monthsList.push(`${targetMonth} (Rs.${(Number(r.currentMonthDue) || 0).toLocaleString('en-IN')})`);
    }
    const monthsText = monthsList.length > 0 ? monthsList.join(', ') : (r.totalDue > 0 ? `${targetMonth} (Rs.${(Number(r.totalDue) || 0).toLocaleString('en-IN')})` : '—');
    const totalTxt = `Rs.${(Number(r.totalDue) || 0).toLocaleString('en-IN')}`;

    return [
      '[   ]',
      String(idx + 1),
      r.rollNumber || '-',
      r.studentName || '-',
      r.fatherName || '-',
      r.phone || '-',
      r.shortCode || r.courseName || '-',
      monthsText,
      totalTxt
    ];
  });

  if (tableBody.length === 0) {
    tableBody.push(['—', '—', '—', 'All Students Clear! No Pending Fees Found.', '—', '—', '—', '—', 'Rs.0']);
  } else {
    tableBody.push([
      '',
      '',
      '',
      `TOTAL (${pendingRows.length} Pending Students)`,
      '',
      '',
      '',
      '',
      `Rs.${totPending.toLocaleString('en-IN')}`
    ]);
  }

  autoTable(doc, {
    startY: 24,
    margin: { left: 10, right: 10, bottom: 12 },
    theme: 'grid',
    headStyles: {
      fillColor: [15, 43, 107],
      textColor: [255, 255, 255],
      fontSize: 7.8,
      fontStyle: 'bold',
      halign: 'left',
      cellPadding: 2.2
    },
    styles: {
      fontSize: 7.6,
      cellPadding: 2,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 9, halign: 'center' },
      2: { cellWidth: 22, fontStyle: 'bold' },
      3: { cellWidth: 36, fontStyle: 'bold' },
      4: { cellWidth: 34 },
      5: { cellWidth: 24 },
      6: { cellWidth: 24 },
      7: { cellWidth: 'auto', textColor: [153, 27, 27] },
      8: { cellWidth: 26, halign: 'right', fontStyle: 'bold' }
    },
    head: [[
      'Tick',
      '#',
      'Roll No',
      'Student Name',
      "Father's Name",
      'Mobile',
      'Course',
      'Pending Months & Breakup',
      'Total Pending'
    ]],
    body: tableBody,
    didParseCell: (data) => {
      if (pendingRows.length > 0 && data.row.index === tableBody.length - 1) {
        data.cell.styles.fillColor = [239, 246, 255];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.textColor = [15, 43, 107];
        data.cell.styles.fontSize = 8.4;
      }
    }
  });

  const safeMonth = targetMonth.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`NIICT_All_Pending_Fees_${safeMonth}.pdf`);
};
