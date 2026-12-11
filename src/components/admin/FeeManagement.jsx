import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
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
  Select,
  MenuItem,
  IconButton,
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
  Checkbox,
  Menu,
  ListItemIcon,
  ListItemText,
  LinearProgress
} from '@mui/material';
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

import HomeIcon from '@mui/icons-material/Home';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import AddIcon from '@mui/icons-material/Add';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AutoAwesomeMotionIcon from '@mui/icons-material/AutoAwesomeMotion';
import SearchIcon from '@mui/icons-material/Search';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PaymentsIcon from '@mui/icons-material/Payments';
import PrintIcon from '@mui/icons-material/Print';
import EditIcon from '@mui/icons-material/Edit';
import CancelIcon from '@mui/icons-material/Cancel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import RefreshIcon from '@mui/icons-material/Refresh';
import CloudDownloadIcon from '@mui/icons-material/CloudDownload';
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import CloseIcon from '@mui/icons-material/Close';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SchoolIcon from '@mui/icons-material/School';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import BadgeIcon from '@mui/icons-material/Badge';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import {
  formatINR,
  openMultiFeeReceiptsPrintWindow,
  downloadMultiFeeReceiptsPdf,
  buildWhatsAppSummaryText
} from '../../utils/feeReceiptGenerator';
import NewInvoiceModal from './NewInvoiceModal';
import GenerateInvoicesModal from './GenerateInvoicesModal';
import CollectInvoicePaymentModal from './CollectInvoicePaymentModal';
import FeeStudentEnrollModal from './FeeStudentEnrollModal';
import CollectFeeModal from './CollectFeeModal';
import StudentFeeLedgerModal from './StudentFeeLedgerModal';
import FeeReceiptModal from './FeeReceiptModal';

const formatDueShort = (dtVal) => {
  if (!dtVal) return '—';
  const d = new Date(dtVal);
  if (isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
};

const getStatusPillStyle = (effectiveStatus) => {
  switch (effectiveStatus) {
    case 'paid':
      return { bg: '#DCFCE7', color: '#15803D', label: 'Paid' };
    case 'partial':
      return { bg: '#FEF3C7', color: '#B45309', label: 'Partial' };
    case 'overdue':
      return { bg: '#FEE2E2', color: '#DC2626', label: 'Overdue' };
    case 'cancelled':
      return { bg: '#F1F5F9', color: '#64748B', label: 'Cancelled' };
    default:
      return { bg: '#F1F5F9', color: '#475569', label: 'Pending' };
  }
};

const FeeManagement = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Top sub-section switcher: 'invoices' (exact screenshot landing) | 'students' | 'receipts' | 'courses' | 'reports'
  const [activeSection, setActiveSection] = useState('invoices');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Data
  const [invoicesData, setInvoicesData] = useState({ invoices: [], kpis: null, distinctCourses: [], distinctMonths: [] });
  const [summary, setSummary] = useState(null);
  const [coursePlans, setCoursePlans] = useState([]);
  const [students, setStudents] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [unlinkedAdmissions, setUnlinkedAdmissions] = useState([]);

  // Invoice filters & pagination (screenshot filter bar)
  const [invSearch, setInvSearch] = useState('');
  const [invStatusFilter, setInvStatusFilter] = useState('All');
  const [invCourseFilter, setInvCourseFilter] = useState('All');
  const [invMonthFilter, setInvMonthFilter] = useState('All');
  const [invPage, setInvPage] = useState(1);
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState([]);
  const rowsPerPage = 12;

  // Row 3-dot menu
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [menuInvoice, setMenuInvoice] = useState(null);

  // Secondary view states (Students, Receipts, Courses)
  const [quickSelectedStudent, setQuickSelectedStudent] = useState(null);
  const [quickLookupText, setQuickLookupText] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentPage, setStudentPage] = useState(1);

  const [receiptSearch, setReceiptSearch] = useState('');
  const [collectorFilter, setCollectorFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [receiptPage, setReceiptPage] = useState(1);
  const [selectedReceiptIds, setSelectedReceiptIds] = useState([]);

  // Modals
  const [newInvoiceModalOpen, setNewInvoiceModalOpen] = useState(false);
  const [preselectInvoiceStudent, setPreselectInvoiceStudent] = useState(null);
  const [editInvoiceTarget, setEditInvoiceTarget] = useState(null);
  const [prefillInvoiceRoll, setPrefillInvoiceRoll] = useState('');
  const [invoiceInitialStudentMode, setInvoiceInitialStudentMode] = useState('auto');

  const [generateModalOpen, setGenerateModalOpen] = useState(false);

  const [collectInvModalOpen, setCollectInvModalOpen] = useState(false);
  const [collectInvTarget, setCollectInvTarget] = useState(null);

  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [prefillAdmission, setPrefillAdmission] = useState(null);

  const [collectLegacyModalOpen, setCollectLegacyModalOpen] = useState(false);
  const [collectLegacyStudent, setCollectLegacyStudent] = useState(null);
  const [collectLegacyMonthIdx, setCollectLegacyMonthIdx] = useState(null);

  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [ledgerStudentId, setLedgerStudentId] = useState(null);

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [activeReceiptStudent, setActiveReceiptStudent] = useState(null);
  const [initialPairedReceipt, setInitialPairedReceipt] = useState(null);

  const [importModalOpen, setImportModalOpen] = useState(false);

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
      const [invResp, sumData, plansData, studentsData, receiptsData, unlinkedData] = await Promise.all([
        feeApi.getInvoices(),
        feeApi.getSummary(),
        feeApi.getCourses(),
        feeApi.getStudents(),
        feeApi.getReceipts(),
        feeApi.getUnlinkedAdmissions()
      ]);

      const invList = Array.isArray(invResp?.invoices) ? invResp.invoices : [];
      setInvoicesData({
        invoices: invList,
        kpis: invResp?.kpis || null,
        distinctCourses: invResp?.distinctCourses || [],
        distinctMonths: invResp?.distinctMonths || []
      });
      setSelectedInvoiceIds((prev) => prev.filter((id) => invList.some((x) => x._id === id)));

      setSummary(sumData);
      setCoursePlans(Array.isArray(plansData) ? plansData : []);
      const sList = Array.isArray(studentsData) ? studentsData : [];
      setStudents(sList);
      const rList = Array.isArray(receiptsData) ? receiptsData : [];
      setReceipts(rList);
      setSelectedReceiptIds((prev) => prev.filter((id) => rList.some((r) => r._id === id)));
      setUnlinkedAdmissions(Array.isArray(unlinkedData) ? unlinkedData : []);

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

  // Sync sidebar & global search URL parameters (?view=, ?status=, ?search=, ?roll=)
  useEffect(() => {
    const viewParam = searchParams.get('view');
    if (viewParam && ['invoices', 'students', 'receipts', 'courses', 'reports'].includes(viewParam)) {
      setActiveSection(viewParam);
    } else if (!viewParam) {
      setActiveSection('invoices');
    }

    const statusParam = searchParams.get('status');
    if (statusParam) {
      setInvStatusFilter(statusParam);
      setActiveSection('invoices');
      setInvPage(1);
    }

    const searchParam = searchParams.get('search');
    if (searchParam !== null) {
      setInvSearch(searchParam);
      setActiveSection('invoices');
      setInvPage(1);
    }

    const rollParam = searchParams.get('roll');
    if (rollParam && students.length > 0) {
      setQuickLookupText(rollParam);
      const found = students.find((s) => (s.rollNumber || '').toLowerCase() === rollParam.toLowerCase());
      if (found) setQuickSelectedStudent(found);
    }

    const actionParam = searchParams.get('action');
    if (actionParam === 'new-student') {
      setPreselectInvoiceStudent(null);
      setEditInvoiceTarget(null);
      setPrefillInvoiceRoll('');
      setInvoiceInitialStudentMode('new');
      setNewInvoiceModalOpen(true);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('action');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, students, setSearchParams]);

  const handleSwitchSection = (tabId) => {
    setActiveSection(tabId);
    if (tabId === 'invoices') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ view: tabId }, { replace: true });
    }
  };

  // Handle ?admissionId= from AdminDashboard
  useEffect(() => {
    const admissionIdParam = searchParams.get('admissionId');
    if (!admissionIdParam || loading) return;

    const existing = students.find((s) => String(s.admissionId) === String(admissionIdParam));
    if (existing) {
      setPreselectInvoiceStudent(existing);
      setEditInvoiceTarget(null);
      setNewInvoiceModalOpen(true);
      setSearchParams({}, { replace: true });
      return;
    }

    const unlinked = unlinkedAdmissions.find((a) => String(a._id) === String(admissionIdParam));
    if (unlinked) {
      setEditStudent(null);
      setPrefillAdmission(unlinked);
      setEnrollModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, loading, students, unlinkedAdmissions, setSearchParams]);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return (invoicesData.invoices || []).filter((inv) => {
      if (invStatusFilter !== 'All') {
        if (invStatusFilter === 'overdue') {
          if (!inv.isOverdue) return false;
        } else if (inv.status !== invStatusFilter) {
          return false;
        }
      }
      if (invCourseFilter !== 'All' && inv.courseName !== invCourseFilter) return false;
      if (invMonthFilter !== 'All' && inv.billingMonth !== invMonthFilter) return false;
      if (q) {
        const itemText = (inv.items || []).map((i) => `${i.label} ${i.monthLabel || ''}`).join(' ').toLowerCase();
        const colText = (inv.payments || []).map((p) => p.collectedBy || '').join(' ').toLowerCase();
        const match =
          (inv.invoiceNumber || '').toLowerCase().includes(q) ||
          (inv.studentName || '').toLowerCase().includes(q) ||
          (inv.rollNumber || '').toLowerCase().includes(q) ||
          (inv.fatherName || '').toLowerCase().includes(q) ||
          (inv.phone || '').toLowerCase().includes(q) ||
          (inv.courseName || '').toLowerCase().includes(q) ||
          (inv.billingMonth || '').toLowerCase().includes(q) ||
          itemText.includes(q) ||
          colText.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [invoicesData.invoices, invSearch, invStatusFilter, invCourseFilter, invMonthFilter]);

  const paginatedInvoices = useMemo(() => {
    const start = (invPage - 1) * rowsPerPage;
    return filteredInvoices.slice(start, start + rowsPerPage);
  }, [filteredInvoices, invPage]);

  const invTotalPages = Math.max(1, Math.ceil(filteredInvoices.length / rowsPerPage));

  // Students directory filtering
  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (!q) return true;
      return (
        (s.studentName || '').toLowerCase().includes(q) ||
        (s.rollNumber || '').toLowerCase().includes(q) ||
        (s.fatherName || '').toLowerCase().includes(q) ||
        (s.phone || '').includes(q) ||
        (s.courseName || '').toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch]);

  const paginatedStudents = useMemo(() => {
    const start = (studentPage - 1) * rowsPerPage;
    return filteredStudents.slice(start, start + rowsPerPage);
  }, [filteredStudents, studentPage]);

  // Receipts history filtering
  const distinctCollectors = useMemo(() => {
    const set = new Set(receipts.map((r) => (r.collectedBy || 'Admin Office').trim()).filter(Boolean));
    return Array.from(set).sort();
  }, [receipts]);

  const filteredReceipts = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    return receipts.filter((r) => {
      const matchSearch =
        !q ||
        (r.receiptNumber || '').toLowerCase().includes(q) ||
        (r.studentName || '').toLowerCase().includes(q) ||
        (r.rollNumber || '').toLowerCase().includes(q) ||
        (r.fatherName || '').toLowerCase().includes(q) ||
        (r.collectedBy || '').toLowerCase().includes(q);
      const matchCollector = collectorFilter === 'All' || (r.collectedBy || 'Admin Office') === collectorFilter;
      const matchMode =
        modeFilter === 'All' ||
        (modeFilter === 'Online' ? (r.paymentMode || 'Cash') !== 'Cash' : r.paymentMode === modeFilter);
      return matchSearch && matchCollector && matchMode;
    });
  }, [receipts, receiptSearch, collectorFilter, modeFilter]);

  const paginatedReceipts = useMemo(() => {
    const start = (receiptPage - 1) * rowsPerPage;
    return filteredReceipts.slice(start, start + rowsPerPage);
  }, [filteredReceipts, receiptPage]);

  // Helper Handlers
  const openNewInvoiceModal = (student = null, rollText = '', initialMode = 'auto') => {
    setPreselectInvoiceStudent(student);
    setEditInvoiceTarget(null);
    setPrefillInvoiceRoll(rollText);
    setInvoiceInitialStudentMode(initialMode);
    setNewInvoiceModalOpen(true);
  };

  const handleViewReceipt = (receipt, studentObj = null, paired = null) => {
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

  const handlePrintInvoiceReceipt = async (inv) => {
    const lastPay = (inv.payments || [])[inv.payments.length - 1];
    if (!lastPay?.receiptId) {
      alert('No payment receipt has been generated for this invoice yet.');
      return;
    }
    const existing = receipts.find((r) => String(r._id) === String(lastPay.receiptId));
    if (existing) {
      handleViewReceipt(existing);
      return;
    }
    try {
      const detail = await feeApi.getReceiptDetail(lastPay.receiptId);
      handleViewReceipt(detail.receipt, detail.studentFee || null);
    } catch (err) {
      alert(err.message || 'Could not load receipt');
    }
  };

  const getReceiptEntriesForSelectedInvoices = () => {
    const selectedInvs = (invoicesData.invoices || []).filter((i) => selectedInvoiceIds.includes(i._id));
    const entries = [];
    for (const inv of selectedInvs) {
      const lastPay = (inv.payments || [])[inv.payments.length - 1];
      if (!lastPay?.receiptId) continue;
      const rcp = receipts.find((r) => String(r._id) === String(lastPay.receiptId));
      if (rcp) {
        const stu = students.find((s) => String(s._id) === String(rcp.studentFeeId)) || null;
        entries.push({ receipt: rcp, studentFee: stu });
      }
    }
    return entries;
  };

  const handleWhatsAppInvoice = (inv) => {
    const phone10 = (inv.phone || '').replace(/\D/g, '').slice(-10);
    let msgText = '';
    const lastPay = (inv.payments || [])[inv.payments.length - 1];
    const matchedRcp = lastPay?.receiptId ? receipts.find((r) => String(r._id) === String(lastPay.receiptId)) : null;

    if (matchedRcp && inv.balanceAmount <= 0) {
      msgText = buildWhatsAppSummaryText(matchedRcp);
    } else {
      const itemsLine = (inv.items || [])
        .map((it) => `• ${it.label}: ₹${(Number(it.amount) || 0).toLocaleString('en-IN')}`)
        .join('\n');
      msgText = [
        `*NIICT Computer Institute - Fee Invoice Notice*`,
        `Invoice: *${inv.invoiceNumber}*`,
        `Student: *${inv.studentName}* (${inv.rollNumber})`,
        `Course: ${inv.courseName} • Period: *${inv.billingMonth}*`,
        `Due Date: ${new Date(inv.dueDate).toLocaleDateString('en-IN')}`,
        ``,
        itemsLine,
        ``,
        `Total Fee: *${formatINR(inv.totalAmount)}*`,
        `Balance Due: *${formatINR(inv.balanceAmount)}*`,
        ``,
        `Please submit at the NIICT Fee Desk. Thank you!`
      ].join('\n');
    }

    const encoded = encodeURIComponent(msgText);
    const url = phone10.length === 10 ? `https://wa.me/91${phone10}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCancelInvoice = async (inv) => {
    const reason = window.prompt(
      `Cancel Invoice ${inv.invoiceNumber} (${inv.studentName} • ${formatINR(inv.totalAmount)})?\nReason:`,
      'Cancelled by Admin'
    );
    if (reason === null) return;
    try {
      await feeApi.cancelInvoice(inv._id, reason);
      await loadAllData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Delete fee record for ${student.studentName} (${student.rollNumber})?`)) return;
    try {
      await feeApi.deleteStudent(student._id);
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
    if (!window.confirm(`Delete fee plan for "${plan.courseName}"?`)) return;
    try {
      await feeApi.deleteCoursePlan(plan._id);
      await loadAllData();
    } catch (err) {
      alert(err.message);
    }
  };

  const exportReceiptsCsv = () => {
    const headers = ['Receipt No', 'Date', 'Roll No', 'Student Name', 'Father Name', 'Course', 'Fee Heads', 'Mode', 'Collected By', 'Paid Amount', 'Status'];
    const rows = filteredReceipts.map((r) => [
      r.receiptNumber,
      new Date(r.paymentDate || r.createdAt).toLocaleDateString('en-IN'),
      r.rollNumber,
      `"${(r.studentName || '').replace(/"/g, '""')}"`,
      `"${(r.fatherName || '').replace(/"/g, '""')}"`,
      `"${(r.courseName || '').replace(/"/g, '""')}"`,
      `"${(r.items || []).map((i) => i.label).join(' | ').replace(/"/g, '""')}"`,
      r.paymentMode,
      `"${(r.collectedBy || 'Admin Office').replace(/"/g, '""')}"`,
      r.totalAmount,
      r.status
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NIICT_Fee_Receipts_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = invoicesData.kpis || {
    liveCount: 0,
    billedTotal: 0,
    collectedTotal: 0,
    collectedPercent: 0,
    outstandingTotal: 0,
    outstandingPercent: 0,
    overdueTotal: 0,
    overdueCount: 0
  };

  const selectedInvoiceReceiptEntries = getReceiptEntriesForSelectedInvoices();

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#F8FAFC', pb: 8 }}>
      <Container maxWidth="xl" sx={{ pt: 3 }}>
        {/* 1. BREADCRUMB + SECTION SWITCHER */}
        <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={1.5}>
          <Box display="flex" alignItems="center" gap={0.6} sx={{ color: '#64748B', fontSize: '0.84rem' }}>
            <Box
              onClick={() => navigate('/admin/dashboard')}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                cursor: 'pointer',
                fontWeight: 600,
                '&:hover': { color: '#1D4ED8' }
              }}
            >
              <HomeIcon sx={{ fontSize: 16 }} />
              <span>Dashboard</span>
            </Box>
            <NavigateNextIcon sx={{ fontSize: 16 }} />
            <Typography component="span" fontSize="0.84rem" fontWeight={700} color="#0F172A">
              Fees
            </Typography>
          </Box>

          {/* Compact Sub-View Switcher */}
          <Box
            sx={{
              display: 'inline-flex',
              gap: 0.5,
              p: 0.5,
              borderRadius: '10px',
              backgroundColor: '#E2E8F0'
            }}
          >
            {[
              { id: 'invoices', label: 'Invoices', icon: <ReceiptLongIcon sx={{ fontSize: 15 }} /> },
              { id: 'students', label: `Students (${students.length})`, icon: <PeopleAltIcon sx={{ fontSize: 15 }} /> },
              { id: 'receipts', label: `Receipts (${receipts.length})`, icon: <PrintIcon sx={{ fontSize: 15 }} /> },
              { id: 'courses', label: `Courses (${coursePlans.length})`, icon: <SchoolIcon sx={{ fontSize: 15 }} /> },
              { id: 'reports', label: 'Reports', icon: <AssessmentIcon sx={{ fontSize: 15 }} /> }
            ].map((tab) => (
              <Button
                key={tab.id}
                size="small"
                startIcon={tab.icon}
                onClick={() => handleSwitchSection(tab.id)}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  borderRadius: '8px',
                  px: 1.4,
                  py: 0.45,
                  backgroundColor: activeSection === tab.id ? '#FFFFFF' : 'transparent',
                  color: activeSection === tab.id ? '#0F2B6B' : '#475569',
                  boxShadow: activeSection === tab.id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  '&:hover': {
                    backgroundColor: activeSection === tab.id ? '#FFFFFF' : 'rgba(255,255,255,0.5)'
                  }
                }}
              >
                {tab.label}
              </Button>
            ))}
          </Box>
        </Box>

        {/* 2. HEADER: FEES + SUBTITLE + GENERATE INVOICES / + NEW INVOICE */}
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 2,
            mb: 3
          }}
        >
          <Box>
            <Typography variant="h4" fontWeight={800} color="#0F172A" sx={{ letterSpacing: '-0.02em', lineHeight: 1.15 }}>
              Fees
            </Typography>
            <Typography variant="body2" color="#64748B" fontWeight={500} mt={0.3}>
              {filteredInvoices.length} invoice{filteredInvoices.length === 1 ? '' : 's'} matching
              {unlinkedAdmissions.length > 0 && (
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ ml: 1.5, color: '#2563EB', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                  onClick={() => setImportModalOpen(true)}
                >
                  &bull; {unlinkedAdmissions.length} online admission{unlinkedAdmissions.length > 1 ? 's' : ''} ready to import
                </Typography>
              )}
            </Typography>
          </Box>

          <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
            <Tooltip title="Refresh Data">
              <IconButton
                size="small"
                onClick={loadAllData}
                sx={{ border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF', borderRadius: '10px', p: 1 }}
              >
                <RefreshIcon sx={{ fontSize: 19, color: '#475569' }} />
              </IconButton>
            </Tooltip>

            <Button
              variant="contained"
              startIcon={<PersonAddIcon />}
              onClick={() => openNewInvoiceModal(null, '', 'new')}
              sx={{
                backgroundColor: '#059669',
                color: '#FFFFFF',
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: '10px',
                px: 2.1,
                py: 0.9,
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
                '&:hover': { backgroundColor: '#047857' }
              }}
            >
              Add Student &amp; Invoice
            </Button>

            <Button
              variant="outlined"
              startIcon={<AutoAwesomeMotionIcon />}
              onClick={() => setGenerateModalOpen(true)}
              sx={{
                backgroundColor: '#FFFFFF',
                borderColor: '#CBD5E1',
                color: '#0F172A',
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: '10px',
                px: 2,
                py: 0.9,
                '&:hover': { borderColor: '#94A3B8', backgroundColor: '#F8FAFC' }
              }}
            >
              Generate invoices
            </Button>

            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => openNewInvoiceModal(null, '')}
              sx={{
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: '10px',
                px: 2.3,
                py: 0.9,
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                '&:hover': { backgroundColor: '#1D4ED8' }
              }}
            >
              New invoice
            </Button>
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: '12px' }}>
            {error}
          </Alert>
        )}

        {/* 3. FOUR SCREENSHOT KPI CARDS (BILLED / COLLECTED / OUTSTANDING / OVERDUE) */}
        <Grid container spacing={2} mb={3}>
          {/* Billed */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                borderRadius: '14px',
                border: '1px solid #A7F3D0',
                background: 'linear-gradient(155deg, #ECFDF5 0%, #F0FDF4 60%, #DCFCE7 100%)'
              }}
            >
              <CardContent sx={{ p: 2.3, '&:last-child': { pb: 2.3 } }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1}>
                  <Typography variant="h4" fontWeight={800} color="#0F172A" sx={{ fontSize: '1.75rem' }}>
                    {formatINR(kpis.billedTotal)}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${kpis.liveCount} live`}
                    sx={{
                      height: 24,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      backgroundColor: '#FFFFFF',
                      color: '#065F46',
                      border: '1px solid #A7F3D0'
                    }}
                  />
                </Box>
                <Typography variant="subtitle2" fontWeight={700} color="#0F172A" mt={1}>
                  Billed
                </Typography>
                <Typography variant="caption" color="#475569" display="block" mt={0.5}>
                  Every live invoice, whatever its state.
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Collected */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                borderRadius: '14px',
                border: '1px solid #BFDBFE',
                background: 'linear-gradient(155deg, #EFF6FF 0%, #F8FAFC 55%, #DBEAFE 100%)'
              }}
            >
              <CardContent sx={{ p: 2.3, '&:last-child': { pb: 2.3 } }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1}>
                  <Typography variant="h4" fontWeight={800} color="#0F172A" sx={{ fontSize: '1.75rem' }}>
                    {formatINR(kpis.collectedTotal)}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${kpis.collectedPercent}% of billed`}
                    sx={{
                      height: 24,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      backgroundColor: '#FFFFFF',
                      color: '#1D4ED8',
                      border: '1px solid #BFDBFE'
                    }}
                  />
                </Box>
                <Typography variant="subtitle2" fontWeight={700} color="#0F172A" mt={1}>
                  Collected
                </Typography>
                <Box display="flex" alignItems="center" gap={1.2} mt={0.7}>
                  <Box sx={{ width: 64, flexShrink: 0 }}>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, kpis.collectedPercent)}
                      sx={{
                        height: 5,
                        borderRadius: 4,
                        backgroundColor: '#E2E8F0',
                        '& .MuiLinearProgress-bar': { backgroundColor: '#10B981', borderRadius: 4 }
                      }}
                    />
                  </Box>
                  <Typography variant="caption" color="#475569">
                    Received against those invoices.
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Outstanding */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                borderRadius: '14px',
                border: '1px solid #FDE68A',
                background: 'linear-gradient(155deg, #FFFBEB 0%, #FEFCE8 55%, #FEF3C7 100%)'
              }}
            >
              <CardContent sx={{ p: 2.3, '&:last-child': { pb: 2.3 } }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1}>
                  <Typography variant="h4" fontWeight={800} color="#0F172A" sx={{ fontSize: '1.75rem' }}>
                    {formatINR(kpis.outstandingTotal)}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${kpis.outstandingPercent}% of billed`}
                    sx={{
                      height: 24,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      backgroundColor: '#FFFFFF',
                      color: '#B45309',
                      border: '1px solid #FDE68A'
                    }}
                  />
                </Box>
                <Typography variant="subtitle2" fontWeight={700} color="#0F172A" mt={1}>
                  Outstanding
                </Typography>
                <Typography variant="caption" color="#475569" display="block" mt={0.5}>
                  Still to come in, due or not yet due.
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Overdue (Clickable filter) */}
          <Grid item xs={12} sm={6} lg={3}>
            <Card
              elevation={0}
              onClick={() => {
                setActiveSection('invoices');
                setInvStatusFilter((prev) => (prev === 'overdue' ? 'All' : 'overdue'));
                setInvPage(1);
              }}
              sx={{
                height: '100%',
                borderRadius: '14px',
                border: invStatusFilter === 'overdue' ? '2px solid #DC2626' : '1px solid #FECACA',
                background: 'linear-gradient(155deg, #FEF2F2 0%, #FFF1F2 55%, #FFE4E6 100%)',
                cursor: 'pointer',
                transition: 'transform 0.15s ease',
                '&:hover': { transform: 'translateY(-2px)' }
              }}
            >
              <CardContent sx={{ p: 2.3, '&:last-child': { pb: 2.3 } }}>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1}>
                  <Typography variant="h4" fontWeight={800} color="#0F172A" sx={{ fontSize: '1.75rem' }}>
                    {formatINR(kpis.overdueTotal)}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${kpis.overdueCount} invoice${kpis.overdueCount === 1 ? '' : 's'}`}
                    sx={{
                      height: 24,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      backgroundColor: '#FFFFFF',
                      color: '#DC2626',
                      border: '1px solid #FECACA'
                    }}
                  />
                </Box>
                <Typography variant="subtitle2" fontWeight={700} color="#0F172A" mt={1}>
                  Overdue
                </Typography>
                <Typography variant="caption" color="#64748B" display="block" mt={0.5}>
                  Past their due date. Click to see who to call.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* MAIN VIEW 1: INVOICES (EXACT SCREENSHOT TABLE & FILTER BAR) */}
        {activeSection === 'invoices' && (
          <Box>
            {/* Single-Row Clean Filter Bar matching screenshot */}
            <Box
              sx={{
                p: 1.2,
                mb: 2,
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1.5,
                alignItems: 'center'
              }}
            >
              <TextField
                size="small"
                placeholder="Search"
                value={invSearch}
                onChange={(e) => {
                  setInvSearch(e.target.value);
                  setInvPage(1);
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#94A3B8', fontSize: 19 }} />
                    </InputAdornment>
                  )
                }}
                sx={{ flex: '1 1 280px', ...adminTheme.inputSx }}
              />

              <Box display="flex" flexWrap="wrap" gap={1.2} alignItems="center">
                <FormControl size="small" sx={{ minWidth: 145, ...adminTheme.inputSx }}>
                  <Select
                    value={invStatusFilter}
                    displayEmpty
                    onChange={(e) => {
                      setInvStatusFilter(e.target.value);
                      setInvPage(1);
                    }}
                  >
                    <MenuItem value="All">All statuses</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="partial">Partial</MenuItem>
                    <MenuItem value="paid">Paid</MenuItem>
                    <MenuItem value="overdue">Overdue</MenuItem>
                    <MenuItem value="cancelled">Cancelled</MenuItem>
                  </Select>
                </FormControl>

                <FormControl size="small" sx={{ minWidth: 165, ...adminTheme.inputSx }}>
                  <Select
                    value={invCourseFilter}
                    displayEmpty
                    onChange={(e) => {
                      setInvCourseFilter(e.target.value);
                      setInvPage(1);
                    }}
                  >
                    <MenuItem value="All">All batches</MenuItem>
                    {invoicesData.distinctCourses.map((c) => (
                      <MenuItem key={c} value={c}>{c}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl size="small" sx={{ minWidth: 145, ...adminTheme.inputSx }}>
                  <Select
                    value={invMonthFilter}
                    displayEmpty
                    onChange={(e) => {
                      setInvMonthFilter(e.target.value);
                      setInvPage(1);
                    }}
                  >
                    <MenuItem value="All">All months</MenuItem>
                    {invoicesData.distinctMonths.map((m) => (
                      <MenuItem key={m} value={m}>{m}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>

            {/* Bulk Selected 2-per-A4 Receipt Print Bar (appears cleanly when checkboxes ticked) */}
            {selectedInvoiceIds.length > 0 && (
              <Paper
                elevation={0}
                sx={{
                  p: 1.4,
                  mb: 2,
                  borderRadius: '12px',
                  border: '1px solid #93C5FD',
                  backgroundColor: '#EFF6FF',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5
                }}
              >
                <Typography variant="body2" fontWeight={700} color="#1E3A8A">
                  {selectedInvoiceIds.length} Invoice{selectedInvoiceIds.length > 1 ? 's' : ''} selected &bull;{' '}
                  {selectedInvoiceReceiptEntries.length} Paid Receipt{selectedInvoiceReceiptEntries.length === 1 ? '' : 's'} ready for Half-A4 / 2-per-A4 Print
                </Typography>
                <Box display="flex" gap={1} flexWrap="wrap">
                  {selectedInvoiceReceiptEntries.length === 2 && (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ViewAgendaIcon />}
                      onClick={() =>
                        handleViewReceipt(
                          selectedInvoiceReceiptEntries[0].receipt,
                          selectedInvoiceReceiptEntries[0].studentFee,
                          selectedInvoiceReceiptEntries[1].receipt
                        )
                      }
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#fff' }}
                    >
                      Preview 2 on 1 A4
                    </Button>
                  )}
                  {selectedInvoiceReceiptEntries.length > 0 && (
                    <>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<FileDownloadIcon />}
                        onClick={() => downloadMultiFeeReceiptsPdf(selectedInvoiceReceiptEntries)}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#fff' }}
                      >
                        Download PDF (2/A4)
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<PrintIcon />}
                        onClick={() => openMultiFeeReceiptsPrintWindow(selectedInvoiceReceiptEntries)}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#1D4ED8' }}
                      >
                        Print Receipts (2/A4)
                      </Button>
                    </>
                  )}
                  <Button
                    size="small"
                    onClick={() => setSelectedInvoiceIds([])}
                    sx={{ color: '#DC2626', textTransform: 'none', fontWeight: 700 }}
                  >
                    Clear
                  </Button>
                </Box>
              </Paper>
            )}

            {/* Deep-Navy Header Invoice Table */}
            <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
              {loading ? (
                <Box py={10} display="flex" justifyContent="center" alignItems="center" gap={2}>
                  <CircularProgress size={26} />
                  <Typography color="#64748B" fontWeight={600}>Loading invoices...</Typography>
                </Box>
              ) : (
                <>
                  <TableContainer>
                    <Table size="medium">
                      <TableHead>
                        <TableRow sx={{ backgroundColor: '#0F2B6B' }}>
                          <TableCell padding="checkbox" sx={{ borderBottom: 'none' }}>
                            <Checkbox
                              size="small"
                              sx={{ color: 'rgba(255,255,255,0.7)', '&.Mui-checked': { color: '#FFFFFF' }, '&.MuiCheckbox-indeterminate': { color: '#FFFFFF' } }}
                              checked={paginatedInvoices.length > 0 && paginatedInvoices.every((i) => selectedInvoiceIds.includes(i._id))}
                              indeterminate={
                                paginatedInvoices.some((i) => selectedInvoiceIds.includes(i._id)) &&
                                !paginatedInvoices.every((i) => selectedInvoiceIds.includes(i._id))
                              }
                              onChange={(e) => {
                                const pageIds = paginatedInvoices.map((i) => i._id);
                                if (e.target.checked) {
                                  setSelectedInvoiceIds((prev) => Array.from(new Set([...prev, ...pageIds])));
                                } else {
                                  setSelectedInvoiceIds((prev) => prev.filter((id) => !pageIds.includes(id)));
                                }
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>INVOICE</TableCell>
                          <TableCell sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>STUDENT</TableCell>
                          <TableCell sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>BATCH / COURSE</TableCell>
                          <TableCell sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>FEE DETAILS &amp; MONTH</TableCell>
                          <TableCell sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>DUE</TableCell>
                          <TableCell align="right" sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>TOTAL</TableCell>
                          <TableCell align="right" sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>BALANCE</TableCell>
                          <TableCell sx={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.72rem', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: 'none' }}>STATUS</TableCell>
                          <TableCell align="right" sx={{ borderBottom: 'none', width: 48 }} />
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {paginatedInvoices.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                              <Typography variant="subtitle1" fontWeight={700} color="#0F172A">
                                No fee invoices yet
                              </Typography>
                              <Typography variant="body2" color="#64748B" mt={0.5} mb={2}>
                                <strong>+ New invoice</strong> दबाकर नया छात्र जोड़ें या किसी छात्र की मनचाही फीस व महीने का बिल बनाएं।
                              </Typography>
                              <Button
                                variant="contained"
                                startIcon={<AddIcon />}
                                onClick={() => openNewInvoiceModal(null, '')}
                                sx={{ backgroundColor: '#2563EB', textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
                              >
                                New invoice
                              </Button>
                            </TableCell>
                          </TableRow>
                        ) : (
                          paginatedInvoices.map((inv) => {
                            const pill = getStatusPillStyle(inv.effectiveStatus);
                            const lastPayment = (inv.payments || [])[inv.payments.length - 1];

                            return (
                              <TableRow key={inv._id} hover selected={selectedInvoiceIds.includes(inv._id)}>
                                <TableCell padding="checkbox">
                                  <Checkbox
                                    size="small"
                                    checked={selectedInvoiceIds.includes(inv._id)}
                                    onChange={() =>
                                      setSelectedInvoiceIds((prev) =>
                                        prev.includes(inv._id) ? prev.filter((x) => x !== inv._id) : [...prev, inv._id]
                                      )
                                    }
                                  />
                                </TableCell>

                                <TableCell sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.84rem', whiteSpace: 'nowrap' }}>
                                  <Box
                                    onClick={() => {
                                      if (lastPayment) {
                                        handlePrintInvoiceReceipt(inv);
                                      } else if (inv.status !== 'cancelled' && inv.balanceAmount > 0) {
                                        setCollectInvTarget(inv);
                                        setCollectInvModalOpen(true);
                                      }
                                    }}
                                    sx={{
                                      cursor: lastPayment || (inv.status !== 'cancelled' && inv.balanceAmount > 0) ? 'pointer' : 'default',
                                      '&:hover': { color: '#2563EB', textDecoration: 'underline' }
                                    }}
                                  >
                                    {inv.invoiceNumber}
                                  </Box>
                                </TableCell>

                                <TableCell>
                                  <Typography
                                    variant="body2"
                                    fontWeight={700}
                                    color="#0F172A"
                                    sx={{ cursor: 'pointer', '&:hover': { color: '#2563EB' } }}
                                    onClick={() => {
                                      setLedgerStudentId(inv.studentFeeId);
                                      setLedgerModalOpen(true);
                                    }}
                                  >
                                    {inv.studentName}
                                  </Typography>
                                  <Typography variant="caption" color="#64748B" display="block">
                                    {inv.rollNumber}{inv.fatherName ? ` • S/O ${inv.fatherName}` : ''}
                                  </Typography>
                                </TableCell>

                                <TableCell>
                                  <Typography variant="body2" fontWeight={600} color="#334155">
                                    {inv.shortCode || inv.courseName}
                                  </Typography>
                                  <Typography variant="caption" color="#64748B" display="block">
                                    {inv.batchTiming || inv.courseName}
                                  </Typography>
                                </TableCell>

                                <TableCell>
                                  <Box display="flex" gap={0.5} flexWrap="wrap" alignItems="center">
                                    {inv.billingMonth && (
                                      <Chip
                                        size="small"
                                        label={inv.billingMonth}
                                        sx={{ height: 20, fontSize: '0.7rem', fontWeight: 800, backgroundColor: '#EFF6FF', color: '#1D4ED8' }}
                                      />
                                    )}
                                    {(inv.items || []).map((it, idx) => (
                                      <Typography key={idx} variant="caption" color="#334155" fontWeight={600}>
                                        {it.label}{idx < inv.items.length - 1 ? ', ' : ''}
                                      </Typography>
                                    ))}
                                  </Box>
                                  {lastPayment && (
                                    <Typography variant="caption" color="#059669" fontWeight={600} display="block" mt={0.2}>
                                      {lastPayment.paymentMode} • By {lastPayment.collectedBy || 'Admin Office'}
                                    </Typography>
                                  )}
                                </TableCell>

                                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                  <Typography
                                    variant="body2"
                                    fontWeight={inv.isOverdue ? 800 : 600}
                                    color={inv.isOverdue ? '#DC2626' : '#334155'}
                                  >
                                    {formatDueShort(inv.dueDate)}
                                  </Typography>
                                </TableCell>

                                <TableCell align="right" sx={{ fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
                                  {formatINR(inv.totalAmount)}
                                </TableCell>

                                <TableCell
                                  align="right"
                                  sx={{
                                    fontWeight: 700,
                                    color: inv.balanceAmount > 0 ? '#0F172A' : '#94A3B8',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  {formatINR(inv.balanceAmount)}
                                </TableCell>

                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={pill.label}
                                    sx={{
                                      height: 24,
                                      fontWeight: 700,
                                      fontSize: '0.74rem',
                                      backgroundColor: pill.bg,
                                      color: pill.color
                                    }}
                                  />
                                </TableCell>

                                <TableCell align="right">
                                  <IconButton
                                    size="small"
                                    onClick={(e) => {
                                      setMenuAnchorEl(e.currentTarget);
                                      setMenuInvoice(inv);
                                    }}
                                  >
                                    <MoreVertIcon fontSize="small" />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  {invTotalPages > 1 && (
                    <Box sx={{ p: 2, borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="#64748B">
                        Page {invPage} of {invTotalPages}
                      </Typography>
                      <Pagination count={invTotalPages} page={invPage} onChange={(e, v) => setInvPage(v)} color="primary" shape="rounded" />
                    </Box>
                  )}
                </>
              )}
            </Paper>
          </Box>
        )}

        {/* SECONDARY VIEW 2: STUDENTS DIRECTORY & ROLL NUMBER SEARCH */}
        {activeSection === 'students' && (
          <Box display="flex" flexDirection="column" gap={2.5}>
            <Paper elevation={0} sx={{ p: 2.3, borderRadius: '14px', border: '1px solid #BFDBFE', backgroundColor: '#FFFFFF' }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={5}>
                  <Typography variant="subtitle2" fontWeight={800} color="#0F2B6B" display="flex" alignItems="center" gap={0.8} mb={1}>
                    <BadgeIcon sx={{ fontSize: 18, color: '#2563EB' }} />
                    Roll Number Quick Lookup
                  </Typography>
                  <Autocomplete
                    options={students}
                    value={quickSelectedStudent}
                    onChange={(e, val) => setQuickSelectedStudent(val)}
                    inputValue={quickLookupText}
                    onInputChange={(e, val) => setQuickLookupText(val)}
                    getOptionLabel={(opt) => (opt ? `${opt.rollNumber} — ${opt.studentName} (S/O ${opt.fatherName || 'N/A'})` : '')}
                    isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
                    noOptionsText={
                      <Button size="small" variant="contained" onClick={() => openNewInvoiceModal(null, quickLookupText)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                        + Add Student &amp; Invoice ({quickLookupText || 'New'})
                      </Button>
                    }
                    renderInput={(params) => (
                      <TextField {...params} size="small" placeholder="Enter Roll No, Student Name, Mobile..." sx={adminTheme.inputSx} />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={7}>
                  {quickSelectedStudent ? (
                    <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} p={1.5} borderRadius="10px" bgcolor="#EFF6FF" border="1px solid #BFDBFE">
                      <Box>
                        <Typography fontWeight={800} color="#0F172A">
                          {quickSelectedStudent.studentName} ({quickSelectedStudent.rollNumber})
                        </Typography>
                        <Typography variant="caption" color="#475569">
                          S/O {quickSelectedStudent.fatherName || 'N/A'} &bull; {quickSelectedStudent.courseName} &bull; {quickSelectedStudent.phone}
                        </Typography>
                      </Box>
                      <Box display="flex" gap={1}>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => {
                            setLedgerStudentId(quickSelectedStudent._id);
                            setLedgerModalOpen(true);
                          }}
                          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#fff' }}
                        >
                          Ledger
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<AddIcon />}
                          onClick={() => openNewInvoiceModal(quickSelectedStudent, '')}
                          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#2563EB' }}
                        >
                          New Invoice
                        </Button>
                      </Box>
                    </Box>
                  ) : (
                    <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
                      <Typography variant="body2" color="#475569">
                        रोल नंबर से पुराने छात्र खोजें या सीधे नया छात्र जोड़ें।
                      </Typography>
                      <Box display="flex" gap={1}>
                        <Button variant="outlined" startIcon={<CloudDownloadIcon />} onClick={() => setImportModalOpen(true)} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}>
                          Import Online Admissions ({unlinkedAdmissions.length})
                        </Button>
                        <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => openNewInvoiceModal(null, '')} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px', backgroundColor: '#2563EB' }}>
                          + Add Student &amp; Invoice
                        </Button>
                      </Box>
                    </Box>
                  )}
                </Grid>
              </Grid>
            </Paper>

            <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
              <Box p={2} borderBottom="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
                <Typography variant="subtitle1" fontWeight={800}>Student Directory ({filteredStudents.length})</Typography>
                <TextField
                  size="small"
                  placeholder="Search roll no, name, father..."
                  value={studentSearch}
                  onChange={(e) => { setStudentSearch(e.target.value); setStudentPage(1); }}
                  sx={{ minWidth: 260, ...adminTheme.inputSx }}
                />
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                    <TableRow>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Roll No</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Student &amp; Father</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Course &amp; Batch</TableCell>
                      <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Total Paid</TableCell>
                      <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedStudents.map((s) => (
                      <TableRow key={s._id} hover>
                        <TableCell><Chip size="small" label={s.rollNumber} sx={{ fontWeight: 800, backgroundColor: '#EFF6FF', color: '#1D4ED8' }} /></TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>{s.studentName}</Typography>
                          <Typography variant="caption" color="#64748B">S/O {s.fatherName || 'N/A'} &bull; {s.phone}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>{s.courseName}</Typography>
                          <Typography variant="caption" color="#64748B">{s.batchTiming || 'Regular'}</Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#059669' }}>{formatINR(s.totalPaid || 0)}</TableCell>
                        <TableCell align="right">
                          <Box display="flex" gap={1} justifyContent="flex-end">
                            <Button size="small" variant="contained" startIcon={<AddIcon />} onClick={() => openNewInvoiceModal(s, '')} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#2563EB' }}>
                              + Invoice
                            </Button>
                            <Button size="small" variant="outlined" onClick={() => { setLedgerStudentId(s._id); setLedgerModalOpen(true); }} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}>
                              Ledger
                            </Button>
                            <IconButton size="small" onClick={() => { setEditStudent(s); setPrefillAdmission(null); setEnrollModalOpen(true); }}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton size="small" color="error" onClick={() => handleDeleteStudent(s)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Box p={2} display="flex" justifyContent="flex-end">
                <Pagination count={Math.max(1, Math.ceil(filteredStudents.length / rowsPerPage))} page={studentPage} onChange={(e, v) => setStudentPage(v)} color="primary" />
              </Box>
            </Paper>
          </Box>
        )}

        {/* SECONDARY VIEW 3: RECEIPTS HISTORY (2-PER-A4 BATCH PRINT READY) */}
        {activeSection === 'receipts' && (
          <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
            <Box p={2.2} borderBottom="1px solid #E2E8F0" display="flex" flexDirection="column" gap={1.5}>
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={800}>Official Fee Receipts ({filteredReceipts.length})</Typography>
                  <Typography variant="caption" color="#64748B">
                    Half-A4 (Top / Bottom / Cut A5 / 2 Receipts per A4) प्रिंट या PDF डाउनलोड करें।
                  </Typography>
                </Box>
                <Box display="flex" gap={1} flexWrap="wrap">
                  {filteredReceipts.filter((r) => r.status === 'active').length >= 2 && (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ViewAgendaIcon />}
                      onClick={() => {
                        const activeList = filteredReceipts.filter((r) => r.status === 'active');
                        handleViewReceipt(activeList[0], null, activeList[1]);
                      }}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                    >
                      Preview Latest 2 on 1 A4
                    </Button>
                  )}
                  <Button size="small" variant="outlined" startIcon={<FileDownloadIcon />} onClick={exportReceiptsCsv} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}>
                    Export CSV
                  </Button>
                </Box>
              </Box>

              <Box display="flex" flexWrap="wrap" gap={1.5} alignItems="center">
                <TextField
                  size="small"
                  placeholder="Search receipt no, roll no, student, collector..."
                  value={receiptSearch}
                  onChange={(e) => { setReceiptSearch(e.target.value); setReceiptPage(1); }}
                  sx={{ minWidth: 250, ...adminTheme.inputSx }}
                />
                <FormControl size="small" sx={{ minWidth: 165, ...adminTheme.inputSx }}>
                  <Select value={collectorFilter} onChange={(e) => { setCollectorFilter(e.target.value); setReceiptPage(1); }}>
                    <MenuItem value="All">All Collectors</MenuItem>
                    {distinctCollectors.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                  </Select>
                </FormControl>
                <FormControl size="small" sx={{ minWidth: 150, ...adminTheme.inputSx }}>
                  <Select value={modeFilter} onChange={(e) => { setModeFilter(e.target.value); setReceiptPage(1); }}>
                    <MenuItem value="All">All Modes</MenuItem>
                    <MenuItem value="Cash">Cash</MenuItem>
                    <MenuItem value="Online">Online / UPI / Bank</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              {selectedReceiptIds.length > 0 && (() => {
                const selectedObjs = receipts.filter((r) => selectedReceiptIds.includes(r._id));
                const entries = selectedObjs.map((r) => ({
                  receipt: r,
                  studentFee: students.find((s) => String(s._id) === String(r.studentFeeId)) || null
                }));
                return (
                  <Box p={1.2} borderRadius="10px" bgcolor="#EFF6FF" border="1px solid #93C5FD" display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                    <Typography variant="body2" fontWeight={700} color="#1E3A8A">
                      {selectedObjs.length} Receipt{selectedObjs.length > 1 ? 's' : ''} selected ({Math.ceil(selectedObjs.length / 2)} A4 Sheet{Math.ceil(selectedObjs.length / 2) > 1 ? 's' : ''})
                    </Typography>
                    <Box display="flex" gap={1}>
                      {selectedObjs.length === 2 && (
                        <Button size="small" variant="outlined" onClick={() => handleViewReceipt(selectedObjs[0], null, selectedObjs[1])} sx={{ textTransform: 'none', fontWeight: 700, backgroundColor: '#fff' }}>
                          Preview Pair
                        </Button>
                      )}
                      <Button size="small" variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => downloadMultiFeeReceiptsPdf(entries)} sx={{ textTransform: 'none', fontWeight: 700, backgroundColor: '#fff' }}>
                        PDF (2/A4)
                      </Button>
                      <Button size="small" variant="contained" startIcon={<PrintIcon />} onClick={() => openMultiFeeReceiptsPrintWindow(entries)} sx={{ textTransform: 'none', fontWeight: 700, backgroundColor: '#1D4ED8' }}>
                        Print (2/A4)
                      </Button>
                      <Button size="small" onClick={() => setSelectedReceiptIds([])} sx={{ color: '#DC2626', textTransform: 'none', fontWeight: 700 }}>
                        Clear
                      </Button>
                    </Box>
                  </Box>
                );
              })()}
            </Box>

            <TableContainer>
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                  <TableRow>
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        sx={{ color: '#fff', '&.Mui-checked': { color: '#fff' } }}
                        checked={paginatedReceipts.length > 0 && paginatedReceipts.every((r) => selectedReceiptIds.includes(r._id))}
                        onChange={(e) => {
                          const pageIds = paginatedReceipts.map((r) => r._id);
                          setSelectedReceiptIds((prev) =>
                            e.target.checked ? Array.from(new Set([...prev, ...pageIds])) : prev.filter((id) => !pageIds.includes(id))
                          );
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Receipt No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Date</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Student</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Fee Particulars &amp; Month</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Amount &amp; Mode</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Collected By</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Print / PDF</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedReceipts.map((r) => (
                    <TableRow key={r._id} hover selected={selectedReceiptIds.includes(r._id)}>
                      <TableCell padding="checkbox">
                        <Checkbox
                          size="small"
                          checked={selectedReceiptIds.includes(r._id)}
                          onChange={() =>
                            setSelectedReceiptIds((prev) =>
                              prev.includes(r._id) ? prev.filter((id) => id !== r._id) : [...prev, r._id]
                            )
                          }
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 800, color: '#1D4ED8' }}>
                        {r.receiptNumber}
                        {r.invoiceNumber && <Typography variant="caption" color="#64748B" display="block">{r.invoiceNumber}</Typography>}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDueShort(r.paymentDate || r.createdAt)} {new Date(r.paymentDate || r.createdAt).getFullYear()}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{r.studentName}</Typography>
                        <Typography variant="caption" color="#64748B">{r.rollNumber} &bull; {r.courseName}</Typography>
                      </TableCell>
                      <TableCell>
                        {(r.items || []).map((it, i) => (
                          <Chip key={i} size="small" label={`${it.label} (${formatINR(it.amount)})`} sx={{ mr: 0.5, mb: 0.4, fontSize: '0.7rem' }} />
                        ))}
                      </TableCell>
                      <TableCell>
                        <Typography fontWeight={800} color={r.status === 'cancelled' ? '#94A3B8' : '#059669'}>{formatINR(r.totalAmount)}</Typography>
                        <Typography variant="caption" color="#64748B">{r.paymentMode}</Typography>
                      </TableCell>
                      <TableCell><Chip size="small" label={r.collectedBy || 'Admin Office'} sx={{ fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8' }} /></TableCell>
                      <TableCell align="right">
                        <Button size="small" variant="contained" startIcon={<ReceiptLongIcon />} onClick={() => handleViewReceipt(r)} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#2563EB' }}>
                          Receipt
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Box p={2} display="flex" justifyContent="flex-end">
              <Pagination count={Math.max(1, Math.ceil(filteredReceipts.length / rowsPerPage))} page={receiptPage} onChange={(e, v) => setReceiptPage(v)} color="primary" />
            </Box>
          </Paper>
        )}

        {/* SECONDARY VIEW 4: COURSE FEE DEFAULTS */}
        {activeSection === 'courses' && (
          <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
            <Box p={2.3} borderBottom="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
              <Box>
                <Typography variant="subtitle1" fontWeight={800}>Computer Course Default Fee Plans ({coursePlans.length})</Typography>
                <Typography variant="caption" color="#64748B">ये डिफ़ॉल्ट रेट इनवॉइस बनाते समय मदद करते हैं — हर इनवॉइस में आप अमाउंट खुद बदल भी सकते हैं।</Typography>
              </Box>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenCoursePlanModal(null)} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px', backgroundColor: '#2563EB' }}>
                + Add Course Fee Plan
              </Button>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                  <TableRow>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Course Name</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Duration</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Admission Fee</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Book Fee</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Monthly Fee</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {coursePlans.map((p) => (
                    <TableRow key={p._id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{p.courseName}</Typography>
                        <Typography variant="caption" color="#64748B">{p.shortCode}</Typography>
                      </TableCell>
                      <TableCell align="right">{p.durationMonths} Mo</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{formatINR(p.admissionFee)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{formatINR(p.bookFee)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1D4ED8' }}>{formatINR(p.monthlyFee)}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => handleOpenCoursePlanModal(p)}><EditIcon fontSize="small" /></IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDeleteCoursePlan(p)}><DeleteOutlineIcon fontSize="small" /></IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {/* SECONDARY VIEW 5: COLLECTOR & COURSE REPORTS */}
        {activeSection === 'reports' && (
          <Grid container spacing={3}>
            <Grid item xs={12} lg={6}>
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: '14px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
                <Typography variant="subtitle1" fontWeight={800} mb={2}>Collector-wise Cash &amp; Online Summary</Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                      <TableRow>
                        <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Collected By</TableCell>
                        <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Receipts</TableCell>
                        <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Cash</TableCell>
                        <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Online</TableCell>
                        <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(summary?.collectorBreakdown || []).length === 0 ? (
                        <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4, color: '#64748B' }}>No payments recorded yet.</TableCell></TableRow>
                      ) : (
                        summary.collectorBreakdown.map((c) => (
                          <TableRow key={c.collectedBy} hover>
                            <TableCell sx={{ fontWeight: 700 }}>{c.collectedBy}</TableCell>
                            <TableCell align="right">{c.receipts}</TableCell>
                            <TableCell align="right" sx={{ color: '#059669', fontWeight: 700 }}>{formatINR(c.cashTotal)}</TableCell>
                            <TableCell align="right" sx={{ color: '#2563EB', fontWeight: 700 }}>{formatINR(c.onlineTotal)}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 800 }}>{formatINR(c.totalCollected)}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Grid>

            <Grid item xs={12} lg={6}>
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: '14px', border: '1px solid #E2E8F0', backgroundColor: '#FFFFFF' }}>
                <Typography variant="subtitle1" fontWeight={800} mb={2}>Course-wise Fee Collection</Typography>
                <Box height={290}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary?.courseBreakdown || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="courseName" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <RechartsTooltip formatter={(v) => formatINR(v)} />
                      <Legend />
                      <Bar dataKey="admissionCollected" name="Admission" stackId="a" fill="#2563EB" />
                      <Bar dataKey="bookCollected" name="Books" stackId="a" fill="#7C3AED" />
                      <Bar dataKey="monthlyCollected" name="Monthly" stackId="a" fill="#10B981" />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        )}
      </Container>

      {/* ROW 3-DOT ACTION MENU */}
      <Menu
        anchorEl={menuAnchorEl}
        open={Boolean(menuAnchorEl)}
        onClose={() => { setMenuAnchorEl(null); setMenuInvoice(null); }}
        PaperProps={{ sx: { borderRadius: '12px', minWidth: 215, boxShadow: '0 10px 30px rgba(0,0,0,0.12)' } }}
      >
        {menuInvoice && menuInvoice.status !== 'cancelled' && menuInvoice.balanceAmount > 0 && (
          <MenuItem
            onClick={() => {
              const target = menuInvoice;
              setMenuAnchorEl(null);
              setMenuInvoice(null);
              setCollectInvTarget(target);
              setCollectInvModalOpen(true);
            }}
          >
            <ListItemIcon><PaymentsIcon fontSize="small" color="success" /></ListItemIcon>
            <ListItemText primary="Collect Payment" primaryTypographyProps={{ fontWeight: 700, fontSize: '0.88rem' }} />
          </MenuItem>
        )}

        {menuInvoice && (menuInvoice.payments || []).length > 0 && (
          <MenuItem
            onClick={() => {
              const target = menuInvoice;
              setMenuAnchorEl(null);
              setMenuInvoice(null);
              handlePrintInvoiceReceipt(target);
            }}
          >
            <ListItemIcon><PrintIcon fontSize="small" color="primary" /></ListItemIcon>
            <ListItemText primary="Print / PDF Receipt (Half-A4)" primaryTypographyProps={{ fontWeight: 700, fontSize: '0.88rem' }} />
          </MenuItem>
        )}

        {menuInvoice && menuInvoice.status !== 'cancelled' && (
          <MenuItem
            onClick={() => {
              const target = menuInvoice;
              setMenuAnchorEl(null);
              setMenuInvoice(null);
              setEditInvoiceTarget(target);
              setPreselectInvoiceStudent(null);
              setNewInvoiceModalOpen(true);
            }}
          >
            <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="Edit Fee / Month / Due Date" primaryTypographyProps={{ fontSize: '0.86rem' }} />
          </MenuItem>
        )}

        {menuInvoice && (
          <MenuItem
            onClick={() => {
              const target = menuInvoice;
              setMenuAnchorEl(null);
              setMenuInvoice(null);
              setLedgerStudentId(target.studentFeeId);
              setLedgerModalOpen(true);
            }}
          >
            <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary="View Student Fee History" primaryTypographyProps={{ fontSize: '0.86rem' }} />
          </MenuItem>
        )}

        {menuInvoice && (
          <MenuItem
            onClick={() => {
              const target = menuInvoice;
              setMenuAnchorEl(null);
              setMenuInvoice(null);
              handleWhatsAppInvoice(target);
            }}
          >
            <ListItemIcon><WhatsAppIcon fontSize="small" sx={{ color: '#059669' }} /></ListItemIcon>
            <ListItemText primary="Send on WhatsApp" primaryTypographyProps={{ fontSize: '0.86rem' }} />
          </MenuItem>
        )}

        {menuInvoice && menuInvoice.status !== 'cancelled' && (
          <MenuItem
            onClick={() => {
              const target = menuInvoice;
              setMenuAnchorEl(null);
              setMenuInvoice(null);
              handleCancelInvoice(target);
            }}
            sx={{ color: '#DC2626' }}
          >
            <ListItemIcon><CancelIcon fontSize="small" color="error" /></ListItemIcon>
            <ListItemText primary="Cancel / Void Invoice" primaryTypographyProps={{ fontWeight: 700, fontSize: '0.86rem' }} />
          </MenuItem>
        )}
      </Menu>

      {/* MODALS */}
      <NewInvoiceModal
        open={newInvoiceModalOpen}
        onClose={() => setNewInvoiceModalOpen(false)}
        coursePlans={coursePlans}
        students={students}
        preselectStudent={preselectInvoiceStudent}
        editInvoice={editInvoiceTarget}
        prefillRoll={prefillInvoiceRoll}
        initialStudentMode={invoiceInitialStudentMode}
        onSuccess={async ({ studentFee, receipt }) => {
          await loadAllData();
          if (receipt) {
            setActiveReceipt(receipt);
            setActiveReceiptStudent(studentFee);
            setInitialPairedReceipt(null);
            setReceiptModalOpen(true);
          }
        }}
      />

      <GenerateInvoicesModal
        open={generateModalOpen}
        onClose={() => setGenerateModalOpen(false)}
        students={students}
        coursePlans={coursePlans}
        onSuccess={async () => {
          await loadAllData();
        }}
      />

      <CollectInvoicePaymentModal
        open={collectInvModalOpen}
        onClose={() => setCollectInvModalOpen(false)}
        invoice={collectInvTarget}
        onSuccess={async ({ studentFee, receipt }) => {
          await loadAllData();
          if (receipt) {
            setActiveReceipt(receipt);
            setActiveReceiptStudent(studentFee);
            setInitialPairedReceipt(null);
            setReceiptModalOpen(true);
          }
        }}
      />

      <FeeStudentEnrollModal
        open={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        coursePlans={coursePlans}
        editStudent={editStudent}
        prefillAdmission={prefillAdmission}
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
        open={collectLegacyModalOpen}
        onClose={() => setCollectLegacyModalOpen(false)}
        studentFee={collectLegacyStudent}
        allStudents={students}
        preselectMonthIndex={collectLegacyMonthIdx}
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
          if (mIdx !== null) {
            setCollectLegacyStudent(s);
            setCollectLegacyMonthIdx(mIdx);
            setCollectLegacyModalOpen(true);
          } else {
            openNewInvoiceModal(s, '');
          }
        }}
        onEditStudent={(s) => {
          setLedgerModalOpen(false);
          setEditStudent(s);
          setPrefillAdmission(null);
          setEnrollModalOpen(true);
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
          sx: { borderRadius: '20px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', flexShrink: 0 }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>Import Online Admissions into Fees</Typography>
            <Typography variant="caption" color="#64748B">{unlinkedAdmissions.length} unlinked student admissions</Typography>
          </Box>
          <IconButton onClick={() => setImportModalOpen(false)}><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 2, overflowY: 'auto', flex: '1 1 auto' }}>
          {unlinkedAdmissions.length === 0 ? (
            <Alert severity="success" sx={{ borderRadius: '12px' }}>All online admissions are already linked!</Alert>
          ) : (
            <Table size="small">
              <TableHead sx={{ backgroundColor: '#F8FAFC' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Roll No</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Student &amp; Phone</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Course</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {unlinkedAdmissions.map((adm) => (
                  <TableRow key={adm._id} hover>
                    <TableCell sx={{ fontWeight: 700, color: '#2563EB' }}>{adm.rollNumber || 'N/A'}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>{adm.name}</Typography>
                      <Typography variant="caption" color="#64748B">{adm.phone} &bull; S/O {adm.fathersName}</Typography>
                    </TableCell>
                    <TableCell>{adm.course}</TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => {
                          setImportModalOpen(false);
                          setEditStudent(null);
                          setPrefillAdmission(adm);
                          setEnrollModalOpen(true);
                        }}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                      >
                        Add to Fees
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #E2E8F0', flexShrink: 0 }}>
          <Button onClick={() => setImportModalOpen(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Course Fee Plan Add/Edit Modal */}
      <Dialog
        open={coursePlanModalOpen}
        onClose={() => setCoursePlanModalOpen(false)}
        maxWidth="sm"
        fullWidth
        scroll="paper"
        PaperProps={{
          component: 'form',
          onSubmit: handleSaveCoursePlan,
          sx: { borderRadius: '20px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }
        }}
      >
        <DialogTitle sx={{ borderBottom: '1px solid #E2E8F0', fontWeight: 800, flexShrink: 0 }}>
          {editingPlan ? 'Edit Course Fee Plan' : 'Add Computer Course Fee Plan'}
        </DialogTitle>
        <DialogContent dividers sx={{ pt: 2.5, overflowY: 'auto', flex: '1 1 auto' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField fullWidth size="small" label="Course Name *" required value={planForm.courseName} onChange={(e) => setPlanForm({ ...planForm, courseName: e.target.value })} sx={adminTheme.inputSx} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth size="small" label="Short Code" value={planForm.shortCode} onChange={(e) => setPlanForm({ ...planForm, shortCode: e.target.value })} sx={adminTheme.inputSx} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth size="small" type="number" label="Duration (Mo)" required inputProps={{ min: 1 }} value={planForm.durationMonths} onChange={(e) => setPlanForm({ ...planForm, durationMonths: e.target.value })} sx={adminTheme.inputSx} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth size="small" type="number" label="Admission (₹)" required inputProps={{ min: 0 }} value={planForm.admissionFee} onChange={(e) => setPlanForm({ ...planForm, admissionFee: e.target.value })} sx={adminTheme.inputSx} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth size="small" type="number" label="Book Fee (₹)" required inputProps={{ min: 0 }} value={planForm.bookFee} onChange={(e) => setPlanForm({ ...planForm, bookFee: e.target.value })} sx={adminTheme.inputSx} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth size="small" type="number" label="Monthly (₹)" required inputProps={{ min: 0 }} value={planForm.monthlyFee} onChange={(e) => setPlanForm({ ...planForm, monthlyFee: e.target.value })} sx={adminTheme.inputSx} />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={<Switch checked={planForm.isActive} onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })} />}
                label="Course Active"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #E2E8F0', flexShrink: 0 }}>
          <Button onClick={() => setCoursePlanModalOpen(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={savingPlan} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}>
            {savingPlan ? 'Saving...' : 'Save Fee Plan'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FeeManagement;
