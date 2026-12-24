import { useState, useEffect, useMemo, useCallback } from 'react';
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

import AddIcon from '@mui/icons-material/Add';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SearchIcon from '@mui/icons-material/Search';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import PaymentsIcon from '@mui/icons-material/Payments';
import PrintIcon from '@mui/icons-material/Print';
import EditIcon from '@mui/icons-material/Edit';
import CancelIcon from '@mui/icons-material/Cancel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CakeIcon from '@mui/icons-material/Cake';

import adminTheme from './adminTheme';
import { API_BASE_URL, feeApi } from '../../utils/feeApi';
import {
  formatINR,
  openMultiFeeReceiptsPrintWindow,
  downloadMultiFeeReceiptsPdf,
  buildWhatsAppSummaryText
} from '../../utils/feeReceiptGenerator';
import { isBirthdayToday, buildBirthdayWhatsAppUrl, normalizeBirthdayRecord } from '../../utils/studentBirthdayUtils';
import StudentBirthdayBanner from './StudentBirthdayBanner';
import NewInvoiceModal from './NewInvoiceModal';
import GenerateInvoicesModal from './GenerateInvoicesModal';
import CollectInvoicePaymentModal from './CollectInvoicePaymentModal';
import FeeStudentEnrollModal from './FeeStudentEnrollModal';
import CollectFeeModal from './CollectFeeModal';
import StudentFeeLedgerModal from './StudentFeeLedgerModal';
import FeeReceiptModal from './FeeReceiptModal';
import MonthlyDueList from './MonthlyDueList';
import CollectCombinedDueModal from './CollectCombinedDueModal';
import FeeLedgerQuickView from './FeeLedgerQuickView';
import ReceiptFormModal from './ReceiptFormModal';

const formatDueShort = (dtVal) => {
  if (!dtVal) return '—';
  const d = new Date(dtVal);
  if (isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
};

const parseCoursePrice = (course) => {
  if (!course) return 0;
  const explicitTotal =
    (Number(course.admissionFee) || 0) +
    (Number(course.bookFee) || 0) +
    (Number(course.monthlyFee) || 0) * Math.max(1, Number(course.durationMonths) || 1);
  const priceNum = Number(String(course.price || '').replace(/[^0-9.]/g, '')) || 0;
  return priceNum > 0 ? priceNum : explicitTotal;
};

const extractCourseShort = (title = '') => {
  const raw = String(title || '').trim();
  if (!raw) return '';
  const paren = raw.match(/\(([^)]+)\)/);
  if (paren && paren[1].length <= 12) return paren[1].trim().toUpperCase();
  const parenIdx = raw.indexOf('(');
  if (parenIdx > 0) return raw.slice(0, parenIdx).trim().toUpperCase();
  const dashIdx = raw.indexOf(' - ');
  if (dashIdx > 0) return raw.slice(0, dashIdx).trim().toUpperCase();
  return raw.toUpperCase();
};

const resolveCourseTotalFee = (student, catalogCourses = [], coursePlans = []) => {
  const sShort = getShortCourseName(student).toUpperCase();
  const sName = String(student?.courseName || '').trim().toLowerCase();

  const linkedPlan =
    coursePlans.find((p) => student?.coursePlanId && String(p._id) === String(student.coursePlanId)) ||
    coursePlans.find((p) => (p.courseName || '').trim().toLowerCase() === sName) ||
    coursePlans.find((p) => (p.shortCode || '').trim().toUpperCase() === sShort);

  const matchedCourse =
    catalogCourses.find((c) => linkedPlan?.courseId && String(c._id) === String(linkedPlan.courseId)) ||
    catalogCourses.find((c) => (c.title || '').trim().toLowerCase() === sName) ||
    catalogCourses.find((c) => {
      const title = String(c.title || '').trim();
      if (!title) return false;
      const firstToken = title.split(/[\s(-]/)[0].trim().toUpperCase();
      return firstToken === sShort || extractCourseShort(title) === sShort;
    });

  const catalogPrice = parseCoursePrice(matchedCourse);
  if (catalogPrice > 0) return catalogPrice;

  if (linkedPlan) {
    const planTotal =
      (Number(linkedPlan.admissionFee) || 0) +
      (Number(linkedPlan.bookFee) || 0) +
      (Number(linkedPlan.certificateFee) || 0) +
      (Number(linkedPlan.monthlyFee) || 0) * Math.max(1, Number(linkedPlan.durationMonths) || 1);
    if (planTotal > 0) return planTotal;
  }

  return Number(student?.totalCourseFee) || 0;
};

const getShortCourseName = (student) => {
  if (student?.shortCode && String(student.shortCode).trim()) {
    return String(student.shortCode).trim();
  }
  const raw = String(student?.courseName || '').trim();
  if (!raw) return '—';
  const parenIdx = raw.indexOf('(');
  if (parenIdx > 0) return raw.slice(0, parenIdx).trim();
  const dashIdx = raw.indexOf(' - ');
  if (dashIdx > 0) return raw.slice(0, dashIdx).trim();
  return raw;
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
  const [searchParams, setSearchParams] = useSearchParams();

  // Top sub-section switcher: 'invoices' (exact screenshot landing) | 'students' | 'receipts' | 'courses' | 'reports'
  const [activeSection, setActiveSection] = useState('invoices');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [enrollSuccessMsg, setEnrollSuccessMsg] = useState('');

  // Data
  const [invoicesData, setInvoicesData] = useState({ invoices: [], kpis: null, distinctCourses: [], distinctMonths: [] });
  const [summary, setSummary] = useState(null);
  const [coursePlans, setCoursePlans] = useState([]);
  const [catalogCourses, setCatalogCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [unlinkedAdmissions, setUnlinkedAdmissions] = useState([]);
  const [pendingEnquiries, setPendingEnquiries] = useState([]);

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
  const [prefillEnquiry, setPrefillEnquiry] = useState(null);

  const [collectLegacyModalOpen, setCollectLegacyModalOpen] = useState(false);
  const [collectLegacyStudent, setCollectLegacyStudent] = useState(null);
  const [collectLegacyMonthIdx, setCollectLegacyMonthIdx] = useState(null);

  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [ledgerStudentId, setLedgerStudentId] = useState(null);

  const [combinedModalOpen, setCombinedModalOpen] = useState(false);
  const [combinedTargetRow, setCombinedTargetRow] = useState(null);
  const [combinedTargetMonth, setCombinedTargetMonth] = useState('');
  const [dueListRefreshKey, setDueListRefreshKey] = useState(0);

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [activeReceiptStudent, setActiveReceiptStudent] = useState(null);
  const [initialPairedReceipt, setInitialPairedReceipt] = useState(null);

  const [receiptFormOpen, setReceiptFormOpen] = useState(false);
  const [editReceiptTarget, setEditReceiptTarget] = useState(null);
  const [receiptFormPreselectStudent, setReceiptFormPreselectStudent] = useState(null);

  const [coursePlanModalOpen, setCoursePlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({
    courseName: '',
    shortCode: '',
    durationMonths: 6,
    admissionFee: 500,
    bookFee: 500,
    certificateFee: 0,
    monthlyFee: 500,
    description: '',
    isActive: true
  });
  const [savingPlan, setSavingPlan] = useState(false);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const results = await Promise.allSettled([
        feeApi.getInvoices(),
        feeApi.getSummary(),
        feeApi.getCourses(),
        feeApi.getStudents(),
        feeApi.getReceipts(),
        feeApi.getUnlinkedAdmissions(),
        feeApi.getEnquiries({ status: 'pending' }),
        fetch(`${API_BASE_URL}/api/courses`).then((r) => (r.ok ? r.json() : []))
      ]);

      const [invRes, sumRes, plansRes, stuRes, rcpRes, unlinkedRes, enqRes, catalogRes] = results;

      if (invRes.status === 'fulfilled') {
        const invResp = invRes.value;
        const invList = Array.isArray(invResp?.invoices) ? invResp.invoices : [];
        setInvoicesData({
          invoices: invList,
          kpis: invResp?.kpis || null,
          distinctCourses: invResp?.distinctCourses || [],
          distinctMonths: invResp?.distinctMonths || []
        });
        setSelectedInvoiceIds((prev) => prev.filter((id) => invList.some((x) => x._id === id)));
      }
      if (sumRes.status === 'fulfilled') setSummary(sumRes.value);
      if (plansRes.status === 'fulfilled') setCoursePlans(Array.isArray(plansRes.value) ? plansRes.value : []);
      if (catalogRes.status === 'fulfilled') setCatalogCourses(Array.isArray(catalogRes.value) ? catalogRes.value : []);
      if (stuRes.status === 'fulfilled') setStudents(Array.isArray(stuRes.value) ? stuRes.value : []);
      if (rcpRes.status === 'fulfilled') {
        const rList = Array.isArray(rcpRes.value) ? rcpRes.value : [];
        setReceipts(rList);
        setSelectedReceiptIds((prev) => prev.filter((id) => rList.some((r) => r._id === id)));
      }
      if (unlinkedRes.status === 'fulfilled') {
        setUnlinkedAdmissions(Array.isArray(unlinkedRes.value) ? unlinkedRes.value : []);
      }
      if (enqRes.status === 'fulfilled') {
        setPendingEnquiries(Array.isArray(enqRes.value) ? enqRes.value : []);
      }

      const failedMsgs = results
        .filter((r) => r.status === 'rejected')
        .map((r) => r.reason?.message)
        .filter(Boolean);
      if (failedMsgs.length > 0 && results.every((r) => r.status === 'rejected')) {
        setError(failedMsgs[0] || 'Failed to load Fee Management data.');
      }
    } catch (err) {
      console.error('Error loading fee data:', err);
      setError(err.message || 'Failed to load Fee Management data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const runFeeAction = useCallback((actionName) => {
    if (actionName === 'new-student') {
      setPreselectInvoiceStudent(null);
      setEditInvoiceTarget(null);
      setPrefillInvoiceRoll('');
      setInvoiceInitialStudentMode('new');
      setNewInvoiceModalOpen(true);
    } else if (actionName === 'new-invoice') {
      setPreselectInvoiceStudent(null);
      setEditInvoiceTarget(null);
      setPrefillInvoiceRoll('');
      setInvoiceInitialStudentMode('auto');
      setNewInvoiceModalOpen(true);
    } else if (actionName === 'generate-invoices') {
      setGenerateModalOpen(true);
    } else if (actionName === 'refresh-fees' || actionName === 'refresh') {
      loadAllData();
    }
  }, [loadAllData]);

  useEffect(() => {
    loadAllData();
    const onFeeAction = (e) => runFeeAction(e?.detail);
    window.addEventListener('niict-fees-action', onFeeAction);
    return () => window.removeEventListener('niict-fees-action', onFeeAction);
  }, [loadAllData, runFeeAction]);

  // Sync sidebar & global search URL parameters (?view=, ?status=, ?search=, ?roll=)
  useEffect(() => {
    const viewParam = searchParams.get('view');
    if (viewParam && ['dues', 'ledger', 'invoices', 'students', 'receipts', 'courses', 'reports'].includes(viewParam)) {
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
    if (rollParam) {
      setStudentSearch(rollParam);
    }

    const actionParam = searchParams.get('action');
    if (['new-student', 'new-invoice', 'generate-invoices', 'refresh'].includes(actionParam)) {
      runFeeAction(actionParam);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('action');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, students, setSearchParams, runFeeAction]);

  // Handle ?admissionId= or ?enquiryId=
  useEffect(() => {
    const enquiryIdParam = searchParams.get('enquiryId');
    if (enquiryIdParam && !loading) {
      const matched = pendingEnquiries.find((e) => String(e._id) === String(enquiryIdParam));
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('enquiryId');
      if (matched) {
        setEditStudent(null);
        setPrefillAdmission(null);
        setPrefillEnquiry(matched);
        setEnrollModalOpen(true);
        setSearchParams(nextParams, { replace: true });
      } else {
        feeApi
          .getEnquiryById(enquiryIdParam)
          .then((enq) => {
            if (enq && enq._id) {
              setEditStudent(null);
              setPrefillAdmission(null);
              setPrefillEnquiry(enq);
              setEnrollModalOpen(true);
            }
          })
          .catch(() => {})
          .finally(() => {
            setSearchParams(nextParams, { replace: true });
          });
      }
      return;
    }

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
      setPrefillEnquiry(null);
      setPrefillAdmission(unlinked);
      setEnrollModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, loading, students, unlinkedAdmissions, pendingEnquiries, setSearchParams]);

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

  const handleOpenCombinedCollect = async (rowOrStudent, explicitMonth = '') => {
    try {
      if (rowOrStudent && rowOrStudent.studentFeeId && rowOrStudent.totalDue !== undefined) {
        setCombinedTargetRow(rowOrStudent);
        setCombinedTargetMonth(explicitMonth || '');
        setCombinedModalOpen(true);
        return;
      }
      if (!rowOrStudent?._id) return;
      const res = await feeApi.getMonthlyDues({
        autoCheck: 'false',
        month: explicitMonth || '',
        search: rowOrStudent.rollNumber || ''
      });
      const matched = (res?.students || []).find(
        (r) => String(r.studentFeeId) === String(rowOrStudent._id)
      );
      if (!matched || matched.totalDue <= 0) {
        alert('No pending invoices or dues found for this student up to the current month.');
        return;
      }
      setCombinedTargetRow(matched);
      setCombinedTargetMonth(res.targetMonth || explicitMonth || '');
      setCombinedModalOpen(true);
    } catch (err) {
      alert(err.message || 'Could not load pending dues for this student');
    }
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
        `*NIICT Computer Institute Janghai - Fee Invoice Notice*`,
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
      setDueListRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteInvoice = async (inv) => {
    if (
      !window.confirm(
        `Delete Invoice ${inv.invoiceNumber} (${inv.studentName} • ${formatINR(inv.totalAmount)}) permanently?\nAny linked fee receipts will also be reversed & deleted.`
      )
    ) {
      return;
    }
    try {
      await feeApi.deleteInvoice(inv._id);
      setSelectedInvoiceIds((prev) => prev.filter((id) => id !== inv._id));
      await loadAllData();
      setDueListRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err.message || 'Failed to delete invoice');
    }
  };

  const handleBulkDeleteInvoices = async () => {
    if (selectedInvoiceIds.length === 0) return;
    if (
      !window.confirm(
        `Delete ${selectedInvoiceIds.length} selected invoice(s) permanently?\nAny linked fee receipts will also be reversed & deleted.`
      )
    ) {
      return;
    }
    try {
      await feeApi.bulkDeleteInvoices(selectedInvoiceIds);
      setSelectedInvoiceIds([]);
      await loadAllData();
      setDueListRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err.message || 'Failed to delete selected invoices');
    }
  };

  const handleCancelReceipt = async (rcp) => {
    const reason = window.prompt(
      `Cancel Receipt ${rcp.receiptNumber} (${rcp.studentName} • ${formatINR(rcp.totalAmount)})?\nReason:`,
      'Cancelled by Admin'
    );
    if (reason === null) return;
    try {
      await feeApi.cancelReceipt(rcp._id, reason);
      await loadAllData();
      setDueListRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err.message || 'Failed to cancel receipt');
    }
  };

  const handleDeleteReceipt = async (rcp) => {
    if (
      !window.confirm(
        `Delete Receipt ${rcp.receiptNumber} (${rcp.studentName} • ${formatINR(rcp.totalAmount)}) permanently?\nStudent paid totals and linked invoice balance will be updated automatically.`
      )
    ) {
      return;
    }
    try {
      await feeApi.deleteReceipt(rcp._id);
      setSelectedReceiptIds((prev) => prev.filter((id) => id !== rcp._id));
      await loadAllData();
      setDueListRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err.message || 'Failed to delete receipt');
    }
  };

  const handleBulkDeleteReceipts = async () => {
    if (selectedReceiptIds.length === 0) return;
    if (
      !window.confirm(
        `Delete ${selectedReceiptIds.length} selected receipt(s) permanently?\nAll active student/invoice totals will be rolled back automatically.`
      )
    ) {
      return;
    }
    try {
      await feeApi.bulkDeleteReceipts(selectedReceiptIds);
      setSelectedReceiptIds([]);
      await loadAllData();
      setDueListRefreshKey((k) => k + 1);
    } catch (err) {
      alert(err.message || 'Failed to delete selected receipts');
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
        certificateFee: plan.certificateFee || 0,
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
        certificateFee: 0,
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
      <Container maxWidth="xl" sx={{ pt: 1.5 }}>
        {enrollSuccessMsg && (
          <Alert
            severity="success"
            onClose={() => setEnrollSuccessMsg('')}
            sx={{ mb: 2, borderRadius: '12px', fontWeight: 600 }}
          >
            {enrollSuccessMsg}
          </Alert>
        )}

        {error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={loadAllData} sx={{ fontWeight: 700, textTransform: 'none' }}>
                Retry
              </Button>
            }
            sx={{ mb: 2, borderRadius: '12px' }}
          >
            {error}
          </Alert>
        )}

        {/* FOUR SCREENSHOT KPI CARDS IN ONE ROW (BILLED / COLLECTED / OUTSTANDING / OVERDUE) */}
        {activeSection !== 'dues' && activeSection !== 'ledger' && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              md: 'repeat(4, minmax(185px, 230px))'
            },
            justifyContent: { xs: 'stretch', md: 'space-between' },
            gap: { xs: 1.5, md: 2.5 },
            mb: 2
          }}
        >
          {/* Billed */}
          <Card
            elevation={0}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: '2px solid #064E3B',
              outline: '1.5px solid rgba(255,255,255,0.38)',
              outlineOffset: '-5px',
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              boxShadow: '0 6px 14px -4px rgba(5, 150, 105, 0.35)'
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography
                  variant="h5"
                  component="div"
                  sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}
                >
                  {formatINR(kpis.billedTotal)}
                </Typography>
                <Chip
                  size="small"
                  label={`${kpis.liveCount} live`}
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
                Billed
              </Typography>
              <Typography variant="caption" component="div" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3, mt: 0.25 }}>
                Every live invoice, whatever its state.
              </Typography>
            </CardContent>
          </Card>

          {/* Collected */}
          <Card
            elevation={0}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: '2px solid #1E3A8A',
              outline: '1.5px solid rgba(255,255,255,0.38)',
              outlineOffset: '-5px',
              background: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)',
              boxShadow: '0 6px 14px -4px rgba(37, 99, 235, 0.35)'
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography
                  variant="h5"
                  component="div"
                  sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}
                >
                  {formatINR(kpis.collectedTotal)}
                </Typography>
                <Chip
                  size="small"
                  label={`${kpis.collectedPercent}% of billed`}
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
                Collected
              </Typography>
              <Box display="flex" alignItems="center" gap={1} mt={0.4}>
                <Box sx={{ width: 46, flexShrink: 0 }}>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, kpis.collectedPercent)}
                    sx={{
                      height: 5,
                      borderRadius: 4,
                      backgroundColor: 'rgba(255,255,255,0.28)',
                      '& .MuiLinearProgress-bar': { backgroundColor: '#34D399', borderRadius: 4 }
                    }}
                  />
                </Box>
                <Typography variant="caption" component="span" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3 }}>
                  Received against invoices.
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* Outstanding */}
          <Card
            elevation={0}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: '2px solid #78350F',
              outline: '1.5px solid rgba(255,255,255,0.38)',
              outlineOffset: '-5px',
              background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
              boxShadow: '0 6px 14px -4px rgba(217, 119, 6, 0.35)'
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography
                  variant="h5"
                  component="div"
                  sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}
                >
                  {formatINR(kpis.outstandingTotal)}
                </Typography>
                <Chip
                  size="small"
                  label={`${kpis.outstandingPercent}% of billed`}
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
                Outstanding
              </Typography>
              <Typography variant="caption" component="div" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3, mt: 0.25 }}>
                Still to come in, due or not due.
              </Typography>
            </CardContent>
          </Card>

          {/* Overdue (Clickable filter) */}
          <Card
            elevation={0}
            onClick={() => {
              setActiveSection('invoices');
              setInvStatusFilter((prev) => (prev === 'overdue' ? 'All' : 'overdue'));
              setInvPage(1);
            }}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: invStatusFilter === 'overdue' ? '2.5px solid #0F172A' : '2px solid #7F1D1D',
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
                  {formatINR(kpis.overdueTotal)}
                </Typography>
                <Chip
                  size="small"
                  label={`${kpis.overdueCount} invoice${kpis.overdueCount === 1 ? '' : 's'}`}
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
                Overdue
              </Typography>
              <Typography variant="caption" component="div" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem', lineHeight: 1.3, mt: 0.25 }}>
                Past due date. Click to see list.
              </Typography>
            </CardContent>
          </Card>
        </Box>
        )}

        {/* PRIMARY NEW VIEW: STUDENT-WISE MONTHLY DUE LIST (PREVIOUS + CURRENT) */}
        {activeSection === 'dues' && (
          <MonthlyDueList
            refreshSignal={dueListRefreshKey}
            onCollectCombined={(row, mLabel) => handleOpenCombinedCollect(row, mLabel)}
            onOpenLedger={(stuId) => {
              setLedgerStudentId(stuId);
              setLedgerModalOpen(true);
            }}
            onDataChanged={() => loadAllData()}
          />
        )}

        {/* FEE LEDGER QUICK COLLECTION VIEW */}
        {activeSection === 'ledger' && (
          <FeeLedgerQuickView
            students={students}
            coursePlans={coursePlans}
            catalogCourses={catalogCourses}
            recentReceipts={receipts}
            onPaymentSuccess={async ({ studentFee, receipt }) => {
              await loadAllData();
              setDueListRefreshKey((k) => k + 1);
              if (receipt) {
                setActiveReceipt(receipt);
                setActiveReceiptStudent(studentFee);
                setInitialPairedReceipt(null);
                setReceiptModalOpen(true);
              }
            }}
            onViewReceipt={(rcp, stu) => handleViewReceipt(rcp, stu)}
            onEditReceipt={(rcp) => {
              setEditReceiptTarget(rcp);
              setReceiptFormPreselectStudent(null);
              setReceiptFormOpen(true);
            }}
            onCancelReceipt={handleCancelReceipt}
            onDeleteReceipt={handleDeleteReceipt}
            onOpenFullHistory={(stuId) => {
              setLedgerStudentId(stuId);
              setLedgerModalOpen(true);
            }}
          />
        )}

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
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteOutlineIcon />}
                    onClick={handleBulkDeleteInvoices}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#fff' }}
                  >
                    Delete Selected ({selectedInvoiceIds.length})
                  </Button>
                  <Button
                    size="small"
                    onClick={() => setSelectedInvoiceIds([])}
                    sx={{ color: '#475569', textTransform: 'none', fontWeight: 700 }}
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

        {/* SECONDARY VIEW 2: NEW STUDENT ADMISSION & DIRECTORY */}
        {activeSection === 'students' && (
          <Box display="flex" flexDirection="column" gap={2}>
            <StudentBirthdayBanner studentLists={[students, unlinkedAdmissions]} showUpcomingIfEmpty />
            {pendingEnquiries.length > 0 && (
              <Paper elevation={0} sx={{ p: 2, borderRadius: '14px', border: '1.5px solid #93C5FD', backgroundColor: '#EFF6FF' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.2} flexWrap="wrap" gap={1}>
                  <Typography variant="subtitle2" fontWeight={800} color="#1E3A8A">
                    Walk-in Enquiries Ready for Admission ({pendingEnquiries.length})
                  </Typography>
                  <Typography variant="caption" color="#1E40AF" fontWeight={600}>
                    Click Admit Student to auto-fill Name, Mobile, Address &amp; Course into Admission Form
                  </Typography>
                </Box>
                <Box display="flex" flexWrap="wrap" gap={1.2}>
                  {pendingEnquiries.slice(0, 8).map((enq) => (
                    <Paper
                      key={enq._id}
                      elevation={0}
                      sx={{
                        px: 1.5,
                        py: 1,
                        borderRadius: '10px',
                        border: '1px solid #BFDBFE',
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5
                      }}
                    >
                      <Box>
                        <Typography variant="body2" fontWeight={800} color="#0F172A">
                          {enq.name} &bull; <span style={{ color: '#2563EB' }}>{enq.phone}</span>
                        </Typography>
                        <Typography variant="caption" color="#64748B" display="block">
                          {enq.courseName}{enq.address ? ` • ${enq.address}` : ''}
                        </Typography>
                      </Box>
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => {
                          setEditStudent(null);
                          setPrefillAdmission(null);
                          setPrefillEnquiry(enq);
                          setEnrollModalOpen(true);
                        }}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 700,
                          borderRadius: '8px',
                          backgroundColor: '#059669',
                          '&:hover': { backgroundColor: '#047857' }
                        }}
                      >
                        Admit Student
                      </Button>
                    </Paper>
                  ))}
                </Box>
              </Paper>
            )}

            <Paper elevation={0} sx={{ borderRadius: '16px', border: '1.5px solid #CBD5E1', overflow: 'hidden', backgroundColor: '#FFFFFF', boxShadow: '0 4px 18px -4px rgba(15, 23, 42, 0.06)' }}>
              <Box p={2} borderBottom="1.5px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
                <Typography variant="subtitle1" fontWeight={800}>New Student Admission &amp; Directory ({filteredStudents.length})</Typography>
                <Box display="flex" gap={1.2} flexWrap="wrap" alignItems="center">
                  <TextField
                    size="small"
                    placeholder="Search roll no, name, father..."
                    value={studentSearch}
                    onChange={(e) => { setStudentSearch(e.target.value); setStudentPage(1); }}
                    sx={{ minWidth: 250, ...adminTheme.inputSx }}
                  />
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => {
                      setEditStudent(null);
                      setPrefillAdmission(null);
                      setPrefillEnquiry(null);
                      setEnrollModalOpen(true);
                    }}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 800,
                      borderRadius: '9px',
                      backgroundColor: '#059669',
                      '&:hover': { backgroundColor: '#047857' }
                    }}
                  >
                    + New Student Admission
                  </Button>
                </Box>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                    <TableRow>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Roll No</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Student &amp; Father</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Course &amp; Batch</TableCell>
                      <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Total Fees</TableCell>
                      <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Received Fees</TableCell>
                      <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Pending Fees</TableCell>
                      <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedStudents.map((s) => {
                      const resolvedTotalFees = resolveCourseTotalFee(s, catalogCourses, coursePlans);
                      const netTotalFees = Math.max(0, resolvedTotalFees - (Number(s.totalDiscount) || 0));
                      const receivedFees = Number(s.totalPaid) || 0;
                      const pendingFees = Math.max(0, netTotalFees - receivedFees);
                      return (
                      <TableRow key={s._id} hover>
                        <TableCell>
                          <Chip size="small" label={s.rollNumber} sx={{ fontWeight: 800, backgroundColor: '#EFF6FF', color: '#1D4ED8' }} />
                          <Chip
                            size="small"
                            label={(s.billingStatus || 'active').toUpperCase()}
                            sx={{
                              ml: 0.6,
                              height: 19,
                              fontSize: '0.64rem',
                              fontWeight: 800,
                              backgroundColor: (s.billingStatus || 'active') === 'active' ? '#DCFCE7' : '#F1F5F9',
                              color: (s.billingStatus || 'active') === 'active' ? '#15803D' : '#475569'
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={1.3}>
                            <Box
                              sx={{
                                width: 38,
                                height: 38,
                                borderRadius: '10px',
                                border: '1.5px solid #CBD5E1',
                                bgcolor: '#EFF6FF',
                                color: '#1D4ED8',
                                fontWeight: 800,
                                fontSize: '0.85rem',
                                overflow: 'hidden',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              {s.photo ? (
                                <img
                                  src={s.photo}
                                  alt={s.studentName}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              ) : (
                                (s.studentName || 'S').charAt(0).toUpperCase()
                              )}
                            </Box>
                            <Box>
                              <Box display="flex" alignItems="center" gap={0.7} flexWrap="wrap">
                                <Typography variant="body2" fontWeight={700}>{s.studentName}</Typography>
                                {isBirthdayToday(s.dateOfBirth) && (
                                  <Chip
                                    size="small"
                                    clickable
                                    icon={<CakeIcon sx={{ fontSize: 13, color: '#E11D48 !important' }} />}
                                    label="Birthday!"
                                    onClick={() => {
                                      const rec = normalizeBirthdayRecord(s);
                                      if (rec) window.open(buildBirthdayWhatsAppUrl(rec), '_blank', 'noopener,noreferrer');
                                    }}
                                    sx={{
                                      height: 20,
                                      fontSize: '0.66rem',
                                      fontWeight: 800,
                                      bgcolor: '#FFF1F2',
                                      color: '#BE123C',
                                      border: '1px solid #FDA4AF'
                                    }}
                                  />
                                )}
                              </Box>
                              <Typography variant="caption" color="#64748B">S/O {s.fatherName || 'N/A'} &bull; {s.phone}</Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700} color="#0F172A">{getShortCourseName(s)}</Typography>
                          <Typography variant="caption" color="#64748B">{s.batchTiming || 'Regular'}</Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                          {formatINR(netTotalFees)}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#059669', whiteSpace: 'nowrap' }}>
                          {formatINR(receivedFees)}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: pendingFees > 0 ? '#DC2626' : '#64748B', whiteSpace: 'nowrap' }}>
                          {formatINR(pendingFees)}
                        </TableCell>
                        <TableCell align="right">
                          <Box display="flex" gap={1} justifyContent="flex-end">
                            {(s.liveInvoiceDue || 0) > 0 && (
                              <Button
                                size="small"
                                variant="contained"
                                startIcon={<PaymentsIcon />}
                                onClick={() => handleOpenCombinedCollect(s)}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#059669', '&:hover': { backgroundColor: '#047857' } }}
                              >
                                Collect Due
                              </Button>
                            )}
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
                      );
                    })}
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
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => {
                      setEditReceiptTarget(null);
                      setReceiptFormPreselectStudent(null);
                      setReceiptFormOpen(true);
                    }}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      borderRadius: '8px',
                      backgroundColor: '#059669',
                      '&:hover': { backgroundColor: '#047857' }
                    }}
                  >
                    + Add Receipt
                  </Button>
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
                      <Button size="small" variant="outlined" color="error" startIcon={<DeleteOutlineIcon />} onClick={handleBulkDeleteReceipts} sx={{ textTransform: 'none', fontWeight: 700, backgroundColor: '#fff' }}>
                        Delete Selected ({selectedObjs.length})
                      </Button>
                      <Button size="small" onClick={() => setSelectedReceiptIds([])} sx={{ color: '#475569', textTransform: 'none', fontWeight: 700 }}>
                        Clear
                      </Button>
                    </Box>
                  </Box>
                );
              })()}
            </Box>

            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table
                size="small"
                sx={{
                  '& .MuiTableCell-root:not(.MuiTableCell-paddingCheckbox)': {
                    py: 0.85,
                    px: 1.25,
                    fontSize: '0.8rem'
                  }
                }}
              >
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
                    <TableCell sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>Receipt No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>Date</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Student</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Fee Particulars &amp; Month</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>Amount &amp; Mode</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>Collected By</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>Actions</TableCell>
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
                      <TableCell sx={{ fontWeight: 800, color: '#1D4ED8', whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                        <Box display="flex" alignItems="center" gap={0.6}>
                          <span>{r.receiptNumber}</span>
                          {r.status === 'cancelled' && (
                            <Chip size="small" label="VOID" sx={{ height: 17, fontSize: '0.6rem', fontWeight: 800, bgcolor: '#FEE2E2', color: '#DC2626' }} />
                          )}
                        </Box>
                        {r.invoiceNumber && (
                          <Typography variant="caption" color="#64748B" display="block" sx={{ fontSize: '0.67rem', lineHeight: 1.2 }}>
                            {r.invoiceNumber}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.78rem', color: '#334155' }}>
                        {formatDueShort(r.paymentDate || r.createdAt)} {new Date(r.paymentDate || r.createdAt).getFullYear()}
                      </TableCell>
                      <TableCell sx={{ maxWidth: 190 }}>
                        <Typography variant="body2" fontWeight={700} noWrap sx={{ fontSize: '0.82rem', lineHeight: 1.25 }}>
                          {r.studentName}
                        </Typography>
                        <Typography variant="caption" color="#64748B" noWrap display="block" sx={{ fontSize: '0.7rem' }}>
                          {r.rollNumber}
                          {r.courseName ? ` • ${r.courseName.split('(')[0].trim()}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 260 }}>
                        <Box display="flex" flexWrap="wrap" gap={0.4}>
                          {(r.items || []).map((it, i) => (
                            <Chip
                              key={i}
                              size="small"
                              label={`${it.label} (${formatINR(it.amount)})`}
                              sx={{
                                height: 'auto',
                                fontSize: '0.69rem',
                                '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25, px: 0.9, lineHeight: 1.25 }
                              }}
                            />
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Typography fontWeight={800} color={r.status === 'cancelled' ? '#94A3B8' : '#059669'} sx={{ fontSize: '0.85rem', lineHeight: 1.2 }}>
                          {formatINR(r.totalAmount)}
                        </Typography>
                        <Typography variant="caption" color="#64748B" sx={{ fontSize: '0.7rem' }}>{r.paymentMode}</Typography>
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Chip
                          size="small"
                          label={r.collectedBy || 'Admin Office'}
                          sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8' }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Box display="flex" justifyContent="flex-end" alignItems="center" gap={0.4}>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<ReceiptLongIcon sx={{ fontSize: 15 }} />}
                            onClick={() => handleViewReceipt(r)}
                            sx={{
                              textTransform: 'none',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              py: 0.45,
                              px: 1.1,
                              borderRadius: '8px',
                              backgroundColor: '#2563EB',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            Receipt
                          </Button>
                          <Tooltip title="Edit Receipt">
                            <IconButton
                              size="small"
                              onClick={() => {
                                setEditReceiptTarget(r);
                                setReceiptFormPreselectStudent(null);
                                setReceiptFormOpen(true);
                              }}
                              sx={{ color: '#1D4ED8' }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {r.status === 'active' && (
                            <Tooltip title="Cancel / Void Receipt">
                              <IconButton size="small" onClick={() => handleCancelReceipt(r)} sx={{ color: '#D97706' }}>
                                <CancelIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Delete Receipt Permanently">
                            <IconButton size="small" color="error" onClick={() => handleDeleteReceipt(r)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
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
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Exam Fee</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Certificate</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Monthly Fee</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Total Fees</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {coursePlans.map((p) => {
                    const totalFee =
                      (Number(p.admissionFee) || 0) +
                      (Number(p.bookFee) || 0) +
                      (Number(p.certificateFee) || 0) +
                      (Number(p.monthlyFee) || 0) * Math.max(1, Number(p.durationMonths) || 1);
                    return (
                    <TableRow key={p._id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{p.courseName}</Typography>
                        <Typography variant="caption" color="#64748B">{p.shortCode}</Typography>
                      </TableCell>
                      <TableCell align="right">{p.durationMonths} Mo</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{formatINR(p.admissionFee)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{formatINR(p.bookFee)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{formatINR(p.certificateFee || 0)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1D4ED8' }}>{formatINR(p.monthlyFee)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: '#059669' }}>{formatINR(totalFee)}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => handleOpenCoursePlanModal(p)}><EditIcon fontSize="small" /></IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDeleteCoursePlan(p)}><DeleteOutlineIcon fontSize="small" /></IconButton>
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {/* SECONDARY VIEW 5: COLLECTOR & COURSE REPORTS */}
        {activeSection === 'reports' && (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 3 }}>
            <Box>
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
            </Box>

            <Box>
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
            </Box>
          </Box>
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
            sx={{ color: '#D97706' }}
          >
            <ListItemIcon><CancelIcon fontSize="small" sx={{ color: '#D97706' }} /></ListItemIcon>
            <ListItemText primary="Cancel / Void Invoice" primaryTypographyProps={{ fontWeight: 700, fontSize: '0.86rem' }} />
          </MenuItem>
        )}

        {menuInvoice && (
          <MenuItem
            onClick={() => {
              const target = menuInvoice;
              setMenuAnchorEl(null);
              setMenuInvoice(null);
              handleDeleteInvoice(target);
            }}
            sx={{ color: '#DC2626' }}
          >
            <ListItemIcon><DeleteOutlineIcon fontSize="small" color="error" /></ListItemIcon>
            <ListItemText primary="Delete Invoice Permanently" primaryTypographyProps={{ fontWeight: 700, fontSize: '0.86rem' }} />
          </MenuItem>
        )}
      </Menu>

      {/* MODALS */}
      <NewInvoiceModal
        open={newInvoiceModalOpen}
        onClose={() => setNewInvoiceModalOpen(false)}
        coursePlans={coursePlans}
        students={students}
        pendingEnquiries={pendingEnquiries}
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
          setDueListRefreshKey((k) => k + 1);
        }}
      />

      <CollectInvoicePaymentModal
        open={collectInvModalOpen}
        onClose={() => setCollectInvModalOpen(false)}
        invoice={collectInvTarget}
        onSuccess={async ({ studentFee, receipt }) => {
          await loadAllData();
          setDueListRefreshKey((k) => k + 1);
          if (receipt) {
            setActiveReceipt(receipt);
            setActiveReceiptStudent(studentFee);
            setInitialPairedReceipt(null);
            setReceiptModalOpen(true);
          }
        }}
      />

      <CollectCombinedDueModal
        open={combinedModalOpen}
        onClose={() => setCombinedModalOpen(false)}
        studentDueRow={combinedTargetRow}
        targetMonth={combinedTargetMonth}
        onSuccess={async ({ studentFee, receipt }) => {
          await loadAllData();
          setDueListRefreshKey((k) => k + 1);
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
        onClose={() => {
          setEnrollModalOpen(false);
          setPrefillEnquiry(null);
        }}
        coursePlans={coursePlans}
        catalogCourses={catalogCourses}
        editStudent={editStudent}
        prefillAdmission={prefillAdmission}
        prefillEnquiry={prefillEnquiry}
        pendingEnquiries={pendingEnquiries}
        onSuccess={async ({ studentFee, receipt, examCandidate, mode }) => {
          await loadAllData();
          if (mode === 'create' && studentFee) {
            const examPass = examCandidate?.password || studentFee.rollNumber;
            setEnrollSuccessMsg(
              `Student Added! Reg/Roll No: ${studentFee.rollNumber} • Exam ID: ${examCandidate?.loginId || studentFee.rollNumber} • DOB Password: ${examPass} (Allow permission in Online Exam Panel before exam)`
            );
          }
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
        onSuccess={async ({ studentFee, receipt, examCandidate, mode }) => {
          await loadAllData();
          if (mode === 'create' && studentFee) {
            const examPass = examCandidate?.password || studentFee.rollNumber;
            setEnrollSuccessMsg(
              `Student Added! Reg/Roll No: ${studentFee.rollNumber} • Exam ID: ${examCandidate?.loginId || studentFee.rollNumber} • DOB Password: ${examPass} (Allow permission in Online Exam Panel before exam)`
            );
          }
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
        onCollectCombined={(s) => {
          setLedgerModalOpen(false);
          handleOpenCombinedCollect(s);
        }}
        onEditStudent={(s) => {
          setLedgerModalOpen(false);
          setEditStudent(s);
          setPrefillAdmission(null);
          setEnrollModalOpen(true);
        }}
        onDeleteStudent={async (s) => {
          await handleDeleteStudent(s);
          setLedgerModalOpen(false);
        }}
        onEditReceipt={(rcp) => {
          setEditReceiptTarget(rcp);
          setReceiptFormPreselectStudent(null);
          setReceiptFormOpen(true);
        }}
        onViewReceipt={(rcp, s) => handleViewReceipt(rcp, s)}
        onLedgerUpdated={loadAllData}
      />

      <ReceiptFormModal
        open={receiptFormOpen}
        onClose={() => {
          setReceiptFormOpen(false);
          setEditReceiptTarget(null);
          setReceiptFormPreselectStudent(null);
        }}
        students={students}
        editReceipt={editReceiptTarget}
        preselectStudent={receiptFormPreselectStudent}
        onSuccess={async ({ receipt, studentFee }) => {
          await loadAllData();
          setDueListRefreshKey((k) => k + 1);
          if (!editReceiptTarget && receipt) {
            setActiveReceipt(receipt);
            setActiveReceiptStudent(studentFee || null);
            setInitialPairedReceipt(null);
            setReceiptModalOpen(true);
          }
        }}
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
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(12, minmax(0, 1fr))' }, gap: 2 }}>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 8' } }}>
              <TextField fullWidth size="small" label="Course Name *" required value={planForm.courseName} onChange={(e) => setPlanForm({ ...planForm, courseName: e.target.value })} sx={adminTheme.inputSx} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField fullWidth size="small" label="Short Code" value={planForm.shortCode} onChange={(e) => setPlanForm({ ...planForm, shortCode: e.target.value })} sx={adminTheme.inputSx} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField fullWidth size="small" type="number" label="Duration (Mo)" required inputProps={{ min: 1 }} value={planForm.durationMonths} onChange={(e) => setPlanForm({ ...planForm, durationMonths: e.target.value })} sx={adminTheme.inputSx} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField fullWidth size="small" type="number" label="Admission (₹)" required inputProps={{ min: 0 }} value={planForm.admissionFee} onChange={(e) => setPlanForm({ ...planForm, admissionFee: e.target.value })} sx={adminTheme.inputSx} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField fullWidth size="small" type="number" label="Exam Fee (₹)" required inputProps={{ min: 0 }} value={planForm.bookFee} onChange={(e) => setPlanForm({ ...planForm, bookFee: e.target.value })} sx={adminTheme.inputSx} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
              <TextField fullWidth size="small" type="number" label="Certificate Charge (₹)" inputProps={{ min: 0 }} value={planForm.certificateFee} onChange={(e) => setPlanForm({ ...planForm, certificateFee: e.target.value })} sx={adminTheme.inputSx} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
              <TextField fullWidth size="small" type="number" label="Monthly Tuition (₹)" required inputProps={{ min: 0 }} value={planForm.monthlyFee} onChange={(e) => setPlanForm({ ...planForm, monthlyFee: e.target.value })} sx={adminTheme.inputSx} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 12' } }}>
              {(() => {
                const dur = Math.max(1, Number(planForm.durationMonths) || 1);
                const adm = Math.max(0, Number(planForm.admissionFee) || 0);
                const exam = Math.max(0, Number(planForm.bookFee) || 0);
                const cert = Math.max(0, Number(planForm.certificateFee) || 0);
                const mon = Math.max(0, Number(planForm.monthlyFee) || 0);
                const grandTotal = adm + exam + cert + mon * dur;
                return (
                  <Box
                    sx={{
                      p: 1.4,
                      borderRadius: '12px',
                      bgcolor: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1
                    }}
                  >
                    <Typography variant="caption" fontWeight={700} color="#1E3A8A">
                      Adm {formatINR(adm)} + Exam {formatINR(exam)} + Cert {formatINR(cert)} + Monthly ({formatINR(mon)} &times; {dur} Mo)
                    </Typography>
                    <Chip
                      size="small"
                      label={`Total Course Fees: ${formatINR(grandTotal)}`}
                      sx={{ fontWeight: 800, bgcolor: '#059669', color: '#FFFFFF' }}
                    />
                  </Box>
                );
              })()}
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 12' } }}>
              <FormControlLabel
                control={<Switch checked={planForm.isActive} onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })} />}
                label="Course Active"
              />
            </Box>
          </Box>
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
