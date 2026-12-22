/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Typography,
  IconButton,
  Drawer,
  Badge,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Tooltip,
  Avatar,
  Chip,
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
import CakeIcon from '@mui/icons-material/Cake';
import niictLogo from '../../assets/logo.jpg';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';
import { getBirthdayBreakdown } from '../../utils/studentBirthdayUtils';

const SIDEBAR_GROUPS = [
  {
    title: 'CENTRE',
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', matchPath: '/admin/dashboard', icon: <DashboardIcon sx={{ fontSize: 18 }} /> },
      { label: 'New Student', path: '/admin/fees?view=students', matchFeeView: 'students', icon: <PersonAddIcon sx={{ fontSize: 18 }} /> },
      { label: 'Enquiry', path: '/admin/enquiries', matchPath: '/admin/enquiries', icon: <HowToRegIcon sx={{ fontSize: 18 }} /> },
      { label: 'Receipts (2/A4)', path: '/admin/fees?view=receipts', matchFeeView: 'receipts', icon: <ReceiptLongIcon sx={{ fontSize: 18 }} /> },
      { label: 'Fee Ledger', path: '/admin/fees?view=ledger', matchFeeView: 'ledger', icon: <PaymentsIcon sx={{ fontSize: 18 }} /> },
      { label: 'Monthly Due List', path: '/admin/fees?view=dues', matchFeeView: 'dues', icon: <CalendarMonthIcon sx={{ fontSize: 18 }} /> },
      { label: 'Fees (Invoices)', path: '/admin/fees', matchFeeView: 'invoices', icon: <AccountBalanceWalletIcon sx={{ fontSize: 18 }} /> },
      { label: 'Timetable', path: '/admin/schedules', matchPath: '/admin/schedules', icon: <CalendarMonthIcon sx={{ fontSize: 18 }} /> },
      { label: 'Add Student & Invoice', path: '/admin/fees?action=new-student', action: 'new-student', matchPath: '/admin/add-student-action', icon: <PersonAddIcon sx={{ fontSize: 18 }} /> },
      { label: 'New Invoice', path: '/admin/fees?action=new-invoice', action: 'new-invoice', matchPath: '/admin/new-invoice-action', icon: <AddIcon sx={{ fontSize: 18 }} /> },
      { label: 'Generate Invoices', path: '/admin/fees?action=generate-invoices', action: 'generate-invoices', matchPath: '/admin/generate-invoices-action', icon: <AutoAwesomeMotionIcon sx={{ fontSize: 18 }} /> },
      { label: 'Refresh Fee Data', path: '/admin/fees?action=refresh', action: 'refresh-fees', matchPath: '/admin/refresh-fees-action', icon: <RefreshIcon sx={{ fontSize: 18 }} /> }
    ]
  },
  {
    title: 'ACADEMICS',
    items: [
      { label: 'Online Exam Panel', path: '/admin/exams', matchPath: '/admin/exams', icon: <QuizIcon sx={{ fontSize: 18 }} /> },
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

  // Notification Bell & Help Menus
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [helpAnchor, setHelpAnchor] = useState(null);
  const [alertsData, setAlertsData] = useState({
    overdueCount: 0,
    overdueTotal: 0,
    unlinkedCount: 0,
    pendingFranchises: 0,
    birthdaysTodayCount: 0,
    birthdayNames: ''
  });

  // Refresh alert counts on route navigation
  useEffect(() => {
    let active = true;
    const fetchAlerts = async () => {
      try {
        const [invResp, unlinked, stuList, franResp] = await Promise.all([
          feeApi.getInvoices().catch(() => null),
          feeApi.getUnlinkedAdmissions().catch(() => []),
          feeApi.getStudents().catch(() => []),
          fetch(`${import.meta.env.VITE_API_BASE_URL || (import.meta.env.MODE === 'production' ? 'https://niictbackend.onrender.com' : 'http://localhost:5000')}/api/franchise`)
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => [])
        ]);
        if (!active) return;
        const { todayBirthdays } = getBirthdayBreakdown([stuList, unlinked], 0);
        setAlertsData({
          overdueCount: invResp?.kpis?.overdueCount || 0,
          overdueTotal: invResp?.kpis?.overdueTotal || 0,
          unlinkedCount: Array.isArray(unlinked) ? unlinked.length : 0,
          pendingFranchises: Array.isArray(franResp) ? franResp.filter((f) => f.status === 'pending').length : 0,
          birthdaysTodayCount: todayBirthdays.length,
          birthdayNames: todayBirthdays.map((b) => b.name).join(', ')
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

  const currentFeeView = useMemo(() => {
    if (location.pathname !== '/admin/fees') return null;
    const sp = new URLSearchParams(location.search);
    return sp.get('view') || 'invoices';
  }, [location.pathname, location.search]);

  const currentPageTitle = useMemo(() => {
    if (location.pathname === '/admin/fees') {
      const viewTitles = {
        invoices: 'Fees & Invoices',
        ledger: 'Fee Ledger',
        dues: 'Monthly Due List',
        students: 'New Student',
        receipts: 'Official Receipts (2/A4)',
        courses: 'Course Fee Plans',
        reports: 'Fee Reports'
      };
      return viewTitles[currentFeeView] || 'Fee Management';
    }
    const matched = ALL_NAV_ITEMS.find((item) => !item.matchFeeView && item.matchPath === location.pathname);
    return matched ? matched.label : 'NIICT Admin Portal';
  }, [location.pathname, currentFeeView]);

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

  const totalAlerts =
    alertsData.overdueCount +
    alertsData.unlinkedCount +
    alertsData.pendingFranchises +
    alertsData.birthdaysTodayCount;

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
        {/* Slim Top Header Bar */}
        <Box
          component="header"
          sx={{
            height: 50,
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
          {/* Left: Sidebar Toggle + Active Page Title */}
          <Box display="flex" alignItems="center" gap={1.2}>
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
            <Divider orientation="vertical" flexItem sx={{ my: 1.2, display: { xs: 'none', sm: 'block' } }} />
            <Typography
              variant="subtitle2"
              fontWeight={800}
              sx={{ color: '#0F172A', fontSize: '0.92rem', letterSpacing: '-0.01em' }}
            >
              {currentPageTitle}
            </Typography>
          </Box>

          {/* Right: Birthday Pill + Help + Alerts Bell + Brand Lockup */}
          <Box display="flex" alignItems="center" gap={1}>

            {alertsData.birthdaysTodayCount > 0 && (
              <Tooltip title={`Today's Birthday: ${alertsData.birthdayNames} — Wish & ask for Party!`}>
                <Chip
                  size="small"
                  clickable
                  icon={<CakeIcon sx={{ fontSize: 15, color: '#E11D48 !important' }} />}
                  label={`${alertsData.birthdaysTodayCount} Birthday Today`}
                  onClick={() => navigate('/admin/fees?view=students')}
                  sx={{
                    fontWeight: 800,
                    fontSize: '0.73rem',
                    bgcolor: '#FFF1F2',
                    color: '#BE123C',
                    border: '1px solid #FDA4AF',
                    '&:hover': { bgcolor: '#FFE4E6' }
                  }}
                />
              </Tooltip>
            )}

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
          <ListItemText primary="Fee Invoices & 2/A4 Print" secondary="Manage billing & receipts" primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 600 }} secondaryTypographyProps={{ fontSize: '0.72rem' }} />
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
            navigate('/admin/fees?view=students');
          }}
        >
          <ListItemIcon><CakeIcon fontSize="small" sx={{ color: '#E11D48' }} /></ListItemIcon>
          <ListItemText
            primary={`${alertsData.birthdaysTodayCount} Birthday${alertsData.birthdaysTodayCount === 1 ? '' : 's'} Today`}
            secondary={alertsData.birthdaysTodayCount > 0 ? alertsData.birthdayNames : 'No student birthdays today'}
            primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 700, color: alertsData.birthdaysTodayCount > 0 ? '#BE123C' : '#0F172A' }}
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
