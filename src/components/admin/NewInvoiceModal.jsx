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
  Grid,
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
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';
import { openAdmissionFormPrintWindow } from '../../utils/admissionFormGenerator';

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
  aadhaarNumber: '',
  centerName: 'NIICT Janghai',
  batchTiming: 'Morning (09:00 AM)',
  session: '2026-2027',
  photo: '',
  monthlyFeeAmount: defaultPlan?.monthlyFee || 500
});

const NewInvoiceModal = ({
  open,
  onClose,
  coursePlans = [],
  students = [],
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
      monthlyFeeAmount: plan.monthlyFee || 500
    }));
  };

  const handleSelectExistingStudent = (student) => {
    setSelectedStudent(student);
    if (student && items.length === 1 && items[0].category === 'monthly') {
      const amt = student.monthlyFeeAmount || activeCoursePlan?.monthlyFee || Number(items[0].amount) || 500;
      setItems((prev) => prev.map((it, idx) => (idx === 0 ? { ...it, amount: String(amt) } : it)));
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
      maxWidth="md"
      fullWidth
      scroll="paper"
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit,
        sx: {
          borderRadius: '20px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2.3,
          background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.5}>
          <ReceiptLongIcon sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
              {isEdit ? `Edit Invoice • ${editInvoice.invoiceNumber}` : '+ New Fee Invoice (नई फीस इनवॉइस बनाएं)'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
              खुद तय करें फीस कौन सी है, किस महीने/तारीख की है — Paid रसीद निकालें या Pending रखें
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: '#FFFFFF' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          p: 3,
          backgroundColor: '#F8FAFC',
          overflowY: 'auto',
          flex: '1 1 auto'
        }}
      >
        {error && (
          <Alert severity="error" sx={{ mb: 2.5, borderRadius: '12px' }}>
            {error}
          </Alert>
        )}

        {/* STEP 1: STUDENT */}
        {!isEdit && (
          <Paper
            elevation={0}
            sx={{ p: 2.3, mb: 2.5, borderRadius: '14px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
              <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                1. Select Student / नया छात्र जोड़ें
              </Typography>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={studentMode}
                onChange={(e, val) => val && setStudentMode(val)}
                sx={{
                  '& .MuiToggleButton-root': {
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    px: 1.5
                  }
                }}
              >
                <ToggleButton value="existing" disabled={students.length === 0}>
                  <BadgeIcon sx={{ fontSize: 16, mr: 0.6 }} />
                  Existing Student (Roll No)
                </ToggleButton>
                <ToggleButton value="new">
                  <PersonAddIcon sx={{ fontSize: 16, mr: 0.6 }} />
                  + Add New Student
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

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
                      label="Search Roll Number / Student Name / Phone"
                      placeholder="Type Roll No, Name, or Mobile..."
                      sx={adminTheme.inputSx}
                    />
                  )}
                />
                {selectedStudent && (
                  <Box
                    sx={{
                      mt: 1.5,
                      p: 1.5,
                      borderRadius: '10px',
                      backgroundColor: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 1.5,
                      alignItems: 'center'
                    }}
                  >
                    <Chip size="small" label={selectedStudent.rollNumber} sx={{ fontWeight: 800, backgroundColor: '#1D4ED8', color: '#fff' }} />
                    <Typography variant="body2" fontWeight={700} color="#0F172A">
                      {selectedStudent.studentName} (S/O {selectedStudent.fatherName || 'N/A'})
                    </Typography>
                    <Typography variant="caption" color="#475569">
                      {selectedStudent.courseName} &bull; {selectedStudent.batchTiming || 'Regular'} &bull; {selectedStudent.phone}
                    </Typography>
                  </Box>
                )}
              </Box>
            ) : (
              <Box>
                {/* Official NIICT Form Header matching PDF */}
                <Box
                  sx={{
                    mb: 2,
                    p: 1.5,
                    borderRadius: '12px',
                    border: '1.5px solid #26436E',
                    backgroundColor: '#F8FAFC',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 1.5
                  }}
                >
                  <Box>
                    <Typography variant="subtitle2" fontWeight={800} color="#1F3D6E">
                      NIICT &mdash; COMPUTER INSTITUTE OF IT MANAGEMENT (ADMISSION FORM)
                    </Typography>
                    <Typography variant="caption" color="#475569" fontWeight={600}>
                      Udyam Registration No.: UP-03-0008358 &bull; ISO 9001:2015 Certified Institute
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<PrintIcon />}
                    onClick={handlePrintCurrentAdmissionForm}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', borderColor: '#26436E', color: '#1F3D6E', backgroundColor: '#FFFFFF' }}
                  >
                    Print Admission Form (A4)
                  </Button>
                </Box>

                <Grid container spacing={2}>
                  {/* Left: Official Form Fields */}
                  <Grid item xs={12} md={9}>
                    <Grid container spacing={1.5}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Candidate Name *"
                          value={newStudent.studentName}
                          onChange={(e) => setNewStudent((p) => ({ ...p, studentName: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Father&apos;s Name"
                          value={newStudent.fatherName}
                          onChange={(e) => setNewStudent((p) => ({ ...p, fatherName: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Mother&apos;s Name"
                          value={newStudent.motherName}
                          onChange={(e) => setNewStudent((p) => ({ ...p, motherName: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Cont. No. (Mobile Number) *"
                          value={newStudent.phone}
                          onChange={(e) => setNewStudent((p) => ({ ...p, phone: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Permanent Address"
                          value={newStudent.address}
                          onChange={(e) => setNewStudent((p) => ({ ...p, address: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          type="date"
                          label="Date of Birth"
                          InputLabelProps={{ shrink: true }}
                          value={newStudent.dateOfBirth}
                          onChange={(e) => setNewStudent((p) => ({ ...p, dateOfBirth: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          type="date"
                          label="Date of Admission"
                          InputLabelProps={{ shrink: true }}
                          value={newStudent.admissionDate}
                          onChange={(e) => setNewStudent((p) => ({ ...p, admissionDate: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Roll No (Auto if blank)"
                          value={newStudent.rollNumber}
                          onChange={(e) => setNewStudent((p) => ({ ...p, rollNumber: e.target.value }))}
                          placeholder="e.g. NIICT-101"
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={5}>
                        <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                          <InputLabel>Course *</InputLabel>
                          <Select
                            value={newStudent.coursePlanId}
                            label="Course *"
                            onChange={(e) => handleSelectNewStudentCourse(e.target.value)}
                          >
                            {coursePlans.map((plan) => (
                              <MenuItem key={plan._id} value={plan._id}>
                                {plan.courseName}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={6} sm={3.5}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Religion"
                          value={newStudent.religion}
                          onChange={(e) => setNewStudent((p) => ({ ...p, religion: e.target.value }))}
                          placeholder="Hindu / Muslim..."
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={6} sm={3.5}>
                        <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                          <InputLabel>Sex</InputLabel>
                          <Select
                            value={newStudent.sex}
                            label="Sex"
                            onChange={(e) => setNewStudent((p) => ({ ...p, sex: e.target.value }))}
                          >
                            <MenuItem value="Male">Male</MenuItem>
                            <MenuItem value="Female">Female</MenuItem>
                            <MenuItem value="Other">Other</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Educational Qualification"
                          value={newStudent.education}
                          onChange={(e) => setNewStudent((p) => ({ ...p, education: e.target.value }))}
                          placeholder="e.g. 12th, BA, B.Sc"
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Aadhaar No."
                          value={newStudent.aadhaarNumber}
                          onChange={(e) => setNewStudent((p) => ({ ...p, aadhaarNumber: e.target.value.replace(/\D/g, '').slice(0, 12) }))}
                          placeholder="12-digit Aadhaar"
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Center Name"
                          value={newStudent.centerName}
                          onChange={(e) => setNewStudent((p) => ({ ...p, centerName: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Batch / Timing"
                          value={newStudent.batchTiming}
                          onChange={(e) => setNewStudent((p) => ({ ...p, batchTiming: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Session"
                          value={newStudent.session}
                          onChange={(e) => setNewStudent((p) => ({ ...p, session: e.target.value }))}
                          sx={adminTheme.inputSx}
                        />
                      </Grid>
                    </Grid>
                  </Grid>

                  {/* Right: Passport PHOTO Box */}
                  <Grid item xs={12} md={3}>
                    <Box
                      sx={{
                        border: '2px dashed #64748B',
                        borderRadius: '12px',
                        p: 1.5,
                        height: '100%',
                        minHeight: 195,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#F8FAFC',
                        textAlign: 'center',
                        gap: 1
                      }}
                    >
                      {newStudent.photo ? (
                        <>
                          <Box
                            component="img"
                            src={newStudent.photo}
                            alt="Student"
                            sx={{ width: 105, height: 122, objectFit: 'cover', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                          />
                          <Button
                            size="small"
                            color="error"
                            onClick={() => setNewStudent((p) => ({ ...p, photo: '' }))}
                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem' }}
                          >
                            Remove Photo
                          </Button>
                        </>
                      ) : (
                        <>
                          <CameraAltIcon sx={{ fontSize: 36, color: '#94A3B8' }} />
                          <Typography variant="caption" fontWeight={700} color="#64748B">
                            PHOTO BOX
                          </Typography>
                          <Button
                            component="label"
                            size="small"
                            variant="outlined"
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', fontSize: '0.75rem' }}
                          >
                            Upload Photo
                            <input type="file" hidden accept="image/*" onChange={handlePhotoUpload} />
                          </Button>
                        </>
                      )}
                    </Box>
                  </Grid>
                </Grid>

                {/* Official Declaration & Fee Notes from PDF */}
                <Box
                  sx={{
                    mt: 2,
                    p: 1.3,
                    borderRadius: '10px',
                    backgroundColor: '#FEFCE8',
                    border: '1px solid #FDE68A'
                  }}
                >
                  <Typography variant="caption" color="#475569" display="block" sx={{ lineHeight: 1.45 }}>
                    <strong>DECLARATION:</strong> I hereby declare that the details furnished above are true and correct to the best of my knowledge and belief. I authorize sharing of the information furnished on this form with the NIICT Computer Institute, Janghai.
                  </Typography>
                  <Typography variant="caption" color="#1E3A8A" fontWeight={700} display="block" mt={0.5}>
                    नोट: एडमिशन लेने के बाद किसी भी प्रकार का शुल्क वापस नहीं किया जायेगा। &bull; हर महीने की फीस १० तारीख को जमा करें और पेनल्टी से बचें।
                  </Typography>
                </Box>
              </Box>
            )}
          </Paper>
        )}

        {/* STEP 2: DECIDE WHICH FEE & WHEN */}
        <Paper
          elevation={0}
          sx={{ p: 2.3, mb: 2.5, borderRadius: '14px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}
        >
          <Typography variant="subtitle2" fontWeight={800} color="#0F172A" mb={1.5}>
            2. Fee Month, Due Date &amp; Fee Heads (कौन सी फीस व किस महीने/तारीख की है)
          </Typography>

          <Grid container spacing={1.8} mb={2}>
            <Grid item xs={6} sm={3}>
              <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                <InputLabel>Fee Month</InputLabel>
                <Select
                  value={selectedMonth}
                  label="Fee Month"
                  onChange={(e) => handleMonthOrYearChange(e.target.value, selectedYear)}
                >
                  {MONTHS.map((m) => (
                    <MenuItem key={m} value={m}>{m}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={3}>
              <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                <InputLabel>Year</InputLabel>
                <Select
                  value={selectedYear}
                  label="Year"
                  onChange={(e) => handleMonthOrYearChange(selectedMonth, Number(e.target.value))}
                >
                  {YEARS.map((y) => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Due Date (कब तक की)"
                InputLabelProps={{ shrink: true }}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                sx={adminTheme.inputSx}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                size="small"
                label="Notes (Optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any note..."
                sx={adminTheme.inputSx}
              />
            </Grid>
          </Grid>

          {/* Quick Fee Head Buttons */}
          <Box display="flex" gap={0.8} flexWrap="wrap" alignItems="center" mb={2}>
            <Typography variant="caption" fontWeight={700} color="#64748B" mr={0.5}>
              Quick Add Fee:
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
                  cursor: 'pointer',
                  backgroundColor: '#EFF6FF',
                  color: '#1D4ED8',
                  border: '1px solid #BFDBFE',
                  '&:hover': { backgroundColor: '#DBEAFE' }
                }}
              />
            ))}
          </Box>

          {/* Dynamic Fee Items */}
          <Box display="flex" flexDirection="column" gap={1.3}>
            {items.map((it) => (
              <Box
                key={it.id}
                sx={{
                  p: 1.5,
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#F8FAFC'
                }}
              >
                <Grid container spacing={1.2} alignItems="center">
                  <Grid item xs={12} sm={2.5}>
                    <FormControl fullWidth size="small" sx={{ ...adminTheme.inputSx, backgroundColor: '#fff' }}>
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
                  </Grid>
                  <Grid item xs={12} sm={3.5}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Fee Particular *"
                      value={it.label}
                      onChange={(e) => handleUpdateItem(it.id, 'label', e.target.value)}
                      sx={{ ...adminTheme.inputSx, backgroundColor: '#fff' }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={2.2}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Month / Period"
                      value={it.monthLabel}
                      onChange={(e) => handleUpdateItem(it.id, 'monthLabel', e.target.value)}
                      placeholder="Dec 2026"
                      sx={{ ...adminTheme.inputSx, backgroundColor: '#fff' }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={1.8}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Amount (₹)"
                      inputProps={{ min: 0 }}
                      value={it.amount}
                      onChange={(e) => handleUpdateItem(it.id, 'amount', e.target.value)}
                      sx={{ ...adminTheme.inputSx, backgroundColor: '#fff' }}
                    />
                  </Grid>
                  <Grid item xs={8} sm={1.3}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Disc (₹)"
                      inputProps={{ min: 0 }}
                      value={it.discount}
                      onChange={(e) => handleUpdateItem(it.id, 'discount', e.target.value)}
                      sx={{ ...adminTheme.inputSx, backgroundColor: '#fff' }}
                    />
                  </Grid>
                  <Grid item xs={4} sm={0.7} textAlign="right">
                    <IconButton
                      size="small"
                      color="error"
                      disabled={items.length <= 1}
                      onClick={() => handleRemoveItem(it.id)}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Grid>
                </Grid>
              </Box>
            ))}
          </Box>

          <Box
            sx={{
              mt: 2,
              pt: 1.5,
              borderTop: '1px dashed #CBD5E1',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1.5
            }}
          >
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => handleQuickAddFee('other')}
              sx={{ textTransform: 'none', fontWeight: 700 }}
            >
              Add Another Fee Row
            </Button>
            <Box display="flex" gap={2.5} alignItems="center">
              {totals.discount > 0 && (
                <Typography variant="caption" color="#B45309" fontWeight={700}>
                  Discount: -{formatINR(totals.discount)}
                </Typography>
              )}
              <Typography variant="subtitle1" fontWeight={800} color="#0F2B6B">
                Invoice Total: {formatINR(totals.netTotal)}
              </Typography>
            </Box>
          </Box>
        </Paper>

        {/* STEP 3: COLLECT NOW VS PENDING */}
        {!isEdit && (
          <Paper
            elevation={0}
            sx={{ p: 2.3, borderRadius: '14px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
              <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                3. Payment Status (अभी फीस जमा कर रहे हैं या Pending रखना है?)
              </Typography>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={collectMode}
                onChange={(e, val) => val && setCollectMode(val)}
                sx={{
                  '& .MuiToggleButton-root': {
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    px: 1.6
                  }
                }}
              >
                <ToggleButton value="now" sx={{ '&.Mui-selected': { backgroundColor: '#059669', color: '#fff', '&:hover': { backgroundColor: '#047857' } } }}>
                  <CheckCircleIcon sx={{ fontSize: 16, mr: 0.6 }} />
                  Collect Payment Now (Paid Receipt)
                </ToggleButton>
                <ToggleButton value="pending" sx={{ '&.Mui-selected': { backgroundColor: '#D97706', color: '#fff', '&:hover': { backgroundColor: '#B45309' } } }}>
                  <ScheduleIcon sx={{ fontSize: 16, mr: 0.6 }} />
                  Save as Pending / Due Invoice
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            {collectMode === 'now' ? (
              <Grid container spacing={1.8}>
                <Grid item xs={12} sm={3}>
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
                        ? `Partial (Balance: ${formatINR(Math.max(0, totals.netTotal - (Number(payAmount) || 0)))})`
                        : 'Full Payment'
                    }
                    sx={adminTheme.inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="#475569" fontWeight={700} display="block" mb={0.5}>
                    Payment Mode (Cash / Online) *
                  </Typography>
                  <ToggleButtonGroup
                    fullWidth
                    size="small"
                    exclusive
                    value={paymentType}
                    onChange={(e, val) => val && setPaymentType(val)}
                  >
                    <ToggleButton
                      value="Cash"
                      sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        '&.Mui-selected': { backgroundColor: '#ECFDF5', color: '#047857', borderColor: '#10B981' }
                      }}
                    >
                      <LocalAtmIcon sx={{ fontSize: 16, mr: 0.6 }} />
                      Cash
                    </ToggleButton>
                    <ToggleButton
                      value="Online"
                      sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        '&.Mui-selected': { backgroundColor: '#EFF6FF', color: '#1D4ED8', borderColor: '#3B82F6' }
                      }}
                    >
                      <SmartphoneIcon sx={{ fontSize: 16, mr: 0.6 }} />
                      Online
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Grid>

                <Grid item xs={12} sm={2.5}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Payment Date *"
                    InputLabelProps={{ shrink: true }}
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    sx={adminTheme.inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={2.5}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Collected By *"
                    value={collectedBy}
                    onChange={(e) => setCollectedBy(e.target.value)}
                    placeholder="e.g. Sachin Sir"
                    sx={adminTheme.inputSx}
                  />
                </Grid>

                {paymentType === 'Online' && (
                  <>
                    <Grid item xs={12} sm={4}>
                      <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                        <InputLabel>Online Method</InputLabel>
                        <Select
                          value={onlineChannel}
                          label="Online Method"
                          onChange={(e) => setOnlineChannel(e.target.value)}
                        >
                          {ONLINE_CHANNELS.map((c) => (
                            <MenuItem key={c} value={c}>{c}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={8}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Transaction / UTR Ref No."
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder="UPI / Bank Ref No."
                        sx={adminTheme.inputSx}
                      />
                    </Grid>
                  </>
                )}
              </Grid>
            ) : (
              <Alert severity="info" sx={{ borderRadius: '10px' }}>
                यह इनवॉइस <strong>Pending</strong> स्टेटस के साथ सेव होगा (Balance: <strong>{formatINR(totals.netTotal)}</strong>, Due Date: <strong>{dueDate}</strong>)। जब छात्र फीस जमा करे, तब आप <strong>⋮ &rarr; Collect Payment</strong> से Cash/Online लेकर रसीद प्रिंट कर सकते हैं।
              </Alert>
            )}
          </Paper>
        )}
      </DialogContent>

      <Divider />
      <DialogActions sx={{ p: 2, px: 3, backgroundColor: '#FFFFFF', justifyContent: 'space-between', flexShrink: 0 }}>
        <Typography variant="caption" color="#64748B" fontWeight={700}>
          Net Invoice Total: <strong style={{ color: '#0F2B6B', fontSize: '0.92rem' }}>{formatINR(totals.netTotal)}</strong>
        </Typography>
        <Box display="flex" gap={1.5}>
          <Button onClick={onClose} disabled={submitting} sx={{ textTransform: 'none', fontWeight: 700, color: '#475569' }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <ReceiptLongIcon />}
            sx={{
              backgroundColor: collectMode === 'now' && !isEdit ? '#059669' : '#1D4ED8',
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '10px',
              px: 3,
              '&:hover': { backgroundColor: collectMode === 'now' && !isEdit ? '#047857' : '#1E40AF' }
            }}
          >
            {submitting
              ? 'Saving...'
              : isEdit
                ? 'Save Invoice Changes'
                : collectMode === 'now'
                  ? `Collect ${formatINR(payAmount)} & Generate Receipt`
                  : 'Create Pending Invoice'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default NewInvoiceModal;
