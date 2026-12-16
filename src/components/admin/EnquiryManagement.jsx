import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  InputAdornment,
  Alert,
  CircularProgress,
  Pagination
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import SaveIcon from '@mui/icons-material/Save';
import RefreshIcon from '@mui/icons-material/Refresh';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';

const STATUS_STYLE = {
  pending: { label: 'Pending', bg: '#FEF3C7', color: '#B45309' },
  admitted: { label: 'Admitted', bg: '#DCFCE7', color: '#15803D' },
  closed: { label: 'Closed', bg: '#F1F5F9', color: '#64748B' }
};

const EnquiryManagement = () => {
  const navigate = useNavigate();
  const [enquiries, setEnquiries] = useState([]);
  const [coursePlans, setCoursePlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Quick Enquiry Form
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    courseName: '',
    fatherName: '',
    followUpDate: '',
    remarks: ''
  });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const rowsPerPage = 12;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [enqRes, plansRes] = await Promise.allSettled([
        feeApi.getEnquiries(),
        feeApi.getCourses()
      ]);
      if (enqRes.status === 'fulfilled') {
        setEnquiries(Array.isArray(enqRes.value) ? enqRes.value : []);
      } else {
        setError(enqRes.reason?.message || 'Failed to load enquiries');
      }
      if (plansRes.status === 'fulfilled') {
        const plans = Array.isArray(plansRes.value) ? plansRes.value : [];
        setCoursePlans(plans);
        setForm((prev) => ({
          ...prev,
          courseName: prev.courseName || plans[0]?.courseName || ''
        }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      phone: '',
      address: '',
      courseName: coursePlans[0]?.courseName || '',
      fatherName: '',
      followUpDate: '',
      remarks: ''
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!form.name.trim() || !form.phone.trim() || !form.courseName.trim()) {
      setError('Student Name, Mobile Number, and Course Interested are required.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await feeApi.updateEnquiry(editingId, form);
        setSuccessMsg(`Updated enquiry for ${form.name.trim()}.`);
      } else {
        await feeApi.createEnquiry(form);
        setSuccessMsg(`Saved walk-in enquiry for ${form.name.trim()}.`);
      }
      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save enquiry');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (enq) => {
    setEditingId(enq._id);
    setForm({
      name: enq.name || '',
      phone: enq.phone || '',
      address: enq.address || '',
      courseName: enq.courseName || '',
      fatherName: enq.fatherName || '',
      followUpDate: enq.followUpDate ? new Date(enq.followUpDate).toISOString().split('T')[0] : '',
      remarks: enq.remarks || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (enq) => {
    if (!window.confirm(`Delete enquiry for ${enq.name} (${enq.phone})?`)) return;
    try {
      await feeApi.deleteEnquiry(enq._id);
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to delete enquiry');
    }
  };

  const handleStatusChange = async (enq, nextStatus) => {
    try {
      await feeApi.updateEnquiry(enq._id, { status: nextStatus });
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleTakeAdmission = (enq) => {
    navigate(`/admin/fees?view=students&enquiryId=${enq._id}`);
  };

  const handleWhatsAppEnquiry = (enq) => {
    const phone10 = (enq.phone || '').replace(/\D/g, '').slice(-10);
    const msg = [
      `Namaste *${enq.name}* ji,`,
      `Thank you for visiting *NIICT Computer Institute Janghai* regarding admission in *${enq.courseName}*.`,
      `For batch timings or admission details, please feel free to reply or visit our office.`,
      `Helpline: +91 81828 38680 • www.niict.in`
    ].join('\n');
    const url = phone10.length === 10
      ? `https://wa.me/91${phone10}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const stats = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    let pending = 0;
    let admitted = 0;
    let today = 0;
    for (const e of enquiries) {
      if (e.status === 'pending') pending += 1;
      if (e.status === 'admitted') admitted += 1;
      const dt = new Date(e.enquiryDate || e.createdAt);
      if (!isNaN(dt.getTime()) && dt >= todayStart) today += 1;
    }
    return { total: enquiries.length, pending, admitted, today };
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (q) {
        const hit =
          (e.name || '').toLowerCase().includes(q) ||
          (e.fatherName || '').toLowerCase().includes(q) ||
          (e.phone || '').toLowerCase().includes(q) ||
          (e.address || '').toLowerCase().includes(q) ||
          (e.courseName || '').toLowerCase().includes(q) ||
          (e.remarks || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [enquiries, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const paginated = useMemo(() => {
    const start = (page - 1) * rowsPerPage;
    return filtered.slice(start, start + rowsPerPage);
  }, [filtered, page]);

  const courseOptions = useMemo(() => {
    const names = new Set(coursePlans.map((c) => c.courseName).filter(Boolean));
    if (form.courseName && !names.has(form.courseName)) names.add(form.courseName);
    return Array.from(names);
  }, [coursePlans, form.courseName]);

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#F8FAFC', pb: 8 }}>
      <Container maxWidth="xl" sx={{ pt: 1.5 }}>
        {/* 4 Equal-Size KPI Cards matching Fee Management */}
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
          <Card
            elevation={0}
            onClick={() => { setStatusFilter('All'); setPage(1); }}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: statusFilter === 'All' ? '2.5px solid #0F172A' : '2px solid #1E3A8A',
              outline: '1.5px solid rgba(255,255,255,0.38)',
              outlineOffset: '-5px',
              background: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)',
              boxShadow: '0 6px 14px -4px rgba(37, 99, 235, 0.35)',
              cursor: 'pointer'
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF' }}>
                  {stats.total}
                </Typography>
                <Chip size="small" label="All records" sx={{ height: 21, fontWeight: 700, fontSize: '0.68rem', bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.45)' }} />
              </Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
                Total Enquiries
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem' }}>
                Walk-in &amp; counseling visitors.
              </Typography>
            </CardContent>
          </Card>

          <Card
            elevation={0}
            onClick={() => { setStatusFilter('pending'); setPage(1); }}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: statusFilter === 'pending' ? '2.5px solid #0F172A' : '2px solid #78350F',
              outline: '1.5px solid rgba(255,255,255,0.38)',
              outlineOffset: '-5px',
              background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
              boxShadow: '0 6px 14px -4px rgba(217, 119, 6, 0.35)',
              cursor: 'pointer'
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF' }}>
                  {stats.pending}
                </Typography>
                <Chip size="small" label="Ready to admit" sx={{ height: 21, fontWeight: 700, fontSize: '0.68rem', bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.45)' }} />
              </Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
                Pending Admission
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem' }}>
                Enquiries awaiting admission.
              </Typography>
            </CardContent>
          </Card>

          <Card
            elevation={0}
            onClick={() => { setStatusFilter('admitted'); setPage(1); }}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: statusFilter === 'admitted' ? '2.5px solid #0F172A' : '2px solid #064E3B',
              outline: '1.5px solid rgba(255,255,255,0.38)',
              outlineOffset: '-5px',
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              boxShadow: '0 6px 14px -4px rgba(5, 150, 105, 0.35)',
              cursor: 'pointer'
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF' }}>
                  {stats.admitted}
                </Typography>
                <Chip size="small" label="Converted" sx={{ height: 21, fontWeight: 700, fontSize: '0.68rem', bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.45)' }} />
              </Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
                Admitted Students
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem' }}>
                Enrolled via New Student.
              </Typography>
            </CardContent>
          </Card>

          <Card
            elevation={0}
            sx={{
              height: '100%',
              borderRadius: '12px',
              border: '2px solid #334155',
              outline: '1.5px solid rgba(255,255,255,0.38)',
              outlineOffset: '-5px',
              background: 'linear-gradient(135deg, #475569 0%, #1E293B 100%)',
              boxShadow: '0 6px 14px -4px rgba(51, 65, 85, 0.35)'
            }}
          >
            <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" sx={{ fontSize: { xs: '1.22rem', lg: '1.42rem' }, fontWeight: 800, color: '#FFFFFF' }}>
                  {stats.today}
                </Typography>
                <Chip size="small" label="Today" sx={{ height: 21, fontWeight: 700, fontSize: '0.68rem', bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', border: '1px solid rgba(255,255,255,0.45)' }} />
              </Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.84rem', color: '#FFFFFF', mt: 0.6 }}>
                Today&apos;s Visitors
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.71rem' }}>
                New walk-ins logged today.
              </Typography>
            </CardContent>
          </Card>
        </Box>

        {error && (
          <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2, borderRadius: '10px' }}>
            {error}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ mb: 2, borderRadius: '10px' }}>
            {successMsg}
          </Alert>
        )}

        {/* Quick Walk-In Enquiry Entry Form */}
        <Paper
          component="form"
          onSubmit={handleSubmit}
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            borderRadius: '14px',
            border: editingId ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
            backgroundColor: '#FFFFFF'
          }}
        >
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5} flexWrap="wrap" gap={1}>
            <Box display="flex" alignItems="center" gap={1}>
              <PersonAddAlt1Icon sx={{ color: '#0F2B6B', fontSize: 20 }} />
              <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                {editingId ? 'Edit Walk-in Enquiry' : 'New Walk-in Enquiry Form'}
              </Typography>
            </Box>
            {editingId && (
              <Button size="small" onClick={resetForm} sx={{ textTransform: 'none', fontWeight: 700 }}>
                Cancel Edit
              </Button>
            )}
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(12, minmax(0, 1fr))' },
              gap: 1.4,
              alignItems: 'center'
            }}
          >
            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 3' } }}>
              <TextField
                fullWidth
                size="small"
                required
                label="Student Name"
                placeholder="e.g. Rahul Verma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 2' } }}>
              <TextField
                fullWidth
                size="small"
                required
                label="Mobile Number"
                placeholder="10-digit mobile"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 3' } }}>
              <TextField
                fullWidth
                size="small"
                label="Address / Home Location"
                placeholder="Village / Mohalla / Town"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 4' } }}>
              <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                <InputLabel>Course Interested</InputLabel>
                <Select
                  value={form.courseName}
                  label="Course Interested"
                  onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                  required
                >
                  {courseOptions.map((c) => (
                    <MenuItem key={c} value={c}>{c}</MenuItem>
                  ))}
                  <MenuItem value="Other / General">Other / General</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 3' } }}>
              <TextField
                fullWidth
                size="small"
                label="Father's Name (Optional)"
                value={form.fatherName}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 2' } }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Follow-up Date"
                InputLabelProps={{ shrink: true }}
                value={form.followUpDate}
                onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 5' } }}>
              <TextField
                fullWidth
                size="small"
                label="Remarks / Counseling Note (Optional)"
                placeholder="e.g. Fee details shared, may join Monday"
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', md: 'span 2' } }}>
              <Button
                fullWidth
                type="submit"
                variant="contained"
                disabled={saving}
                startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                sx={{
                  height: 40,
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: '9px',
                  backgroundColor: '#0F2B6B',
                  '&:hover': { backgroundColor: '#1E3A8A' }
                }}
              >
                {editingId ? 'Update' : 'Save Enquiry'}
              </Button>
            </Box>
          </Box>
        </Paper>

        {/* Enquiries Register Table */}
        <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <Box p={1.6} borderBottom="1px solid #E2E8F0" display="flex" flexWrap="wrap" justifyContent="space-between" alignItems="center" gap={1.5}>
            <Box display="flex" gap={1} flexWrap="wrap" alignItems="center">
              <TextField
                size="small"
                placeholder="Search name, mobile, address, course..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#94A3B8', fontSize: 18 }} />
                    </InputAdornment>
                  )
                }}
                sx={{ minWidth: 250, ...adminTheme.inputSx }}
              />

              {[
                { key: 'All', label: `All (${stats.total})` },
                { key: 'pending', label: `Pending (${stats.pending})` },
                { key: 'admitted', label: `Admitted (${stats.admitted})` },
                { key: 'closed', label: 'Closed' }
              ].map((pill) => {
                const active = statusFilter === pill.key;
                return (
                  <Chip
                    key={pill.key}
                    size="small"
                    label={pill.label}
                    onClick={() => { setStatusFilter(pill.key); setPage(1); }}
                    sx={{
                      fontWeight: 700,
                      cursor: 'pointer',
                      backgroundColor: active ? '#0F2B6B' : '#F1F5F9',
                      color: active ? '#FFFFFF' : '#334155'
                    }}
                  />
                );
              })}
            </Box>

            <Tooltip title="Refresh Enquiries">
              <IconButton size="small" onClick={loadData} sx={{ border: '1px solid #CBD5E1', borderRadius: '8px' }}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {loading ? (
            <Box py={8} display="flex" justifyContent="center" alignItems="center" gap={2}>
              <CircularProgress size={26} />
              <Typography color="#64748B" fontWeight={600}>Loading enquiries...</Typography>
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#0F2B6B' }}>
                    <TableRow>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Student Name</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Mobile</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Address (Home)</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Course &amp; Notes</TableCell>
                      <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                      <TableCell align="right" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginated.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 6, color: '#64748B' }}>
                          No enquiries found. Add a walk-in visitor above!
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginated.map((enq) => {
                        const st = STATUS_STYLE[enq.status] || STATUS_STYLE.pending;
                        return (
                          <TableRow key={enq._id} hover>
                            <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#475569' }}>
                              {new Date(enq.enquiryDate || enq.createdAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </TableCell>

                            <TableCell>
                              <Typography variant="body2" fontWeight={700} color="#0F172A">
                                {enq.name}
                              </Typography>
                              {enq.fatherName && (
                                <Typography variant="caption" color="#64748B">
                                  S/O {enq.fatherName}
                                </Typography>
                              )}
                            </TableCell>

                            <TableCell sx={{ fontWeight: 700, color: '#1E293B', whiteSpace: 'nowrap' }}>
                              {enq.phone}
                            </TableCell>

                            <TableCell sx={{ maxWidth: 220 }}>
                              <Typography variant="body2" color="#334155">
                                {enq.address || '—'}
                              </Typography>
                            </TableCell>

                            <TableCell>
                              <Chip
                                size="small"
                                label={enq.courseName}
                                sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700, bgcolor: '#EFF6FF', color: '#1D4ED8' }}
                              />
                              {enq.remarks && (
                                <Typography variant="caption" color="#64748B" display="block" mt={0.3}>
                                  {enq.remarks}
                                </Typography>
                              )}
                            </TableCell>

                            <TableCell>
                              {enq.status === 'admitted' ? (
                                <Box>
                                  <Chip
                                    size="small"
                                    label="Admitted ✓"
                                    sx={{ height: 22, fontSize: '0.72rem', fontWeight: 800, bgcolor: st.bg, color: st.color }}
                                  />
                                  {enq.admittedRollNumber && (
                                    <Typography variant="caption" color="#059669" fontWeight={700} display="block" mt={0.2}>
                                      {enq.admittedRollNumber}
                                    </Typography>
                                  )}
                                </Box>
                              ) : (
                                <Select
                                  size="small"
                                  variant="standard"
                                  disableUnderline
                                  value={enq.status || 'pending'}
                                  onChange={(e) => handleStatusChange(enq, e.target.value)}
                                  sx={{
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    px: 1,
                                    py: 0.2,
                                    borderRadius: '6px',
                                    backgroundColor: st.bg,
                                    color: st.color
                                  }}
                                >
                                  <MenuItem value="pending" sx={{ fontSize: '0.8rem' }}>Pending</MenuItem>
                                  <MenuItem value="closed" sx={{ fontSize: '0.8rem' }}>Closed</MenuItem>
                                  <MenuItem value="admitted" sx={{ fontSize: '0.8rem' }}>Admitted</MenuItem>
                                </Select>
                              )}
                            </TableCell>

                            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                              <Box display="flex" justifyContent="flex-end" gap={0.7} alignItems="center">
                                {enq.status !== 'admitted' && (
                                  <Button
                                    size="small"
                                    variant="contained"
                                    startIcon={<HowToRegIcon sx={{ fontSize: 15 }} />}
                                    onClick={() => handleTakeAdmission(enq)}
                                    sx={{
                                      textTransform: 'none',
                                      fontWeight: 800,
                                      borderRadius: '8px',
                                      fontSize: '0.74rem',
                                      py: 0.35,
                                      backgroundColor: '#059669',
                                      '&:hover': { backgroundColor: '#047857' }
                                    }}
                                  >
                                    Admission
                                  </Button>
                                )}

                                <Tooltip title="Send WhatsApp Follow-up">
                                  <IconButton
                                    size="small"
                                    onClick={() => handleWhatsAppEnquiry(enq)}
                                    sx={{ color: '#16A34A', border: '1px solid #BBF7D0', borderRadius: '8px' }}
                                  >
                                    <WhatsAppIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>

                                <Tooltip title="Edit Enquiry">
                                  <IconButton
                                    size="small"
                                    onClick={() => handleEdit(enq)}
                                    sx={{ color: '#2563EB', border: '1px solid #BFDBFE', borderRadius: '8px' }}
                                  >
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>

                                <Tooltip title="Delete Enquiry">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() => handleDelete(enq)}
                                    sx={{ border: '1px solid #FECACA', borderRadius: '8px' }}
                                  >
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

              {totalPages > 1 && (
                <Box p={1.8} borderTop="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="#64748B">
                    Page {page} of {totalPages} ({filtered.length} enquiries)
                  </Typography>
                  <Pagination count={totalPages} page={page} onChange={(e, v) => setPage(v)} color="primary" shape="rounded" />
                </Box>
              )}
            </>
          )}
        </Paper>
      </Container>
    </Box>
  );
};

export default EnquiryManagement;
