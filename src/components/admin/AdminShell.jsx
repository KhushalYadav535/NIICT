/* eslint-disable react/prop-types */
import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Button,
  Typography,
  IconButton,
  Drawer,
  TextField,
  InputAdornment,
  Chip,
  Badge,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Tooltip,
  Avatar,
  Paper,
  ClickAwayListener,
  CircularProgress,
  useMediaQuery,
  useTheme
} from '@mui/material';

import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import SchoolIcon from '@mui/icons-material/School';
import PaymentsIcon from '@mui/icons-material/Payments';
import AssessmentIcon from '@mui/icons-material/Assessment';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import StoreIcon from '@mui/icons-material/Store';
import DescriptionIcon from '@mui/icons-material/Description';
import QuizIcon from '@mui/icons-material/Quiz';
import ForumIcon from '@mui/icons-material/Forum';
import ViewCarouselIcon from '@mui/icons-material/ViewCarousel';
import WorkIcon from '@mui/icons-material/Work';
import NewspaperIcon from '@mui/icons-material/Newspaper';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import LogoutIcon from '@mui/icons-material/Logout';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import AutoAwesomeMotionIcon from '@mui/icons-material/AutoAwesomeMotion';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import niictLogo from '../../assets/logo.jpg';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';

const SIDEBAR_GROUPS = [
  {
    title: 'CENTRE',
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', matchPath: '/admin/dashboard', icon: <DashboardIcon sx={{ fontSize: 18 }} /> },
      { label: 'Students', path: '/admin/fees?view=students', matchFeeView: 'students', icon: <PeopleAltIcon sx={{ fontSize: 18 }} /> },
      { label: 'Timetable', path: '/admin/schedules', matchPath: '/admin/schedules', icon: <CalendarMonthIcon sx={{ fontSize: 18 }} /> },
      { label: 'Fees (Invoices)', path: '/admin/fees', matchFeeView: 'invoices', icon: <AccountBalanceWalletIcon sx={{ fontSize: 18 }} /> },
      { label: 'Monthly Due List', path: '/admin/fees?view=dues', matchFeeView: 'dues', icon: <CalendarMonthIcon sx={{ fontSize: 18 }} /> },
      { label: 'Receipts (2/A4)', path: '/admin/fees?view=receipts', matchFeeView: 'receipts', icon: <ReceiptLongIcon sx={{ fontSize: 18 }} /> },
      { label: 'Admissions', path: '/admin/dashboard', matchPath: '/admin/admissions-alias', icon: <HowToRegIcon sx={{ fontSize: 18 }} /> },
      { label: 'Add Student & Invoice', path: '/admin/fees?action=new-student', action: 'new-student', matchPath: '/admin/add-student-action', icon: <PersonAddIcon sx={{ fontSize: 18 }} /> },
      { label: 'New Invoice', path: '/admin/fees?action=new-invoice', action: 'new-invoice', matchPath: '/admin/new-invoice-action', icon: <AddIcon sx={{ fontSize: 18 }} /> },
      { label: 'Generate Invoices', path: '/admin/fees?action=generate-invoices', action: 'generate-invoices', matchPath: '/admin/generate-invoices-action', icon: <AutoAwesomeMotionIcon sx={{ fontSize: 18 }} /> },
      { label: 'Refresh Fee Data', path: '/admin/fees?action=refresh', action: 'refresh-fees', matchPath: '/admin/refresh-fees-action', icon: <RefreshIcon sx={{ fontSize: 18 }} /> }
    ]
  },
  {
    title: 'ACADEMICS',
    items: [
      { label: 'Courses', path: '/admin/courses', matchPath: '/admin/courses', icon: <SchoolIcon sx={{ fontSize: 18 }} /> },
      { label: 'Course Fee Plans', path: '/admin/fees?view=courses', matchFeeView: 'courses', icon: <PaymentsIcon sx={{ fontSize: 18 }} /> },
      { label: 'Fee Reports', path: '/admin/fees?view=reports', matchFeeView: 'reports', icon: <AssessmentIcon sx={{ fontSize: 18 }} /> },
      { label: 'GK Competition', path: '/admin/competition', matchPath: '/admin/competition', icon: <EmojiEventsIcon sx={{ fontSize: 18 }} /> },
      { label: 'Franchise', path: '/admin/franchise', matchPath: '/admin/franchise', icon: <StoreIcon sx={{ fontSize: 18 }} /> }
    ]
  },
  {
    title: 'TEACHING',
    items: [
      { label: 'Content & Papers', path: '/admin/papers', matchPath: '/admin/papers', icon: <DescriptionIcon sx={{ fontSize: 18 }} /> },
      { label: 'Tests', path: '/admin/tests', matchPath: '/admin/tests', icon: <QuizIcon sx={{ fontSize: 18 }} /> },
      { label: 'Results', path: '/admin/results', matchPath: '/admin/results', icon: <EmojiEventsIcon sx={{ fontSize: 18 }} /> },
      { label: 'Doubt Forum', path: '/admin/doubts', matchPath: '/admin/doubts', icon: <ForumIcon sx={{ fontSize: 18 }} /> },
      { label: 'Mentors', path: '/admin/mentors', matchPath: '/admin/mentors', icon: <PeopleAltIcon sx={{ fontSize: 18 }} /> },
      { label: 'Flashcards', path: '/admin/flashcards', matchPath: '/admin/flashcards', icon: <ViewCarouselIcon sx={{ fontSize: 18 }} /> },
      { label: 'Jobs & News', path: '/admin/jobs', matchPath: '/admin/jobs', icon: <WorkIcon sx={{ fontSize: 18 }} /> },
      { label: 'News & Updates', path: '/admin/news', matchPath: '/admin/news', icon: <NewspaperIcon sx={{ fontSize: 18 }} /> }
    ]
  }
];

const ALL_NAV_ITEMS = SIDEBAR_GROUPS.flatMap((g) => g.items);

const AdminShell = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Global Ctrl+K Search State
  const searchRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState({ invoices: [], students: [] });

  // Notification Bell & Help Menus
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [helpAnchor, setHelpAnchor] = useState(null);
  const [alertsData, setAlertsData] = useState({ overdueCount: 0, overdueTotal: 0, unlinkedCount: 0, pendingFranchises: 0 });

  // Ctrl + K global shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Refresh alert counts on route navigation
  useEffect(() => {
    let active = true;
    const fetchAlerts = async () => {
      try {
        const [invResp, unlinked, franResp] = await Promise.all([
          feeApi.getInvoices().catch(() => null),
          feeApi.getUnlinkedAdmissions().catch(() => []),
          fetch(`${import.meta.env.VITE_API_BASE_URL || (import.meta.env.MODE === 'production' ? 'https://niictbackend.onrender.com' : 'http://localhost:5000')}/api/franchise`)
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => [])
        ]);
        if (!active) return;
        setAlertsData({
          overdueCount: invResp?.kpis?.overdueCount || 0,
          overdueTotal: invResp?.kpis?.overdueTotal || 0,
          unlinkedCount: Array.isArray(unlinked) ? unlinked.length : 0,
          pendingFranchises: Array.isArray(franResp) ? franResp.filter((f) => f.status === 'pending').length : 0
        });
      } catch {
        // ignore silent header poll failure
      }
    };
    fetchAlerts();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  // Live debounced search across invoices & students
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults({ invoices: [], students: [] });
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const [invResp, lookupResp] = await Promise.all([
          feeApi.getInvoices({ search: q }).catch(() => ({ invoices: [] })),
          feeApi.lookupStudents(q).catch(() => ({ feeStudents: [] }))
        ]);
        if (cancelled) return;
        setSearchResults({
          invoices: (invResp?.invoices || []).slice(0, 5),
          students: (lookupResp?.feeStudents || []).slice(0, 5)
        });
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const matchedModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_NAV_ITEMS.slice(0, 5);
    return ALL_NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 5);
  }, [searchQuery]);

  const currentFeeView = useMemo(() => {
    if (location.pathname !== '/admin/fees') return null;
    const sp = new URLSearchParams(location.search);
    return sp.get('view') || 'invoices';
  }, [location.pathname, location.search]);

  const isNavItemActive = (item) => {
    if (item.matchFeeView) {
      return location.pathname === '/admin/fees' && currentFeeView === item.matchFeeView;
    }
    return location.pathname === item.matchPath;
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out of Admin Portal?')) {
      localStorage.removeItem('adminToken');
      navigate('/admin-login');
    }
  };

  const handleNavClick = (item) => {
    const targetPath = typeof item === 'string' ? item : item.path;
    if (typeof item === 'object' && item.action && location.pathname === '/admin/fees') {
      window.dispatchEvent(new CustomEvent('niict-fees-action', { detail: item.action }));
    } else {
      navigate(targetPath);
    }
    if (!isDesktop) setMobileOpen(false);
  };

  const totalAlerts = alertsData.overdueCount + alertsData.unlinkedCount + alertsData.pendingFranchises;

  const renderSidebarContent = (isMini) => (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(180deg, #0D2D6E 0%, #0A255E 65%, #071D4B 100%)',
        color: '#FFFFFF',
        userSelect: 'none'
      }}
    >
      {/* Top Academy Identity */}
      <Box
        onClick={() => handleNavClick('/admin/dashboard')}
        sx={{
          px: isMini ? 1.5 : 2.2,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isMini ? 'center' : 'flex-start',
          gap: 1.4,
          cursor: 'pointer',
          borderBottom: '1px solid rgba(255,255,255,0.08)'
        }}
      >
        <Avatar
          src={niictLogo}
          alt="NIICT"
          sx={{
            width: 36,
            height: 36,
            borderRadius: '10px',
            border: '2px solid #34D399',
            backgroundColor: '#FFFFFF'
          }}
        />
        {!isMini && (
          <Box minWidth={0}>
            <Typography variant="subtitle2" fontWeight={800} color="#FFFFFF" noWrap sx={{ lineHeight: 1.2 }}>
              NIICT Academy
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: '#38BDF8',
                fontWeight: 800,
                fontSize: '0.62rem',
                letterSpacing: '0.08em',
                display: 'block'
              }}
            >
              INSTITUTE ADMIN
            </Typography>
          </Box>
        )}
      </Box>

      {/* Scrollable Navigation Groups */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: isMini ? 1 : 1.5,
          py: 1.5,
          '&::-webkit-scrollbar': { width: 5 },
          '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 4 }
        }}
      >
        {SIDEBAR_GROUPS.map((group) => (
          <Box key={group.title} mb={2}>
            {!isMini && (
              <Typography
                component="div"
                sx={{
                  px: 1.4,
                  mb: 0.7,
                  fontSize: '0.64rem',
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  color: 'rgba(255,255,255,0.58)'
                }}
              >
                {group.title}
              </Typography>
            )}

            <Box display="flex" flexDirection="column" gap={0.4}>
              {group.items.map((item) => {
                const active = isNavItemActive(item);
                const btn = (
                  <Box
                    key={item.label}
                    onClick={() => handleNavClick(item)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isMini ? 'center' : 'flex-start',
                      gap: 1.4,
                      px: isMini ? 1 : 1.5,
                      py: 0.95,
                      borderRadius: '10px',
                      cursor: 'pointer',
                      transition: 'all 0.16s ease',
                      background: active
                        ? 'linear-gradient(90deg, #10B981 0%, #0EA5E9 55%, #2563EB 100%)'
                        : 'transparent',
                      color: active ? '#FFFFFF' : 'rgba(226,232,240,0.82)',
                      boxShadow: active ? '0 4px 14px rgba(16, 185, 129, 0.25)' : 'none',
                      fontWeight: active ? 700 : 500,
                      '&:hover': {
                        background: active
                          ? 'linear-gradient(90deg, #10B981 0%, #0EA5E9 55%, #2563EB 100%)'
                          : 'rgba(255,255,255,0.08)',
                        color: '#FFFFFF'
                      }
                    }}
                  >
                    <Box sx={{ display: 'flex', color: active ? '#FFFFFF' : 'rgba(255,255,255,0.82)' }}>
                      {item.icon}
                    </Box>
                    {!isMini && (
                      <Typography
                        variant="body2"
                        component="span"
                        noWrap
                        sx={{
                          color: active ? '#FFFFFF' : 'rgba(255,255,255,0.9)',
                          fontWeight: active ? 700 : 500,
                          fontSize: '0.84rem',
                          lineHeight: 1.3
                        }}
                      >
                        {item.label}
                      </Typography>
                    )}
                  </Box>
                );

                return isMini ? (
                  <Tooltip key={item.label} title={item.label} placement="right">
                    {btn}
                  </Tooltip>
                ) : (
                  btn
                );
              })}
            </Box>
          </Box>
        ))}
      </Box>

      {/* Bottom Profile + Logout Strip */}
      <Box
        sx={{
          p: isMini ? 1.2 : 1.8,
          borderTop: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isMini ? 'center' : 'space-between',
          gap: 1,
          backgroundColor: 'rgba(4, 15, 42, 0.35)'
        }}
      >
        <Box display="flex" alignItems="center" gap={1.2} minWidth={0}>
          <Avatar
            sx={{
              width: 34,
              height: 34,
              bgcolor: '#06B6D4',
              color: '#082F49',
              fontWeight: 800,
              fontSize: '0.78rem'
            }}
          >
            NA
          </Avatar>
          {!isMini && (
            <Box minWidth={0}>
              <Typography variant="caption" sx={{ color: '#FFFFFF', fontWeight: 700 }} display="block" noWrap>
                NIICT Admin
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)', fontSize: '0.68rem' }} display="block" noWrap>
                Admin &bull; Accounts
              </Typography>
            </Box>
          )}
        </Box>
        {!isMini && (
          <Tooltip title="Logout">
            <IconButton size="small" onClick={handleLogout} sx={{ color: 'rgba(255,255,255,0.75)', '&:hover': { color: '#FCA5A5' } }}>
              <LogoutIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F8FAFC' }}>
      {/* Desktop Sticky Sidebar */}
      {isDesktop && (
        <Box
          component="aside"
          sx={{
            width: collapsed ? 72 : 236,
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            height: '100vh',
            transition: 'width 0.2s ease',
            zIndex: 1150,
            boxShadow: '2px 0 12px rgba(15, 23, 42, 0.08)'
          }}
        >
          {renderSidebarContent(collapsed)}
        </Box>
      )}

      {/* Mobile Drawer */}
      {!isDesktop && (
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          PaperProps={{ sx: { width: 248, borderRight: 'none' } }}
        >
          {renderSidebarContent(false)}
        </Drawer>
      )}

      {/* Right Main Area */}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Screenshot Top Header Bar */}
        <Box
          component="header"
          sx={{
            height: 60,
            px: { xs: 1.5, sm: 3 },
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            position: 'sticky',
            top: 0,
            zIndex: 1100
          }}
        >
          {/* Left: Sidebar Toggle */}
          <Box display="flex" alignItems="center" gap={1}>
            <Tooltip title={isDesktop ? (collapsed ? 'Expand Sidebar' : 'Collapse Sidebar') : 'Open Menu'}>
              <IconButton
                size="small"
                onClick={() => (isDesktop ? setCollapsed((p) => !p) : setMobileOpen(true))}
                sx={{ color: '#475569', '&:hover': { backgroundColor: '#F1F5F9', color: '#0F172A' } }}
              >
                {isDesktop ? (
                  collapsed ? <MenuIcon fontSize="small" /> : <MenuOpenIcon fontSize="small" />
                ) : (
                  <MenuIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>
          </Box>

          {/* Center: Ctrl + K Global Search */}
          <ClickAwayListener onClickAway={() => setSearchOpen(false)}>
            <Box sx={{ position: 'relative', flex: '0 1 440px', width: '100%' }}>
              <TextField
                inputRef={searchRef}
                fullWidth
                size="small"
                placeholder="Search students, invoices, courses..."
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#94A3B8', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      {searching ? (
                        <CircularProgress size={14} sx={{ mr: 0.5 }} />
                      ) : (
                        <Chip
                          size="small"
                          label="Ctrl K"
                          sx={{
                            height: 20,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            backgroundColor: '#FFFFFF',
                            color: '#64748B',
                            border: '1px solid #CBD5E1',
                            borderRadius: '6px'
                          }}
                        />
                      )}
                    </InputAdornment>
                  ),
                  sx: {
                    backgroundColor: '#F8FAFC',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    '& fieldset': { borderColor: '#E2E8F0' },
                    '&:hover fieldset': { borderColor: '#CBD5E1' },
                    '&.Mui-focused fieldset': { borderColor: '#2563EB' }
                  }
                }}
              />

              {searchOpen && (
                <Paper
                  elevation={8}
                  sx={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    zIndex: 1300,
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    maxHeight: 380,
                    overflowY: 'auto',
                    p: 1
                  }}
                >
                  {searchResults.invoices.length > 0 && (
                    <Box mb={1}>
                      <Typography variant="caption" fontWeight={800} color="#64748B" px={1.2}>
                        INVOICES
                      </Typography>
                      {searchResults.invoices.map((inv) => (
                        <MenuItem
                          key={inv._id}
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`/admin/fees?search=${encodeURIComponent(inv.invoiceNumber)}`);
                          }}
                          sx={{ borderRadius: '8px', py: 0.7 }}
                        >
                          <ListItemIcon><ReceiptLongIcon fontSize="small" color="primary" /></ListItemIcon>
                          <ListItemText
                            primary={`${inv.invoiceNumber} — ${inv.studentName}`}
                            secondary={`${inv.billingMonth} • Total ${formatINR(inv.totalAmount)} • ${inv.effectiveStatus?.toUpperCase()}`}
                            primaryTypographyProps={{ fontSize: '0.83rem', fontWeight: 700 }}
                            secondaryTypographyProps={{ fontSize: '0.72rem' }}
                          />
                        </MenuItem>
                      ))}
                    </Box>
                  )}

                  {searchResults.students.length > 0 && (
                    <Box mb={1}>
                      <Typography variant="caption" fontWeight={800} color="#64748B" px={1.2}>
                        STUDENTS (ROLL NO LOOKUP)
                      </Typography>
                      {searchResults.students.map((stu) => (
                        <MenuItem
                          key={stu._id}
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(`/admin/fees?view=students&roll=${encodeURIComponent(stu.rollNumber)}`);
                          }}
                          sx={{ borderRadius: '8px', py: 0.7 }}
                        >
                          <ListItemIcon><PeopleAltIcon fontSize="small" sx={{ color: '#059669' }} /></ListItemIcon>
                          <ListItemText
                            primary={`${stu.rollNumber} — ${stu.studentName}`}
                            secondary={`S/O ${stu.fatherName || 'N/A'} • ${stu.courseName}`}
                            primaryTypographyProps={{ fontSize: '0.83rem', fontWeight: 700 }}
                            secondaryTypographyProps={{ fontSize: '0.72rem' }}
                          />
                        </MenuItem>
                      ))}
                    </Box>
                  )}

                  <Box>
                    <Typography variant="caption" fontWeight={800} color="#64748B" px={1.2}>
                      QUICK PAGES
                    </Typography>
                    {matchedModules.map((mod) => (
                      <MenuItem
                        key={mod.label}
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(mod.path);
                        }}
                        sx={{ borderRadius: '8px', py: 0.7 }}
                      >
                        <ListItemIcon sx={{ minWidth: 32, color: '#475569' }}>{mod.icon}</ListItemIcon>
                        <ListItemText primary={mod.label} primaryTypographyProps={{ fontSize: '0.83rem', fontWeight: 600 }} />
                      </MenuItem>
                    ))}
                  </Box>
                </Paper>
              )}
            </Box>
          </ClickAwayListener>

          {/* Right: Quick Add Student & Invoice + Help + Alerts Bell + Brand Lockup */}
          <Box display="flex" alignItems="center" gap={1}>
            <Tooltip title="Direct Add New Student & Fee Invoice">
              <Button
                variant="contained"
                size="small"
                startIcon={<PersonAddIcon sx={{ fontSize: 16 }} />}
                onClick={() => navigate('/admin/fees?action=new-student')}
                sx={{
                  backgroundColor: '#059669',
                  color: '#FFFFFF',
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  borderRadius: '9px',
                  px: { xs: 1.2, sm: 1.7 },
                  py: 0.6,
                  boxShadow: '0 2px 8px rgba(5, 150, 105, 0.22)',
                  whiteSpace: 'nowrap',
                  '&:hover': { backgroundColor: '#047857' }
                }}
              >
                <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                  Add Student &amp; Invoice
                </Box>
                <Box component="span" sx={{ display: { xs: 'inline', md: 'none' } }}>
                  Add
                </Box>
              </Button>
            </Tooltip>

            <Tooltip title="Shortcuts & Public Site">
              <IconButton size="small" onClick={(e) => setHelpAnchor(e.currentTarget)} sx={{ color: '#64748B' }}>
                <HelpOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title="Overdue Fees & Admission Alerts">
              <IconButton size="small" onClick={(e) => setNotifAnchor(e.currentTarget)} sx={{ color: '#64748B' }}>
                <Badge badgeContent={totalAlerts} color="error" max={99}>
                  <NotificationsNoneIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            <Divider orientation="vertical" flexItem sx={{ mx: 0.5, my: 1.5, display: { xs: 'none', sm: 'block' } }} />

            <Box
              onClick={() => navigate('/admin/dashboard')}
              sx={{
                display: { xs: 'none', sm: 'flex' },
                alignItems: 'center',
                gap: 0.8,
                cursor: 'pointer',
                pl: 0.5
              }}
            >
              <AutoAwesomeIcon sx={{ color: '#2563EB', fontSize: 20 }} />
              <Typography
                variant="subtitle1"
                fontWeight={800}
                sx={{
                  background: 'linear-gradient(90deg, #0F2B6B 0%, #2563EB 55%, #10B981 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.02em'
                }}
              >
                NIICT
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Page Content */}
        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          {children}
        </Box>
      </Box>

      {/* Help Menu */}
      <Menu
        anchorEl={helpAnchor}
        open={Boolean(helpAnchor)}
        onClose={() => setHelpAnchor(null)}
        PaperProps={{ sx: { borderRadius: '12px', minWidth: 230, mt: 1 } }}
      >
        <MenuItem onClick={() => { setHelpAnchor(null); window.open('/', '_blank'); }}>
          <ListItemIcon><OpenInNewIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary="Open Public Website" primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 600 }} />
        </MenuItem>
        <MenuItem onClick={() => { setHelpAnchor(null); navigate('/admin/fees'); }}>
          <ListItemIcon><ReceiptLongIcon fontSize="small" color="primary" /></ListItemIcon>
          <ListItemText primary="Fee Invoices & 2/A4 Print" secondary="Shortcut: Ctrl + K to search" primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 600 }} secondaryTypographyProps={{ fontSize: '0.72rem' }} />
        </MenuItem>
      </Menu>

      {/* Alerts Menu */}
      <Menu
        anchorEl={notifAnchor}
        open={Boolean(notifAnchor)}
        onClose={() => setNotifAnchor(null)}
        PaperProps={{ sx: { borderRadius: '12px', minWidth: 270, mt: 1 } }}
      >
        <Typography variant="caption" fontWeight={800} color="#64748B" sx={{ px: 2, py: 0.8, display: 'block' }}>
          FEE &amp; ADMISSION ALERTS
        </Typography>
        <MenuItem
          onClick={() => {
            setNotifAnchor(null);
            navigate('/admin/fees?status=overdue');
          }}
        >
          <ListItemIcon><WarningAmberIcon fontSize="small" color="error" /></ListItemIcon>
          <ListItemText
            primary={`${alertsData.overdueCount} Overdue Invoice${alertsData.overdueCount === 1 ? '' : 's'}`}
            secondary={alertsData.overdueCount > 0 ? `Pending ${formatINR(alertsData.overdueTotal)}` : 'No overdue fees'}
            primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 700 }}
            secondaryTypographyProps={{ fontSize: '0.73rem' }}
          />
        </MenuItem>
        <MenuItem
          onClick={() => {
            setNotifAnchor(null);
            navigate('/admin/fees?view=students');
          }}
        >
          <ListItemIcon><PersonAddIcon fontSize="small" color="primary" /></ListItemIcon>
          <ListItemText
            primary={`${alertsData.unlinkedCount} Online Admission${alertsData.unlinkedCount === 1 ? '' : 's'}`}
            secondary={alertsData.unlinkedCount > 0 ? 'Ready to import into Fees' : 'All admissions linked'}
            primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 700 }}
            secondaryTypographyProps={{ fontSize: '0.73rem' }}
          />
        </MenuItem>
        <MenuItem
          onClick={() => {
            setNotifAnchor(null);
            navigate('/admin/franchise');
          }}
        >
          <ListItemIcon><StoreIcon fontSize="small" sx={{ color: '#EA580C' }} /></ListItemIcon>
          <ListItemText
            primary={`${alertsData.pendingFranchises} Pending Franchise${alertsData.pendingFranchises === 1 ? '' : 's'}`}
            secondary={alertsData.pendingFranchises > 0 ? 'Awaiting Admin approval' : 'No pending centers'}
            primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 700 }}
            secondaryTypographyProps={{ fontSize: '0.73rem' }}
          />
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default AdminShell;
