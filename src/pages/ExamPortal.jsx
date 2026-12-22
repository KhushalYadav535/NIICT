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
import LockClockIcon from '@mui/icons-material/LockClock';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import TimerIcon from '@mui/icons-material/Timer';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import RefreshIcon from '@mui/icons-material/Refresh';
import LogoutIcon from '@mui/icons-material/Logout';
import SchoolIcon from '@mui/icons-material/School';
import TranslateIcon from '@mui/icons-material/Translate';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import niictLogo from '../assets/logo.jpg';
import { examApi } from '../utils/examApi';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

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

const ExamPortal = () => {
  // Stage: 'login' | 'waiting' | 'exam' | 'submitted'
  const [stage, setStage] = useState('login');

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
        setStage('waiting');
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
        if (res.candidate?.examStatus === 'in_progress') {
          setStage('exam');
        } else {
          setStage('waiting');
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

  // Poll every 4 seconds while waiting for Center Manager permission
  useEffect(() => {
    if (stage !== 'waiting' || !candidate?._id) return undefined;
    const timer = setInterval(() => {
      refreshPermissionStatus(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [stage, candidate?._id, refreshPermissionStatus]);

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

  const goToQuestion = (idx) => {
    if (idx < 0 || idx >= totalQ) return;
    setCurrentIdx(idx);
    setVisited((prev) => {
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  };

  const handleSelectOption = (optIdx) => {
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
  };

  const handleClearResponse = () => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[String(currentIdx)];
      return next;
    });
  };

  const handleMarkAndNext = () => {
    setMarkedForReview((prev) => (prev.includes(currentIdx) ? prev : [...prev, currentIdx]));
    if (currentIdx + 1 < totalQ) {
      goToQuestion(currentIdx + 1);
    }
  };

  const handleSaveAndNext = () => {
    setMarkedForReview((prev) => prev.filter((x) => x !== currentIdx));
    if (currentIdx + 1 < totalQ) {
      goToQuestion(currentIdx + 1);
    }
  };

  const answeredCount = useMemo(() => {
    return questions.reduce((cnt, _q, idx) => (answers[String(idx)] !== undefined ? cnt + 1 : cnt), 0);
  }, [questions, answers]);

  const handleLogout = () => {
    setStage('login');
    setCandidate(null);
    setPaper(null);
    setPaperMeta(null);
    setAnswers({});
    setMarkedForReview([]);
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
  // STAGE 4: THANK YOU ONLY SCREEN (NO MARKS SHOWN TO STUDENT!)
  // ===================================================================
  if (stage === 'submitted') {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #ECFDF5 0%, #F8FAFC 60%, #EFF6FF 100%)',
          py: { xs: 4, md: 7 },
          px: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Paper
          elevation={0}
          sx={{
            maxWidth: 560,
            width: '100%',
            borderRadius: '24px',
            border: '2px solid #A7F3D0',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 22px 50px -15px rgba(5, 150, 105, 0.2)',
            p: { xs: 3, sm: 4.5 },
            textAlign: 'center'
          }}
        >
          <Box
            sx={{
              width: 82,
              height: 82,
              borderRadius: '50%',
              bgcolor: '#ECFDF5',
              border: '3px solid #10B981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2
            }}
          >
            <CheckCircleIcon sx={{ fontSize: 48, color: '#059669' }} />
          </Box>

          <Typography variant="h4" fontWeight={900} color="#065F46" gutterBottom>
            धन्यवाद! / Thank You!
          </Typography>

          <Typography variant="body1" fontWeight={700} color="#0F172A" sx={{ mb: 0.6 }}>
            आपकी परीक्षा सफलतापूर्वक जमा हो गई है।
          </Typography>
          <Typography variant="body2" color="#475569" sx={{ mb: 3 }}>
            Your examination has been submitted successfully. Thank you for appearing in the exam at NIICT Computer Institute Janghai.
          </Typography>

          {candidate && (
            <Paper
              elevation={0}
              sx={{
                p: 2.2,
                mb: 3,
                borderRadius: '16px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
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
                  width: 68,
                  height: 76,
                  borderRadius: '12px',
                  bgcolor: '#1D4ED8',
                  fontSize: '1.5rem',
                  fontWeight: 800,
                  border: '2px solid #CBD5E1'
                }}
              >
                {(candidate.studentName || 'S').charAt(0).toUpperCase()}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Chip
                  size="small"
                  label={`Roll / Reg No: ${candidate.registrationNumber}`}
                  sx={{ height: 22, fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8', mb: 0.6 }}
                />
                <Typography variant="subtitle1" fontWeight={800} color="#0F172A" sx={{ lineHeight: 1.2 }}>
                  {candidate.studentName}
                </Typography>
                <Typography variant="caption" color="#475569" display="block">
                  Father&apos;s Name: <strong>{candidate.fatherName || '—'}</strong> &bull; DOB: <strong>{formatDobDisplay(candidate.dob)}</strong>
                </Typography>
                <Typography variant="caption" color="#475569" display="block">
                  Course: <strong>{candidate.course || '—'}</strong>
                </Typography>
                {submittedAt && (
                  <Typography variant="caption" color="#059669" fontWeight={700} display="block" mt={0.4}>
                    Submitted at: {new Date(submittedAt).toLocaleString('en-IN')}
                  </Typography>
                )}
              </Box>
            </Paper>
          )}

          <Button
            variant="contained"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '12px',
              px: 3.5,
              py: 1.2,
              backgroundColor: '#0F2B6B'
            }}
          >
            Finish &amp; Return to Exam Login
          </Button>
        </Paper>
      </Box>
    );
  }

  // ===================================================================
  // STAGE 2: CANDIDATE PROFILE & CENTER MANAGER PERMISSION GATE
  // ===================================================================
  if (stage === 'waiting') {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          backgroundColor: '#F1F5F9',
          py: { xs: 2, md: 3 },
          px: 2
        }}
      >
        <Box sx={{ maxWidth: 840, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {authError && (
            <Alert severity="error" onClose={() => setAuthError('')} sx={{ borderRadius: '12px' }}>
              {authError}
            </Alert>
          )}

          {/* Student Identity Card: Photo, Name, Father's Name, DOB, Course */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: '20px',
              overflow: 'hidden',
              border: '1.5px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.1)'
            }}
          >
            <Box
              sx={{
                background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
                color: '#FFFFFF',
                px: 3,
                py: 1.8,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1
              }}
            >
              <Box display="flex" alignItems="center" gap={1.2}>
                <SchoolIcon sx={{ color: '#FDE68A' }} />
                <Typography variant="subtitle1" fontWeight={800}>
                  NIICT Computer Institute Janghai — Candidate Verification Card
                </Typography>
              </Box>
              <Button
                size="small"
                onClick={handleLogout}
                startIcon={<LogoutIcon />}
                sx={{ color: '#DBEAFE', textTransform: 'none', fontWeight: 700 }}
              >
                Logout
              </Button>
            </Box>

            <Box sx={{ p: { xs: 2, sm: 2.5 }, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2.5, alignItems: { xs: 'center', sm: 'flex-start' } }}>
              <Box
                sx={{
                  width: 118,
                  height: 140,
                  borderRadius: '14px',
                  border: '2.5px solid #1E3A8A',
                  overflow: 'hidden',
                  bgcolor: '#EFF6FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 6px 16px rgba(15, 23, 42, 0.12)'
                }}
              >
                {candidate?.photo ? (
                  <img src={candidate.photo} alt={candidate.studentName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <Typography variant="h2" fontWeight={900} color="#1D4ED8">
                    {(candidate?.studentName || 'S').charAt(0).toUpperCase()}
                  </Typography>
                )}
              </Box>

              <Box sx={{ flex: 1, width: '100%' }}>
                <Chip
                  size="small"
                  label={`Roll / Registration No: ${candidate?.registrationNumber || '—'}`}
                  sx={{ fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8', mb: 1.2, border: '1px solid #93C5FD' }}
                />

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.3 }}>
                  <Box sx={{ p: 1.4, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="#64748B" fontWeight={700}>STUDENT NAME (छात्र/छात्रा का नाम)</Typography>
                    <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                      {candidate?.studentName || '—'}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.4, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="#64748B" fontWeight={700}>FATHER&apos;S NAME (पिता का नाम)</Typography>
                    <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                      {candidate?.fatherName || '—'}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.4, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="#64748B" fontWeight={700}>DATE OF BIRTH (जन्म तिथि)</Typography>
                    <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                      {formatDobDisplay(candidate?.dob)}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.4, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" color="#64748B" fontWeight={700}>COURSE (कोर्स)</Typography>
                    <Typography variant="subtitle1" fontWeight={800} color="#1D4ED8">
                      {candidate?.course || paperMeta?.course || '—'}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Paper>

          {/* Exam Instructions & Permission Gate Card */}
          <Paper
            elevation={0}
            sx={{
              borderRadius: '20px',
              border: isManagerReady ? '2px solid #86EFAC' : '2px solid #FCD34D',
              backgroundColor: '#FFFFFF',
              p: { xs: 2.5, sm: 3.5 }
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
              <Box>
                <Typography variant="h6" fontWeight={900} color="#0F172A">
                  {paperMeta?.title || 'NIICT Examination'}
                </Typography>
                <Typography variant="body2" color="#475569" fontWeight={600}>
                  Duration: <strong>{paperMeta?.durationMinutes || 90} Minutes</strong> &bull; Total Questions:{' '}
                  <strong>{paper?.questions?.length || paperMeta?.questionCount || paperMeta?.totalQuestionsTarget || 100} Questions</strong> &bull; Language: <strong>हिन्दी &amp; English</strong>
                </Typography>
              </Box>
              <Chip
                icon={isManagerReady ? <CheckCircleIcon /> : <LockClockIcon />}
                label={isManagerReady ? 'Center Manager Approved' : 'Waiting Center Manager Permission'}
                sx={{
                  fontWeight: 800,
                  bgcolor: isManagerReady ? '#DCFCE7' : '#FEF3C7',
                  color: isManagerReady ? '#15803D' : '#B45309',
                  border: `1px solid ${isManagerReady ? '#86EFAC' : '#FCD34D'}`
                }}
              />
            </Box>

            {paperMeta?.instructions && (
              <Box sx={{ p: 2, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', mb: 2.5 }}>
                <Typography variant="caption" fontWeight={800} color="#1E3A8A" display="block" mb={0.6}>
                  परीक्षा निर्देश / EXAM INSTRUCTIONS:
                </Typography>
                <Typography variant="body2" color="#334155" sx={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
                  {paperMeta.instructions}
                </Typography>
              </Box>
            )}

            {!isManagerReady ? (
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: '14px',
                  bgcolor: '#FFFBEB',
                  border: '1.5px solid #F59E0B',
                  textAlign: 'center'
                }}
              >
                <LockClockIcon sx={{ fontSize: 42, color: '#D97706', mb: 0.5 }} />
                <Typography variant="subtitle1" fontWeight={900} color="#92400E">
                  सेंटर मैनेजर की अनुमति की प्रतीक्षा है (Waiting for Center Manager Permission)
                </Typography>
                <Typography variant="body2" color="#78350F" sx={{ mt: 0.5, mb: 2 }}>
                  जब तक सेंटर मैनेजर द्वारा अनुमति नहीं दी जाती, तब तक Exam शुरू नहीं होगा। अनुमति मिलते ही यह पेज अपने आप अनलॉक हो जाएगा।
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={checkingPermission ? <CircularProgress size={16} /> : <RefreshIcon />}
                  onClick={() => refreshPermissionStatus(false)}
                  disabled={checkingPermission}
                  sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px', borderColor: '#D97706', color: '#B45309' }}
                >
                  {checkingPermission ? 'Checking...' : 'Check Permission Now'}
                </Button>
              </Box>
            ) : (
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
                <Typography variant="body2" color="#047857" fontWeight={700}>
                  ✓ सेंटर मैनेजर द्वारा परीक्षा की अनुमति मिल चुकी है। आप नीचे क्लिक करके परीक्षा शुरू कर सकते हैं।
                </Typography>
                <Button
                  variant="contained"
                  size="large"
                  disabled={startingExam || totalQ === 0}
                  startIcon={startingExam ? <CircularProgress size={18} color="inherit" /> : <PlayArrowIcon />}
                  onClick={handleStartExam}
                  sx={{
                    px: 4,
                    py: 1.4,
                    borderRadius: '12px',
                    fontWeight: 900,
                    fontSize: '1rem',
                    textTransform: 'none',
                    background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                    boxShadow: '0 8px 20px rgba(5, 150, 105, 0.35)'
                  }}
                >
                  {totalQ === 0
                    ? 'No Questions Fed in Paper Yet'
                    : startingExam
                      ? 'Starting Exam...'
                      : 'Start Exam / परीक्षा शुरू करें'}
                </Button>
              </Box>
            )}
          </Paper>
        </Box>
      </Box>
    );
  }

  // ===================================================================
  // STAGE 3: LIVE EXAM INTERFACE (90 MIN, 100 QUESTIONS, HI + EN)
  // ===================================================================
  const timerUrgent = remainingSeconds <= 180;
  const timerWarn = remainingSeconds <= 600 && !timerUrgent;
  const selectedOpt = answers[String(currentIdx)];

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#F1F5F9', pb: 4 }}>
      {/* TOP EXAM HEADER WITH STUDENT PHOTO, NAME/FATHER NAME, DOB, COURSE & TIMER */}
      <Paper
        elevation={0}
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1050,
          borderRadius: 0,
          borderBottom: '2px solid #CBD5E1',
          background: 'linear-gradient(135deg, #0F2B6B 0%, #1E3A8A 100%)',
          color: '#FFFFFF',
          px: { xs: 1.5, md: 3 },
          py: 1.2
        }}
      >
        <Box
          sx={{
            maxWidth: 1400,
            mx: 'auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5
          }}
        >
          {/* Student Profile Strip */}
          <Box display="flex" alignItems="center" gap={1.5}>
            <Avatar
              src={candidate?.photo || undefined}
              alt={candidate?.studentName}
              sx={{
                width: 48,
                height: 54,
                borderRadius: '10px',
                border: '2px solid #93C5FD',
                bgcolor: '#2563EB',
                fontWeight: 800
              }}
            >
              {(candidate?.studentName || 'S').charAt(0).toUpperCase()}
            </Avatar>
            <Box>
              <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <Typography variant="subtitle2" fontWeight={900} color="#FFFFFF">
                  {candidate?.studentName}
                  {candidate?.fatherName ? ` / S/O ${candidate.fatherName}` : ''}
                </Typography>
                <Chip
                  size="small"
                  label={candidate?.registrationNumber}
                  sx={{ height: 20, fontSize: '0.7rem', fontWeight: 800, bgcolor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }}
                />
              </Box>
              <Typography variant="caption" sx={{ color: '#DBEAFE', display: 'block', fontWeight: 600 }}>
                DOB: <strong>{formatDobDisplay(candidate?.dob)}</strong> &bull; Course: <strong>{candidate?.course || paper?.course}</strong> &bull; {paper?.title}
              </Typography>
            </Box>
          </Box>

          {/* Language Toggle + Timer + Submit */}
          <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
            <ToggleButtonGroup
              size="small"
              exclusive
              value={langMode}
              onChange={(e, val) => val && setLangMode(val)}
              sx={{
                bgcolor: 'rgba(255,255,255,0.12)',
                borderRadius: '10px',
                '& .MuiToggleButton-root': {
                  color: '#E2E8F0',
                  border: 'none',
                  px: 1.2,
                  py: 0.45,
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  '&.Mui-selected': {
                    bgcolor: '#FFFFFF',
                    color: '#0F2B6B'
                  }
                }
              }}
            >
              <ToggleButton value="both">
                <TranslateIcon sx={{ fontSize: 14, mr: 0.5 }} /> EN + हिन्दी
              </ToggleButton>
              <ToggleButton value="en">English</ToggleButton>
              <ToggleButton value="hi">हिन्दी</ToggleButton>
            </ToggleButtonGroup>

            <Box
              sx={{
                px: 1.6,
                py: 0.65,
                borderRadius: '10px',
                bgcolor: timerUrgent ? '#DC2626' : timerWarn ? '#D97706' : 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.35)',
                display: 'flex',
                alignItems: 'center',
                gap: 0.7
              }}
            >
              <TimerIcon sx={{ fontSize: 19, color: '#FDE68A' }} />
              <Typography variant="subtitle1" fontWeight={900} sx={{ fontFamily: 'monospace', letterSpacing: '0.04em' }}>
                {formatCountdown(remainingSeconds)}
              </Typography>
            </Box>

            <Button
              variant="contained"
              onClick={() => setConfirmSubmitOpen(true)}
              startIcon={<DoneAllIcon />}
              sx={{
                textTransform: 'none',
                fontWeight: 800,
                borderRadius: '10px',
                bgcolor: '#10B981',
                '&:hover': { bgcolor: '#059669' }
              }}
            >
              Submit Exam
            </Button>
          </Box>
        </Box>
      </Paper>

      {/* MAIN EXAM BODY */}
      <Box
        sx={{
          maxWidth: 1400,
          mx: 'auto',
          px: { xs: 1.5, md: 3 },
          pt: 2.5,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 330px' },
          gap: 2.5,
          alignItems: 'start'
        }}
      >
        {/* LEFT: QUESTION PANEL */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: '18px',
            border: '1.5px solid #CBD5E1',
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
            boxShadow: '0 8px 24px -8px rgba(15, 23, 42, 0.08)'
          }}
        >
          <Box
            sx={{
              px: 3,
              py: 1.6,
              backgroundColor: '#F8FAFC',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1
            }}
          >
            <Box display="flex" alignItems="center" gap={1}>
              <Chip
                label={`Question ${currentIdx + 1} / ${totalQ}`}
                sx={{ fontWeight: 900, bgcolor: '#0F2B6B', color: '#FFFFFF' }}
              />
              {markedForReview.includes(currentIdx) && (
                <Chip
                  size="small"
                  icon={<BookmarkIcon sx={{ fontSize: 14 }} />}
                  label="Marked for Review"
                  sx={{ fontWeight: 700, bgcolor: '#F3E8FF', color: '#7E22CE' }}
                />
              )}
            </Box>
            <Typography variant="caption" fontWeight={700} color="#475569">
              Marks: +{activeQ?.marks ?? 1}
            </Typography>
          </Box>

          {activeQ ? (
            <Box sx={{ p: { xs: 2.2, sm: 3.2 } }}>
              {/* Question Text (English + Hindi) */}
              <Box sx={{ mb: 3 }}>
                {(langMode === 'both' || langMode === 'en') && activeQ.questionEn && (
                  <Typography variant="h6" fontWeight={700} color="#0F172A" sx={{ lineHeight: 1.55, fontSize: { xs: '1.05rem', sm: '1.16rem' } }}>
                    {activeQ.questionEn}
                  </Typography>
                )}
                {(langMode === 'both' || langMode === 'hi') && activeQ.questionHi && (
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    color="#1E3A8A"
                    sx={{
                      mt: langMode === 'both' && activeQ.questionEn ? 1.1 : 0,
                      lineHeight: 1.6,
                      fontSize: { xs: '1.05rem', sm: '1.16rem' }
                    }}
                  >
                    {activeQ.questionHi}
                  </Typography>
                )}
                {!activeQ.questionEn && !activeQ.questionHi && (
                  <Typography color="#64748B">Question text unavailable</Typography>
                )}
              </Box>

              {/* Options List */}
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
                {[0, 1, 2, 3].map((optIdx) => {
                  const enOpt = activeQ.optionsEn?.[optIdx] || '';
                  const hiOpt = activeQ.optionsHi?.[optIdx] || '';
                  if (!enOpt && !hiOpt) return null;
                  const isSelected = Number(selectedOpt) === optIdx;

                  return (
                    <Paper
                      key={optIdx}
                      elevation={0}
                      onClick={() => handleSelectOption(optIdx)}
                      sx={{
                        p: 1.8,
                        borderRadius: '14px',
                        border: isSelected ? '2px solid #2563EB' : '1.5px solid #CBD5E1',
                        backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.8,
                        transition: 'all 0.14s ease',
                        '&:hover': {
                          borderColor: '#2563EB',
                          backgroundColor: isSelected ? '#EFF6FF' : '#F8FAFC'
                        }
                      }}
                    >
                      <Box
                        sx={{
                          width: 34,
                          height: 34,
                          borderRadius: '10px',
                          backgroundColor: isSelected ? '#2563EB' : '#F1F5F9',
                          color: isSelected ? '#FFFFFF' : '#334155',
                          fontWeight: 900,
                          fontSize: '0.92rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {OPTION_LETTERS[optIdx]}
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        {(langMode === 'both' || langMode === 'en') && enOpt && (
                          <Typography variant="body1" fontWeight={isSelected ? 800 : 600} color="#0F172A">
                            {enOpt}
                          </Typography>
                        )}
                        {(langMode === 'both' || langMode === 'hi') && hiOpt && (
                          <Typography
                            variant="body1"
                            fontWeight={isSelected ? 800 : 600}
                            color={langMode === 'both' && enOpt ? '#1E40AF' : '#0F172A'}
                            sx={{ mt: langMode === 'both' && enOpt ? 0.25 : 0 }}
                          >
                            {hiOpt}
                          </Typography>
                        )}
                      </Box>
                    </Paper>
                  );
                })}
              </Box>
            </Box>
          ) : (
            <Box p={5} textAlign="center">
              <Typography color="#64748B">No questions loaded in this exam paper.</Typography>
            </Box>
          )}

          {/* Action Footer */}
          <Box
            sx={{
              px: 3,
              py: 2,
              backgroundColor: '#F8FAFC',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1.2
            }}
          >
            <Box display="flex" gap={1} flexWrap="wrap">
              <Button
                variant="outlined"
                disabled={currentIdx === 0}
                startIcon={<NavigateBeforeIcon />}
                onClick={() => goToQuestion(currentIdx - 1)}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
              >
                Previous
              </Button>
              <Button
                variant="outlined"
                color="inherit"
                onClick={handleClearResponse}
                disabled={selectedOpt === undefined}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px', color: '#475569' }}
              >
                Clear Response
              </Button>
            </Box>

            <Box display="flex" gap={1} flexWrap="wrap">
              <Button
                variant="outlined"
                startIcon={<BookmarkIcon />}
                onClick={handleMarkAndNext}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: '10px',
                  borderColor: '#A855F7',
                  color: '#7E22CE'
                }}
              >
                Mark for Review &amp; Next
              </Button>
              <Button
                variant="contained"
                endIcon={<NavigateNextIcon />}
                onClick={handleSaveAndNext}
                sx={{
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: '10px',
                  px: 2.8,
                  backgroundColor: '#2563EB'
                }}
              >
                {currentIdx + 1 < totalQ ? 'Save & Next' : 'Save Response'}
              </Button>
            </Box>
          </Box>
        </Paper>

        {/* RIGHT: QUESTION PALETTE (1..100) */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: '18px',
            border: '1.5px solid #CBD5E1',
            backgroundColor: '#FFFFFF',
            p: 2.2,
            boxShadow: '0 8px 24px -8px rgba(15, 23, 42, 0.08)'
          }}
        >
          <Typography variant="subtitle2" fontWeight={900} color="#0F172A" mb={1.2}>
            Question Palette ({answeredCount}/{totalQ} Answered)
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.9, mb: 1.8 }}>
            <Box display="flex" alignItems="center" gap={0.8}>
              <Box sx={{ width: 14, height: 14, borderRadius: '4px', bgcolor: '#059669' }} />
              <Typography variant="caption" fontWeight={700} color="#334155">Answered ({answeredCount})</Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={0.8}>
              <Box sx={{ width: 14, height: 14, borderRadius: '4px', bgcolor: '#DC2626' }} />
              <Typography variant="caption" fontWeight={700} color="#334155">Not Answered</Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={0.8}>
              <Box sx={{ width: 14, height: 14, borderRadius: '4px', bgcolor: '#7E22CE' }} />
              <Typography variant="caption" fontWeight={700} color="#334155">Review ({markedForReview.length})</Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={0.8}>
              <Box sx={{ width: 14, height: 14, borderRadius: '4px', bgcolor: '#E2E8F0' }} />
              <Typography variant="caption" fontWeight={700} color="#334155">Not Visited</Typography>
            </Box>
          </Box>

          <Divider sx={{ mb: 1.8 }} />

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
              gap: 0.9,
              maxHeight: 400,
              overflowY: 'auto',
              pr: 0.4
            }}
          >
            {questions.map((_q, idx) => {
              const isAns = answers[String(idx)] !== undefined;
              const isMarked = markedForReview.includes(idx);
              const isVis = visited.has(idx);
              const isCurr = idx === currentIdx;

              let bg = '#F1F5F9';
              let fg = '#334155';
              if (isMarked) {
                bg = '#7E22CE';
                fg = '#FFFFFF';
              } else if (isAns) {
                bg = '#059669';
                fg = '#FFFFFF';
              } else if (isVis) {
                bg = '#DC2626';
                fg = '#FFFFFF';
              }

              return (
                <Button
                  key={idx}
                  size="small"
                  onClick={() => goToQuestion(idx)}
                  sx={{
                    minWidth: 0,
                    height: 36,
                    p: 0,
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    backgroundColor: bg,
                    color: fg,
                    outline: isCurr ? '2.5px solid #0F2B6B' : 'none',
                    outlineOffset: '1px',
                    '&:hover': { opacity: 0.9, backgroundColor: bg }
                  }}
                >
                  {idx + 1}
                </Button>
              );
            })}
          </Box>

          <Button
            fullWidth
            variant="contained"
            size="large"
            startIcon={<DoneAllIcon />}
            onClick={() => setConfirmSubmitOpen(true)}
            sx={{
              mt: 2.2,
              borderRadius: '12px',
              fontWeight: 800,
              textTransform: 'none',
              bgcolor: '#059669',
              '&:hover': { bgcolor: '#047857' }
            }}
          >
            Submit Final Exam
          </Button>
        </Paper>
      </Box>

      {/* SUBMIT CONFIRMATION DIALOG (ONLY SHOWS ATTEMPT SUMMARY, NEVER SCORES) */}
      <Dialog open={confirmSubmitOpen} onClose={() => setConfirmSubmitOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '18px' } }}>
        <DialogTitle sx={{ fontWeight: 900, color: '#0F172A' }}>
          Submit Examination?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="#475569" mb={2}>
            क्या आप अपनी परीक्षा अंतिम रूप से जमा (Submit) करना चाहते हैं? जमा करने के बाद उत्तर बदले नहीं जा सकेंगे।
          </Typography>
          <Box sx={{ p: 1.8, borderRadius: '12px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-around' }}>
            <Box textAlign="center">
              <Typography variant="h5" fontWeight={900} color="#059669">{answeredCount}</Typography>
              <Typography variant="caption" color="#64748B" fontWeight={700}>Answered</Typography>
            </Box>
            <Divider orientation="vertical" flexItem />
            <Box textAlign="center">
              <Typography variant="h5" fontWeight={900} color="#DC2626">{Math.max(0, totalQ - answeredCount)}</Typography>
              <Typography variant="caption" color="#64748B" fontWeight={700}>Remaining</Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
          <Button onClick={() => setConfirmSubmitOpen(false)} sx={{ textTransform: 'none', fontWeight: 700, color: '#64748B' }}>
            Back to Exam
          </Button>
          <Button
            variant="contained"
            disabled={submittingExam}
            onClick={handleFinalSubmit}
            sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px', bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}
          >
            {submittingExam ? 'Submitting...' : 'Yes, Submit Exam'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ExamPortal;
