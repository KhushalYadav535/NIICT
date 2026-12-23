/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  InputAdornment,
  FormControl,
  Select,
  MenuItem,
  Chip,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  Pagination
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AutoAwesomeMotionIcon from '@mui/icons-material/AutoAwesomeMotion';
import PrintIcon from '@mui/icons-material/Print';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import PaymentsIcon from '@mui/icons-material/Payments';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import {
  formatINR,
  buildMonthlyDueWhatsAppText,
  openMonthlyDueRegisterPrintWindow,
  downloadMonthlyDueRegisterPdf
} from '../../utils/feeReceiptGenerator';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];

const BILLING_STATUS_OPTS = [
  { value: 'active', label: 'Active', bg: '#DCFCE7', color: '#15803D' },
  { value: 'completed', label: 'Completed', bg: '#EFF6FF', color: '#1D4ED8' },
  { value: 'paused', label: 'Paused', bg: '#FEF3C7', color: '#B45309' },
  { value: 'dropped', label: 'Dropped', bg: '#FEE2E2', color: '#DC2626' }
];

const MonthlyDueList = ({
  onCollectCombined,
  onOpenLedger,
  onDataChanged,
  refreshSignal = 0
}) => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');
  const [generating, setGenerating] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('priority');
  const [page, setPage] = useState(1);
  const rowsPerPage = 15;

  const billingMonthLabel = `${selectedMonth} ${selectedYear}`;

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await feeApi.getMonthlyDues({ month: billingMonthLabel });
      setReport(res);
      if (res?.autoBilledNow > 0) {
        setBannerMsg(
          `Start-of-month auto-billing generated ${res.autoBilledNow} monthly fee invoice(s) for ${res.targetMonth}.`
        );
        onDataChanged && onDataChanged({ silent: true });
      }
    } catch (err) {
      setError(err.message || 'Failed to load student-wise monthly due list');
    } finally {
      setLoading(false);
    }
  }, [billingMonthLabel, onDataChanged]);

  useEffect(() => {
    loadReport();
  }, [loadReport, refreshSignal]);

  const handleToggleAutoGenerate = async (checked) => {
    setSavingSettings(true);
    try {
      const updated = await feeApi.updateBillingSettings({ autoGenerateOnMonthStart: checked });
      setReport((prev) => (prev ? { ...prev, settings: { ...prev.settings, ...updated } } : prev));
    } catch (err) {
      alert(err.message || 'Failed to update billing setting');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDueDayChange = async (newDay) => {
    setSavingSettings(true);
    try {
      const updated = await feeApi.updateBillingSettings({ monthlyDueDay: Number(newDay) || 10 });
      setReport((prev) => (prev ? { ...prev, settings: { ...prev.settings, ...updated } } : prev));
    } catch (err) {
      alert(err.message || 'Failed to update due day');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleGenerateMonthBills = async (specificStudentIds = null) => {
    setGenerating(true);
    setError('');
    try {
      const res = await feeApi.generateMonthlyDues({
        month: billingMonthLabel,
        dueDay: report?.settings?.monthlyDueDay || 10,
        courseName: specificStudentIds ? 'All' : courseFilter,
        studentFeeIds: specificStudentIds
      });
      setBannerMsg(
        `${billingMonthLabel}: Created ${res.createdCount} invoice(s), skipped ${res.skippedCount}` +
          (res.durationCompletedCount > 0 ? ` (${res.durationCompletedCount} course duration done)` : '') +
          '.'
      );
      await loadReport();
      onDataChanged && onDataChanged({ silent: true });
    } catch (err) {
      setError(err.message || 'Failed to generate monthly bills');
    } finally {
      setGenerating(false);
    }
  };

  const handleBillingStatusChange = async (studentFeeId, nextStatus) => {
    try {
      await feeApi.updateStudentBillingStatus(studentFeeId, nextStatus);
      await loadReport();
      onDataChanged && onDataChanged({ silent: true });
    } catch (err) {
      alert(err.message || 'Could not update student status');
    }
  };

  const handleWhatsAppDueNotice = (row) => {
    const phone10 = (row.phone || '').replace(/\D/g, '').slice(-10);
    const msg = buildMonthlyDueWhatsAppText(row, report?.targetMonth || billingMonthLabel);
    const encoded = encodeURIComponent(msg);
    const url = phone10.length === 10 ? `https://wa.me/91${phone10}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filteredStudents = useMemo(() => {
    const list = report?.students || [];
    const q = search.trim().toLowerCase();
    const filtered = list.filter((row) => {
      if (courseFilter !== 'All' && row.courseName !== courseFilter) return false;
      if (statusFilter === 'due_only' && row.totalDue <= 0) return false;
      else if (statusFilter === 'defaulter' && row.previousDue <= 0) return false;
      else if (statusFilter === 'both_due' && row.dueCategory !== 'defaulter') return false;
      else if (statusFilter === 'arrears_only' && row.dueCategory !== 'arrears_only') return false;
      else if (statusFilter === 'current_due' && row.dueCategory !== 'current_due') return false;
      else if (statusFilter === 'not_billed' && !row.canBillCurrentMonth) return false;
      else if (statusFilter === 'clear' && row.totalDue > 0) return false;

      if (q) {
        const hit =
          (row.rollNumber || '').toLowerCase().includes(q) ||
          (row.studentName || '').toLowerCase().includes(q) ||
          (row.fatherName || '').toLowerCase().includes(q) ||
          (row.phone || '').toLowerCase().includes(q) ||
          (row.courseName || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    if (sortBy === 'priority') return filtered;
    const sorted = filtered.slice();
    sorted.sort((a, b) => {
      if (sortBy === 'total_desc') return (b.totalDue || 0) - (a.totalDue || 0);
      if (sortBy === 'prev_desc') return (b.previousDue || 0) - (a.previousDue || 0);
      if (sortBy === 'name_asc') return (a.studentName || '').localeCompare(b.studentName || '');
      if (sortBy === 'roll_asc') return (a.rollNumber || '').localeCompare(b.rollNumber || '');
      return 0;
    });
    return sorted;
  }, [report, search, courseFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / rowsPerPage));
  const paginatedRows = useMemo(() => {
    const start = (page - 1) * rowsPerPage;
    return filteredStudents.slice(start, start + rowsPerPage);
  }, [filteredStudents, page]);

  const filteredTotals = useMemo(() => {
    return filteredStudents.reduce(
      (acc, r) => {
        acc.prev += Number(r.previousDue) || 0;
        acc.curr += Number(r.currentMonthDue) || 0;
        acc.tot += Number(r.totalDue) || 0;
        return acc;
      },
      { prev: 0, curr: 0, tot: 0 }
    );
  }, [filteredStudents]);

  const handleExportCsv = () => {
    const targetM = report?.targetMonth || billingMonthLabel;
    const headers = [
      'Roll No',
      'Student Name',
      'Father Name',
      'Mobile',
      'Course',
      'Batch',
      'Account Status',
      'Previous Months Breakup',
      'Previous Due (INR)',
      `Current Month ${targetM} Due (INR)`,
      'Total Due (INR)'
    ];
    const rows = filteredStudents.map((r) => {
      const prevTxt = (r.previousMonthsSummary || [])
        .map((m) => `${m.monthLabel}: Rs.${m.amount}`)
        .join(' | ');
      return [
        r.rollNumber,
        `"${(r.studentName || '').replace(/"/g, '""')}"`,
        `"${(r.fatherName || '').replace(/"/g, '""')}"`,
        r.phone || '',
        `"${(r.courseName || '').replace(/"/g, '""')}"`,
        `"${(r.batchTiming || '').replace(/"/g, '""')}"`,
        r.billingStatus,
        `"${prevTxt.replace(/"/g, '""')}"`,
        r.previousDue || 0,
        r.currentMonthDue || 0,
        r.totalDue || 0
      ];
    });
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NIICT_Monthly_Due_List_${targetM.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyDueSummary = async () => {
    const targetM = report?.targetMonth || billingMonthLabel;
    const dueRows = filteredStudents.filter((r) => (Number(r.totalDue) || 0) > 0);
    if (dueRows.length === 0) {
      setBannerMsg(`No pending dues found in the current view for ${targetM}.`);
      return;
    }

    const lines = [
      `*NIICT Fee Due Summary — ${targetM}*`,
      `Total Pending Students: ${dueRows.length}`,
      ``
    ];
    dueRows.forEach((r, idx) => {
      const prevNote = (r.previousMonthsSummary || []).length
        ? ` [${r.previousMonthsSummary.map((m) => m.monthLabel).join(', ')}]`
        : '';
      lines.push(
        `${idx + 1}. ${r.studentName} (${r.rollNumber}) — Prev: ${formatINR(r.previousDue || 0)}${prevNote} + Curr: ${formatINR(r.currentMonthDue || 0)} = *${formatINR(r.totalDue || 0)}*`
      );
    });
    const prevSum = dueRows.reduce((s, r) => s + (Number(r.previousDue) || 0), 0);
    const currSum = dueRows.reduce((s, r) => s + (Number(r.currentMonthDue) || 0), 0);
    const totSum = dueRows.reduce((s, r) => s + (Number(r.totalDue) || 0), 0);
    lines.push(``);
    lines.push(`*Totals:* Prev ${formatINR(prevSum)} + Curr ${formatINR(currSum)} = *${formatINR(totSum)}*`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setBannerMsg(`Copied due summary for ${dueRows.length} student(s) (${targetM}) to clipboard.`);
    } catch {
      setError('Could not copy automatically. Please allow clipboard permission.');
    }
  };

  const summary = report?.summary || {
    totalStudents: 0,
    studentsWithDue: 0,
    defaulterCount: 0,
    bothMonthsDueCount: 0,
    currentOnlyCount: 0,
    clearCount: 0,
    pendingBillingCount: 0,
    totalPreviousDue: 0,
    totalCurrentMonthBilled: 0,
    totalCurrentMonthCollected: 0,
    totalCurrentMonthDue: 0,
    grandTotalDue: 0
  };
  const settings = report?.settings || { autoGenerateOnMonthStart: true, monthlyDueDay: 10 };

  return (
    <Box display="flex" flexDirection="column" gap={2}>
      {bannerMsg && (
        <Alert severity="success" onClose={() => setBannerMsg('')} sx={{ borderRadius: '10px' }}>
          {bannerMsg}
        </Alert>
      )}
      {error && (
        <Alert severity="error" onClose={() => setError('')} sx={{ borderRadius: '10px' }}>
          {error}
        </Alert>
      )}

      {/* TOP 4 EQUAL-SIZE KPI CARDS MATCHING FEE MANAGEMENT DASHBOARD */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            md: 'repeat(4, minmax(185px, 230px))'
          },
          justifyContent: { xs: 'stretch', md: 'space-between' },
          gap: { xs: 1.5, md: 2.5 }
        }}
      >
        {/* 1. All Clear (Green) */}
        <Card
          elevation={0}
          onClick={() => { setStatusFilter((p) => (p === 'clear' ? 'All' : 'clear')); setPage(1); }}
          sx={{
            height: '100%',
            borderRadius: '12px',
            border: statusFilter === 'clear' ? '2.5px solid #0F172A' : '2px solid #064E3B',
            outline: '1.5px solid rgba(255,255,255,0.38)',
            outlineOffset: '-5px',
            background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
            boxShadow: '0 6px 14px -4px rgba(5, 150, 105, 0.35)',
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
            '&:hover': { transform: 'translateY(-2px)' }
          }}
        >
          <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
              <Typography
                variant="h5"
                component="div"
                sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}
              >
                {summary.clearCount} / {summary.totalStudents}
              </Typography>
              <Chip
                size="small"
                label={`${summary.bothMonthsDueCount} both due`}
                sx={{
                  height: 21,
                  fontWeight: 700,
                  fontSize: '0.68rem',
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.45)',
                  flexShrink: 0
                }}
              />
            </Box>
            <Typography variant="subtitle2" component="div" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
              All Clear
            </Typography>
            <Typography variant="caption" component="div" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3, mt: 0.25 }}>
              Students with zero pending dues.
            </Typography>
          </CardContent>
        </Card>

        {/* 2. Grand Total Receivable (Blue) */}
        <Card
          elevation={0}
          onClick={() => { setStatusFilter((p) => (p === 'due_only' ? 'All' : 'due_only')); setPage(1); }}
          sx={{
            height: '100%',
            borderRadius: '12px',
            border: statusFilter === 'due_only' ? '2.5px solid #0F172A' : '2px solid #1E3A8A',
            outline: '1.5px solid rgba(255,255,255,0.38)',
            outlineOffset: '-5px',
            background: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)',
            boxShadow: '0 6px 14px -4px rgba(37, 99, 235, 0.35)',
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
            '&:hover': { transform: 'translateY(-2px)' }
          }}
        >
          <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
              <Typography
                variant="h5"
                component="div"
                sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}
              >
                {formatINR(summary.grandTotalDue)}
              </Typography>
              <Chip
                size="small"
                label={`${summary.studentsWithDue} due`}
                sx={{
                  height: 21,
                  fontWeight: 700,
                  fontSize: '0.68rem',
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.45)',
                  flexShrink: 0
                }}
              />
            </Box>
            <Typography variant="subtitle2" component="div" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
              Total Receivable
            </Typography>
            <Typography variant="caption" component="div" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3, mt: 0.25 }}>
              Previous arrears + current month due.
            </Typography>
          </CardContent>
        </Card>

        {/* 3. Current Month Due (Amber) */}
        <Card
          elevation={0}
          onClick={() => { setStatusFilter((p) => (p === 'current_due' ? 'All' : 'current_due')); setPage(1); }}
          sx={{
            height: '100%',
            borderRadius: '12px',
            border: statusFilter === 'current_due' ? '2.5px solid #0F172A' : '2px solid #78350F',
            outline: '1.5px solid rgba(255,255,255,0.38)',
            outlineOffset: '-5px',
            background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
            boxShadow: '0 6px 14px -4px rgba(217, 119, 6, 0.35)',
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
            '&:hover': { transform: 'translateY(-2px)' }
          }}
        >
          <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
              <Typography
                variant="h5"
                component="div"
                sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}
              >
                {formatINR(summary.totalCurrentMonthDue)}
              </Typography>
              <Chip
                size="small"
                label={`Paid: ${formatINR(summary.totalCurrentMonthCollected)}`}
                sx={{
                  height: 21,
                  fontWeight: 700,
                  fontSize: '0.68rem',
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.45)',
                  flexShrink: 0
                }}
              />
            </Box>
            <Typography variant="subtitle2" component="div" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
              Current ({billingMonthLabel})
            </Typography>
            <Typography variant="caption" component="div" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3, mt: 0.25 }}>
              Billed: {formatINR(summary.totalCurrentMonthBilled)} for month.
            </Typography>
          </CardContent>
        </Card>

        {/* 4. Previous Months Arrears (Red) */}
        <Card
          elevation={0}
          onClick={() => { setStatusFilter((p) => (p === 'defaulter' ? 'All' : 'defaulter')); setPage(1); }}
          sx={{
            height: '100%',
            borderRadius: '12px',
            border: statusFilter === 'defaulter' ? '2.5px solid #0F172A' : '2px solid #7F1D1D',
            outline: '1.5px solid rgba(255,255,255,0.38)',
            outlineOffset: '-5px',
            background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
            boxShadow: '0 6px 14px -4px rgba(220, 38, 38, 0.35)',
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
            '&:hover': { transform: 'translateY(-2px)' }
          }}
        >
          <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
              <Typography
                variant="h5"
                component="div"
                sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}
              >
                {formatINR(summary.totalPreviousDue)}
              </Typography>
              <Chip
                size="small"
                label={`${summary.defaulterCount} students`}
                sx={{
                  height: 21,
                  fontWeight: 700,
                  fontSize: '0.68rem',
                  backgroundColor: 'rgba(255,255,255,0.22)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.45)',
                  flexShrink: 0
                }}
              />
            </Box>
            <Typography variant="subtitle2" component="div" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
              Previous Arrears
            </Typography>
            <Typography variant="caption" component="div" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3, mt: 0.25 }}>
              Unpaid balance from prior months.
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* Compact Control & Filter Bar (Below KPI Cards) */}
      <Paper
        elevation={0}
        sx={{
          p: 1.4,
          borderRadius: '12px',
          border: '1px solid #E2E8F0',
          backgroundColor: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: 1.1
        }}
      >
        <Box display="flex" flexWrap="wrap" gap={1} alignItems="center">
          <TextField
            size="small"
            placeholder="Search roll no, student, father, phone..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#94A3B8', fontSize: 18 }} />
                </InputAdornment>
              )
            }}
            sx={{ flex: '1 1 220px', ...adminTheme.inputSx }}
          />

          <FormControl size="small" sx={{ minWidth: 84, ...adminTheme.inputSx }}>
            <Select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setPage(1);
              }}
            >
              {MONTHS.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 84, ...adminTheme.inputSx }}>
            <Select
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(Number(e.target.value));
                setPage(1);
              }}
            >
              {YEARS.map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 155, ...adminTheme.inputSx }}>
            <Select value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value); setPage(1); }}>
              <MenuItem value="All">All Courses</MenuItem>
              {(report?.distinctCourses || []).map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 175, ...adminTheme.inputSx }}>
            <Select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }}>
              <MenuItem value="priority">Sort: Defaulters First</MenuItem>
              <MenuItem value="total_desc">Highest Total Due</MenuItem>
              <MenuItem value="prev_desc">Highest Prev Arrears</MenuItem>
              <MenuItem value="name_asc">Student Name (A–Z)</MenuItem>
              <MenuItem value="roll_asc">Roll Number</MenuItem>
            </Select>
          </FormControl>

          <Button
            size="small"
            variant="contained"
            disabled={generating}
            startIcon={generating ? <CircularProgress size={14} color="inherit" /> : <AutoAwesomeMotionIcon />}
            onClick={() => handleGenerateMonthBills(null)}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: '8px',
              backgroundColor: summary.pendingBillingCount > 0 ? '#D97706' : '#2563EB',
              '&:hover': { backgroundColor: summary.pendingBillingCount > 0 ? '#B45309' : '#1D4ED8' }
            }}
          >
            {summary.pendingBillingCount > 0
              ? `Generate Bills (${summary.pendingBillingCount})`
              : 'Sync Month Bills'}
          </Button>

          <Button
            size="small"
            variant="contained"
            startIcon={<PictureAsPdfIcon />}
            onClick={() => downloadMonthlyDueRegisterPdf(report, report?.students || filteredStudents, billingMonthLabel)}
            disabled={!report?.students?.some((r) => (Number(r.totalDue) || 0) > 0)}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: '8px',
              backgroundColor: '#DC2626',
              '&:hover': { backgroundColor: '#B91C1C' }
            }}
          >
            Pending PDF (All)
          </Button>

          <Tooltip title="Print A4 Due Register">
            <span>
              <IconButton
                size="small"
                onClick={() => openMonthlyDueRegisterPrintWindow(report, filteredStudents)}
                disabled={filteredStudents.length === 0}
                sx={{ border: '1px solid #CBD5E1', borderRadius: '8px' }}
              >
                <PrintIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Copy Due Summary">
            <span>
              <IconButton
                size="small"
                onClick={handleCopyDueSummary}
                disabled={filteredStudents.length === 0}
                sx={{ border: '1px solid #CBD5E1', borderRadius: '8px' }}
              >
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Export CSV (Excel)">
            <span>
              <IconButton
                size="small"
                onClick={handleExportCsv}
                disabled={filteredStudents.length === 0}
                sx={{ border: '1px solid #CBD5E1', borderRadius: '8px' }}
              >
                <FileDownloadIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Refresh List">
            <IconButton size="small" onClick={loadReport} sx={{ border: '1px solid #CBD5E1', borderRadius: '8px' }}>
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
          <Box display="flex" gap={0.7} flexWrap="wrap" alignItems="center">
            {[
              { key: 'All', label: `All (${summary.totalStudents})` },
              { key: 'due_only', label: `Pending Only (${summary.studentsWithDue})` },
              { key: 'both_due', label: `Prev + Curr (${summary.bothMonthsDueCount})` },
              { key: 'defaulter', label: `Has Arrears (${summary.defaulterCount})` },
              { key: 'current_due', label: `Current Only (${summary.currentOnlyCount})` },
              { key: 'not_billed', label: `Not Billed (${summary.pendingBillingCount})` },
              { key: 'clear', label: `All Clear (${summary.clearCount})` }
            ].map((pill) => {
              const active = statusFilter === pill.key;
              return (
                <Chip
                  key={pill.key}
                  label={pill.label}
                  size="small"
                  onClick={() => { setStatusFilter(pill.key); setPage(1); }}
                  sx={{
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: active ? '#0F2B6B' : '#F1F5F9',
                    color: active ? '#FFFFFF' : '#334155',
                    '&:hover': { backgroundColor: active ? '#1E3A8A' : '#E2E8F0' }
                  }}
                />
              );
            })}
          </Box>

          <Box display="flex" alignItems="center" gap={1}>
            <FormControlLabel
              sx={{ m: 0 }}
              control={
                <Switch
                  size="small"
                  color="success"
                  disabled={savingSettings}
                  checked={Boolean(settings.autoGenerateOnMonthStart)}
                  onChange={(e) => handleToggleAutoGenerate(e.target.checked)}
                />
              }
              label={
                <Typography variant="caption" fontWeight={700} color="#334155">
                  Auto-Bill 1st
                </Typography>
              }
            />
            <FormControl size="small" sx={{ minWidth: 88 }}>
              <Select
                value={settings.monthlyDueDay || 10}
                disabled={savingSettings}
                onChange={(e) => handleDueDayChange(e.target.value)}
                sx={{ fontSize: '0.73rem', height: 26, backgroundColor: '#F8FAFC' }}
              >
                {[1, 5, 7, 10, 15, 20, 25].map((d) => (
                  <MenuItem key={d} value={d} sx={{ fontSize: '0.78rem' }}>
                    Due: {d}th
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </Box>
      </Paper>

      {/* Main Student-wise Table */}
      <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
        {loading ? (
          <Box py={8} display="flex" justifyContent="center" alignItems="center" gap={2}>
            <CircularProgress size={26} />
            <Typography color="#64748B" fontWeight={600}>Calculating student-wise monthly dues...</Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                  <TableRow>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Roll No &amp; Student</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Course &amp; Status</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Previous Arrears</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Current ({billingMonthLabel})</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Total Due</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 6, color: '#64748B' }}>
                        No students match the selected filter for {billingMonthLabel}.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedRows.map((row) => {
                      const stOpt = BILLING_STATUS_OPTS.find((o) => o.value === row.billingStatus) || BILLING_STATUS_OPTS[0];
                      return (
                        <TableRow key={row.studentFeeId} hover>
                          <TableCell>
                            <Box display="flex" alignItems="center" gap={0.8} mb={0.2}>
                              <Chip
                                size="small"
                                label={row.rollNumber}
                                sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8' }}
                              />
                              <Typography
                                variant="body2"
                                fontWeight={700}
                                color="#0F172A"
                                sx={{ cursor: 'pointer', '&:hover': { color: '#2563EB', textDecoration: 'underline' } }}
                                onClick={() => onOpenLedger && onOpenLedger(row.studentFeeId)}
                              >
                                {row.studentName}
                              </Typography>
                            </Box>
                            <Typography variant="caption" color="#64748B" display="block">
                              S/O {row.fatherName || 'N/A'} &bull; {row.phone}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            <Typography variant="body2" fontWeight={600} color="#334155">
                              {row.shortCode || row.courseName}
                            </Typography>
                            <Box display="flex" alignItems="center" gap={0.7} mt={0.3}>
                              <Select
                                size="small"
                                variant="standard"
                                disableUnderline
                                value={row.billingStatus || 'active'}
                                onChange={(e) => handleBillingStatusChange(row.studentFeeId, e.target.value)}
                                sx={{
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  px: 0.9,
                                  py: 0.1,
                                  borderRadius: '6px',
                                  backgroundColor: stOpt.bg,
                                  color: stOpt.color
                                }}
                              >
                                {BILLING_STATUS_OPTS.map((opt) => (
                                  <MenuItem key={opt.value} value={opt.value} sx={{ fontSize: '0.78rem' }}>
                                    {opt.label}
                                  </MenuItem>
                                ))}
                              </Select>
                              <Typography variant="caption" color="#64748B">
                                {formatINR(row.monthlyFeeAmount)}/mo
                              </Typography>
                            </Box>
                          </TableCell>

                          <TableCell>
                            {row.previousDue > 0 ? (
                              <Box>
                                <Typography variant="body2" fontWeight={800} color="#DC2626">
                                  {formatINR(row.previousDue)}
                                </Typography>
                                <Box display="flex" gap={0.4} flexWrap="wrap" mt={0.3}>
                                  {(row.previousMonthsSummary || []).map((m) => (
                                    <Chip
                                      key={m.monthLabel}
                                      size="small"
                                      label={`${m.monthLabel}: ${formatINR(m.amount)}`}
                                      sx={{ height: 19, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#FEE2E2', color: '#991B1B' }}
                                    />
                                  ))}
                                </Box>
                              </Box>
                            ) : (
                              <Typography variant="caption" color="#64748B" fontWeight={600}>
                                ₹0 (No arrears)
                              </Typography>
                            )}
                          </TableCell>

                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                            {row.currentMonthDue > 0 ? (
                              <Box>
                                <Typography variant="body2" fontWeight={800} color="#B45309">
                                  {formatINR(row.currentMonthDue)}
                                </Typography>
                                <Chip
                                  size="small"
                                  label={row.currentMonthStatus === 'partial' ? `Paid ${formatINR(row.currentMonthPaid)}` : 'Pending'}
                                  sx={{
                                    mt: 0.3,
                                    height: 19,
                                    fontSize: '0.66rem',
                                    fontWeight: 700,
                                    bgcolor: '#FEF3C7',
                                    color: '#B45309'
                                  }}
                                />
                              </Box>
                            ) : row.currentMonthStatus === 'paid' ? (
                              <Chip
                                size="small"
                                label="Paid ✓"
                                sx={{ height: 21, fontSize: '0.7rem', fontWeight: 800, bgcolor: '#DCFCE7', color: '#15803D' }}
                              />
                            ) : row.currentMonthStatus === 'course_done' ? (
                              <Chip
                                size="small"
                                label="Course Done"
                                sx={{ height: 21, fontSize: '0.68rem', fontWeight: 700, bgcolor: '#EFF6FF', color: '#1D4ED8' }}
                              />
                            ) : (
                              <Chip
                                size="small"
                                label="Not Billed"
                                sx={{ height: 21, fontSize: '0.68rem', fontWeight: 700, bgcolor: '#F1F5F9', color: '#64748B' }}
                              />
                            )}
                          </TableCell>

                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                            <Typography
                              variant="subtitle2"
                              fontWeight={900}
                              color={row.totalDue > 0 ? (row.previousDue > 0 ? '#DC2626' : '#0F172A') : '#059669'}
                            >
                              {formatINR(row.totalDue)}
                            </Typography>
                            {row.futureDue > 0 && (
                              <Typography variant="caption" color="#64748B" display="block">
                                +{formatINR(row.futureDue)} future
                              </Typography>
                            )}
                          </TableCell>

                          <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                            <Box display="flex" justifyContent="flex-end" gap={0.6} alignItems="center">
                              {row.canBillCurrentMonth && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<AddIcon sx={{ fontSize: 15 }} />}
                                  onClick={() => handleGenerateMonthBills([row.studentFeeId])}
                                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '7px', fontSize: '0.72rem', py: 0.3 }}
                                >
                                  Bill
                                </Button>
                              )}

                              {row.totalDue > 0 && (
                                <Button
                                  size="small"
                                  variant="contained"
                                  startIcon={<PaymentsIcon sx={{ fontSize: 15 }} />}
                                  onClick={() => onCollectCombined && onCollectCombined(row, billingMonthLabel)}
                                  sx={{
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    borderRadius: '7px',
                                    fontSize: '0.74rem',
                                    py: 0.35,
                                    backgroundColor: '#059669',
                                    '&:hover': { backgroundColor: '#047857' }
                                  }}
                                >
                                  Collect Due
                                </Button>
                              )}

                              {row.totalDue > 0 && (
                                <Tooltip title="Send WhatsApp Due Notice">
                                  <IconButton
                                    size="small"
                                    onClick={() => handleWhatsAppDueNotice(row)}
                                    sx={{ color: '#16A34A', border: '1px solid #BBF7D0', borderRadius: '7px' }}
                                  >
                                    <WhatsAppIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}

                              <Tooltip title="View Student Fee History">
                                <IconButton
                                  size="small"
                                  onClick={() => onOpenLedger && onOpenLedger(row.studentFeeId)}
                                  sx={{ color: '#475569', border: '1px solid #E2E8F0', borderRadius: '7px' }}
                                >
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}

                  {filteredStudents.length > 0 && (
                    <TableRow sx={{ backgroundColor: '#EFF6FF' }}>
                      <TableCell colSpan={2} sx={{ fontWeight: 800, color: '#0F2B6B' }}>
                        TOTAL ({filteredStudents.length} Students)
                      </TableCell>
                      <TableCell sx={{ fontWeight: 900, color: '#DC2626' }}>
                        {formatINR(filteredTotals.prev)}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 900, color: '#B45309' }}>
                        {formatINR(filteredTotals.curr)}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 900, color: '#0F2B6B', fontSize: '0.95rem' }}>
                        {formatINR(filteredTotals.tot)}
                      </TableCell>
                      <TableCell />
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {totalPages > 1 && (
              <Box p={1.8} borderTop="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="#64748B">
                  Page {page} of {totalPages} ({filteredStudents.length} students)
                </Typography>
                <Pagination count={totalPages} page={page} onChange={(e, v) => setPage(v)} color="primary" shape="rounded" />
              </Box>
            )}
          </>
        )}
      </Paper>
    </Box>
  );
};

export default MonthlyDueList;
