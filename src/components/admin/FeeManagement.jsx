import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Box,
  Chip,
  Grid,
  Card,
  CardContent,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Pagination,
  CircularProgress,
  Alert,
  Switch,
  FormControlLabel,
  Autocomplete,
  Checkbox
} from '@mui/material';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

import PaymentsIcon from '@mui/icons-material/Payments';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import CloudDownloadIcon from '@mui/icons-material/CloudDownload';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import TodayIcon from '@mui/icons-material/Today';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import SchoolIcon from '@mui/icons-material/School';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import CancelIcon from '@mui/icons-material/Cancel';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import CloseIcon from '@mui/icons-material/Close';
import AssessmentIcon from '@mui/icons-material/Assessment';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import BadgeIcon from '@mui/icons-material/Badge';
import PrintIcon from '@mui/icons-material/Print';
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda';

import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import {
  formatINR,
  openMultiFeeReceiptsPrintWindow,
  downloadMultiFeeReceiptsPdf
} from '../../utils/feeReceiptGenerator';
import FeeStudentEnrollModal from './FeeStudentEnrollModal';
import CollectFeeModal from './CollectFeeModal';
import StudentFeeLedgerModal from './StudentFeeLedgerModal';
import FeeReceiptModal from './FeeReceiptModal';

const FeeManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Core data
  const [summary, setSummary] = useState(null);
  const [coursePlans, setCoursePlans] = useState([]);
  const [students, setStudents] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [unlinkedAdmissions, setUnlinkedAdmissions] = useState([]);

  // Quick Roll Number Lookup bar state
  const [quickSelectedStudent, setQuickSelectedStudent] = useState(null);
  const [quickLookupText, setQuickLookupText] = useState('');

  // Student filters & pagination
  const [studentSearch, setStudentSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [studentPage, setStudentPage] = useState(1);
  const rowsPerPage = 10;

  // Receipt & payment log filters & pagination
  const [receiptSearch, setReceiptSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('All');
  const [receiptStatusFilter, setReceiptStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [collectorFilter, setCollectorFilter] = useState('All');
  const [receiptViewMode, setReceiptViewMode] = useState('receipts'); // 'receipts' | 'items'
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [receiptPage, setReceiptPage] = useState(1);

  // Modals
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [prefillAdmission, setPrefillAdmission] = useState(null);
  const [prefillRollNumber, setPrefillRollNumber] = useState('');

  const [collectModalOpen, setCollectModalOpen] = useState(false);
  const [collectStudent, setCollectStudent] = useState(null);
  const [collectMonthIdx, setCollectMonthIdx] = useState(null);

  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [ledgerStudentId, setLedgerStudentId] = useState(null);

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [activeReceiptStudent, setActiveReceiptStudent] = useState(null);
  const [initialPairedReceipt, setInitialPairedReceipt] = useState(null);
  const [selectedReceiptIds, setSelectedReceiptIds] = useState([]);

  const [importModalOpen, setImportModalOpen] = useState(false);

  // Course fee plan modal
  const [coursePlanModalOpen, setCoursePlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({
    courseName: '',
    shortCode: '',
    durationMonths: 6,
    admissionFee: 500,
    bookFee: 500,
    monthlyFee: 500,
    description: '',
    isActive: true
  });
  const [savingPlan, setSavingPlan] = useState(false);

  const loadAllData = async () => {
    setLoading(true);
    setError('');
    try {
      const [sumData, plansData, studentsData, receiptsData, unlinkedData] = await Promise.all([
        feeApi.getSummary(),
        feeApi.getCourses(),
        feeApi.getStudents(),
        feeApi.getReceipts(),
        feeApi.getUnlinkedAdmissions()
      ]);
      setSummary(sumData);
      setCoursePlans(Array.isArray(plansData) ? plansData : []);
      const sList = Array.isArray(studentsData) ? studentsData : [];
      setStudents(sList);
      const rList = Array.isArray(receiptsData) ? receiptsData : [];
      setReceipts(rList);
      setSelectedReceiptIds((prev) => prev.filter((id) => rList.some((r) => r._id === id)));
      setUnlinkedAdmissions(Array.isArray(unlinkedData) ? unlinkedData : []);

      // Keep quickSelectedStudent fresh if still present
      setQuickSelectedStudent((prev) =>
        prev ? sList.find((x) => x._id === prev._id) || null : null
      );
    } catch (err) {
      console.error('Error loading fee data:', err);
      setError(err.message || 'Failed to load Fee Management data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Handle ?admissionId=XYZ query parameter from AdminDashboard
  useEffect(() => {
    const admissionIdParam = searchParams.get('admissionId');
    if (!admissionIdParam || loading) return;

    const existing = students.find((s) => String(s.admissionId) === String(admissionIdParam));
    if (existing) {
      setLedgerStudentId(existing._id);
      setLedgerModalOpen(true);
      setSearchParams({}, { replace: true });
      return;
    }

    const unlinked = unlinkedAdmissions.find((a) => String(a._id) === String(admissionIdParam));
    if (unlinked) {
      setEditStudent(null);
      setPrefillAdmission(unlinked);
      setPrefillRollNumber('');
      setEnrollModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, loading, students, unlinkedAdmissions, setSearchParams]);

  // Filtered students
  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      const matchSearch =
        !q ||
        (s.studentName || '').toLowerCase().includes(q) ||
        (s.rollNumber || '').toLowerCase().includes(q) ||
        (s.phone || '').includes(q) ||
        (s.fatherName || '').toLowerCase().includes(q) ||
        (s.courseName || '').toLowerCase().includes(q);
      const matchCourse = courseFilter === 'All' || s.courseName === courseFilter;
      return matchSearch && matchCourse;
    });
  }, [students, studentSearch, courseFilter]);

  const paginatedStudents = useMemo(() => {
    const start = (studentPage - 1) * rowsPerPage;
    return filteredStudents.slice(start, start + rowsPerPage);
  }, [filteredStudents, studentPage]);

  const studentTotalPages = Math.max(1, Math.ceil(filteredStudents.length / rowsPerPage));

  const distinctCollectors = useMemo(() => {
    const set = new Set(receipts.map((r) => (r.collectedBy || 'Admin Office').trim()).filter(Boolean));
    return Array.from(set).sort();
  }, [receipts]);

  // Filtered receipts
  const filteredReceipts = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    return receipts.filter((r) => {
      const collector = (r.collectedBy || 'Admin Office').trim();
      const matchSearch =
        !q ||
        (r.receiptNumber || '').toLowerCase().includes(q) ||
        (r.studentName || '').toLowerCase().includes(q) ||
        (r.fatherName || '').toLowerCase().includes(q) ||
        (r.rollNumber || '').toLowerCase().includes(q) ||
        (r.phone || '').includes(q) ||
        (r.transactionRef || '').toLowerCase().includes(q) ||
        collector.toLowerCase().includes(q);
      const matchMode =
        modeFilter === 'All' ||
        (modeFilter === 'Online'
          ? r.paymentMode !== 'Cash'
          : r.paymentMode === modeFilter);
      const matchStatus = receiptStatusFilter === 'All' || r.status === receiptStatusFilter;
      const matchCollector = collectorFilter === 'All' || collector === collectorFilter;
      const matchCategory =
        categoryFilter === 'All' ||
        (r.items || []).some((it) => it.category === categoryFilter);

      let matchDate = true;
      const dt = new Date(r.paymentDate || r.createdAt);
      if (dateFrom) {
        matchDate = matchDate && dt >= new Date(dateFrom);
      }
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        matchDate = matchDate && dt <= end;
      }
      return matchSearch && matchMode && matchStatus && matchCollector && matchCategory && matchDate;
    });
  }, [receipts, receiptSearch, modeFilter, receiptStatusFilter, collectorFilter, categoryFilter, dateFrom, dateTo]);

  const flattenedFeeLogs = useMemo(() => {
    const rows = [];
    filteredReceipts.forEach((r) => {
      (r.items || []).forEach((it, idx) => {
        if (categoryFilter === 'All' || it.category === categoryFilter) {
          rows.push({
            key: `${r._id}_${idx}`,
            receipt: r,
            item: it
          });
        }
      });
    });
    return rows;
  }, [filteredReceipts, categoryFilter]);

  const filteredReceiptTotal = useMemo(() => {
    if (receiptViewMode === 'items') {
      return flattenedFeeLogs
        .filter((row) => row.receipt.status === 'active')
        .reduce((sum, row) => sum + (row.item.amount || 0), 0);
    }
    return filteredReceipts
      .filter((r) => r.status === 'active')
      .reduce((sum, r) => sum + (r.totalAmount || 0), 0);
  }, [filteredReceipts, flattenedFeeLogs, receiptViewMode]);

  const paginatedReceipts = useMemo(() => {
    const start = (receiptPage - 1) * rowsPerPage;
    return filteredReceipts.slice(start, start + rowsPerPage);
  }, [filteredReceipts, receiptPage]);

  const paginatedFeeLogs = useMemo(() => {
    const start = (receiptPage - 1) * rowsPerPage;
    return flattenedFeeLogs.slice(start, start + rowsPerPage);
  }, [flattenedFeeLogs, receiptPage]);

  const receiptTotalPages = Math.max(
    1,
    Math.ceil(
      (receiptViewMode === 'items' ? flattenedFeeLogs.length : filteredReceipts.length) / rowsPerPage
    )
  );

  const studentCountByCourse = useMemo(() => {
    const map = {};
    students.forEach((s) => {
      map[s.courseName] = (map[s.courseName] || 0) + 1;
    });
    return map;
  }, [students]);

  const distinctCourseNames = useMemo(() => {
    const set = new Set([
      ...coursePlans.map((p) => p.courseName),
      ...students.map((s) => s.courseName)
    ]);
    return Array.from(set).filter(Boolean).sort();
  }, [coursePlans, students]);

  // Handlers
  const openNewEnrollModal = (rollPrefill = '') => {
    setEditStudent(null);
    setPrefillAdmission(null);
    setPrefillRollNumber(typeof rollPrefill === 'string' ? rollPrefill : '');
    setEnrollModalOpen(true);
  };

  const handleOpenEditStudent = (student) => {
    setEditStudent(student);
    setPrefillAdmission(null);
    setPrefillRollNumber('');
    setEnrollModalOpen(true);
  };

  const handleOpenCollect = (student = null, monthIdx = null) => {
    setCollectStudent(student);
    setCollectMonthIdx(monthIdx);
    setCollectModalOpen(true);
  };

  const handleOpenLedger = (student) => {
    setLedgerStudentId(student._id);
    setLedgerModalOpen(true);
  };

  const handleViewReceipt = async (receipt, studentObj = null, paired = null) => {
    setActiveReceipt(receipt);
    if (studentObj) {
      setActiveReceiptStudent(studentObj);
    } else {
      const matched = students.find((s) => String(s._id) === String(receipt.studentFeeId)) || null;
      setActiveReceiptStudent(matched);
    }
    setInitialPairedReceipt(paired);
    setReceiptModalOpen(true);
  };

  const toggleSelectReceipt = (receiptId) => {
    setSelectedReceiptIds((prev) =>
      prev.includes(receiptId) ? prev.filter((id) => id !== receiptId) : [...prev, receiptId]
    );
  };

  const buildEntriesForReceipts = (receiptList) =>
    receiptList.map((r) => ({
      receipt: r,
      studentFee: students.find((s) => String(s._id) === String(r.studentFeeId)) || null
    }));

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Delete fee account and all receipts for ${student.studentName} (${student.rollNumber})?`)) {
      return;
    }
    try {
      await feeApi.deleteStudent(student._id);
      await loadAllData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancelReceipt = async (receipt) => {
    const reason = window.prompt(
      `Cancel Receipt ${receipt.receiptNumber} (${formatINR(receipt.totalAmount)})?\nReason:`,
      'Entered by mistake'
    );
    if (reason === null) return;
    try {
      await feeApi.cancelReceipt(receipt._id, reason);
      await loadAllData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleOpenCoursePlanModal = (plan = null) => {
    if (plan) {
      setEditingPlan(plan);
      setPlanForm({
        courseName: plan.courseName || '',
        shortCode: plan.shortCode || '',
        durationMonths: plan.durationMonths || 3,
        admissionFee: plan.admissionFee || 0,
        bookFee: plan.bookFee || 0,
        monthlyFee: plan.monthlyFee || 0,
        description: plan.description || '',
        isActive: plan.isActive !== false
      });
    } else {
      setEditingPlan(null);
      setPlanForm({
        courseName: '',
        shortCode: '',
        durationMonths: 6,
        admissionFee: 500,
        bookFee: 500,
        monthlyFee: 600,
        description: '',
        isActive: true
      });
    }
    setCoursePlanModalOpen(true);
  };

  const handleSaveCoursePlan = async (e) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      if (editingPlan) {
        await feeApi.updateCoursePlan(editingPlan._id, planForm);
      } else {
        await feeApi.createCoursePlan(planForm);
      }
      setCoursePlanModalOpen(false);
      await loadAllData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeleteCoursePlan = async (plan) => {
    if (!window.confirm(`Delete fee plan for "${plan.courseName}"? (Existing enrolled students will keep their fee records.)`)) {
      return;
    }
    try {
      await feeApi.deleteCoursePlan(plan._id);
      await loadAllData();
    } catch (err) {
      alert(err.message);
    }
  };

  const exportReceiptsCsv = () => {
    if (receiptViewMode === 'items') {
      const headers = [
        'Receipt Number', 'Date & Time', 'Roll Number', 'Student Name', 'Father Name', 'Phone',
        'Course', 'Fee Category', 'Month / Particular', 'Paid Amount', 'Discount',
        'Payment Mode', 'Transaction Ref', 'Collected By', 'Status'
      ];
      const rows = flattenedFeeLogs.map(({ receipt: r, item: it }) => [
        r.receiptNumber,
        `"${new Date(r.paymentDate || r.createdAt).toLocaleString('en-IN')}"`,
        r.rollNumber,
        `"${(r.studentName || '').replace(/"/g, '""')}"`,
        `"${(r.fatherName || '').replace(/"/g, '""')}"`,
        r.phone || '',
        `"${(r.courseName || '').replace(/"/g, '""')}"`,
        it.category,
        `"${(it.monthLabel || it.label || '').replace(/"/g, '""')}"`,
        it.amount || 0,
        it.discount || 0,
        r.paymentMode || 'Cash',
        `"${(r.transactionRef || '').replace(/"/g, '""')}"`,
        `"${(r.collectedBy || 'Admin Office').replace(/"/g, '""')}"`,
        r.status
      ]);
      const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NIICT_Itemwise_Fee_Log_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const headers = [
      'Receipt Number', 'Date & Time', 'Roll Number', 'Student Name', 'Father Name', 'Phone',
      'Course', 'Particulars & Months', 'Subtotal', 'Discount', 'Net Paid',
      'Payment Mode', 'Transaction Ref', 'Collected By', 'Status'
    ];
    const rows = filteredReceipts.map((r) => [
      r.receiptNumber,
      `"${new Date(r.paymentDate || r.createdAt).toLocaleString('en-IN')}"`,
      r.rollNumber,
      `"${(r.studentName || '').replace(/"/g, '""')}"`,
      `"${(r.fatherName || '').replace(/"/g, '""')}"`,
      r.phone || '',
      `"${(r.courseName || '').replace(/"/g, '""')}"`,
      `"${(r.items || []).map((i) => `${i.label}: ${i.amount}`).join(' | ').replace(/"/g, '""')}"`,
      r.subtotal || 0,
      r.discount || 0,
      r.totalAmount || 0,
      r.paymentMode || 'Cash',
      `"${(r.transactionRef || '').replace(/"/g, '""')}"`,
      `"${(r.collectedBy || 'Admin Office').replace(/"/g, '""')}"`,
      r.status
    ]);

    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NIICT_Fee_Receipts_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCourseReportCsv = () => {
    const breakdown = summary?.courseBreakdown || [];
    const headers = ['Course Name', 'Students', 'Admission Collected', 'Book Collected', 'Monthly Collected', 'Total Collected'];
    const rows = breakdown.map((c) => [
      `"${c.courseName.replace(/"/g, '""')}"`,
      c.students,
      c.admissionCollected,
      c.bookCollected,
      c.monthlyCollected,
      c.totalCollected
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NIICT_Course_Fee_Report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const planTotalPreview =
    (Number(planForm.admissionFee) || 0) +
    (Number(planForm.bookFee) || 0) +
    (Number(planForm.monthlyFee) || 0) * Math.max(1, Number(planForm.durationMonths) || 1);

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: adminTheme.bg, pt: 3.5, pb: 10 }}>
      <Box sx={{ position: 'fixed', top: '-10%', left: '-10%', width: '50vw', height: '50vw', background: adminTheme.glowTop, zIndex: 0, pointerEvents: 'none' }} />
      <Box sx={{ position: 'fixed', bottom: '-10%', right: '-10%', width: '50vw', height: '50vw', background: adminTheme.glowBottom, zIndex: 0, pointerEvents: 'none' }} />

      <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
        {/* 1. HEADER BANNER */}
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, md: 3.5 },
              mb: 3,
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
              border: adminTheme.cardBorder,
              boxShadow: adminTheme.cardShadow,
              display: 'flex',
              flexDirection: { xs: 'column', lg: 'row' },
              alignItems: { xs: 'flex-start', lg: 'center' },
              justifyContent: 'space-between',
              gap: 2.5
            }}
          >
            <Box display="flex" alignItems="center" gap={2}>
              <Box
                sx={{
                  width: 58,
                  height: 58,
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #059669, #047857)',
                  boxShadow: '0 10px 25px -5px rgba(5,150,105,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff'
                }}
              >
                <PaymentsIcon sx={{ fontSize: 30 }} />
              </Box>
              <Box>
                <Box display="flex" alignItems="center" gap={1.2} flexWrap="wrap">
                  <Typography variant="h4" fontWeight={800} color="#0F172A">
                    Course Fee <span style={{ color: '#059669' }}>Management</span>
                  </Typography>
                  <Chip
                    label="Admission • Book • Monthly • Receipt"
                    size="small"
                    sx={{
                      backgroundColor: '#ECFDF5',
                      color: '#059669',
                      border: '1px solid #A7F3D0',
                      fontWeight: 700,
                      fontSize: '0.72rem'
                    }}
                  />
                </Box>
                <Typography variant="body2" color="#64748B" sx={{ mt: 0.4 }}>
                  छात्र जोड़ें, रोल नंबर से तुरंत खोजें, एडमिशन/किताब/महीने की फीस जमा करें और रसीद प्रिंट करें।
                </Typography>
              </Box>
            </Box>

            <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={loadAllData}
                sx={{
                  borderColor: '#E2E8F0',
                  color: '#475569',
                  backgroundColor: '#FFFFFF',
                  textTransform: 'none',
                  fontWeight: 600,
                  borderRadius: '12px'
                }}
              >
                Refresh
              </Button>
              <Button
                variant="outlined"
                startIcon={<CloudDownloadIcon />}
                onClick={() => setImportModalOpen(true)}
                sx={{
                  borderColor: '#BFDBFE',
                  color: '#2563EB',
                  backgroundColor: '#EFF6FF',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: '12px',
                  '&:hover': { backgroundColor: '#DBEAFE' }
                }}
              >
                Import Admissions ({unlinkedAdmissions.length})
              </Button>
              <Button
                variant="contained"
                startIcon={<PaymentsIcon />}
                onClick={() => handleOpenCollect(null)}
                sx={{
                  background: 'linear-gradient(135deg, #059669, #047857)',
                  color: '#fff',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: '12px',
                  px: 2.2
                }}
              >
                Quick Collect by Roll No
              </Button>
              <Button
                variant="contained"
                startIcon={<PersonAddIcon />}
                onClick={() => openNewEnrollModal('')}
                sx={{
                  background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                  color: '#fff',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: '12px',
                  px: 2.5,
                  boxShadow: '0 6px 16px -2px rgba(37,99,235,0.3)'
                }}
              >
                Add Student &amp; Fee
              </Button>
            </Box>
          </Paper>
        </motion.div>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: '14px' }}>
            {error}
          </Alert>
        )}

        {/* 1.5 QUICK ROLL NUMBER SEARCH & AUTO-FILL PANEL */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            mb: 3.5,
            borderRadius: '18px',
            border: '1.5px solid #BFDBFE',
            background: 'linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 100%)',
            boxShadow: adminTheme.cardShadow
          }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={5}>
              <Typography variant="subtitle2" fontWeight={800} color="#1E3A8A" display="flex" alignItems="center" gap={0.8} mb={0.8}>
                <BadgeIcon sx={{ fontSize: 18, color: '#2563EB' }} />
                Roll Number Quick Search (रोल नंबर डालकर छात्र की डिटेल निकालें)
              </Typography>
              <Autocomplete
                options={students}
                value={quickSelectedStudent}
                onChange={(e, val) => setQuickSelectedStudent(val)}
                inputValue={quickLookupText}
                onInputChange={(e, val) => setQuickLookupText(val)}
                getOptionLabel={(opt) =>
                  opt ? `${opt.rollNumber} — ${opt.studentName} (S/O ${opt.fatherName || 'N/A'})` : ''
                }
                isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
                noOptionsText={
                  <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                    <Typography variant="caption">No student with Roll/Name &quot;{quickLookupText}&quot;</Typography>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => openNewEnrollModal(quickLookupText)}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                    >
                      + Add Student ({quickLookupText || 'New'})
                    </Button>
                  </Box>
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                    placeholder="Enter Roll Number, Student Name or Mobile..."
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
            </Grid>

            <Grid item xs={12} md={7}>
              {quickSelectedStudent ? (
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    borderRadius: '14px',
                    border: '1px solid #A7F3D0',
                    backgroundColor: '#FFFFFF',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2
                  }}
                >
                  <Box>
                    <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                      <Chip size="small" label={quickSelectedStudent.rollNumber} sx={{ fontWeight: 800, backgroundColor: '#EFF6FF', color: '#1D4ED8' }} />
                      <Typography fontWeight={800} color="#0F172A">{quickSelectedStudent.studentName}</Typography>
                      <Typography variant="caption" color="#475569">
                        S/O <strong>{quickSelectedStudent.fatherName || 'N/A'}</strong> &bull; {quickSelectedStudent.phone}
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="#059669" fontWeight={700} display="block" mt={0.5}>
                      Course: {quickSelectedStudent.courseName} &bull; Total Paid: {formatINR(quickSelectedStudent.totalPaid)}
                    </Typography>
                  </Box>

                  <Box display="flex" gap={1}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<VisibilityIcon />}
                      onClick={() => handleOpenLedger(quickSelectedStudent)}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                    >
                      History
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<PaymentsIcon />}
                      onClick={() => handleOpenCollect(quickSelectedStudent)}
                      sx={{
                        backgroundColor: '#059669',
                        textTransform: 'none',
                        fontWeight: 700,
                        borderRadius: '8px',
                        '&:hover': { backgroundColor: '#047857' }
                      }}
                    >
                      Collect Fee
                    </Button>
                  </Box>
                </Paper>
              ) : (
                <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1.5} sx={{ color: '#475569' }}>
                  <Typography variant="body2">
                    पुराने छात्र का <strong>रोल नंबर</strong> सर्च करते ही उसका नाम, पिता का नाम और कोर्स ऑटो-फिल हो जाएगा। नया छात्र जोड़ने के लिए <strong>Add Student &amp; Fee</strong> दबाएं।
                  </Typography>
                  {quickLookupText.trim() && (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<PersonAddIcon />}
                      onClick={() => openNewEnrollModal(quickLookupText.trim())}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                    >
                      + Add &quot;{quickLookupText.trim()}&quot;
                    </Button>
                  )}
                </Box>
              )}
            </Grid>
          </Grid>
        </Paper>

        {/* 2. KPI CARDS (NO Balance Due shown) */}
        <Grid container spacing={2.5} mb={4}>
          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: '#FFFFFF', border: adminTheme.cardBorder, borderRadius: '18px', boxShadow: adminTheme.cardShadow }}>
              <CardContent sx={{ p: 2.8 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                      Total Collected
                    </Typography>
                    <Typography variant="h4" fontWeight={800} color="#059669" mt={0.5}>
                      {formatINR(summary?.totalCollected || 0)}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.3, borderRadius: '12px', background: '#ECFDF5', color: '#059669' }}>
                    <AccountBalanceWalletIcon />
                  </Box>
                </Box>
                <Typography variant="caption" color="#64748B" display="block" mt={1.5}>
                  Adm: <strong>{formatINR(summary?.admissionCollected || 0)}</strong> &bull; Book: <strong>{formatINR(summary?.bookCollected || 0)}</strong> &bull; Mon: <strong>{formatINR(summary?.monthlyCollected || 0)}</strong>
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: '#FFFFFF', border: adminTheme.cardBorder, borderRadius: '18px', boxShadow: adminTheme.cardShadow }}>
              <CardContent sx={{ p: 2.8 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                      Today&apos;s Collection
                    </Typography>
                    <Typography variant="h4" fontWeight={800} color="#0F172A" mt={0.5}>
                      {formatINR(summary?.todayCollection || 0)}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.3, borderRadius: '12px', background: '#FFFBEB', color: '#D97706' }}>
                    <TodayIcon />
                  </Box>
                </Box>
                <Typography variant="caption" color="#64748B" display="block" mt={1.5}>
                  Cash: <strong style={{ color: '#059669' }}>{formatINR(summary?.todayCash || 0)}</strong> &bull; Online: <strong style={{ color: '#2563EB' }}>{formatINR(summary?.todayOnline || 0)}</strong>
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: '#FFFFFF', border: adminTheme.cardBorder, borderRadius: '18px', boxShadow: adminTheme.cardShadow }}>
              <CardContent sx={{ p: 2.8 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                      This Month Collection
                    </Typography>
                    <Typography variant="h4" fontWeight={800} color="#2563EB" mt={0.5}>
                      {formatINR(summary?.monthCollection || 0)}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.3, borderRadius: '12px', background: '#EFF6FF', color: '#2563EB' }}>
                    <CalendarMonthIcon />
                  </Box>
                </Box>
                <Typography variant="caption" color="#64748B" display="block" mt={1.5}>
                  {summary?.totalReceipts || 0} active receipt(s) issued
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} lg={3}>
            <Card sx={{ background: '#FFFFFF', border: adminTheme.cardBorder, borderRadius: '18px', boxShadow: adminTheme.cardShadow }}>
              <CardContent sx={{ p: 2.8 }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="caption" color="#64748B" fontWeight={700} textTransform="uppercase">
                      Enrolled &amp; Courses
                    </Typography>
                    <Typography variant="h4" fontWeight={800} color="#0F172A" mt={0.5}>
                      {summary?.totalStudents || 0} <span style={{ fontSize: '1rem', fontWeight: 600, color: '#64748B' }}>Students</span>
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.3, borderRadius: '12px', background: '#F5F3FF', color: '#7C3AED' }}>
                    <SchoolIcon />
                  </Box>
                </Box>
                <Typography variant="caption" color="#64748B" display="block" mt={1.5}>
                  {coursePlans.length} computer courses configured
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* 3. TABS WORKSPACE */}
        <Paper elevation={0} sx={{ borderRadius: '20px', border: adminTheme.cardBorder, boxShadow: adminTheme.cardShadow, overflow: 'hidden', background: '#FFFFFF' }}>
          <Box sx={{ borderBottom: '1px solid #E2E8F0', px: 2, backgroundColor: '#F8FAFC' }}>
            <Tabs
              value={activeTab}
              onChange={(e, v) => setActiveTab(v)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: '0.92rem', py: 2 },
                '& .Mui-selected': { color: '#2563EB' }
              }}
            >
              <Tab icon={<AccountBalanceWalletIcon fontSize="small" />} iconPosition="start" label={`Students List (${students.length})`} />
              <Tab icon={<ReceiptLongIcon fontSize="small" />} iconPosition="start" label={`Payment History & Receipts (${receipts.length})`} />
              <Tab icon={<SchoolIcon fontSize="small" />} iconPosition="start" label={`Course Fee Plans (${coursePlans.length})`} />
              <Tab icon={<AssessmentIcon fontSize="small" />} iconPosition="start" label="Collection Reports" />
            </Tabs>
          </Box>

          {loading ? (
            <Box py={10} textAlign="center">
              <CircularProgress />
              <Typography variant="body2" color="#64748B" mt={2}>Loading Fee Management Workspace...</Typography>
            </Box>
          ) : (
            <>
              {/* TAB 0: STUDENTS LIST */}
              {activeTab === 0 && (
                <Box>
                  <Box sx={{ p: 2.5, borderBottom: '1px solid #E2E8F0', display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box display="flex" gap={1.5} flexWrap="wrap" sx={{ flex: 1 }}>
                      <TextField
                        size="small"
                        placeholder="Search student, roll no, father name, phone..."
                        value={studentSearch}
                        onChange={(e) => { setStudentSearch(e.target.value); setStudentPage(1); }}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon sx={{ color: '#94A3B8', fontSize: 20 }} />
                            </InputAdornment>
                          )
                        }}
                        sx={{ ...adminTheme.inputSx, minWidth: { xs: '100%', sm: 280 } }}
                      />

                      <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 220 }}>
                        <InputLabel>Filter Course</InputLabel>
                        <Select
                          value={courseFilter}
                          label="Filter Course"
                          onChange={(e) => { setCourseFilter(e.target.value); setStudentPage(1); }}
                        >
                          <MenuItem value="All">All Computer Courses</MenuItem>
                          {distinctCourseNames.map((c) => (
                            <MenuItem key={c} value={c}>{c}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Box>

                    <Typography variant="body2" color="#64748B" fontWeight={600}>
                      Showing {filteredStudents.length} of {students.length} students
                    </Typography>
                  </Box>

                  <TableContainer>
                    <Table>
                      <TableHead sx={{ backgroundColor: adminTheme.tableHeadBg }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Roll No / Student</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Course</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Adm &amp; Book Paid</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Paid Months (किस-किस माह की फीस)</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Total Paid &amp; Last Entry</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {paginatedStudents.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                              <Typography variant="h6" color="#64748B" fontWeight={700}>
                                No students added yet
                              </Typography>
                              <Typography variant="body2" color="#94A3B8" mb={2}>
                                Click &quot;Add Student &amp; Fee&quot; or &quot;Import Admissions&quot; to add students first.
                              </Typography>
                              <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => openNewEnrollModal('')} sx={{ textTransform: 'none', borderRadius: '10px' }}>
                                Add First Student
                              </Button>
                            </TableCell>
                          </TableRow>
                        ) : (
                          paginatedStudents.map((s) => {
                            const paidMonths = (s.monthlyInstallments || []).filter((m) => (m.paidAmount || 0) > 0);
                            return (
                              <TableRow key={s._id} hover sx={{ '&:hover': { backgroundColor: '#F8FAFC' } }}>
                                <TableCell>
                                  <Chip size="small" label={s.rollNumber} sx={{ mb: 0.4, height: 20, fontSize: '0.7rem', fontWeight: 800, backgroundColor: '#EFF6FF', color: '#1D4ED8' }} />
                                  <Typography fontWeight={800} color="#0F172A" fontSize="0.92rem">
                                    {s.studentName}
                                  </Typography>
                                  <Typography variant="caption" color="#475569" display="block">
                                    S/O {s.fatherName || 'N/A'} &bull; {s.phone}
                                  </Typography>
                                </TableCell>

                                <TableCell>
                                  <Typography variant="body2" fontWeight={700} color="#0F172A">
                                    {s.courseName}
                                  </Typography>
                                  <Typography variant="caption" color="#64748B">
                                    Monthly Rate: {formatINR(s.monthlyFeeAmount)}
                                  </Typography>
                                </TableCell>

                                <TableCell>
                                  <Box display="flex" flexDirection="column" gap={0.6}>
                                    <Chip
                                      size="small"
                                      label={`Adm: ${formatINR(s.admissionFee?.paid || 0)}${s.admissionFee?.paidDate ? ` (${new Date(s.admissionFee.paidDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })})` : ''}`}
                                      sx={{
                                        height: 22,
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        backgroundColor: (s.admissionFee?.paid || 0) > 0 ? '#ECFDF5' : '#F1F5F9',
                                        color: (s.admissionFee?.paid || 0) > 0 ? '#059669' : '#64748B'
                                      }}
                                    />
                                    <Chip
                                      size="small"
                                      icon={<MenuBookIcon sx={{ fontSize: '12px !important' }} />}
                                      label={`Book: ${formatINR(s.bookFee?.paid || 0)}${s.bookFee?.booksIssued ? ' (Issued ✓)' : ''}`}
                                      sx={{
                                        height: 22,
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        backgroundColor: (s.bookFee?.paid || 0) > 0 ? '#F5F3FF' : '#F1F5F9',
                                        color: (s.bookFee?.paid || 0) > 0 ? '#7C3AED' : '#64748B'
                                      }}
                                    />
                                  </Box>
                                </TableCell>

                                <TableCell sx={{ maxWidth: 240 }}>
                                  {paidMonths.length === 0 ? (
                                    <Typography variant="caption" color="#94A3B8">No monthly fee paid yet</Typography>
                                  ) : (
                                    <Box display="flex" gap={0.5} flexWrap="wrap">
                                      {paidMonths.map((m) => (
                                        <Chip
                                          key={`${m.monthIndex}_${m.monthLabel}`}
                                          size="small"
                                          label={`${m.monthLabel} (${formatINR(m.paidAmount)})`}
                                          sx={{
                                            height: 21,
                                            fontSize: '0.68rem',
                                            fontWeight: 700,
                                            backgroundColor: '#ECFDF5',
                                            color: '#047857',
                                            border: '1px solid #A7F3D0'
                                          }}
                                        />
                                      ))}
                                    </Box>
                                  )}
                                </TableCell>

                                <TableCell>
                                  <Typography variant="body2" fontWeight={800} color="#059669">
                                    Total Paid: {formatINR(s.totalPaid)}
                                  </Typography>
                                  {s.lastReceipt ? (
                                    <>
                                      <Typography variant="caption" color="#475569" display="block" sx={{ mt: 0.3, fontSize: '0.7rem' }}>
                                        Last: <strong>{formatINR(s.lastReceipt.totalAmount)}</strong> on{' '}
                                        {new Date(s.lastReceipt.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}{' '}
                                        ({s.lastReceipt.paymentMode})
                                      </Typography>
                                      <Typography variant="caption" color="#1D4ED8" fontWeight={700} display="block" sx={{ fontSize: '0.68rem' }}>
                                        Collected by: {s.lastReceipt.collectedBy || 'Admin Office'}
                                      </Typography>
                                    </>
                                  ) : (
                                    <Typography variant="caption" color="#94A3B8" display="block" sx={{ mt: 0.3, fontSize: '0.7rem' }}>
                                      No payments yet
                                    </Typography>
                                  )}
                                </TableCell>

                                <TableCell align="right">
                                  <Box display="flex" gap={0.8} justifyContent="flex-end" flexWrap="wrap">
                                    <Button
                                      size="small"
                                      variant="contained"
                                      startIcon={<PaymentsIcon sx={{ fontSize: 15 }} />}
                                      onClick={() => handleOpenCollect(s)}
                                      sx={{
                                        backgroundColor: '#059669',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        borderRadius: '8px',
                                        fontSize: '0.75rem',
                                        '&:hover': { backgroundColor: '#047857' }
                                      }}
                                    >
                                      Collect Fee
                                    </Button>
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      startIcon={<VisibilityIcon sx={{ fontSize: 15 }} />}
                                      onClick={() => handleOpenLedger(s)}
                                      sx={{
                                        borderColor: '#BFDBFE',
                                        color: '#2563EB',
                                        backgroundColor: '#EFF6FF',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        borderRadius: '8px',
                                        fontSize: '0.75rem'
                                      }}
                                    >
                                      History
                                    </Button>
                                    {s.lastReceipt && (
                                      <Tooltip title={`Print Last Receipt (${s.lastReceipt.receiptNumber})`}>
                                        <IconButton
                                          size="small"
                                          onClick={async () => {
                                            try {
                                              const detail = await feeApi.getReceiptDetail(s.lastReceipt._id);
                                              handleViewReceipt(detail.receipt, detail.studentFee || s);
                                            } catch (err) {
                                              alert(err.message);
                                            }
                                          }}
                                          sx={{ color: '#059669', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5', borderRadius: '8px' }}
                                        >
                                          <ReceiptLongIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    )}
                                    <Tooltip title="Edit Student">
                                      <IconButton size="small" onClick={() => handleOpenEditStudent(s)} sx={{ color: '#475569', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                                        <EditIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Delete Fee Record">
                                      <IconButton size="small" onClick={() => handleDeleteStudent(s)} sx={{ color: '#DC2626', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', borderRadius: '8px' }}>
                                        <DeleteOutlineIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  <Box sx={{ p: 2, borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" color="#64748B">
                      Page {studentPage} of {studentTotalPages}
                    </Typography>
                    <Pagination
                      count={studentTotalPages}
                      page={studentPage}
                      onChange={(e, v) => setStudentPage(v)}
                      color="primary"
                      shape="rounded"
                    />
                  </Box>
                </Box>
              )}

              {/* TAB 1: PAYMENT HISTORY & RECEIPTS */}
              {activeTab === 1 && (
                <Box>
                  <Box sx={{ p: 2.5, borderBottom: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
                      <Box>
                        <Typography variant="h6" fontWeight={800} color="#0F172A">
                          Fee Payment History &amp; Receipts (किसने, कितना, किस मंथ की, कब जमा की)
                        </Typography>
                        <Typography variant="caption" color="#64748B">
                          Complete history of Roll No, Student, Father Name, Course, Fee Month, Date, Cash/Online &amp; Collector.
                        </Typography>
                      </Box>

                      <Box display="flex" gap={1} sx={{ backgroundColor: '#F1F5F9', p: 0.5, borderRadius: '10px' }}>
                        <Button
                          size="small"
                          onClick={() => { setReceiptViewMode('receipts'); setReceiptPage(1); }}
                          sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            borderRadius: '8px',
                            px: 1.8,
                            backgroundColor: receiptViewMode === 'receipts' ? '#FFFFFF' : 'transparent',
                            color: receiptViewMode === 'receipts' ? '#2563EB' : '#64748B',
                            boxShadow: receiptViewMode === 'receipts' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                          }}
                        >
                          Receipt-wise ({filteredReceipts.length})
                        </Button>
                        <Button
                          size="small"
                          onClick={() => { setReceiptViewMode('items'); setReceiptPage(1); }}
                          sx={{
                            textTransform: 'none',
                            fontWeight: 700,
                            borderRadius: '8px',
                            px: 1.8,
                            backgroundColor: receiptViewMode === 'items' ? '#FFFFFF' : 'transparent',
                            color: receiptViewMode === 'items' ? '#2563EB' : '#64748B',
                            boxShadow: receiptViewMode === 'items' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                          }}
                        >
                          Item-wise Log ({flattenedFeeLogs.length})
                        </Button>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box display="flex" gap={1.5} flexWrap="wrap" alignItems="center">
                        <TextField
                          size="small"
                          placeholder="Search receipt, roll no, student, collector..."
                          value={receiptSearch}
                          onChange={(e) => { setReceiptSearch(e.target.value); setReceiptPage(1); }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <SearchIcon sx={{ color: '#94A3B8', fontSize: 20 }} />
                              </InputAdornment>
                            )
                          }}
                          sx={{ ...adminTheme.inputSx, minWidth: 230 }}
                        />

                        <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 165 }}>
                          <InputLabel>Collected By</InputLabel>
                          <Select value={collectorFilter} label="Collected By" onChange={(e) => { setCollectorFilter(e.target.value); setReceiptPage(1); }}>
                            <MenuItem value="All">All Collectors</MenuItem>
                            {distinctCollectors.map((c) => (
                              <MenuItem key={c} value={c}>{c}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>

                        <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 145 }}>
                          <InputLabel>Fee Category</InputLabel>
                          <Select value={categoryFilter} label="Fee Category" onChange={(e) => { setCategoryFilter(e.target.value); setReceiptPage(1); }}>
                            <MenuItem value="All">All Fee Types</MenuItem>
                            <MenuItem value="admission">Admission Fee</MenuItem>
                            <MenuItem value="book">Book Fee</MenuItem>
                            <MenuItem value="monthly">Monthly Fee</MenuItem>
                            <MenuItem value="other">Other / Exam Fee</MenuItem>
                          </Select>
                        </FormControl>

                        <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 135 }}>
                          <InputLabel>Payment Mode</InputLabel>
                          <Select value={modeFilter} label="Payment Mode" onChange={(e) => { setModeFilter(e.target.value); setReceiptPage(1); }}>
                            <MenuItem value="All">All Modes</MenuItem>
                            <MenuItem value="Cash">Cash</MenuItem>
                            <MenuItem value="Online">All Online (UPI/Bank/Card)</MenuItem>
                            {['UPI', 'Bank Transfer', 'Card', 'Cheque'].map((m) => (
                              <MenuItem key={m} value={m}>{m}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>

                        <FormControl size="small" sx={{ ...adminTheme.inputSx, minWidth: 120 }}>
                          <InputLabel>Status</InputLabel>
                          <Select value={receiptStatusFilter} label="Status" onChange={(e) => { setReceiptStatusFilter(e.target.value); setReceiptPage(1); }}>
                            <MenuItem value="All">All</MenuItem>
                            <MenuItem value="active">Active</MenuItem>
                            <MenuItem value="cancelled">Cancelled</MenuItem>
                          </Select>
                        </FormControl>

                        <TextField
                          size="small"
                          type="date"
                          label="From"
                          InputLabelProps={{ shrink: true }}
                          value={dateFrom}
                          onChange={(e) => { setDateFrom(e.target.value); setReceiptPage(1); }}
                          sx={adminTheme.inputSx}
                        />
                        <TextField
                          size="small"
                          type="date"
                          label="To"
                          InputLabelProps={{ shrink: true }}
                          value={dateTo}
                          onChange={(e) => { setDateTo(e.target.value); setReceiptPage(1); }}
                          sx={adminTheme.inputSx}
                        />
                      </Box>

                      <Box display="flex" gap={1.5} alignItems="center">
                        <Chip
                          label={`Filtered Active Total: ${formatINR(filteredReceiptTotal)}`}
                          sx={{ backgroundColor: '#ECFDF5', color: '#059669', fontWeight: 800, border: '1px solid #A7F3D0' }}
                        />
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<FileDownloadIcon />}
                          onClick={exportReceiptsCsv}
                          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
                        >
                          Export CSV
                        </Button>
                      </Box>
                    </Box>
                    {receiptViewMode === 'receipts' && (() => {
                      const selectedReceipts = receipts.filter((r) => selectedReceiptIds.includes(r._id));
                      const activeFiltered = filteredReceipts.filter((r) => r.status === 'active');
                      const sheetCount = Math.ceil(selectedReceipts.length / 2);

                      return (
                        <Box
                          sx={{
                            p: 1.4,
                            borderRadius: '10px',
                            border: selectedReceipts.length > 0 ? '1px solid #93C5FD' : '1px dashed #CBD5E1',
                            backgroundColor: selectedReceipts.length > 0 ? '#EFF6FF' : '#F8FAFC',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 1.5
                          }}
                        >
                          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                            <ViewAgendaIcon sx={{ color: selectedReceipts.length > 0 ? '#1D4ED8' : '#64748B', fontSize: 20 }} />
                            {selectedReceipts.length > 0 ? (
                              <Typography variant="body2" fontWeight={700} color="#1E3A8A">
                                {selectedReceipts.length} Receipt{selectedReceipts.length > 1 ? 's' : ''} Selected &rarr;{' '}
                                {sheetCount} A4 Paper{sheetCount > 1 ? 's' : ''} (2 Receipts per A4 Sheet)
                              </Typography>
                            ) : (
                              <Typography variant="caption" fontWeight={600} color="#475569">
                                एक A4 पेपर पर 2 बच्चों की रसीद प्रिंट करने के लिए चेकबॉक्स से 2 या अधिक रसीद चुनें, या किसी एक रसीद के Print/PDF से 2nd Student जोड़ें।
                              </Typography>
                            )}
                          </Box>

                          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                            {selectedReceipts.length > 0 ? (
                              <>
                                {selectedReceipts.length === 2 && (
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<VisibilityIcon sx={{ fontSize: 16 }} />}
                                    onClick={() => handleViewReceipt(selectedReceipts[0], null, selectedReceipts[1])}
                                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#fff' }}
                                  >
                                    Preview A4 Pair
                                  </Button>
                                )}
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<FileDownloadIcon sx={{ fontSize: 16 }} />}
                                  onClick={() => downloadMultiFeeReceiptsPdf(buildEntriesForReceipts(selectedReceipts))}
                                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#fff' }}
                                >
                                  PDF (2/A4)
                                </Button>
                                <Button
                                  size="small"
                                  variant="contained"
                                  startIcon={<PrintIcon sx={{ fontSize: 16 }} />}
                                  onClick={() => openMultiFeeReceiptsPrintWindow(buildEntriesForReceipts(selectedReceipts))}
                                  sx={{
                                    backgroundColor: '#1D4ED8',
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: '8px'
                                  }}
                                >
                                  Print Selected (2/A4)
                                </Button>
                                <Button
                                  size="small"
                                  onClick={() => setSelectedReceiptIds([])}
                                  sx={{ color: '#DC2626', textTransform: 'none', fontWeight: 700 }}
                                >
                                  Clear
                                </Button>
                              </>
                            ) : (
                              activeFiltered.length >= 2 && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<ViewAgendaIcon sx={{ fontSize: 16 }} />}
                                  onClick={() => handleViewReceipt(activeFiltered[0], null, activeFiltered[1])}
                                  sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: '8px',
                                    borderColor: '#93C5FD',
                                    color: '#1D4ED8',
                                    backgroundColor: '#FFFFFF'
                                  }}
                                >
                                  Preview Latest 2 on 1 A4
                                </Button>
                              )
                            )}
                          </Box>
                        </Box>
                      );
                    })()}
                  </Box>

                  {receiptViewMode === 'receipts' ? (
                    <TableContainer>
                      <Table>
                        <TableHead sx={{ backgroundColor: adminTheme.tableHeadBg }}>
                          <TableRow>
                            <TableCell padding="checkbox">
                              <Checkbox
                                size="small"
                                checked={
                                  paginatedReceipts.length > 0 &&
                                  paginatedReceipts.every((r) => selectedReceiptIds.includes(r._id))
                                }
                                indeterminate={
                                  paginatedReceipts.some((r) => selectedReceiptIds.includes(r._id)) &&
                                  !paginatedReceipts.every((r) => selectedReceiptIds.includes(r._id))
                                }
                                onChange={(e) => {
                                  const pageIds = paginatedReceipts.map((r) => r._id);
                                  if (e.target.checked) {
                                    setSelectedReceiptIds((prev) => Array.from(new Set([...prev, ...pageIds])));
                                  } else {
                                    setSelectedReceiptIds((prev) => prev.filter((id) => !pageIds.includes(id)));
                                  }
                                }}
                              />
                            </TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Receipt No.</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Paid Date &amp; Time</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Student, Father &amp; Course</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Fee Particulars &amp; Month</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Amount &amp; Mode</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Collected By</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Status</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Actions</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {paginatedReceipts.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={9} align="center" sx={{ py: 8, color: '#64748B' }}>
                                No fee receipts match your filter criteria.
                              </TableCell>
                            </TableRow>
                          ) : (
                            paginatedReceipts.map((r) => (
                              <TableRow key={r._id} hover selected={selectedReceiptIds.includes(r._id)}>
                                <TableCell padding="checkbox">
                                  <Checkbox
                                    size="small"
                                    checked={selectedReceiptIds.includes(r._id)}
                                    onChange={() => toggleSelectReceipt(r._id)}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Typography fontWeight={800} color="#2563EB" fontSize="0.88rem">
                                    {r.receiptNumber}
                                  </Typography>
                                </TableCell>
                                <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: '#334155' }}>
                                  <Typography variant="body2" fontWeight={700} color="#0F172A">
                                    {new Date(r.paymentDate || r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                  </Typography>
                                  <Typography variant="caption" color="#64748B">
                                    {new Date(r.paymentDate || r.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography fontWeight={700} color="#0F172A" fontSize="0.88rem">
                                    {r.studentName}
                                  </Typography>
                                  <Typography variant="caption" color="#475569" display="block">
                                    {r.rollNumber} &bull; S/O {r.fatherName || 'N/A'}
                                  </Typography>
                                  <Typography variant="caption" color="#2563EB" fontWeight={600}>
                                    {r.courseName}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Box display="flex" gap={0.5} flexWrap="wrap" maxWidth={320}>
                                    {(r.items || []).map((it, idx) => (
                                      <Chip
                                        key={idx}
                                        size="small"
                                        label={`${it.label} (${formatINR(it.amount)})`}
                                        sx={{ fontSize: '0.7rem', fontWeight: 600, backgroundColor: '#F1F5F9' }}
                                      />
                                    ))}
                                  </Box>
                                </TableCell>
                                <TableCell>
                                  <Typography fontWeight={800} color={r.status === 'cancelled' ? '#94A3B8' : '#059669'}>
                                    {formatINR(r.totalAmount)}
                                  </Typography>
                                  <Typography variant="caption" color="#64748B" display="block">
                                    {r.paymentMode}{r.transactionRef ? ` (${r.transactionRef})` : ''}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={r.collectedBy || 'Admin Office'}
                                    sx={{
                                      fontWeight: 700,
                                      backgroundColor: '#EFF6FF',
                                      color: '#1D4ED8',
                                      border: '1px solid #BFDBFE'
                                    }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={r.status === 'cancelled' ? 'Cancelled' : 'Active'}
                                    sx={{
                                      fontWeight: 700,
                                      backgroundColor: r.status === 'cancelled' ? '#FEF2F2' : '#ECFDF5',
                                      color: r.status === 'cancelled' ? '#DC2626' : '#059669'
                                    }}
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  <Box display="flex" gap={1} justifyContent="flex-end">
                                    <Button
                                      size="small"
                                      variant="contained"
                                      startIcon={<ReceiptLongIcon sx={{ fontSize: 15 }} />}
                                      onClick={() => handleViewReceipt(r)}
                                      sx={{
                                        backgroundColor: '#2563EB',
                                        textTransform: 'none',
                                        fontWeight: 700,
                                        borderRadius: '8px',
                                        fontSize: '0.75rem'
                                      }}
                                    >
                                      Print / PDF
                                    </Button>
                                    {r.status === 'active' && (
                                      <Tooltip title="Void / Cancel Receipt">
                                        <IconButton size="small" color="error" onClick={() => handleCancelReceipt(r)}>
                                          <CancelIcon fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    )}
                                  </Box>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <TableContainer>
                      <Table>
                        <TableHead sx={{ backgroundColor: adminTheme.tableHeadBg }}>
                          <TableRow>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Paid Date &amp; Time</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Student &amp; Father (किसने)</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Course</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Fee Type &amp; Month</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Paid Amount (कितना)</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Mode / Collected By</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Receipt</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {paginatedFeeLogs.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={7} align="center" sx={{ py: 8, color: '#64748B' }}>
                                No fee payment entries match your filter criteria.
                              </TableCell>
                            </TableRow>
                          ) : (
                            paginatedFeeLogs.map(({ key, receipt: r, item: it }) => (
                              <TableRow key={key} hover sx={{ opacity: r.status === 'cancelled' ? 0.55 : 1 }}>
                                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                  <Typography variant="body2" fontWeight={700} color="#0F172A">
                                    {new Date(r.paymentDate || r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                  </Typography>
                                  <Typography variant="caption" color="#64748B">
                                    {new Date(r.paymentDate || r.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography fontWeight={700} color="#0F172A" fontSize="0.88rem">{r.studentName}</Typography>
                                  <Typography variant="caption" color="#64748B">
                                    {r.rollNumber} &bull; S/O {r.fatherName || 'N/A'}
                                  </Typography>
                                </TableCell>
                                <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                                  {r.courseName}
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={
                                      it.category === 'admission'
                                        ? 'Admission Fee'
                                        : it.category === 'book'
                                        ? 'Book Fee'
                                        : it.category === 'monthly'
                                        ? `Month: ${it.monthLabel || 'Monthly'}`
                                        : 'Other Fee'
                                    }
                                    sx={{
                                      mr: 0.8,
                                      fontSize: '0.68rem',
                                      fontWeight: 800,
                                      backgroundColor:
                                        it.category === 'admission'
                                          ? '#EFF6FF'
                                          : it.category === 'book'
                                          ? '#F5F3FF'
                                          : it.category === 'monthly'
                                          ? '#ECFDF5'
                                          : '#FFFBEB',
                                      color:
                                        it.category === 'admission'
                                          ? '#2563EB'
                                          : it.category === 'book'
                                          ? '#7C3AED'
                                          : it.category === 'monthly'
                                          ? '#059669'
                                          : '#D97706'
                                    }}
                                  />
                                  <Typography variant="caption" fontWeight={700} color="#0F172A">
                                    {it.label}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography fontWeight={800} color={r.status === 'cancelled' ? '#94A3B8' : '#059669'}>
                                    {formatINR(it.amount)}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography variant="body2" fontWeight={600} color="#334155">
                                    {r.paymentMode}{r.transactionRef ? ` (${r.transactionRef})` : ''}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    label={r.collectedBy || 'Admin Office'}
                                    sx={{
                                      mt: 0.4,
                                      height: 20,
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                      backgroundColor: '#EFF6FF',
                                      color: '#1D4ED8',
                                      border: '1px solid #BFDBFE'
                                    }}
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<ReceiptLongIcon sx={{ fontSize: 14 }} />}
                                    onClick={() => handleViewReceipt(r)}
                                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', fontSize: '0.72rem' }}
                                  >
                                    {r.receiptNumber}
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}

                  <Box sx={{ p: 2, borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" color="#64748B">Page {receiptPage} of {receiptTotalPages}</Typography>
                    <Pagination count={receiptTotalPages} page={receiptPage} onChange={(e, v) => setReceiptPage(v)} color="primary" shape="rounded" />
                  </Box>
                </Box>
              )}

              {/* TAB 2: COURSE FEE PLANS */}
              {activeTab === 2 && (
                <Box>
                  <Box sx={{ p: 2.5, borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                    <Box>
                      <Typography variant="h6" fontWeight={800} color="#0F172A">
                        All Computer Courses — Fee Templates (कोर्स फीस संरचना)
                      </Typography>
                      <Typography variant="caption" color="#64748B">
                        Configure Admission Fee, Book Fee, Monthly Fee &amp; Duration for every computer course. Synced with Course Catalog.
                      </Typography>
                    </Box>
                    <Button
                      variant="contained"
                      startIcon={<AddCircleOutlineIcon />}
                      onClick={() => handleOpenCoursePlanModal(null)}
                      sx={{
                        background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                        textTransform: 'none',
                        fontWeight: 700,
                        borderRadius: '10px'
                      }}
                    >
                      Add Computer Course Plan
                    </Button>
                  </Box>

                  <TableContainer>
                    <Table>
                      <TableHead sx={{ backgroundColor: adminTheme.tableHeadBg }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Computer Course</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Duration</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Admission Fee</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Book Fee</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Monthly Fee</TableCell>
                          <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Enrolled</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', color: '#475569' }}>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {coursePlans.map((plan) => (
                          <TableRow key={plan._id} hover>
                            <TableCell>
                              <Box display="flex" alignItems="center" gap={1}>
                                <Chip size="small" label={plan.shortCode || 'COURSE'} sx={{ backgroundColor: '#EFF6FF', color: '#2563EB', fontWeight: 800 }} />
                                <Typography fontWeight={700} color="#0F172A">{plan.courseName}</Typography>
                              </Box>
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{plan.durationMonths} Months</TableCell>
                            <TableCell sx={{ fontWeight: 700, color: '#2563EB' }}>{formatINR(plan.admissionFee)}</TableCell>
                            <TableCell sx={{ fontWeight: 700, color: '#7C3AED' }}>{formatINR(plan.bookFee)}</TableCell>
                            <TableCell sx={{ fontWeight: 700, color: '#059669' }}>{formatINR(plan.monthlyFee)}/mo</TableCell>
                            <TableCell>
                              <Chip size="small" label={`${studentCountByCourse[plan.courseName] || 0} Students`} />
                            </TableCell>
                            <TableCell align="right">
                              <Box display="flex" gap={1} justifyContent="flex-end">
                                <Button
                                  size="small"
                                  variant="outlined"
                                  startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                                  onClick={() => handleOpenCoursePlanModal(plan)}
                                  sx={{ textTransform: 'none', borderRadius: '8px', fontWeight: 600 }}
                                >
                                  Edit Fee
                                </Button>
                                <IconButton size="small" color="error" onClick={() => handleDeleteCoursePlan(plan)}>
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}

              {/* TAB 3: COLLECTION REPORTS */}
              {activeTab === 3 && (
                <Box sx={{ p: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                    <Box>
                      <Typography variant="h6" fontWeight={800} color="#0F172A">
                        Course-wise &amp; Collector-wise Fee Collection Report
                      </Typography>
                      <Typography variant="caption" color="#64748B">
                        Breakdown across Admission Fee, Book Fee, Monthly Fee, and Cash vs Online by Collector.
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      startIcon={<FileDownloadIcon />}
                      onClick={exportCourseReportCsv}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
                    >
                      Export Course Report CSV
                    </Button>
                  </Box>

                  {(summary?.courseBreakdown || []).length === 0 ? (
                    <Box py={8} textAlign="center" color="#64748B">
                      Add students and collect fees to view collection analytics.
                    </Box>
                  ) : (
                    <>
                      <Paper elevation={0} sx={{ p: 2.5, mb: 3.5, borderRadius: '16px', border: '1px solid #E2E8F0', height: 340 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={summary.courseBreakdown}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                            <XAxis dataKey="courseName" tick={{ fontSize: 11, fill: '#475569' }} />
                            <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                            <RechartsTooltip formatter={(val) => formatINR(val)} />
                            <Legend />
                            <Bar dataKey="admissionCollected" name="Admission (₹)" fill="#2563EB" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="bookCollected" name="Book (₹)" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="monthlyCollected" name="Monthly (₹)" fill="#059669" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Paper>

                      <Typography variant="subtitle1" fontWeight={800} color="#0F172A" mb={1.5}>
                        Course-wise Collection Summary
                      </Typography>
                      <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '16px', border: '1px solid #E2E8F0', mb: 4 }}>
                        <Table>
                          <TableHead sx={{ backgroundColor: adminTheme.tableHeadBg }}>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 700 }}>Course Name</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Students</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Admission Paid</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Book Paid</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Monthly Paid</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Total Collected</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {summary.courseBreakdown.map((c) => (
                              <TableRow key={c.courseName} hover>
                                <TableCell sx={{ fontWeight: 700, color: '#0F172A' }}>{c.courseName}</TableCell>
                                <TableCell>{c.students}</TableCell>
                                <TableCell sx={{ color: '#2563EB', fontWeight: 600 }}>{formatINR(c.admissionCollected)}</TableCell>
                                <TableCell sx={{ color: '#7C3AED', fontWeight: 600 }}>{formatINR(c.bookCollected)}</TableCell>
                                <TableCell sx={{ color: '#0284C7', fontWeight: 600 }}>{formatINR(c.monthlyCollected)}</TableCell>
                                <TableCell sx={{ color: '#059669', fontWeight: 800 }}>{formatINR(c.totalCollected)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>

                      {(summary?.collectorBreakdown || []).length > 0 && (
                        <>
                          <Typography variant="subtitle1" fontWeight={800} color="#0F172A" mb={1.5}>
                            Collector-wise Collection Summary (किसने कितनी फीस जमा की)
                          </Typography>
                          <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                            <Table>
                              <TableHead sx={{ backgroundColor: adminTheme.tableHeadBg }}>
                                <TableRow>
                                  <TableCell sx={{ fontWeight: 700 }}>Collected By</TableCell>
                                  <TableCell sx={{ fontWeight: 700 }}>Receipts Issued</TableCell>
                                  <TableCell sx={{ fontWeight: 700 }}>Cash Collected</TableCell>
                                  <TableCell sx={{ fontWeight: 700 }}>Online Collected</TableCell>
                                  <TableCell sx={{ fontWeight: 700 }}>Total Collected</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {summary.collectorBreakdown.map((col) => (
                                  <TableRow key={col.collectedBy} hover>
                                    <TableCell sx={{ fontWeight: 700, color: '#1D4ED8' }}>{col.collectedBy}</TableCell>
                                    <TableCell>{col.receipts}</TableCell>
                                    <TableCell sx={{ color: '#059669', fontWeight: 600 }}>{formatINR(col.cashTotal)}</TableCell>
                                    <TableCell sx={{ color: '#2563EB', fontWeight: 600 }}>{formatINR(col.onlineTotal)}</TableCell>
                                    <TableCell sx={{ color: '#0F172A', fontWeight: 800 }}>{formatINR(col.totalCollected)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        </>
                      )}
                    </>
                  )}
                </Box>
              )}
            </>
          )}
        </Paper>
      </Container>

      {/* MODALS */}
      <FeeStudentEnrollModal
        open={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        coursePlans={coursePlans}
        editStudent={editStudent}
        prefillAdmission={prefillAdmission}
        prefillRollNumber={prefillRollNumber}
        onSuccess={async ({ studentFee, receipt }) => {
          await loadAllData();
          if (receipt) {
            setActiveReceipt(receipt);
            setActiveReceiptStudent(studentFee);
            setReceiptModalOpen(true);
          }
        }}
      />

      <CollectFeeModal
        open={collectModalOpen}
        onClose={() => setCollectModalOpen(false)}
        studentFee={collectStudent}
        allStudents={students}
        preselectMonthIndex={collectMonthIdx}
        onRequestEnrollRoll={(rollText) => openNewEnrollModal(rollText)}
        onSuccess={async ({ studentFee, receipt }) => {
          await loadAllData();
          if (receipt) {
            setActiveReceipt(receipt);
            setActiveReceiptStudent(studentFee);
            setReceiptModalOpen(true);
          }
        }}
      />

      <StudentFeeLedgerModal
        open={ledgerModalOpen}
        onClose={() => setLedgerModalOpen(false)}
        studentId={ledgerStudentId}
        onCollectFee={(s, mIdx = null) => {
          setLedgerModalOpen(false);
          handleOpenCollect(s, mIdx);
        }}
        onEditStudent={(s) => {
          setLedgerModalOpen(false);
          handleOpenEditStudent(s);
        }}
        onViewReceipt={(rcp, s) => handleViewReceipt(rcp, s)}
        onLedgerUpdated={loadAllData}
      />

      <FeeReceiptModal
        open={receiptModalOpen}
        onClose={() => {
          setReceiptModalOpen(false);
          setInitialPairedReceipt(null);
        }}
        receipt={activeReceipt}
        studentFee={activeReceiptStudent}
        allReceipts={receipts}
        allStudents={students}
        initialPairedReceipt={initialPairedReceipt}
      />

      {/* Import from Online Admissions Dialog */}
      <Dialog
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        maxWidth="md"
        fullWidth
        scroll="paper"
        PaperProps={{
          sx: {
            borderRadius: '20px',
            overflow: 'hidden',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column'
          }
        }}
      >
        <DialogTitle sx={{ background: '#1E3A8A', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <Typography variant="h6" fontWeight={800}>Import Students from Admissions ({unlinkedAdmissions.length})</Typography>
          <IconButton onClick={() => setImportModalOpen(false)} sx={{ color: '#fff' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, overflowY: 'auto', flex: '1 1 auto' }}>
          {unlinkedAdmissions.length === 0 ? (
            <Box py={6} textAlign="center" color="#64748B">
              All registered admissions are already added to Fee Management (or no admissions found).
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#F8FAFC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Course</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {unlinkedAdmissions.map((adm) => (
                    <TableRow key={adm._id} hover>
                      <TableCell>
                        <Typography fontWeight={700}>{adm.name}</Typography>
                        <Typography variant="caption" color="#64748B">S/O {adm.fathersName}</Typography>
                      </TableCell>
                      <TableCell>{adm.course}</TableCell>
                      <TableCell>{adm.phone}</TableCell>
                      <TableCell>
                        <Chip size="small" label={adm.status} />
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => {
                            setImportModalOpen(false);
                            setEditStudent(null);
                            setPrefillAdmission(adm);
                            setPrefillRollNumber('');
                            setEnrollModalOpen(true);
                          }}
                          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                        >
                          Add &amp; Collect Fee
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, flexShrink: 0 }}>
          <Button onClick={() => setImportModalOpen(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Course Fee Plan Add/Edit Dialog */}
      <Dialog
        open={coursePlanModalOpen}
        onClose={() => !savingPlan && setCoursePlanModalOpen(false)}
        maxWidth="sm"
        fullWidth
        scroll="paper"
        PaperProps={{
          component: 'form',
          onSubmit: handleSaveCoursePlan,
          sx: {
            borderRadius: '20px',
            overflow: 'hidden',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column'
          }
        }}
      >
        <DialogTitle sx={{ background: '#0F172A', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <Typography variant="h6" fontWeight={800}>
            {editingPlan ? 'Edit Course Fee Structure' : 'Add Computer Course Fee Plan'}
          </Typography>
          <IconButton onClick={() => !savingPlan && setCoursePlanModalOpen(false)} sx={{ color: '#fff' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3, overflowY: 'auto', flex: '1 1 auto' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Computer Course Name"
                value={planForm.courseName}
                onChange={(e) => setPlanForm({ ...planForm, courseName: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Short Code"
                placeholder="e.g. ADCA"
                value={planForm.shortCode}
                onChange={(e) => setPlanForm({ ...planForm, shortCode: e.target.value.toUpperCase() })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Duration (Months)"
                inputProps={{ min: 1, max: 48 }}
                value={planForm.durationMonths}
                onChange={(e) => setPlanForm({ ...planForm, durationMonths: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Admission Fee (₹)"
                inputProps={{ min: 0 }}
                value={planForm.admissionFee}
                onChange={(e) => setPlanForm({ ...planForm, admissionFee: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Book / Study Material Fee (₹)"
                inputProps={{ min: 0 }}
                value={planForm.bookFee}
                onChange={(e) => setPlanForm({ ...planForm, bookFee: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                type="number"
                label="Monthly Tuition Fee (₹)"
                inputProps={{ min: 0 }}
                value={planForm.monthlyFee}
                onChange={(e) => setPlanForm({ ...planForm, monthlyFee: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                sx={adminTheme.inputSx}
                fullWidth
                size="small"
                label="Notes / Books Included"
                value={planForm.description}
                onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <Box display="flex" justifyContent="space-between" alignItems="center" p={1.5} borderRadius="12px" sx={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                <Typography variant="body2" fontWeight={700} color="#1E3A8A">
                  Calculated Total Course Package:
                </Typography>
                <Typography variant="h6" fontWeight={800} color="#2563EB">
                  {formatINR(planTotalPreview)}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Switch checked={planForm.isActive} onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })} />}
                label="Active Course Plan"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, borderTop: '1px solid #E2E8F0', flexShrink: 0 }}>
          <Button onClick={() => !savingPlan && setCoursePlanModalOpen(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={savingPlan} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px', px: 3 }}>
            {savingPlan ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : (editingPlan ? 'Update Fee Plan' : 'Save Fee Plan')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FeeManagement;
