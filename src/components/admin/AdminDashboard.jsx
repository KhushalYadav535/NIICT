import { useState, useEffect, useMemo, useCallback } from 'react';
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
  TextField,
  InputAdornment,
  Avatar,
  IconButton,
  LinearProgress,
  Tooltip as MuiTooltip,
  Pagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert
} from '@mui/material';
import { useNavigate } from 'react-router-dom';

import SchoolIcon from '@mui/icons-material/School';
import StoreIcon from '@mui/icons-material/Store';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LaunchIcon from '@mui/icons-material/Launch';
import PrintIcon from '@mui/icons-material/Print';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ReplayIcon from '@mui/icons-material/Replay';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import PaymentsIcon from '@mui/icons-material/Payments';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CakeIcon from '@mui/icons-material/Cake';
import PendingActionsIcon from '@mui/icons-material/PendingActions';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid
} from 'recharts';

import adminTheme from './adminTheme';
import { feeApi, API_BASE_URL } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';
import { openAdmissionFormPrintWindow } from '../../utils/admissionFormGenerator';
import { isBirthdayToday, buildBirthdayWhatsAppUrl, normalizeBirthdayRecord } from '../../utils/studentBirthdayUtils';
import StudentBirthdayBanner from './StudentBirthdayBanner';
import FeeStudentEnrollModal from './FeeStudentEnrollModal';

const PIE_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#64748B'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const AdminDashboard = () => {
  const [admissions, setAdmissions] = useState([]);
  const [feeStudents, setFeeStudents] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [coursePlans, setCoursePlans] = useState([]);
  const [feeSummary, setFeeSummary] = useState({
    totalStudents: 0,
    paidStudents: 0,
    pendingStudents: 0,
    totalReceipts: 0,
    totalExpected: 0,
    totalCollected: 0,
    totalBalance: 0,
    admissionCollected: 0,
    bookCollected: 0,
    monthlyCollected: 0,
    todayCollection: 0,
    monthCollection: 0
  });
  const [invoiceKpis, setInvoiceKpis] = useState({
    outstandingTotal: 0,
    overdueTotal: 0,
    overdueCount: 0
  });

  const [refreshing, setRefreshing] = useState(false);
  const [directoryTab, setDirectoryTab] = useState('enrolled'); // 'enrolled' | 'online'
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const rowsPerPage = 7;

  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [editEnrolledStudent, setEditEnrolledStudent] = useState(null);

  const [admissionDialogOpen, setAdmissionDialogOpen] = useState(false);
  const [editAdmissionTarget, setEditAdmissionTarget] = useState(null);
  const [admissionForm, setAdmissionForm] = useState({
    name: '',
    fathersName: '',
    mothersName: '',
    phone: '',
    email: '',
    course: '',
    dateOfBirth: '',
    address: '',
    education: '',
    status: 'Pending'
  });
  const [savingAdmission, setSavingAdmission] = useState(false);
  const [admissionFormError, setAdmissionFormError] = useState('');

  const [extraStats, setExtraStats] = useState({
    competitions: 0,
    franchises: 0,
    pendingFranchises: 0,
    approvedFranchises: 0,
    franchiseLoginsToday: 0,
    courses: 0
  });

  const navigate = useNavigate();

  const fetchDashboardData = useCallback(async () => {
    try {
      const [
        admRes,
        coursesRes,
        compRes,
        franRes,
        feeSumResp,
        feeStuResp,
        invResp,
        rcpResp,
        enqResp,
        plansResp
      ] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/api/admissions`),
        fetch(`${API_BASE_URL}/api/courses`),
        fetch(`${API_BASE_URL}/api/competition-applications`),
        fetch(`${API_BASE_URL}/api/franchise`),
        feeApi.getSummary(),
        feeApi.getStudents(),
        feeApi.getInvoices(),
        feeApi.getReceipts(),
        feeApi.getEnquiries(),
        feeApi.getCourses()
      ]);

      if (admRes.status === 'fulfilled' && admRes.value.ok) {
        const d = await admRes.value.json();
        setAdmissions(Array.isArray(d) ? d : []);
      }
      if (feeSumResp.status === 'fulfilled' && feeSumResp.value) {
        setFeeSummary((prev) => ({ ...prev, ...feeSumResp.value }));
      }
      if (feeStuResp.status === 'fulfilled' && Array.isArray(feeStuResp.value)) {
        setFeeStudents(feeStuResp.value);
      }
      if (invResp.status === 'fulfilled' && invResp.value?.kpis) {
        setInvoiceKpis(invResp.value.kpis);
      }
      if (rcpResp.status === 'fulfilled' && Array.isArray(rcpResp.value)) {
        setReceipts(rcpResp.value);
      }
      if (enqResp.status === 'fulfilled' && Array.isArray(enqResp.value)) {
        setEnquiries(enqResp.value);
      }
      if (plansResp.status === 'fulfilled' && Array.isArray(plansResp.value)) {
        setCoursePlans(plansResp.value);
      }

      const counts = {};
      if (coursesRes.status === 'fulfilled' && coursesRes.value.ok) {
        const d = await coursesRes.value.json();
        counts.courses = Array.isArray(d) ? d.length : (d.courses?.length || 0);
      }
      if (compRes.status === 'fulfilled' && compRes.value.ok) {
        const d = await compRes.value.json();
        counts.competitions = Array.isArray(d) ? d.length : (d.applications?.length || 0);
      }
      if (franRes.status === 'fulfilled' && franRes.value.ok) {
        const d = await franRes.value.json();
        const list = Array.isArray(d) ? d : [];
        counts.franchises = list.length;
        counts.pendingFranchises = list.filter((f) => f.status === 'pending').length;
        counts.approvedFranchises = list.filter((f) => f.status === 'approved').length;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        counts.franchiseLoginsToday = list.filter(
          (f) => f.lastLoginAt && new Date(f.lastLoginAt) >= todayStart
        ).length;
      }
      setExtraStats((prev) => ({ ...prev, ...counts }));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admissions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setAdmissions((prev) => prev.map((a) => (a._id === id ? { ...a, status: newStatus } : a)));
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleDeleteAdmission = async (id) => {
    if (!window.confirm('Are you sure you want to permanently remove this admission record?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admissions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setAdmissions((prev) => prev.filter((a) => a._id !== id));
      } else {
        alert('Failed to delete admission');
      }
    } catch (error) {
      console.error('Error deleting admission:', error);
    }
  };

  const handleDeleteEnrolledStudent = async (student) => {
    if (!window.confirm(`Delete fee student ${student.studentName} (${student.rollNumber}) permanently?`)) return;
    try {
      await feeApi.deleteStudent(student._id);
      await fetchDashboardData();
    } catch (err) {
      alert(err.message || 'Failed to delete student');
    }
  };

  const openAdmissionDialog = (adm = null) => {
    setAdmissionFormError('');
    if (adm) {
      setEditAdmissionTarget(adm);
      const dob = adm.dateOfBirth ? new Date(adm.dateOfBirth) : null;
      setAdmissionForm({
        name: adm.name || '',
        fathersName: adm.fathersName || '',
        mothersName: adm.mothersName || '',
        phone: adm.phone || '',
        email: adm.email || '',
        course: adm.course || '',
        dateOfBirth: dob && !isNaN(dob.getTime()) ? dob.toISOString().split('T')[0] : '',
        address: adm.address || '',
        education: adm.education || '',
        status: (adm.status || 'pending').toLowerCase()
      });
    } else {
      setEditAdmissionTarget(null);
      setAdmissionForm({
        name: '',
        fathersName: '',
        mothersName: '',
        phone: '',
        email: '',
        course: coursePlans[0]?.courseName || '',
        dateOfBirth: '',
        address: '',
        education: '10th / 12th',
        status: 'pending'
      });
    }
    setAdmissionDialogOpen(true);
  };

  const handleSaveOnlineAdmission = async (e) => {
    e.preventDefault();
    setAdmissionFormError('');
    setSavingAdmission(true);
    try {
      const isEdit = Boolean(editAdmissionTarget);
      const url = isEdit
        ? `${API_BASE_URL}/api/admissions/${editAdmissionTarget._id}`
        : `${API_BASE_URL}/api/admissions`;
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(admissionForm)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to save admission');
      setAdmissionDialogOpen(false);
      await fetchDashboardData();
    } catch (err) {
      setAdmissionFormError(err.message || 'Failed to save admission');
    } finally {
      setSavingAdmission(false);
    }
  };

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
    []
  );

  const pendingEnquiries = useMemo(
    () => enquiries.filter((e) => e.status === 'pending'),
    [enquiries]
  );

  const pendingOnlineCount = useMemo(
    () => admissions.filter((a) => (a.status || 'pending').toLowerCase() === 'pending').length,
    [admissions]
  );

  const totalPendingDueDisplay =
    invoiceKpis.outstandingTotal > 0 ? invoiceKpis.outstandingTotal : feeSummary.totalBalance;

  const totalStudentsCount = feeSummary.totalStudents || feeStudents.length;
  const paidRatio =
    totalStudentsCount > 0 ? Math.round((feeSummary.paidStudents / totalStudentsCount) * 100) : 0;

  const collectionRate =
    feeSummary.totalExpected > 0
      ? Math.min(100, Math.round((feeSummary.totalCollected / feeSummary.totalExpected) * 100))
      : feeSummary.totalCollected > 0
        ? 100
        : 0;

  // Always show crisp rolling 6-month chart even when some months have ₹0
  const monthChartData = useMemo(() => {
    const now = new Date();
    const bucketMap = new Map();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
      bucketMap.set(key, {
        month: MONTH_NAMES[d.getMonth()],
        fullMonth: key,
        collection: 0,
        enrollments: 0
      });
    }

    receipts
      .filter((r) => r.status !== 'cancelled')
      .forEach((r) => {
        const dt = new Date(r.paymentDate || r.createdAt);
        if (isNaN(dt)) return;
        const key = `${MONTH_NAMES[dt.getMonth()]} ${dt.getFullYear()}`;
        if (bucketMap.has(key)) {
          bucketMap.get(key).collection += Number(r.totalAmount) || 0;
        }
      });

    [...feeStudents, ...admissions].forEach((s) => {
      const dt = new Date(s.admissionDate || s.dateOfAdmission || s.createdAt);
      if (isNaN(dt)) return;
      const key = `${MONTH_NAMES[dt.getMonth()]} ${dt.getFullYear()}`;
      if (bucketMap.has(key)) {
        bucketMap.get(key).enrollments += 1;
      }
    });

    return Array.from(bucketMap.values());
  }, [receipts, feeStudents, admissions]);

  const courseChartData = useMemo(() => {
    const counts = {};
    const source = feeStudents.length > 0 ? feeStudents : admissions;
    source.forEach((s) => {
      const raw = s.shortCode || s.courseName || s.course || 'General';
      const label = raw.split('(')[0].trim();
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [feeStudents, admissions]);

  const feeHeadsBreakdown = useMemo(() => {
    const adm = Number(feeSummary.admissionCollected) || 0;
    const bk = Number(feeSummary.bookCollected) || 0;
    const mon = Number(feeSummary.monthlyCollected) || 0;
    const maxVal = Math.max(adm, bk, mon, 1);
    return [
      { label: 'Monthly Tuition Fees', value: mon, pct: Math.round((mon / maxVal) * 100), color: '#2563EB' },
      { label: 'Admission Fees', value: adm, pct: Math.round((adm / maxVal) * 100), color: '#059669' },
      { label: 'Book / Study Kit Fees', value: bk, pct: Math.round((bk / maxVal) * 100), color: '#D97706' }
    ];
  }, [feeSummary]);

  const filteredEnrolled = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return feeStudents.filter((s) => {
      if (!q) return true;
      return (
        (s.studentName || '').toLowerCase().includes(q) ||
        (s.rollNumber || '').toLowerCase().includes(q) ||
        (s.courseName || '').toLowerCase().includes(q) ||
        (s.phone || '').includes(q)
      );
    });
  }, [feeStudents, searchTerm]);

  const filteredAdmissions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return admissions.filter((a) => {
      const matchQ =
        !q ||
        (a.name || '').toLowerCase().includes(q) ||
        (a.course || '').toLowerCase().includes(q) ||
        (a.phone || '').includes(q);
      const matchSt = statusFilter === 'All' || (a.status || 'pending').toLowerCase() === statusFilter.toLowerCase();
      return matchQ && matchSt;
    });
  }, [admissions, searchTerm, statusFilter]);

  const activeList = directoryTab === 'enrolled' ? filteredEnrolled : filteredAdmissions;
  const totalPages = Math.max(1, Math.ceil(activeList.length / rowsPerPage));
  const paginatedRows = useMemo(() => {
    const start = (page - 1) * rowsPerPage;
    return activeList.slice(start, start + rowsPerPage);
  }, [activeList, page]);

  const recentReceipts = useMemo(() => receipts.slice(0, 5), [receipts]);

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#F1F5F9', pt: 2.5, pb: 7 }}>
      <Container maxWidth="xl">
        {/* 1. TODAY'S BIRTHDAY & PARTY TRACKER */}
        <StudentBirthdayBanner studentLists={[admissions, feeStudents]} showUpcomingIfEmpty />

        {/* 2. PENDING FRANCHISE APPROVAL ALERT */}
        {extraStats.pendingFranchises > 0 && (
          <Paper
            elevation={0}
            sx={{
              mb: 2.2,
              px: 2.4,
              py: 1.3,
              borderRadius: '14px',
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1.5
            }}
          >
            <Box display="flex" alignItems="center" gap={1.2}>
              <StoreIcon sx={{ color: '#D97706', fontSize: 20 }} />
              <Typography variant="body2" color="#92400E" fontWeight={600}>
                <strong>{extraStats.pendingFranchises}</strong> franchise application{extraStats.pendingFranchises > 1 ? 's' : ''} awaiting approval ({extraStats.franchiseLoginsToday} center login{extraStats.franchiseLoginsToday === 1 ? '' : 's'} today).
              </Typography>
            </Box>
            <Button
              size="small"
              variant="contained"
              onClick={() => navigate('/admin/franchise')}
              sx={{ backgroundColor: '#D97706', textTransform: 'none', fontWeight: 700, borderRadius: '9px', '&:hover': { backgroundColor: '#B45309' } }}
            >
              Review Centers
            </Button>
          </Paper>
        )}

        {/* 3. SLIM EXECUTIVE TOP BAR */}
        <Paper
          elevation={0}
          sx={{
            px: { xs: 2, md: 3 },
            py: 2,
            mb: 2.5,
            borderRadius: '16px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E2E8F0',
            boxShadow: '0 4px 16px -6px rgba(15, 23, 42, 0.06)',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'flex-start', md: 'center' },
            justifyContent: 'space-between',
            gap: 2
          }}
        >
          <Box>
            <Box display="flex" alignItems="center" gap={1.2} flexWrap="wrap">
              <Typography variant="h6" fontWeight={800} color="#0F172A" sx={{ letterSpacing: '-0.01em' }}>
                NIICT Overview — Welcome, Ramesh Sir
              </Typography>
              <Chip
                size="small"
                label="Live"
                icon={<Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#10B981', ml: 0.7 }} />}
                sx={{ height: 22, fontSize: '0.7rem', fontWeight: 800, bgcolor: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}
              />
            </Box>
            <Typography variant="caption" color="#64748B" fontWeight={500} sx={{ display: 'block', mt: 0.3 }}>
              {todayFormatted} &bull; Janghai, Prayagraj &bull; Session 2026–2027 &bull; Today&rsquo;s Collection:{' '}
              <strong style={{ color: '#059669' }}>{formatINR(feeSummary.todayCollection)}</strong>
            </Typography>
          </Box>

          <Box display="flex" alignItems="center" gap={1.1} flexWrap="wrap">
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon className={refreshing ? 'animate-spin' : ''} />}
              onClick={handleRefresh}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px', borderColor: '#CBD5E1', color: '#334155' }}
            >
              Refresh
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<PaymentsIcon />}
              onClick={() => navigate('/admin/fees?view=ledger')}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px', borderColor: '#A7F3D0', color: '#047857', bgcolor: '#ECFDF5', '&:hover': { bgcolor: '#D1FAE5', borderColor: '#059669' } }}
            >
              Collect Fee
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={<PersonAddIcon />}
              onClick={() => navigate('/admin/fees?view=students')}
              sx={{
                textTransform: 'none',
                fontWeight: 800,
                borderRadius: '10px',
                px: 2,
                background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
              }}
            >
              + New Student
            </Button>
            <MuiTooltip title="Open Public Website">
              <IconButton
                size="small"
                onClick={() => window.open('/', '_blank')}
                sx={{ border: '1px solid #CBD5E1', borderRadius: '10px', color: '#475569' }}
              >
                <LaunchIcon fontSize="small" />
              </IconButton>
            </MuiTooltip>
          </Box>
        </Paper>

        {/* 4. FOUR CLEAN EXECUTIVE KPI CARDS */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
            gap: 2.2,
            mb: 2.5
          }}
        >
          {/* Card 1: Students */}
          <Card
            elevation={0}
            onClick={() => navigate('/admin/fees?view=students')}
            sx={{
              p: 2.4,
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
              color: '#FFFFFF',
              cursor: 'pointer',
              boxShadow: '0 10px 26px -8px rgba(37, 99, 235, 0.35)',
              transition: 'transform 0.16s ease',
              '&:hover': { transform: 'translateY(-3px)' }
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Typography variant="caption" sx={{ color: '#BFDBFE', fontWeight: 700, letterSpacing: '0.06em' }}>
                  ENROLLED STUDENTS
                </Typography>
                <Typography variant="h4" fontWeight={900} color="#FFFFFF" sx={{ mt: 0.4 }}>
                  {totalStudentsCount}
                </Typography>
              </Box>
              <Box sx={{ p: 1.1, borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.16)' }}>
                <SchoolIcon sx={{ color: '#FFFFFF' }} />
              </Box>
            </Box>
            <Box mt={2}>
              <Box display="flex" justifyContent="space-between" mb={0.6}>
                <Typography variant="caption" sx={{ color: '#DBEAFE' }}>
                  {admissions.length} Online Forms &bull; {extraStats.courses} Courses
                </Typography>
                <Typography variant="caption" fontWeight={800} color="#A7F3D0">
                  {paidRatio}% Settled
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={paidRatio}
                sx={{ height: 5, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.2)', '& .MuiLinearProgress-bar': { bgcolor: '#34D399' } }}
              />
            </Box>
          </Card>

          {/* Card 2: Total Collected */}
          <Card
            elevation={0}
            onClick={() => navigate('/admin/fees?view=receipts')}
            sx={{
              p: 2.4,
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #065F46 0%, #059669 100%)',
              color: '#FFFFFF',
              cursor: 'pointer',
              boxShadow: '0 10px 26px -8px rgba(5, 150, 105, 0.35)',
              transition: 'transform 0.16s ease',
              '&:hover': { transform: 'translateY(-3px)' }
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Typography variant="caption" sx={{ color: '#A7F3D0', fontWeight: 700, letterSpacing: '0.06em' }}>
                  TOTAL FEE COLLECTED
                </Typography>
                <Typography variant="h4" fontWeight={900} color="#FFFFFF" sx={{ mt: 0.4 }}>
                  {formatINR(feeSummary.totalCollected)}
                </Typography>
              </Box>
              <Box sx={{ p: 1.1, borderRadius: '12px', bgcolor: 'rgba(255,255,255,0.16)' }}>
                <AccountBalanceWalletIcon sx={{ color: '#FFFFFF' }} />
              </Box>
            </Box>
            <Box mt={2}>
              <Box display="flex" justifyContent="space-between" mb={0.6}>
                <Typography variant="caption" sx={{ color: '#D1FAE5' }}>
                  Month: {formatINR(feeSummary.monthCollection)} &bull; {feeSummary.totalReceipts} Receipts
                </Typography>
                <Typography variant="caption" fontWeight={800} color="#FDE68A">
                  {collectionRate}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={collectionRate}
                sx={{ height: 5, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.2)', '& .MuiLinearProgress-bar': { bgcolor: '#FDE68A' } }}
              />
            </Box>
          </Card>

          {/* Card 3: Pending Dues */}
          <Card
            elevation={0}
            onClick={() => navigate('/admin/fees?view=dues')}
            sx={{
              p: 2.4,
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E2E8F0',
              cursor: 'pointer',
              boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.08)',
              transition: 'transform 0.16s ease',
              '&:hover': { transform: 'translateY(-3px)', borderColor: '#FCA5A5' }
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Typography variant="caption" color="#64748B" fontWeight={800} sx={{ letterSpacing: '0.06em' }}>
                  PENDING FEE DUES
                </Typography>
                <Typography variant="h4" fontWeight={900} sx={{ color: totalPendingDueDisplay > 0 ? '#DC2626' : '#059669', mt: 0.4 }}>
                  {formatINR(totalPendingDueDisplay)}
                </Typography>
              </Box>
              <Box sx={{ p: 1.1, borderRadius: '12px', bgcolor: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626' }}>
                <PendingActionsIcon />
              </Box>
            </Box>
            <Box display="flex" alignItems="center" justifyContent="space-between" mt={2.4} pt={1.2} sx={{ borderTop: '1px dashed #E2E8F0' }}>
              <Chip
                size="small"
                label={invoiceKpis.overdueCount > 0 ? `${invoiceKpis.overdueCount} Overdue` : `${feeSummary.pendingStudents} With Dues`}
                sx={{ height: 22, fontSize: '0.7rem', fontWeight: 800, bgcolor: '#FEE2E2', color: '#B91C1C' }}
              />
              <Typography variant="caption" color="#DC2626" fontWeight={700} display="flex" alignItems="center" gap={0.4}>
                Due List <ArrowForwardIcon sx={{ fontSize: 13 }} />
              </Typography>
            </Box>
          </Card>

          {/* Card 4: Walk-in Enquiries & Network */}
          <Card
            elevation={0}
            onClick={() => navigate('/admin/enquiries')}
            sx={{
              p: 2.4,
              borderRadius: '16px',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E2E8F0',
              cursor: 'pointer',
              boxShadow: '0 6px 20px -6px rgba(15, 23, 42, 0.08)',
              transition: 'transform 0.16s ease',
              '&:hover': { transform: 'translateY(-3px)', borderColor: '#C4B5FD' }
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Typography variant="caption" color="#64748B" fontWeight={800} sx={{ letterSpacing: '0.06em' }}>
                  WALK-IN ENQUIRIES
                </Typography>
                <Typography variant="h4" fontWeight={900} color="#7C3AED" sx={{ mt: 0.4 }}>
                  {pendingEnquiries.length} Open
                </Typography>
              </Box>
              <Box sx={{ p: 1.1, borderRadius: '12px', bgcolor: '#F5F3FF', border: '1px solid #DDD6FE', color: '#7C3AED' }}>
                <HowToRegIcon />
              </Box>
            </Box>
            <Box display="flex" alignItems="center" justifyContent="space-between" mt={2.4} pt={1.2} sx={{ borderTop: '1px dashed #E2E8F0' }}>
              <Typography variant="caption" color="#64748B" fontWeight={600}>
                {extraStats.approvedFranchises} Centers &bull; {extraStats.competitions} GK Exam
              </Typography>
              <Typography variant="caption" color="#7C3AED" fontWeight={700} display="flex" alignItems="center" gap={0.4}>
                Open <ArrowForwardIcon sx={{ fontSize: 13 }} />
              </Typography>
            </Box>
          </Card>
        </Box>

        {/* 5. ANALYTICS ROW: COLLECTION TREND + FEE & COURSE MIX */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '7fr 5fr' },
            gap: 2.4,
            mb: 2.5
          }}
        >
          {/* Left: 6-Month Rolling Fee Collection Chart */}
          <Paper
            elevation={0}
            sx={{
              p: 2.6,
              borderRadius: '18px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 18px -4px rgba(15, 23, 42, 0.05)',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 350
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1}>
              <Box>
                <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                  6-Month Fee Collection Overview
                </Typography>
                <Typography variant="caption" color="#64748B">
                  Monthly fee revenue &amp; student enrollment trend
                </Typography>
              </Box>
              <Box display="flex" gap={0.8}>
                <Chip
                  icon={<TrendingUpIcon sx={{ fontSize: 15 }} />}
                  label={`Today: ${formatINR(feeSummary.todayCollection)}`}
                  size="small"
                  sx={{ backgroundColor: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', fontWeight: 800, fontSize: '0.72rem' }}
                />
                <Chip
                  label={`Month: ${formatINR(feeSummary.monthCollection)}`}
                  size="small"
                  sx={{ backgroundColor: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', fontWeight: 800, fontSize: '0.72rem' }}
                />
              </Box>
            </Box>

            <Box flex={1} minHeight={260}>
              <ResponsiveContainer width="100%" height={270}>
                <AreaChart data={monthChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="collectionGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#94A3B8" tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val, name) => (name === 'collection' ? [formatINR(val), 'Fee Collected'] : [val, 'Enrollments'])}
                    contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', boxShadow: '0 10px 25px -4px rgba(0,0,0,0.08)', fontWeight: 700 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="collection"
                    stroke="#2563EB"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#collectionGrad)"
                    dot={{ r: 4, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: '#1D4ED8' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </Paper>

          {/* Right: Collection Split + Course Mix */}
          <Box display="flex" flexDirection="column" gap={2.2}>
            <Paper
              elevation={0}
              sx={{
                p: 2.3,
                borderRadius: '18px',
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                boxShadow: '0 4px 18px -4px rgba(15, 23, 42, 0.05)'
              }}
            >
              <Typography variant="subtitle2" fontWeight={800} color="#0F172A" mb={1.5}>
                Revenue Breakdown by Fee Head
              </Typography>
              <Box display="flex" flexDirection="column" gap={1.4}>
                {feeHeadsBreakdown.map((item) => (
                  <Box key={item.label}>
                    <Box display="flex" justifyContent="space-between" mb={0.5}>
                      <Typography variant="caption" fontWeight={700} color="#334155">
                        {item.label}
                      </Typography>
                      <Typography variant="caption" fontWeight={800} color="#0F172A">
                        {formatINR(item.value)}
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={item.value > 0 ? Math.max(8, item.pct) : 0}
                      sx={{
                        height: 7,
                        borderRadius: 4,
                        backgroundColor: '#F1F5F9',
                        '& .MuiLinearProgress-bar': { backgroundColor: item.color, borderRadius: 4 }
                      }}
                    />
                  </Box>
                ))}
              </Box>
            </Paper>

            <Paper
              elevation={0}
              sx={{
                p: 2.3,
                flex: 1,
                borderRadius: '18px',
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                boxShadow: '0 4px 18px -4px rgba(15, 23, 42, 0.05)',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                  Course Distribution
                </Typography>
                <Typography variant="caption" color="#64748B" fontWeight={700}>
                  {coursePlans.length} Active Plans
                </Typography>
              </Box>
              {courseChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={175}>
                  <PieChart>
                    <Pie
                      data={courseChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={42}
                      outerRadius={64}
                      paddingAngle={4}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {courseChartData.map((entry, index) => (
                        <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 600 }} />
                    <Tooltip contentStyle={{ borderRadius: '10px', fontSize: '0.8rem', fontWeight: 700 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Box display="flex" flexWrap="wrap" gap={0.8} mt={1.2}>
                  {coursePlans.slice(0, 6).map((plan, idx) => (
                    <Chip
                      key={plan._id}
                      size="small"
                      label={`${plan.shortCode || plan.courseName} • ${formatINR(plan.monthlyFee)}/mo`}
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.73rem',
                        bgcolor: '#F8FAFC',
                        border: `1px solid ${PIE_COLORS[idx % PIE_COLORS.length]}45`,
                        color: '#1E293B'
                      }}
                    />
                  ))}
                  {coursePlans.length === 0 && (
                    <Typography variant="caption" color="#94A3B8">No course data available yet.</Typography>
                  )}
                </Box>
              )}
            </Paper>
          </Box>
        </Box>

        {/* 6. LIVE OPERATIONAL FEEDS: RECENT RECEIPTS + WALK-IN ENQUIRIES */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
            gap: 2.4,
            mb: 2.5
          }}
        >
          {/* Left Feed: Recent Receipts */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: '18px',
              border: '1px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              overflow: 'hidden',
              boxShadow: '0 4px 18px -4px rgba(15, 23, 42, 0.05)'
            }}
          >
            <Box px={2.4} py={1.6} borderBottom="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center">
              <Box display="flex" alignItems="center" gap={1}>
                <ReceiptLongIcon sx={{ color: '#059669', fontSize: 20 }} />
                <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                  Recent Fee Receipts
                </Typography>
              </Box>
              <Button size="small" onClick={() => navigate('/admin/fees?view=receipts')} endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />} sx={{ textTransform: 'none', fontWeight: 700 }}>
                View All
              </Button>
            </Box>
            {recentReceipts.length === 0 ? (
              <Box p={3.5} textAlign="center" color="#94A3B8">
                <Typography variant="body2" fontWeight={600}>No receipts collected yet.</Typography>
              </Box>
            ) : (
              <Box divide-y="true">
                {recentReceipts.map((r, i) => (
                  <Box
                    key={r._id}
                    sx={{
                      px: 2.4,
                      py: 1.3,
                      borderTop: i > 0 ? '1px solid #F1F5F9' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1.5,
                      '&:hover': { bgcolor: '#F8FAFC' }
                    }}
                  >
                    <Box minWidth={0}>
                      <Typography variant="body2" fontWeight={700} color="#0F172A" noWrap>
                        {r.studentName}
                        <Chip size="small" label={r.receiptNumber} sx={{ ml: 0.8, height: 18, fontSize: '0.65rem', fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8' }} />
                      </Typography>
                      <Typography variant="caption" color="#64748B" noWrap display="block">
                        {r.paymentMode || 'Cash'} &bull; By {r.collectedBy || 'Admin Office'} &bull;{' '}
                        {new Date(r.paymentDate || r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </Typography>
                    </Box>
                    <Typography variant="subtitle2" fontWeight={800} color="#059669" sx={{ whiteSpace: 'nowrap' }}>
                      +{formatINR(r.totalAmount)}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>

          {/* Right Feed: Pending Walk-in Enquiries */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: '18px',
              border: '1px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              overflow: 'hidden',
              boxShadow: '0 4px 18px -4px rgba(15, 23, 42, 0.05)'
            }}
          >
            <Box px={2.4} py={1.6} borderBottom="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center">
              <Box display="flex" alignItems="center" gap={1}>
                <HowToRegIcon sx={{ color: '#7C3AED', fontSize: 20 }} />
                <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                  Pending Walk-in Enquiries ({pendingEnquiries.length})
                </Typography>
              </Box>
              <Button size="small" onClick={() => navigate('/admin/enquiries')} endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />} sx={{ textTransform: 'none', fontWeight: 700 }}>
                Manage
              </Button>
            </Box>
            {pendingEnquiries.length === 0 ? (
              <Box p={3.5} textAlign="center" color="#94A3B8">
                <Typography variant="body2" fontWeight={600}>No pending enquiries right now.</Typography>
              </Box>
            ) : (
              <Box>
                {pendingEnquiries.slice(0, 5).map((enq, i) => (
                  <Box
                    key={enq._id}
                    sx={{
                      px: 2.4,
                      py: 1.3,
                      borderTop: i > 0 ? '1px solid #F1F5F9' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1.5,
                      '&:hover': { bgcolor: '#F8FAFC' }
                    }}
                  >
                    <Box minWidth={0}>
                      <Typography variant="body2" fontWeight={700} color="#0F172A" noWrap>
                        {enq.name} &bull; <span style={{ color: '#2563EB' }}>{enq.phone}</span>
                      </Typography>
                      <Typography variant="caption" color="#64748B" noWrap display="block">
                        {enq.courseName}{enq.address ? ` • ${enq.address}` : ''}
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => navigate('/admin/fees?view=students')}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', flexShrink: 0 }}
                    >
                      Admit
                    </Button>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Box>

        {/* 7. TABBED DIRECTORY: ENROLLED STUDENTS | ONLINE ADMISSIONS */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: '18px',
            overflow: 'hidden',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            boxShadow: '0 4px 20px -4px rgba(15, 23, 42, 0.05)'
          }}
        >
          <Box
            sx={{
              p: 2.2,
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: { xs: 'flex-start', md: 'center' },
              justifyContent: 'space-between',
              gap: 1.8
            }}
          >
            <Box display="flex" alignItems="center" gap={0.6} flexWrap="wrap" sx={{ bgcolor: '#F1F5F9', p: 0.5, borderRadius: '12px' }}>
              <Button
                size="small"
                onClick={() => { setDirectoryTab('enrolled'); setPage(1); }}
                sx={{
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: '9px',
                  px: 2,
                  bgcolor: directoryTab === 'enrolled' ? '#FFFFFF' : 'transparent',
                  color: directoryTab === 'enrolled' ? '#0F2B6B' : '#64748B',
                  boxShadow: directoryTab === 'enrolled' ? '0 2px 6px rgba(15,23,42,0.08)' : 'none'
                }}
              >
                Enrolled Students ({feeStudents.length})
              </Button>
              <Button
                size="small"
                onClick={() => { setDirectoryTab('online'); setPage(1); }}
                sx={{
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: '9px',
                  px: 2,
                  bgcolor: directoryTab === 'online' ? '#FFFFFF' : 'transparent',
                  color: directoryTab === 'online' ? '#0F2B6B' : '#64748B',
                  boxShadow: directoryTab === 'online' ? '0 2px 6px rgba(15,23,42,0.08)' : 'none'
                }}
              >
                Online Admissions ({admissions.length})
                {pendingOnlineCount > 0 && (
                  <Chip size="small" label={pendingOnlineCount} sx={{ ml: 0.8, height: 18, fontSize: '0.66rem', fontWeight: 800, bgcolor: '#FEF3C7', color: '#B45309' }} />
                )}
              </Button>
            </Box>

            <Box display="flex" alignItems="center" gap={1.2} flexWrap="wrap" sx={{ width: { xs: '100%', md: 'auto' } }}>
              <TextField
                size="small"
                placeholder="Search student, roll no, course, mobile..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#64748B', fontSize: 19 }} />
                    </InputAdornment>
                  )
                }}
                sx={{ minWidth: { xs: '100%', sm: 260 }, ...adminTheme.inputSx }}
              />

              {directoryTab === 'online' && (
                <>
                  <Box display="flex" gap={0.5} sx={{ backgroundColor: '#F1F5F9', p: 0.5, borderRadius: '11px' }}>
                    {['All', 'Approved', 'Pending'].map((st) => (
                      <Button
                        key={st}
                        size="small"
                        onClick={() => { setStatusFilter(st); setPage(1); }}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 700,
                          fontSize: '0.76rem',
                          px: 1.5,
                          borderRadius: '8px',
                          bgcolor: statusFilter === st ? '#FFFFFF' : 'transparent',
                          color: statusFilter === st ? '#0F172A' : '#64748B'
                        }}
                      >
                        {st}
                      </Button>
                    ))}
                  </Box>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<PersonAddIcon />}
                    onClick={() => openAdmissionDialog(null)}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px', backgroundColor: '#059669', '&:hover': { backgroundColor: '#047857' } }}
                  >
                    + Add Online Form
                  </Button>
                </>
              )}
            </Box>
          </Box>

          <TableContainer sx={{ overflowX: 'auto' }}>
            {directoryTab === 'enrolled' ? (
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                  <TableRow>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Roll No</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Student Details</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Course &amp; Batch</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Paid</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Pending Due</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Quick Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedRows.map((s) => (
                    <TableRow key={s._id} hover>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        <Chip size="small" label={s.rollNumber} sx={{ fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8' }} />
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1.2}>
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              borderRadius: '9px',
                              border: '1.5px solid #CBD5E1',
                              bgcolor: '#EFF6FF',
                              color: '#1D4ED8',
                              fontWeight: 800,
                              fontSize: '0.8rem',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            {s.photo ? (
                              <img src={s.photo} alt={s.studentName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              (s.studentName || 'S').charAt(0).toUpperCase()
                            )}
                          </Box>
                          <Box>
                            <Box display="flex" alignItems="center" gap={0.6}>
                              <Typography variant="body2" fontWeight={700} color="#0F172A">{s.studentName}</Typography>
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
                                  sx={{ height: 19, fontSize: '0.65rem', fontWeight: 800, bgcolor: '#FFF1F2', color: '#BE123C', border: '1px solid #FDA4AF' }}
                                />
                              )}
                            </Box>
                            <Typography variant="caption" color="#64748B">
                              S/O {s.fatherName || 'N/A'} &bull; {s.phone}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{s.shortCode || s.courseName}</Typography>
                        <Typography variant="caption" color="#64748B">{s.batchTiming || 'Regular'}</Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: '#059669', whiteSpace: 'nowrap' }}>
                        {formatINR(s.totalPaid || 0)}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: (s.liveInvoiceDue || 0) > 0 ? '#DC2626' : '#64748B', whiteSpace: 'nowrap' }}>
                        {formatINR(s.liveInvoiceDue || 0)}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Box display="flex" gap={0.6} justifyContent="flex-end" alignItems="center">
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<PrintIcon sx={{ fontSize: 14 }} />}
                            onClick={() => openAdmissionFormPrintWindow(s)}
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                          >
                            A4 Form
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => navigate('/admin/fees?view=ledger')}
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}
                          >
                            Collect Fee
                          </Button>
                          <MuiTooltip title="Edit Student">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => {
                                setEditEnrolledStudent(s);
                                setEnrollModalOpen(true);
                              }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </MuiTooltip>
                          <MuiTooltip title="Delete Student Permanently">
                            <IconButton size="small" color="error" onClick={() => handleDeleteEnrolledStudent(s)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </MuiTooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                  <TableRow>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Candidate</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Course</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Date</TableCell>
                    <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                    <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedRows.map((admission) => (
                    <TableRow key={admission._id} hover>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1.4}>
                          <Avatar sx={{ width: 34, height: 34, bgcolor: '#2563EB', fontSize: '0.82rem', fontWeight: 700 }}>
                            {(admission.name || 'S').charAt(0).toUpperCase()}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight={700} color="#0F172A">{admission.name}</Typography>
                            <Typography variant="caption" color="#64748B">{admission.phone || 'No phone'}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip label={admission.course || 'General'} size="small" sx={{ bgcolor: '#EFF6FF', color: '#2563EB', fontWeight: 700 }} />
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.82rem', color: '#475569' }}>
                        {new Date(admission.dateOfAdmission || admission.applicationDate || admission.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={(admission.status || 'pending').replace(/^\w/, (c) => c.toUpperCase())}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: (admission.status || '').toLowerCase() === 'approved' ? '#ECFDF5' : '#FFFBEB',
                            color: (admission.status || '').toLowerCase() === 'approved' ? '#059669' : '#D97706'
                          }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Box display="flex" gap={0.8} justifyContent="flex-end">
                          <Button size="small" variant="outlined" onClick={() => navigate(`/admin/fees?admissionId=${admission._id}`)} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', color: '#059669', borderColor: '#A7F3D0' }}>
                            Fees
                          </Button>
                          <Button size="small" variant="outlined" onClick={() => navigate(`/admin/print/${admission._id}`)} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}>
                            Print
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() =>
                              handleStatusUpdate(
                                admission._id,
                                (admission.status || 'pending').toLowerCase() === 'pending' ? 'approved' : 'pending'
                              )
                            }
                            startIcon={(admission.status || 'pending').toLowerCase() === 'pending' ? <CheckCircleOutlineIcon sx={{ fontSize: 15 }} /> : <ReplayIcon sx={{ fontSize: 15 }} />}
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', color: (admission.status || 'pending').toLowerCase() === 'pending' ? '#059669' : '#D97706' }}
                          >
                            {(admission.status || 'pending').toLowerCase() === 'pending' ? 'Approve' : 'Revert'}
                          </Button>
                          <MuiTooltip title="Edit Admission">
                            <IconButton size="small" color="primary" onClick={() => openAdmissionDialog(admission)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </MuiTooltip>
                          <MuiTooltip title="Delete Record">
                            <IconButton size="small" color="error" onClick={() => handleDeleteAdmission(admission._id)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </MuiTooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TableContainer>

          {paginatedRows.length === 0 && (
            <Box textAlign="center" py={6}>
              <Typography variant="body1" color="#64748B" fontWeight={700}>
                {directoryTab === 'enrolled' ? 'No enrolled fee students yet' : 'No online admissions found'}
              </Typography>
              <Typography variant="caption" color="#94A3B8">
                {directoryTab === 'enrolled'
                  ? 'Click + New Student above to enroll your first student.'
                  : 'Try clearing search or changing status filter.'}
              </Typography>
            </Box>
          )}

          <Box sx={{ p: 2, borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
            <Typography variant="caption" color="#64748B" fontWeight={600}>
              Showing {paginatedRows.length} of {activeList.length} records &bull; Page {page} of {totalPages}
            </Typography>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(e, val) => setPage(val)}
              color="primary"
              shape="rounded"
              size="small"
            />
          </Box>
        </Paper>
      </Container>

      <FeeStudentEnrollModal
        open={enrollModalOpen}
        onClose={() => {
          setEnrollModalOpen(false);
          setEditEnrolledStudent(null);
        }}
        coursePlans={coursePlans}
        editStudent={editEnrolledStudent}
        onSuccess={async () => {
          await fetchDashboardData();
        }}
      />

      <Dialog
        open={admissionDialogOpen}
        onClose={() => setAdmissionDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '18px', overflow: 'hidden' } }}
      >
        <DialogTitle
          sx={{
            background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            py: 1.6,
            px: 2.5
          }}
        >
          <Typography variant="subtitle1" fontWeight={800}>
            {editAdmissionTarget ? 'Edit Online Admission Form' : 'Add Online Admission Form'}
          </Typography>
          <IconButton size="small" onClick={() => setAdmissionDialogOpen(false)} sx={{ color: '#FFFFFF' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <form onSubmit={handleSaveOnlineAdmission}>
          <DialogContent sx={{ p: 2.5, backgroundColor: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {admissionFormError && <Alert severity="error">{admissionFormError}</Alert>}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.3 }}>
              <TextField
                size="small"
                required
                label="Student Name *"
                value={admissionForm.name}
                onChange={(e) => setAdmissionForm((p) => ({ ...p, name: e.target.value }))}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
              <TextField
                size="small"
                required
                label="Mobile Number *"
                value={admissionForm.phone}
                onChange={(e) => setAdmissionForm((p) => ({ ...p, phone: e.target.value }))}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
              <TextField
                size="small"
                required
                label="Father's Name *"
                value={admissionForm.fathersName}
                onChange={(e) => setAdmissionForm((p) => ({ ...p, fathersName: e.target.value }))}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
              <TextField
                size="small"
                required
                label="Mother's Name *"
                value={admissionForm.mothersName}
                onChange={(e) => setAdmissionForm((p) => ({ ...p, mothersName: e.target.value }))}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
              <TextField
                size="small"
                required
                label="Course *"
                value={admissionForm.course}
                onChange={(e) => setAdmissionForm((p) => ({ ...p, course: e.target.value }))}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
              <TextField
                size="small"
                required
                type="date"
                label="Date of Birth *"
                InputLabelProps={{ shrink: true }}
                value={admissionForm.dateOfBirth}
                onChange={(e) => setAdmissionForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
              <TextField
                size="small"
                required
                label="Qualification / Education *"
                value={admissionForm.education}
                onChange={(e) => setAdmissionForm((p) => ({ ...p, education: e.target.value }))}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
              <FormControl size="small" sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}>
                <InputLabel>Status</InputLabel>
                <Select
                  label="Status"
                  value={admissionForm.status}
                  onChange={(e) => setAdmissionForm((p) => ({ ...p, status: e.target.value }))}
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="approved">Approved</MenuItem>
                  <MenuItem value="rejected">Rejected</MenuItem>
                </Select>
              </FormControl>
            </Box>
            <TextField
              size="small"
              fullWidth
              label="Email (Optional)"
              value={admissionForm.email}
              onChange={(e) => setAdmissionForm((p) => ({ ...p, email: e.target.value }))}
              sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
            />
            <TextField
              size="small"
              fullWidth
              required
              label="Address *"
              value={admissionForm.address}
              onChange={(e) => setAdmissionForm((p) => ({ ...p, address: e.target.value }))}
              sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2, borderTop: '1px solid #E2E8F0', backgroundColor: '#FFFFFF', justifyContent: 'space-between' }}>
            <Button onClick={() => setAdmissionDialogOpen(false)} disabled={savingAdmission} sx={{ textTransform: 'none', fontWeight: 700, color: '#64748B' }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={savingAdmission}
              startIcon={savingAdmission ? <CircularProgress size={16} color="inherit" /> : null}
              sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px', px: 2.5, backgroundColor: '#2563EB' }}
            >
              {savingAdmission ? 'Saving...' : editAdmissionTarget ? 'Save Changes' : 'Save Admission'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default AdminDashboard;
