/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Autocomplete,
  FormControl,
  InputLabel,
  InputAdornment,
  Select,
  MenuItem,
  Button,
  Chip,
  ToggleButtonGroup,
  ToggleButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  IconButton,
  Tooltip
} from '@mui/material';
import PaymentsIcon from '@mui/icons-material/Payments';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CategoryIcon from '@mui/icons-material/Category';
import NotesIcon from '@mui/icons-material/Notes';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import { formatINR, buildWhatsAppSummaryText } from '../../utils/feeReceiptGenerator';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];
const ONLINE_CHANNELS = ['Online', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];
const FEE_CATEGORIES = [
  { value: 'monthly', label: 'Monthly Tuition Fee' },
  { value: 'admission', label: 'Admission Fee' },
  { value: 'book', label: 'Book / Study Kit Fee' },
  { value: 'exam', label: 'Exam Fee' },
  { value: 'other', label: 'Other / Custom Fee' }
];
const QUICK_AMOUNTS = [500, 1000, 1500, 2000];

const resolveStudentMonthlyRate = (stu, coursePlans = [], catalogCourses = []) => {
  if (!stu) return 0;
  const stuMonthly = Number(stu.monthlyFeeAmount) || 0;
  if (stuMonthly > 0) return stuMonthly;

  const sShort = String(stu.shortCode || '').trim().toUpperCase();
  const sName = String(stu.courseName || '').trim().toLowerCase();

  const plan =
    coursePlans.find((p) => stu.coursePlanId && String(p._id) === String(stu.coursePlanId)) ||
    coursePlans.find((p) => (p.courseName || '').trim().toLowerCase() === sName) ||
    coursePlans.find((p) => sShort && (p.shortCode || '').trim().toUpperCase() === sShort);
  if (plan && (Number(plan.monthlyFee) || 0) > 0) return Number(plan.monthlyFee);

  const course =
    catalogCourses.find((c) => plan?.courseId && String(c._id) === String(plan.courseId)) ||
    catalogCourses.find((c) => (c.title || '').trim().toLowerCase() === sName);
  if (course) {
    if ((Number(course.monthlyFee) || 0) > 0) return Number(course.monthlyFee);
    const totalPrice = Number(String(course.price || '').replace(/[^0-9.]/g, '')) || 0;
    const dur = Math.max(1, Number(stu.durationMonths) || Number(course.durationMonths) || Number(plan?.durationMonths) || 3);
    if (totalPrice > 0) return Math.round(totalPrice / dur);
  }
  return 0;
};

const FeeLedgerQuickView = ({
  students = [],
  coursePlans = [],
  catalogCourses = [],
  recentReceipts = [],
  onPaymentSuccess,
  onViewReceipt,
  onEditReceipt,
  onDeleteReceipt,
  onOpenFullHistory
}) => {
  const now = new Date();
  const todayIso = now.toISOString().split('T')[0];

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetail, setStudentDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [category, setCategory] = useState('monthly');
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [multiMonthMode, setMultiMonthMode] = useState(false);
  const [selectedMonths, setSelectedMonths] = useState([`${MONTHS[now.getMonth()]} ${now.getFullYear()}`]);
  const [multiMonthEntries, setMultiMonthEntries] = useState({});
  const [customLabel, setCustomLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [discount, setDiscount] = useState('0');
  const [treatAsFull, setTreatAsFull] = useState(false);
  const [paymentType, setPaymentType] = useState('Cash');
  const [onlineChannel, setOnlineChannel] = useState('Online');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayIso);
  const [collectedBy, setCollectedBy] = useState(
    () => localStorage.getItem('niict_fee_collector_name') || 'Admin Office'
  );
  const [remarks, setRemarks] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const billingMonthLabel = `${selectedMonth} ${selectedYear}`;

  const fetchDetail = useCallback(async (stu) => {
    if (!stu?._id) {
      setStudentDetail(null);
      return;
    }
    setLoadingDetail(true);
    try {
      const detail = await feeApi.getStudentDetail(stu._id);
      setStudentDetail(detail);

      const freshStu = detail?.studentFee || stu;
      const resolvedRate = resolveStudentMonthlyRate(freshStu, coursePlans, catalogCourses);

      const openInvs = (detail?.invoices || []).filter(
        (i) => i.status !== 'cancelled' && (Number(i.balanceAmount) || 0) > 0
      );

      if (openInvs.length > 0) {
        const oldest = openInvs[0];
        const parts = (oldest.billingMonth || '').split(' ');
        if (parts.length === 2 && MONTHS.includes(parts[0])) {
          setSelectedMonth(parts[0]);
          setSelectedYear(Number(parts[1]) || new Date().getFullYear());
        }
        setAmount(String(oldest.balanceAmount || resolvedRate || ''));
        setCategory(oldest.items?.[0]?.category || 'monthly');
      } else {
        setAmount(resolvedRate > 0 ? String(resolvedRate) : '');
        setCategory('monthly');
      }
      setDiscount('0');
    } catch (err) {
      console.error('Failed to fetch student detail:', err);
    } finally {
      setLoadingDetail(false);
    }
  }, [coursePlans, catalogCourses]);

  useEffect(() => {
    setError('');
    setSuccessMsg('');
    setTreatAsFull(false);
    setMultiMonthMode(false);
    setMultiMonthEntries({});
    setDiscount('0');
    if (selectedStudent) {
      const fresh = students.find((s) => String(s._id) === String(selectedStudent._id)) || selectedStudent;
      fetchDetail(fresh);
    } else {
      setStudentDetail(null);
      setAmount('');
    }
  }, [selectedStudent, fetchDetail, students]);

  const openInvoices = useMemo(() => {
    return (studentDetail?.invoices || []).filter(
      (i) => i.status !== 'cancelled' && (Number(i.balanceAmount) || 0) > 0
    );
  }, [studentDetail]);

  const totalPendingDue = useMemo(
    () => openInvoices.reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0),
    [openInvoices]
  );

  const displayedReceipts = useMemo(() => {
    if (studentDetail?.receipts) return studentDetail.receipts;
    return recentReceipts.slice(0, 8);
  }, [studentDetail, recentReceipts]);

  const activeStu = studentDetail?.studentFee || selectedStudent;
  const monthlyRate = useMemo(
    () => resolveStudentMonthlyRate(activeStu, coursePlans, catalogCourses),
    [activeStu, coursePlans, catalogCourses]
  );

  const getMonthFeeAmount = useCallback((mLabel) => {
    const matchedInv = openInvoices.find(
      (inv) => (inv.billingMonth || '').toLowerCase() === mLabel.toLowerCase()
    );
    if (matchedInv) return Number(matchedInv.balanceAmount) || 0;
    return monthlyRate;
  }, [openInvoices, monthlyRate]);

  const paidMonthLabels = useMemo(() => {
    const set = new Set();
    (studentDetail?.studentFee?.monthlyInstallments || []).forEach((inst) => {
      if (inst.status === 'paid' && inst.monthLabel) {
        set.add(inst.monthLabel.toLowerCase());
      }
    });
    return set;
  }, [studentDetail]);

  const syncMultiTotalFromEntries = (monthsList, entriesMap) => {
    const totalPay = monthsList.reduce((sum, lbl) => {
      const e = entriesMap[lbl];
      return sum + Math.max(0, Number(e?.amount ?? getMonthFeeAmount(lbl)) || 0);
    }, 0);
    const totalDisc = monthsList.reduce((sum, lbl) => {
      const e = entriesMap[lbl];
      return sum + Math.max(0, Number(e?.discount ?? 0) || 0);
    }, 0);
    setAmount(monthsList.length > 0 ? String(totalPay) : '');
    setDiscount(String(totalDisc));
  };

  const handleToggleMultiMonth = (mLabel) => {
    setSelectedMonths((prev) => {
      const exists = prev.includes(mLabel);
      const next = exists ? prev.filter((x) => x !== mLabel) : [...prev, mLabel];
      setMultiMonthEntries((prevEntries) => {
        const nextEntries = { ...prevEntries };
        if (!exists && !nextEntries[mLabel]) {
          nextEntries[mLabel] = { amount: String(getMonthFeeAmount(mLabel)), discount: '0' };
        }
        syncMultiTotalFromEntries(next, nextEntries);
        return nextEntries;
      });
      return next;
    });
  };

  const handleUpdateMonthEntryField = (mLabel, field, value) => {
    setMultiMonthEntries((prevEntries) => {
      const current = prevEntries[mLabel] || { amount: String(getMonthFeeAmount(mLabel)), discount: '0' };
      const nextEntries = {
        ...prevEntries,
        [mLabel]: { ...current, [field]: value }
      };
      syncMultiTotalFromEntries(selectedMonths, nextEntries);
      return nextEntries;
    });
  };

  const handleSwitchMonthMode = (isMulti) => {
    setMultiMonthMode(isMulti);
    if (isMulti) {
      const initialList = selectedMonths.length > 0 ? selectedMonths : [billingMonthLabel];
      setSelectedMonths(initialList);
      const nextEntries = {};
      initialList.forEach((lbl) => {
        nextEntries[lbl] = { amount: String(getMonthFeeAmount(lbl)), discount: '0' };
      });
      setMultiMonthEntries(nextEntries);
      syncMultiTotalFromEntries(initialList, nextEntries);
    } else {
      setAmount(String(getMonthFeeAmount(billingMonthLabel)));
      setDiscount('0');
    }
  };

  const handlePickPendingChip = (inv) => {
    const parts = (inv.billingMonth || '').split(' ');
    if (parts.length === 2 && MONTHS.includes(parts[0])) {
      setSelectedMonth(parts[0]);
      setSelectedYear(Number(parts[1]) || new Date().getFullYear());
    }
    setMultiMonthMode(false);
    setCategory(inv.items?.[0]?.category || 'monthly');
    setAmount(String(inv.balanceAmount || 0));
    setDiscount('0');
    setTreatAsFull(false);
  };

  const handlePickAllPending = () => {
    if (openInvoices.length === 0) return;
    const allLabels = openInvoices
      .map((i) => i.billingMonth)
      .filter(Boolean);
    if (allLabels.length > 1) {
      setCategory('monthly');
      setMultiMonthMode(true);
      setSelectedMonths(allLabels);
      const nextEntries = {};
      allLabels.forEach((lbl) => {
        nextEntries[lbl] = { amount: String(getMonthFeeAmount(lbl)), discount: '0' };
      });
      setMultiMonthEntries(nextEntries);
      setAmount(String(totalPendingDue));
      setDiscount('0');
      setTreatAsFull(false);
      return;
    }
    const latest = openInvoices[openInvoices.length - 1];
    const parts = (latest.billingMonth || '').split(' ');
    if (parts.length === 2 && MONTHS.includes(parts[0])) {
      setSelectedMonth(parts[0]);
      setSelectedYear(Number(parts[1]) || new Date().getFullYear());
    }
    setCategory('monthly');
    setAmount(String(totalPendingDue));
    setDiscount('0');
    setTreatAsFull(false);
  };

  const handleWhatsAppReceipt = (rcp) => {
    const phone10 = (rcp.phone || selectedStudent?.phone || '').replace(/\D/g, '').slice(-10);
    const text = buildWhatsAppSummaryText(rcp);
    const url = phone10.length === 10
      ? `https://wa.me/91${phone10}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!selectedStudent) {
      setError('Please search and select an existing student by Name or Roll Number.');
      return;
    }

    const payAmt = Math.max(0, Number(amount) || 0);
    if (payAmt <= 0) {
      setError('Please enter a fee amount greater than ₹0.');
      return;
    }
    if (!collectedBy.trim()) {
      setError('Please enter who collected the fee (Collected By).');
      return;
    }

    const isMultiMonthly = category === 'monthly' && multiMonthMode;
    if (isMultiMonthly && selectedMonths.length === 0) {
      setError('Please select at least 1 month for fee collection.');
      return;
    }

    const effectiveMonthLabels = isMultiMonthly ? selectedMonths : [billingMonthLabel];
    const monthBreakup = isMultiMonthly
      ? selectedMonths.map((lbl) => {
          const entry = multiMonthEntries[lbl];
          return {
            monthLabel: lbl,
            amount: Math.max(0, Number(entry?.amount ?? getMonthFeeAmount(lbl)) || 0),
            discount: Math.max(0, Number(entry?.discount ?? 0) || 0)
          };
        })
      : [];
    const displayPeriod = effectiveMonthLabels.join(', ');

    const collectorName = collectedBy.trim();
    localStorage.setItem('niict_fee_collector_name', collectorName);
    const effectiveMode = paymentType === 'Cash' ? 'Cash' : onlineChannel;

    setSubmitting(true);
    try {
      const res = await feeApi.quickCollectLedger({
        studentFeeId: selectedStudent._id,
        monthLabel: effectiveMonthLabels[0],
        monthLabels: effectiveMonthLabels,
        monthBreakup,
        category,
        customLabel: customLabel.trim(),
        amount: payAmt,
        discount: Math.max(0, Number(discount) || 0),
        treatAsFullPayment: treatAsFull,
        paymentMode: effectiveMode,
        transactionRef: paymentType === 'Cash' ? '' : transactionRef.trim(),
        paymentDate,
        collectedBy: collectorName,
        remarks: remarks.trim()
      });

      setSuccessMsg(
        `Collected ${formatINR(payAmt)} for ${selectedStudent.studentName} (${displayPeriod}) — Receipt ${res?.receipt?.receiptNumber || ''} generated!`
      );
      setRemarks('');
      setTransactionRef('');
      setCustomLabel('');
      setDiscount('0');
      setTreatAsFull(false);

      await fetchDetail(selectedStudent);
      onPaymentSuccess && onPaymentSuccess(res);
    } catch (err) {
      setError(err.message || 'Fee collection failed');
    } finally {
      setSubmitting(false);
    }
  };

  const numAmount = Math.max(0, Number(amount) || 0);
  const hasExistingMonthInvoice = openInvoices.some(
    (inv) => (inv.billingMonth || '').toLowerCase() === billingMonthLabel.toLowerCase()
  );
  const showPartialHint =
    selectedStudent &&
    category === 'monthly' &&
    !hasExistingMonthInvoice &&
    monthlyRate > 0 &&
    numAmount > 0 &&
    numAmount < monthlyRate;

  return (
    <Box display="flex" flexDirection="column" gap={2.4}>
      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ borderRadius: '12px' }}>
          {error}
        </Alert>
      )}
      {successMsg && (
        <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ borderRadius: '12px' }}>
          {successMsg}
        </Alert>
      )}

      {/* QUICK FEE COLLECTION FORM */}
      <Paper
        component="form"
        onSubmit={handleSubmit}
        elevation={0}
        sx={{
          borderRadius: '18px',
          border: '1px solid #CBD5E1',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 8px 28px -8px rgba(15, 23, 42, 0.08)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
          {/* Card Header */}
          <Box
            sx={{
              px: 2.5,
              py: 1.65,
              background: 'linear-gradient(135deg, #0F2B6B 0%, #1E3A8A 65%, #1D4ED8 100%)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5
            }}
          >
            <Box display="flex" alignItems="center" gap={1.4}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: '11px',
                  bgcolor: 'rgba(255, 255, 255, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <PaymentsIcon sx={{ fontSize: 21, color: '#34D399' }} />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.2 }}>
                  Collect Student Fee
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.82)' }}>
                  Instant receipt &amp; auto-sync across invoices, dues &amp; ledger
                </Typography>
              </Box>
            </Box>
            {selectedStudent && (
              <Chip
                size="small"
                label={selectedStudent.rollNumber}
                sx={{ fontWeight: 800, bgcolor: 'rgba(255,255,255,0.18)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.35)' }}
              />
            )}
          </Box>

          {/* Form Sections Body */}
          <Box sx={{ p: { xs: 2, sm: 2.5 }, flex: 1, display: 'flex', flexDirection: 'column', gap: 1.8 }}>
            {/* Section 1: Student Search Box */}
            <Box
              sx={{
                p: 1.8,
                borderRadius: '14px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0'
              }}
            >
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                <Typography variant="caption" fontWeight={800} color="#1E3A8A" sx={{ letterSpacing: '0.05em' }}>
                  1. FIND STUDENT
                </Typography>
                <Typography variant="caption" color="#64748B">
                  Search by Roll No, Name or Mobile
                </Typography>
              </Box>
              <Autocomplete
                options={students}
                value={selectedStudent}
                onChange={(e, val) => setSelectedStudent(val)}
                getOptionLabel={(opt) =>
                  opt
                    ? `${opt.rollNumber} — ${opt.studentName} (${opt.courseName})`
                    : ''
                }
                isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
                noOptionsText={
                  students.length === 0
                    ? 'No students enrolled yet — add a student via New Student'
                    : 'No matching student found'
                }
                renderOption={(props, opt) => (
                  <li {...props} key={opt._id}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" width="100%" gap={1}>
                      <Box>
                        <Typography variant="body2" fontWeight={700} color="#0F172A">
                          {opt.studentName}
                          <Chip
                            size="small"
                            label={opt.rollNumber}
                            sx={{ ml: 1, height: 19, fontSize: '0.67rem', fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8' }}
                          />
                        </Typography>
                        <Typography variant="caption" color="#64748B">
                          S/O {opt.fatherName || 'N/A'} &bull; {opt.courseName} &bull; {opt.phone}
                        </Typography>
                      </Box>
                      {(opt.liveInvoiceDue || 0) > 0 && (
                        <Chip
                          size="small"
                          label={`Due ${formatINR(opt.liveInvoiceDue)}`}
                          sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800, bgcolor: '#FEE2E2', color: '#DC2626' }}
                        />
                      )}
                    </Box>
                  </li>
                )}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                    placeholder="Type Roll No (e.g. NIICT-F26-0001) or Student Name..."
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <SearchIcon sx={{ color: '#2563EB', fontSize: 19, ml: 0.4, mr: 0.8 }} />
                          {params.InputProps.startAdornment}
                        </>
                      )
                    }}
                    sx={{
                      ...adminTheme.inputSx,
                      '& .MuiOutlinedInput-root': {
                        ...adminTheme.inputSx['& .MuiOutlinedInput-root'],
                        backgroundColor: '#FFFFFF'
                      }
                    }}
                  />
                )}
              />

              {!selectedStudent && students.length > 0 && (
                <Box mt={1.1} display="flex" gap={0.7} flexWrap="wrap" alignItems="center">
                  <Typography variant="caption" color="#64748B" fontWeight={700}>
                    Quick pick:
                  </Typography>
                  {students.slice(0, 4).map((s) => (
                    <Chip
                      key={s._id}
                      size="small"
                      label={`${s.studentName} (${s.rollNumber})`}
                      onClick={() => setSelectedStudent(s)}
                      sx={{
                        height: 24,
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        bgcolor: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        '&:hover': { bgcolor: '#EFF6FF', borderColor: '#93C5FD', color: '#1D4ED8' }
                      }}
                    />
                  ))}
                </Box>
              )}

              {selectedStudent && (
                <Box mt={1.2} display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1}>
                  <Box display="flex" flexWrap="wrap" alignItems="center" gap={0.8}>
                    <Chip size="small" label={`Rate: ${formatINR(monthlyRate)}/mo`} sx={{ fontWeight: 700, bgcolor: '#EFF6FF', color: '#1D4ED8' }} />
                    <Chip size="small" label={`Paid: ${formatINR(activeStu?.totalPaid ?? 0)}`} sx={{ fontWeight: 700, bgcolor: '#ECFDF5', color: '#047857' }} />
                    <Chip
                      size="small"
                      label={`Pending: ${formatINR(totalPendingDue)}`}
                      sx={{
                        fontWeight: 700,
                        bgcolor: totalPendingDue > 0 ? '#FEE2E2' : '#ECFDF5',
                        color: totalPendingDue > 0 ? '#DC2626' : '#047857'
                      }}
                    />
                    {loadingDetail ? (
                      <CircularProgress size={15} />
                    ) : (
                      openInvoices.map((inv) => (
                        <Chip
                          key={inv._id}
                          size="small"
                          label={`Fill ${inv.billingMonth || inv.invoiceNumber} (${formatINR(inv.balanceAmount)})`}
                          onClick={() => handlePickPendingChip(inv)}
                          sx={{
                            fontWeight: 700,
                            cursor: 'pointer',
                            bgcolor: '#FFF1F2',
                            color: '#BE123C',
                            border: '1px solid #FECDD3',
                            '&:hover': { bgcolor: '#FFE4E6' }
                          }}
                        />
                      ))
                    )}
                    {!loadingDetail && openInvoices.length > 1 && (
                      <Chip
                        size="small"
                        label={`Pay All ${formatINR(totalPendingDue)}`}
                        onClick={handlePickAllPending}
                        sx={{ fontWeight: 800, cursor: 'pointer', bgcolor: '#059669', color: '#FFFFFF' }}
                      />
                    )}
                  </Box>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<VisibilityIcon sx={{ fontSize: 15 }} />}
                    onClick={() => onOpenFullHistory && onOpenFullHistory(selectedStudent._id)}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                  >
                    Full Ledger
                  </Button>
                </Box>
              )}
            </Box>

            {/* Section 2: Fee Period, Amount & Collector */}
            <Box
              sx={{
                p: 1.8,
                borderRadius: '14px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                display: 'flex',
                flexDirection: 'column',
                gap: 1.6
              }}
            >
              <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
                <Typography variant="caption" fontWeight={800} color="#1E3A8A" sx={{ letterSpacing: '0.05em' }}>
                  2. FEE MONTH, AMOUNT &amp; COLLECTOR
                </Typography>
                {category === 'monthly' && (
                  <Box display="flex" gap={0.6}>
                    <Chip
                      size="small"
                      label="Single Month"
                      onClick={() => handleSwitchMonthMode(false)}
                      sx={{
                        height: 24,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        bgcolor: !multiMonthMode ? '#1D4ED8' : '#F1F5F9',
                        color: !multiMonthMode ? '#FFFFFF' : '#475569'
                      }}
                    />
                    <Chip
                      size="small"
                      label="Multiple Months (2+)"
                      onClick={() => handleSwitchMonthMode(true)}
                      sx={{
                        height: 24,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        bgcolor: multiMonthMode ? '#059669' : '#ECFDF5',
                        color: multiMonthMode ? '#FFFFFF' : '#047857',
                        border: '1px solid #A7F3D0'
                      }}
                    />
                  </Box>
                )}
              </Box>

              {/* Row A: Fee Type + Month + Year */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: category === 'monthly' && multiMonthMode ? '7fr 5fr' : '5fr 3.5fr 3.5fr'
                  },
                  gap: 1.4
                }}
              >
                <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                  <InputLabel>Fee Type</InputLabel>
                  <Select
                    value={category}
                    label="Fee Type"
                    startAdornment={
                      <InputAdornment position="start">
                        <CategoryIcon sx={{ fontSize: 17, color: '#64748B' }} />
                      </InputAdornment>
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategory(val);
                      if (val !== 'monthly') setMultiMonthMode(false);
                    }}
                  >
                    {FEE_CATEGORIES.map((c) => (
                      <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {!(category === 'monthly' && multiMonthMode) && (
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <InputLabel>Month</InputLabel>
                    <Select
                      value={selectedMonth}
                      label="Month"
                      onChange={(e) => setSelectedMonth(e.target.value)}
                    >
                      {MONTHS.map((m) => (
                        <MenuItem key={m} value={m}>{m}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}

                <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                  <InputLabel>Year</InputLabel>
                  <Select
                    value={selectedYear}
                    label="Year"
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                  >
                    {YEARS.map((y) => (
                      <MenuItem key={y} value={y}>{y}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              {category === 'monthly' && multiMonthMode && (
                <Box
                  sx={{
                    p: 1.4,
                    borderRadius: '12px',
                    bgcolor: '#F8FAFC',
                    border: '1px solid #CBD5E1'
                  }}
                >
                  <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
                    <Typography variant="caption" fontWeight={800} color="#0F172A">
                      Select Months ({selectedYear}) — fees auto-added:
                    </Typography>
                    {selectedMonths.length > 0 && (
                      <Typography variant="caption" fontWeight={800} color="#059669">
                        {selectedMonths.length} month{selectedMonths.length > 1 ? 's' : ''} = {formatINR(Number(amount) || 0)}
                      </Typography>
                    )}
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(3, 1fr)', sm: 'repeat(6, 1fr)' }, gap: 0.8 }}>
                    {MONTHS.map((m) => {
                      const mLabel = `${m} ${selectedYear}`;
                      const isSel = selectedMonths.includes(mLabel);
                      const isPaid = paidMonthLabels.has(mLabel.toLowerCase());
                      const mAmt = getMonthFeeAmount(mLabel);
                      return (
                        <Button
                          key={mLabel}
                          type="button"
                          size="small"
                          onClick={() => handleToggleMultiMonth(mLabel)}
                          sx={{
                            py: 0.65,
                            px: 0.8,
                            borderRadius: '9px',
                            textTransform: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            lineHeight: 1.15,
                            bgcolor: isSel ? '#059669' : isPaid ? '#F1F5F9' : '#FFFFFF',
                            color: isSel ? '#FFFFFF' : isPaid ? '#64748B' : '#0F172A',
                            border: isSel ? '1.5px solid #047857' : '1px solid #CBD5E1',
                            '&:hover': {
                              bgcolor: isSel ? '#047857' : '#ECFDF5',
                              borderColor: '#059669'
                            }
                          }}
                        >
                          <Typography variant="caption" fontWeight={800} sx={{ color: 'inherit' }}>
                            {m}
                          </Typography>
                          <Typography variant="caption" sx={{ fontSize: '0.64rem', opacity: isSel ? 0.95 : 0.75, color: 'inherit' }}>
                            {isPaid && !isSel ? 'Paid ✓' : `₹${mAmt}`}
                          </Typography>
                        </Button>
                      );
                    })}
                  </Box>
                  {selectedMonths.length > 0 && (
                    <Box display="flex" flexDirection="column" gap={0.8} mt={1.2}>
                      <Typography variant="caption" fontWeight={700} color="#475569">
                        Per-Month Paid Amount &amp; Discount (जिस माह में जितनी फीस दी हो, यहाँ एडिट करें):
                      </Typography>
                      {selectedMonths.map((lbl) => {
                        const entry = multiMonthEntries[lbl] || { amount: String(getMonthFeeAmount(lbl)), discount: '0' };
                        return (
                          <Box
                            key={lbl}
                            sx={{
                              display: 'grid',
                              gridTemplateColumns: { xs: '1fr 1fr', sm: '1.4fr 1fr 1fr auto' },
                              gap: 1,
                              alignItems: 'center',
                              p: 0.9,
                              borderRadius: '10px',
                              bgcolor: '#FFFFFF',
                              border: '1px solid #E2E8F0'
                            }}
                          >
                            <Box>
                              <Typography variant="body2" fontWeight={800} color="#065F46">{lbl}</Typography>
                              <Typography variant="caption" color="#64748B">Course Rate: {formatINR(getMonthFeeAmount(lbl))}</Typography>
                            </Box>
                            <TextField
                              size="small"
                              type="number"
                              label="Paid (₹)"
                              inputProps={{ min: 0 }}
                              value={entry.amount}
                              onChange={(e) => handleUpdateMonthEntryField(lbl, 'amount', e.target.value)}
                              sx={adminTheme.inputSx}
                            />
                            <TextField
                              size="small"
                              type="number"
                              label="Discount (₹)"
                              inputProps={{ min: 0 }}
                              value={entry.discount}
                              onChange={(e) => handleUpdateMonthEntryField(lbl, 'discount', e.target.value)}
                              sx={adminTheme.inputSx}
                            />
                            <Button
                              size="small"
                              color="error"
                              onClick={() => handleToggleMultiMonth(lbl)}
                              sx={{ minWidth: 32, fontWeight: 800, textTransform: 'none' }}
                            >
                              ✕
                            </Button>
                          </Box>
                        );
                      })}
                    </Box>
                  )}
                </Box>
              )}

              {category === 'other' && (
                <TextField
                  fullWidth
                  size="small"
                  label="Custom Fee Label"
                  placeholder="e.g. Lab Fee, Certificate Fee, Practical Fee"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  sx={adminTheme.inputSx}
                />
              )}

              {/* Row B: Amount Paid + Discount + Collected By */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1.2fr 0.8fr 1fr' },
                  gap: 1.4,
                  alignItems: 'start'
                }}
              >
                <Box>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    type="number"
                    label="Amount Paid"
                    placeholder="Enter fee amount"
                    inputProps={{ min: 1 }}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Typography fontWeight={900} color="#059669" sx={{ fontSize: '1rem' }}>₹</Typography>
                        </InputAdornment>
                      )
                    }}
                    sx={{
                      ...adminTheme.inputSx,
                      '& input': { fontWeight: 800, fontSize: '0.98rem', color: '#0F172A' }
                    }}
                  />
                  <Box display="flex" gap={0.6} flexWrap="wrap" mt={0.85}>
                    {monthlyRate > 0 && (
                      <Chip
                        size="small"
                        label={`Rate ₹${monthlyRate}`}
                        onClick={() => setAmount(String(monthlyRate))}
                        sx={{
                          height: 22,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          bgcolor: Number(amount) === monthlyRate ? '#DBEAFE' : '#EFF6FF',
                          color: '#1D4ED8',
                          border: '1px solid #BFDBFE'
                        }}
                      />
                    )}
                    {QUICK_AMOUNTS.map((val) => (
                      <Chip
                        key={val}
                        size="small"
                        label={`₹${val}`}
                        onClick={() => setAmount(String(val))}
                        sx={{
                          height: 22,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          bgcolor: Number(amount) === val ? '#D1FAE5' : '#F1F5F9',
                          color: Number(amount) === val ? '#047857' : '#475569',
                          border: `1px solid ${Number(amount) === val ? '#6EE7B7' : '#E2E8F0'}`,
                          '&:hover': { bgcolor: '#E2E8F0' }
                        }}
                      />
                    ))}
                  </Box>
                </Box>

                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Discount (₹)"
                  placeholder="0"
                  inputProps={{ min: 0 }}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  disabled={category === 'monthly' && multiMonthMode}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Typography fontWeight={800} color="#D97706" sx={{ fontSize: '0.95rem' }}>₹</Typography>
                      </InputAdornment>
                    )
                  }}
                  sx={adminTheme.inputSx}
                />

                <TextField
                  fullWidth
                  size="small"
                  required
                  label="Collected By"
                  placeholder="Staff / Admin Name"
                  value={collectedBy}
                  onChange={(e) => setCollectedBy(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <PersonOutlineIcon sx={{ fontSize: 18, color: '#64748B' }} />
                      </InputAdornment>
                    )
                  }}
                  sx={adminTheme.inputSx}
                />
              </Box>

              {/* Row C: Payment Mode + Payment Date + Remarks */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '4.4fr 3.6fr 4fr' },
                  gap: 1.4,
                  alignItems: 'center'
                }}
              >
                <ToggleButtonGroup
                  fullWidth
                  size="small"
                  exclusive
                  value={paymentType}
                  onChange={(e, v) => v && setPaymentType(v)}
                  sx={{
                    height: 43,
                    p: 0.4,
                    bgcolor: '#F1F5F9',
                    borderRadius: '12px',
                    border: '1px solid #CBD5E1',
                    '& .MuiToggleButtonGroup-grouped': {
                      border: 0,
                      borderRadius: '9px !important',
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      color: '#475569'
                    }
                  }}
                >
                  <ToggleButton
                    value="Cash"
                    sx={{
                      '&.Mui-selected': {
                        bgcolor: '#FFFFFF',
                        color: '#059669',
                        boxShadow: '0 1px 4px rgba(15, 23, 42, 0.1)'
                      }
                    }}
                  >
                    <LocalAtmIcon sx={{ fontSize: 16, mr: 0.5 }} /> Cash
                  </ToggleButton>
                  <ToggleButton
                    value="Online"
                    sx={{
                      '&.Mui-selected': {
                        bgcolor: '#FFFFFF',
                        color: '#2563EB',
                        boxShadow: '0 1px 4px rgba(15, 23, 42, 0.1)'
                      }
                    }}
                  >
                    <SmartphoneIcon sx={{ fontSize: 16, mr: 0.5 }} /> Online / UPI
                  </ToggleButton>
                </ToggleButtonGroup>

                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Payment Date"
                  InputLabelProps={{ shrink: true }}
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  sx={adminTheme.inputSx}
                />

                <TextField
                  fullWidth
                  size="small"
                  label="Remarks (Optional)"
                  placeholder="Any note..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <NotesIcon sx={{ fontSize: 17, color: '#94A3B8' }} />
                      </InputAdornment>
                    )
                  }}
                  sx={adminTheme.inputSx}
                />
              </Box>

              {paymentType === 'Online' && (
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 2fr' },
                    gap: 1.4
                  }}
                >
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <InputLabel>Payment Channel</InputLabel>
                    <Select
                      value={onlineChannel}
                      label="Payment Channel"
                      onChange={(e) => setOnlineChannel(e.target.value)}
                    >
                      {ONLINE_CHANNELS.map((c) => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    fullWidth
                    size="small"
                    label="UTR / Transaction Ref No."
                    placeholder="Optional reference number"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    sx={adminTheme.inputSx}
                  />
                </Box>
              )}

              {showPartialHint && (
                <FormControlLabel
                  sx={{ m: 0, px: 1.2, py: 0.6, borderRadius: '10px', bgcolor: '#FFFBEB', border: '1px solid #FDE68A' }}
                  control={
                    <Checkbox
                      size="small"
                      checked={treatAsFull}
                      onChange={(e) => setTreatAsFull(e.target.checked)}
                    />
                  }
                  label={
                    <Typography variant="caption" color="#B45309" fontWeight={700}>
                      Monthly rate is {formatINR(monthlyRate)}. Unchecked = keep {formatINR(monthlyRate - numAmount)} as Partial balance; check to mark {billingMonthLabel} fully settled.
                    </Typography>
                  }
                />
              )}
            </Box>
          </Box>

          {/* Sticky Clean Submit Footer */}
          <Box
            sx={{
              px: 2.5,
              py: 1.6,
              backgroundColor: '#F8FAFC',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5
            }}
          >
            <Box>
              <Typography variant="caption" color="#64748B" display="block">
                {selectedStudent
                  ? `${selectedStudent.studentName} • ${billingMonthLabel} • ${paymentType === 'Cash' ? 'Cash' : onlineChannel}`
                  : 'Select a student above to collect fee'}
              </Typography>
              <Typography variant="subtitle1" fontWeight={900} color={numAmount > 0 ? '#059669' : '#94A3B8'}>
                Total Collecting: {formatINR(numAmount)}
              </Typography>
            </Box>

            <Button
              type="submit"
              variant="contained"
              disabled={submitting || !selectedStudent}
              startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <ReceiptLongIcon />}
              sx={{
                height: 44,
                px: 2.8,
                textTransform: 'none',
                fontWeight: 800,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                boxShadow: '0 6px 16px rgba(5, 150, 105, 0.28)',
                '&:hover': { background: 'linear-gradient(135deg, #047857 0%, #065F46 100%)' }
              }}
            >
              {submitting ? 'Generating Receipt...' : 'Collect & Generate Receipt'}
            </Button>
          </Box>
        </Paper>

      {/* BOTTOM RECEIPTS HISTORY */}
      <Paper elevation={0} sx={{ borderRadius: '16px', border: '1px solid #CBD5E1', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
        <Box px={2.4} py={1.5} borderBottom="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
            {selectedStudent
              ? `${selectedStudent.studentName} — Fee Receipts (${displayedReceipts.length})`
              : `Recent Fee Receipts (${displayedReceipts.length})`}
          </Typography>
        </Box>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
              <TableRow>
                <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Receipt No</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Date</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Student</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Month &amp; Fee Details</TableCell>
                <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Collected By &amp; Mode</TableCell>
                <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Paid</TableCell>
                <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {displayedReceipts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4, color: '#64748B' }}>
                    {selectedStudent
                      ? 'No receipts recorded yet for this student.'
                      : 'No fee receipts yet. Collect the first fee above!'}
                  </TableCell>
                </TableRow>
              ) : (
                displayedReceipts.map((r) => (
                  <TableRow key={r._id} hover>
                    <TableCell sx={{ fontWeight: 800, color: '#1D4ED8', whiteSpace: 'nowrap' }}>
                      <Box display="flex" alignItems="center" gap={0.6}>
                        <span>{r.receiptNumber}</span>
                        {r.status === 'cancelled' && (
                          <Chip size="small" label="VOID" sx={{ height: 17, fontSize: '0.6rem', fontWeight: 800, bgcolor: '#FEE2E2', color: '#DC2626' }} />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#475569' }}>
                      {new Date(r.paymentDate || r.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>{r.studentName}</Typography>
                      <Typography variant="caption" color="#64748B">{r.rollNumber}</Typography>
                    </TableCell>
                    <TableCell>
                      {(r.items || []).map((it, idx) => (
                        <Chip key={idx} size="small" label={`${it.label} (${formatINR(it.amount)})`} sx={{ mr: 0.5, mb: 0.3, fontSize: '0.7rem' }} />
                      ))}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={r.collectedBy || 'Admin Office'} sx={{ fontWeight: 700, bgcolor: '#EFF6FF', color: '#1D4ED8', mr: 0.6 }} />
                      <Typography variant="caption" color="#475569" fontWeight={600}>
                        {r.paymentMode || 'Cash'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: r.status === 'cancelled' ? '#94A3B8' : '#059669', whiteSpace: 'nowrap' }}>
                      {formatINR(r.totalAmount)}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Box display="flex" justifyContent="flex-end" gap={0.5} alignItems="center">
                        <Tooltip title="Send Receipt on WhatsApp">
                          <IconButton
                            size="small"
                            onClick={() => handleWhatsAppReceipt(r)}
                            sx={{ color: '#16A34A', border: '1px solid #BBF7D0', borderRadius: '8px' }}
                          >
                            <WhatsAppIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {onEditReceipt && (
                          <Tooltip title="Edit Receipt">
                            <IconButton
                              size="small"
                              onClick={() => onEditReceipt(r)}
                              sx={{ color: '#1D4ED8', border: '1px solid #BFDBFE', borderRadius: '8px' }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Delete Receipt Permanently">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={async () => {
                              if (onDeleteReceipt) {
                                await onDeleteReceipt(r);
                              } else {
                                if (!window.confirm(`Delete Receipt ${r.receiptNumber} permanently?`)) return;
                                await feeApi.deleteReceipt(r._id);
                              }
                              if (selectedStudent) await fetchDetail(selectedStudent);
                            }}
                            sx={{ border: '1px solid #FECACA', borderRadius: '8px' }}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<ReceiptLongIcon sx={{ fontSize: 14 }} />}
                          onClick={() => onViewReceipt && onViewReceipt(r, selectedStudent || null)}
                          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                        >
                          Print / PDF
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};

export default FeeLedgerQuickView;
