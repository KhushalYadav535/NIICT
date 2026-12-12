import { useState, useEffect, useMemo } from 'react';
import {
  Container, Typography, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Box, Chip, Grid,
  Card, CardContent, TextField, InputAdornment, Tabs, Tab,
  Dialog, DialogTitle, DialogContent, DialogActions, Divider,
  Alert, Switch, FormControlLabel, MenuItem, IconButton, Tooltip
} from '@mui/material';
import { motion } from 'framer-motion';
import {
  FaStore, FaCheck, FaTimes, FaTrash, FaEye, FaPlus, FaKey,
  FaWallet, FaCopy, FaHistory, FaUsers, FaBan, FaRedo, FaEdit
} from 'react-icons/fa';
import StoreIcon from '@mui/icons-material/Store';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import LoginIcon from '@mui/icons-material/Login';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const adminHeaders = () => ({
  'Content-Type': 'application/json',
  'x-admin-token': localStorage.getItem('adminToken') || ''
});

const statusStyle = (status) => {
  switch (status) {
    case 'approved':
      return { bg: '#ECFDF5', color: '#059669', border: '#A7F3D0', label: 'Approved' };
    case 'rejected':
      return { bg: '#FEF2F2', color: '#DC2626', border: '#FECACA', label: 'Rejected' };
    case 'suspended':
      return { bg: '#FFF7ED', color: '#EA580C', border: '#FED7AA', label: 'Suspended' };
    default:
      return { bg: '#FFFBEB', color: '#D97706', border: '#FDE68A', label: 'Pending' };
  }
};

const emptyCreateForm = {
  instituteName: '',
  ownerName: '',
  dob: '',
  pan: '',
  gst: '',
  contact1: '',
  contact2: '',
  whatsapp: '',
  email: '',
  ownerAddress: '',
  instituteAddress: '',
  pinCode: '',
  district: '',
  state: '',
  totalComputers: '10',
  centerAreaSqFt: '600',
  staffCount: '2',
  hasInternet: true,
  hasProjector: false,
  password: '',
  walletBalance: '0',
  adminNotes: ''
};

const FranchiseManagement = () => {
  const [franchises, setFranchises] = useState([]);
  const [activity, setActivity] = useState({ counts: {}, recentLogins: [], recentOrders: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Detail View
  const [selectedFranchise, setSelectedFranchise] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  // Create Modal (Admin Direct Registration -> Instant Approval)
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  // Edit / Password Reset Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Reject Reason Modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Wallet & Incentive controls in detail view
  const [walletForm, setWalletForm] = useState({ type: 'credit', amount: '', description: '' });
  const [incentiveForm, setIncentiveForm] = useState({ amount: '', description: '' });
  const [orderModal, setOrderModal] = useState(null);

  const [bannerMsg, setBannerMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [franRes, actRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/franchise`),
        fetch(`${API_BASE_URL}/api/franchise/activity-summary`, { headers: adminHeaders() })
      ]);
      if (franRes.ok) {
        const data = await franRes.json();
        setFranchises(Array.isArray(data) ? data : []);
      }
      if (actRes.ok) {
        const actData = await actRes.json();
        setActivity(actData);
      }
    } catch (error) {
      console.error('Error fetching franchises:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSingleFranchise = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/franchise/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedFranchise(data);
        setShowDetails(true);
      }
    } catch (err) {
      console.error('Error fetching center detail:', err);
    }
  };

  const showNotice = (type, text) => {
    setBannerMsg({ type, text });
    setTimeout(() => setBannerMsg({ type: '', text: '' }), 5000);
  };

  const handleStatusUpdate = async (id, newStatus, reasonText = '') => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/franchise/${id}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({
          status: newStatus,
          ...(reasonText ? { rejectionReason: reasonText } : {})
        })
      });
      const data = await response.json();
      if (!response.ok) {
        showNotice('error', data.message || 'Status update failed');
        return;
      }
      showNotice(
        'success',
        newStatus === 'approved'
          ? `Approved! Center Code ${data.centerCode || ''} is now active for login.`
          : `Status updated to ${newStatus}.`
      );
      await fetchAllData();
      if (selectedFranchise && selectedFranchise._id === id) {
        await fetchSingleFranchise(id);
      }
      } catch {
      showNotice('error', 'Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this franchise center/application?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/franchise/${id}`, {
        method: 'DELETE',
        headers: adminHeaders()
      });
      if (response.ok) {
        showNotice('success', 'Franchise record deleted.');
        fetchAllData();
        if (selectedFranchise && selectedFranchise._id === id) {
          setShowDetails(false);
          setSelectedFranchise(null);
        }
      }
    } catch (error) {
      console.error('Error deleting franchise:', error);
    }
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#';
    let pwd = 'NIICT';
    for (let i = 0; i < 5; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCreateForm((prev) => ({ ...prev, password: pwd }));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/franchise/admin-create`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify(createForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to register franchise');

      setCreatedResult({
        ...data.franchise,
        plainPassword: createForm.password
      });
      setCreateOpen(false);
      setCreateForm(emptyCreateForm);
      fetchAllData();
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const openEditDialog = (f) => {
    setEditForm({
      _id: f._id,
      instituteName: f.instituteName || '',
      ownerName: f.ownerName || '',
      contact1: f.contact1 || '',
      contact2: f.contact2 || '',
      whatsapp: f.whatsapp || '',
      email: f.email || '',
      instituteAddress: f.instituteAddress || '',
      ownerAddress: f.ownerAddress || '',
      district: f.district || '',
      state: f.state || '',
      pinCode: f.pinCode || '',
      pan: f.pan || '',
      gst: f.gst || '',
      totalComputers: f.totalComputers ?? 0,
      centerAreaSqFt: f.centerAreaSqFt ?? 0,
      staffCount: f.staffCount ?? 1,
      adminNotes: f.adminNotes || '',
      newPassword: ''
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const payload = { ...editForm };
      delete payload._id;
      if (!payload.newPassword) delete payload.newPassword;

      const res = await fetch(`${API_BASE_URL}/api/franchise/${editForm._id}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save changes');
      setEditOpen(false);
      showNotice('success', 'Center details updated successfully.');
      await fetchAllData();
      if (selectedFranchise && selectedFranchise._id === editForm._id) {
        await fetchSingleFranchise(editForm._id);
      }
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleWalletAdjust = async (e) => {
    e.preventDefault();
    if (!walletForm.amount || Number(walletForm.amount) <= 0) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/franchise/${selectedFranchise._id}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({
          walletAdjustment: {
            type: walletForm.type,
            amount: Number(walletForm.amount),
            description: walletForm.description
          }
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Wallet adjustment failed');
      setWalletForm({ type: 'credit', amount: '', description: '' });
      showNotice('success', 'Center wallet updated.');
      await fetchAllData();
      await fetchSingleFranchise(selectedFranchise._id);
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  const handleIncentiveAward = async (e) => {
    e.preventDefault();
    if (!incentiveForm.amount || Number(incentiveForm.amount) <= 0) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/franchise/${selectedFranchise._id}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({
          incentiveAdjustment: {
            amount: Number(incentiveForm.amount),
            description: incentiveForm.description
          }
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to award incentive');
      setIncentiveForm({ amount: '', description: '' });
      showNotice('success', 'Incentive credited.');
      await fetchAllData();
      await fetchSingleFranchise(selectedFranchise._id);
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  const handleOrderUpdate = async (e) => {
    e.preventDefault();
    if (!orderModal) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/franchise/${orderModal.franchiseId}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({
          orderUpdate: {
            orderId: orderModal.orderId,
            status: orderModal.status,
            trackingNo: orderModal.trackingNo,
            remarks: orderModal.remarks
          }
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update order');
      setOrderModal(null);
      showNotice('success', `Order ${orderModal.orderId} updated.`);
      await fetchAllData();
      if (selectedFranchise && selectedFranchise._id === orderModal.franchiseId) {
        await fetchSingleFranchise(orderModal.franchiseId);
      }
    } catch (err) {
      showNotice('error', err.message);
    }
  };

  const copyCredentials = (cred) => {
    const loginUrl = `${window.location.origin}/franchise-login`;
    const msg =
      `NIICT Authorised Training Centre Credentials\n` +
      `Institute: ${cred.instituteName}\n` +
      `Center Code: ${cred.centerCode}\n` +
      `Status: Approved (Active)\n` +
      `Login URL: ${loginUrl}\n` +
      `Email / ID: ${cred.email} (or ${cred.centerCode})\n` +
      `Password: ${cred.plainPassword}`;
    navigator.clipboard.writeText(msg);
    showNotice('success', 'Login credentials copied to clipboard!');
  };

  const total = franchises.length;
  const approved = franchises.filter((f) => f.status === 'approved').length;
  const pending = franchises.filter((f) => f.status === 'pending').length;
  const totalStudents = franchises.reduce((sum, f) => sum + (f.studentCount || 0), 0);
  const totalLogins = activity?.counts?.totalLogins || franchises.reduce((sum, f) => sum + (f.loginCount || 0), 0);

  const filteredFranchises = useMemo(() => {
    return franchises.filter((f) => {
      const matchesStatus = statusFilter === 'all' || f.status === statusFilter;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return matchesStatus;
      const hay = [
        f.instituteName,
        f.ownerName,
        f.email,
        f.contact1,
        f.centerCode,
        f.district,
        f.state
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesStatus && hay.includes(q);
    });
  }, [franchises, statusFilter, searchTerm]);

  // =========================================================================
  // DETAIL VIEW
  // =========================================================================
  if (showDetails && selectedFranchise) {
    const st = statusStyle(selectedFranchise.status);
    return (
      <Box sx={{ minHeight: '100vh', backgroundColor: '#F8FAFC', pt: 4, pb: 8 }}>
        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            {bannerMsg.text && (
              <Alert severity={bannerMsg.type || 'info'} sx={{ mb: 3, borderRadius: 2 }}>
                {bannerMsg.text}
              </Alert>
            )}

            <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2} mb={3}>
              <Box display="flex" alignItems="center" gap={2}>
                <Box sx={{ p: 1.5, borderRadius: 3, background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', display: 'flex' }}>
                  <FaStore size={26} color="#fff" />
                </Box>
                <Box>
                  <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
                    <Typography variant="h4" fontWeight={800} color="#0F172A">
                      {selectedFranchise.instituteName}
                    </Typography>
                    {selectedFranchise.centerCode && (
                      <Chip
                        label={selectedFranchise.centerCode}
                        size="small"
                        sx={{ fontWeight: 800, backgroundColor: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }}
                      />
                    )}
                    <Chip
                      label={st.label}
                      size="small"
                      sx={{ fontWeight: 700, backgroundColor: st.bg, color: st.color, border: `1px solid ${st.border}` }}
                    />
                    <Chip
                      label={selectedFranchise.registrationSource === 'admin' ? 'Added by Admin' : 'Self-Registered'}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        backgroundColor: selectedFranchise.registrationSource === 'admin' ? '#F0FDF4' : '#F5F3FF',
                        color: selectedFranchise.registrationSource === 'admin' ? '#15803D' : '#6D28D9'
                      }}
                    />
                  </Box>
                  <Typography variant="body2" color="#64748B">
                    Director: {selectedFranchise.ownerName} &bull; {selectedFranchise.district}, {selectedFranchise.state} &bull; Logins: {selectedFranchise.loginCount || 0}
                  </Typography>
                </Box>
              </Box>
              <Button variant="outlined" onClick={() => setShowDetails(false)} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
                &larr; Back to All Centers
              </Button>
            </Box>

            <Grid container spacing={3}>
              {/* Left 8 Cols: Profile, Login Logs, Students, Orders */}
              <Grid item xs={12} lg={8}>
                <Box display="flex" flexDirection="column" gap={3}>
                  {/* Profile & Lab Details */}
                  <Paper elevation={0} sx={{ p: 3.5, borderRadius: 3, border: '1px solid #E2E8F0' }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2.5}>
                      <Typography variant="h6" fontWeight={800} color="#0F172A">
                        Center Profile &amp; Computer Lab Setup
                      </Typography>
                      <Button size="small" variant="outlined" startIcon={<FaEdit />} onClick={() => openEditDialog(selectedFranchise)} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                        Edit / Reset Password
                      </Button>
                    </Box>
                    <Grid container spacing={2.5}>
                      {[
                        ['Center Code', selectedFranchise.centerCode || 'Assigned upon approval'],
                        ['Director / Owner', selectedFranchise.ownerName],
                        ['Email (Login)', selectedFranchise.email],
                        ['Primary Mobile', selectedFranchise.contact1],
                        ['WhatsApp / Alt', [selectedFranchise.whatsapp, selectedFranchise.contact2].filter(Boolean).join(' / ') || 'N/A'],
                        ['PAN / GST', [selectedFranchise.pan, selectedFranchise.gst].filter(Boolean).join(' / ') || 'N/A'],
                        ['Computers / Lab', `${selectedFranchise.totalComputers || 0} PCs • ${selectedFranchise.centerAreaSqFt || 0} sq.ft • ${selectedFranchise.staffCount || 1} Staff`],
                        ['Facilities', `${selectedFranchise.hasInternet ? 'Internet' : 'No Internet'}${selectedFranchise.hasProjector ? ' • Projector' : ''}`],
                        ['Institute Address', `${selectedFranchise.instituteAddress}, ${selectedFranchise.district}, ${selectedFranchise.state} - ${selectedFranchise.pinCode}`],
                        ['Last Center Login', selectedFranchise.lastLoginAt ? new Date(selectedFranchise.lastLoginAt).toLocaleString('en-IN') : 'Never logged in yet'],
                        ['Registered On', new Date(selectedFranchise.applicationDate || selectedFranchise.createdAt).toLocaleString('en-IN')],
                        ['Approved On', selectedFranchise.approvedAt ? new Date(selectedFranchise.approvedAt).toLocaleString('en-IN') : 'Not yet approved']
                      ].map(([label, val]) => (
                        <Grid item xs={12} sm={6} key={label}>
                          <Typography variant="caption" color="#64748B" fontWeight={700} sx={{ textTransform: 'uppercase' }}>{label}</Typography>
                          <Typography variant="body2" fontWeight={600} color="#0F172A" sx={{ mt: 0.3 }}>{val}</Typography>
                        </Grid>
                      ))}
                    </Grid>
                    {selectedFranchise.rejectionReason && (
                      <Alert severity="error" sx={{ mt: 2.5 }}>
                        <strong>Rejection Reason:</strong> {selectedFranchise.rejectionReason}
                      </Alert>
                    )}
                    {selectedFranchise.adminNotes && (
                      <Alert severity="info" sx={{ mt: 2 }}>
                        <strong>Admin Notes:</strong> {selectedFranchise.adminNotes}
                      </Alert>
                    )}
                  </Paper>

                  {/* Center Login History */}
                  <Paper elevation={0} sx={{ p: 3.5, borderRadius: 3, border: '1px solid #E2E8F0' }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="h6" fontWeight={800} color="#0F172A" display="flex" alignItems="center" gap={1}>
                        <FaHistory color="#2563EB" /> Center Login History ({selectedFranchise.loginCount || 0} total)
                      </Typography>
                    </Box>
                    {(!selectedFranchise.loginHistory || selectedFranchise.loginHistory.length === 0) ? (
                      <Typography variant="body2" color="#64748B">This center has not logged in yet.</Typography>
                    ) : (
                      <TableContainer>
                        <Table size="small">
                          <TableHead sx={{ background: '#F8FAFC' }}>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 700 }}>Date &amp; Time</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Login ID Used</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>IP Address</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Device / Browser</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {selectedFranchise.loginHistory.slice(0, 12).map((h, i) => (
                              <TableRow key={i}>
                                <TableCell sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
                                  {new Date(h.loggedInAt).toLocaleString('en-IN')}
                                </TableCell>
                                <TableCell sx={{ fontSize: '0.8rem' }}>{h.identifierUsed || selectedFranchise.email}</TableCell>
                                <TableCell sx={{ fontSize: '0.8rem', color: '#64748B' }}>{h.ip || '—'}</TableCell>
                                <TableCell sx={{ fontSize: '0.75rem', color: '#64748B', maxWidth: 240 }} title={h.userAgent}>
                                  <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {h.userAgent || '—'}
                                  </span>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Paper>

                  {/* Students Enrolled by this Center */}
                  <Paper elevation={0} sx={{ p: 3.5, borderRadius: 3, border: '1px solid #E2E8F0' }}>
                    <Typography variant="h6" fontWeight={800} color="#0F172A" mb={2} display="flex" alignItems="center" gap={1}>
                      <FaUsers color="#059669" /> Students Enrolled at this Center ({selectedFranchise.students?.length || 0})
                    </Typography>
                    {(!selectedFranchise.students || selectedFranchise.students.length === 0) ? (
                      <Typography variant="body2" color="#64748B">No students registered by this center yet.</Typography>
                    ) : (
                      <TableContainer>
                        <Table size="small">
                          <TableHead sx={{ background: '#F8FAFC' }}>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 700 }}>Student ID</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Course &amp; Session</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Mobile</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Fee Status</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Marks</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Verify</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {selectedFranchise.students.map((stu) => (
                              <TableRow key={stu._id}>
                                <TableCell sx={{ fontWeight: 700 }}>{stu.studentId}</TableCell>
                                <TableCell sx={{ fontWeight: 600 }}>{stu.studentName}</TableCell>
                                <TableCell sx={{ fontSize: '0.8rem' }}>{stu.courseInterest || stu.courseType || '—'} ({stu.session})</TableCell>
                                <TableCell sx={{ fontSize: '0.8rem' }}>{stu.mobile}</TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={stu.status === 'paid' ? 'Paid' : 'Pending'}
                                    sx={{
                                      fontWeight: 700,
                                      fontSize: '0.7rem',
                                      backgroundColor: stu.status === 'paid' ? '#ECFDF5' : '#FFFBEB',
                                      color: stu.status === 'paid' ? '#059669' : '#D97706'
                                    }}
                                  />
                                </TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>
                                  {stu.marks !== null && stu.marks !== undefined ? `${stu.marks}% (${stu.grade})` : '—'}
                                </TableCell>
                                <TableCell>
                                  <Button
                                    size="small"
                                    onClick={() => window.open(`/verification?id=${encodeURIComponent(stu.studentId)}`, '_blank')}
                                    sx={{ textTransform: 'none', fontWeight: 700, p: 0, minWidth: 0 }}
                                  >
                                    Verify
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Paper>
                </Box>
              </Grid>

              {/* Right 4 Cols: Approvals, Wallet, Incentive, Orders */}
              <Grid item xs={12} lg={4}>
                <Box display="flex" flexDirection="column" gap={3}>
                  {/* Status Controls */}
                  <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E2E8F0' }}>
                    <Typography variant="subtitle1" fontWeight={800} color="#0F172A" mb={2}>
                      Approval &amp; Access Control
                    </Typography>
                    <Box display="flex" flexDirection="column" gap={1.5}>
                      {selectedFranchise.status !== 'approved' && (
                        <Button
                          variant="contained"
                          onClick={() => handleStatusUpdate(selectedFranchise._id, 'approved')}
                          startIcon={<FaCheck />}
                          sx={{ background: 'linear-gradient(135deg, #10B981, #059669)', textTransform: 'none', fontWeight: 700, py: 1.2, borderRadius: 2 }}
                        >
                          Approve &amp; Activate Center
                        </Button>
                      )}
                      {selectedFranchise.status === 'pending' && (
                        <Button
                          variant="contained"
                          onClick={() => { setRejectTarget(selectedFranchise); setRejectReason(''); }}
                          startIcon={<FaTimes />}
                          sx={{ background: 'linear-gradient(135deg, #EF4444, #DC2626)', textTransform: 'none', fontWeight: 700, py: 1.2, borderRadius: 2 }}
                        >
                          Reject Application
                        </Button>
                      )}
                      {selectedFranchise.status === 'approved' && (
                        <Button
                          variant="outlined"
                          onClick={() => handleStatusUpdate(selectedFranchise._id, 'suspended')}
                          startIcon={<FaBan />}
                          sx={{ borderColor: '#FED7AA', color: '#EA580C', backgroundColor: '#FFF7ED', textTransform: 'none', fontWeight: 700, py: 1.2, borderRadius: 2 }}
                        >
                          Suspend Center Login
                        </Button>
                      )}
                      {selectedFranchise.status !== 'pending' && (
                        <Button
                          variant="outlined"
                          onClick={() => handleStatusUpdate(selectedFranchise._id, 'pending')}
                          startIcon={<FaRedo />}
                          sx={{ borderColor: '#FDE68A', color: '#D97706', backgroundColor: '#FFFBEB', textTransform: 'none', fontWeight: 700, py: 1.2, borderRadius: 2 }}
                        >
                          Revert to Pending
                        </Button>
                      )}
                      <Button
                        variant="outlined"
                        onClick={() => handleDelete(selectedFranchise._id)}
                        startIcon={<FaTrash />}
                        sx={{ borderColor: '#FECACA', color: '#DC2626', backgroundColor: '#FEF2F2', textTransform: 'none', fontWeight: 700, py: 1.2, borderRadius: 2 }}
                      >
                        Delete Center
                      </Button>
                    </Box>
                  </Paper>

                  {/* Wallet Balance Management */}
                  <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E2E8F0' }}>
                    <Typography variant="subtitle1" fontWeight={800} color="#0F172A" display="flex" alignItems="center" gap={1}>
                      <FaWallet color="#2563EB" /> Center Wallet: ₹{(selectedFranchise.walletBalance || 0).toLocaleString('en-IN')}
                    </Typography>
                    <Typography variant="caption" color="#64748B" display="block" mb={2}>
                      Incentive Balance: ₹{(selectedFranchise.incentiveBalance || 0).toLocaleString('en-IN')}
                    </Typography>

                    <Box component="form" onSubmit={handleWalletAdjust} display="flex" flexDirection="column" gap={1.5} mb={2.5}>
                      <TextField
                        select
                        size="small"
                        label="Transaction Type"
                        value={walletForm.type}
                        onChange={(e) => setWalletForm({ ...walletForm, type: e.target.value })}
                      >
                        <MenuItem value="credit">Credit (+ Add Balance)</MenuItem>
                        <MenuItem value="debit">Debit (- Deduct Balance)</MenuItem>
                      </TextField>
                      <TextField
                        size="small"
                        type="number"
                        label="Amount (₹)"
                        value={walletForm.amount}
                        onChange={(e) => setWalletForm({ ...walletForm, amount: e.target.value })}
                        required
                      />
                      <TextField
                        size="small"
                        label="Remarks / Description"
                        value={walletForm.description}
                        onChange={(e) => setWalletForm({ ...walletForm, description: e.target.value })}
                        placeholder="e.g. Received via Bank/UPI"
                      />
                      <Button type="submit" variant="contained" size="small" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                        Update Wallet
                      </Button>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Typography variant="caption" fontWeight={800} color="#475569" display="block" mb={1}>
                      AWARD CENTER INCENTIVE
                    </Typography>
                    <Box component="form" onSubmit={handleIncentiveAward} display="flex" flexDirection="column" gap={1.2}>
                      <TextField
                        size="small"
                        type="number"
                        label="Incentive Amount (₹)"
                        value={incentiveForm.amount}
                        onChange={(e) => setIncentiveForm({ ...incentiveForm, amount: e.target.value })}
                      />
                      <TextField
                        size="small"
                        label="Reason"
                        value={incentiveForm.description}
                        onChange={(e) => setIncentiveForm({ ...incentiveForm, description: e.target.value })}
                        placeholder="e.g. Admission target bonus"
                      />
                      <Button type="submit" variant="outlined" size="small" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                        Credit Incentive
                      </Button>
                    </Box>
                  </Paper>

                  {/* Center Certificate Orders */}
                  {selectedFranchise.certificateOrders && selectedFranchise.certificateOrders.length > 0 && (
                    <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E2E8F0' }}>
                      <Typography variant="subtitle1" fontWeight={800} color="#0F172A" mb={1.5}>
                        Certificate Orders ({selectedFranchise.certificateOrders.length})
                      </Typography>
                      <Box display="flex" flexDirection="column" gap={1.5}>
                        {selectedFranchise.certificateOrders.map((ord) => (
                          <Box key={ord.orderId} sx={{ p: 1.5, borderRadius: 2, border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Typography variant="body2" fontWeight={800}>{ord.orderId}</Typography>
                              <Chip size="small" label={ord.status} color={ord.status === 'Shipped' || ord.status === 'Delivered' ? 'success' : 'warning'} />
                            </Box>
                            <Typography variant="caption" color="#64748B" display="block">
                              Qty: {ord.quantity} &bull; ₹{ord.amount} &bull; Tracking: {ord.trackingNo}
                            </Typography>
                            <Button
                              size="small"
                              onClick={() => setOrderModal({ ...ord, franchiseId: selectedFranchise._id })}
                              sx={{ mt: 0.5, p: 0, textTransform: 'none', fontWeight: 700 }}
                            >
                              Update Dispatch / Tracking
                            </Button>
                          </Box>
                        ))}
                      </Box>
                    </Paper>
                  )}
                </Box>
              </Grid>
            </Grid>
          </motion.div>
        </Container>
      </Box>
    );
  }

  // =========================================================================
  // MAIN LIST + ACTIVITY HUB
  // =========================================================================
  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#F8FAFC', pt: 4, pb: 8 }}>
      <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {bannerMsg.text && (
            <Alert severity={bannerMsg.type || 'info'} sx={{ mb: 3, borderRadius: 2 }} onClose={() => setBannerMsg({ type: '', text: '' })}>
              {bannerMsg.text}
            </Alert>
          )}

          {/* Header */}
          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2} mb={4}>
            <Box display="flex" alignItems="center" gap={2}>
              <Box sx={{ p: 1.5, borderRadius: 3, background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', boxShadow: '0 10px 20px -5px rgba(37,99,235,0.4)', display: 'flex' }}>
                <FaStore size={28} color="#fff" />
              </Box>
              <Box>
                <Typography variant="h4" fontWeight={800} color="#0F172A">
                  Franchise <span style={{ color: '#2563EB' }}>Network &amp; Center Control</span>
                </Typography>
                <Typography variant="body2" color="#64748B">
                  Register new centers with instant approval, review online applications, and monitor all center logins &amp; students.
                </Typography>
              </Box>
            </Box>

            <Box display="flex" gap={1.5} flexWrap="wrap">
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={fetchAllData}
                sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, borderColor: '#CBD5E1', color: '#334155', backgroundColor: '#fff' }}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                startIcon={<FaPlus />}
                onClick={() => { setCreateError(''); setCreateOpen(true); }}
                sx={{
                  borderRadius: 2.5,
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 2.5,
                  background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                  boxShadow: '0 8px 18px -4px rgba(37,99,235,0.4)'
                }}
              >
                Register New Franchise (Instant Approval)
              </Button>
            </Box>
          </Box>

          {/* Pending Alert */}
          {pending > 0 && (
            <Alert
              severity="warning"
              sx={{ mb: 3, borderRadius: 2.5, border: '1px solid #FDE68A' }}
              action={
                <Button size="small" color="inherit" sx={{ fontWeight: 700 }} onClick={() => { setActiveTab(0); setStatusFilter('pending'); }}>
                  Review Pending ({pending})
                </Button>
              }
            >
              <strong>{pending}</strong> self-registered franchise application{pending > 1 ? 's are' : ' is'} awaiting your approval. They cannot log in until approved.
            </Alert>
          )}

          {/* KPI Cards */}
          <Grid container spacing={3} mb={4}>
            {[
              { title: 'Total Centers & Apps', value: total, sub: `${totalStudents} enrolled students`, icon: <StoreIcon />, color: '#0284C7', onClick: () => { setActiveTab(0); setStatusFilter('all'); } },
              { title: 'Approved Active Centers', value: approved, sub: `${franchises.filter(f => f.status === 'approved' && f.lastLoginAt).length} have logged in`, icon: <AssignmentTurnedInIcon />, color: '#059669', onClick: () => { setActiveTab(0); setStatusFilter('approved'); } },
              { title: 'Pending Admin Approval', value: pending, sub: 'Login blocked until approved', icon: <PendingActionsIcon />, color: '#D97706', onClick: () => { setActiveTab(0); setStatusFilter('pending'); } },
              { title: 'Center Login Sessions', value: totalLogins, sub: `${activity?.counts?.loggedInToday || 0} active today`, icon: <LoginIcon />, color: '#7C3AED', onClick: () => setActiveTab(1) }
            ].map((metric, idx) => (
              <Grid item xs={12} sm={6} md={3} key={idx}>
                <Card
                  onClick={metric.onClick}
                  sx={{
                    cursor: 'pointer',
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 3,
                    boxShadow: '0 4px 20px -2px rgba(15,23,42,0.05)',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'transform 0.15s',
                    '&:hover': { transform: 'translateY(-2px)' }
                  }}
                >
                  <Box sx={{ position: 'absolute', top: -8, right: -8, color: `${metric.color}15`, transform: 'scale(2.5)' }}>
                    {metric.icon}
                  </Box>
                  <CardContent sx={{ p: 3, position: 'relative', zIndex: 1 }}>
                    <Typography variant="caption" sx={{ color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>
                      {metric.title}
                    </Typography>
                    <Typography variant="h4" fontWeight={800} sx={{ color: metric.color, mt: 0.5 }}>
                      {metric.value}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#64748B', mt: 0.5, display: 'block' }}>
                      {metric.sub}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Tabs */}
          <Paper sx={{ borderRadius: 3, overflow: 'hidden', background: '#FFFFFF', border: '1px solid #E2E8F0', boxShadow: '0 4px 20px -2px rgba(15,23,42,0.05)' }}>
            <Box sx={{ borderBottom: '1px solid #E2E8F0', px: 2, backgroundColor: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)}>
                <Tab label={`All Centers & Applications (${total})`} sx={{ textTransform: 'none', fontWeight: 700 }} />
                <Tab label={`Center Login Activity (${activity.recentLogins?.length || 0})`} sx={{ textTransform: 'none', fontWeight: 700 }} />
                <Tab label={`Certificate Orders (${activity.recentOrders?.length || 0})`} sx={{ textTransform: 'none', fontWeight: 700 }} />
              </Tabs>
            </Box>

            {/* TAB 0: Centers & Applications */}
            {activeTab === 0 && (
              <>
                <Box sx={{ p: 2.5, borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                  <Box display="flex" gap={1} flexWrap="wrap">
                    {[
                      { key: 'all', label: `All (${total})` },
                      { key: 'pending', label: `Pending (${pending})` },
                      { key: 'approved', label: `Approved (${approved})` },
                      { key: 'suspended', label: `Suspended (${franchises.filter(f => f.status === 'suspended').length})` },
                      { key: 'rejected', label: `Rejected (${franchises.filter(f => f.status === 'rejected').length})` }
                    ].map((pill) => (
                      <Chip
                        key={pill.key}
                        label={pill.label}
                        onClick={() => setStatusFilter(pill.key)}
                        sx={{
                          fontWeight: 700,
                          cursor: 'pointer',
                          backgroundColor: statusFilter === pill.key ? '#2563EB' : '#F1F5F9',
                          color: statusFilter === pill.key ? '#FFFFFF' : '#475569'
                        }}
                      />
                    ))}
                  </Box>

                  <TextField
                    size="small"
                    placeholder="Search institute, center code, owner, email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon sx={{ color: '#94A3B8', fontSize: 18 }} />
                        </InputAdornment>
                      )
                    }}
                    sx={{ minWidth: { xs: '100%', sm: 300 } }}
                  />
                </Box>

                <TableContainer>
                  <Table>
                    <TableHead sx={{ background: '#F8FAFC' }}>
                      <TableRow>
                        {['Center Code & Source', 'Institute & Owner', 'Contact & Email', 'Location & Lab', 'Login Activity & Students', 'Status', 'Actions'].map((header) => (
                          <TableCell key={header} sx={{ color: '#475569', fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '1px solid #E2E8F0', py: 1.6 }}>
                            {header}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredFranchises.map((franchise) => {
                        const st = statusStyle(franchise.status);
                        return (
                          <TableRow key={franchise._id} hover sx={{ '&:hover': { backgroundColor: '#F8FAFC !important' } }}>
                            <TableCell sx={{ borderBottom: '1px solid #F1F5F9' }}>
                              <Typography fontWeight={800} fontSize="0.85rem" color={franchise.centerCode ? '#1D4ED8' : '#94A3B8'}>
                                {franchise.centerCode || 'Not Assigned'}
                              </Typography>
                              <Chip
                                size="small"
                                label={franchise.registrationSource === 'admin' ? 'By Admin' : 'Online Form'}
                                sx={{
                                  mt: 0.5,
                                  height: 20,
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  backgroundColor: franchise.registrationSource === 'admin' ? '#ECFDF5' : '#F5F3FF',
                                  color: franchise.registrationSource === 'admin' ? '#047857' : '#6D28D9'
                                }}
                              />
                            </TableCell>

                            <TableCell sx={{ borderBottom: '1px solid #F1F5F9' }}>
                              <Typography sx={{ color: '#0F172A', fontWeight: 700 }}>{franchise.instituteName}</Typography>
                              <Typography variant="body2" sx={{ color: '#64748B' }}>{franchise.ownerName}</Typography>
                            </TableCell>

                            <TableCell sx={{ borderBottom: '1px solid #F1F5F9' }}>
                              <Typography sx={{ color: '#2563EB', fontWeight: 600, fontSize: '0.85rem' }}>{franchise.email}</Typography>
                              <Typography variant="caption" sx={{ color: '#475569', display: 'block' }}>{franchise.contact1}</Typography>
                            </TableCell>

                            <TableCell sx={{ borderBottom: '1px solid #F1F5F9' }}>
                              <Typography variant="body2" color="#334155" fontWeight={600}>
                                {franchise.district}, {franchise.state}
                              </Typography>
                              <Typography variant="caption" color="#64748B">
                                {franchise.totalComputers || 0} PCs &bull; {franchise.centerAreaSqFt || 0} sq.ft
                              </Typography>
                            </TableCell>

                            <TableCell sx={{ borderBottom: '1px solid #F1F5F9' }}>
                              <Typography variant="caption" fontWeight={700} color={franchise.lastLoginAt ? '#059669' : '#94A3B8'} display="block">
                                {franchise.lastLoginAt
                                  ? `Last: ${new Date(franchise.lastLoginAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                                  : 'Never logged in'}
                              </Typography>
                              <Typography variant="caption" color="#64748B">
                                {franchise.loginCount || 0} logins &bull; {franchise.studentCount || 0} students &bull; ₹{franchise.walletBalance || 0}
                              </Typography>
                            </TableCell>

                            <TableCell sx={{ borderBottom: '1px solid #F1F5F9' }}>
                              <Chip
                                label={st.label}
                                size="small"
                                sx={{
                                  fontWeight: 700,
                                  backgroundColor: st.bg,
                                  color: st.color,
                                  border: `1px solid ${st.border}`,
                                  borderRadius: 2
                                }}
                              />
                            </TableCell>

                            <TableCell sx={{ borderBottom: '1px solid #F1F5F9' }}>
                              <Box display="flex" gap={0.8} flexWrap="wrap">
                                <Button
                                  variant="outlined"
                                  size="small"
                                  onClick={() => fetchSingleFranchise(franchise._id)}
                                  startIcon={<FaEye />}
                                  sx={{ color: '#2563EB', borderColor: '#BFDBFE', backgroundColor: '#EFF6FF', textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
                                >
                                  View
                                </Button>
                                {franchise.status === 'pending' && (
                                  <>
                                    <Button
                                      variant="outlined"
                                      size="small"
                                      onClick={() => handleStatusUpdate(franchise._id, 'approved')}
                                      startIcon={<FaCheck />}
                                      sx={{ color: '#059669', borderColor: '#A7F3D0', backgroundColor: '#ECFDF5', textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      variant="outlined"
                                      size="small"
                                      onClick={() => { setRejectTarget(franchise); setRejectReason(''); }}
                                      startIcon={<FaTimes />}
                                      sx={{ color: '#DC2626', borderColor: '#FECACA', backgroundColor: '#FEF2F2', textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
                                    >
                                      Reject
                                    </Button>
                                  </>
                                )}
                                {franchise.status === 'suspended' && (
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    onClick={() => handleStatusUpdate(franchise._id, 'approved')}
                                    sx={{ color: '#059669', borderColor: '#A7F3D0', backgroundColor: '#ECFDF5', textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
                                  >
                                    Activate
                                  </Button>
                                )}
                                <Tooltip title="Delete">
                                  <IconButton
                                    size="small"
                                    onClick={() => handleDelete(franchise._id)}
                                    sx={{ color: '#DC2626', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', borderRadius: 1.5 }}
                                  >
                                    <FaTrash size={13} />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>

                {!loading && filteredFranchises.length === 0 && (
                  <Box textAlign="center" py={6}>
                    <Typography variant="h6" color="#64748B" fontWeight={500}>
                      No matching franchise centers or applications found.
                    </Typography>
                  </Box>
                )}
              </>
            )}

            {/* TAB 1: Center Login Activity */}
            {activeTab === 1 && (
              <TableContainer>
                <Table>
                  <TableHead sx={{ background: '#F8FAFC' }}>
                    <TableRow>
                      {['Login Time', 'Center Code', 'Institute Name', 'Director', 'Identifier Used', 'Total Logins', 'IP Address', 'Action'].map((h) => (
                        <TableCell key={h} sx={{ color: '#475569', fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase' }}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(activity.recentLogins || []).map((log, idx) => (
                      <TableRow key={idx} hover>
                        <TableCell sx={{ fontWeight: 600, fontSize: '0.83rem' }}>
                          {new Date(log.loggedInAt).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={log.centerCode} sx={{ fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8' }} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{log.instituteName}</TableCell>
                        <TableCell>{log.ownerName}</TableCell>
                        <TableCell sx={{ color: '#2563EB', fontSize: '0.83rem' }}>{log.identifierUsed}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{log.loginCount}</TableCell>
                        <TableCell sx={{ color: '#64748B', fontSize: '0.8rem' }}>{log.ip || '—'}</TableCell>
                        <TableCell>
                          <Button size="small" variant="outlined" onClick={() => fetchSingleFranchise(log.franchiseId)} sx={{ textTransform: 'none', fontWeight: 600 }}>
                            Inspect Center
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!activity.recentLogins || activity.recentLogins.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 6, color: '#64748B' }}>
                          No center logins recorded yet. When an approved center logs into Center Login, every session appears here.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* TAB 2: Certificate Orders */}
            {activeTab === 2 && (
              <TableContainer>
                <Table>
                  <TableHead sx={{ background: '#F8FAFC' }}>
                    <TableRow>
                      {['Order ID', 'Center', 'Order Date', 'Qty', 'Total Amount', 'Tracking No', 'Status', 'Action'].map((h) => (
                        <TableCell key={h} sx={{ color: '#475569', fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase' }}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(activity.recentOrders || []).map((ord, idx) => (
                      <TableRow key={idx} hover>
                        <TableCell sx={{ fontWeight: 800 }}>{ord.orderId}</TableCell>
                        <TableCell>
                          <Typography fontWeight={700} fontSize="0.85rem">{ord.instituteName}</Typography>
                          <Typography variant="caption" color="#2563EB">{ord.centerCode}</Typography>
                        </TableCell>
                        <TableCell>{new Date(ord.date).toLocaleDateString('en-IN')}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>{ord.quantity}</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>₹{ord.amount}</TableCell>
                        <TableCell>{ord.trackingNo || 'Pending'}</TableCell>
                        <TableCell>
                          <Chip size="small" label={ord.status} color={ord.status === 'Shipped' || ord.status === 'Delivered' ? 'success' : 'warning'} />
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<LocalShippingIcon />}
                            onClick={() => setOrderModal(ord)}
                            sx={{ textTransform: 'none', fontWeight: 600 }}
                          >
                            Update
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!activity.recentOrders || activity.recentOrders.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 6, color: '#64748B' }}>
                          No certificate orders submitted by franchise centers yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </motion.div>
      </Container>

      {/* ===================================================================== */}
      {/* MODAL: ADMIN DIRECT REGISTRATION (INSTANT APPROVAL) */}
      {/* ===================================================================== */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>
          Register New Franchise Center
          <Chip
            label="Instant Admin Approval + Auto Center Code"
            size="small"
            sx={{ ml: 1.5, backgroundColor: '#ECFDF5', color: '#059669', fontWeight: 700 }}
          />
        </DialogTitle>
        <form onSubmit={handleCreateSubmit}>
          <DialogContent dividers>
            {createError && <Alert severity="error" sx={{ mb: 2 }}>{createError}</Alert>}
            <Alert severity="info" sx={{ mb: 2.5 }}>
              Franchises registered from the Admin Panel are <strong>immediately approved</strong> and activated for Center Login.
            </Alert>

            <Typography variant="subtitle2" fontWeight={800} color="#1E40AF" mb={1.5}>
              1. Institute &amp; Lab Information
            </Typography>
            <Grid container spacing={2} mb={3}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Institute Name" required value={createForm.instituteName} onChange={(e) => setCreateForm({ ...createForm, instituteName: e.target.value })} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Owner / Director Name" required value={createForm.ownerName} onChange={(e) => setCreateForm({ ...createForm, ownerName: e.target.value })} />
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField fullWidth size="small" label="PAN Number" value={createForm.pan} onChange={(e) => setCreateForm({ ...createForm, pan: e.target.value })} />
              </Grid>
              <Grid item xs={6} sm={4}>
                <TextField fullWidth size="small" label="GST Number" value={createForm.gst} onChange={(e) => setCreateForm({ ...createForm, gst: e.target.value })} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth size="small" type="date" label="Owner DOB" InputLabelProps={{ shrink: true }} value={createForm.dob} onChange={(e) => setCreateForm({ ...createForm, dob: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" type="number" label="Computers (PCs)" value={createForm.totalComputers} onChange={(e) => setCreateForm({ ...createForm, totalComputers: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" type="number" label="Area (Sq. Ft.)" value={createForm.centerAreaSqFt} onChange={(e) => setCreateForm({ ...createForm, centerAreaSqFt: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" type="number" label="Staff Count" value={createForm.staffCount} onChange={(e) => setCreateForm({ ...createForm, staffCount: e.target.value })} />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel control={<Switch checked={createForm.hasInternet} onChange={(e) => setCreateForm({ ...createForm, hasInternet: e.target.checked })} />} label="Internet Available" />
                <FormControlLabel control={<Switch checked={createForm.hasProjector} onChange={(e) => setCreateForm({ ...createForm, hasProjector: e.target.checked })} />} label="Projector Available" />
              </Grid>
            </Grid>

            <Typography variant="subtitle2" fontWeight={800} color="#1E40AF" mb={1.5}>
              2. Contact &amp; Center Address
            </Typography>
            <Grid container spacing={2} mb={3}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Primary Contact" required value={createForm.contact1} onChange={(e) => setCreateForm({ ...createForm, contact1: e.target.value })} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="WhatsApp Number" value={createForm.whatsapp} onChange={(e) => setCreateForm({ ...createForm, whatsapp: e.target.value })} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" type="email" label="Email (Center Login ID)" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Secondary Contact" value={createForm.contact2} onChange={(e) => setCreateForm({ ...createForm, contact2: e.target.value })} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth size="small" label="Institute Address" required value={createForm.instituteAddress} onChange={(e) => setCreateForm({ ...createForm, instituteAddress: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" label="District" required value={createForm.district} onChange={(e) => setCreateForm({ ...createForm, district: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" label="State" required value={createForm.state} onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" label="Pin Code" required value={createForm.pinCode} onChange={(e) => setCreateForm({ ...createForm, pinCode: e.target.value })} />
              </Grid>
            </Grid>

            <Typography variant="subtitle2" fontWeight={800} color="#1E40AF" mb={1.5}>
              3. Login Password &amp; Opening Wallet
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Box display="flex" gap={1}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Center Password (min 6 chars)"
                    required
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  />
                  <Button variant="outlined" onClick={generateRandomPassword} startIcon={<FaKey />} sx={{ textTransform: 'none', flexShrink: 0 }}>
                    Generate
                  </Button>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Opening Wallet Balance (₹)"
                  value={createForm.walletBalance}
                  onChange={(e) => setCreateForm({ ...createForm, walletBalance: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  label="Admin Remarks / Notes (Internal)"
                  value={createForm.adminNotes}
                  onChange={(e) => setCreateForm({ ...createForm, adminNotes: e.target.value })}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={() => setCreateOpen(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={creating} sx={{ textTransform: 'none', fontWeight: 700, px: 3 }}>
              {creating ? 'Registering...' : 'Register & Immediately Approve'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* CREDENTIALS READY POPUP */}
      <Dialog open={Boolean(createdResult)} onClose={() => setCreatedResult(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, color: '#059669' }}>
          Franchise Registered &amp; Approved!
        </DialogTitle>
        <DialogContent dividers>
          {createdResult && (
            <Box>
              <Alert severity="success" sx={{ mb: 2 }}>
                <strong>{createdResult.instituteName}</strong> is active immediately. Share these login details with <strong>{createdResult.ownerName}</strong>:
              </Alert>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, backgroundColor: '#F8FAFC' }}>
                <Typography variant="body2" mb={0.8}><strong>Center Code:</strong> <span style={{ color: '#1D4ED8', fontWeight: 800 }}>{createdResult.centerCode}</span></Typography>
                <Typography variant="body2" mb={0.8}><strong>Login Email / ID:</strong> {createdResult.email}</Typography>
                <Typography variant="body2" mb={0.8}><strong>Password:</strong> {createdResult.plainPassword}</Typography>
                <Typography variant="body2" mb={0.8}><strong>Status:</strong> Approved (Active Now)</Typography>
                <Typography variant="body2"><strong>Portal URL:</strong> {window.location.origin}/franchise-login</Typography>
              </Paper>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button startIcon={<FaCopy />} variant="outlined" onClick={() => copyCredentials(createdResult)} sx={{ textTransform: 'none', fontWeight: 700 }}>
            Copy Credentials
          </Button>
          <Button variant="contained" onClick={() => setCreatedResult(null)} sx={{ textTransform: 'none', fontWeight: 700 }}>
            Done
          </Button>
        </DialogActions>
      </Dialog>

      {/* EDIT / PASSWORD RESET MODAL */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Edit Center / Reset Password</DialogTitle>
        <form onSubmit={handleSaveEdit}>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Institute Name" value={editForm.instituteName || ''} onChange={(e) => setEditForm({ ...editForm, instituteName: e.target.value })} required />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Owner Name" value={editForm.ownerName || ''} onChange={(e) => setEditForm({ ...editForm, ownerName: e.target.value })} required />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Email" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Primary Contact" value={editForm.contact1 || ''} onChange={(e) => setEditForm({ ...editForm, contact1: e.target.value })} required />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth size="small" label="Institute Address" value={editForm.instituteAddress || ''} onChange={(e) => setEditForm({ ...editForm, instituteAddress: e.target.value })} required />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" label="District" value={editForm.district || ''} onChange={(e) => setEditForm({ ...editForm, district: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" label="State" value={editForm.state || ''} onChange={(e) => setEditForm({ ...editForm, state: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" label="Pin Code" value={editForm.pinCode || ''} onChange={(e) => setEditForm({ ...editForm, pinCode: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" type="number" label="Computers" value={editForm.totalComputers ?? 0} onChange={(e) => setEditForm({ ...editForm, totalComputers: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" type="number" label="Area (Sq.Ft)" value={editForm.centerAreaSqFt ?? 0} onChange={(e) => setEditForm({ ...editForm, centerAreaSqFt: e.target.value })} />
              </Grid>
              <Grid item xs={4}>
                <TextField fullWidth size="small" type="number" label="Staff" value={editForm.staffCount ?? 1} onChange={(e) => setEditForm({ ...editForm, staffCount: e.target.value })} />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  label="Reset Password (leave blank to keep unchanged)"
                  value={editForm.newPassword || ''}
                  onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
                  placeholder="Enter new password (min 6 chars)"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth size="small" label="Admin Notes" value={editForm.adminNotes || ''} onChange={(e) => setEditForm({ ...editForm, adminNotes: e.target.value })} />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setEditOpen(false)} sx={{ textTransform: 'none' }}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={savingEdit} sx={{ textTransform: 'none', fontWeight: 700 }}>
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* REJECT REASON MODAL */}
      <Dialog open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Reject Franchise Application</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="#64748B" mb={2}>
            Rejecting <strong>{rejectTarget?.instituteName}</strong> will prevent them from logging in.
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            size="small"
            label="Reason for rejection (optional)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Incomplete infrastructure / invalid contact details"
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setRejectTarget(null)} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              const targetId = rejectTarget._id;
              setRejectTarget(null);
              handleStatusUpdate(targetId, 'rejected', rejectReason);
            }}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Confirm Reject
          </Button>
        </DialogActions>
      </Dialog>

      {/* CERTIFICATE ORDER DISPATCH MODAL */}
      <Dialog open={Boolean(orderModal)} onClose={() => setOrderModal(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Update Order {orderModal?.orderId}</DialogTitle>
        <form onSubmit={handleOrderUpdate}>
          <DialogContent dividers>
            <Box display="flex" flexDirection="column" gap={2}>
              <TextField
                select
                size="small"
                label="Order Status"
                value={orderModal?.status || 'Processing'}
                onChange={(e) => setOrderModal({ ...orderModal, status: e.target.value })}
              >
                {['Processing', 'Printed', 'Shipped', 'Delivered'].map((s) => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                label="Courier Tracking Number"
                value={orderModal?.trackingNo || ''}
                onChange={(e) => setOrderModal({ ...orderModal, trackingNo: e.target.value })}
              />
              <TextField
                size="small"
                label="Remarks"
                value={orderModal?.remarks || ''}
                onChange={(e) => setOrderModal({ ...orderModal, remarks: e.target.value })}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setOrderModal(null)} sx={{ textTransform: 'none' }}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ textTransform: 'none', fontWeight: 700 }}>Save Order</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default FranchiseManagement;
