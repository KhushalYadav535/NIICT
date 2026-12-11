/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo } from 'react';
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
  Chip,
  IconButton,
  Autocomplete,
  ToggleButtonGroup,
  ToggleButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PaymentsIcon from '@mui/icons-material/Payments';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import SearchIcon from '@mui/icons-material/Search';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];
const ONLINE_CHANNELS = ['Online', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

const CollectFeeModal = ({
  open,
  onClose,
  studentFee: initialStudentFee = null,
  allStudents = [],
  preselectMonthIndex = null,
  onRequestEnrollRoll,
  onSuccess
}) => {
  const now = new Date();
  const [selectedStudent, setSelectedStudent] = useState(initialStudentFee);
  const [lookupInput, setLookupInput] = useState('');

  const [admChecked, setAdmChecked] = useState(false);
  const [admPay, setAdmPay] = useState('');

  const [bookChecked, setBookChecked] = useState(false);
  const [bookPay, setBookPay] = useState('');
  const [markBooksIssued, setMarkBooksIssued] = useState(true);

  const [otherChecked, setOtherChecked] = useState(false);
  const [otherLabel, setOtherLabel] = useState('Exam / Certificate Fee');
  const [otherPay, setOtherPay] = useState('');

  // Dynamic month entries: { key, monthLabel, monthIndex?, checked, amount, alreadyPaid, paidDate }
  const [monthEntries, setMonthEntries] = useState([]);
  const [customMonth, setCustomMonth] = useState(MONTHS[now.getMonth()]);
  const [customYear, setCustomYear] = useState(now.getFullYear());

  const [paymentType, setPaymentType] = useState('Cash'); // 'Cash' | 'Online'
  const [onlineChannel, setOnlineChannel] = useState('Online');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(now.toISOString().split('T')[0]);
  const [collectedBy, setCollectedBy] = useState(
    () => localStorage.getItem('niict_fee_collector_name') || 'Admin Office'
  );
  const [remarks, setRemarks] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedStudent(initialStudentFee || null);
    setLookupInput('');
  }, [open, initialStudentFee]);

  useEffect(() => {
    if (!open) return;
    setError('');
    const todayIso = new Date().toISOString().split('T')[0];
    setPaymentType('Cash');
    setOnlineChannel('Online');
    setTransactionRef('');
    setPaymentDate(todayIso);
    setCollectedBy(localStorage.getItem('niict_fee_collector_name') || 'Admin Office');
    setRemarks('');
    setOtherChecked(false);
    setOtherLabel('Exam / Certificate Fee');
    setOtherPay('');

    if (!selectedStudent) {
      setAdmChecked(false);
      setBookChecked(false);
      setMonthEntries([]);
      return;
    }

    const admTotal = Number(selectedStudent.admissionFee?.total) || 500;
    const admPaid = Number(selectedStudent.admissionFee?.paid) || 0;
    const bookTotal = Number(selectedStudent.bookFee?.total) || 400;
    const bookPaid = Number(selectedStudent.bookFee?.paid) || 0;

    setAdmChecked(!preselectMonthIndex && admPaid === 0 && admTotal > 0);
    setAdmPay(String(Math.max(0, admTotal - admPaid) || admTotal));

    setBookChecked(!preselectMonthIndex && bookPaid === 0 && bookTotal > 0);
    setBookPay(String(Math.max(0, bookTotal - bookPaid) || bookTotal));
    setMarkBooksIssued(!selectedStudent.bookFee?.booksIssued);

    const defaultMonthly = Number(selectedStudent.monthlyFeeAmount) || 500;
    let autoPickedOne = false;
    const entries = (selectedStudent.monthlyInstallments || []).map((m) => {
      const paid = Number(m.paidAmount) || 0;
      const due = Number(m.dueAmount) || defaultMonthly;
      const isPaid = m.status === 'paid' || (paid > 0 && paid >= due);
      let checked = false;
      if (preselectMonthIndex && m.monthIndex === preselectMonthIndex) {
        checked = true;
        autoPickedOne = true;
      } else if (!preselectMonthIndex && admPaid > 0 && bookPaid > 0 && !isPaid && !autoPickedOne) {
        checked = true;
        autoPickedOne = true;
      }
      return {
        key: `m_${m.monthIndex}_${m.monthLabel}`,
        monthIndex: m.monthIndex,
        monthLabel: m.monthLabel,
        checked,
        amount: String(isPaid ? defaultMonthly : Math.max(0, due - paid) || defaultMonthly),
        alreadyPaid: paid,
        paidDate: m.paidDate || null
      };
    });

    // If student has no scheduled months yet, default current month
    if (entries.length === 0) {
      const curLabel = `${MONTHS[new Date().getMonth()]} ${new Date().getFullYear()}`;
      entries.push({
        key: `custom_${curLabel}`,
        monthIndex: null,
        monthLabel: curLabel,
        checked: true,
        amount: String(defaultMonthly),
        alreadyPaid: 0,
        paidDate: null
      });
    }

    setMonthEntries(entries);
  }, [open, selectedStudent, preselectMonthIndex]);

  const handleToggleMonth = (key, checked) => {
    setMonthEntries((prev) =>
      prev.map((m) => (m.key === key ? { ...m, checked } : m))
    );
  };

  const handleMonthAmtChange = (key, amount) => {
    setMonthEntries((prev) =>
      prev.map((m) => (m.key === key ? { ...m, amount } : m))
    );
  };

  const handleAddAnyMonth = () => {
    const label = `${customMonth} ${customYear}`;
    const existing = monthEntries.find(
      (m) => m.monthLabel.toLowerCase() === label.toLowerCase()
    );
    if (existing) {
      setMonthEntries((prev) =>
        prev.map((m) => (m.key === existing.key ? { ...m, checked: true } : m))
      );
      return;
    }
    const defaultMonthly = Number(selectedStudent?.monthlyFeeAmount) || 500;
    setMonthEntries((prev) => [
      ...prev,
      {
        key: `custom_${label}_${Date.now()}`,
        monthIndex: null,
        monthLabel: label,
        checked: true,
        amount: String(defaultMonthly),
        alreadyPaid: 0,
        paidDate: null
      }
    ]);
  };

  const summary = useMemo(() => {
    let totalCollect = 0;
    let itemCount = 0;
    const selectedLabels = [];

    if (admChecked && Number(admPay) > 0) {
      totalCollect += Number(admPay) || 0;
      itemCount += 1;
      selectedLabels.push('Admission Fee');
    }
    if (bookChecked && Number(bookPay) > 0) {
      totalCollect += Number(bookPay) || 0;
      itemCount += 1;
      selectedLabels.push('Book Fee');
    }
    monthEntries.forEach((m) => {
      if (m.checked && Number(m.amount) > 0) {
        totalCollect += Number(m.amount) || 0;
        itemCount += 1;
        selectedLabels.push(m.monthLabel);
      }
    });
    if (otherChecked && Number(otherPay) > 0) {
      totalCollect += Number(otherPay) || 0;
      itemCount += 1;
      selectedLabels.push(otherLabel || 'Other Fee');
    }

    return { totalCollect, itemCount, selectedLabels };
  }, [admChecked, admPay, bookChecked, bookPay, monthEntries, otherChecked, otherLabel, otherPay]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedStudent) {
      setError('Please select a student by Roll Number or Name first.');
      return;
    }

    const items = [];
    if (admChecked && Number(admPay) > 0) {
      items.push({
        category: 'admission',
        amount: Math.max(0, Number(admPay) || 0),
        discount: 0
      });
    }
    if (bookChecked && Number(bookPay) > 0) {
      items.push({
        category: 'book',
        amount: Math.max(0, Number(bookPay) || 0),
        discount: 0,
        markBooksIssued
      });
    }
    monthEntries.forEach((m) => {
      if (m.checked && Number(m.amount) > 0) {
        items.push({
          category: 'monthly',
          monthIndex: m.monthIndex,
          monthLabel: m.monthLabel,
          label: `Monthly Tuition Fee - ${m.monthLabel}`,
          amount: Math.max(0, Number(m.amount) || 0),
          discount: 0
        });
      }
    });
    if (otherChecked && Number(otherPay) > 0) {
      items.push({
        category: 'other',
        label: (otherLabel || 'Other Fee').trim(),
        amount: Math.max(0, Number(otherPay) || 0),
        discount: 0
      });
    }

    if (items.length === 0) {
      setError('Please select at least one fee item (Admission, Book, or Month) with amount > ₹0.');
      return;
    }
    if (!collectedBy.trim()) {
      setError('Please enter the name of the person collecting the fee (Collected By).');
      return;
    }

    const collectorName = collectedBy.trim();
    localStorage.setItem('niict_fee_collector_name', collectorName);
    const effectiveMode = paymentType === 'Cash' ? 'Cash' : onlineChannel;

    setSubmitting(true);
    try {
      const res = await feeApi.collectFee(selectedStudent._id, {
        items,
        paymentMode: effectiveMode,
        transactionRef,
        paymentDate,
        collectedBy: collectorName,
        remarks
      });
      onSuccess && onSuccess(res);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record payment');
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
          background: 'linear-gradient(135deg, #065F46, #059669)',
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
          <PaymentsIcon sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
              Collect Fee &amp; Generate Receipt
            </Typography>
            <Typography variant="caption" sx={{ color: '#D1FAE5' }}>
              {selectedStudent
                ? `${selectedStudent.rollNumber} • ${selectedStudent.studentName} • S/O ${selectedStudent.fatherName || 'N/A'} • ${selectedStudent.courseName}`
                : 'Search by Roll Number or Student Name to auto-fill details'}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={() => !submitting && onClose()} sx={{ color: '#fff' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#F8FAFC', overflowY: 'auto', flex: '1 1 auto' }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>
            {error}
          </Alert>
        )}

        {/* Roll Number Lookup / Auto-Filled Student Card */}
        <Paper elevation={0} sx={{ p: 2, mb: 2.5, borderRadius: '16px', border: '1px solid #BFDBFE', backgroundColor: '#EFF6FF' }}>
          <Typography variant="caption" fontWeight={800} color="#1E3A8A" display="block" mb={1}>
            STUDENT LOOKUP BY ROLL NUMBER / NAME (रोल नंबर डालें — विवरण अपने-आप आएगा)
          </Typography>
          <Autocomplete
            options={allStudents}
            value={selectedStudent}
            onChange={(e, val) => setSelectedStudent(val)}
            inputValue={lookupInput}
            onInputChange={(e, val) => setLookupInput(val)}
            getOptionLabel={(opt) =>
              opt ? `${opt.rollNumber} — ${opt.studentName} (S/O ${opt.fatherName || 'N/A'}) — ${opt.courseName}` : ''
            }
            isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
            noOptionsText={
              <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography variant="caption">No student found with &quot;{lookupInput}&quot;</Typography>
                {onRequestEnrollRoll && (
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => {
                      onClose();
                      onRequestEnrollRoll(lookupInput);
                    }}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                  >
                    + Add New Student
                  </Button>
                )}
              </Box>
            }
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                placeholder="Type Roll Number, Student Name or Mobile..."
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF', borderRadius: '10px' }}
                InputProps={{
                  ...params.InputProps,
                  startAdornment: (
                    <>
                      <SearchIcon sx={{ color: '#2563EB', fontSize: 19, mr: 0.5 }} />
                      {params.InputProps.startAdornment}
                    </>
                  )
                }}
              />
            )}
          />

          {selectedStudent && (
            <Grid container spacing={1.5} mt={1}>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="#64748B" display="block">Roll Number</Typography>
                <Typography variant="body2" fontWeight={800} color="#1E3A8A">{selectedStudent.rollNumber}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="#64748B" display="block">Student Name</Typography>
                <Typography variant="body2" fontWeight={800} color="#0F172A">{selectedStudent.studentName}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="#64748B" display="block">Father&apos;s Name</Typography>
                <Typography variant="body2" fontWeight={700} color="#334155">{selectedStudent.fatherName || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="#64748B" display="block">Course</Typography>
                <Typography variant="body2" fontWeight={800} color="#059669">{selectedStudent.courseName}</Typography>
              </Grid>
            </Grid>
          )}
        </Paper>

        {selectedStudent && (
          <>
            {/* 1. Admission Fee + 2. Book Fee */}
            <Grid container spacing={2} mb={2.5}>
              <Grid item xs={12} md={6}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    border: admChecked ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                    backgroundColor: '#FFFFFF',
                    height: '100%'
                  }}
                >
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <FormControlLabel
                      control={<Checkbox checked={admChecked} onChange={(e) => setAdmChecked(e.target.checked)} />}
                      label={
                        <Box display="flex" alignItems="center" gap={0.8}>
                          <HowToRegIcon sx={{ fontSize: 18, color: '#2563EB' }} />
                          <Typography fontWeight={800} fontSize="0.92rem">Admission Fee</Typography>
                        </Box>
                      }
                    />
                    {(selectedStudent.admissionFee?.paid || 0) > 0 && (
                      <Chip
                        size="small"
                        label={`Paid earlier: ${formatINR(selectedStudent.admissionFee.paid)}`}
                        sx={{ fontWeight: 700, backgroundColor: '#DCFCE7', color: '#15803D' }}
                      />
                    )}
                  </Box>
                  {selectedStudent.admissionFee?.paidDate && (
                    <Typography variant="caption" color="#64748B" display="block" mb={1}>
                      Last paid on {new Date(selectedStudent.admissionFee.paidDate).toLocaleDateString('en-IN')}
                    </Typography>
                  )}
                  {admChecked && (
                    <TextField
                      sx={adminTheme.inputSx}
                      fullWidth
                      size="small"
                      type="number"
                      label="Admission Fee Amount (₹)"
                      inputProps={{ min: 0 }}
                      value={admPay}
                      onChange={(e) => setAdmPay(e.target.value)}
                    />
                  )}
                </Paper>
              </Grid>

              <Grid item xs={12} md={6}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    border: bookChecked ? '1.5px solid #7C3AED' : '1px solid #E2E8F0',
                    backgroundColor: '#FFFFFF',
                    height: '100%'
                  }}
                >
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <FormControlLabel
                      control={<Checkbox checked={bookChecked} onChange={(e) => setBookChecked(e.target.checked)} />}
                      label={
                        <Box display="flex" alignItems="center" gap={0.8}>
                          <MenuBookIcon sx={{ fontSize: 18, color: '#7C3AED' }} />
                          <Typography fontWeight={800} fontSize="0.92rem">Book &amp; Kit Fee</Typography>
                        </Box>
                      }
                    />
                    {(selectedStudent.bookFee?.paid || 0) > 0 && (
                      <Chip
                        size="small"
                        label={`Paid earlier: ${formatINR(selectedStudent.bookFee.paid)}`}
                        sx={{ fontWeight: 700, backgroundColor: '#DCFCE7', color: '#15803D' }}
                      />
                    )}
                  </Box>
                  {selectedStudent.bookFee?.paidDate && (
                    <Typography variant="caption" color="#64748B" display="block" mb={1}>
                      Last paid on {new Date(selectedStudent.bookFee.paidDate).toLocaleDateString('en-IN')} &bull;{' '}
                      {selectedStudent.bookFee?.booksIssued ? 'Books Issued ✓' : 'Books Pending'}
                    </Typography>
                  )}
                  {bookChecked && (
                    <Box>
                      <TextField
                        sx={adminTheme.inputSx}
                        fullWidth
                        size="small"
                        type="number"
                        label="Book Fee Amount (₹)"
                        inputProps={{ min: 0 }}
                        value={bookPay}
                        onChange={(e) => setBookPay(e.target.value)}
                      />
                      <FormControlLabel
                        control={<Checkbox size="small" checked={markBooksIssued} onChange={(e) => setMarkBooksIssued(e.target.checked)} />}
                        label={<Typography variant="caption" fontWeight={700}>Mark Study Books / Kit as Issued</Typography>}
                      />
                    </Box>
                  )}
                </Paper>
              </Grid>
            </Grid>

            {/* 3. Monthly Fees - Pick Any Month */}
            <Paper elevation={0} sx={{ p: 2.5, mb: 2.5, borderRadius: '16px', border: '1px solid #E2E8F0' }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1.5}>
                <Box display="flex" alignItems="center" gap={1}>
                  <CalendarMonthIcon sx={{ color: '#059669' }} />
                  <Box>
                    <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                      Monthly Tuition Fee — Select Month(s) (किस महीने की फीस जमा हो रही है)
                    </Typography>
                    <Typography variant="caption" color="#64748B">
                      Tick any month below or add any specific Month &amp; Year
                    </Typography>
                  </Box>
                </Box>

                {/* Add Any Month & Year Picker */}
                <Box display="flex" gap={1} alignItems="center" flexWrap="wrap">
                  <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 95 }}>
                    <InputLabel>Month</InputLabel>
                    <Select value={customMonth} label="Month" onChange={(e) => setCustomMonth(e.target.value)}>
                      {MONTHS.map((m) => (
                        <MenuItem key={m} value={m}>{m}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 90 }}>
                    <InputLabel>Year</InputLabel>
                    <Select value={customYear} label="Year" onChange={(e) => setCustomYear(e.target.value)}>
                      {YEARS.map((y) => (
                        <MenuItem key={y} value={y}>{y}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<AddCircleOutlineIcon />}
                    onClick={handleAddAnyMonth}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', height: 40 }}
                  >
                    Add Month
                  </Button>
                </Box>
              </Box>

              <Grid container spacing={1.5}>
                {monthEntries.map((m) => (
                  <Grid item xs={12} sm={6} md={4} key={m.key}>
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: '12px',
                        border: m.checked ? '1.5px solid #059669' : '1px solid #E2E8F0',
                        backgroundColor: m.checked ? '#ECFDF5' : m.alreadyPaid > 0 ? '#F0FDF4' : '#F8FAFC'
                      }}
                    >
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <FormControlLabel
                          control={
                            <Checkbox
                              size="small"
                              color="success"
                              checked={m.checked}
                              onChange={(e) => handleToggleMonth(m.key, e.target.checked)}
                            />
                          }
                          label={
                            <Typography variant="body2" fontWeight={800} color="#0F172A">
                              {m.monthLabel}
                            </Typography>
                          }
                        />
                        {m.alreadyPaid > 0 && (
                          <Chip
                            size="small"
                            label={`Paid ${formatINR(m.alreadyPaid)}`}
                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#DCFCE7', color: '#15803D' }}
                          />
                        )}
                      </Box>

                      {m.paidDate && (
                        <Typography variant="caption" color="#047857" display="block" sx={{ fontSize: '0.68rem', ml: 3.5 }}>
                          Last paid: {new Date(m.paidDate).toLocaleDateString('en-IN')}
                        </Typography>
                      )}

                      {m.checked && (
                        <TextField
                          sx={{ ...adminTheme.inputSx, mt: 1 }}
                          fullWidth
                          size="small"
                          type="number"
                          label={`Amount for ${m.monthLabel} (₹)`}
                          inputProps={{ min: 0 }}
                          value={m.amount}
                          onChange={(e) => handleMonthAmtChange(m.key, e.target.value)}
                        />
                      )}
                    </Box>
                  </Grid>
                ))}
              </Grid>

              {/* Optional Exam / Certificate / Other Fee */}
              <Box mt={2} pt={1.5} borderTop="1px dashed #E2E8F0">
                <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
                  <FormControlLabel
                    control={<Checkbox size="small" checked={otherChecked} onChange={(e) => setOtherChecked(e.target.checked)} />}
                    label={<Typography variant="body2" fontWeight={700}>Other / Exam / Certificate Fee</Typography>}
                  />
                  {otherChecked && (
                    <>
                      <TextField
                        sx={{ ...adminTheme.inputSx, minWidth: 220 }}
                        size="small"
                        label="Fee Description"
                        value={otherLabel}
                        onChange={(e) => setOtherLabel(e.target.value)}
                      />
                      <TextField
                        sx={{ ...adminTheme.inputSx, width: 140 }}
                        size="small"
                        type="number"
                        label="Amount (₹)"
                        inputProps={{ min: 0 }}
                        value={otherPay}
                        onChange={(e) => setOtherPay(e.target.value)}
                      />
                    </>
                  )}
                </Box>
              </Box>
            </Paper>

            {/* 4. Payment Date, Cash / Online Mode & Collector */}
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: '16px', border: '1px solid #E2E8F0' }}>
              <Typography variant="subtitle2" fontWeight={800} color="#0F172A" mb={2}>
                Payment Date, Mode &amp; Collector (तारीख, कैश/ऑनलाइन व फीस लेने वाले का नाम)
              </Typography>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={4}>
                  <TextField
                    sx={adminTheme.inputSx}
                    fullWidth
                    size="small"
                    type="date"
                    label="Payment Date (किस डेट को जमा)"
                    InputLabelProps={{ shrink: true }}
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    required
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
                    required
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
                    <Grid item xs={12} sm={4}>
                      <TextField
                        sx={adminTheme.inputSx}
                        fullWidth
                        size="small"
                        label="UTR / Reference No. (Optional)"
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                      />
                    </Grid>
                  </>
                )}

                <Grid item xs={12} sm={paymentType === 'Online' ? 4 : 12}>
                  <TextField
                    sx={adminTheme.inputSx}
                    fullWidth
                    size="small"
                    label="Remarks (Optional)"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </Grid>
              </Grid>
            </Paper>
          </>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2,
          backgroundColor: '#FFFFFF',
          borderTop: '1px solid #E2E8F0',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 2,
          flexShrink: 0
        }}
      >
        <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
          <Box>
            <Typography variant="caption" color="#64748B" display="block">
              Total Paying Now ({summary.itemCount} items)
            </Typography>
            <Typography variant="h6" fontWeight={800} color="#059669">
              {formatINR(summary.totalCollect)}
            </Typography>
          </Box>
          {summary.selectedLabels.length > 0 && (
            <Box display="flex" gap={0.5} flexWrap="wrap" maxWidth={380}>
              {summary.selectedLabels.map((lbl, idx) => (
                <Chip key={idx} size="small" label={lbl} sx={{ fontWeight: 700, fontSize: '0.7rem', backgroundColor: '#EFF6FF', color: '#1D4ED8' }} />
              ))}
            </Box>
          )}
        </Box>

        <Box display="flex" gap={1.5} justifyContent="flex-end">
          <Button onClick={() => !submitting && onClose()} sx={{ color: '#64748B', fontWeight: 600, textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || !selectedStudent || summary.itemCount === 0}
            startIcon={!submitting && <ReceiptLongIcon />}
            sx={{
              background: 'linear-gradient(135deg, #059669, #047857)',
              color: '#fff',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '10px',
              px: 3
            }}
          >
            {submitting ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : `Collect ${formatINR(summary.totalCollect)} & Make Receipt`}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default CollectFeeModal;
