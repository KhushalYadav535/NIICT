import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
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
  Chip,
  Switch,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Tooltip,
  Avatar,
  InputAdornment,
  Autocomplete
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import QuizIcon from '@mui/icons-material/Quiz';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import TableChartIcon from '@mui/icons-material/TableChart';
import DownloadIcon from '@mui/icons-material/Download';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import LockIcon from '@mui/icons-material/Lock';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import AssessmentIcon from '@mui/icons-material/Assessment';
import RefreshIcon from '@mui/icons-material/Refresh';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import adminTheme from './adminTheme';
import { examApi } from '../../utils/examApi';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const DEFAULT_QUESTION = {
  questionEn: '',
  questionHi: '',
  optionsEn: ['', '', '', ''],
  optionsHi: ['', '', '', ''],
  correctAnswer: 0,
  marks: 1
};

const DEFAULT_PAPER = {
  title: '',
  course: 'All Courses',
  session: '2026-2027',
  durationMinutes: 90,
  totalQuestionsTarget: 100,
  marksPerQuestion: 1,
  isManagerApproved: true,
  isActive: true,
  instructions:
    '1. सभी प्रश्न अनिवार्य हैं (All questions are compulsory).\n2. परीक्षा की अवधि 90 मिनट है और कुल 100 प्रश्न हैं।\n3. प्रश्न पत्र हिन्दी और English दोनों भाषाओं में है।\n4. समय समाप्त होने पर परीक्षा स्वतः Submit हो जाएगी।'
};

const DEFAULT_CANDIDATE = {
  candidateType: 'niict',
  instituteName: 'NIICT Computer Institute Janghai',
  registrationNumber: '',
  loginId: '',
  password: '',
  studentName: '',
  fatherName: '',
  dob: '',
  course: '',
  phone: '',
  photo: '',
  examPaperId: '',
  permissionGranted: false
};

const formatTimeTaken = (sec = 0) => {
  const s = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${rem}s`;
};

const formatDobPassword = (dobVal) => {
  const s = String(dobVal || '').trim();
  if (!s) return '';
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]}${isoMatch[2]}${isoMatch[1]}`;
  const dmyMatch = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmyMatch) return `${dmyMatch[1].padStart(2, '0')}${dmyMatch[2].padStart(2, '0')}${dmyMatch[3]}`;
  const dt = new Date(s);
  if (!isNaN(dt.getTime())) {
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = dt.getUTCFullYear();
    return `${dd}${mm}${yyyy}`;
  }
  return '';
};

const ExamManagement = () => {
  const [activeTab, setActiveTab] = useState(0); // 0: Papers, 1: Feed Questions, 2: Students & Permissions, 3: Admin Results
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [papers, setPapers] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [selectedPaperId, setSelectedPaperId] = useState('');

  // Paper Modal
  const [paperModalOpen, setPaperModalOpen] = useState(false);
  const [editPaperId, setEditPaperId] = useState(null);
  const [paperForm, setPaperForm] = useState(DEFAULT_PAPER);
  const [savingPaper, setSavingPaper] = useState(false);

  // Feed Questions State
  const [feedMode, setFeedMode] = useState(0); // 0: Manual, 1: Excel, 2: PDF
  const [questionForm, setQuestionForm] = useState(DEFAULT_QUESTION);
  const [editQuestionId, setEditQuestionId] = useState(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [questionSearch, setQuestionSearch] = useState('');

  // Excel / PDF Import Preview
  const [parsingFile, setParsingFile] = useState(false);
  const [parsedPreview, setParsedPreview] = useState([]);
  const [rawPdfPreview, setRawPdfPreview] = useState('');
  const [replaceExistingQuestions, setReplaceExistingQuestions] = useState(false);
  const [importingQuestions, setImportingQuestions] = useState(false);

  // Candidates & Permissions State
  const [candSearch, setCandSearch] = useState('');
  const [candStatusFilter, setCandStatusFilter] = useState('All');
  const [candTypeFilter, setCandTypeFilter] = useState('All');
  const [selectedCandIds, setSelectedCandIds] = useState([]);
  const [candModalOpen, setCandModalOpen] = useState(false);
  const [editCandId, setEditCandId] = useState(null);
  const [candForm, setCandForm] = useState(DEFAULT_CANDIDATE);
  const [savingCand, setSavingCand] = useState(false);
  const [autoSyncLoginId, setAutoSyncLoginId] = useState(true);
  const [autoSyncPassword, setAutoSyncPassword] = useState(true);

  // Import Students Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importSources, setImportSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(false);
  const [importSearch, setImportSearch] = useState('');
  const [importSourceFilter, setImportSourceFilter] = useState('All');
  const [selectedImportKeys, setSelectedImportKeys] = useState([]);
  const [importTargetPaperId, setImportTargetPaperId] = useState('');
  const [importDefaultPermission, setImportDefaultPermission] = useState(false);
  const [runningImport, setRunningImport] = useState(false);

  // Results Inspection Modal
  const [inspectCandidate, setInspectCandidate] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [paperList, candList] = await Promise.all([
        examApi.getPapers(),
        examApi.getCandidates()
      ]);
      const pArr = Array.isArray(paperList) ? paperList : [];
      const cArr = Array.isArray(candList) ? candList : [];
      setPapers(pArr);
      setCandidates(cArr);
      setSelectedPaperId((prev) => {
        if (prev && pArr.some((p) => p._id === prev)) return prev;
        return pArr[0]?._id || '';
      });
      setImportTargetPaperId((prev) => {
        if (prev && pArr.some((p) => p._id === prev)) return prev;
        return pArr[0]?._id || '';
      });
    } catch (err) {
      setError(err.message || 'Failed to load Exam Portal data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activePaper = useMemo(
    () => papers.find((p) => p._id === selectedPaperId) || null,
    [papers, selectedPaperId]
  );

  const filteredQuestions = useMemo(() => {
    const qs = activePaper?.questions || [];
    const q = questionSearch.trim().toLowerCase();
    if (!q) return qs;
    return qs.filter(
      (item) =>
        (item.questionEn || '').toLowerCase().includes(q) ||
        (item.questionHi || '').toLowerCase().includes(q)
    );
  }, [activePaper, questionSearch]);

  const filteredCandidates = useMemo(() => {
    const q = candSearch.trim().toLowerCase();
    return candidates.filter((c) => {
      const matchSt = candStatusFilter === 'All' || c.examStatus === candStatusFilter;
      const cType = c.candidateType === 'external' ? 'external' : 'niict';
      const matchType = candTypeFilter === 'All' || cType === candTypeFilter;
      const matchQ =
        !q ||
        (c.registrationNumber || '').toLowerCase().includes(q) ||
        (c.loginId || '').toLowerCase().includes(q) ||
        (c.studentName || '').toLowerCase().includes(q) ||
        (c.fatherName || '').toLowerCase().includes(q) ||
        (c.course || '').toLowerCase().includes(q) ||
        (c.instituteName || '').toLowerCase().includes(q);
      return matchSt && matchType && matchQ;
    });
  }, [candidates, candSearch, candStatusFilter, candTypeFilter]);

  const submittedCandidates = useMemo(
    () => candidates.filter((c) => c.examStatus === 'submitted'),
    [candidates]
  );

  const kpis = useMemo(() => {
    const totalQuestions = activePaper?.questions?.length || 0;
    const targetQuestions = activePaper?.totalQuestionsTarget || 100;
    const permittedCount = candidates.filter((c) => c.permissionGranted).length;
    return {
      papersCount: papers.length,
      totalQuestions,
      targetQuestions,
      totalStudents: candidates.length,
      permittedCount,
      submittedCount: submittedCandidates.length
    };
  }, [papers.length, activePaper, candidates, submittedCandidates.length]);

  // =========================================================
  // PAPER CRUD HANDLERS
  // =========================================================
  const openPaperModal = (paper = null) => {
    if (paper) {
      setEditPaperId(paper._id);
      setPaperForm({
        title: paper.title || '',
        course: paper.course || 'All Courses',
        session: paper.session || '2026-2027',
        durationMinutes: paper.durationMinutes || 90,
        totalQuestionsTarget: paper.totalQuestionsTarget || 100,
        marksPerQuestion: paper.marksPerQuestion || 1,
        isManagerApproved: Boolean(paper.isManagerApproved),
        isActive: paper.isActive !== false,
        instructions: paper.instructions || DEFAULT_PAPER.instructions
      });
    } else {
      setEditPaperId(null);
      setPaperForm(DEFAULT_PAPER);
    }
    setPaperModalOpen(true);
  };

  const handleSavePaper = async (e) => {
    e.preventDefault();
    setSavingPaper(true);
    setError('');
    try {
      let saved;
      if (editPaperId) {
        saved = await examApi.updatePaper(editPaperId, paperForm);
        setSuccessMsg(`Exam Paper "${saved.title}" updated.`);
      } else {
        saved = await examApi.createPaper(paperForm);
        setSelectedPaperId(saved._id);
        setSuccessMsg(`Exam Paper "${saved.title}" created (${saved.durationMinutes} Min / ${saved.totalQuestionsTarget} Qs).`);
      }
      setPaperModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Failed to save exam paper');
    } finally {
      setSavingPaper(false);
    }
  };

  const handleTogglePaperApproval = async (paper) => {
    try {
      const updated = await examApi.toggleManagerApproval(paper._id, !paper.isManagerApproved);
      setPapers((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setSuccessMsg(
        updated.isManagerApproved
          ? `Center Manager unlocked exam hall for "${updated.title}".`
          : `Exam hall paused/locked for "${updated.title}".`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeletePaper = async (paper) => {
    if (!window.confirm(`Delete Exam Paper "${paper.title}" and all its questions permanently?`)) return;
    try {
      await examApi.deletePaper(paper._id);
      setSuccessMsg(`Deleted paper "${paper.title}".`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // =========================================================
  // QUESTION FEEDING HANDLERS (MANUAL / EXCEL / PDF)
  // =========================================================
  const handleSaveManualQuestion = async (e) => {
    e.preventDefault();
    if (!selectedPaperId) {
      setError('Please create or select an Exam Paper first.');
      return;
    }
    if (!questionForm.questionEn.trim() && !questionForm.questionHi.trim()) {
      setError('Enter question text in English, Hindi, or both.');
      return;
    }
    setSavingQuestion(true);
    setError('');
    try {
      let updatedPaper;
      if (editQuestionId) {
        updatedPaper = await examApi.updateQuestion(selectedPaperId, editQuestionId, questionForm);
        setSuccessMsg('Question updated successfully.');
      } else {
        updatedPaper = await examApi.addQuestions(selectedPaperId, { question: questionForm });
        setSuccessMsg(`Question #${updatedPaper.questions?.length || ''} added to paper.`);
      }
      setPapers((prev) => prev.map((p) => (p._id === updatedPaper._id ? updatedPaper : p)));
      setQuestionForm(DEFAULT_QUESTION);
      setEditQuestionId(null);
    } catch (err) {
      setError(err.message || 'Failed to save question');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleEditQuestion = (q) => {
    setFeedMode(0);
    setEditQuestionId(q._id);
    setQuestionForm({
      questionEn: q.questionEn || '',
      questionHi: q.questionHi || '',
      optionsEn: [0, 1, 2, 3].map((i) => q.optionsEn?.[i] || ''),
      optionsHi: [0, 1, 2, 3].map((i) => q.optionsHi?.[i] || ''),
      correctAnswer: Number(q.correctAnswer) || 0,
      marks: q.marks || 1
    });
  };

  const handleDeleteQuestion = async (qId) => {
    if (!selectedPaperId || !window.confirm('Delete this question from paper?')) return;
    try {
      const updated = await examApi.deleteQuestion(selectedPaperId, qId);
      setPapers((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleClearAllQuestions = async () => {
    if (!selectedPaperId || !window.confirm('Remove ALL questions from this exam paper?')) return;
    try {
      const updated = await examApi.clearAllQuestions(selectedPaperId);
      setPapers((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setSuccessMsg('All questions cleared from paper.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadParseFile = async (e, type) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParsingFile(true);
    setError('');
    setParsedPreview([]);
    setRawPdfPreview('');
    try {
      const res = type === 'excel'
        ? await examApi.parseExcelFile(file)
        : await examApi.parsePdfFile(file);
      const list = Array.isArray(res.questions) ? res.questions : [];
      setParsedPreview(list);
      if (res.rawTextPreview) setRawPdfPreview(res.rawTextPreview);
      if (list.length === 0) {
        setError(
          type === 'pdf'
            ? 'Could not detect formatted MCQs automatically in this PDF (check if scanned image PDF or formatting differs — see Raw Text Preview below).'
            : 'No question rows found in Excel file. Try downloading the Sample Excel Template.'
        );
      } else {
        setSuccessMsg(`Parsed ${list.length} question(s) from ${file.name}. Review below and click Import!`);
      }
    } catch (err) {
      setError(err.message || 'Failed to parse uploaded file');
    } finally {
      setParsingFile(false);
    }
  };

  const handleImportParsedQuestions = async () => {
    if (!selectedPaperId || parsedPreview.length === 0) return;
    setImportingQuestions(true);
    setError('');
    try {
      const updated = await examApi.addQuestions(selectedPaperId, {
        questions: parsedPreview,
        replaceExisting: replaceExistingQuestions
      });
      setPapers((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setSuccessMsg(
        `Imported ${parsedPreview.length} question(s)! Paper now has ${updated.questions?.length || 0} questions.`
      );
      setParsedPreview([]);
      setRawPdfPreview('');
      setReplaceExistingQuestions(false);
    } catch (err) {
      setError(err.message || 'Failed to import questions');
    } finally {
      setImportingQuestions(false);
    }
  };

  // =========================================================
  // CANDIDATE ID, PASSWORD & PERMISSION HANDLERS
  // =========================================================
  const openCandidateModal = (cand = null) => {
    if (cand) {
      setEditCandId(cand._id);
      setAutoSyncLoginId(false);
      setAutoSyncPassword(false);
      setCandForm({
        candidateType: cand.candidateType === 'external' ? 'external' : 'niict',
        instituteName: cand.instituteName || (cand.candidateType === 'external' ? 'Other Institute' : 'NIICT Computer Institute Janghai'),
        registrationNumber: cand.registrationNumber || '',
        loginId: cand.loginId || cand.registrationNumber || '',
        password: cand.password || formatDobPassword(cand.dob) || cand.registrationNumber || '',
        studentName: cand.studentName || '',
        fatherName: cand.fatherName || '',
        dob: cand.dob || '',
        course: cand.course || '',
        phone: cand.phone || '',
        photo: cand.photo || '',
        examPaperId: cand.examPaperId?._id || cand.examPaperId || selectedPaperId || '',
        permissionGranted: Boolean(cand.permissionGranted)
      });
    } else {
      setEditCandId(null);
      setAutoSyncLoginId(true);
      setAutoSyncPassword(true);
      setCandForm({
        ...DEFAULT_CANDIDATE,
        examPaperId: selectedPaperId || papers[0]?._id || ''
      });
      if (importSources.length === 0) {
        examApi.getImportSources().then((list) => setImportSources(Array.isArray(list) ? list : [])).catch(() => {});
      }
    }
    setCandModalOpen(true);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCandForm((prev) => ({ ...prev, photo: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCandidate = async (e) => {
    e.preventDefault();
    setSavingCand(true);
    setError('');
    try {
      const dobPass = formatDobPassword(candForm.dob);
      const payload = {
        ...candForm,
        loginId: (candForm.loginId || candForm.registrationNumber).trim(),
        password: (candForm.password || dobPass || candForm.registrationNumber).trim()
      };
      if (editCandId) {
        const updated = await examApi.updateCandidate(editCandId, payload);
        setCandidates((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
        setSuccessMsg(`Updated credentials for ${updated.studentName} (ID: ${updated.loginId}).`);
      } else {
        const created = await examApi.createCandidate(payload);
        setCandidates((prev) => [created, ...prev]);
        setSuccessMsg(`Created ID & Password (${created.loginId}) for ${created.studentName}.`);
      }
      setCandModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save student credentials');
    } finally {
      setSavingCand(false);
    }
  };

  const handleTogglePermission = async (cand) => {
    try {
      const updated = await examApi.toggleCandidatePermission(cand._id, !cand.permissionGranted);
      setCandidates((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBulkPermission = async ({ all = false, granted = true }) => {
    try {
      const res = await examApi.bulkCandidatePermission({
        all,
        ids: selectedCandIds,
        permissionGranted: granted
      });
      await loadAll();
      setSuccessMsg(
        granted
          ? `Center Manager permission GRANTED for ${res.modifiedCount ?? 0} student(s).`
          : `Center Manager permission LOCKED for ${res.modifiedCount ?? 0} student(s).`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetCandidate = async (cand) => {
    if (!window.confirm(`Reset exam attempt for ${cand.studentName} (${cand.registrationNumber})? Their saved answers & score will clear so they can re-appear.`)) return;
    try {
      const updated = await examApi.resetCandidateAttempt(cand._id);
      setCandidates((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
      setSuccessMsg(`Attempt reset for ${cand.studentName}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCandidate = async (cand) => {
    if (!window.confirm(`Delete Exam ID & record for ${cand.studentName} (${cand.registrationNumber})?`)) return;
    try {
      await examApi.deleteCandidate(cand._id);
      setCandidates((prev) => prev.filter((c) => c._id !== cand._id));
      setSelectedCandIds((prev) => prev.filter((id) => id !== cand._id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBulkDeleteCandidates = async () => {
    if (selectedCandIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedCandIds.length} selected student exam record(s) permanently?`)) return;
    try {
      await examApi.bulkDeleteCandidates(selectedCandIds);
      setSelectedCandIds([]);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const openImportModal = async () => {
    setImportModalOpen(true);
    setLoadingSources(true);
    setSelectedImportKeys([]);
    try {
      const list = await examApi.getImportSources();
      setImportSources(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || 'Failed to load student directory');
    } finally {
      setLoadingSources(false);
    }
  };

  const filteredImportSources = useMemo(() => {
    const q = importSearch.trim().toLowerCase();
    return importSources.filter((item) => {
      const matchSrc = importSourceFilter === 'All' || item.sourceType === importSourceFilter;
      const matchQ =
        !q ||
        (item.registrationNumber || '').toLowerCase().includes(q) ||
        (item.studentName || '').toLowerCase().includes(q) ||
        (item.course || '').toLowerCase().includes(q);
      return matchSrc && matchQ;
    });
  }, [importSources, importSearch, importSourceFilter]);

  const handleRunBulkImport = async () => {
    const picked = importSources.filter((it) => selectedImportKeys.includes(`${it.sourceType}:${it.sourceId}`));
    if (picked.length === 0) return;
    setRunningImport(true);
    try {
      const res = await examApi.bulkImportCandidates({
        students: picked,
        examPaperId: importTargetPaperId || null,
        permissionGranted: importDefaultPermission
      });
      setImportModalOpen(false);
      await loadAll();
      setSuccessMsg(
        `Generated Exam ID & Password (= Registration No) for ${res.createdCount} student(s)${res.skippedCount ? ` (${res.skippedCount} already existed)` : ''}.`
      );
    } catch (err) {
      setError(err.message || 'Import failed');
    } finally {
      setRunningImport(false);
    }
  };

  const handleExportResultsCsv = () => {
    const headers = ['Registration No', 'Student Name', 'Father Name', 'Course', 'DOB', 'Correct', 'Wrong', 'Unattempted', 'Score', 'Total Marks', 'Percentage', 'Time Taken', 'Submitted At'];
    const rows = submittedCandidates.map((c) => [
      c.registrationNumber,
      c.studentName,
      c.fatherName,
      c.course,
      c.dob,
      c.correctCount,
      c.wrongCount,
      c.unattemptedCount,
      c.score,
      c.totalMarks,
      `${c.percentage}%`,
      formatTimeTaken(c.timeTakenSeconds),
      c.submittedAt ? new Date(c.submittedAt).toLocaleString('en-IN') : ''
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NIICT_Exam_Results_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyCredentials = (cand) => {
    const text = `NIICT Online Exam Login\nURL: ${window.location.origin}/exam\nStudent: ${cand.studentName}\nID: ${cand.loginId}\nPassword: ${cand.password}`;
    navigator.clipboard.writeText(text).then(() => {
      setSuccessMsg(`Copied Login ID & Password for ${cand.studentName}`);
    }).catch(() => {});
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: '#F7F8FC',
        backgroundImage:
          'radial-gradient(880px 460px at 8% -6%, rgba(29, 78, 216, 0.06), transparent 62%), radial-gradient(760px 420px at 94% 0%, rgba(5, 150, 105, 0.04), transparent 58%)',
        pt: 2.5,
        pb: 6
      }}
    >
      <Container maxWidth="xl">
        {/* TOP HEADER & CENTER MANAGER CONTROL BANNER */}
        <Paper
          elevation={0}
          sx={{
            position: 'relative',
            overflow: 'hidden',
            p: { xs: 2, sm: 2.6 },
            mb: 2.2,
            borderRadius: '20px',
            border: '1px solid #E4E9F2',
            bgcolor: '#FFFFFF',
            color: '#0B1220',
            boxShadow: '0 1px 2px rgba(11, 18, 32, 0.03), 0 12px 30px -16px rgba(11, 18, 32, 0.09)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background: 'linear-gradient(90deg, #1D4ED8 0%, #3B82F6 55%, #10B981 100%)'
            }
          }}
        >
          <Box display="flex" alignItems="center" gap={1.8}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '14px',
                bgcolor: '#EFF5FF',
                border: '1px solid #C7DCFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <QuizIcon sx={{ fontSize: 25, color: '#1D4ED8' }} />
            </Box>
            <Box>
              <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#1D4ED8' }}>
                Examination Control
              </Typography>
              <Typography sx={{ fontFamily: '"Instrument Serif", Georgia, serif', fontSize: { xs: '1.65rem', sm: '2rem' }, color: '#0B1220', lineHeight: 1.05, mt: 0.1 }}>
                Online Exam &amp; Paper Feeding Panel
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mt: 0.25, fontWeight: 500 }}>
                90 Minutes &bull; 100 Questions &bull; हिन्दी / English Bilingual &bull; Center Manager Permission Control
              </Typography>
            </Box>
          </Box>

          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
            {activePaper && (
              <Chip
                icon={activePaper.isManagerApproved ? <LockOpenIcon sx={{ color: '#059669 !important' }} /> : <LockIcon sx={{ color: '#DC2626 !important' }} />}
                label={activePaper.isManagerApproved ? `Exam Hall: OPEN (${activePaper.title})` : `Exam Hall: LOCKED (${activePaper.title})`}
                onClick={() => handleTogglePaperApproval(activePaper)}
                clickable
                sx={{
                  fontWeight: 700,
                  bgcolor: activePaper.isManagerApproved ? '#ECFDF5' : '#FFF1F2',
                  color: activePaper.isManagerApproved ? '#065F46' : '#9F1239',
                  border: `1px solid ${activePaper.isManagerApproved ? '#A7F3D0' : '#FECDD3'}`
                }}
              />
            )}
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={loadAll}
              sx={{
                color: '#334155',
                borderColor: '#E4E9F2',
                bgcolor: '#F8FAFD',
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: '10px',
                '&:hover': { bgcolor: '#EFF5FF', borderColor: '#C7DCFC', color: '#1D4ED8' }
              }}
            >
              Refresh
            </Button>
          </Box>
        </Paper>

        {error && (
          <Alert severity="error" onClose={() => setError('')} sx={{ mb: 1.8, borderRadius: '12px' }}>
            {error}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ mb: 1.8, borderRadius: '12px' }}>
            {successMsg}
          </Alert>
        )}

        {/* KPI SUMMARY STRIP */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            gap: 1.8,
            mb: 2.2
          }}
        >
          <Paper elevation={0} sx={{ p: 2, borderRadius: '18px', border: '1px solid #E4E9F2', bgcolor: '#FFFFFF', boxShadow: '0 1px 2px rgba(11, 18, 32, 0.03), 0 10px 24px -16px rgba(11, 18, 32, 0.09)' }}>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.66rem', fontWeight: 700, color: '#7A869A', letterSpacing: '0.08em' }}>
              PAPER QUESTIONS FED
            </Typography>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '1.65rem', fontWeight: 700, color: '#1D4ED8', mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              {kpis.totalQuestions} <Typography component="span" variant="caption" color="#7A869A" fontWeight={700}>/ {kpis.targetQuestions}</Typography>
            </Typography>
          </Paper>
          <Paper elevation={0} sx={{ p: 2, borderRadius: '18px', border: '1px solid #E4E9F2', bgcolor: '#FFFFFF', boxShadow: '0 1px 2px rgba(11, 18, 32, 0.03), 0 10px 24px -16px rgba(11, 18, 32, 0.09)' }}>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.66rem', fontWeight: 700, color: '#7A869A', letterSpacing: '0.08em' }}>
              STUDENT IDs GENERATED
            </Typography>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '1.65rem', fontWeight: 700, color: '#0B1220', mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              {kpis.totalStudents}
            </Typography>
          </Paper>
          <Paper elevation={0} sx={{ p: 2, borderRadius: '18px', border: '1px solid #E4E9F2', bgcolor: '#FFFFFF', boxShadow: '0 1px 2px rgba(11, 18, 32, 0.03), 0 10px 24px -16px rgba(11, 18, 32, 0.09)' }}>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.66rem', fontWeight: 700, color: '#7A869A', letterSpacing: '0.08em' }}>
              MANAGER PERMITTED
            </Typography>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '1.65rem', fontWeight: 700, color: '#059669', mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              {kpis.permittedCount} <Typography component="span" variant="caption" color="#7A869A" fontWeight={700}>/ {kpis.totalStudents}</Typography>
            </Typography>
          </Paper>
          <Paper elevation={0} sx={{ p: 2, borderRadius: '18px', border: '1px solid #E4E9F2', bgcolor: '#FFFFFF', boxShadow: '0 1px 2px rgba(11, 18, 32, 0.03), 0 10px 24px -16px rgba(11, 18, 32, 0.09)' }}>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.66rem', fontWeight: 700, color: '#7A869A', letterSpacing: '0.08em' }}>
              SUBMITTED EXAMS
            </Typography>
            <Typography sx={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '1.65rem', fontWeight: 700, color: '#6D28D9', mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              {kpis.submittedCount}
            </Typography>
          </Paper>
        </Box>

        {/* FIXED 4-IN-ONE-ROW NAVIGATION TABS (NO SCROLLBAR / NO ARROW BUTTONS) */}
        <Paper elevation={0} sx={{ borderRadius: '20px', border: '1px solid #E4E9F2', bgcolor: '#FFFFFF', overflow: 'hidden', boxShadow: '0 1px 2px rgba(11, 18, 32, 0.03), 0 12px 30px -16px rgba(11, 18, 32, 0.09)' }}>
          <Box
            sx={{
              p: 1,
              borderBottom: '1px solid #E4E9F2',
              backgroundColor: '#F8FAFD',
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
              gap: 1
            }}
          >
            {[
              { idx: 0, icon: <QuizIcon sx={{ fontSize: 18 }} />, label: '1. Exam Papers', badge: papers.length },
              { idx: 1, icon: <UploadFileIcon sx={{ fontSize: 18 }} />, label: '2. Feed Paper', sub: 'Manual • Excel • PDF' },
              { idx: 2, icon: <LockOpenIcon sx={{ fontSize: 18 }} />, label: '3. ID, Pass & Permission', badge: candidates.length },
              { idx: 3, icon: <AssessmentIcon sx={{ fontSize: 18 }} />, label: '4. Admin Results', badge: submittedCandidates.length }
            ].map((t) => {
              const isAct = activeTab === t.idx;
              return (
                <Button
                  key={t.idx}
                  onClick={() => setActiveTab(t.idx)}
                  sx={{
                    justifyContent: 'center',
                    gap: 0.9,
                    py: 1.05,
                    px: 1.4,
                    borderRadius: '12px',
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: { xs: '0.8rem', lg: '0.85rem' },
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    bgcolor: isAct ? '#FFFFFF' : 'transparent',
                    color: isAct ? '#1D4ED8' : '#475569',
                    border: isAct ? '1px solid #C7DCFC' : '1px solid transparent',
                    boxShadow: isAct ? '0 4px 14px -4px rgba(29, 78, 216, 0.18), 0 1px 2px rgba(11, 18, 32, 0.04)' : 'none',
                    '&:hover': {
                      bgcolor: isAct ? '#FFFFFF' : '#EEF3FA',
                      color: isAct ? '#1D4ED8' : '#0B1220'
                    }
                  }}
                >
                  {t.icon}
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.label}
                  </Box>
                  {t.badge !== undefined ? (
                    <Chip
                      size="small"
                      label={t.badge}
                      sx={{
                        height: 20,
                        minWidth: 24,
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        bgcolor: isAct ? '#EFF5FF' : '#E9EEF6',
                        color: isAct ? '#1D4ED8' : '#475569'
                      }}
                    />
                  ) : (
                    <Chip
                      size="small"
                      label="3 Modes"
                      sx={{
                        display: { xs: 'none', xl: 'inline-flex' },
                        height: 20,
                        fontSize: '0.67rem',
                        fontWeight: 700,
                        bgcolor: isAct ? '#ECFDF5' : '#E9EEF6',
                        color: isAct ? '#059669' : '#475569'
                      }}
                    />
                  )}
                </Button>
              );
            })}
          </Box>

          {loading ? (
            <Box py={7} textAlign="center">
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{ p: { xs: 1.8, sm: 2.3 } }}>
              {/* =========================================================
                  TAB 0: EXAM PAPERS LIST & SETTINGS
                 ========================================================= */}
              {activeTab === 0 && (
                <Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
                    <Box>
                      <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                        Exam Papers (90 Minutes &bull; 100 Questions)
                      </Typography>
                      <Typography variant="caption" color="#64748B">
                        Create exam papers and control Center Manager Exam Hall Approval.
                      </Typography>
                    </Box>
                    <Button
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={() => openPaperModal(null)}
                      sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px', bgcolor: '#2563EB' }}
                    >
                      + Create Exam Paper
                    </Button>
                  </Box>

                  <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E4E9F2', borderRadius: '16px' }}>
                    <Table size="small">
                      <TableHead sx={{ backgroundColor: '#F8FAFD' }}>
                        <TableRow sx={{ '& th': { color: '#64748B', fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.69rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #E4E9F2', py: 1.4 } }}>
                          <TableCell>Paper Title</TableCell>
                          <TableCell>Course &amp; Session</TableCell>
                          <TableCell>Duration</TableCell>
                          <TableCell>Questions Fed</TableCell>
                          <TableCell>Manager Exam Switch</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {papers.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} align="center" sx={{ py: 5, color: '#64748B' }}>
                              No exam papers created yet. Click <strong>+ Create Exam Paper</strong> to start feeding questions.
                            </TableCell>
                          </TableRow>
                        ) : (
                          papers.map((p) => (
                            <TableRow key={p._id} hover selected={p._id === selectedPaperId}>
                              <TableCell>
                                <Typography variant="body2" fontWeight={800} color="#0F172A">
                                  {p.title}
                                </Typography>
                                <Typography variant="caption" color="#64748B">
                                  {p.marksPerQuestion || 1} Mark/Q &bull; {p.isActive ? 'Active' : 'Inactive'}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>{p.course}</Typography>
                                <Typography variant="caption" color="#64748B">{p.session}</Typography>
                              </TableCell>
                              <TableCell sx={{ fontWeight: 800, color: '#1D4ED8' }}>
                                {p.durationMinutes || 90} Min
                              </TableCell>
                              <TableCell>
                                <Chip
                                  size="small"
                                  label={`${p.questions?.length || 0} / ${p.totalQuestionsTarget || 100} Qs`}
                                  sx={{
                                    fontWeight: 800,
                                    bgcolor: (p.questions?.length || 0) >= (p.totalQuestionsTarget || 100) ? '#DCFCE7' : '#EFF6FF',
                                    color: (p.questions?.length || 0) >= (p.totalQuestionsTarget || 100) ? '#15803D' : '#1D4ED8'
                                  }}
                                />
                              </TableCell>
                              <TableCell>
                                <Box display="flex" alignItems="center" gap={0.8}>
                                  <Switch
                                    size="small"
                                    color="success"
                                    checked={Boolean(p.isManagerApproved)}
                                    onChange={() => handleTogglePaperApproval(p)}
                                  />
                                  <Chip
                                    size="small"
                                    label={p.isManagerApproved ? 'OPEN' : 'LOCKED'}
                                    sx={{
                                      height: 21,
                                      fontSize: '0.68rem',
                                      fontWeight: 800,
                                      bgcolor: p.isManagerApproved ? '#DCFCE7' : '#FEE2E2',
                                      color: p.isManagerApproved ? '#15803D' : '#DC2626'
                                    }}
                                  />
                                </Box>
                              </TableCell>
                              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                <Button
                                  size="small"
                                  variant="contained"
                                  onClick={() => {
                                    setSelectedPaperId(p._id);
                                    setActiveTab(1);
                                  }}
                                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', mr: 0.8, bgcolor: '#059669' }}
                                >
                                  Feed Questions
                                </Button>
                                <IconButton size="small" color="primary" onClick={() => openPaperModal(p)}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                                <IconButton size="small" color="error" onClick={() => handleDeletePaper(p)}>
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}

              {/* =========================================================
                  TAB 1: FEED QUESTIONS (MANUAL / EXCEL / PDF)
                 ========================================================= */}
              {activeTab === 1 && (
                <Box display="flex" flexDirection="column" gap={2.5}>
                  <Box display="flex" flexWrap="wrap" justifyContent="space-between" alignItems="center" gap={1.5}>
                    <FormControl size="small" sx={{ minWidth: 300, ...adminTheme.inputSx }}>
                      <InputLabel>Select Exam Paper</InputLabel>
                      <Select
                        label="Select Exam Paper"
                        value={selectedPaperId}
                        onChange={(e) => setSelectedPaperId(e.target.value)}
                      >
                        {papers.map((p) => (
                          <MenuItem key={p._id} value={p._id}>
                            {p.title} ({p.questions?.length || 0}/{p.totalQuestionsTarget || 100} Qs)
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    {!selectedPaperId && (
                      <Button variant="contained" startIcon={<AddIcon />} onClick={() => openPaperModal(null)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                        Create First Exam Paper
                      </Button>
                    )}
                  </Box>

                  {activePaper && (
                    <>
                      <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #CBD5E1', overflow: 'hidden', bgcolor: '#F8FAFC' }}>
                        <Box
                          sx={{
                            p: 1,
                            borderBottom: '1px solid #E2E8F0',
                            backgroundColor: '#FFFFFF',
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
                            gap: 1
                          }}
                        >
                          {[
                            { idx: 0, icon: <EditIcon sx={{ fontSize: 17 }} />, label: 'Manual Entry (HI + EN)' },
                            { idx: 1, icon: <TableChartIcon sx={{ fontSize: 17 }} />, label: 'Upload Excel (.xlsx / .csv)' },
                            { idx: 2, icon: <PictureAsPdfIcon sx={{ fontSize: 17 }} />, label: 'Upload PDF (.pdf)' }
                          ].map((m) => {
                            const isAct = feedMode === m.idx;
                            return (
                              <Button
                                key={m.idx}
                                onClick={() => setFeedMode(m.idx)}
                                startIcon={m.icon}
                                sx={{
                                  py: 0.95,
                                  borderRadius: '10px',
                                  textTransform: 'none',
                                  fontWeight: 800,
                                  fontSize: '0.84rem',
                                  bgcolor: isAct ? '#EFF6FF' : '#F8FAFC',
                                  color: isAct ? '#1D4ED8' : '#475569',
                                  border: isAct ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                                  '&:hover': { bgcolor: '#EFF6FF', borderColor: '#93C5FD' }
                                }}
                              >
                                {m.label}
                              </Button>
                            );
                          })}
                        </Box>

                        {/* MODE 0: MANUAL QUESTION FORM */}
                        {feedMode === 0 && (
                          <Box component="form" onSubmit={handleSaveManualQuestion} sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.6 }}>
                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                                {editQuestionId ? 'Edit Question' : `Add New Question (#${(activePaper.questions?.length || 0) + 1})`}
                              </Typography>
                              {editQuestionId && (
                                <Button
                                  size="small"
                                  onClick={() => {
                                    setEditQuestionId(null);
                                    setQuestionForm(DEFAULT_QUESTION);
                                  }}
                                  sx={{ textTransform: 'none', fontWeight: 700 }}
                                >
                                  Cancel Edit
                                </Button>
                              )}
                            </Box>

                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.5 }}>
                              <TextField
                                size="small"
                                multiline
                                rows={2}
                                label="Question in English"
                                placeholder="Type question in English..."
                                value={questionForm.questionEn}
                                onChange={(e) => setQuestionForm((p) => ({ ...p, questionEn: e.target.value }))}
                                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
                              />
                              <TextField
                                size="small"
                                multiline
                                rows={2}
                                label="Question in हिन्दी (Hindi)"
                                placeholder="प्रश्न हिन्दी में लिखें..."
                                value={questionForm.questionHi}
                                onChange={(e) => setQuestionForm((p) => ({ ...p, questionHi: e.target.value }))}
                                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
                              />
                            </Box>

                            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.2 }}>
                              {[0, 1, 2, 3].map((idx) => (
                                <Box key={idx} sx={{ p: 1.2, borderRadius: '10px', border: '1px solid #E2E8F0', bgcolor: '#FFFFFF', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                                  <TextField
                                    size="small"
                                    label={`Option ${OPTION_LETTERS[idx]} (English)`}
                                    value={questionForm.optionsEn[idx]}
                                    onChange={(e) => {
                                      const next = [...questionForm.optionsEn];
                                      next[idx] = e.target.value;
                                      setQuestionForm((p) => ({ ...p, optionsEn: next }));
                                    }}
                                    sx={adminTheme.inputSx}
                                  />
                                  <TextField
                                    size="small"
                                    label={`विकल्प ${OPTION_LETTERS[idx]} (हिन्दी)`}
                                    value={questionForm.optionsHi[idx]}
                                    onChange={(e) => {
                                      const next = [...questionForm.optionsHi];
                                      next[idx] = e.target.value;
                                      setQuestionForm((p) => ({ ...p, optionsHi: next }));
                                    }}
                                    sx={adminTheme.inputSx}
                                  />
                                </Box>
                              ))}
                            </Box>

                            <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1.5}>
                              <Box display="flex" gap={1.5} flexWrap="wrap">
                                <FormControl size="small" sx={{ minWidth: 190, ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}>
                                  <InputLabel>Correct Answer</InputLabel>
                                  <Select
                                    label="Correct Answer"
                                    value={questionForm.correctAnswer}
                                    onChange={(e) => setQuestionForm((p) => ({ ...p, correctAnswer: Number(e.target.value) }))}
                                  >
                                    {OPTION_LETTERS.map((l, idx) => (
                                      <MenuItem key={l} value={idx}>Option {l}</MenuItem>
                                    ))}
                                  </Select>
                                </FormControl>
                                <TextField
                                  size="small"
                                  type="number"
                                  label="Marks"
                                  value={questionForm.marks}
                                  onChange={(e) => setQuestionForm((p) => ({ ...p, marks: Number(e.target.value) || 1 }))}
                                  sx={{ width: 100, ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
                                />
                              </Box>

                              <Button
                                type="submit"
                                variant="contained"
                                disabled={savingQuestion}
                                startIcon={savingQuestion ? <CircularProgress size={16} color="inherit" /> : <AddIcon />}
                                sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px', px: 3, bgcolor: '#059669' }}
                              >
                                {savingQuestion ? 'Saving...' : editQuestionId ? 'Update Question' : 'Add Question to Paper'}
                              </Button>
                            </Box>
                          </Box>
                        )}

                        {/* MODE 1 & 2: EXCEL / PDF UPLOAD & PARSER */}
                        {(feedMode === 1 || feedMode === 2) && (
                          <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1.5}>
                              <Box>
                                <Typography variant="subtitle2" fontWeight={800} color="#0F172A">
                                  {feedMode === 1
                                    ? 'Upload Excel / CSV Question Sheet (.xlsx, .xls, .csv)'
                                    : 'Upload Exam Question Paper PDF (.pdf)'}
                                </Typography>
                                <Typography variant="caption" color="#64748B">
                                  {feedMode === 1
                                    ? 'Supports bilingual columns: Question (English), Question (Hindi), Option A..D (EN/HI), Correct Answer (A/B/C/D).'
                                    : 'Text-based PDFs with numbered questions (1., Q1.) and options (A/B/C/D) are parsed automatically into editable preview rows.'}
                                </Typography>
                              </Box>
                              <Box display="flex" gap={1} flexWrap="wrap">
                                {feedMode === 1 && (
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<DownloadIcon />}
                                    href={examApi.getSampleExcelUrl()}
                                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px', backgroundColor: '#FFFFFF' }}
                                  >
                                    Download Sample Excel
                                  </Button>
                                )}
                                <Button
                                  component="label"
                                  variant="contained"
                                  disabled={parsingFile}
                                  startIcon={parsingFile ? <CircularProgress size={16} color="inherit" /> : <UploadFileIcon />}
                                  sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '9px', bgcolor: feedMode === 1 ? '#059669' : '#DC2626' }}
                                >
                                  {parsingFile ? 'Parsing File...' : feedMode === 1 ? 'Choose Excel File' : 'Choose PDF File'}
                                  <input
                                    type="file"
                                    hidden
                                    accept={feedMode === 1 ? '.xlsx,.xls,.csv' : '.pdf'}
                                    onChange={(e) => handleUploadParseFile(e, feedMode === 1 ? 'excel' : 'pdf')}
                                  />
                                </Button>
                              </Box>
                            </Box>

                            {parsedPreview.length > 0 && (
                              <Paper elevation={0} sx={{ p: 2, borderRadius: '12px', border: '1.5px solid #93C5FD', bgcolor: '#FFFFFF' }}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1.5}>
                                  <Typography variant="subtitle2" fontWeight={800} color="#1E3A8A">
                                    Preview Extracted Questions ({parsedPreview.length})
                                  </Typography>
                                  <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
                                    <Box display="flex" alignItems="center">
                                      <Checkbox
                                        size="small"
                                        checked={replaceExistingQuestions}
                                        onChange={(e) => setReplaceExistingQuestions(e.target.checked)}
                                      />
                                      <Typography variant="caption" fontWeight={700} color="#334155">
                                        Replace existing paper questions
                                      </Typography>
                                    </Box>
                                    <Button
                                      size="small"
                                      variant="contained"
                                      disabled={importingQuestions}
                                      onClick={handleImportParsedQuestions}
                                      sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '9px', bgcolor: '#059669' }}
                                    >
                                      {importingQuestions ? 'Importing...' : `Import ${parsedPreview.length} Questions to Paper`}
                                    </Button>
                                  </Box>
                                </Box>

                                <TableContainer sx={{ maxHeight: 340 }}>
                                  <Table size="small" stickyHeader>
                                    <TableHead>
                                      <TableRow>
                                        <TableCell sx={{ fontWeight: 800 }}>#</TableCell>
                                        <TableCell sx={{ fontWeight: 800 }}>Question (EN / HI)</TableCell>
                                        <TableCell sx={{ fontWeight: 800 }}>Options (A-D)</TableCell>
                                        <TableCell sx={{ fontWeight: 800 }}>Ans</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 800 }}>Remove</TableCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {parsedPreview.map((pq, pIdx) => (
                                        <TableRow key={pIdx} hover>
                                          <TableCell sx={{ fontWeight: 700 }}>{pIdx + 1}</TableCell>
                                          <TableCell sx={{ minWidth: 260 }}>
                                            <TextField
                                              size="small"
                                              fullWidth
                                              placeholder="English"
                                              value={pq.questionEn}
                                              onChange={(e) => {
                                                const copy = [...parsedPreview];
                                                copy[pIdx] = { ...copy[pIdx], questionEn: e.target.value };
                                                setParsedPreview(copy);
                                              }}
                                              sx={{ mb: 0.5 }}
                                            />
                                            <TextField
                                              size="small"
                                              fullWidth
                                              placeholder="हिन्दी"
                                              value={pq.questionHi}
                                              onChange={(e) => {
                                                const copy = [...parsedPreview];
                                                copy[pIdx] = { ...copy[pIdx], questionHi: e.target.value };
                                                setParsedPreview(copy);
                                              }}
                                            />
                                          </TableCell>
                                          <TableCell sx={{ minWidth: 240 }}>
                                            {OPTION_LETTERS.map((l, oi) => (
                                              <Typography key={l} variant="caption" display="block" color={pq.correctAnswer === oi ? '#059669' : '#475569'} fontWeight={pq.correctAnswer === oi ? 800 : 500}>
                                                <strong>{l}:</strong> {pq.optionsEn?.[oi] || pq.optionsHi?.[oi] || '—'}
                                                {pq.optionsEn?.[oi] && pq.optionsHi?.[oi] ? ` / ${pq.optionsHi[oi]}` : ''}
                                              </Typography>
                                            ))}
                                          </TableCell>
                                          <TableCell>
                                            <Select
                                              size="small"
                                              value={pq.correctAnswer}
                                              onChange={(e) => {
                                                const copy = [...parsedPreview];
                                                copy[pIdx] = { ...copy[pIdx], correctAnswer: Number(e.target.value) };
                                                setParsedPreview(copy);
                                              }}
                                            >
                                              {OPTION_LETTERS.map((l, oi) => <MenuItem key={l} value={oi}>{l}</MenuItem>)}
                                            </Select>
                                          </TableCell>
                                          <TableCell align="right">
                                            <IconButton
                                              size="small"
                                              color="error"
                                              onClick={() => setParsedPreview((prev) => prev.filter((_, i) => i !== pIdx))}
                                            >
                                              <DeleteOutlineIcon fontSize="small" />
                                            </IconButton>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </TableContainer>
                              </Paper>
                            )}

                            {rawPdfPreview && parsedPreview.length === 0 && (
                              <Box sx={{ p: 2, borderRadius: '10px', bgcolor: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                                <Typography variant="caption" fontWeight={800} color="#475569" display="block" mb={0.5}>
                                  Extracted PDF Text Preview:
                                </Typography>
                                <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap', maxHeight: 200, overflowY: 'auto', display: 'block', color: '#334155' }}>
                                  {rawPdfPreview}
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        )}
                      </Paper>

                      {/* EXISTING QUESTIONS LIST */}
                      <Paper elevation={0} sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
                        <Box p={2} borderBottom="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.2}>
                          <Typography variant="subtitle1" fontWeight={800}>
                            Questions in Paper ({activePaper.questions?.length || 0} / {activePaper.totalQuestionsTarget || 100})
                          </Typography>
                          <Box display="flex" gap={1} alignItems="center" flexWrap="wrap">
                            <TextField
                              size="small"
                              placeholder="Search question text..."
                              value={questionSearch}
                              onChange={(e) => setQuestionSearch(e.target.value)}
                              sx={{ minWidth: 230, ...adminTheme.inputSx }}
                            />
                            {(activePaper.questions?.length || 0) > 0 && (
                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                onClick={handleClearAllQuestions}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                              >
                                Clear All
                              </Button>
                            )}
                          </Box>
                        </Box>

                        <TableContainer sx={{ maxHeight: 460 }}>
                          <Table size="small" stickyHeader>
                            <TableHead>
                              <TableRow sx={{ '& th': { fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.69rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', bgcolor: '#F8FAFD', color: '#64748B', borderBottom: '1px solid #E4E9F2', py: 1.4 } }}>
                                <TableCell>Q#</TableCell>
                                <TableCell>Question (English &amp; हिन्दी)</TableCell>
                                <TableCell>Options</TableCell>
                                <TableCell>Ans</TableCell>
                                <TableCell align="right">Actions</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {filteredQuestions.length === 0 ? (
                                <TableRow>
                                  <TableCell colSpan={5} align="center" sx={{ py: 5, color: '#64748B' }}>
                                    No questions added yet. Add manually or upload Excel / PDF above.
                                  </TableCell>
                                </TableRow>
                              ) : (
                                filteredQuestions.map((q, idx) => (
                                  <TableRow key={q._id || idx} hover>
                                    <TableCell sx={{ fontWeight: 800 }}>{idx + 1}</TableCell>
                                    <TableCell sx={{ maxWidth: 360 }}>
                                      {q.questionEn && (
                                        <Typography variant="body2" fontWeight={700} color="#0F172A">
                                          {q.questionEn}
                                        </Typography>
                                      )}
                                      {q.questionHi && (
                                        <Typography variant="body2" fontWeight={600} color="#1E40AF" mt={0.2}>
                                          {q.questionHi}
                                        </Typography>
                                      )}
                                    </TableCell>
                                    <TableCell sx={{ maxWidth: 320 }}>
                                      {OPTION_LETTERS.map((l, oi) => (
                                        <Typography
                                          key={l}
                                          variant="caption"
                                          display="block"
                                          sx={{
                                            color: q.correctAnswer === oi ? '#059669' : '#475569',
                                            fontWeight: q.correctAnswer === oi ? 800 : 500
                                          }}
                                        >
                                          <strong>{l}.</strong> {q.optionsEn?.[oi] || q.optionsHi?.[oi] || '—'}
                                          {q.optionsEn?.[oi] && q.optionsHi?.[oi] ? ` / ${q.optionsHi[oi]}` : ''}
                                        </Typography>
                                      ))}
                                    </TableCell>
                                    <TableCell>
                                      <Chip
                                        size="small"
                                        label={OPTION_LETTERS[q.correctAnswer] || 'A'}
                                        sx={{ fontWeight: 800, bgcolor: '#DCFCE7', color: '#15803D' }}
                                      />
                                    </TableCell>
                                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                      <IconButton size="small" color="primary" onClick={() => handleEditQuestion(q)}>
                                        <EditIcon fontSize="small" />
                                      </IconButton>
                                      <IconButton size="small" color="error" onClick={() => handleDeleteQuestion(q._id)}>
                                        <DeleteOutlineIcon fontSize="small" />
                                      </IconButton>
                                    </TableCell>
                                  </TableRow>
                                ))
                              )}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Paper>
                    </>
                  )}
                </Box>
              )}

              {/* =========================================================
                  TAB 2: STUDENT ID, PASSWORD & CENTER MANAGER PERMISSION
                 ========================================================= */}
              {activeTab === 2 && (
                <Box display="flex" flexDirection="column" gap={2}>
                  <Alert severity="info" sx={{ borderRadius: '12px' }}>
                    <strong>Center Manager Exam Control:</strong> डिफ़ॉल्ट रूप से छात्र का <strong>Registration / Roll No ही Login ID</strong> और उनकी <strong>Date of Birth (DDMMYYYY, जैसे 05092003) ही Password</strong> बनता है। जब तक आप नीचे <strong>Permission Toggle</strong> को <strong>Allowed (हरा)</strong> नहीं करेंगे, छात्र का Exam चालू नहीं होगा।
                  </Alert>

                  <Box display="flex" flexWrap="wrap" justifyContent="space-between" alignItems="center" gap={1.5}>
                    <Box display="flex" gap={1.2} flexWrap="wrap" alignItems="center">
                      <TextField
                        size="small"
                        placeholder="Search Roll No, Name, Father, Course..."
                        value={candSearch}
                        onChange={(e) => setCandSearch(e.target.value)}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" sx={{ color: '#64748B' }} />
                            </InputAdornment>
                          )
                        }}
                        sx={{ minWidth: 260, ...adminTheme.inputSx }}
                      />
                      <FormControl size="small" sx={{ minWidth: 150, ...adminTheme.inputSx }}>
                        <Select value={candStatusFilter} onChange={(e) => setCandStatusFilter(e.target.value)}>
                          <MenuItem value="All">All Status</MenuItem>
                          <MenuItem value="not_started">Not Started</MenuItem>
                          <MenuItem value="in_progress">In Progress</MenuItem>
                          <MenuItem value="submitted">Submitted</MenuItem>
                        </Select>
                      </FormControl>
                      <FormControl size="small" sx={{ minWidth: 165, ...adminTheme.inputSx }}>
                        <Select value={candTypeFilter} onChange={(e) => setCandTypeFilter(e.target.value)}>
                          <MenuItem value="All">All Institutes</MenuItem>
                          <MenuItem value="niict">NIICT Students</MenuItem>
                          <MenuItem value="external">Other Institute</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>

                    <Box display="flex" gap={1} flexWrap="wrap">
                      <Button
                        size="small"
                        variant="outlined"
                        color="success"
                        startIcon={<LockOpenIcon />}
                        onClick={() => handleBulkPermission({ all: true, granted: true })}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                      >
                        Allow All Students
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        startIcon={<LockIcon />}
                        onClick={() => handleBulkPermission({ all: true, granted: false })}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                      >
                        Lock All
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<GroupAddIcon />}
                        onClick={openImportModal}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                      >
                        Import Existing Students
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<PersonAddIcon />}
                        onClick={() => openCandidateModal(null)}
                        sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '9px', bgcolor: '#2563EB' }}
                      >
                        + Add Student ID &amp; Password
                      </Button>
                    </Box>
                  </Box>

                  {selectedCandIds.length > 0 && (
                    <Paper elevation={0} sx={{ p: 1.3, borderRadius: '10px', bgcolor: '#EFF6FF', border: '1px solid #93C5FD', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="body2" fontWeight={800} color="#1E3A8A">
                        {selectedCandIds.length} student(s) selected
                      </Typography>
                      <Box display="flex" gap={1} flexWrap="wrap">
                        <Button size="small" variant="contained" color="success" startIcon={<LockOpenIcon />} onClick={() => handleBulkPermission({ all: false, granted: true })} sx={{ textTransform: 'none', fontWeight: 700 }}>
                          Allow Selected
                        </Button>
                        <Button size="small" variant="outlined" color="warning" startIcon={<LockIcon />} onClick={() => handleBulkPermission({ all: false, granted: false })} sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#fff' }}>
                          Lock Selected
                        </Button>
                        <Button size="small" variant="outlined" color="error" startIcon={<DeleteOutlineIcon />} onClick={handleBulkDeleteCandidates} sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#fff' }}>
                          Delete Selected
                        </Button>
                        <Button size="small" onClick={() => setSelectedCandIds([])} sx={{ textTransform: 'none', fontWeight: 700 }}>
                          Clear
                        </Button>
                      </Box>
                    </Paper>
                  )}

                  <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E4E9F2', borderRadius: '16px' }}>
                    <Table size="small">
                      <TableHead sx={{ backgroundColor: '#F8FAFD' }}>
                        <TableRow sx={{ '& th': { color: '#64748B', fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.69rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #E4E9F2', py: 1.4 } }}>
                          <TableCell padding="checkbox">
                            <Checkbox
                              size="small"
                              checked={filteredCandidates.length > 0 && filteredCandidates.every((c) => selectedCandIds.includes(c._id))}
                              onChange={(e) => {
                                const ids = filteredCandidates.map((c) => c._id);
                                setSelectedCandIds(e.target.checked ? ids : []);
                              }}
                            />
                          </TableCell>
                          <TableCell>Student &amp; Father Name</TableCell>
                          <TableCell>Login ID / Password</TableCell>
                          <TableCell>DOB &amp; Course</TableCell>
                          <TableCell>Exam Paper</TableCell>
                          <TableCell>Center Manager Permission</TableCell>
                          <TableCell>Exam Status</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {filteredCandidates.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} align="center" sx={{ py: 5, color: '#64748B' }}>
                              No student exam credentials added yet. Click <strong>+ Add Student ID &amp; Password</strong> or <strong>Import Existing Students</strong>.
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredCandidates.map((c) => (
                            <TableRow key={c._id} hover selected={selectedCandIds.includes(c._id)}>
                              <TableCell padding="checkbox">
                                <Checkbox
                                  size="small"
                                  checked={selectedCandIds.includes(c._id)}
                                  onChange={() =>
                                    setSelectedCandIds((prev) =>
                                      prev.includes(c._id) ? prev.filter((id) => id !== c._id) : [...prev, c._id]
                                    )
                                  }
                                />
                              </TableCell>
                              <TableCell>
                                <Box display="flex" alignItems="center" gap={1.2}>
                                  <Avatar src={c.photo || undefined} sx={{ width: 34, height: 34, borderRadius: '9px', bgcolor: '#EFF6FF', color: '#1D4ED8', fontWeight: 800, fontSize: '0.8rem' }}>
                                    {(c.studentName || 'S').charAt(0).toUpperCase()}
                                  </Avatar>
                                  <Box>
                                    <Box display="flex" alignItems="center" gap={0.7} flexWrap="wrap">
                                      <Typography variant="body2" fontWeight={700}>{c.studentName}</Typography>
                                      <Chip
                                        size="small"
                                        label={c.candidateType === 'external' ? (c.instituteName || 'Other Institute') : 'NIICT'}
                                        sx={{
                                          height: 18,
                                          fontSize: '0.64rem',
                                          fontWeight: 700,
                                          bgcolor: c.candidateType === 'external' ? '#FFFBEB' : '#EFF6FF',
                                          color: c.candidateType === 'external' ? '#B45309' : '#1D4ED8',
                                          border: `1px solid ${c.candidateType === 'external' ? '#FDE68A' : '#BFDBFE'}`
                                        }}
                                      />
                                    </Box>
                                    <Typography variant="caption" color="#64748B">S/O {c.fatherName || '—'}</Typography>
                                  </Box>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Box display="flex" alignItems="center" gap={0.6}>
                                  <Box>
                                    <Typography variant="caption" display="block" fontWeight={800} color="#1D4ED8">
                                      ID: {c.loginId}
                                    </Typography>
                                    <Typography variant="caption" display="block" fontWeight={700} color="#475569">
                                      Pass: {c.password}
                                    </Typography>
                                  </Box>
                                  <Tooltip title="Copy ID & Password">
                                    <IconButton size="small" onClick={() => handleCopyCredentials(c)}>
                                      <ContentCopyIcon sx={{ fontSize: 15 }} />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Typography variant="caption" display="block" fontWeight={700}>{c.course || '—'}</Typography>
                                <Typography variant="caption" color="#64748B">DOB: {c.dob || '—'}</Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="caption" fontWeight={700} color="#334155">
                                  {c.examPaperId?.title || 'Default Active Paper'}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Box display="flex" alignItems="center" gap={0.6}>
                                  <Switch
                                    size="small"
                                    color="success"
                                    checked={Boolean(c.permissionGranted)}
                                    onChange={() => handleTogglePermission(c)}
                                  />
                                  <Chip
                                    size="small"
                                    label={c.permissionGranted ? 'ALLOWED' : 'LOCKED'}
                                    sx={{
                                      height: 20,
                                      fontSize: '0.67rem',
                                      fontWeight: 800,
                                      bgcolor: c.permissionGranted ? '#DCFCE7' : '#FEF3C7',
                                      color: c.permissionGranted ? '#15803D' : '#B45309'
                                    }}
                                  />
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  size="small"
                                  label={
                                    c.examStatus === 'submitted'
                                      ? 'Submitted'
                                      : c.examStatus === 'in_progress'
                                        ? 'In Progress'
                                        : 'Not Started'
                                  }
                                  sx={{
                                    height: 21,
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    bgcolor: c.examStatus === 'submitted' ? '#ECFDF5' : c.examStatus === 'in_progress' ? '#EFF6FF' : '#F1F5F9',
                                    color: c.examStatus === 'submitted' ? '#059669' : c.examStatus === 'in_progress' ? '#1D4ED8' : '#64748B'
                                  }}
                                />
                              </TableCell>
                              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                <Tooltip title="Edit Student / ID / Password">
                                  <IconButton size="small" color="primary" onClick={() => openCandidateModal(c)}>
                                    <EditIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                {c.examStatus !== 'not_started' && (
                                  <Tooltip title="Reset Exam Attempt">
                                    <IconButton size="small" sx={{ color: '#D97706' }} onClick={() => handleResetCandidate(c)}>
                                      <RestartAltIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                )}
                                <Tooltip title="Delete Candidate">
                                  <IconButton size="small" color="error" onClick={() => handleDeleteCandidate(c)}>
                                    <DeleteOutlineIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}

              {/* =========================================================
                  TAB 3: ADMIN RESULTS (PRIVATE TO ADMIN — STUDENT ONLY SEES धन्यवाद)
                 ========================================================= */}
              {activeTab === 3 && (
                <Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5} mb={2}>
                    <Box>
                      <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                        Admin Exam Submissions &amp; Marks Report ({submittedCandidates.length})
                      </Typography>
                      <Typography variant="caption" color="#64748B">
                        Students only see &ldquo;धन्यवाद&rdquo; on submit — scores &amp; detailed answers are visible here for Admin only.
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<DownloadIcon />}
                      onClick={handleExportResultsCsv}
                      disabled={submittedCandidates.length === 0}
                      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '9px' }}
                    >
                      Export Results CSV
                    </Button>
                  </Box>

                  <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E4E9F2', borderRadius: '16px' }}>
                    <Table size="small">
                      <TableHead sx={{ backgroundColor: '#F8FAFD' }}>
                        <TableRow sx={{ '& th': { color: '#64748B', fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: '0.69rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #E4E9F2', py: 1.4 } }}>
                          <TableCell>Reg / Roll No</TableCell>
                          <TableCell>Student &amp; Father</TableCell>
                          <TableCell>Course</TableCell>
                          <TableCell align="center">Correct / Wrong / Skip</TableCell>
                          <TableCell align="right">Score</TableCell>
                          <TableCell align="right">Time Taken</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {submittedCandidates.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} align="center" sx={{ py: 5, color: '#64748B' }}>
                              No students have submitted the exam yet.
                            </TableCell>
                          </TableRow>
                        ) : (
                          submittedCandidates.map((c) => (
                            <TableRow key={c._id} hover>
                              <TableCell sx={{ fontWeight: 800, color: '#1D4ED8' }}>{c.registrationNumber}</TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={700}>{c.studentName}</Typography>
                                <Typography variant="caption" color="#64748B">S/O {c.fatherName || '—'}</Typography>
                              </TableCell>
                              <TableCell sx={{ fontWeight: 600 }}>{c.course || '—'}</TableCell>
                              <TableCell align="center">
                                <Chip size="small" label={`${c.correctCount} ✓`} sx={{ mr: 0.4, bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 800 }} />
                                <Chip size="small" label={`${c.wrongCount} ✗`} sx={{ mr: 0.4, bgcolor: '#FEE2E2', color: '#DC2626', fontWeight: 800 }} />
                                <Chip size="small" label={`${c.unattemptedCount} —`} sx={{ bgcolor: '#F1F5F9', color: '#475569', fontWeight: 700 }} />
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: 900, color: '#059669' }}>
                                {c.score} / {c.totalMarks} ({c.percentage}%)
                              </TableCell>
                              <TableCell align="right" sx={{ fontSize: '0.8rem', color: '#475569' }}>
                                {formatTimeTaken(c.timeTakenSeconds)}
                              </TableCell>
                              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                <Tooltip title="Inspect Answers">
                                  <IconButton size="small" color="primary" onClick={() => setInspectCandidate(c)}>
                                    <VisibilityIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Reset Attempt">
                                  <IconButton size="small" sx={{ color: '#D97706' }} onClick={() => handleResetCandidate(c)}>
                                    <RestartAltIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Delete Record">
                                  <IconButton size="small" color="error" onClick={() => handleDeleteCandidate(c)}>
                                    <DeleteOutlineIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}
            </Box>
          )}
        </Paper>
      </Container>

      {/* =========================================================
          MODAL 1: CREATE / EDIT EXAM PAPER
         ========================================================= */}
      <Dialog open={paperModalOpen} onClose={() => setPaperModalOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: '18px' } }}>
        <DialogTitle sx={{ bgcolor: '#FFFFFF', color: '#0B1220', borderBottom: '1px solid #E4E9F2', borderTop: '3px solid #1D4ED8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" fontWeight={800}>
            {editPaperId ? 'Edit Exam Paper' : 'Create New Exam Paper'}
          </Typography>
          <IconButton size="small" onClick={() => setPaperModalOpen(false)} sx={{ color: '#64748B', bgcolor: '#F3F6FB' }}><CloseIcon fontSize="small" /></IconButton>
        </DialogTitle>
        <form onSubmit={handleSavePaper}>
          <DialogContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5, bgcolor: '#F8FAFC' }}>
            <TextField
              size="small"
              required
              label="Exam Paper Title *"
              placeholder="e.g. CCC / ADCA Final Examination 2026"
              value={paperForm.title}
              onChange={(e) => setPaperForm((p) => ({ ...p, title: e.target.value }))}
              sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.3 }}>
              <TextField
                size="small"
                label="Course"
                value={paperForm.course}
                onChange={(e) => setPaperForm((p) => ({ ...p, course: e.target.value }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                label="Session"
                value={paperForm.session}
                onChange={(e) => setPaperForm((p) => ({ ...p, session: e.target.value }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                type="number"
                label="Duration (Minutes)"
                value={paperForm.durationMinutes}
                onChange={(e) => setPaperForm((p) => ({ ...p, durationMinutes: Number(e.target.value) || 90 }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                type="number"
                label="Total Questions Target"
                value={paperForm.totalQuestionsTarget}
                onChange={(e) => setPaperForm((p) => ({ ...p, totalQuestionsTarget: Number(e.target.value) || 100 }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
            </Box>
            <TextField
              size="small"
              multiline
              rows={4}
              label="Instructions (Hindi / English)"
              value={paperForm.instructions}
              onChange={(e) => setPaperForm((p) => ({ ...p, instructions: e.target.value }))}
              sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
            />
            <Box display="flex" justifyContent="space-between" alignItems="center" p={1.2} borderRadius="10px" bgcolor="#fff" border="1px solid #E2E8F0">
              <Typography variant="body2" fontWeight={700}>Center Manager Exam Hall Approval (Allow Start)</Typography>
              <Switch
                color="success"
                checked={Boolean(paperForm.isManagerApproved)}
                onChange={(e) => setPaperForm((p) => ({ ...p, isManagerApproved: e.target.checked }))}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
            <Button onClick={() => setPaperModalOpen(false)} sx={{ textTransform: 'none', fontWeight: 700 }}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={savingPaper} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px' }}>
              {savingPaper ? 'Saving...' : editPaperId ? 'Save Paper' : 'Create Paper'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* =========================================================
          MODAL 2: ADD / EDIT STUDENT ID & PASSWORD
         ========================================================= */}
      <Dialog open={candModalOpen} onClose={() => setCandModalOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: '18px' } }}>
        <DialogTitle sx={{ bgcolor: '#FFFFFF', color: '#0B1220', borderBottom: '1px solid #E4E9F2', borderTop: '3px solid #1D4ED8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" fontWeight={800}>
            {editCandId ? 'Edit Student Exam Credentials' : 'Create Student Exam ID & Password'}
          </Typography>
          <IconButton size="small" onClick={() => setCandModalOpen(false)} sx={{ color: '#64748B', bgcolor: '#F3F6FB' }}><CloseIcon fontSize="small" /></IconButton>
        </DialogTitle>
        <form onSubmit={handleSaveCandidate}>
          <DialogContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5, bgcolor: '#F8FAFC' }}>
            {/* Classification: NIICT vs Other Institute */}
            <Box sx={{ p: 1.4, borderRadius: '12px', bgcolor: '#FFFFFF', border: '1px solid #CBD5E1' }}>
              <Typography variant="caption" fontWeight={800} color="#475569" display="block" mb={0.9}>
                STUDENT INSTITUTE CLASSIFICATION (संस्थान चुनें)
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                <Button
                  type="button"
                  onClick={() =>
                    setCandForm((p) => ({
                      ...p,
                      candidateType: 'niict',
                      instituteName: 'NIICT Computer Institute Janghai'
                    }))
                  }
                  sx={{
                    py: 1,
                    borderRadius: '10px',
                    textTransform: 'none',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    bgcolor: candForm.candidateType !== 'external' ? '#EFF6FF' : '#F8FAFC',
                    color: candForm.candidateType !== 'external' ? '#1D4ED8' : '#475569',
                    border: candForm.candidateType !== 'external' ? '1.5px solid #2563EB' : '1px solid #E2E8F0'
                  }}
                >
                  NIICT Student (Our Institute)
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    setCandForm((p) => ({
                      ...p,
                      candidateType: 'external',
                      instituteName: p.instituteName === 'NIICT Computer Institute Janghai' ? '' : p.instituteName
                    }))
                  }
                  sx={{
                    py: 1,
                    borderRadius: '10px',
                    textTransform: 'none',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    bgcolor: candForm.candidateType === 'external' ? '#FFFBEB' : '#F8FAFC',
                    color: candForm.candidateType === 'external' ? '#B45309' : '#475569',
                    border: candForm.candidateType === 'external' ? '1.5px solid #F59E0B' : '1px solid #E2E8F0'
                  }}
                >
                  Other Institute (External)
                </Button>
              </Box>

              {candForm.candidateType !== 'external' && !editCandId && importSources.length > 0 && (
                <Box mt={1.3}>
                  <Autocomplete
                    size="small"
                    options={importSources}
                    getOptionLabel={(opt) => `${opt.registrationNumber} — ${opt.studentName} (${opt.course || 'Course'})`}
                    onChange={(_e, picked) => {
                      if (!picked) return;
                      const dobPass = formatDobPassword(picked.dob);
                      setCandForm((p) => ({
                        ...p,
                        registrationNumber: picked.registrationNumber || '',
                        loginId: picked.registrationNumber || '',
                        password: dobPass || picked.registrationNumber || '',
                        studentName: picked.studentName || '',
                        fatherName: picked.fatherName || '',
                        dob: picked.dob || '',
                        course: picked.course || '',
                        phone: picked.phone || '',
                        photo: picked.photo || ''
                      }));
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Quick Fill by NIICT Roll No / Name (Optional)"
                        placeholder="Type NIICT1301 or student name to auto-fill..."
                        sx={adminTheme.inputSx}
                      />
                    )}
                  />
                </Box>
              )}

              {candForm.candidateType === 'external' && (
                <TextField
                  size="small"
                  fullWidth
                  label="Other Institute Name (अन्य संस्थान का नाम)"
                  placeholder="e.g. ABC Computer Center"
                  value={candForm.instituteName}
                  onChange={(e) => setCandForm((p) => ({ ...p, instituteName: e.target.value }))}
                  sx={{ mt: 1.3, ...adminTheme.inputSx }}
                />
              )}
            </Box>

            <Box display="flex" alignItems="center" gap={2} p={1.5} borderRadius="12px" bgcolor="#fff" border="1px solid #CBD5E1">
              <Avatar src={candForm.photo || undefined} sx={{ width: 64, height: 74, borderRadius: '10px', bgcolor: '#EFF6FF', color: '#1D4ED8', fontWeight: 800 }}>
                {(candForm.studentName || 'S').charAt(0).toUpperCase()}
              </Avatar>
              <Box>
                <Typography variant="body2" fontWeight={800}>Student Passport Photo</Typography>
                <Typography variant="caption" color="#64748B" display="block" mb={0.8}>
                  Exam खोलने के बाद छात्र का फोटो, नाम, पिता का नाम, DOB व कोर्स दिखेगा।
                </Typography>
                <Button component="label" size="small" variant="outlined" startIcon={<PhotoCameraIcon />} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}>
                  {candForm.photo ? 'Change Photo' : 'Upload Photo'}
                  <input type="file" hidden accept="image/*" onChange={handlePhotoUpload} />
                </Button>
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.3 }}>
              <TextField
                size="small"
                required
                label={candForm.candidateType === 'external' ? 'Separate Exam ID / Roll No *' : 'NIICT Roll Number *'}
                placeholder={candForm.candidateType === 'external' ? 'e.g. EXT101' : 'e.g. NIICT1301'}
                value={candForm.registrationNumber}
                onChange={(e) => {
                  const val = e.target.value;
                  setCandForm((p) => ({
                    ...p,
                    registrationNumber: val,
                    loginId: autoSyncLoginId ? val : p.loginId
                  }));
                }}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                required
                label="Student Name *"
                value={candForm.studentName}
                onChange={(e) => setCandForm((p) => ({ ...p, studentName: e.target.value }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                label="Father's Name (पिता का नाम)"
                value={candForm.fatherName}
                onChange={(e) => setCandForm((p) => ({ ...p, fatherName: e.target.value }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                type="date"
                label="Date of Birth (DOB)"
                InputLabelProps={{ shrink: true }}
                value={candForm.dob}
                onChange={(e) => {
                  const dobVal = e.target.value;
                  const dobPass = formatDobPassword(dobVal);
                  setCandForm((p) => ({
                    ...p,
                    dob: dobVal,
                    password: autoSyncPassword ? dobPass : p.password
                  }));
                }}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                label="Course"
                value={candForm.course}
                onChange={(e) => setCandForm((p) => ({ ...p, course: e.target.value }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                label="Mobile Number"
                value={candForm.phone}
                onChange={(e) => setCandForm((p) => ({ ...p, phone: e.target.value }))}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                required
                label="Exam Login ID (Default = Reg No)"
                value={candForm.loginId}
                onChange={(e) => {
                  setAutoSyncLoginId(false);
                  setCandForm((p) => ({ ...p, loginId: e.target.value }));
                }}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
              <TextField
                size="small"
                required
                label="Password (Default = DOB DDMMYYYY)"
                placeholder="e.g. 05092003"
                value={candForm.password}
                onChange={(e) => {
                  setAutoSyncPassword(false);
                  setCandForm((p) => ({ ...p, password: e.target.value }));
                }}
                sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}
              />
            </Box>

            <FormControl size="small" sx={{ ...adminTheme.inputSx, bgcolor: '#fff' }}>
              <InputLabel>Assign Exam Paper</InputLabel>
              <Select
                label="Assign Exam Paper"
                value={candForm.examPaperId}
                onChange={(e) => setCandForm((p) => ({ ...p, examPaperId: e.target.value }))}
              >
                {papers.map((p) => <MenuItem key={p._id} value={p._id}>{p.title}</MenuItem>)}
              </Select>
            </FormControl>

            <Box display="flex" justifyContent="space-between" alignItems="center" p={1.3} borderRadius="10px" bgcolor="#fff" border="1px solid #E2E8F0">
              <Box>
                <Typography variant="body2" fontWeight={800}>Grant Center Manager Permission Now?</Typography>
                <Typography variant="caption" color="#64748B">जब तक यह ON न हो, छात्र परीक्षा शुरू नहीं कर सकेगा।</Typography>
              </Box>
              <Switch
                color="success"
                checked={Boolean(candForm.permissionGranted)}
                onChange={(e) => setCandForm((p) => ({ ...p, permissionGranted: e.target.checked }))}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
            <Button onClick={() => setCandModalOpen(false)} sx={{ textTransform: 'none', fontWeight: 700 }}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={savingCand} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px' }}>
              {savingCand ? 'Saving...' : editCandId ? 'Save Changes' : 'Create ID & Password'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* =========================================================
          MODAL 3: IMPORT FROM EXISTING STUDENTS
         ========================================================= */}
      <Dialog open={importModalOpen} onClose={() => setImportModalOpen(false)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '18px' } }}>
        <DialogTitle sx={{ bgcolor: '#FFFFFF', color: '#0B1220', borderBottom: '1px solid #E4E9F2', borderTop: '3px solid #1D4ED8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" fontWeight={800}>
            Import Students (ID = Reg No, Password = DOB DDMMYYYY)
          </Typography>
          <IconButton size="small" onClick={() => setImportModalOpen(false)} sx={{ color: '#64748B', bgcolor: '#F3F6FB' }}><CloseIcon fontSize="small" /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 2.5, bgcolor: '#F8FAFC' }}>
          <Box display="flex" flexWrap="wrap" gap={1.2} mb={2} alignItems="center">
            <TextField
              size="small"
              placeholder="Search name, roll no, course..."
              value={importSearch}
              onChange={(e) => setImportSearch(e.target.value)}
              sx={{ flex: '1 1 220px', ...adminTheme.inputSx, bgcolor: '#fff' }}
            />
            <FormControl size="small" sx={{ minWidth: 160, ...adminTheme.inputSx, bgcolor: '#fff' }}>
              <Select value={importSourceFilter} onChange={(e) => setImportSourceFilter(e.target.value)}>
                <MenuItem value="All">All Sources</MenuItem>
                <MenuItem value="fee">Enrolled Fee Students</MenuItem>
                <MenuItem value="student">Franchise Students</MenuItem>
                <MenuItem value="admission">Online Admissions</MenuItem>
                <MenuItem value="competition">Competition Applicants</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 200, ...adminTheme.inputSx, bgcolor: '#fff' }}>
              <InputLabel>Exam Paper</InputLabel>
              <Select label="Exam Paper" value={importTargetPaperId} onChange={(e) => setImportTargetPaperId(e.target.value)}>
                {papers.map((p) => <MenuItem key={p._id} value={p._id}>{p.title}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>

          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.2} flexWrap="wrap" gap={1}>
            <Box display="flex" alignItems="center">
              <Checkbox
                size="small"
                checked={importDefaultPermission}
                onChange={(e) => setImportDefaultPermission(e.target.checked)}
              />
              <Typography variant="caption" fontWeight={700} color="#334155">
                Also grant Center Manager Permission immediately (keep unchecked to approve later)
              </Typography>
            </Box>
            <Button
              size="small"
              variant="outlined"
              onClick={() => {
                const pendingKeys = filteredImportSources
                  .filter((x) => !x.alreadyAdded)
                  .map((x) => `${x.sourceType}:${x.sourceId}`);
                setSelectedImportKeys(pendingKeys);
              }}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', bgcolor: '#fff' }}
            >
              Select All New ({filteredImportSources.filter((x) => !x.alreadyAdded).length})
            </Button>
          </Box>

          {loadingSources ? (
            <Box py={5} textAlign="center"><CircularProgress /></Box>
          ) : (
            <TableContainer component={Paper} elevation={0} sx={{ maxHeight: 340, border: '1px solid #E2E8F0', borderRadius: '12px' }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" />
                    <TableCell sx={{ fontWeight: 800 }}>Roll / Reg No</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Student &amp; Father</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>DOB Password</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Course</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Source</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredImportSources.map((item) => {
                    const key = `${item.sourceType}:${item.sourceId}`;
                    const checked = selectedImportKeys.includes(key);
                    return (
                      <TableRow key={key} hover>
                        <TableCell padding="checkbox">
                          <Checkbox
                            size="small"
                            disabled={item.alreadyAdded}
                            checked={checked}
                            onChange={() =>
                              setSelectedImportKeys((prev) =>
                                prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
                              )
                            }
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 800, color: '#1D4ED8' }}>{item.registrationNumber}</TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>{item.studentName}</Typography>
                          <Typography variant="caption" color="#64748B">S/O {item.fatherName || '—'}</Typography>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#059669' }}>
                          {formatDobPassword(item.dob) || 'Reg No'}
                        </TableCell>
                        <TableCell>{item.course || '—'}</TableCell>
                        <TableCell>
                          <Chip size="small" label={item.sourceType.toUpperCase()} sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                        </TableCell>
                        <TableCell>
                          {item.alreadyAdded ? (
                            <Chip size="small" icon={<CheckCircleIcon />} label="Added" color="success" />
                          ) : (
                            <Chip size="small" label="Ready" variant="outlined" />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: 'space-between' }}>
          <Button onClick={() => setImportModalOpen(false)} sx={{ textTransform: 'none', fontWeight: 700 }}>Close</Button>
          <Button
            variant="contained"
            disabled={runningImport || selectedImportKeys.length === 0}
            onClick={handleRunBulkImport}
            sx={{ textTransform: 'none', fontWeight: 800, borderRadius: '10px', bgcolor: '#059669' }}
          >
            {runningImport ? 'Importing...' : `Generate ID & Password (${selectedImportKeys.length})`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* =========================================================
          MODAL 4: ADMIN RESULT & ANSWER SHEET INSPECTOR
         ========================================================= */}
      <Dialog open={Boolean(inspectCandidate)} onClose={() => setInspectCandidate(null)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '18px' } }}>
        <DialogTitle sx={{ bgcolor: '#FFFFFF', color: '#0B1220', borderBottom: '1px solid #E4E9F2', borderTop: '3px solid #1D4ED8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" fontWeight={800}>
            {inspectCandidate ? `${inspectCandidate.studentName} (${inspectCandidate.registrationNumber}) — Score: ${inspectCandidate.score}/${inspectCandidate.totalMarks} (${inspectCandidate.percentage}%)` : ''}
          </Typography>
          <IconButton size="small" onClick={() => setInspectCandidate(null)} sx={{ color: '#64748B', bgcolor: '#F3F6FB' }}><CloseIcon fontSize="small" /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 2.5, maxHeight: '72vh', overflowY: 'auto' }}>
          {inspectCandidate && (() => {
            const pObj = papers.find((p) => p._id === (inspectCandidate.examPaperId?._id || inspectCandidate.examPaperId)) || activePaper;
            const qs = pObj?.questions || [];
            const ansMap = inspectCandidate.answers || {};
            return qs.map((q, idx) => {
              const chosen = ansMap[String(idx)] ?? ansMap[idx];
              const isCorrect = chosen !== undefined && chosen !== null && Number(chosen) === Number(q.correctAnswer);
              return (
                <Paper key={q._id || idx} elevation={0} sx={{ p: 1.5, mb: 1.2, borderRadius: '10px', border: '1px solid #E2E8F0', bgcolor: chosen === undefined ? '#F8FAFC' : isCorrect ? '#ECFDF5' : '#FEF2F2' }}>
                  <Typography variant="body2" fontWeight={800} color="#0F172A">
                    Q{idx + 1}. {q.questionEn || q.questionHi}
                  </Typography>
                  {q.questionEn && q.questionHi && (
                    <Typography variant="caption" color="#1E40AF" display="block" mb={0.5}>
                      {q.questionHi}
                    </Typography>
                  )}
                  <Box display="flex" gap={1.5} mt={0.6} flexWrap="wrap">
                    <Chip size="small" label={`Student Answer: ${chosen !== undefined ? OPTION_LETTERS[chosen] : 'Skipped'}`} sx={{ fontWeight: 700 }} />
                    <Chip size="small" label={`Correct Answer: ${OPTION_LETTERS[q.correctAnswer]}`} color="success" sx={{ fontWeight: 800 }} />
                  </Box>
                </Paper>
              );
            });
          })()}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setInspectCandidate(null)} sx={{ textTransform: 'none', fontWeight: 700 }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ExamManagement;
