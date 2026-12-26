import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Chip,
  Avatar,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  ToggleButtonGroup,
  ToggleButton,
  Divider,
  IconButton,
  InputAdornment
} from '@mui/material';
import LoginIcon from '@mui/icons-material/Login';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import BookmarkRoundedIcon from '@mui/icons-material/BookmarkRounded';
import BookmarkBorderRoundedIcon from '@mui/icons-material/BookmarkBorderRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import TranslateRoundedIcon from '@mui/icons-material/TranslateRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import BackspaceOutlinedIcon from '@mui/icons-material/BackspaceOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import niictLogo from '../assets/logo.jpg';
import { examApi } from '../utils/examApi';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const LOGIN_WAIT_SECONDS = 10 * 60; // 10 minutes wait timer after login

// Scoped typography & light-theme atelier design tokens
const FONT_SANS = '"Plus Jakarta Sans", "Noto Sans Devanagari", "Poppins", system-ui, sans-serif';
const FONT_HI = '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
const FONT_SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

const SURFACE_BG = '#F7F8FC';
const INK = '#0B1220';
const INK_SECONDARY = '#475569';
const INK_MUTED = '#7A869A';
const INK_HI = '#1E3A8A';
const HAIRLINE = '#E4E9F2';
const COBALT = '#1D4ED8';
const COBALT_SOFT = '#EFF5FF';
const EMERALD = '#059669';
const EMERALD_SOFT = '#ECFDF5';
const ROSE = '#E11D48';
const ROSE_SOFT = '#FFF1F2';
const VIOLET = '#7C3AED';
const VIOLET_SOFT = '#F5F3FF';
const AMBER = '#D97706';
const AMBER_SOFT = '#FFFBEB';

const PAPER_SHADOW =
  '0 1px 2px rgba(11, 18, 32, 0.03), 0 12px 32px -14px rgba(11, 18, 32, 0.09), 0 28px 60px -28px rgba(29, 78, 216, 0.08)';
const CARD_SHADOW_SOFT =
  '0 1px 2px rgba(11, 18, 32, 0.03), 0 10px 26px -14px rgba(11, 18, 32, 0.08)';

const formatDobDisplay = (val) => {
  if (!val) return '—';
  const dt = new Date(val);
  if (isNaN(dt.getTime())) return String(val);
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const formatCountdown = (totalSeconds) => {
  const s = Math.max(0, Number(totalSeconds) || 0);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const pad2 = (n) => String(Math.max(0, n)).padStart(2, '0');

// Scoped keyframes + ultra-clean scrollbar rules strictly inside ExamPortal
const ExamStyles = () => (
  <style>{`
    @keyframes epRise {
      from { opacity: 0; transform: translateY(16px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes epQuestionIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes epPop {
      0% { transform: scale(0.65); opacity: 0; }
      70% { transform: scale(1.08); opacity: 1; }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes epBeacon {
      0%, 100% { transform: scale(1); opacity: 0.55; }
      50% { transform: scale(1.75); opacity: 0; }
    }
    @keyframes epLiveDot {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.35; transform: scale(0.8); }
    }
    @keyframes epSealSpin {
      from { opacity: 0; transform: scale(0.82) rotate(-8deg); }
      to { opacity: 1; transform: scale(1) rotate(0deg); }
    }
    .ep-root {
      font-family: ${FONT_SANS};
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    .ep-scroll::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .ep-scroll::-webkit-scrollbar-track {
      background: transparent;
    }
    .ep-scroll::-webkit-scrollbar-thumb {
      background: #D5DCE8;
      border-radius: 999px;
    }
    .ep-scroll::-webkit-scrollbar-thumb:hover {
      background: #B4C0D4;
    }
    .ep-architect-bg {
      background-color: ${SURFACE_BG};
      background-image:
        radial-gradient(960px 580px at 8% -8%, rgba(37, 99, 235, 0.085), transparent 62%),
        radial-gradient(760px 500px at 94% 6%, rgba(217, 119, 6, 0.06), transparent 58%),
        radial-gradient(780px 520px at 82% 106%, rgba(5, 150, 105, 0.055), transparent 60%);
    }
    .ep-dot-layer {
      background-image: radial-gradient(rgba(15, 23, 42, 0.075) 1px, transparent 1px);
      background-size: 28px 28px;
      mask-image: radial-gradient(ellipse 85% 75% at 50% 45%, black 32%, transparent 88%);
      -webkit-mask-image: radial-gradient(ellipse 85% 75% at 50% 45%, black 32%, transparent 88%);
    }
    .ep-grid-layer {
      background-image:
        linear-gradient(rgba(15, 23, 42, 0.032) 1px, transparent 1px),
        linear-gradient(90deg, rgba(15, 23, 42, 0.032) 1px, transparent 1px);
      background-size: 56px 56px;
      mask-image: radial-gradient(ellipse 80% 70% at 50% 48%, black 25%, transparent 82%);
      -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 48%, black 25%, transparent 82%);
    }
    .ep-kbd {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      font-family: ${FONT_MONO};
      font-size: 10px;
      font-weight: 600;
      color: #475569;
      background: #FFFFFF;
      border: 1px solid #DDE3EE;
      border-bottom-width: 2px;
      border-radius: 5px;
      line-height: 1;
    }
    @media (prefers-reduced-motion: reduce) {
      .ep-root *, .ep-root *::before, .ep-root *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
      }
    }
  `}</style>
);

// Subtle corner registration marks for the candidate photograph frame
const renderCornerMarks = (color = '#1D4ED8') => (
  <>
    {[
      { top: -5, left: -5, borderTop: `2px solid ${color}`, borderLeft: `2px solid ${color}`, borderTopLeftRadius: '6px' },
      { top: -5, right: -5, borderTop: `2px solid ${color}`, borderRight: `2px solid ${color}`, borderTopRightRadius: '6px' },
      { bottom: -5, left: -5, borderBottom: `2px solid ${color}`, borderLeft: `2px solid ${color}`, borderBottomLeftRadius: '6px' },
      { bottom: -5, right: -5, borderBottom: `2px solid ${color}`, borderRight: `2px solid ${color}`, borderBottomRightRadius: '6px' }
    ].map((pos, i) => (
      <Box
        key={i}
        aria-hidden="true"
        sx={{ position: 'absolute', width: 12, height: 12, pointerEvents: 'none', ...pos }}
      />
    ))}
  </>
);

// Minimal SVG radial gauge for the Question Palette header
const renderProgressRing = (value = 0, size = 46, stroke = 4) => {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E9EEF6" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={clamped >= 100 ? EMERALD : COBALT}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.45s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.3s ease' }}
        />
      </svg>
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: FONT_MONO,
          fontSize: '0.66rem',
          fontWeight: 700,
          color: INK,
          fontVariantNumeric: 'tabular-nums'
        }}
      >
        {Math.round(clamped)}%
      </Box>
    </Box>
  );
};

const ExamPortal = () => {
  // Stage: 'login' | 'login_wait' | 'waiting' | 'exam' | 'submitted'
  const [stage, setStage] = useState('login');
  const [loginWaitSeconds, setLoginWaitSeconds] = useState(LOGIN_WAIT_SECONDS);
  const [loginWaitEndAt, setLoginWaitEndAt] = useState(null);

  // Login Form
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Session & Student Data
  const [candidate, setCandidate] = useState(null);
  const [paperMeta, setPaperMeta] = useState(null);
  const [paper, setPaper] = useState(null);
  const [submittedAt, setSubmittedAt] = useState(null);

  // Exam State
  const [langMode, setLangMode] = useState('both'); // 'both' | 'en' | 'hi'
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [visited, setVisited] = useState(new Set([0]));
  const [markedForReview, setMarkedForReview] = useState([]);
  const [remainingSeconds, setRemainingSeconds] = useState(90 * 60);
  const [startingExam, setStartingExam] = useState(false);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [checkingPermission, setCheckingPermission] = useState(false);
  const [paletteFilter, setPaletteFilter] = useState('all'); // 'all' | 'pending' | 'review'

  const answersRef = useRef(answers);
  const markedRef = useRef(markedForReview);
  answersRef.current = answers;
  markedRef.current = markedForReview;

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await examApi.loginSession({ loginId: loginId.trim(), password: password.trim() });
      setCandidate(res.candidate);

      if (res.status === 'submitted') {
        setSubmittedAt(res.submittedAt || new Date().toISOString());
        setStage('submitted');
        return;
      }

      if (res.status === 'waiting_permission') {
        setPaperMeta(res.paperMeta || null);
        setPaper(null);
        setLoginWaitEndAt(Date.now() + LOGIN_WAIT_SECONDS * 1000);
        setLoginWaitSeconds(LOGIN_WAIT_SECONDS);
        setStage('login_wait');
        return;
      }

      if (res.status === 'ready') {
        setPaper(res.paper);
        setPaperMeta(res.paper);
        setRemainingSeconds(res.remainingSeconds ?? (res.paper?.durationMinutes || 90) * 60);
        setAnswers(res.savedAnswers || {});
        setMarkedForReview(Array.isArray(res.markedForReview) ? res.markedForReview : []);
        setVisited(new Set([0]));
        setCurrentIdx(0);
        setPaletteFilter('all');
        if (res.candidate?.examStatus === 'in_progress') {
          setStage('exam');
        } else {
          setLoginWaitEndAt(Date.now() + LOGIN_WAIT_SECONDS * 1000);
          setLoginWaitSeconds(LOGIN_WAIT_SECONDS);
          setStage('login_wait');
        }
      }
    } catch (err) {
      setAuthError(err.message || 'Login failed. Please check your Registration ID and Password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const refreshPermissionStatus = useCallback(async (silent = false) => {
    if (!candidate?._id) return;
    if (!silent) setCheckingPermission(true);
    try {
      const res = await examApi.checkSessionStatus(candidate._id);
      if (res.candidate) setCandidate(res.candidate);
      if (res.status === 'submitted') {
        setSubmittedAt(res.submittedAt || new Date().toISOString());
        setStage('submitted');
        return;
      }
      if (res.status === 'ready') {
        setPaper(res.paper);
        setPaperMeta(res.paper);
        setRemainingSeconds(res.remainingSeconds ?? (res.paper?.durationMinutes || 90) * 60);
        if (res.savedAnswers) setAnswers(res.savedAnswers);
        if (res.markedForReview) setMarkedForReview(res.markedForReview);
      } else {
        setPaper(null);
        if (res.paperMeta) setPaperMeta(res.paperMeta);
      }
    } catch {
      // ignore poll hiccups
    } finally {
      if (!silent) setCheckingPermission(false);
    }
  }, [candidate?._id]);

  // Poll every 4 seconds while in wait lobby or waiting for Center Manager permission
  useEffect(() => {
    if ((stage !== 'waiting' && stage !== 'login_wait') || !candidate?._id) return undefined;
    const timer = setInterval(() => {
      refreshPermissionStatus(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [stage, candidate?._id, refreshPermissionStatus]);

  // 10-minute post-login countdown timer -> automatically opens next screen on completion
  useEffect(() => {
    if (stage !== 'login_wait' || !loginWaitEndAt) return undefined;
    const syncTimer = () => {
      const rem = Math.max(0, Math.ceil((loginWaitEndAt - Date.now()) / 1000));
      setLoginWaitSeconds(rem);
      if (rem <= 0) {
        setLoginWaitEndAt(null);
        setStage('waiting');
      }
    };
    syncTimer();
    const tick = setInterval(syncTimer, 500);
    return () => clearInterval(tick);
  }, [stage, loginWaitEndAt]);

  const handleStartExam = async () => {
    if (!candidate?._id) return;
    setStartingExam(true);
    setAuthError('');
    try {
      const res = await examApi.startSession(candidate._id);
      if (res.status === 'submitted') {
        setStage('submitted');
        return;
      }
      setCandidate(res.candidate);
      setRemainingSeconds(res.remainingSeconds ?? (paper?.durationMinutes || 90) * 60);
      setVisited(new Set([0]));
      setCurrentIdx(0);
      setPaletteFilter('all');
      setStage('exam');
    } catch (err) {
      setAuthError(err.message || 'Center Manager permission required to start exam.');
      await refreshPermissionStatus(true);
    } finally {
      setStartingExam(false);
    }
  };

  const handleFinalSubmit = useCallback(async () => {
    if (!candidate?._id || submittingExam) return;
    setSubmittingExam(true);
    setConfirmSubmitOpen(false);
    try {
      const res = await examApi.submitSession({
        candidateId: candidate._id,
        answers: answersRef.current,
        markedForReview: markedRef.current
      });
      if (res.candidate) setCandidate(res.candidate);
      setSubmittedAt(res.submittedAt || new Date().toISOString());
      setStage('submitted');
    } catch (err) {
      setAuthError(err.message || 'Failed to submit exam. Please click Submit again.');
    } finally {
      setSubmittingExam(false);
    }
  }, [candidate?._id, submittingExam]);

  // Countdown timer during live exam
  useEffect(() => {
    if (stage !== 'exam') return undefined;
    const tick = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(tick);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [stage, handleFinalSubmit]);

  // Periodic background save every 15 seconds
  useEffect(() => {
    if (stage !== 'exam' || !candidate?._id) return undefined;
    const saver = setInterval(() => {
      examApi.saveSessionProgress({
        candidateId: candidate._id,
        answers: answersRef.current,
        markedForReview: markedRef.current
      }).catch(() => {});
    }, 15000);
    return () => clearInterval(saver);
  }, [stage, candidate?._id]);

  const questions = useMemo(() => paper?.questions || [], [paper]);
  const totalQ = questions.length;
  const activeQ = questions[currentIdx] || null;

  const goToQuestion = useCallback((idx) => {
    if (idx < 0 || idx >= totalQ) return;
    setCurrentIdx(idx);
    setVisited((prev) => {
      if (prev.has(idx)) return prev;
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  }, [totalQ]);

  const handleSelectOption = useCallback((optIdx) => {
    setAnswers((prev) => {
      const next = { ...prev, [String(currentIdx)]: optIdx };
      if (candidate?._id) {
        examApi.saveSessionProgress({
          candidateId: candidate._id,
          answers: next,
          markedForReview: markedRef.current
        }).catch(() => {});
      }
      return next;
    });
  }, [candidate?._id, currentIdx]);

  const handleClearResponse = useCallback(() => {
    setAnswers((prev) => {
      if (prev[String(currentIdx)] === undefined) return prev;
      const next = { ...prev };
      delete next[String(currentIdx)];
      return next;
    });
  }, [currentIdx]);

  const handleMarkAndNext = useCallback(() => {
    setMarkedForReview((prev) => (prev.includes(currentIdx) ? prev : [...prev, currentIdx]));
    if (currentIdx + 1 < totalQ) {
      goToQuestion(currentIdx + 1);
    }
  }, [currentIdx, totalQ, goToQuestion]);

  const handleSaveAndNext = useCallback(() => {
    setMarkedForReview((prev) => prev.filter((x) => x !== currentIdx));
    if (currentIdx + 1 < totalQ) {
      goToQuestion(currentIdx + 1);
    }
  }, [currentIdx, totalQ, goToQuestion]);

  // Tactile keyboard navigation during live exam
  useEffect(() => {
    if (stage !== 'exam' || confirmSubmitOpen || !activeQ) return undefined;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      const optionKeys = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
      if (key in optionKeys) {
        const oi = optionKeys[key];
        const hasOpt = Boolean(activeQ.optionsEn?.[oi] || activeQ.optionsHi?.[oi]);
        if (hasOpt) {
          e.preventDefault();
          handleSelectOption(oi);
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToQuestion(currentIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToQuestion(currentIdx - 1);
      } else if (key === 'm') {
        e.preventDefault();
        handleMarkAndNext();
      } else if (key === 'c') {
        e.preventDefault();
        handleClearResponse();
      } else if (e.key === 'Enter' && tag !== 'button') {
        e.preventDefault();
        handleSaveAndNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, confirmSubmitOpen, activeQ, currentIdx, goToQuestion, handleSelectOption, handleMarkAndNext, handleClearResponse, handleSaveAndNext]);

  // Accurate live palette counts
  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let notAnswered = 0;
    let notVisited = 0;

    questions.forEach((_q, idx) => {
      const isAns = answers[String(idx)] !== undefined;
      const isMarked = markedForReview.includes(idx);
      const isVis = visited.has(idx);
      if (isAns) answered += 1;
      if (isMarked) {
        marked += 1;
      } else if (!isAns && isVis) {
        notAnswered += 1;
      } else if (!isAns && !isVis) {
        notVisited += 1;
      }
    });

    const pct = totalQ > 0 ? (answered / totalQ) * 100 : 0;
    return { answered, marked, notAnswered, notVisited, unattempted: Math.max(0, totalQ - answered), pct };
  }, [questions, answers, markedForReview, visited, totalQ]);

  const paletteIndices = useMemo(() => {
    const out = [];
    for (let i = 0; i < totalQ; i += 1) {
      const isAns = answers[String(i)] !== undefined;
      const isMarked = markedForReview.includes(i);
      if (paletteFilter === 'pending' && isAns) continue;
      if (paletteFilter === 'review' && !isMarked) continue;
      out.push(i);
    }
    return out;
  }, [totalQ, answers, markedForReview, paletteFilter]);

  const handleLogout = () => {
    setStage('login');
    setLoginWaitEndAt(null);
    setLoginWaitSeconds(LOGIN_WAIT_SECONDS);
    setCandidate(null);
    setPaper(null);
    setPaperMeta(null);
    setAnswers({});
    setMarkedForReview([]);
    setVisited(new Set([0]));
    setCurrentIdx(0);
    setPaletteFilter('all');
    setPassword('');
    setShowPassword(false);
    setAuthError('');
  };

  const isManagerReady = Boolean(paper && candidate?.permissionGranted && paperMeta?.isManagerApproved !== false);

  // ===================================================================
  // STAGE 1: STUDENT EXAM LOGIN (COMPACT SINGLE-VIEWPORT CARD)
  // ===================================================================
  if (stage === 'login') {
    const fieldSx = {
      animation: 'fadeInUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
      '& .MuiInputBase-input': {
        color: '#F8FAFC',
        fontSize: '1.02rem',
        fontWeight: 500,
        letterSpacing: '0.01em',
        paddingTop: '14px',
        paddingBottom: '14px',
        '&::placeholder': { color: 'rgba(148, 163, 184, 0.9)', opacity: 1, fontWeight: 400 }
      },
      '& .MuiInput-underline:before': { borderBottomColor: 'rgba(255, 255, 255, 0.22)', borderBottomWidth: '1px' },
      '& .MuiInput-underline:hover:not(.Mui-disabled):before': { borderBottomColor: 'rgba(255, 255, 255, 0.5)' },
      '& .MuiInput-underline:after': { borderBottomColor: '#F59E0B', borderBottomWidth: '2px' }
    };

    return (
      <Box
        sx={{
          minHeight: '100vh',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          py: 6,
          background:
            'radial-gradient(1000px 620px at 12% -10%, rgba(37, 99, 235, 0.32), transparent 60%), radial-gradient(820px 540px at 92% 112%, rgba(245, 158, 11, 0.20), transparent 55%), linear-gradient(160deg, #030816 0%, #07122E 55%, #030816 100%)'
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
            backgroundSize: '52px 52px',
            maskImage: 'radial-gradient(ellipse 70% 60% at 50% 45%, black 30%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 45%, black 30%, transparent 75%)',
            pointerEvents: 'none'
          }}
        />
        <Box aria-hidden="true" sx={{ position: 'absolute', width: 440, height: 440, borderRadius: '50%', bgcolor: '#2563EB', opacity: 0.32, filter: 'blur(130px)', top: -160, left: -120, pointerEvents: 'none' }} />
        <Box aria-hidden="true" sx={{ position: 'absolute', width: 360, height: 360, borderRadius: '50%', bgcolor: '#F59E0B', opacity: 0.2, filter: 'blur(120px)', bottom: -140, right: -90, pointerEvents: 'none' }} />
        <Box aria-hidden="true" sx={{ position: 'absolute', width: 760, height: 760, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.07)', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }} />
        <Box aria-hidden="true" sx={{ position: 'absolute', width: 540, height: 540, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.05)', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }} />

        <Paper
          elevation={0}
          sx={{
            position: 'relative',
            zIndex: 1,
            maxWidth: 440,
            width: '100%',
            borderRadius: '32px',
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            background: 'linear-gradient(165deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.035) 100%)',
            backdropFilter: 'blur(22px) saturate(150%)',
            WebkitBackdropFilter: 'blur(22px) saturate(150%)',
            boxShadow: '0 40px 90px -20px rgba(0, 0, 0, 0.65)',
            animation: 'fadeInUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) both'
          }}
        >
          <Box sx={{ textAlign: 'center', pt: 5, px: 3, animation: 'fadeInUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both' }}>
            <Box sx={{ position: 'relative', width: 124, height: 124, mx: 'auto' }}>
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: -26,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(245,158,11,0.30) 0%, rgba(37,99,235,0.14) 45%, transparent 70%)',
                  filter: 'blur(12px)'
                }}
              />
              <Box
                component="img"
                src={niictLogo}
                alt="NIICT"
                sx={{
                  position: 'relative',
                  width: 124,
                  height: 124,
                  borderRadius: '30px',
                  objectFit: 'cover',
                  display: 'block',
                  border: '1px solid rgba(255,255,255,0.28)',
                  boxShadow: '0 28px 55px -14px rgba(0,0,0,0.6), 0 0 0 7px rgba(255,255,255,0.04)'
                }}
              />
            </Box>
            <Typography
              sx={{
                mt: 2.8,
                ml: '0.38em',
                fontSize: '0.78rem',
                fontWeight: 600,
                letterSpacing: '0.38em',
                textTransform: 'uppercase',
                color: 'rgba(226, 232, 240, 0.85)'
              }}
            >
              Exam Login
            </Typography>
            <Box
              aria-hidden="true"
              sx={{
                width: 56,
                height: 3,
                borderRadius: '999px',
                mx: 'auto',
                mt: 2.4,
                background: 'linear-gradient(90deg, transparent, #F59E0B, #2563EB, transparent)'
              }}
            />
          </Box>

          <Box
            component="form"
            onSubmit={handleLogin}
            sx={{
              px: { xs: 3.2, sm: 4.5 },
              pb: 4.5,
              pt: 3,
              display: 'flex',
              flexDirection: 'column',
              gap: 3.2
            }}
          >
            {authError && (
              <Alert
                severity="error"
                sx={{
                  borderRadius: '14px',
                  py: 0.4,
                  px: 1.5,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  backgroundColor: 'rgba(220, 38, 38, 0.16)',
                  color: '#FECACA',
                  border: '1px solid rgba(248, 113, 113, 0.35)',
                  '& .MuiAlert-icon': { color: '#FCA5A5' }
                }}
              >
                {authError}
              </Alert>
            )}

            <TextField
              fullWidth
              required
              autoFocus
              variant="standard"
              placeholder="Registration Number"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              autoComplete="username"
              slotProps={{
                htmlInput: { 'aria-label': 'Registration Number' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonOutlineIcon sx={{ fontSize: 20, color: '#94A3B8' }} />
                    </InputAdornment>
                  )
                }
              }}
              sx={{ ...fieldSx, animationDelay: '0.22s' }}
            />

            <TextField
              fullWidth
              required
              variant="standard"
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              slotProps={{
                htmlInput: { 'aria-label': 'Password' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon sx={{ fontSize: 20, color: '#94A3B8' }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        sx={{ color: '#94A3B8', '&:hover': { color: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.08)' } }}
                      >
                        {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  )
                }
              }}
              sx={{ ...fieldSx, animationDelay: '0.34s' }}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={authLoading}
              startIcon={authLoading ? <CircularProgress size={17} color="inherit" /> : <LoginIcon />}
              sx={{
                mt: 0.6,
                py: 1.55,
                borderRadius: '999px',
                overflow: 'hidden',
                position: 'relative',
                fontWeight: 800,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                fontSize: '0.88rem',
                color: '#0F172A',
                background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 55%, #F97316 100%)',
                boxShadow: '0 14px 34px -8px rgba(245, 158, 11, 0.55)',
                animation: 'fadeInUp 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.46s both',
                transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                '&:hover': {
                  background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 55%, #F97316 100%)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 20px 42px -8px rgba(245, 158, 11, 0.65)'
                },
                '&:active': { transform: 'translateY(0)' },
                '&.Mui-disabled': { background: 'rgba(245, 158, 11, 0.45)', color: 'rgba(15, 23, 42, 0.55)' },
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: '-80%',
                  width: '50%',
                  height: '100%',
                  background: 'linear-gradient(105deg, transparent, rgba(255,255,255,0.45), transparent)',
                  transform: 'skewX(-20deg)',
                  transition: 'left 0.6s ease',
                  pointerEvents: 'none'
                },
                '&:hover::after': { left: '130%' }
              }}
            >
              {authLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  // ===================================================================
  // STAGE 4: THANK YOU ONLY SCREEN (STRICTLY NO MARKS / SCORES SHOWN!)
  // ===================================================================
  if (stage === 'submitted') {
    return (
      <Box
        className="ep-root"
        sx={{
          minHeight: '100dvh',
          position: 'relative',
          overflowX: 'hidden',
          overflowY: 'auto',
          display: 'flex',
          px: 2,
          py: { xs: 3, sm: 4 },
          backgroundColor: SURFACE_BG,
          backgroundImage:
            'radial-gradient(900px 520px at 50% -10%, rgba(5, 150, 105, 0.11), transparent 62%), radial-gradient(700px 440px at 90% 100%, rgba(29, 78, 216, 0.06), transparent 60%)'
        }}
      >
        <ExamStyles />
        <Box aria-hidden="true" className="ep-dot-layer" sx={{ position: 'fixed', inset: 0, pointerEvents: 'none' }} />
        <Box
          aria-hidden="true"
          sx={{
            position: 'fixed',
            width: 560,
            height: 560,
            borderRadius: '50%',
            border: '1px solid rgba(5, 150, 105, 0.10)',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none'
          }}
        />

        <Paper
          elevation={0}
          sx={{
            position: 'relative',
            zIndex: 1,
            maxWidth: 560,
            width: '100%',
            m: 'auto',
            borderRadius: '28px',
            bgcolor: '#FFFFFF',
            border: `1px solid ${HAIRLINE}`,
            boxShadow: PAPER_SHADOW,
            overflow: 'hidden',
            textAlign: 'center',
            animation: 'epRise 0.65s cubic-bezier(0.22, 1, 0.36, 1) both'
          }}
        >
          <Box sx={{ height: 3, background: 'linear-gradient(90deg, #10B981 0%, #059669 55%, #1D4ED8 100%)' }} />

          <Box sx={{ p: { xs: 3, sm: 4.2 } }}>
            {/* Seal Check Icon */}
            <Box sx={{ position: 'relative', width: 78, height: 78, mx: 'auto', mb: 2.2 }}>
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  inset: -8,
                  borderRadius: '50%',
                  bgcolor: 'rgba(16, 185, 129, 0.12)',
                  border: '1px dashed rgba(5, 150, 105, 0.35)'
                }}
              />
              <Box
                sx={{
                  position: 'relative',
                  width: 78,
                  height: 78,
                  borderRadius: '50%',
                  background: 'linear-gradient(145deg, #10B981 0%, #059669 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 14px 30px -10px rgba(5, 150, 105, 0.55)',
                  animation: 'epSealSpin 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both'
                }}
              >
                <CheckRoundedIcon sx={{ fontSize: 42, color: '#FFFFFF' }} />
              </Box>
            </Box>

            <Typography
              sx={{
                fontFamily: FONT_MONO,
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: EMERALD,
                mb: 0.8
              }}
            >
              Response Sheet Recorded
            </Typography>

            <Typography
              sx={{
                fontFamily: FONT_SERIF,
                fontSize: { xs: '2.5rem', sm: '3rem' },
                lineHeight: 1.02,
                color: INK,
                mb: 0.6
              }}
            >
              Thank You!
            </Typography>
            <Typography
              sx={{
                fontFamily: FONT_HI,
                fontSize: '1.15rem',
                fontWeight: 700,
                color: '#065F46',
                mb: 1.1
              }}
            >
              धन्यवाद! आपकी परीक्षा सफलतापूर्वक जमा हो गई है।
            </Typography>
            <Typography
              sx={{
                fontSize: '0.88rem',
                color: INK_SECONDARY,
                lineHeight: 1.65,
                maxWidth: 420,
                mx: 'auto',
                mb: 3
              }}
            >
              Your examination responses have been securely saved at NIICT Computer Institute Janghai. Results will be announced by the institute.
            </Typography>

            {candidate && (
              <Box
                sx={{
                  p: 2,
                  mb: 3,
                  borderRadius: '18px',
                  bgcolor: '#F8FAFD',
                  border: `1px solid ${HAIRLINE}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  textAlign: 'left'
                }}
              >
                <Avatar
                  src={candidate.photo || undefined}
                  alt={candidate.studentName}
                  sx={{
                    width: 64,
                    height: 74,
                    borderRadius: '13px',
                    bgcolor: COBALT,
                    fontSize: '1.4rem',
                    fontWeight: 800,
                    border: '2px solid #FFFFFF',
                    boxShadow: '0 6px 16px -6px rgba(11,18,32,0.2)'
                  }}
                >
                  {(candidate.studentName || 'S').charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={0.6} mb={0.5}>
                    <Typography
                      sx={{
                        fontFamily: FONT_MONO,
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        px: 1.1,
                        py: 0.3,
                        borderRadius: '7px',
                        bgcolor: COBALT_SOFT,
                        color: COBALT,
                        border: '1px solid #C7DCFC'
                      }}
                    >
                      {candidate.registrationNumber}
                    </Typography>
                    <Chip
                      size="small"
                      icon={<TaskAltRoundedIcon sx={{ fontSize: '14px !important', color: `${EMERALD} !important` }} />}
                      label="Submitted"
                      sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700, bgcolor: EMERALD_SOFT, color: '#065F46', border: '1px solid #A7F3D0' }}
                    />
                  </Box>
                  <Typography sx={{ fontWeight: 800, fontSize: '0.98rem', color: INK, lineHeight: 1.25 }}>
                    {candidate.studentName}
                  </Typography>
                  <Typography sx={{ fontSize: '0.76rem', color: INK_SECONDARY, mt: 0.3 }}>
                    S/O {candidate.fatherName || '—'} &bull; DOB: {formatDobDisplay(candidate.dob)}
                  </Typography>
                  <Typography sx={{ fontSize: '0.76rem', color: INK_SECONDARY }}>
                    Course: <strong style={{ color: INK }}>{candidate.course || '—'}</strong>
                  </Typography>
                  {submittedAt && (
                    <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.68rem', color: EMERALD, fontWeight: 600, mt: 0.55 }}>
                      {new Date(submittedAt).toLocaleString('en-IN')}
                    </Typography>
                  )}
                </Box>
              </Box>
            )}

            <Button
              variant="contained"
              startIcon={<LogoutRoundedIcon sx={{ fontSize: 18 }} />}
              onClick={handleLogout}
              sx={{
                textTransform: 'none',
                fontFamily: FONT_SANS,
                fontWeight: 700,
                fontSize: '0.9rem',
                borderRadius: '999px',
                px: 3.6,
                py: 1.25,
                bgcolor: INK,
                color: '#FFFFFF',
                boxShadow: '0 12px 24px -10px rgba(11, 18, 32, 0.45)',
                '&:hover': { bgcolor: '#1E293B', transform: 'translateY(-1px)' }
              }}
            >
              Finish &amp; Return to Exam Login
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  // ===================================================================
  // STAGE 1B: 10-MINUTE POST-LOGIN WAIT LOBBY -> AUTO-OPENS NEXT SCREEN
  // ===================================================================
  if (stage === 'login_wait') {
    const elapsedPct = ((LOGIN_WAIT_SECONDS - loginWaitSeconds) / LOGIN_WAIT_SECONDS) * 100;
    const ringSize = 152;
    const ringStroke = 6;
    const ringR = (ringSize - ringStroke) / 2;
    const ringCirc = 2 * Math.PI * ringR;
    const ringOffset = ringCirc - (Math.max(0, Math.min(100, elapsedPct)) / 100) * ringCirc;

    return (
      <Box
        className="ep-root ep-architect-bg"
        sx={{
          minHeight: '100dvh',
          overflowX: 'hidden',
          overflowY: 'auto',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          px: { xs: 2, sm: 3 },
          py: { xs: 2.5, sm: 3.5 }
        }}
      >
        <ExamStyles />
        <Box aria-hidden="true" className="ep-dot-layer" sx={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} />

        <Paper
          elevation={0}
          sx={{
            position: 'relative',
            zIndex: 1,
            maxWidth: 620,
            width: '100%',
            m: 'auto',
            borderRadius: '28px',
            bgcolor: '#FFFFFF',
            border: `1px solid ${HAIRLINE}`,
            boxShadow: PAPER_SHADOW,
            overflow: 'hidden',
            animation: 'epRise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both'
          }}
        >
          <Box sx={{ height: 3, background: 'linear-gradient(90deg, #1D4ED8 0%, #3B82F6 55%, #F59E0B 100%)' }} />

          {/* Header Bar */}
          <Box
            sx={{
              px: { xs: 2.4, sm: 3.4 },
              py: 1.8,
              borderBottom: `1px solid ${HAIRLINE}`,
              bgcolor: '#FCFDFE',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1.2
            }}
          >
            <Box display="flex" alignItems="center" gap={1.3}>
              <Box
                component="img"
                src={niictLogo}
                alt="NIICT"
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: '10px',
                  objectFit: 'cover',
                  border: `1px solid ${HAIRLINE}`
                }}
              />
              <Box>
                <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.64rem', fontWeight: 700, letterSpacing: '0.14em', color: COBALT, textTransform: 'uppercase' }}>
                  Pre-Exam Wait Timer
                </Typography>
                <Typography sx={{ fontSize: '0.88rem', fontWeight: 800, color: INK, lineHeight: 1.2 }}>
                  {candidate?.candidateType === 'external' && candidate?.instituteName
                    ? candidate.instituteName
                    : 'NIICT Computer Institute Janghai'}
                </Typography>
              </Box>
            </Box>

            <Button
              size="small"
              onClick={handleLogout}
              startIcon={<LogoutRoundedIcon sx={{ fontSize: 15 }} />}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.78rem',
                color: INK_SECONDARY,
                bgcolor: '#F8FAFD',
                border: `1px solid ${HAIRLINE}`,
                borderRadius: '999px',
                px: 1.8,
                py: 0.55,
                '&:hover': { bgcolor: '#FFFFFF', color: INK }
              }}
            >
              Sign Out
            </Button>
          </Box>

          {/* Body */}
          <Box sx={{ p: { xs: 2.6, sm: 4 }, textAlign: 'center' }}>
            {/* Circular Countdown Chronometer */}
            <Box sx={{ position: 'relative', width: ringSize, height: ringSize, mx: 'auto', mb: 2.4 }}>
              <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} style={{ transform: 'rotate(-90deg)' }}>
                <circle cx={ringSize / 2} cy={ringSize / 2} r={ringR} fill="none" stroke="#E9EEF6" strokeWidth={ringStroke} />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringR}
                  fill="none"
                  stroke={COBALT}
                  strokeWidth={ringStroke}
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 0.5s linear' }}
                />
              </svg>
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.14em', color: INK_MUTED, textTransform: 'uppercase', mb: 0.3 }}>
                  Opening In
                </Typography>
                <Typography
                  sx={{
                    fontFamily: FONT_MONO,
                    fontSize: '2.05rem',
                    fontWeight: 700,
                    color: INK,
                    lineHeight: 1,
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {formatCountdown(loginWaitSeconds)}
                </Typography>
              </Box>
            </Box>

            <Typography sx={{ fontFamily: FONT_SERIF, fontSize: { xs: '2rem', sm: '2.4rem' }, lineHeight: 1.06, color: INK, mb: 0.8 }}>
              Please Wait for Exam Screen
            </Typography>
            <Typography sx={{ fontFamily: FONT_HI, fontSize: '0.96rem', fontWeight: 700, color: COBALT, mb: 1 }}>
              लॉगिन सफल — 10 मिनट का प्रतीक्षा समय समाप्त होते ही आगे की स्क्रीन अपने आप खुल जाएगी।
            </Typography>
            <Typography sx={{ fontSize: '0.84rem', color: INK_SECONDARY, lineHeight: 1.6, maxWidth: 460, mx: 'auto', mb: 2.8 }}>
              Your login is verified. Please stay on this screen; your candidate pass &amp; examination screen will unlock automatically when the timer reaches <strong>00:00</strong>.
            </Typography>

            {/* Candidate Identity Strip */}
            {candidate && (
              <Box
                sx={{
                  p: 1.6,
                  mb: 2,
                  borderRadius: '16px',
                  bgcolor: '#F8FAFD',
                  border: `1px solid ${HAIRLINE}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.8,
                  textAlign: 'left'
                }}
              >
                <Avatar
                  src={candidate.photo || undefined}
                  alt={candidate.studentName}
                  sx={{
                    width: 52,
                    height: 58,
                    borderRadius: '12px',
                    bgcolor: COBALT,
                    fontWeight: 800,
                    border: '2px solid #FFFFFF',
                    boxShadow: '0 4px 12px -4px rgba(11,18,32,0.18)'
                  }}
                >
                  {(candidate.studentName || 'S').charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={0.8}>
                    <Typography sx={{ fontWeight: 800, fontSize: '0.94rem', color: INK }}>
                      {candidate.studentName}
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: FONT_MONO,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        px: 1,
                        py: 0.25,
                        borderRadius: '6px',
                        bgcolor: COBALT_SOFT,
                        color: COBALT,
                        border: '1px solid #C7DCFC'
                      }}
                    >
                      {candidate.registrationNumber}
                    </Typography>
                  </Box>
                  <Typography sx={{ fontSize: '0.75rem', color: INK_SECONDARY, mt: 0.25 }}>
                    {candidate.fatherName ? `S/O ${candidate.fatherName} • ` : ''}
                    {candidate.course || paperMeta?.course || '—'}
                    {paperMeta?.title ? ` • ${paperMeta.title}` : ''}
                  </Typography>
                </Box>
              </Box>
            )}

            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.85,
                px: 1.6,
                py: 0.7,
                borderRadius: '999px',
                bgcolor: isManagerReady ? EMERALD_SOFT : AMBER_SOFT,
                border: `1px solid ${isManagerReady ? '#A7F3D0' : '#FDE68A'}`
              }}
            >
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: isManagerReady ? EMERALD : AMBER,
                  animation: 'epLiveDot 2s ease-in-out infinite'
                }}
              />
              <Typography sx={{ fontSize: '0.74rem', fontWeight: 700, color: isManagerReady ? '#065F46' : '#92400E' }}>
                {isManagerReady ? 'Center Manager Approved' : 'Waiting Center Manager Approval'}
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Box>
    );
  }

  // ===================================================================
  // STAGE 2: CANDIDATE ADMIT PASS & CENTER MANAGER PERMISSION GATE
  // ===================================================================
  if (stage === 'waiting') {
    const durationMins = paperMeta?.durationMinutes || 90;
    const totalCount = paper?.questions?.length || paperMeta?.questionCount || paperMeta?.totalQuestionsTarget || 100;

    return (
      <Box
        className="ep-root ep-architect-bg"
        sx={{
          minHeight: '100dvh',
          overflowX: 'hidden',
          overflowY: 'auto',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          px: { xs: 1.6, sm: 3 },
          py: { xs: 2, sm: 3 }
        }}
      >
        <ExamStyles />
        <Box aria-hidden="true" className="ep-dot-layer" sx={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} />

        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            maxWidth: 900,
            width: '100%',
            mx: 'auto',
            my: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 2.2,
            animation: 'epRise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both'
          }}
        >
          {/* Minimal header */}
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
            <Box display="flex" alignItems="center" gap={1.4}>
              <Box
                component="img"
                src={niictLogo}
                alt="NIICT"
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '11px',
                  objectFit: 'cover',
                  border: `1px solid ${HAIRLINE}`,
                  boxShadow: '0 4px 12px -4px rgba(11,18,32,0.16)'
                }}
              />
              <Box>
                <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.16em', color: COBALT, textTransform: 'uppercase' }}>
                  Candidate Verification Pass
                </Typography>
                <Typography sx={{ fontSize: '0.96rem', fontWeight: 800, color: INK, lineHeight: 1.2 }}>
                  {candidate?.candidateType === 'external' && candidate?.instituteName
                    ? candidate.instituteName
                    : 'NIICT Computer Institute Janghai'}
                </Typography>
              </Box>
            </Box>

            <Button
              size="small"
              onClick={handleLogout}
              startIcon={<LogoutRoundedIcon sx={{ fontSize: 16 }} />}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.8rem',
                color: INK_SECONDARY,
                bgcolor: 'rgba(255,255,255,0.85)',
                border: `1px solid ${HAIRLINE}`,
                borderRadius: '999px',
                px: 2,
                py: 0.7,
                '&:hover': { bgcolor: '#FFFFFF', color: INK, borderColor: '#CBD5E1' }
              }}
            >
              Sign Out
            </Button>
          </Box>

          {authError && (
            <Alert severity="error" onClose={() => setAuthError('')} sx={{ borderRadius: '14px', bgcolor: ROSE_SOFT, color: '#9F1239', border: '1px solid #FECDD3' }}>
              {authError}
            </Alert>
          )}

          {/* Candidate Identity Dossier */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: '24px',
              bgcolor: '#FFFFFF',
              border: `1px solid ${HAIRLINE}`,
              boxShadow: PAPER_SHADOW,
              overflow: 'hidden'
            }}
          >
            <Box
              sx={{
                p: { xs: 2.2, sm: 3.2 },
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                gap: { xs: 2.4, sm: 3.2 },
                alignItems: { xs: 'center', sm: 'flex-start' }
              }}
            >
              {/* Framed portrait with corner registration marks */}
              <Box sx={{ position: 'relative', flexShrink: 0 }}>
                {renderCornerMarks(isManagerReady ? EMERALD : COBALT)}
                <Box
                  sx={{
                    width: 112,
                    height: 132,
                    borderRadius: '14px',
                    overflow: 'hidden',
                    bgcolor: COBALT_SOFT,
                    border: `1px solid ${HAIRLINE}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {candidate?.photo ? (
                    <img src={candidate.photo} alt={candidate.studentName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Typography sx={{ fontFamily: FONT_SERIF, fontSize: '3.2rem', color: COBALT }}>
                      {(candidate?.studentName || 'S').charAt(0).toUpperCase()}
                    </Typography>
                  )}
                </Box>
              </Box>

              {/* Specimen Details Grid */}
              <Box sx={{ flex: 1, width: '100%' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2}>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.8,
                      px: 1.3,
                      py: 0.45,
                      borderRadius: '8px',
                      bgcolor: COBALT_SOFT,
                      border: '1px solid #C7DCFC'
                    }}
                  >
                    <VerifiedUserOutlinedIcon sx={{ fontSize: 15, color: COBALT }} />
                    <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.73rem', fontWeight: 700, color: COBALT }}>
                      ROLL NO: {candidate?.registrationNumber || '—'}
                    </Typography>
                  </Box>

                  <Chip
                    size="small"
                    icon={isManagerReady ? <CheckCircleRoundedIcon sx={{ fontSize: '15px !important', color: `${EMERALD} !important` }} /> : <ScheduleRoundedIcon sx={{ fontSize: '15px !important', color: `${AMBER} !important` }} />}
                    label={isManagerReady ? 'Ready to Begin' : 'Awaiting Approval'}
                    sx={{
                      height: 26,
                      fontWeight: 700,
                      fontSize: '0.74rem',
                      bgcolor: isManagerReady ? EMERALD_SOFT : AMBER_SOFT,
                      color: isManagerReady ? '#065F46' : '#92400E',
                      border: `1px solid ${isManagerReady ? '#A7F3D0' : '#FDE68A'}`
                    }}
                  />
                </Box>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    borderTop: `1px solid ${HAIRLINE}`,
                    borderLeft: `1px solid ${HAIRLINE}`,
                    borderRadius: '14px',
                    overflow: 'hidden'
                  }}
                >
                  {[
                    { en: 'Student Name', hi: 'छात्र का नाम', val: candidate?.studentName || '—', accent: false },
                    { en: "Father's Name", hi: 'पिता का नाम', val: candidate?.fatherName || '—', accent: false },
                    { en: 'Date of Birth', hi: 'जन्म तिथि', val: formatDobDisplay(candidate?.dob), mono: true },
                    { en: 'Course Enrolled', hi: 'कोर्स', val: candidate?.course || paperMeta?.course || '—', accent: true }
                  ].map((item) => (
                    <Box
                      key={item.en}
                      sx={{
                        px: 2,
                        py: 1.4,
                        bgcolor: '#FAFCFF',
                        borderRight: `1px solid ${HAIRLINE}`,
                        borderBottom: `1px solid ${HAIRLINE}`
                      }}
                    >
                      <Typography sx={{ fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: INK_MUTED }}>
                        {item.en} <Box component="span" sx={{ fontFamily: FONT_HI, fontWeight: 500, letterSpacing: 0 }}>({item.hi})</Box>
                      </Typography>
                      <Typography
                        sx={{
                          mt: 0.35,
                          fontFamily: item.mono ? FONT_MONO : FONT_SANS,
                          fontSize: '0.96rem',
                          fontWeight: 800,
                          color: item.accent ? COBALT : INK
                        }}
                      >
                        {item.val}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          </Paper>

          {/* Exam Brief & Permission Gate */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: '24px',
              bgcolor: '#FFFFFF',
              border: `1px solid ${isManagerReady ? '#A7F3D0' : '#FDE68A'}`,
              boxShadow: PAPER_SHADOW,
              overflow: 'hidden'
            }}
          >
            <Box
              sx={{
                height: 3,
                background: isManagerReady
                  ? 'linear-gradient(90deg, #10B981 0%, #059669 100%)'
                  : 'linear-gradient(90deg, #F59E0B 0%, #D97706 100%)'
              }}
            />

            <Box sx={{ p: { xs: 2.2, sm: 3.2 } }}>
              {/* Paper Title & Hairline Spec Strip */}
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  gap: 2,
                  pb: 2.2,
                  borderBottom: `1px solid ${HAIRLINE}`
                }}
              >
                <Box>
                  <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: INK_MUTED, mb: 0.4 }}>
                    Assigned Question Paper
                  </Typography>
                  <Typography sx={{ fontFamily: FONT_SERIF, fontSize: { xs: '1.75rem', sm: '2.1rem' }, lineHeight: 1.08, color: INK }}>
                    {paperMeta?.title || 'NIICT Examination'}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: { xs: 2, sm: 3 } }}>
                  {[
                    { val: `${durationMins}`, label: 'Minutes' },
                    { val: `${totalCount}`, label: 'Questions' },
                    { val: 'EN/HI', label: 'Bilingual' }
                  ].map((spec) => (
                    <Box key={spec.label}>
                      <Typography sx={{ fontFamily: FONT_MONO, fontSize: '1.22rem', fontWeight: 700, color: INK, lineHeight: 1.1 }}>
                        {spec.val}
                      </Typography>
                      <Typography sx={{ fontSize: '0.68rem', fontWeight: 600, color: INK_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {spec.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Instructions Panel */}
              {paperMeta?.instructions && (
                <Box
                  sx={{
                    mt: 2.2,
                    p: 2,
                    borderRadius: '14px',
                    bgcolor: '#F8FAFD',
                    border: `1px solid ${HAIRLINE}`
                  }}
                >
                  <Box display="flex" alignItems="center" gap={0.8} mb={0.9}>
                    <MenuBookOutlinedIcon sx={{ fontSize: 16, color: COBALT }} />
                    <Typography sx={{ fontSize: '0.73rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: COBALT }}>
                      Exam Instructions / परीक्षा निर्देश
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      fontFamily: FONT_HI,
                      fontSize: '0.86rem',
                      color: '#334155',
                      whiteSpace: 'pre-line',
                      lineHeight: 1.75
                    }}
                  >
                    {paperMeta.instructions}
                  </Typography>
                </Box>
              )}

              {/* Gate Status Box */}
              {!isManagerReady ? (
                <Box
                  sx={{
                    mt: 2.4,
                    p: { xs: 2.2, sm: 2.8 },
                    borderRadius: '16px',
                    bgcolor: '#FFFDF5',
                    border: '1px solid #FDE68A',
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: 'center',
                    gap: 2.2,
                    textAlign: { xs: 'center', sm: 'left' }
                  }}
                >
                  <Box sx={{ position: 'relative', width: 52, height: 52, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Box
                      aria-hidden="true"
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        bgcolor: 'rgba(245, 158, 11, 0.35)',
                        animation: 'epBeacon 2.2s ease-out infinite'
                      }}
                    />
                    <Box
                      sx={{
                        position: 'relative',
                        width: 48,
                        height: 48,
                        borderRadius: '50%',
                        bgcolor: '#FEF3C7',
                        border: '1.5px solid #F59E0B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <ScheduleRoundedIcon sx={{ fontSize: 25, color: AMBER }} />
                    </Box>
                  </Box>

                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontFamily: FONT_HI, fontSize: '0.96rem', fontWeight: 800, color: '#92400E' }}>
                      सेंटर मैनेजर की अनुमति की प्रतीक्षा है
                    </Typography>
                    <Typography sx={{ fontSize: '0.82rem', color: '#78350F', mt: 0.3, lineHeight: 1.55 }}>
                      Waiting for Center Manager approval. This screen will unlock automatically once permission is granted.
                    </Typography>
                  </Box>

                  <Button
                    variant="outlined"
                    startIcon={checkingPermission ? <CircularProgress size={15} sx={{ color: AMBER }} /> : <RefreshRoundedIcon sx={{ fontSize: 18 }} />}
                    onClick={() => refreshPermissionStatus(false)}
                    disabled={checkingPermission}
                    sx={{
                      flexShrink: 0,
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.83rem',
                      borderRadius: '11px',
                      px: 2.2,
                      py: 1,
                      borderColor: '#F59E0B',
                      color: '#92400E',
                      bgcolor: '#FFFFFF',
                      '&:hover': { bgcolor: '#FEF3C7', borderColor: '#D97706' }
                    }}
                  >
                    {checkingPermission ? 'Checking...' : 'Check Status'}
                  </Button>
                </Box>
              ) : (
                <Box
                  sx={{
                    mt: 2.4,
                    p: { xs: 2, sm: 2.4 },
                    borderRadius: '16px',
                    bgcolor: EMERALD_SOFT,
                    border: '1px solid #A7F3D0',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 2
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <CheckCircleRoundedIcon sx={{ fontSize: 28, color: EMERALD, flexShrink: 0 }} />
                    <Box>
                      <Typography sx={{ fontFamily: FONT_HI, fontSize: '0.92rem', fontWeight: 800, color: '#065F46' }}>
                        सेंटर मैनेजर द्वारा परीक्षा की अनुमति मिल चुकी है।
                      </Typography>
                      <Typography sx={{ fontSize: '0.78rem', color: '#047857' }}>
                        Approved &amp; unlocked. Click below when you are ready to begin.
                      </Typography>
                    </Box>
                  </Box>

                  <Button
                    variant="contained"
                    size="large"
                    disabled={startingExam || totalQ === 0}
                    startIcon={startingExam ? <CircularProgress size={18} color="inherit" /> : <PlayArrowRoundedIcon />}
                    onClick={handleStartExam}
                    sx={{
                      px: 3.4,
                      py: 1.35,
                      borderRadius: '13px',
                      fontFamily: FONT_HI,
                      fontWeight: 800,
                      fontSize: '0.94rem',
                      textTransform: 'none',
                      background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                      boxShadow: '0 12px 26px -10px rgba(5, 150, 105, 0.55)',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #047857 0%, #065F46 100%)',
                        transform: 'translateY(-1.5px)',
                        boxShadow: '0 16px 32px -10px rgba(5, 150, 105, 0.6)'
                      }
                    }}
                  >
                    {totalQ === 0
                      ? 'No Questions Loaded Yet'
                      : startingExam
                        ? 'Starting Exam...'
                        : 'Start Exam / परीक्षा शुरू करें'}
                  </Button>
                </Box>
              )}
            </Box>
          </Paper>
        </Box>
      </Box>
    );
  }

  // ===================================================================
  // STAGE 3: AWWWARDS-LEVEL LIVE EXAMINATION INTERFACE (LIGHT THEME)
  // ===================================================================
  const timerUrgent = remainingSeconds <= 180;
  const timerWarn = remainingSeconds <= 600 && !timerUrgent;
  const selectedOpt = answers[String(currentIdx)];
  const isCurrentMarked = markedForReview.includes(currentIdx);
  const isCurrentAnswered = selectedOpt !== undefined;

  return (
    <Box
      className="ep-root ep-architect-bg"
      sx={{
        height: '100dvh',
        maxHeight: '100dvh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative'
      }}
    >
      <ExamStyles />

      {/* Subtle architectural dot backdrop */}
      <Box aria-hidden="true" className="ep-dot-layer" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }} />

      {/* ===========================================================
          FROSTED ALABASTER TOP COMMAND BAR
         =========================================================== */}
      <Box
        component="header"
        sx={{
          flexShrink: 0,
          position: 'relative',
          zIndex: 10,
          bgcolor: 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(18px) saturate(140%)',
          WebkitBackdropFilter: 'blur(18px) saturate(140%)',
          borderBottom: `1px solid ${HAIRLINE}`,
          boxShadow: '0 4px 20px -12px rgba(11, 18, 32, 0.10)',
          px: { xs: 1.5, sm: 2.5, md: 3.5 },
          py: { xs: 0.9, md: 1.05 }
        }}
      >
        <Box
          sx={{
            maxWidth: 1460,
            mx: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: { xs: 1, md: 1.5 }
          }}
        >
          {/* Left: Candidate Identity Cluster */}
          <Box display="flex" alignItems="center" gap={1.4} minWidth={0}>
            <Box
              sx={{
                position: 'relative',
                flexShrink: 0
              }}
            >
              <Avatar
                src={candidate?.photo || undefined}
                alt={candidate?.studentName}
                sx={{
                  width: 40,
                  height: 44,
                  borderRadius: '11px',
                  bgcolor: COBALT,
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  border: `1.5px solid ${HAIRLINE}`,
                  boxShadow: '0 4px 10px -4px rgba(11,18,32,0.16)'
                }}
              >
                {(candidate?.studentName || 'S').charAt(0).toUpperCase()}
              </Avatar>
              <Box
                sx={{
                  position: 'absolute',
                  right: -2,
                  bottom: -2,
                  width: 11,
                  height: 11,
                  borderRadius: '50%',
                  bgcolor: EMERALD,
                  border: '2px solid #FFFFFF'
                }}
              />
            </Box>

            <Box minWidth={0}>
              <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <Typography
                  noWrap
                  sx={{
                    fontWeight: 800,
                    fontSize: { xs: '0.86rem', sm: '0.94rem' },
                    color: INK,
                    lineHeight: 1.2,
                    maxWidth: { xs: 170, sm: 320, md: 'none' }
                  }}
                >
                  {candidate?.studentName}
                </Typography>
                <Box
                  component="span"
                  sx={{
                    fontFamily: FONT_MONO,
                    fontSize: '0.67rem',
                    fontWeight: 700,
                    px: 0.9,
                    py: 0.25,
                    borderRadius: '6px',
                    bgcolor: COBALT_SOFT,
                    color: COBALT,
                    border: '1px solid #C7DCFC'
                  }}
                >
                  {candidate?.registrationNumber}
                </Box>
              </Box>
              <Typography
                noWrap
                sx={{
                  fontSize: '0.73rem',
                  color: INK_MUTED,
                  fontWeight: 500,
                  display: { xs: 'none', sm: 'block' },
                  mt: 0.15
                }}
              >
                {candidate?.fatherName ? `S/O ${candidate.fatherName} · ` : ''}
                {candidate?.course || paper?.course}
                {paper?.title ? ` · ${paper.title}` : ''}
              </Typography>
            </Box>
          </Box>

          {/* Right: Language Toggle + Chronometer + Submit */}
          <Box display="flex" alignItems="center" gap={{ xs: 0.9, sm: 1.3 }} flexWrap="wrap">
            <ToggleButtonGroup
              size="small"
              exclusive
              value={langMode}
              onChange={(e, val) => val && setLangMode(val)}
              sx={{
                bgcolor: '#F1F4F9',
                border: `1px solid ${HAIRLINE}`,
                borderRadius: '11px',
                p: '2.5px',
                '& .MuiToggleButton-root': {
                  fontFamily: FONT_HI,
                  color: INK_SECONDARY,
                  border: 'none',
                  borderRadius: '8px !important',
                  px: { xs: 1, sm: 1.25 },
                  py: 0.4,
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  transition: 'all 0.18s ease',
                  '&.Mui-selected': {
                    bgcolor: '#FFFFFF',
                    color: COBALT,
                    boxShadow: '0 2px 8px -2px rgba(11, 18, 32, 0.14)'
                  },
                  '&:hover:not(.Mui-selected)': {
                    color: INK,
                    bgcolor: 'rgba(255,255,255,0.55)'
                  }
                }
              }}
            >
              <ToggleButton value="both">
                <TranslateRoundedIcon sx={{ fontSize: 13.5, mr: 0.45 }} /> EN + हि
              </ToggleButton>
              <ToggleButton value="en">EN</ToggleButton>
              <ToggleButton value="hi">हिन्दी</ToggleButton>
            </ToggleButtonGroup>

            {/* Precision Tabular Chronometer */}
            <Box
              sx={{
                px: { xs: 1.25, sm: 1.6 },
                py: 0.55,
                borderRadius: '11px',
                bgcolor: timerUrgent ? ROSE_SOFT : timerWarn ? AMBER_SOFT : '#F8FAFD',
                border: `1px solid ${timerUrgent ? '#FDA4AF' : timerWarn ? '#FCD34D' : '#D9E1EE'}`,
                boxShadow: timerUrgent
                  ? '0 0 0 3px rgba(225, 29, 72, 0.10)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.8)',
                display: 'flex',
                alignItems: 'center',
                gap: 0.8,
                transition: 'all 0.25s ease'
              }}
            >
              <Box
                sx={{
                  width: 6.5,
                  height: 6.5,
                  borderRadius: '50%',
                  bgcolor: timerUrgent ? ROSE : timerWarn ? AMBER : EMERALD,
                  animation: timerUrgent ? 'epLiveDot 1s ease-in-out infinite' : 'epLiveDot 2.8s ease-in-out infinite'
                }}
              />
              <TimerOutlinedIcon sx={{ fontSize: 17, color: timerUrgent ? ROSE : timerWarn ? AMBER : INK_SECONDARY }} />
              <Typography
                sx={{
                  fontFamily: FONT_MONO,
                  fontWeight: 700,
                  fontSize: { xs: '0.88rem', sm: '0.96rem' },
                  letterSpacing: '0.03em',
                  fontVariantNumeric: 'tabular-nums',
                  color: timerUrgent ? '#BE123C' : timerWarn ? '#B45309' : INK
                }}
              >
                {formatCountdown(remainingSeconds)}
              </Typography>
            </Box>

            <Button
              variant="contained"
              onClick={() => setConfirmSubmitOpen(true)}
              startIcon={<DoneAllRoundedIcon sx={{ fontSize: 17 }} />}
              sx={{
                textTransform: 'none',
                fontFamily: FONT_SANS,
                fontWeight: 700,
                borderRadius: '11px',
                px: { xs: 1.5, sm: 2.1 },
                py: { xs: 0.65, sm: 0.78 },
                fontSize: { xs: '0.78rem', sm: '0.84rem' },
                bgcolor: EMERALD,
                color: '#FFFFFF',
                boxShadow: '0 8px 20px -8px rgba(5, 150, 105, 0.55)',
                transition: 'all 0.18s ease',
                '&:hover': {
                  bgcolor: '#047857',
                  transform: 'translateY(-1px)',
                  boxShadow: '0 10px 22px -8px rgba(5, 150, 105, 0.65)'
                }
              }}
            >
              Submit
            </Button>
          </Box>
        </Box>

        {/* Razor-thin live completion progress rail */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: -1,
            height: 2.5,
            bgcolor: '#E9EEF6'
          }}
        >
          <Box
            sx={{
              height: '100%',
              width: `${stats.pct}%`,
              background: stats.pct >= 100
                ? 'linear-gradient(90deg, #10B981, #059669)'
                : 'linear-gradient(90deg, #2563EB 0%, #3B82F6 60%, #10B981 100%)',
              transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          />
        </Box>
      </Box>

      {/* ===========================================================
          MAIN WORKSPACE GRID (QUESTION SHEET + OMR PALETTE)
         =========================================================== */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          flex: 1,
          minHeight: 0,
          width: '100%',
          maxWidth: 1460,
          mx: 'auto',
          px: { xs: 1.2, sm: 2.5, md: 3.5 },
          py: { xs: 1.4, md: 2.2 },
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 338px' },
          gridTemplateRows: { xs: 'minmax(0, 1fr) minmax(0, 34dvh)', lg: 'minmax(0, 1fr)' },
          gap: { xs: 1.4, md: 2.2 }
        }}
      >
        {/* ================= LEFT: THE QUESTION PAPER SHEET ================= */}
        <Paper
          elevation={0}
          sx={{
            height: '100%',
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            borderRadius: { xs: '18px', md: '24px' },
            border: `1px solid ${HAIRLINE}`,
            bgcolor: '#FFFFFF',
            overflow: 'hidden',
            boxShadow: PAPER_SHADOW
          }}
        >
          {/* Editorial Sheet Top Bar */}
          <Box
            sx={{
              flexShrink: 0,
              px: { xs: 2, sm: 3.2, md: 3.8 },
              py: { xs: 1.15, sm: 1.45 },
              borderBottom: `1px solid ${HAIRLINE}`,
              bgcolor: '#FCFDFE',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1
            }}
          >
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box display="flex" alignItems="baseline" gap={0.6}>
                <Typography
                  sx={{
                    fontFamily: FONT_MONO,
                    fontSize: '0.67rem',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    color: INK_MUTED,
                    textTransform: 'uppercase',
                    mr: 0.3
                  }}
                >
                  Q
                </Typography>
                <Typography
                  sx={{
                    fontFamily: FONT_SERIF,
                    fontSize: { xs: '1.65rem', sm: '1.95rem' },
                    lineHeight: 0.9,
                    color: INK,
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  {pad2(currentIdx + 1)}
                </Typography>
                <Typography
                  sx={{
                    fontFamily: FONT_MONO,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#94A3B8',
                    fontVariantNumeric: 'tabular-nums'
                  }}
                >
                  / {pad2(totalQ)}
                </Typography>
              </Box>

              <Divider orientation="vertical" flexItem sx={{ height: 18, alignSelf: 'center', borderColor: HAIRLINE }} />

              {isCurrentMarked ? (
                <Chip
                  size="small"
                  icon={<BookmarkRoundedIcon sx={{ fontSize: '14px !important', color: `${VIOLET} !important` }} />}
                  label="Marked for Review"
                  sx={{
                    height: 24,
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    bgcolor: VIOLET_SOFT,
                    color: VIOLET,
                    border: '1px solid #DDD6FE'
                  }}
                />
              ) : isCurrentAnswered ? (
                <Chip
                  size="small"
                  icon={<CheckCircleRoundedIcon sx={{ fontSize: '14px !important', color: `${EMERALD} !important` }} />}
                  label="Saved"
                  sx={{
                    height: 24,
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    bgcolor: EMERALD_SOFT,
                    color: '#065F46',
                    border: '1px solid #A7F3D0'
                  }}
                />
              ) : (
                <Typography sx={{ fontSize: '0.73rem', fontWeight: 600, color: INK_MUTED }}>
                  Not answered yet
                </Typography>
              )}
            </Box>

            <Box display="flex" alignItems="center" gap={1.2}>
              {/* Subtle keyboard shortcut hint on wide screens */}
              <Box
                sx={{
                  display: { xs: 'none', xl: 'inline-flex' },
                  alignItems: 'center',
                  gap: 0.7,
                  color: INK_MUTED,
                  pr: 1,
                  borderRight: `1px solid ${HAIRLINE}`
                }}
              >
                <KeyboardOutlinedIcon sx={{ fontSize: 15, color: '#94A3B8' }} />
                <span className="ep-kbd">A–D</span>
                <span className="ep-kbd">←</span>
                <span className="ep-kbd">→</span>
                <span className="ep-kbd">M</span>
              </Box>

              <Box
                sx={{
                  fontFamily: FONT_MONO,
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  px: 1.15,
                  py: 0.4,
                  borderRadius: '8px',
                  bgcolor: '#F3F6FB',
                  color: '#334155',
                  border: `1px solid ${HAIRLINE}`,
                  letterSpacing: '0.03em'
                }}
              >
                +{activeQ?.marks ?? 1} {Number(activeQ?.marks ?? 1) === 1 ? 'MARK' : 'MARKS'}
              </Box>
            </Box>
          </Box>

          {/* Scrollable Reading Canvas */}
          {activeQ ? (
            <Box
              key={currentIdx}
              className="ep-scroll"
              sx={{
                flexGrow: 1,
                minHeight: 0,
                overflowY: 'auto',
                px: { xs: 2, sm: 3.2, md: 4.4 },
                py: { xs: 2.2, sm: 3.2 },
                animation: 'epQuestionIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) both'
              }}
            >
              <Box sx={{ maxWidth: 860 }}>
                {/* Bilingual Question Block */}
                <Box sx={{ mb: { xs: 2.6, sm: 3.4 } }}>
                  {(langMode === 'both' || langMode === 'en') && activeQ.questionEn && (
                    <Typography
                      sx={{
                        fontFamily: FONT_SANS,
                        fontWeight: 700,
                        color: INK,
                        lineHeight: 1.55,
                        letterSpacing: '-0.012em',
                        fontSize: { xs: '1.08rem', sm: '1.22rem', md: '1.3rem' }
                      }}
                    >
                      {activeQ.questionEn}
                    </Typography>
                  )}

                  {langMode === 'both' && activeQ.questionEn && activeQ.questionHi && (
                    <Box
                      aria-hidden="true"
                      sx={{
                        width: 44,
                        height: 2,
                        borderRadius: '999px',
                        bgcolor: '#DCE6F7',
                        my: 1.5
                      }}
                    />
                  )}

                  {(langMode === 'both' || langMode === 'hi') && activeQ.questionHi && (
                    <Typography
                      sx={{
                        fontFamily: FONT_HI,
                        fontWeight: 700,
                        color: langMode === 'hi' ? INK : INK_HI,
                        lineHeight: 1.65,
                        fontSize: { xs: '1.06rem', sm: '1.18rem', md: '1.24rem' }
                      }}
                    >
                      {activeQ.questionHi}
                    </Typography>
                  )}

                  {!activeQ.questionEn && !activeQ.questionHi && (
                    <Typography color={INK_MUTED}>Question text unavailable</Typography>
                  )}
                </Box>

                {/* Tactile Answer Options */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 1.2, sm: 1.4 } }}>
                  {[0, 1, 2, 3].map((optIdx) => {
                    const enOpt = activeQ.optionsEn?.[optIdx] || '';
                    const hiOpt = activeQ.optionsHi?.[optIdx] || '';
                    if (!enOpt && !hiOpt) return null;
                    const isSelected = Number(selectedOpt) === optIdx;

                    return (
                      <Box
                        key={optIdx}
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onClick={() => handleSelectOption(optIdx)}
                        onKeyDown={(e) => {
                          if (e.key === ' ' || e.key === 'Enter') {
                            e.preventDefault();
                            handleSelectOption(optIdx);
                          }
                        }}
                        sx={{
                          position: 'relative',
                          px: { xs: 1.5, sm: 2.1 },
                          py: { xs: 1.35, sm: 1.75 },
                          borderRadius: '16px',
                          border: isSelected ? `1.75px solid ${COBALT}` : `1.25px solid ${HAIRLINE}`,
                          bgcolor: isSelected ? COBALT_SOFT : '#FFFFFF',
                          boxShadow: isSelected
                            ? '0 0 0 4px rgba(29, 78, 216, 0.08), 0 12px 24px -14px rgba(29, 78, 216, 0.35)'
                            : CARD_SHADOW_SOFT,
                          cursor: 'pointer',
                          userSelect: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: { xs: 1.4, sm: 2 },
                          outline: 'none',
                          transition: 'all 0.16s cubic-bezier(0.22, 1, 0.36, 1)',
                          '&:hover': {
                            borderColor: isSelected ? COBALT : '#B9C8E4',
                            bgcolor: isSelected ? COBALT_SOFT : '#F9FBFF',
                            transform: 'translateY(-1.5px)',
                            boxShadow: isSelected
                              ? '0 0 0 4px rgba(29, 78, 216, 0.10), 0 14px 28px -14px rgba(29, 78, 216, 0.38)'
                              : '0 10px 22px -12px rgba(11, 18, 32, 0.14)'
                          },
                          '&:active': {
                            transform: 'translateY(0) scale(0.995)'
                          },
                          '&:focus-visible': {
                            boxShadow: '0 0 0 4px rgba(29, 78, 216, 0.22)'
                          }
                        }}
                      >
                        {/* Letter Keycap */}
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: '11px',
                            fontFamily: FONT_MONO,
                            fontWeight: 700,
                            fontSize: '0.88rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            background: isSelected
                              ? 'linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%)'
                              : '#F3F6FB',
                            color: isSelected ? '#FFFFFF' : '#475569',
                            border: isSelected ? 'none' : '1px solid #E2E8F0',
                            boxShadow: isSelected ? '0 6px 14px -6px rgba(29, 78, 216, 0.65)' : 'none',
                            transition: 'all 0.18s ease'
                          }}
                        >
                          {OPTION_LETTERS[optIdx]}
                        </Box>

                        {/* Option Copy */}
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          {(langMode === 'both' || langMode === 'en') && enOpt && (
                            <Typography
                              sx={{
                                fontFamily: FONT_SANS,
                                fontSize: { xs: '0.94rem', sm: '1.01rem' },
                                fontWeight: isSelected ? 700 : 600,
                                color: isSelected ? '#0F2557' : INK,
                                lineHeight: 1.45
                              }}
                            >
                              {enOpt}
                            </Typography>
                          )}
                          {(langMode === 'both' || langMode === 'hi') && hiOpt && (
                            <Typography
                              sx={{
                                fontFamily: FONT_HI,
                                fontSize: { xs: '0.94rem', sm: '1.0rem' },
                                fontWeight: isSelected ? 700 : 500,
                                color: langMode === 'both' && enOpt ? (isSelected ? '#1E40AF' : '#334155') : (isSelected ? '#0F2557' : INK),
                                mt: langMode === 'both' && enOpt ? 0.3 : 0,
                                lineHeight: 1.5
                              }}
                            >
                              {hiOpt}
                            </Typography>
                          )}
                        </Box>

                        {/* Crisp Animated Selection Indicator */}
                        <Box
                          sx={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: isSelected ? `2px solid ${COBALT}` : '1.75px solid #CFD8E6',
                            bgcolor: isSelected ? COBALT : 'transparent',
                            transition: 'all 0.18s ease'
                          }}
                        >
                          {isSelected && (
                            <CheckRoundedIcon
                              sx={{
                                fontSize: 15,
                                color: '#FFFFFF',
                                animation: 'epPop 0.24s cubic-bezier(0.22, 1, 0.36, 1) both'
                              }}
                            />
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            </Box>
          ) : (
            <Box sx={{ flexGrow: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 4, textAlign: 'center' }}>
              <Typography color={INK_MUTED}>No questions loaded in this exam paper.</Typography>
            </Box>
          )}

          {/* Action Dock Footer */}
          <Box
            sx={{
              flexShrink: 0,
              px: { xs: 1.5, sm: 3.2, md: 3.8 },
              py: { xs: 1.15, sm: 1.45 },
              bgcolor: '#FCFDFE',
              borderTop: `1px solid ${HAIRLINE}`,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1.1,
              '& .MuiButton-root': {
                textTransform: 'none',
                fontFamily: FONT_SANS,
                fontWeight: 700,
                borderRadius: '11px',
                fontSize: { xs: '0.76rem', sm: '0.84rem' },
                py: { xs: 0.72, sm: 0.9 },
                px: { xs: 1.3, sm: 1.9 }
              }
            }}
          >
            <Box display="flex" gap={1} flexWrap="wrap">
              <Button
                variant="outlined"
                disabled={currentIdx === 0}
                startIcon={<ChevronLeftRoundedIcon sx={{ fontSize: 19 }} />}
                onClick={() => goToQuestion(currentIdx - 1)}
                sx={{
                  borderColor: HAIRLINE,
                  color: '#334155',
                  bgcolor: '#FFFFFF',
                  '&:hover': { bgcolor: '#F8FAFD', borderColor: '#CBD5E1' },
                  '&.Mui-disabled': { borderColor: '#EEF2F7', color: '#CBD5E1' }
                }}
              >
                Previous
              </Button>
              <Button
                variant="outlined"
                startIcon={<BackspaceOutlinedIcon sx={{ fontSize: 16 }} />}
                onClick={handleClearResponse}
                disabled={selectedOpt === undefined}
                sx={{
                  borderColor: HAIRLINE,
                  color: INK_SECONDARY,
                  bgcolor: '#FFFFFF',
                  '&:hover': { bgcolor: ROSE_SOFT, borderColor: '#FECDD3', color: ROSE },
                  '&.Mui-disabled': { borderColor: '#EEF2F7', color: '#CBD5E1' }
                }}
              >
                Clear
              </Button>
            </Box>

            <Box display="flex" gap={1} flexWrap="wrap">
              <Button
                variant="outlined"
                startIcon={isCurrentMarked ? <BookmarkRoundedIcon sx={{ fontSize: 17 }} /> : <BookmarkBorderRoundedIcon sx={{ fontSize: 17 }} />}
                onClick={handleMarkAndNext}
                sx={{
                  borderColor: isCurrentMarked ? '#A78BFA' : '#DDD6FE',
                  color: VIOLET,
                  bgcolor: isCurrentMarked ? VIOLET_SOFT : '#FFFFFF',
                  '&:hover': { bgcolor: VIOLET_SOFT, borderColor: '#8B5CF6' }
                }}
              >
                Mark &amp; Next
              </Button>
              <Button
                variant="contained"
                endIcon={<ChevronRightRoundedIcon sx={{ fontSize: 19 }} />}
                onClick={handleSaveAndNext}
                sx={{
                  px: { xs: 1.9, sm: 2.8 },
                  background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
                  color: '#FFFFFF',
                  boxShadow: '0 10px 22px -10px rgba(29, 78, 216, 0.55)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #0B2154 0%, #1E40AF 100%)',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 14px 26px -10px rgba(29, 78, 216, 0.65)'
                  }
                }}
              >
                {currentIdx + 1 < totalQ ? 'Save & Next' : 'Save Response'}
              </Button>
            </Box>
          </Box>
        </Paper>

        {/* ================= RIGHT: OMR QUESTION INDEX ================= */}
        <Paper
          elevation={0}
          sx={{
            height: '100%',
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderRadius: { xs: '18px', md: '24px' },
            border: `1px solid ${HAIRLINE}`,
            bgcolor: '#FFFFFF',
            p: { xs: 1.6, md: 2.2 },
            boxShadow: PAPER_SHADOW
          }}
        >
          {/* Palette Header with SVG Progress Ring */}
          <Box
            sx={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              pb: 1.5,
              borderBottom: `1px solid ${HAIRLINE}`
            }}
          >
            {renderProgressRing(stats.pct, 48, 4.5)}
            <Box minWidth={0} flex={1}>
              <Typography sx={{ fontWeight: 800, fontSize: '0.92rem', color: INK, lineHeight: 1.2 }}>
                Question Palette
              </Typography>
              <Typography sx={{ fontSize: '0.73rem', color: INK_MUTED, fontWeight: 600, mt: 0.25, fontVariantNumeric: 'tabular-nums' }}>
                <strong style={{ color: EMERALD }}>{stats.answered}</strong> answered &bull; {stats.unattempted} remaining
              </Typography>
            </Box>
          </Box>

          {/* Accurate 2×2 Status Legend Pills */}
          <Box
            sx={{
              flexShrink: 0,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 0.85,
              py: 1.35
            }}
          >
            {[
              { label: 'Answered', count: stats.answered, bg: EMERALD_SOFT, dot: EMERALD, text: '#065F46', border: '#D1FAE5' },
              { label: 'Skipped', count: stats.notAnswered, bg: ROSE_SOFT, dot: ROSE, text: '#9F1239', border: '#FFE4E6' },
              { label: 'Review', count: stats.marked, bg: VIOLET_SOFT, dot: VIOLET, text: '#5B21B6', border: '#EDE9FE' },
              { label: 'Unvisited', count: stats.notVisited, bg: '#F4F6FA', dot: '#94A3B8', text: '#475569', border: '#E4E9F2' }
            ].map((item) => (
              <Box
                key={item.label}
                sx={{
                  px: 1.1,
                  py: 0.65,
                  borderRadius: '10px',
                  bgcolor: item.bg,
                  border: `1px solid ${item.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 0.6
                }}
              >
                <Box display="flex" alignItems="center" gap={0.7}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '3px', bgcolor: item.dot, flexShrink: 0 }} />
                  <Typography sx={{ fontSize: '0.69rem', fontWeight: 700, color: item.text }}>
                    {item.label}
                  </Typography>
                </Box>
                <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.72rem', fontWeight: 700, color: item.text, fontVariantNumeric: 'tabular-nums' }}>
                  {item.count}
                </Typography>
              </Box>
            ))}
          </Box>

          {/* Whisper-Quiet Quick Filter */}
          <Box
            sx={{
              flexShrink: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 0.5,
              p: 0.4,
              mb: 1.2,
              borderRadius: '10px',
              bgcolor: '#F3F6FB',
              border: `1px solid ${HAIRLINE}`
            }}
          >
            {[
              { id: 'all', label: `All (${totalQ})` },
              { id: 'pending', label: `Left (${stats.unattempted})` },
              { id: 'review', label: `Review (${stats.marked})` }
            ].map((f) => {
              const active = paletteFilter === f.id;
              return (
                <Box
                  key={f.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setPaletteFilter(f.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPaletteFilter(f.id);
                    }
                  }}
                  sx={{
                    py: 0.48,
                    borderRadius: '7px',
                    textAlign: 'center',
                    fontSize: '0.67rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    userSelect: 'none',
                    color: active ? COBALT : INK_SECONDARY,
                    bgcolor: active ? '#FFFFFF' : 'transparent',
                    boxShadow: active ? '0 2px 6px -1px rgba(11, 18, 32, 0.12)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {f.label}
                </Box>
              );
            })}
          </Box>

          {/* Scrollable Tactile OMR Grid */}
          <Box
            className="ep-scroll"
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              pr: 0.4
            }}
          >
            {paletteIndices.length === 0 ? (
              <Box sx={{ py: 4, textAlign: 'center' }}>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: INK_MUTED }}>
                  No questions in this filter.
                </Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                  gap: 0.85,
                  p: '3px'
                }}
              >
                {paletteIndices.map((idx) => {
                  const isAns = answers[String(idx)] !== undefined;
                  const isMarked = markedForReview.includes(idx);
                  const isVis = visited.has(idx);
                  const isCurr = idx === currentIdx;

                  let bg = '#F4F6FA';
                  let fg = '#475569';
                  let bd = '#E4E9F2';

                  if (isMarked) {
                    bg = VIOLET;
                    fg = '#FFFFFF';
                    bd = VIOLET;
                  } else if (isAns) {
                    bg = EMERALD;
                    fg = '#FFFFFF';
                    bd = EMERALD;
                  } else if (isVis) {
                    bg = ROSE;
                    fg = '#FFFFFF';
                    bd = ROSE;
                  }

                  return (
                    <Button
                      key={idx}
                      size="small"
                      onClick={() => goToQuestion(idx)}
                      sx={{
                        position: 'relative',
                        minWidth: 0,
                        height: 36,
                        p: 0,
                        borderRadius: '10px',
                        fontFamily: FONT_MONO,
                        fontWeight: 700,
                        fontSize: '0.74rem',
                        fontVariantNumeric: 'tabular-nums',
                        bgcolor: bg,
                        color: fg,
                        border: `1px solid ${bd}`,
                        boxShadow: isCurr
                          ? '0 0 0 2.5px #FFFFFF, 0 0 0 4.5px #1D4ED8'
                          : isAns || isMarked || isVis
                            ? '0 3px 8px -3px rgba(11, 18, 32, 0.28)'
                            : 'none',
                        transition: 'transform 0.14s ease, box-shadow 0.14s ease, opacity 0.14s ease',
                        '&:hover': {
                          bgcolor: bg,
                          transform: 'translateY(-1px)',
                          opacity: 0.92
                        }
                      }}
                    >
                      {idx + 1}
                      {isMarked && isAns && (
                        <Box
                          aria-hidden="true"
                          sx={{
                            position: 'absolute',
                            top: 3,
                            right: 3,
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            bgcolor: '#34D399',
                            border: '1px solid #FFFFFF'
                          }}
                        />
                      )}
                    </Button>
                  );
                })}
              </Box>
            )}
          </Box>

          {/* Bottom Submit CTA */}
          <Button
            fullWidth
            variant="contained"
            size="large"
            startIcon={<DoneAllRoundedIcon sx={{ fontSize: 19 }} />}
            onClick={() => setConfirmSubmitOpen(true)}
            sx={{
              flexShrink: 0,
              mt: { xs: 1.2, md: 1.8 },
              py: 1.2,
              borderRadius: '13px',
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: '0.88rem',
              textTransform: 'none',
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              boxShadow: '0 10px 22px -10px rgba(5, 150, 105, 0.55)',
              transition: 'all 0.2s ease',
              '&:hover': {
                background: 'linear-gradient(135deg, #047857 0%, #065F46 100%)',
                transform: 'translateY(-1px)',
                boxShadow: '0 14px 26px -10px rgba(5, 150, 105, 0.65)'
              }
            }}
          >
            Submit Final Exam
          </Button>
        </Paper>
      </Box>

      {/* ===========================================================
          SUBMIT CONFIRMATION DIALOG (ATTEMPT SUMMARY ONLY — NO SCORES)
         =========================================================== */}
      <Dialog
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{
          backdrop: {
            sx: { backdropFilter: 'blur(6px)', backgroundColor: 'rgba(11, 18, 32, 0.28)' }
          }
        }}
        PaperProps={{
          sx: {
            borderRadius: '24px',
            border: `1px solid ${HAIRLINE}`,
            boxShadow: PAPER_SHADOW,
            overflow: 'hidden',
            fontFamily: FONT_SANS
          }
        }}
      >
        <Box sx={{ height: 3, background: 'linear-gradient(90deg, #1D4ED8 0%, #10B981 100%)' }} />
        <DialogTitle sx={{ pt: 2.8, pb: 1, fontFamily: FONT_SERIF, fontSize: '1.9rem', fontWeight: 400, color: INK, lineHeight: 1.1 }}>
          Submit Examination?
        </DialogTitle>
        <DialogContent sx={{ pt: '4px !important' }}>
          <Typography sx={{ fontFamily: FONT_HI, fontSize: '0.86rem', color: INK_SECONDARY, mb: 2.2, lineHeight: 1.6 }}>
            क्या आप अपनी परीक्षा अंतिम रूप से जमा (Submit) करना चाहते हैं? जमा करने के बाद उत्तर बदले नहीं जा सकेंगे।
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 1.1
            }}
          >
            {[
              { label: 'Answered', val: stats.answered, bg: EMERALD_SOFT, color: '#065F46', border: '#A7F3D0' },
              { label: 'Review', val: stats.marked, bg: VIOLET_SOFT, color: '#5B21B6', border: '#DDD6FE' },
              { label: 'Remaining', val: stats.unattempted, bg: ROSE_SOFT, color: '#9F1239', border: '#FECDD3' }
            ].map((s) => (
              <Box
                key={s.label}
                sx={{
                  py: 1.5,
                  px: 1,
                  borderRadius: '14px',
                  bgcolor: s.bg,
                  border: `1px solid ${s.border}`,
                  textAlign: 'center'
                }}
              >
                <Typography sx={{ fontFamily: FONT_MONO, fontSize: '1.45rem', fontWeight: 700, color: s.color, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                  {s.val}
                </Typography>
                <Typography sx={{ fontSize: '0.67rem', fontWeight: 700, color: s.color, mt: 0.4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {s.label}
                </Typography>
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.8, pt: 1.6, justifyContent: 'space-between', gap: 1.2 }}>
          <Button
            onClick={() => setConfirmSubmitOpen(false)}
            sx={{
              textTransform: 'none',
              fontFamily: FONT_SANS,
              fontWeight: 700,
              color: INK_SECONDARY,
              borderRadius: '11px',
              px: 2.2,
              py: 1,
              '&:hover': { bgcolor: '#F3F6FB', color: INK }
            }}
          >
            Back to Exam
          </Button>
          <Button
            variant="contained"
            disabled={submittingExam}
            onClick={handleFinalSubmit}
            startIcon={submittingExam ? <CircularProgress size={16} color="inherit" /> : <DoneAllRoundedIcon sx={{ fontSize: 18 }} />}
            sx={{
              textTransform: 'none',
              fontFamily: FONT_SANS,
              fontWeight: 700,
              borderRadius: '11px',
              px: 2.8,
              py: 1,
              bgcolor: EMERALD,
              boxShadow: '0 10px 20px -8px rgba(5, 150, 105, 0.55)',
              '&:hover': { bgcolor: '#047857' }
            }}
          >
            {submittingExam ? 'Submitting...' : 'Yes, Submit Exam'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ExamPortal;
