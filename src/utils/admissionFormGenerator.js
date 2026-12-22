const escapeHtml = (val) => {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const formatDateDigits = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  return `${dd}${mm}${yyyy}`;
};

const formatDisplayDate = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const renderBoxes = (text = '', totalBoxes = 18) => {
  const clean = String(text || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const count = Math.max(totalBoxes, clean.length);
  const cells = [];
  for (let i = 0; i < count; i++) {
    const ch = clean[i] ? escapeHtml(clean[i]) : '';
    cells.push(`<span class="cbox">${ch}</span>`);
  }
  return `<div class="cbox-row">${cells.join('')}</div>`;
};

const renderAddressBoxes = (address = '', boxesPerLine = 22) => {
  const clean = String(address || '').toUpperCase().replace(/\s+/g, ' ').trim();
  if (!clean) {
    return renderBoxes('', boxesPerLine);
  }
  const line1 = clean.slice(0, boxesPerLine);
  const line2 = clean.slice(boxesPerLine, boxesPerLine * 2);
  let html = renderBoxes(line1, boxesPerLine);
  if (line2) {
    html += `<div style="margin-top:4px;">${renderBoxes(line2, boxesPerLine)}</div>`;
  }
  return html;
};

export const normalizeAdmissionRecord = (rec = {}) => {
  const dateAdm = rec.dateOfAdmission || rec.admissionDate || '';
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let derivedMonth = rec.admissionMonth || rec.month || '';
  if (!derivedMonth && dateAdm) {
    const dt = new Date(dateAdm);
    if (!isNaN(dt.getTime())) {
      derivedMonth = `${monthNames[dt.getMonth()]} ${dt.getFullYear()}`;
    }
  }

  return {
    rollNumber: rec.rollNumber || '',
    candidateName: rec.name || rec.studentName || rec.candidateName || '',
    fathersName: rec.fathersName || rec.fatherName || '',
    mothersName: rec.mothersName || rec.motherName || '',
    permanentAddress: rec.address || rec.permanentAddress || '',
    dateOfBirth: rec.dateOfBirth || '',
    dateOfAdmission: dateAdm,
    course: rec.shortCode || rec.course || rec.courseName || '',
    fullCourse: rec.courseName || rec.course || '',
    religion: rec.religion || '',
    sex: rec.sex || '',
    education: rec.education || rec.educationalQualification || '',
    phone: (rec.phone || rec.contactNo || '').replace(/\D/g, '').slice(-10),
    parentPhone: (rec.parentPhone || '').replace(/\D/g, '').slice(-10),
    aadhaarNumber: (rec.aadhaarNumber || '').replace(/\D/g, '').slice(0, 12),
    photo: rec.image || rec.photo || '',
    centerName: rec.centerName || 'NIICT Computer Institute Janghai',
    admissionFee: rec.admissionFeeAmount ?? rec.admissionFeeTotal ?? rec.admissionFee?.total ?? rec.admissionFee ?? '',
    admissionMonth: derivedMonth
  };
};

export const generateAdmissionFormHtml = (record = {}, options = {}) => {
  const isBlank = Boolean(options.blank);
  const data = isBlank ? normalizeAdmissionRecord({}) : normalizeAdmissionRecord(record);

  const sexShort = data.sex
    ? data.sex.toUpperCase().startsWith('M')
      ? 'M'
      : data.sex.toUpperCase().startsWith('F')
        ? 'F'
        : data.sex.slice(0, 3).toUpperCase()
    : '';

  const feeDisplay =
    !isBlank && data.admissionFee !== '' && Number(data.admissionFee) > 0
      ? `₹${Number(data.admissionFee).toLocaleString('en-IN')}`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NIICT Admission Form${data.candidateName ? ` - ${escapeHtml(data.candidateName)}` : ''}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@600;700&family=Noto+Sans:wght@400;600;700;800&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }

    body {
      background: #475569;
      font-family: 'Noto Sans', 'Noto Sans Devanagari', 'Segoe UI', Arial, sans-serif;
      color: #1e293b;
      display: flex;
      justify-content: center;
      padding: 16px 10px;
    }

    .sheet {
      width: 210mm;
      min-height: 297mm;
      background: #ffffff;
      padding: 8mm;
      box-shadow: 0 12px 32px rgba(0,0,0,0.35);
      display: flex;
      flex-direction: column;
    }

    .outer-frame {
      flex: 1;
      border: 1.8px solid #111827;
      border-radius: 14px;
      padding: 14px 20px 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      background: #ffffff;
    }

    .header {
      text-align: center;
      padding-bottom: 8px;
      border-bottom: 1.5px solid #1f2937;
      position: relative;
    }
    .brand {
      font-size: 28px;
      font-weight: 800;
      color: #111827;
      letter-spacing: 1px;
      line-height: 1.05;
    }
    .sub-brand {
      font-size: 13px;
      font-weight: 800;
      color: #111827;
      letter-spacing: 0.4px;
      margin-top: 2px;
    }
    .reg-line {
      font-size: 9.5px;
      color: #374151;
      margin-top: 2px;
      font-weight: 600;
    }
    .roll-tag {
      position: absolute;
      top: 4px;
      right: 0;
      font-size: 9.5px;
      font-weight: 800;
      color: #111827;
      border: 1px solid #374151;
      padding: 2px 8px;
      border-radius: 6px;
      background: #ffffff;
    }

    .pill-wrap {
      text-align: center;
      margin: 10px 0 12px;
    }
    .pill-title {
      display: inline-block;
      border: 1.4px solid #111827;
      border-radius: 14px;
      padding: 2.5px 18px;
      font-size: 11px;
      font-weight: 800;
      color: #111827;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      background: #ffffff;
    }

    .top-grid {
      display: flex;
      gap: 14px;
      align-items: flex-start;
    }
    .top-fields {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .photo-box {
      width: 98px;
      height: 114px;
      border: 1.5px solid #111827;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #6b7280;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.8px;
      background: #ffffff;
      overflow: hidden;
      flex-shrink: 0;
    }
    .photo-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .field-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 9px;
      flex-wrap: nowrap;
    }
    .top-fields .field-row {
      margin-top: 0;
    }
    .lbl {
      font-size: 11px;
      font-weight: 600;
      color: #111827;
      min-width: 118px;
      flex-shrink: 0;
    }
    .lbl-auto {
      font-size: 11px;
      font-weight: 600;
      color: #111827;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .cbox-row {
      display: inline-flex;
      flex-wrap: wrap;
    }
    .cbox {
      width: 18.5px;
      height: 20px;
      border: 1px solid #4b5563;
      margin-left: -1px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 10.5px;
      font-weight: 700;
      color: #000000;
      background: #ffffff;
    }
    .cbox:first-child { margin-left: 0; }

    .inline-group {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 9px;
      flex-wrap: nowrap;
    }
    .inline-pair {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .sign-row {
      display: flex;
      justify-content: space-between;
      gap: 32px;
      margin-top: 22px;
      margin-bottom: 10px;
    }
    .sign-col {
      flex: 1;
    }
    .sign-label {
      font-size: 11px;
      font-weight: 600;
      color: #111827;
      margin-bottom: 22px;
    }
    .sign-line {
      border-bottom: 1px solid #4b5563;
      width: 100%;
    }

    .decl-text {
      font-size: 10.2px;
      line-height: 1.48;
      color: #111827;
      text-align: justify;
      margin-bottom: 8px;
    }
    .hindi-note {
      text-align: center;
      font-family: 'Noto Sans Devanagari', 'Noto Sans', sans-serif;
      font-size: 10.5px;
      font-weight: 700;
      color: #111827;
      margin: 5px 0;
    }

    .cut-divider {
      border-top: 1.5px dashed #4b5563;
      margin: 10px 0 8px;
    }

    .receipt-title {
      text-align: center;
      font-size: 15px;
      font-weight: 800;
      color: #111827;
      letter-spacing: 0.8px;
      margin-bottom: 10px;
    }
    .r-line {
      display: flex;
      gap: 14px;
      margin-bottom: 9px;
      align-items: flex-end;
    }
    .r-item {
      flex: 1;
      display: flex;
      align-items: flex-end;
      gap: 6px;
      font-size: 10.5px;
      color: #111827;
      font-weight: 600;
    }
    .r-fill {
      flex: 1;
      border-bottom: 1px solid #4b5563;
      min-height: 15px;
      padding: 0 4px 1px;
      font-size: 10.5px;
      font-weight: 700;
      color: #000000;
    }

    @media print {
      @page { size: A4 portrait; margin: 6mm; }
      body { background: #fff !important; padding: 0 !important; }
      .sheet {
        width: 100% !important;
        min-height: 284mm !important;
        height: 284mm !important;
        padding: 0 !important;
        box-shadow: none !important;
      }
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="outer-frame">
      <div>
        <!-- Header -->
        <div class="header">
          ${data.rollNumber && !isBlank ? `<div class="roll-tag">Roll No: ${escapeHtml(data.rollNumber)}</div>` : ''}
          <div class="brand">NIICT</div>
          <div class="sub-brand">NIICT COMPUTER INSTITUTE JANGHAI</div>
          <div class="reg-line">Udyam Registration No.: UP-03-0008358 &nbsp;|&nbsp; ISO 9001:2015 Certified Institute</div>
        </div>

        <div class="pill-wrap">
          <span class="pill-title">ADMISSION FORM</span>
        </div>

        <!-- Candidate, Father, Mother + Photo -->
        <div class="top-grid">
          <div class="top-fields">
            <div class="field-row">
              <span class="lbl">Candidate Name</span>
              ${renderBoxes(data.candidateName, 18)}
            </div>
            <div class="field-row">
              <span class="lbl">Father&apos;s Name</span>
              ${renderBoxes(data.fathersName, 18)}
            </div>
            <div class="field-row">
              <span class="lbl">Mother&apos;s Name</span>
              ${renderBoxes(data.mothersName, 18)}
            </div>
          </div>

          <div class="photo-box">
            ${data.photo && !isBlank ? `<img src="${escapeHtml(data.photo)}" alt="Candidate Photo" />` : 'PHOTO'}
          </div>
        </div>

        <!-- Permanent Address -->
        <div class="field-row" style="align-items: flex-start; margin-top: 12px;">
          <span class="lbl" style="padding-top: 3px;">Permanent Address</span>
          <div>${renderAddressBoxes(data.permanentAddress, 21)}</div>
        </div>

        <!-- DOB & Date of Admission -->
        <div class="inline-group">
          <div class="inline-pair">
            <span class="lbl">Date of Birth</span>
            ${renderBoxes(formatDateDigits(data.dateOfBirth), 8)}
          </div>
          <div class="inline-pair">
            <span class="lbl-auto">Date of Admission</span>
            ${renderBoxes(formatDateDigits(data.dateOfAdmission), 8)}
          </div>
        </div>

        <!-- Course, Religion, Sex -->
        <div class="inline-group">
          <div class="inline-pair">
            <span class="lbl">Course</span>
            ${renderBoxes(data.course, 6)}
          </div>
          <div class="inline-pair">
            <span class="lbl-auto">Religion</span>
            ${renderBoxes(data.religion, 5)}
          </div>
          <div class="inline-pair">
            <span class="lbl-auto">Sex</span>
            ${renderBoxes(sexShort, 3)}
          </div>
        </div>

        <!-- Educational Qualification & Cont. No. -->
        <div class="inline-group">
          <div class="inline-pair">
            <span class="lbl">Educational Qualification</span>
            ${renderBoxes(data.education, 6)}
          </div>
          <div class="inline-pair">
            <span class="lbl-auto">Student No.</span>
            ${renderBoxes(data.phone, 10)}
          </div>
        </div>

        ${data.parentPhone ? `
        <div class="field-row">
          <span class="lbl">Parent Cont. No.</span>
          ${renderBoxes(data.parentPhone, 10)}
        </div>
        ` : ''}

        <!-- Aadhaar No. -->
        <div class="field-row">
          <span class="lbl">Aadhaar No.</span>
          ${renderBoxes(data.aadhaarNumber, 12)}
        </div>

        <!-- Signatures -->
        <div class="sign-row">
          <div class="sign-col">
            <div class="sign-label">Student&apos;s Signature</div>
            <div class="sign-line"></div>
          </div>
          <div class="sign-col" style="text-align: right;">
            <div class="sign-label">Signature (HOD)</div>
            <div class="sign-line"></div>
          </div>
        </div>

        <!-- Declaration -->
        <div class="pill-wrap" style="margin: 8px 0 8px;">
          <span class="pill-title">DECLARATION</span>
        </div>

        <p class="decl-text">
          I hereby declare that the details furnished above are true and correct to the best of my knowledge and belief and undertake to inform you of any changes therein, immediately. In case any of the above information is found to be false or misleading or misrepresenting, I am aware that I may be held liable for it. I hereby authorize sharing of the information furnished on this form with NIICT Computer Institute Janghai.
        </p>

        <div class="hindi-note">
          नोट: एडमिशन लेने के बाद किसी भी प्रकार का शुल्क वापस नहीं किया जायेगा।
        </div>
      </div>

      <!-- Dashed Cut Line & Tear-Off Receipt -->
      <div>
        <div class="cut-divider"></div>

        <div class="receipt-title">RECEIPT</div>

        <div class="r-line">
          <div class="r-item">
            <span>Candidate Name</span>
            <span class="r-fill">${escapeHtml(data.candidateName.toUpperCase())}</span>
          </div>
          <div class="r-item">
            <span>Father&apos;s Name</span>
            <span class="r-fill">${escapeHtml(data.fathersName.toUpperCase())}</span>
          </div>
        </div>

        <div class="r-line">
          <div class="r-item" style="flex: 0.9;">
            <span>Course</span>
            <span class="r-fill">${escapeHtml(data.fullCourse || data.course)}</span>
          </div>
          <div class="r-item" style="flex: 1.1;">
            <span>Date of Admission</span>
            <span class="r-fill">${escapeHtml(formatDisplayDate(data.dateOfAdmission))}</span>
          </div>
          <div class="r-item" style="flex: 0.9;">
            <span>Month</span>
            <span class="r-fill">${escapeHtml(data.admissionMonth)}</span>
          </div>
        </div>

        <div class="r-line">
          <div class="r-item">
            <span>Center Name</span>
            <span class="r-fill">${isBlank ? '' : escapeHtml(data.centerName)}</span>
          </div>
          <div class="r-item">
            <span>Address</span>
            <span class="r-fill">${escapeHtml(data.permanentAddress)}</span>
          </div>
          <div class="r-item" style="flex: 0.85;">
            <span>Admission Fee</span>
            <span class="r-fill">${escapeHtml(feeDisplay)}</span>
          </div>
        </div>

        <div class="r-line" style="justify-content: flex-end; margin-top: 16px; margin-bottom: 8px;">
          <div class="r-item" style="flex: 0 0 230px;">
            <span>Signature (HOD)</span>
            <span class="r-fill"></span>
          </div>
        </div>

        <div class="hindi-note">
          नोट: एडमिशन लेने के बाद किसी भी प्रकार का शुल्क वापस नहीं किया जायेगा।
        </div>
        <div class="hindi-note" style="margin-top: 2px;">
          हर महीने की फीस १० तारीख को जमा करें और पेनल्टी से बचें।
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const openAdmissionFormPrintWindow = (record = {}, options = {}) => {
  const htmlContent = generateAdmissionFormHtml(record, options);
  const win = window.open('', '_blank', 'width=920,height=1050');
  if (!win) {
    alert('Please allow popups for this site to print the Admission Form.');
    return;
  }
  win.document.open();
  win.document.write(htmlContent);
  win.document.close();

  const trigger = () => {
    try {
      win.focus();
      win.print();
    } catch (err) {
      console.error('Print trigger failed:', err);
    }
  };
  win.onload = () => setTimeout(trigger, 350);
  setTimeout(trigger, 750);
};
