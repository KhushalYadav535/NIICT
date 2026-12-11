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
  Checkbox,
  FormControlLabel,
  Paper,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Divider
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AutoAwesomeMotionIcon from '@mui/icons-material/AutoAwesomeMotion';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];
const CATEGORIES = [
  { value: 'exam', label: 'Exam Fee' },
  { value: 'book', label: 'Book / Study Kit' },
  { value: 'lab', label: 'Lab / Practical' },
  { value: 'certificate', label: 'Certificate Fee' },
  { value: 'monthly', label: 'Monthly Fee' },
  { value: 'admission', label: 'Admission Fee' },
  { value: 'other', label: 'Custom Fee' }
];

const GenerateInvoicesModal = ({ open, onClose, students = [], coursePlans = [], onSuccess }) => {
  const now = new Date();
  const todayIso = now.toISOString().split('T')[0];

  const [courseFilter, setCourseFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [dueDate, setDueDate] = useState(todayIso);

  const [includeStudentMonthly, setIncludeStudentMonthly] = useState(true);
  const [monthlyOverride, setMonthlyOverride] = useState('');
  const [extraItems, setExtraItems] = useState([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const billingMonthLabel = `${selectedMonth} ${selectedYear}`;

  const courseOptions = useMemo(() => {
    const set = new Set([
      ...students.map((s) => s.courseName).filter(Boolean),
      ...coursePlans.map((c) => c.courseName).filter(Boolean)
    ]);
    return Array.from(set).sort();
  }, [students, coursePlans]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => courseFilter === 'All' || s.courseName === courseFilter);
  }, [students, courseFilter]);

  useEffect(() => {
    if (!open) return;
    setError('');
    setCourseFilter('All');
    setSelectedIds(students.map((s) => s._id));
    const cur = new Date();
    setSelectedMonth(MONTHS[cur.getMonth()]);
    setSelectedYear(cur.getFullYear());
    setDueDate(cur.toISOString().split('T')[0]);
    setIncludeStudentMonthly(true);
    setMonthlyOverride('');
    setExtraItems([]);
    setSkipDuplicates(true);
    setNotes('');
  }, [open, students]);

  useEffect(() => {
    if (!open) return;
    setSelectedIds(filteredStudents.map((s) => s._id));
  }, [courseFilter, filteredStudents, open]);

  const handleToggleStudent = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAddExtraItem = () => {
    setExtraItems((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), category: 'exam', label: 'Exam Fee', amount: '300' }
    ]);
  };

  const estimatedTotal = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    const chosen = students.filter((s) => selectedSet.has(s._id));
    const extrasSum = extraItems.reduce((sum, it) => sum + Math.max(0, Number(it.amount) || 0), 0);

    return chosen.reduce((sum, s) => {
      let stuTotal = extrasSum;
      if (includeStudentMonthly) {
        stuTotal +=
          monthlyOverride !== '' && Number(monthlyOverride) >= 0
            ? Number(monthlyOverride)
            : Number(s.monthlyFeeAmount) || 0;
      }
      return sum + stuTotal;
    }, 0);
  }, [selectedIds, students, includeStudentMonthly, monthlyOverride, extraItems]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (selectedIds.length === 0) {
      setError('Select at least one student to generate invoices.');
      return;
    }

    const cleanExtras = extraItems
      .map((it) => ({
        category: it.category,
        label: (it.label || '').trim(),
        monthLabel: billingMonthLabel,
        amount: Math.max(0, Number(it.amount) || 0),
        discount: 0
      }))
      .filter((it) => it.label && it.amount > 0);

    if (!includeStudentMonthly && cleanExtras.length === 0) {
      setError('Enable Student Monthly Fee or add at least one Fee Item.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await feeApi.batchGenerateInvoices({
        studentFeeIds: selectedIds,
        billingMonth: billingMonthLabel,
        dueDate,
        includeStudentMonthly,
        monthlyOverride: monthlyOverride === '' ? null : Number(monthlyOverride),
        extraItems: cleanExtras,
        skipDuplicates,
        notes
      });
      onSuccess && onSuccess(res);
      onClose();
    } catch (err) {
      setError(err.message || 'Batch invoice generation failed');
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
          background: 'linear-gradient(135deg, #0F2B6B 0%, #2563EB 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.5}>
          <AutoAwesomeMotionIcon sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
              Generate Invoices (एक साथ कई छात्रों का बिल बनाएं)
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
              महीने, एग्जाम या किसी भी कस्टम फीस के लिए चुने हुए छात्रों के Pending Invoice जनरेट करें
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
          <Alert severity="error" sx={{ mb: 2, borderRadius: '12px' }}>
            {error}
          </Alert>
        )}

        {students.length === 0 ? (
          <Alert severity="warning" sx={{ borderRadius: '12px' }}>
            अभी कोई छात्र फीस रिकॉर्ड में नहीं जोड़ा गया है। पहले <strong>+ New invoice &rarr; Add New Student</strong> से कम से कम 1 छात्र जोड़ें।
          </Alert>
        ) : (
          <>
            <Paper elevation={0} sx={{ p: 2.2, mb: 2.5, borderRadius: '14px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
              <Typography variant="subtitle2" fontWeight={800} color="#0F172A" mb={1.5}>
                1. Period, Due Date &amp; Fee Structure (कब की और कौन सी फीस)
              </Typography>

              <Grid container spacing={1.8} mb={2}>
                <Grid item xs={6} sm={3}>
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <InputLabel>Billing Month</InputLabel>
                    <Select value={selectedMonth} label="Billing Month" onChange={(e) => setSelectedMonth(e.target.value)}>
                      {MONTHS.map((m) => (
                        <MenuItem key={m} value={m}>{m}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <InputLabel>Year</InputLabel>
                    <Select value={selectedYear} label="Year" onChange={(e) => setSelectedYear(Number(e.target.value))}>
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
                    label="Due Date"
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
                    sx={adminTheme.inputSx}
                  />
                </Grid>
              </Grid>

              <Box display="flex" flexWrap="wrap" alignItems="center" gap={2} mb={1.5}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={includeStudentMonthly}
                      onChange={(e) => setIncludeStudentMonthly(e.target.checked)}
                    />
                  }
                  label={<Typography variant="body2" fontWeight={700}>Include each student&apos;s Monthly Fee</Typography>}
                />
                {includeStudentMonthly && (
                  <TextField
                    size="small"
                    type="number"
                    label="Custom Monthly Override (Optional ₹)"
                    value={monthlyOverride}
                    onChange={(e) => setMonthlyOverride(e.target.value)}
                    placeholder="Leave blank for student default"
                    sx={{ ...adminTheme.inputSx, minWidth: 230 }}
                  />
                )}
              </Box>

              <Box display="flex" flexDirection="column" gap={1.2} mb={1.5}>
                {extraItems.map((it) => (
                  <Grid container spacing={1.2} alignItems="center" key={it.id}>
                    <Grid item xs={12} sm={3}>
                      <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                        <InputLabel>Type</InputLabel>
                        <Select
                          value={it.category}
                          label="Type"
                          onChange={(e) =>
                            setExtraItems((prev) =>
                              prev.map((x) => (x.id === it.id ? { ...x, category: e.target.value } : x))
                            )
                          }
                        >
                          {CATEGORIES.map((c) => (
                            <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={5}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Fee Particular"
                        value={it.label}
                        onChange={(e) =>
                          setExtraItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, label: e.target.value } : x))
                          )
                        }
                        sx={adminTheme.inputSx}
                      />
                    </Grid>
                    <Grid item xs={9} sm={3}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label="Amount (₹)"
                        value={it.amount}
                        onChange={(e) =>
                          setExtraItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, amount: e.target.value } : x))
                          )
                        }
                        sx={adminTheme.inputSx}
                      />
                    </Grid>
                    <Grid item xs={3} sm={1}>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setExtraItems((prev) => prev.filter((x) => x.id !== it.id))}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Grid>
                  </Grid>
                ))}
              </Box>

              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <Button size="small" startIcon={<AddIcon />} onClick={handleAddExtraItem} sx={{ textTransform: 'none', fontWeight: 700 }}>
                  Add Extra Fee (Exam / Book / Lab / Custom)
                </Button>
                <FormControlLabel
                  control={<Checkbox size="small" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />}
                  label={<Typography variant="caption" fontWeight={700} color="#475569">Skip students already billed for {billingMonthLabel}</Typography>}
                />
              </Box>
            </Paper>

            <Paper elevation={0} sx={{ p: 2.2, borderRadius: '14px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={1.5}>
                <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                  2. Target Students ({selectedIds.length} selected)
                </Typography>
                <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 230 }}>
                  <InputLabel>Filter by Course / Batch</InputLabel>
                  <Select value={courseFilter} label="Filter by Course / Batch" onChange={(e) => setCourseFilter(e.target.value)}>
                    <MenuItem value="All">All Courses ({students.length})</MenuItem>
                    {courseOptions.map((c) => (
                      <MenuItem key={c} value={c}>{c}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box sx={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '10px', p: 1 }}>
                {filteredStudents.map((s) => (
                  <Box
                    key={s._id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      px: 1,
                      py: 0.5,
                      borderRadius: '8px',
                      '&:hover': { backgroundColor: '#F8FAFC' }
                    }}
                  >
                    <FormControlLabel
                      control={
                        <Checkbox
                          size="small"
                          checked={selectedIds.includes(s._id)}
                          onChange={() => handleToggleStudent(s._id)}
                        />
                      }
                      label={
                        <Typography variant="body2" fontWeight={600}>
                          {s.studentName}{' '}
                          <Typography component="span" variant="caption" color="#64748B">
                            ({s.rollNumber} &bull; {s.courseName})
                          </Typography>
                        </Typography>
                      }
                    />
                    <Chip size="small" label={`Monthly ${formatINR(s.monthlyFeeAmount || 0)}`} sx={{ fontSize: '0.7rem', fontWeight: 700 }} />
                  </Box>
                ))}
              </Box>
            </Paper>
          </>
        )}
      </DialogContent>

      <Divider />
      <DialogActions sx={{ p: 2, px: 3, backgroundColor: '#FFFFFF', justifyContent: 'space-between', flexShrink: 0 }}>
        <Typography variant="caption" color="#475569" fontWeight={700}>
          Estimated Batch Total: <strong style={{ color: '#0F2B6B', fontSize: '0.92rem' }}>{formatINR(estimatedTotal)}</strong>
        </Typography>
        <Box display="flex" gap={1.5}>
          <Button onClick={onClose} disabled={submitting} sx={{ textTransform: 'none', fontWeight: 700, color: '#475569' }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || students.length === 0}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <AutoAwesomeMotionIcon />}
            sx={{ backgroundColor: '#1D4ED8', textTransform: 'none', fontWeight: 800, borderRadius: '10px', px: 3 }}
          >
            {submitting ? 'Generating...' : `Generate ${selectedIds.length} Invoices`}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default GenerateInvoicesModal;
