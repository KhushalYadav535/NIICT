/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Box,
  Paper,
  Checkbox,
  FormControlLabel,
  Alert,
  CircularProgress,
  Divider,
  Chip,
  IconButton,
  ToggleButtonGroup,
  ToggleButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import EditIcon from '@mui/icons-material/Edit';
import SchoolIcon from '@mui/icons-material/School';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];
const ONLINE_CHANNELS = ['Online', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

const FeeStudentEnrollModal = ({
  open,
  onClose,
  coursePlans = [],
  editStudent = null,
  prefillAdmission = null,
  prefillRollNumber = '',
  onSuccess
}) => {
  const isEdit = Boolean(editStudent);
  const now = new Date();

  const [form, setForm] = useState({
    rollNumber: '',
    admissionId: '',
    coursePlanId: '',
    studentName: '',
    fatherName: '',
    motherName: '',
    phone: '',
    email: '',
    address: '',
    courseName: '',
    shortCode: '',
    session: '2026-2027',
    batchTiming: 'Morning (09:00 AM)',
    admissionDate: now.toISOString().split('T')[0],
    dateOfBirth: '',
    religion: '',
    sex: 'Male',
    aadhaarNumber: '',
    education: '',
    centerName: 'NIICT Janghai',
    photo: '',
    durationMonths: 3,
    admissionFeeTotal: 0,
    admissionFeeDiscount: 0,
    bookFeeTotal: 0,
    bookFeeDiscount: 0,
    monthlyFeeAmount: 0,
    billingStatus: 'active',
    remarks: ''
  });

  // Initial fee collection options (only on create)
  const [collectNow, setCollectNow] = useState(true);
  const [collectAdm, setCollectAdm] = useState(true);
  const [admPayAmt, setAdmPayAmt] = useState('0');
  const [collectBook, setCollectBook] = useState(true);
  const [bookPayAmt, setBookPayAmt] = useState('0');
  const [collectMonth, setCollectMonth] = useState(false);
  const [monthPayAmt, setMonthPayAmt] = useState('0');
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [markBooksIssued, setMarkBooksIssued] = useState(true);

  const [paymentType, setPaymentType] = useState('Cash'); // 'Cash' | 'Online'
  const [onlineChannel, setOnlineChannel] = useState('Online');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(now.toISOString().split('T')[0]);
  const [collectedBy, setCollectedBy] = useState(
    () => localStorage.getItem('niict_fee_collector_name') || 'Admin Office'
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const findMatchingCoursePlan = useCallback(
    (courseStr) => {
      if (!courseStr || !coursePlans.length) return null;
      const q = courseStr.trim().toLowerCase();
      return (
        coursePlans.find((p) => p.courseName.toLowerCase() === q) ||
        coursePlans.find((p) => (p.shortCode || '').toLowerCase() === q) ||
        coursePlans.find(
          (p) =>
            p.courseName.toLowerCase().includes(q) ||
            q.includes((p.shortCode || '').toLowerCase())
        ) ||
        null
      );
    },
    [coursePlans]
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    const todayIso = new Date().toISOString().split('T')[0];

    if (editStudent) {
      setForm({
        rollNumber: editStudent.rollNumber || '',
        admissionId: editStudent.admissionId || '',
        coursePlanId: editStudent.coursePlanId || '',
        studentName: editStudent.studentName || '',
        fatherName: editStudent.fatherName || '',
        motherName: editStudent.motherName || '',
        phone: editStudent.phone || '',
        email: editStudent.email || '',
        address: editStudent.address || '',
        courseName: editStudent.courseName || '',
        shortCode: editStudent.shortCode || '',
        session: editStudent.session || '2026-2027',
        batchTiming: editStudent.batchTiming || '',
        admissionDate: editStudent.admissionDate
          ? new Date(editStudent.admissionDate).toISOString().split('T')[0]
          : todayIso,
        dateOfBirth: editStudent.dateOfBirth
          ? new Date(editStudent.dateOfBirth).toISOString().split('T')[0]
          : '',
        religion: editStudent.religion || '',
        sex: editStudent.sex || 'Male',
        aadhaarNumber: editStudent.aadhaarNumber || '',
        education: editStudent.education || '',
        centerName: editStudent.centerName || 'NIICT Janghai',
        photo: editStudent.photo || '',
        durationMonths: editStudent.durationMonths || 3,
        admissionFeeTotal: editStudent.admissionFee?.total ?? 0,
        admissionFeeDiscount: editStudent.admissionFee?.discount ?? 0,
        bookFeeTotal: editStudent.bookFee?.total ?? 0,
        bookFeeDiscount: editStudent.bookFee?.discount ?? 0,
        monthlyFeeAmount: editStudent.monthlyFeeAmount ?? 0,
        billingStatus: editStudent.billingStatus || 'active',
        remarks: editStudent.remarks || ''
      });
      setCollectNow(false);
    } else if (prefillAdmission) {
      const matched = findMatchingCoursePlan(prefillAdmission.course);
      const admAmt = matched?.admissionFee ?? 500;
      const bkAmt = matched?.bookFee ?? 400;
      const monAmt = matched?.monthlyFee ?? 500;

      setForm({
        rollNumber: prefillAdmission.rollNumber || prefillRollNumber || '',
        admissionId: prefillAdmission._id || '',
        coursePlanId: matched?._id || '',
        studentName: prefillAdmission.name || '',
        fatherName: prefillAdmission.fathersName || '',
        motherName: prefillAdmission.mothersName || '',
        phone: prefillAdmission.phone || '',
        email: prefillAdmission.email || '',
        address: prefillAdmission.address || '',
        courseName: matched ? matched.courseName : (prefillAdmission.course || ''),
        shortCode: matched?.shortCode || '',
        session: '2026-2027',
        batchTiming: 'Morning (09:00 AM)',
        admissionDate: prefillAdmission.dateOfAdmission
          ? new Date(prefillAdmission.dateOfAdmission).toISOString().split('T')[0]
          : todayIso,
        dateOfBirth: prefillAdmission.dateOfBirth
          ? new Date(prefillAdmission.dateOfBirth).toISOString().split('T')[0]
          : '',
        religion: prefillAdmission.religion || '',
        sex: prefillAdmission.sex || 'Male',
        aadhaarNumber: prefillAdmission.aadhaarNumber || '',
        education: prefillAdmission.education || '',
        centerName: prefillAdmission.centerName || 'NIICT Janghai',
        photo: prefillAdmission.image || '',
        durationMonths: matched?.durationMonths || 3,
        admissionFeeTotal: admAmt,
        admissionFeeDiscount: 0,
        bookFeeTotal: bkAmt,
        bookFeeDiscount: 0,
        monthlyFeeAmount: monAmt,
        remarks: 'Imported from Online Admission'
      });
      setCollectNow(true);
      setCollectAdm(true);
      setAdmPayAmt(String(admAmt));
      setCollectBook(true);
      setBookPayAmt(String(bkAmt));
      setCollectMonth(false);
      setMonthPayAmt(String(monAmt));
      setPaymentDate(todayIso);
    } else {
      const defaultPlan = coursePlans[0] || null;
      const admAmt = defaultPlan?.admissionFee ?? 500;
      const bkAmt = defaultPlan?.bookFee ?? 400;
      const monAmt = defaultPlan?.monthlyFee ?? 500;

      setForm({
        rollNumber: prefillRollNumber || '',
        admissionId: '',
        coursePlanId: defaultPlan?._id || '',
        studentName: '',
        fatherName: '',
        motherName: '',
        phone: '',
        email: '',
        address: '',
        courseName: defaultPlan?.courseName || '',
        shortCode: defaultPlan?.shortCode || '',
        session: '2026-2027',
        batchTiming: 'Morning (09:00 AM)',
        admissionDate: todayIso,
        dateOfBirth: '',
        religion: '',
        sex: 'Male',
        aadhaarNumber: '',
        education: '',
        centerName: 'NIICT Janghai',
        photo: '',
        durationMonths: defaultPlan?.durationMonths || 3,
        admissionFeeTotal: admAmt,
        admissionFeeDiscount: 0,
        bookFeeTotal: bkAmt,
        bookFeeDiscount: 0,
        monthlyFeeAmount: monAmt,
        remarks: ''
      });
      setCollectNow(true);
      setCollectAdm(true);
      setAdmPayAmt(String(admAmt));
      setCollectBook(true);
      setBookPayAmt(String(bkAmt));
      setCollectMonth(false);
      setMonthPayAmt(String(monAmt));
      setSelectedMonth(MONTHS[new Date().getMonth()]);
      setSelectedYear(new Date().getFullYear());
      setMarkBooksIssued(true);
      setPaymentType('Cash');
      setOnlineChannel('Online');
      setTransactionRef('');
      setPaymentDate(todayIso);
      setCollectedBy(localStorage.getItem('niict_fee_collector_name') || 'Admin Office');
    }
  }, [open, editStudent, prefillAdmission, prefillRollNumber, coursePlans, findMatchingCoursePlan]);

  const handleCourseSelect = (planId) => {
    const plan = coursePlans.find((p) => p._id === planId);
    if (!plan) return;
    const admAmt = plan.admissionFee || 0;
    const bkAmt = plan.bookFee || 0;
    const monAmt = plan.monthlyFee || 0;

    setForm((prev) => ({
      ...prev,
      coursePlanId: plan._id,
      courseName: plan.courseName,
      shortCode: plan.shortCode || '',
      durationMonths: plan.durationMonths || 3,
      admissionFeeTotal: admAmt,
      bookFeeTotal: bkAmt,
      monthlyFeeAmount: monAmt
    }));
    setAdmPayAmt(String(admAmt));
    setBookPayAmt(String(bkAmt));
    setMonthPayAmt(String(monAmt));
  };

  const initialPayableTotal = useMemo(() => {
    if (!collectNow || isEdit) return 0;
    let total = 0;
    if (collectAdm) total += Math.max(0, Number(admPayAmt) || 0);
    if (collectBook) total += Math.max(0, Number(bookPayAmt) || 0);
    if (collectMonth) total += Math.max(0, Number(monthPayAmt) || 0);
    return total;
  }, [collectNow, isEdit, collectAdm, admPayAmt, collectBook, bookPayAmt, collectMonth, monthPayAmt]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.studentName.trim() || !form.phone.trim() || !form.courseName.trim()) {
      setError('Student Name, Mobile Number, and Computer Course are required.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        const updated = await feeApi.updateStudent(editStudent._id, {
          studentName: form.studentName,
          fatherName: form.fatherName,
          motherName: form.motherName,
          phone: form.phone,
          email: form.email,
          address: form.address,
          batchTiming: form.batchTiming,
          session: form.session,
          dateOfBirth: form.dateOfBirth || null,
          religion: form.religion,
          sex: form.sex,
          aadhaarNumber: form.aadhaarNumber,
          education: form.education,
          centerName: form.centerName,
          photo: form.photo,
          remarks: form.remarks,
          durationMonths: Number(form.durationMonths),
          admissionFeeTotal: Number(form.admissionFeeTotal),
          admissionFeeDiscount: Number(form.admissionFeeDiscount),
          bookFeeTotal: Number(form.bookFeeTotal),
          bookFeeDiscount: Number(form.bookFeeDiscount),
          monthlyFeeAmount: Number(form.monthlyFeeAmount),
          billingStatus: form.billingStatus
        });
        onSuccess && onSuccess({ studentFee: updated, receipt: null, mode: 'edit' });
      } else {
        const initialItems = [];
        if (collectNow) {
          const aAmt = Math.max(0, Number(admPayAmt) || 0);
          const bAmt = Math.max(0, Number(bookPayAmt) || 0);
          const mAmt = Math.max(0, Number(monthPayAmt) || 0);

          if (collectAdm && aAmt > 0) {
            initialItems.push({ category: 'admission', amount: aAmt, discount: 0 });
          }
          if (collectBook && bAmt > 0) {
            initialItems.push({ category: 'book', amount: bAmt, discount: 0, markBooksIssued });
          }
          if (collectMonth && mAmt > 0) {
            const monthLabel = `${selectedMonth} ${selectedYear}`;
            initialItems.push({
              category: 'monthly',
              monthLabel,
              label: `Monthly Tuition Fee - ${monthLabel}`,
              amount: mAmt,
              discount: 0
            });
          }
        }

        if (collectNow && initialItems.length > 0 && !collectedBy.trim()) {
          setError('Please enter the name of the person collecting the fee (Collected By).');
          setSubmitting(false);
          return;
        }
        const collectorName = collectedBy.trim() || 'Admin Office';
        if (collectNow && initialItems.length > 0) {
          localStorage.setItem('niict_fee_collector_name', collectorName);
        }

        const effectiveMode = paymentType === 'Cash' ? 'Cash' : onlineChannel;

        const payload = {
          ...form,
          admissionId: form.admissionId || null,
          coursePlanId: form.coursePlanId || null,
          durationMonths: Number(form.durationMonths) || 3,
          admissionFeeTotal: Number(form.admissionFeeTotal) || 0,
          admissionFeeDiscount: Number(form.admissionFeeDiscount) || 0,
          bookFeeTotal: Number(form.bookFeeTotal) || 0,
          bookFeeDiscount: Number(form.bookFeeDiscount) || 0,
          monthlyFeeAmount: Number(form.monthlyFeeAmount) || 0,
          initialPayment: initialItems.length > 0
            ? {
                items: initialItems,
                paymentMode: effectiveMode,
                transactionRef,
                paymentDate: paymentDate || form.admissionDate,
                collectedBy: collectorName,
                remarks: 'Fee at Enrollment'
              }
            : null
        };

        const res = await feeApi.createStudent(payload);
        onSuccess && onSuccess({ studentFee: res.studentFee, receipt: res.receipt, mode: 'create' });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save student fee account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      maxWidth="md"
      fullWidth
      scroll="paper"
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit,
        sx: {
          borderRadius: '20px',
          overflow: 'hidden',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      <DialogTitle
        sx={{
          background: 'linear-gradient(135deg, #1E3A8A, #2563EB)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 2,
          px: 3,
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.5}>
          {isEdit ? <EditIcon /> : <PersonAddIcon />}
          <Box>
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
              {isEdit ? 'Edit Student Details & Course Plan' : 'Add Student & Collect Fee'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#DBEAFE' }}>
              {isEdit
                ? `Roll No: ${editStudent.rollNumber}`
                : 'Enter Roll No (if old student) or leave blank for auto Roll No, select course & collect fee'}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={() => !submitting && onClose()} sx={{ color: '#fff' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#F8FAFC', overflowY: 'auto', flex: '1 1 auto' }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2.5, borderRadius: '12px' }}>
            {error}
          </Alert>
        )}

        {/* Student Info */}
        <Paper elevation={0} sx={{ p: 2.5, mb: 2.5, borderRadius: '16px', border: '1px solid #E2E8F0' }}>
          <Typography variant="subtitle2" fontWeight={800} color="#0F172A" mb={2}>
            1. Student Details (स्टूडेंट विवरण)
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Roll Number (खाली छोड़ने पर ऑटो)"
                value={form.rollNumber}
                onChange={(e) => setForm({ ...form, rollNumber: e.target.value.toUpperCase() })}
                disabled={isEdit}
                placeholder="e.g. 101 or Auto"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Student Full Name"
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Father's Name"
                value={form.fatherName}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Mobile Number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="date"
                label="Admission Date"
                InputLabelProps={{ shrink: true }}
                value={form.admissionDate}
                onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
                disabled={isEdit}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Batch / Timing"
                value={form.batchTiming}
                onChange={(e) => setForm({ ...form, batchTiming: e.target.value })}
                placeholder="e.g. Morning 09:00 AM"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Session"
                value={form.session}
                onChange={(e) => setForm({ ...form, session: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={8}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Permanent Address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Mother's Name"
                value={form.motherName}
                onChange={(e) => setForm({ ...form, motherName: e.target.value })}
              />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="date"
                label="Date of Birth"
                InputLabelProps={{ shrink: true }}
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Religion"
                value={form.religion}
                onChange={(e) => setForm({ ...form, religion: e.target.value })}
              />
            </Grid>
            <Grid item xs={6} sm={4}>
              <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                <InputLabel>Sex</InputLabel>
                <Select value={form.sex} label="Sex" onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                  <MenuItem value="Male">Male</MenuItem>
                  <MenuItem value="Female">Female</MenuItem>
                  <MenuItem value="Other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Educational Qualification"
                value={form.education}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Aadhaar No."
                value={form.aadhaarNumber}
                onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, '').slice(0, 12) })}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Center Name"
                value={form.centerName}
                onChange={(e) => setForm({ ...form, centerName: e.target.value })}
              />
            </Grid>
          </Grid>
        </Paper>

        {/* Course & Fee Rates */}
        <Paper elevation={0} sx={{ p: 2.5, mb: 2.5, borderRadius: '16px', border: '1px solid #E2E8F0' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1}>
            <Typography variant="subtitle2" fontWeight={800} color="#0F172A" display="flex" alignItems="center" gap={1}>
              <SchoolIcon sx={{ fontSize: 18, color: '#2563EB' }} />
              2. Computer Course &amp; Fee Rates (कोर्स एवं फीस दर)
            </Typography>
          </Box>

          <Grid container spacing={2}>
            {!isEdit && (
              <Grid item xs={12} sm={8}>
                <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                  <InputLabel>Select Computer Course</InputLabel>
                  <Select
                    value={form.coursePlanId}
                    label="Select Computer Course"
                    onChange={(e) => handleCourseSelect(e.target.value)}
                  >
                    {coursePlans.map((plan) => (
                      <MenuItem key={plan._id} value={plan._id}>
                        {plan.courseName} ({plan.durationMonths} Months &bull; Monthly {formatINR(plan.monthlyFee)})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}

            <Grid item xs={12} sm={isEdit ? 8 : 4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Course Title"
                value={form.courseName}
                onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                disabled={isEdit}
                required
              />
            </Grid>

            <Grid item xs={12} sm={3}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Duration (Months)"
                inputProps={{ min: 1, max: 48 }}
                value={form.durationMonths}
                onChange={(e) => setForm({ ...form, durationMonths: e.target.value })}
                required
              />
            </Grid>

            <Grid item xs={12} sm={3}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Admission Fee (₹)"
                inputProps={{ min: 0 }}
                value={form.admissionFeeTotal}
                onChange={(e) => {
                  setForm({ ...form, admissionFeeTotal: e.target.value });
                  setAdmPayAmt(e.target.value);
                }}
              />
            </Grid>

            <Grid item xs={12} sm={3}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Book / Kit Fee (₹)"
                inputProps={{ min: 0 }}
                value={form.bookFeeTotal}
                onChange={(e) => {
                  setForm({ ...form, bookFeeTotal: e.target.value });
                  setBookPayAmt(e.target.value);
                }}
              />
            </Grid>

            <Grid item xs={12} sm={3}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Monthly Fee (₹)"
                inputProps={{ min: 0 }}
                value={form.monthlyFeeAmount}
                onChange={(e) => {
                  setForm({ ...form, monthlyFeeAmount: e.target.value });
                  setMonthPayAmt(e.target.value);
                }}
              />
            </Grid>

            {isEdit && (
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                  <InputLabel>Monthly Billing Status</InputLabel>
                  <Select
                    value={form.billingStatus || 'active'}
                    label="Monthly Billing Status"
                    onChange={(e) => setForm({ ...form, billingStatus: e.target.value })}
                  >
                    <MenuItem value="active">Active (Include in Monthly Billing)</MenuItem>
                    <MenuItem value="completed">Course Completed</MenuItem>
                    <MenuItem value="paused">Paused / On Leave</MenuItem>
                    <MenuItem value="dropped">Dropped / Left Institute</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            )}
          </Grid>
        </Paper>

        {/* Optional Instant Fee Collection & Receipt */}
        {!isEdit && (
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: '16px',
              border: collectNow ? '1.5px solid #10B981' : '1px solid #E2E8F0',
              backgroundColor: collectNow ? '#F0FDF4' : '#FFFFFF'
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={collectNow}
                    onChange={(e) => setCollectNow(e.target.checked)}
                    color="success"
                  />
                }
                label={
                  <Typography variant="subtitle2" fontWeight={800} color="#065F46">
                    3. Collect Fee &amp; Generate Receipt Now (अभी फीस जमा करें व रसीद बनाएं)
                  </Typography>
                }
              />
              {collectNow && (
                <Chip
                  icon={<ReceiptLongIcon sx={{ fontSize: 16 }} />}
                  label={`Collecting Now: ${formatINR(initialPayableTotal)}`}
                  color="success"
                  size="small"
                  sx={{ fontWeight: 800 }}
                />
              )}
            </Box>

            {collectNow && (
              <>
                <Divider sx={{ my: 1.5, borderColor: '#BBF7D0' }} />
                <Grid container spacing={2} alignItems="center">
                  {/* Admission Fee */}
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ p: 1.5, borderRadius: '12px', background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                      <FormControlLabel
                        control={<Checkbox checked={collectAdm} onChange={(e) => setCollectAdm(e.target.checked)} color="success" size="small" />}
                        label={<Typography variant="body2" fontWeight={700}>Admission Fee (एडमिशन फीस)</Typography>}
                      />
                      {collectAdm && (
                        <TextField
                          sx={{ ...adminTheme.inputSx, mt: 1 }}
                          fullWidth
                          size="small"
                          type="number"
                          label="Admission Amount (₹)"
                          inputProps={{ min: 0 }}
                          value={admPayAmt}
                          onChange={(e) => setAdmPayAmt(e.target.value)}
                        />
                      )}
                    </Box>
                  </Grid>

                  {/* Book Fee */}
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ p: 1.5, borderRadius: '12px', background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                      <FormControlLabel
                        control={<Checkbox checked={collectBook} onChange={(e) => setCollectBook(e.target.checked)} color="success" size="small" />}
                        label={<Typography variant="body2" fontWeight={700}>Book / Study Kit Fee (किताब फीस)</Typography>}
                      />
                      {collectBook && (
                        <Box mt={1}>
                          <TextField
                            sx={adminTheme.inputSx}
                            fullWidth
                            size="small"
                            type="number"
                            label="Book Amount (₹)"
                            inputProps={{ min: 0 }}
                            value={bookPayAmt}
                            onChange={(e) => setBookPayAmt(e.target.value)}
                          />
                          <FormControlLabel
                            control={<Checkbox checked={markBooksIssued} onChange={(e) => setMarkBooksIssued(e.target.checked)} color="primary" size="small" />}
                            label={<Typography variant="caption" fontWeight={700}>Books Issued ✓</Typography>}
                          />
                        </Box>
                      )}
                    </Box>
                  </Grid>

                  {/* Monthly Fee + Month Picker */}
                  <Grid item xs={12}>
                    <Box sx={{ p: 1.5, borderRadius: '12px', background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                      <FormControlLabel
                        control={<Checkbox checked={collectMonth} onChange={(e) => setCollectMonth(e.target.checked)} color="success" size="small" />}
                        label={<Typography variant="body2" fontWeight={700}>Monthly Fee (किस मंथ की फीस जमा हो रही है)</Typography>}
                      />
                      {collectMonth && (
                        <Grid container spacing={1.5} mt={0.5}>
                          <Grid item xs={12} sm={4}>
                            <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                              <InputLabel>Month</InputLabel>
                              <Select value={selectedMonth} label="Month" onChange={(e) => setSelectedMonth(e.target.value)}>
                                {MONTHS.map((m) => (
                                  <MenuItem key={m} value={m}>{m}</MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                              <InputLabel>Year</InputLabel>
                              <Select value={selectedYear} label="Year" onChange={(e) => setSelectedYear(e.target.value)}>
                                {YEARS.map((y) => (
                                  <MenuItem key={y} value={y}>{y}</MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <TextField
                              sx={adminTheme.inputSx}
                              fullWidth
                              size="small"
                              type="number"
                              label="Monthly Amount (₹)"
                              inputProps={{ min: 0 }}
                              value={monthPayAmt}
                              onChange={(e) => setMonthPayAmt(e.target.value)}
                            />
                          </Grid>
                        </Grid>
                      )}
                    </Box>
                  </Grid>

                  {/* Payment Date, Mode (Cash / Online), Collector */}
                  <Grid item xs={12} sm={4}>
                    <TextField
                      sx={adminTheme.inputSx}
                      fullWidth
                      size="small"
                      type="date"
                      label="Fee Payment Date (जमा करने की तारीख)"
                      InputLabelProps={{ shrink: true }}
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      required={collectNow && initialPayableTotal > 0}
                    />
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <ToggleButtonGroup
                      exclusive
                      fullWidth
                      size="small"
                      value={paymentType}
                      onChange={(e, v) => v && setPaymentType(v)}
                      sx={{ height: 40, backgroundColor: '#FFFFFF' }}
                    >
                      <ToggleButton value="Cash" sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { backgroundColor: '#059669', color: '#fff', '&:hover': { backgroundColor: '#047857' } } }}>
                        <LocalAtmIcon sx={{ fontSize: 16, mr: 0.6 }} /> Cash
                      </ToggleButton>
                      <ToggleButton value="Online" sx={{ fontWeight: 700, textTransform: 'none', '&.Mui-selected': { backgroundColor: '#2563EB', color: '#fff', '&:hover': { backgroundColor: '#1D4ED8' } } }}>
                        <SmartphoneIcon sx={{ fontSize: 16, mr: 0.6 }} /> Online
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Grid>

                  <Grid item xs={12} sm={4}>
                    <TextField
                      sx={adminTheme.inputSx}
                      fullWidth
                      size="small"
                      label="Collected By (किसने फीस ली)"
                      placeholder="e.g. Sachin Sir / Admin"
                      value={collectedBy}
                      onChange={(e) => setCollectedBy(e.target.value)}
                      required={collectNow && initialPayableTotal > 0}
                    />
                  </Grid>

                  {paymentType === 'Online' && (
                    <>
                      <Grid item xs={12} sm={4}>
                        <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                          <InputLabel>Online Channel</InputLabel>
                          <Select value={onlineChannel} label="Online Channel" onChange={(e) => setOnlineChannel(e.target.value)}>
                            {ONLINE_CHANNELS.map((c) => (
                              <MenuItem key={c} value={c}>{c}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={12} sm={8}>
                        <TextField
                          sx={adminTheme.inputSx}
                          fullWidth
                          size="small"
                          label="UTR / Transaction Ref No. (Optional)"
                          value={transactionRef}
                          onChange={(e) => setTransactionRef(e.target.value)}
                        />
                      </Grid>
                    </>
                  )}
                </Grid>
              </>
            )}
          </Paper>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2.5, background: '#FFFFFF', borderTop: '1px solid #E2E8F0', flexShrink: 0 }}>
        <Button onClick={() => !submitting && onClose()} sx={{ color: '#64748B', fontWeight: 600, textTransform: 'none' }}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={submitting}
          sx={{
            background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
            color: '#fff',
            fontWeight: 700,
            textTransform: 'none',
            borderRadius: '10px',
            px: 3
          }}
        >
          {submitting ? (
            <CircularProgress size={20} sx={{ color: '#fff' }} />
          ) : isEdit ? (
            'Save Changes'
          ) : collectNow && initialPayableTotal > 0 ? (
            `Save Student & Generate Receipt (${formatINR(initialPayableTotal)})`
          ) : (
            'Add Student'
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FeeStudentEnrollModal;
