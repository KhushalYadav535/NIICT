/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Autocomplete,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  Divider
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import BadgeIcon from '@mui/icons-material/Badge';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import PrintIcon from '@mui/icons-material/Print';
import adminTheme from './adminTheme';
import niictLogo from '../../assets/logo.jpg';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';
import { openAdmissionFormPrintWindow } from '../../utils/admissionFormGenerator';
import {
  FIXED_CENTER_NAME,
  RELIGION_OPTIONS,
  QUALIFICATION_OPTIONS,
  BATCH_TIMING_OPTIONS,
  buildDropdownOptions
} from '../../utils/admissionOptions';

const govtFieldSx = [
  adminTheme.inputSx,
  {
    '& .MuiOutlinedInput-root': {
      borderRadius: '6px',
      backgroundColor: '#FFFFFF'
    }
  }
];

const GovtSectionHeader = ({ partLabel, title, rightSlot }) => (
  <Box
    sx={{
      px: 2.2,
      py: 1.15,
      backgroundColor: '#FFFFFF',
      borderBottom: '1.5px solid #1E293B',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 1.5
    }}
  >
    <Box display="flex" alignItems="center" gap={1.2} flexWrap="wrap">
      <Box
        component="span"
        sx={{
          px: 1.05,
          py: 0.25,
          borderRadius: '4px',
          backgroundColor: '#FFFFFF',
          border: '1.5px solid #1E293B',
          color: '#0F172A',
          fontSize: '0.68rem',
          fontWeight: 900,
          letterSpacing: '0.07em',
          textTransform: 'uppercase'
        }}
      >
        {partLabel}
      </Box>
      <Typography
        component="div"
        variant="subtitle2"
        sx={{
          color: '#0F172A',
          fontWeight: 800,
          letterSpacing: '0.02em',
          fontSize: '0.88rem'
        }}
      >
        {title}
      </Typography>
    </Box>
    {rightSlot}
  </Box>
);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];
const FEE_CATEGORIES = [
  { value: 'monthly', label: 'Monthly Fee' },
  { value: 'admission', label: 'Admission Fee' },
  { value: 'book', label: 'Book / Study Kit' },
  { value: 'exam', label: 'Exam Fee' },
  { value: 'lab', label: 'Lab / Practical' },
  { value: 'certificate', label: 'Certificate Fee' },
  { value: 'other', label: 'Custom / Other' }
];
const ONLINE_CHANNELS = ['Online', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

const buildDefaultNewStudent = (defaultPlan, admDateIso, rollVal = '') => ({
  rollNumber: rollVal || '',
  enquiryId: '',
  studentName: '',
  fatherName: '',
  motherName: '',
  address: '',
  dateOfBirth: '',
  admissionDate: admDateIso,
  coursePlanId: defaultPlan?._id || '',
  courseName: defaultPlan?.courseName || '',
  shortCode: defaultPlan?.shortCode || '',
  religion: '',
  sex: 'Male',
  education: '',
  phone: '',
  parentPhone: '',
  aadhaarNumber: '',
  centerName: FIXED_CENTER_NAME,
  batchTiming: '09:00 AM - 10:00 AM',
  session: '2026-2027',
  photo: '',
  durationMonths: defaultPlan?.durationMonths || 3,
  admissionFeeTotal: defaultPlan?.admissionFee ?? 0,
  bookFeeTotal: defaultPlan?.bookFee ?? 0,
  monthlyFeeAmount: defaultPlan?.monthlyFee || 0,
  totalDiscountAmount: 0
});

const NewInvoiceModal = ({
  open,
  onClose,
  coursePlans = [],
  students = [],
  pendingEnquiries = [],
  preselectStudent = null,
  editInvoice = null,
  prefillRoll = '',
  initialStudentMode = 'auto',
  onSuccess
}) => {
  const isEdit = Boolean(editInvoice);
  const now = new Date();
  const todayIso = now.toISOString().split('T')[0];

  const [studentMode, setStudentMode] = useState('existing'); // 'existing' | 'new'
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [newStudent, setNewStudent] = useState(() => buildDefaultNewStudent(null, todayIso, ''));

  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [dueDate, setDueDate] = useState(todayIso);
  const [notes, setNotes] = useState('');

  const [items, setItems] = useState([
    {
      id: 1,
      category: 'monthly',
      label: `Monthly Tuition Fee - ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
      monthLabel: `${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
      amount: '500',
      discount: '0'
    }
  ]);

  // Payment mode toggle
  const [collectMode, setCollectMode] = useState('now'); // 'now' | 'pending'
  const [payAmount, setPayAmount] = useState('500');
  const [payAmountTouched, setPayAmountTouched] = useState(false);
  const [paymentType, setPaymentType] = useState('Cash'); // 'Cash' | 'Online'
  const [onlineChannel, setOnlineChannel] = useState('Online');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayIso);
  const [collectedBy, setCollectedBy] = useState(
    () => localStorage.getItem('niict_fee_collector_name') || 'Admin Office'
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const billingMonthLabel = `${selectedMonth} ${selectedYear}`;

  const activeCoursePlan = useMemo(() => {
    if (studentMode === 'existing' && selectedStudent) {
      return (
        coursePlans.find((c) => String(c._id) === String(selectedStudent.coursePlanId)) ||
        coursePlans.find((c) => c.courseName === selectedStudent.courseName) ||
        null
      );
    }
    if (newStudent.coursePlanId) {
      return coursePlans.find((c) => String(c._id) === String(newStudent.coursePlanId)) || null;
    }
    return null;
  }, [studentMode, selectedStudent, newStudent.coursePlanId, coursePlans]);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSelectedEnquiry(null);
    setPayAmountTouched(false);
    const cur = new Date();
    const curIso = cur.toISOString().split('T')[0];
    const mStr = MONTHS[cur.getMonth()];
    const yNum = cur.getFullYear();
    const mLabel = `${mStr} ${yNum}`;

    if (editInvoice) {
      const mParts = (editInvoice.billingMonth || '').split(' ');
      if (mParts.length === 2 && MONTHS.includes(mParts[0])) {
        setSelectedMonth(mParts[0]);
        setSelectedYear(Number(mParts[1]) || yNum);
      } else {
        setSelectedMonth(mStr);
        setSelectedYear(yNum);
      }
      setDueDate(editInvoice.dueDate ? new Date(editInvoice.dueDate).toISOString().split('T')[0] : curIso);
      setNotes(editInvoice.notes || '');
      setItems(
        (editInvoice.items || []).map((it, idx) => ({
          id: Date.now() + idx,
          category: it.category || 'other',
          label: it.label || '',
          monthLabel: it.monthLabel || editInvoice.billingMonth || mLabel,
          amount: String(it.amount || 0),
          discount: String(it.discount || 0)
        }))
      );
      setCollectMode('pending');
      return;
    }

    const defaultPlan = coursePlans[0] || null;
    setSelectedMonth(mStr);
    setSelectedYear(yNum);
    setDueDate(curIso);
    setNotes('');
    setCollectMode('now');
    setPaymentType('Cash');
    setOnlineChannel('Online');
    setTransactionRef('');
    setPaymentDate(curIso);

    if (preselectStudent) {
      setStudentMode('existing');
      setSelectedStudent(preselectStudent);
      const monAmt = preselectStudent.monthlyFeeAmount || 500;
      setItems([
        {
          id: Date.now(),
          category: 'monthly',
          label: `Monthly Tuition Fee - ${mLabel}`,
          monthLabel: mLabel,
          amount: String(monAmt),
          discount: '0'
        }
      ]);
      setPayAmount(String(monAmt));
    } else if (initialStudentMode === 'new' || students.length === 0 || prefillRoll) {
      setStudentMode('new');
      setSelectedStudent(null);
      setNewStudent(buildDefaultNewStudent(defaultPlan, curIso, prefillRoll || ''));
      const admAmt = defaultPlan?.admissionFee || 500;
      setItems([
        {
          id: Date.now(),
          category: 'admission',
          label: 'Admission Fee',
          monthLabel: mLabel,
          amount: String(admAmt),
          discount: '0'
        }
      ]);
      setPayAmount(String(admAmt));
    } else {
      setStudentMode('existing');
      setSelectedStudent(null);
      const monAmt = defaultPlan?.monthlyFee || 500;
      setNewStudent(buildDefaultNewStudent(defaultPlan, curIso, ''));
      setItems([
        {
          id: Date.now(),
          category: 'monthly',
          label: `Monthly Tuition Fee - ${mLabel}`,
          monthLabel: mLabel,
          amount: String(monAmt),
          discount: '0'
        }
      ]);
      setPayAmount(String(monAmt));
    }
  }, [open, editInvoice, preselectStudent, prefillRoll, initialStudentMode, students.length, coursePlans]);

  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    items.forEach((it) => {
      const a = Math.max(0, Number(it.amount) || 0);
      const d = Math.min(a, Math.max(0, Number(it.discount) || 0));
      subtotal += a;
      discount += d;
    });
    const netTotal = Math.max(0, subtotal - discount);
    return { subtotal, discount, netTotal };
  }, [items]);

  useEffect(() => {
    if (!payAmountTouched && !isEdit) {
      setPayAmount(String(totals.netTotal));
    }
  }, [totals.netTotal, payAmountTouched, isEdit]);

  const handleSelectNewStudentCourse = (planId) => {
    const plan = coursePlans.find((c) => String(c._id) === String(planId));
    if (!plan) return;
    setNewStudent((prev) => ({
      ...prev,
      coursePlanId: plan._id,
      courseName: plan.courseName,
      shortCode: plan.shortCode || '',
      durationMonths: plan.durationMonths || 3,
      admissionFeeTotal: plan.admissionFee ?? 0,
      bookFeeTotal: plan.bookFee ?? 0,
      monthlyFeeAmount: plan.monthlyFee || 0
    }));
  };

  const handleSelectExistingStudent = (student) => {
    setSelectedStudent(student);
    if (student && items.length === 1 && items[0].category === 'monthly') {
      const amt = student.monthlyFeeAmount || activeCoursePlan?.monthlyFee || Number(items[0].amount) || 500;
      setItems((prev) => prev.map((it, idx) => (idx === 0 ? { ...it, amount: String(amt) } : it)));
    }
  };

  const handleSelectWalkinEnquiry = (enq) => {
    setSelectedEnquiry(enq || null);
    if (!enq) return;
    const q = (enq.courseName || '').trim().toLowerCase();
    const matched =
      coursePlans.find((c) => c.courseName.toLowerCase() === q) ||
      coursePlans.find((c) => c.courseName.toLowerCase().includes(q) || q.includes((c.shortCode || '').toLowerCase())) ||
      null;

    setNewStudent((prev) => ({
      ...prev,
      enquiryId: enq._id || '',
      studentName: enq.name || prev.studentName,
      fatherName: enq.fatherName || prev.fatherName,
      phone: enq.phone || prev.phone,
      address: enq.address || prev.address,
      coursePlanId: matched?._id || prev.coursePlanId,
      courseName: matched ? matched.courseName : (enq.courseName || prev.courseName),
      shortCode: matched?.shortCode || prev.shortCode,
      monthlyFeeAmount: matched?.monthlyFee ?? prev.monthlyFeeAmount
    }));

    if (matched) {
      setItems((prev) => {
        if (prev.length === 1 && prev[0].category === 'admission') {
          return [{ ...prev[0], amount: String(matched.admissionFee || 500) }];
        }
        return prev;
      });
    }
  };

  const handleQuickAddFee = (category) => {
    const defaultLabels = {
      admission: 'Admission Fee',
      book: 'Book & Study Kit Fee',
      monthly: `Monthly Tuition Fee - ${billingMonthLabel}`,
      exam: `Examination Fee - ${billingMonthLabel}`,
      lab: `Lab / Practical Fee - ${billingMonthLabel}`,
      certificate: 'Certificate Fee',
      other: 'Custom Fee'
    };
    const defaultAmounts = {
      admission: activeCoursePlan?.admissionFee || 500,
      book: activeCoursePlan?.bookFee || 400,
      monthly:
        (studentMode === 'existing' ? selectedStudent?.monthlyFeeAmount : newStudent.monthlyFeeAmount) ||
        activeCoursePlan?.monthlyFee ||
        500,
      exam: 300,
      lab: 200,
      certificate: 300,
      other: 500
    };

    setItems((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        category,
        label: defaultLabels[category] || 'Fee',
        monthLabel: billingMonthLabel,
        amount: String(defaultAmounts[category] ?? 0),
        discount: '0'
      }
    ]);
  };

  const handleUpdateItem = (id, field, val) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: val } : it)));
  };

  const handleRemoveItem = (id) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const handleMonthOrYearChange = (nextMonth, nextYear) => {
    const oldLabel = `${selectedMonth} ${selectedYear}`;
    const nextLabel = `${nextMonth} ${nextYear}`;
    setSelectedMonth(nextMonth);
    setSelectedYear(nextYear);
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        monthLabel: !it.monthLabel || it.monthLabel === oldLabel ? nextLabel : it.monthLabel,
        label: it.label.includes(oldLabel) ? it.label.replace(oldLabel, nextLabel) : it.label
      }))
    );
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Student photo size should be less than 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setNewStudent((p) => ({ ...p, photo: reader.result || '' }));
    };
    reader.readAsDataURL(file);
  };

  const handlePrintCurrentAdmissionForm = () => {
    const admItem = items.find((i) => i.category === 'admission');
    openAdmissionFormPrintWindow({
      ...newStudent,
      admissionMonth: billingMonthLabel,
      admissionFeeAmount: admItem ? Number(admItem.amount) || 0 : totals.netTotal
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanItems = items
      .map((it) => ({
        category: it.category,
        label: (it.label || '').trim(),
        monthLabel: (it.monthLabel || billingMonthLabel).trim(),
        amount: Math.max(0, Number(it.amount) || 0),
        discount: Math.max(0, Number(it.discount) || 0)
      }))
      .filter((it) => it.label && it.amount > 0);

    if (cleanItems.length === 0) {
      setError('Please enter at least one fee item with a title and amount greater than ₹0.');
      return;
    }

    if (isEdit) {
      if (totals.netTotal < (editInvoice.paidAmount || 0)) {
        setError(`Net Total (${formatINR(totals.netTotal)}) cannot be less than already paid ${formatINR(editInvoice.paidAmount)}.`);
        return;
      }
      setSubmitting(true);
      try {
        const updated = await feeApi.updateInvoice(editInvoice._id, {
          billingMonth: billingMonthLabel,
          dueDate,
          items: cleanItems,
          notes
        });
        onSuccess && onSuccess({ invoice: updated, receipt: null, mode: 'edit' });
        onClose();
      } catch (err) {
        setError(err.message || 'Failed to update invoice');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (studentMode === 'existing' && !selectedStudent) {
      setError('Please search and select a student by Roll Number or Name, or switch to Add New Student.');
      return;
    }
    if (
      studentMode === 'new' &&
      (!newStudent.studentName.trim() || !newStudent.phone.trim() || !newStudent.courseName.trim())
    ) {
      setError('For a new student, Student Name, Mobile Number, and Course are required.');
      return;
    }

    const payNum = collectMode === 'now' ? Math.max(0, Number(payAmount) || 0) : 0;
    if (collectMode === 'now') {
      if (payNum <= 0) {
        setError('Enter paid amount greater than ₹0, or choose "Save as Pending Invoice".');
        return;
      }
      if (payNum > totals.netTotal) {
        setError(`Paid amount (${formatINR(payNum)}) cannot exceed net invoice total (${formatINR(totals.netTotal)}).`);
        return;
      }
      if (!collectedBy.trim()) {
        setError('Please enter who collected this fee (Collected By).');
        return;
      }
      localStorage.setItem('niict_fee_collector_name', collectedBy.trim());
    }

    const effectiveMode = paymentType === 'Cash' ? 'Cash' : onlineChannel;

    const payload = {
      studentFeeId: studentMode === 'existing' ? selectedStudent._id : null,
      newStudent: studentMode === 'new' ? newStudent : null,
      billingMonth: billingMonthLabel,
      dueDate,
      items: cleanItems,
      notes,
      collectPayment:
        collectMode === 'now'
          ? {
              collectNow: true,
              amount: payNum,
              paymentMode: effectiveMode,
              transactionRef: paymentType === 'Cash' ? '' : transactionRef,
              paymentDate,
              collectedBy: collectedBy.trim(),
              markBooksIssued: cleanItems.some((i) => i.category === 'book')
            }
          : null
    };

    setSubmitting(true);
    try {
      const res = await feeApi.createInvoice(payload);
      onSuccess && onSuccess({ ...res, mode: 'create' });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create invoice');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      fullWidth
      scroll="paper"
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit,
        sx: {
          maxWidth: '980px',
          borderRadius: '8px',
          border: '1.5px solid #1E293B',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 20px 40px -12px rgba(15, 23, 42, 0.22)'
        }
      }}
    >
      {/* Eco Ink-Saver Official Institute Letterhead */}
      <DialogTitle
        sx={{
          m: 0,
          px: 2.8,
          py: 1.8,
          backgroundColor: '#FFFFFF',
          borderBottom: '2px solid #1E293B',
          color: '#0F172A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.8}>
          <Box
            component="img"
            src={niictLogo}
            alt="NIICT Official Crest"
            sx={{
              width: 50,
              height: 50,
              borderRadius: '6px',
              backgroundColor: '#FFFFFF',
              p: 0.35,
              border: '1.5px solid #1E293B',
              objectFit: 'contain',
              flexShrink: 0
            }}
          />
          <Box>
            <Typography
              component="div"
              variant="caption"
              sx={{
                color: '#334155',
                fontWeight: 800,
                letterSpacing: '0.08em',
                fontSize: '0.67rem',
                textTransform: 'uppercase',
                mb: 0.25
              }}
            >
              GOVT. OF INDIA REGD. (UDYAM: UP-03-0008358) &bull; ISO 9001:2015 CERTIFIED INSTITUTE
            </Typography>
            <Typography
              component="div"
              variant="h6"
              sx={{
                color: '#0F172A',
                fontWeight: 800,
                letterSpacing: '0.015em',
                lineHeight: 1.2,
                fontSize: { xs: '0.98rem', sm: '1.14rem' }
              }}
            >
              {isEdit
                ? `OFFICIAL FEE INVOICE AMENDMENT • ${editInvoice.invoiceNumber}`
                : 'NIICT — OFFICIAL ADMISSION & FEE INVOICE FORM'}
            </Typography>
            <Typography
              component="div"
              variant="caption"
              sx={{ color: '#475569', fontWeight: 600, fontSize: '0.76rem', mt: 0.2 }}
            >
              NIICT Computer Institute Janghai &bull; प्रवेश पंजीकरण एवं शुल्क निर्धारण प्रपत्र
            </Typography>
          </Box>
        </Box>

        <Box display="flex" alignItems="center" gap={1.2}>
          <Box
            sx={{
              display: { xs: 'none', sm: 'block' },
              px: 1.2,
              py: 0.45,
              borderRadius: '4px',
              border: '1px solid #475569',
              backgroundColor: '#FFFFFF',
              textAlign: 'right'
            }}
          >
            <Typography component="div" variant="caption" sx={{ color: '#475569', fontWeight: 800, fontSize: '0.64rem', letterSpacing: '0.06em' }}>
              FORM REF.
            </Typography>
            <Typography component="div" variant="caption" sx={{ color: '#0F172A', fontWeight: 800, fontSize: '0.72rem' }}>
              NIICT / ADM-FEE
            </Typography>
          </Box>
          <IconButton
            onClick={onClose}
            sx={{
              color: '#0F172A',
              border: '1px solid #CBD5E1',
              borderRadius: '6px',
              p: 0.7,
              '&:hover': { backgroundColor: '#F1F5F9' }
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          p: { xs: 2, sm: 2.8 },
          backgroundColor: '#FFFFFF',
          overflowY: 'auto',
          flex: '1 1 auto'
        }}
      >
        {error && (
          <Alert severity="error" sx={{ mb: 2.2, borderRadius: '6px', border: '1px solid #FCA5A5' }}>
            {error}
          </Alert>
        )}

        {/* PART A: STUDENT ADMISSION / SELECTION */}
        {!isEdit && (
          <Paper
            elevation={0}
            sx={{
              mb: 2.5,
              borderRadius: '8px',
              border: '1.5px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              overflow: 'hidden'
            }}
          >
            <GovtSectionHeader
              partLabel="PART A"
              title="CANDIDATE ADMISSION & REGISTRATION PARTICULARS (छात्र प्रवेश विवरण)"
              rightSlot={(
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={studentMode}
                  onChange={(e, val) => val && setStudentMode(val)}
                  sx={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #94A3B8',
                    borderRadius: '6px',
                    p: 0.25,
                    '& .MuiToggleButton-root': {
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      px: 1.4,
                      py: 0.4,
                      borderRadius: '4px !important',
                      border: 'none',
                      color: '#475569',
                      '&.Mui-selected': {
                        backgroundColor: '#F1F5F9',
                        color: '#0F172A',
                        fontWeight: 800,
                        border: '1px solid #1E293B',
                        '&:hover': { backgroundColor: '#E2E8F0' }
                      }
                    }
                  }}
                >
                  <ToggleButton value="existing" disabled={students.length === 0}>
                    <BadgeIcon sx={{ fontSize: 15, mr: 0.6 }} />
                    Existing Student (Roll No)
                  </ToggleButton>
                  <ToggleButton value="new">
                    <PersonAddIcon sx={{ fontSize: 15, mr: 0.6 }} />
                    + New Student Admission
                  </ToggleButton>
                </ToggleButtonGroup>
              )}
            />

            <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
              {studentMode === 'existing' ? (
                <Box>
                  <Autocomplete
                    options={students}
                    value={selectedStudent}
                    onChange={(e, val) => handleSelectExistingStudent(val)}
                    getOptionLabel={(opt) =>
                      opt ? `${opt.rollNumber} — ${opt.studentName} (S/O ${opt.fatherName || 'N/A'}) • ${opt.courseName}` : ''
                    }
                    isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        size="small"
                        label="Search Registered Roll Number / Candidate Name / Mobile *"
                        placeholder="Type Roll No, Candidate Name, or Contact No..."
                        sx={govtFieldSx}
                      />
                    )}
                  />
                  {selectedStudent && (
                    <Box
                      sx={{
                        mt: 1.8,
                        p: 1.6,
                        borderRadius: '6px',
                        backgroundColor: '#FFFFFF',
                        border: '1.5px solid #475569',
                        borderLeft: '4px solid #1E293B',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 1.5,
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <Box display="flex" flexWrap="wrap" alignItems="center" gap={1.5}>
                        <Chip
                          size="small"
                          label={`ROLL NO: ${selectedStudent.rollNumber}`}
                          sx={{ fontWeight: 800, borderRadius: '4px', backgroundColor: '#FFFFFF', color: '#0F172A', border: '1.5px solid #1E293B', letterSpacing: '0.03em' }}
                        />
                        <Typography component="div" variant="body2" fontWeight={800} sx={{ color: '#0F172A' }}>
                          {selectedStudent.studentName} &bull; S/O {selectedStudent.fatherName || 'N/A'}
                        </Typography>
                      </Box>
                      <Typography component="div" variant="caption" fontWeight={700} sx={{ color: '#334155' }}>
                        Course: {selectedStudent.courseName} &bull; Batch: {selectedStudent.batchTiming || 'Regular'} &bull; Mob: {selectedStudent.phone}
                      </Typography>
                    </Box>
                  )}
                </Box>
              ) : (
                <Box>
                  {/* Official Sub-Banner matching Printed Admission Dossier */}
                  {pendingEnquiries.length > 0 && (
                    <Box
                      sx={{
                        mb: 2,
                        p: 1.4,
                        borderRadius: '6px',
                        border: '1.5px solid #93C5FD',
                        backgroundColor: '#EFF6FF'
                      }}
                    >
                      <Typography variant="caption" fontWeight={800} color="#1E3A8A" display="block" mb={0.8}>
                        AUTO-FILL FROM WALK-IN ENQUIRY ({pendingEnquiries.length} Pending)
                      </Typography>
                      <Autocomplete
                        options={pendingEnquiries}
                        value={selectedEnquiry}
                        onChange={(e, val) => handleSelectWalkinEnquiry(val)}
                        getOptionLabel={(opt) =>
                          opt ? `${opt.name} — ${opt.phone} • ${opt.courseName}${opt.address ? ` (${opt.address})` : ''}` : ''
                        }
                        isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            size="small"
                            label="Load Student from Walk-in Enquiry..."
                            placeholder="Search enquiry name, phone, course..."
                            sx={govtFieldSx}
                          />
                        )}
                      />
                    </Box>
                  )}

                  <Box
                    sx={{
                      mb: 2.2,
                      p: 1.5,
                      borderRadius: '6px',
                      border: '1px solid #CBD5E1',
                      borderLeft: '4px solid #1E293B',
                      backgroundColor: '#FFFFFF',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1.5
                    }}
                  >
                    <Box>
                      <Typography component="div" variant="subtitle2" fontWeight={800} sx={{ color: '#0F172A', fontSize: '0.84rem', letterSpacing: '0.02em' }}>
                        STUDENT ENROLLMENT REGISTER &mdash; OFFICIAL OFFICE ENTRY
                      </Typography>
                      <Typography component="div" variant="caption" sx={{ color: '#475569', fontWeight: 600 }}>
                        Starred (*) particulars are mandatory &bull; Leave Roll No blank for automatic Institute Roll Number allocation
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<PrintIcon />}
                      onClick={handlePrintCurrentAdmissionForm}
                      sx={{
                        textTransform: 'none',
                        fontWeight: 800,
                        borderRadius: '6px',
                        borderColor: '#1E293B',
                        color: '#0F172A',
                        backgroundColor: '#FFFFFF',
                        px: 1.6,
                        '&:hover': { backgroundColor: '#F1F5F9', borderColor: '#0F172A' }
                      }}
                    >
                      Print Admission Form (A4)
                    </Button>
                  </Box>

                  {/* Two-Column Official Layout: Form Grid Left + Passport Photograph Box Right */}
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', md: '1fr 184px' },
                      gap: 2.4,
                      alignItems: 'start'
                    }}
                  >
                    {/* Left: 12-Column CSS Grid Fields */}
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(12, minmax(0, 1fr))' },
                        gap: 1.5
                      }}
                    >
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Candidate Full Name *"
                          value={newStudent.studentName}
                          onChange={(e) => setNewStudent((p) => ({ ...p, studentName: e.target.value.toUpperCase() }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Father's Name"
                          value={newStudent.fatherName}
                          onChange={(e) => setNewStudent((p) => ({ ...p, fatherName: e.target.value.toUpperCase() }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Mother's Name"
                          value={newStudent.motherName}
                          onChange={(e) => setNewStudent((p) => ({ ...p, motherName: e.target.value.toUpperCase() }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Student Mobile No *"
                          value={newStudent.phone}
                          onChange={(e) => setNewStudent((p) => ({ ...p, phone: e.target.value.replace(/\D/g, '').slice(0, 12) }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Parent Mobile No"
                          value={newStudent.parentPhone}
                          onChange={(e) => setNewStudent((p) => ({ ...p, parentPhone: e.target.value.replace(/\D/g, '').slice(0, 12) }))}
                          sx={govtFieldSx}
                        />
                      </Box>

                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 12' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Permanent Residential Address"
                          value={newStudent.address}
                          onChange={(e) => setNewStudent((p) => ({ ...p, address: e.target.value.toUpperCase() }))}
                          sx={govtFieldSx}
                        />
                      </Box>

                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="date"
                          label="Date of Birth"
                          InputLabelProps={{ shrink: true }}
                          value={newStudent.dateOfBirth}
                          onChange={(e) => setNewStudent((p) => ({ ...p, dateOfBirth: e.target.value }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="date"
                          label="Date of Admission"
                          InputLabelProps={{ shrink: true }}
                          value={newStudent.admissionDate}
                          onChange={(e) => setNewStudent((p) => ({ ...p, admissionDate: e.target.value }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Roll No (Auto if blank)"
                          value={newStudent.rollNumber}
                          onChange={(e) => setNewStudent((p) => ({ ...p, rollNumber: e.target.value.toUpperCase() }))}
                          placeholder="e.g. NIICT1301"
                          sx={govtFieldSx}
                        />
                      </Box>

                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
                        <FormControl fullWidth size="small" sx={govtFieldSx}>
                          <InputLabel>Course Applied For *</InputLabel>
                          <Select
                            value={newStudent.coursePlanId}
                            label="Course Applied For *"
                            onChange={(e) => handleSelectNewStudentCourse(e.target.value)}
                          >
                            {coursePlans.map((plan) => (
                              <MenuItem key={plan._id} value={plan._id}>
                                {plan.courseName}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <FormControl fullWidth size="small" sx={govtFieldSx}>
                          <InputLabel>Religion</InputLabel>
                          <Select
                            value={newStudent.religion}
                            label="Religion"
                            onChange={(e) => setNewStudent((p) => ({ ...p, religion: e.target.value }))}
                          >
                            <MenuItem value=""><em>Select Religion</em></MenuItem>
                            {buildDropdownOptions(RELIGION_OPTIONS, newStudent.religion).map((r) => (
                              <MenuItem key={r} value={r}>{r}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <FormControl fullWidth size="small" sx={govtFieldSx}>
                          <InputLabel>Gender / Sex</InputLabel>
                          <Select
                            value={newStudent.sex}
                            label="Gender / Sex"
                            onChange={(e) => setNewStudent((p) => ({ ...p, sex: e.target.value }))}
                          >
                            <MenuItem value="Male">Male</MenuItem>
                            <MenuItem value="Female">Female</MenuItem>
                            <MenuItem value="Other">Other</MenuItem>
                          </Select>
                        </FormControl>
                      </Box>

                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
                        <FormControl fullWidth size="small" sx={govtFieldSx}>
                          <InputLabel>Educational Qualification</InputLabel>
                          <Select
                            value={newStudent.education}
                            label="Educational Qualification"
                            onChange={(e) => setNewStudent((p) => ({ ...p, education: e.target.value }))}
                          >
                            <MenuItem value=""><em>Select Qualification</em></MenuItem>
                            {buildDropdownOptions(QUALIFICATION_OPTIONS, newStudent.education).map((q) => (
                              <MenuItem key={q} value={q}>{q}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Aadhaar No."
                          value={newStudent.aadhaarNumber}
                          onChange={(e) => setNewStudent((p) => ({ ...p, aadhaarNumber: e.target.value.replace(/\D/g, '').slice(0, 12) }))}
                          placeholder="12-digit Aadhaar"
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Study Center Name (Fixed)"
                          value={FIXED_CENTER_NAME}
                          disabled
                          InputProps={{ readOnly: true }}
                          sx={govtFieldSx}
                        />
                      </Box>

                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
                        <FormControl fullWidth size="small" sx={govtFieldSx}>
                          <InputLabel>Batch / Timing</InputLabel>
                          <Select
                            value={newStudent.batchTiming}
                            label="Batch / Timing"
                            onChange={(e) => setNewStudent((p) => ({ ...p, batchTiming: e.target.value }))}
                          >
                            {buildDropdownOptions(BATCH_TIMING_OPTIONS, newStudent.batchTiming).map((b) => (
                              <MenuItem key={b} value={b}>{b}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Academic Session"
                          value={newStudent.session}
                          onChange={(e) => setNewStudent((p) => ({ ...p, session: e.target.value.toUpperCase() }))}
                          sx={govtFieldSx}
                        />
                      </Box>

                      {/* Course Fees & Discount Row */}
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label="Admission Fee (₹)"
                          inputProps={{ min: 0 }}
                          value={newStudent.admissionFeeTotal ?? 0}
                          onChange={(e) => setNewStudent((p) => ({ ...p, admissionFeeTotal: e.target.value }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label="Book / Kit Fee (₹)"
                          inputProps={{ min: 0 }}
                          value={newStudent.bookFeeTotal ?? 0}
                          onChange={(e) => setNewStudent((p) => ({ ...p, bookFeeTotal: e.target.value }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label="Monthly Fee (₹)"
                          inputProps={{ min: 0 }}
                          value={newStudent.monthlyFeeAmount ?? 0}
                          onChange={(e) => setNewStudent((p) => ({ ...p, monthlyFeeAmount: e.target.value }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label="Discount (₹)"
                          placeholder="0"
                          inputProps={{ min: 0 }}
                          value={newStudent.totalDiscountAmount ?? 0}
                          onChange={(e) => setNewStudent((p) => ({ ...p, totalDiscountAmount: e.target.value }))}
                          sx={govtFieldSx}
                        />
                      </Box>
                      <Box
                        sx={{
                          gridColumn: { xs: 'span 1', sm: 'span 12' },
                          p: 1,
                          borderRadius: '6px',
                          bgcolor: '#F8FAFC',
                          border: '1px solid #CBD5E1',
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 1
                        }}
                      >
                        {(() => {
                          const totalPkg =
                            Math.max(0, Number(newStudent.admissionFeeTotal) || 0) +
                            Math.max(0, Number(newStudent.bookFeeTotal) || 0) +
                            Math.max(0, Number(newStudent.monthlyFeeAmount) || 0) * Math.max(1, Number(newStudent.durationMonths) || 1);
                          const disc = Math.max(0, Number(newStudent.totalDiscountAmount) || 0);
                          const netPkg = Math.max(0, totalPkg - disc);
                          return (
                            <>
                              <Typography variant="caption" fontWeight={700} color="#475569">
                                Course Total ({newStudent.durationMonths || 3} Months): <strong>{formatINR(totalPkg)}</strong>
                                {disc > 0 ? <> &bull; Discount: <strong style={{ color: '#D97706' }}>-{formatINR(disc)}</strong></> : null}
                              </Typography>
                              <Chip
                                size="small"
                                label={`Net Fees: ${formatINR(netPkg)}`}
                                sx={{ fontWeight: 800, bgcolor: '#DCFCE7', color: '#065F46', border: '1px solid #A7F3D0' }}
                              />
                            </>
                          );
                        })()}
                      </Box>
                    </Box>

                    {/* Right: Double-Ruled Passport Photo Box */}
                    <Box
                      sx={{
                        border: '1.5px solid #1E293B',
                        borderRadius: '6px',
                        p: 1,
                        backgroundColor: '#FFFFFF'
                      }}
                    >
                      <Box
                        sx={{
                          border: '1px dashed #64748B',
                          borderRadius: '4px',
                          p: 1.4,
                          minHeight: 222,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: '#FFFFFF',
                          textAlign: 'center',
                          gap: 1
                        }}
                      >
                        <Typography
                          component="div"
                          variant="caption"
                          sx={{
                            color: '#0F172A',
                            fontWeight: 800,
                            fontSize: '0.64rem',
                            letterSpacing: '0.06em',
                            lineHeight: 1.3
                          }}
                        >
                          CANDIDATE PHOTOGRAPH
                        </Typography>
                        {newStudent.photo ? (
                          <>
                            <Box
                              component="img"
                              src={newStudent.photo}
                              alt="Student Passport Photo"
                              sx={{
                                width: 112,
                                height: 134,
                                objectFit: 'cover',
                                borderRadius: '4px',
                                border: '1.5px solid #1E293B',
                                backgroundColor: '#FFFFFF'
                              }}
                            />
                            <Button
                              size="small"
                              color="error"
                              onClick={() => setNewStudent((p) => ({ ...p, photo: '' }))}
                              sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem', py: 0.2 }}
                            >
                              Remove Photo
                            </Button>
                          </>
                        ) : (
                          <>
                            <CameraAltIcon sx={{ fontSize: 38, color: '#64748B', my: 0.5 }} />
                            <Typography component="div" variant="caption" sx={{ color: '#64748B', fontSize: '0.66rem', fontWeight: 600 }}>
                              Passport Size (3.5 x 4.5 cm)
                            </Typography>
                            <Button
                              component="label"
                              size="small"
                              variant="outlined"
                              sx={{
                                textTransform: 'none',
                                fontWeight: 800,
                                borderRadius: '6px',
                                fontSize: '0.74rem',
                                borderColor: '#1E293B',
                                color: '#0F172A',
                                backgroundColor: '#FFFFFF'
                              }}
                            >
                              Upload Photo
                              <input type="file" hidden accept="image/*" onChange={handlePhotoUpload} />
                            </Button>
                          </>
                        )}
                      </Box>
                    </Box>
                  </Box>

                  {/* Official Declaration & Fee Rules from NIICT Prospectus */}
                  <Box
                    sx={{
                      mt: 2.2,
                      p: 1.5,
                      borderRadius: '6px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #94A3B8',
                      borderLeft: '4px solid #1E293B'
                    }}
                  >
                    <Typography component="div" variant="caption" sx={{ color: '#334155', display: 'block', lineHeight: 1.5 }}>
                      <strong style={{ color: '#0F172A' }}>DECLARATION BY CANDIDATE:</strong> I hereby declare that the details furnished above are true and correct to the best of my knowledge and belief. I authorize sharing of the information furnished on this form with NIICT Computer Institute Janghai.
                    </Typography>
                    <Typography component="div" variant="caption" sx={{ color: '#0F172A', fontWeight: 800, display: 'block', mt: 0.6 }}>
                      नोट: एडमिशन लेने के बाद किसी भी प्रकार का शुल्क वापस नहीं किया जायेगा। &bull; हर महीने की फीस १० तारीख को जमा करें और पेनल्टी से बचें।
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
          </Paper>
        )}

        {/* PART B: FEE SCHEDULE & PARTICULARS TABLE */}
        <Paper
          elevation={0}
          sx={{
            mb: 2.5,
            borderRadius: '8px',
            border: '1.5px solid #CBD5E1',
            backgroundColor: '#FFFFFF',
            overflow: 'hidden'
          }}
        >
          <GovtSectionHeader
            partLabel="PART B"
            title="FEE SCHEDULE, BILLING MONTH & PARTICULARS (शुल्क मद एवं बिलिंग विवरण)"
            rightSlot={(
              <Chip
                size="small"
                label={`INVOICE TOTAL: ${formatINR(totals.netTotal)}`}
                sx={{
                  backgroundColor: '#FFFFFF',
                  color: '#0F172A',
                  border: '1px solid #1E293B',
                  fontWeight: 900,
                  borderRadius: '4px',
                  fontSize: '0.76rem',
                  letterSpacing: '0.02em'
                }}
              />
            )}
          />

          <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
                gap: 1.5,
                mb: 2
              }}
            >
              <FormControl fullWidth size="small" sx={govtFieldSx}>
                <InputLabel>Billing Fee Month</InputLabel>
                <Select
                  value={selectedMonth}
                  label="Billing Fee Month"
                  onChange={(e) => handleMonthOrYearChange(e.target.value, selectedYear)}
                >
                  {MONTHS.map((m) => (
                    <MenuItem key={m} value={m}>{m}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth size="small" sx={govtFieldSx}>
                <InputLabel>Academic Year</InputLabel>
                <Select
                  value={selectedYear}
                  label="Academic Year"
                  onChange={(e) => handleMonthOrYearChange(selectedMonth, Number(e.target.value))}
                >
                  {YEARS.map((y) => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                size="small"
                type="date"
                label="Due Date (देय तिथि)"
                InputLabelProps={{ shrink: true }}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                sx={govtFieldSx}
              />

              <TextField
                fullWidth
                size="small"
                label="Office Remarks (Optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any remark..."
                sx={govtFieldSx}
              />
            </Box>

            {/* Quick Fee Head Selector Strip */}
            <Box
              sx={{
                mb: 2,
                p: 1.2,
                borderRadius: '6px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                display: 'flex',
                gap: 0.9,
                flexWrap: 'wrap',
                alignItems: 'center'
              }}
            >
              <Typography component="span" variant="caption" sx={{ fontWeight: 800, color: '#0F172A', mr: 0.6, textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.04em' }}>
                Quick Add Fee Head:
              </Typography>
              {[
                { cat: 'admission', text: '+ Admission Fee' },
                { cat: 'book', text: '+ Book / Kit' },
                { cat: 'monthly', text: '+ Monthly Tuition' },
                { cat: 'exam', text: '+ Exam Fee' },
                { cat: 'lab', text: '+ Lab Fee' },
                { cat: 'certificate', text: '+ Certificate' },
                { cat: 'other', text: '+ Custom Fee' }
              ].map((btn) => (
                <Chip
                  key={btn.cat}
                  label={btn.text}
                  size="small"
                  onClick={() => handleQuickAddFee(btn.cat)}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.73rem',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    backgroundColor: '#FFFFFF',
                    color: '#0F172A',
                    border: '1px solid #94A3B8',
                    '&:hover': { backgroundColor: '#F1F5F9', borderColor: '#1E293B' }
                  }}
                />
              ))}
            </Box>

            {/* Structured Fee Schedule Table */}
            <Box
              sx={{
                border: '1px solid #94A3B8',
                borderRadius: '6px',
                overflow: 'hidden'
              }}
            >
              {/* Tabular Header Strip (Desktop) */}
              <Box
                sx={{
                  display: { xs: 'none', sm: 'grid' },
                  gridTemplateColumns: '2.2fr 3.3fr 2fr 1.6fr 1.2fr 40px',
                  gap: 1.2,
                  px: 1.5,
                  py: 0.9,
                  backgroundColor: '#FFFFFF',
                  borderBottom: '1.5px solid #1E293B'
                }}
              >
                {['FEE CATEGORY', 'FEE PARTICULAR / HEAD *', 'MONTH / PERIOD', 'AMOUNT (₹)', 'DISC (₹)', ''].map((col, idx) => (
                  <Typography
                    key={idx}
                    component="div"
                    variant="caption"
                    sx={{ fontWeight: 800, color: '#0F172A', fontSize: '0.68rem', letterSpacing: '0.05em' }}
                  >
                    {col}
                  </Typography>
                ))}
              </Box>

              {/* Dynamic Fee Rows */}
              {items.map((it, idx) => (
                <Box
                  key={it.id}
                  sx={{
                    p: 1.4,
                    backgroundColor: '#FFFFFF',
                    borderBottom: idx < items.length - 1 ? '1px solid #CBD5E1' : 'none',
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '2.2fr 3.3fr 2fr 1.6fr 1.2fr 40px' },
                    gap: 1.2,
                    alignItems: 'center'
                  }}
                >
                  <FormControl fullWidth size="small" sx={govtFieldSx}>
                    <InputLabel>Type</InputLabel>
                    <Select
                      value={it.category}
                      label="Type"
                      onChange={(e) => handleUpdateItem(it.id, 'category', e.target.value)}
                    >
                      {FEE_CATEGORIES.map((c) => (
                        <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    fullWidth
                    size="small"
                    label="Fee Particular *"
                    value={it.label}
                    onChange={(e) => handleUpdateItem(it.id, 'label', e.target.value)}
                    sx={govtFieldSx}
                  />

                  <TextField
                    fullWidth
                    size="small"
                    label="Month / Period"
                    value={it.monthLabel}
                    onChange={(e) => handleUpdateItem(it.id, 'monthLabel', e.target.value)}
                    placeholder="Dec 2026"
                    sx={govtFieldSx}
                  />

                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Amount (₹)"
                    inputProps={{ min: 0 }}
                    value={it.amount}
                    onChange={(e) => handleUpdateItem(it.id, 'amount', e.target.value)}
                    sx={govtFieldSx}
                  />

                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Disc (₹)"
                    inputProps={{ min: 0 }}
                    value={it.discount}
                    onChange={(e) => handleUpdateItem(it.id, 'discount', e.target.value)}
                    sx={govtFieldSx}
                  />

                  <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <IconButton
                      size="small"
                      color="error"
                      disabled={items.length <= 1}
                      onClick={() => handleRemoveItem(it.id)}
                      sx={{ borderRadius: '6px' }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              ))}
            </Box>

            <Box
              sx={{
                mt: 2,
                p: 1.4,
                borderRadius: '6px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1.5
              }}
            >
              <Button
                size="small"
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => handleQuickAddFee('other')}
                sx={{
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: '6px',
                  borderColor: '#1E293B',
                  color: '#0F172A',
                  backgroundColor: '#FFFFFF'
                }}
              >
                Add Another Fee Row
              </Button>
              <Box display="flex" gap={2.5} alignItems="center">
                {totals.discount > 0 && (
                  <Typography component="span" variant="caption" sx={{ color: '#475569', fontWeight: 800 }}>
                    Concession / Discount: -{formatINR(totals.discount)}
                  </Typography>
                )}
                <Typography component="div" variant="subtitle1" sx={{ fontWeight: 900, color: '#0F172A' }}>
                  Net Payable Total: {formatINR(totals.netTotal)}
                </Typography>
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* PART C: PAYMENT SETTLEMENT & RECEIPT MODE */}
        {!isEdit && (
          <Paper
            elevation={0}
            sx={{
              borderRadius: '8px',
              border: '1.5px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              overflow: 'hidden'
            }}
          >
            <GovtSectionHeader
              partLabel="PART C"
              title="PAYMENT SETTLEMENT & RECEIPT MODE (भुगतान एवं रसीद विवरण)"
              rightSlot={(
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={collectMode}
                  onChange={(e, val) => val && setCollectMode(val)}
                  sx={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #94A3B8',
                    borderRadius: '6px',
                    p: 0.25,
                    '& .MuiToggleButton-root': {
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      px: 1.4,
                      py: 0.4,
                      borderRadius: '4px !important',
                      border: 'none',
                      color: '#475569'
                    }
                  }}
                >
                  <ToggleButton
                    value="now"
                    sx={{ '&.Mui-selected': { backgroundColor: '#F0FDF4', color: '#166534', fontWeight: 800, border: '1px solid #166534 !important', '&:hover': { backgroundColor: '#DCFCE7' } } }}
                  >
                    <CheckCircleIcon sx={{ fontSize: 15, mr: 0.6 }} />
                    Collect Payment Now (Receipt)
                  </ToggleButton>
                  <ToggleButton
                    value="pending"
                    sx={{ '&.Mui-selected': { backgroundColor: '#F8FAFC', color: '#0F172A', fontWeight: 800, border: '1px solid #1E293B !important', '&:hover': { backgroundColor: '#F1F5F9' } } }}
                  >
                    <ScheduleIcon sx={{ fontSize: 15, mr: 0.6 }} />
                    Save as Pending / Due
                  </ToggleButton>
                </ToggleButtonGroup>
              )}
            />

            <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
              {collectMode === 'now' ? (
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(24, minmax(0, 1fr))' },
                    gap: 1.6,
                    alignItems: 'start'
                  }}
                >
                  <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Amount Paid Now (₹) *"
                      inputProps={{ min: 0, max: totals.netTotal }}
                      value={payAmount}
                      onChange={(e) => {
                        setPayAmountTouched(true);
                        setPayAmount(e.target.value);
                      }}
                      helperText={
                        Number(payAmount) < totals.netTotal
                          ? `Partial Payment (Balance: ${formatINR(Math.max(0, totals.netTotal - (Number(payAmount) || 0)))})`
                          : 'Full Settlement'
                      }
                      sx={govtFieldSx}
                    />
                  </Box>

                  <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 8' } }}>
                    <ToggleButtonGroup
                      fullWidth
                      size="small"
                      exclusive
                      value={paymentType}
                      onChange={(e, val) => val && setPaymentType(val)}
                      sx={{
                        height: 40,
                        '& .MuiToggleButton-root': {
                          borderRadius: '6px',
                          textTransform: 'none',
                          fontWeight: 800,
                          fontSize: '0.8rem'
                        }
                      }}
                    >
                      <ToggleButton
                        value="Cash"
                        sx={{
                          '&.Mui-selected': { backgroundColor: '#ECFDF5', color: '#047857', borderColor: '#10B981' }
                        }}
                      >
                        <LocalAtmIcon sx={{ fontSize: 17, mr: 0.6 }} />
                        Cash Counter
                      </ToggleButton>
                      <ToggleButton
                        value="Online"
                        sx={{
                          '&.Mui-selected': { backgroundColor: '#EFF6FF', color: '#1D4ED8', borderColor: '#3B82F6' }
                        }}
                      >
                        <SmartphoneIcon sx={{ fontSize: 17, mr: 0.6 }} />
                        Online / UPI
                      </ToggleButton>
                    </ToggleButtonGroup>
                    <Typography component="div" variant="caption" sx={{ color: '#64748B', fontWeight: 600, fontSize: '0.7rem', mt: 0.4, pl: 0.5 }}>
                      Payment Mode (Cash / Online) *
                    </Typography>
                  </Box>

                  <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 5' } }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="Receipt / Payment Date *"
                      InputLabelProps={{ shrink: true }}
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      sx={govtFieldSx}
                    />
                  </Box>

                  <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 5' } }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Collected By (Cashier) *"
                      value={collectedBy}
                      onChange={(e) => setCollectedBy(e.target.value)}
                      placeholder="e.g. Sachin Sir"
                      sx={govtFieldSx}
                    />
                  </Box>

                  {paymentType === 'Online' && (
                    <>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 10' } }}>
                        <FormControl fullWidth size="small" sx={govtFieldSx}>
                          <InputLabel>Online Payment Channel</InputLabel>
                          <Select
                            value={onlineChannel}
                            label="Online Payment Channel"
                            onChange={(e) => setOnlineChannel(e.target.value)}
                          >
                            {ONLINE_CHANNELS.map((c) => (
                              <MenuItem key={c} value={c}>{c}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Box>
                      <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 14' } }}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Transaction / UTR Reference No."
                          value={transactionRef}
                          onChange={(e) => setTransactionRef(e.target.value)}
                          placeholder="UPI / Bank Ref No."
                          sx={govtFieldSx}
                        />
                      </Box>
                    </>
                  )}
                </Box>
              ) : (
                <Alert
                  severity="info"
                  sx={{ borderRadius: '6px', border: '1px solid #93C5FD', backgroundColor: '#EFF6FF' }}
                >
                  यह इनवॉइस <strong>Pending</strong> स्टेटस के साथ सेव होगा (Balance Due: <strong>{formatINR(totals.netTotal)}</strong>, Due Date: <strong>{dueDate}</strong>)। जब छात्र फीस जमा करे, तब आप <strong>⋮ &rarr; Collect Payment</strong> से Cash/Online लेकर आधिकारिक रसीद प्रिंट कर सकते हैं।
                </Alert>
              )}
            </Box>
          </Paper>
        )}
      </DialogContent>

      <Divider />
      <DialogActions
        sx={{
          p: 2,
          px: 3,
          backgroundColor: '#FFFFFF',
          borderTop: '2px solid #1E293B',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
          <Typography component="div" variant="caption" sx={{ color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Authorized Net Total:
          </Typography>
          <Typography component="div" variant="subtitle1" sx={{ color: '#0F172A', fontWeight: 900 }}>
            {formatINR(totals.netTotal)}
          </Typography>
          {!isEdit && (
            <Chip
              size="small"
              label={collectMode === 'now' ? 'IMMEDIATE RECEIPT' : 'PENDING BILL'}
              sx={{
                borderRadius: '4px',
                fontWeight: 800,
                fontSize: '0.68rem',
                backgroundColor: '#FFFFFF',
                color: '#0F172A',
                border: '1px solid #475569'
              }}
            />
          )}
        </Box>
        <Box display="flex" gap={1.5}>
          <Button
            onClick={onClose}
            disabled={submitting}
            variant="outlined"
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: '6px',
              borderColor: '#CBD5E1',
              color: '#334155',
              px: 2.2
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <ReceiptLongIcon />}
            sx={{
              backgroundColor: collectMode === 'now' && !isEdit ? '#047857' : '#1E293B',
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '6px',
              px: 3,
              boxShadow: 'none',
              '&:hover': { backgroundColor: collectMode === 'now' && !isEdit ? '#065F46' : '#0F172A', boxShadow: 'none' }
            }}
          >
            {submitting
              ? 'Processing...'
              : isEdit
                ? 'Save Invoice Changes'
                : collectMode === 'now'
                  ? `Collect ${formatINR(payAmount)} & Issue Official Receipt`
                  : 'Generate Pending Invoice'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default NewInvoiceModal;
