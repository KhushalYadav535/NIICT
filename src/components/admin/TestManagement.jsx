import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Container,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Box,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Radio,
  RadioGroup,
  Divider,
  CircularProgress,
  InputAdornment
} from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useNavigate } from 'react-router-dom';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const FONT_SANS = '"Plus Jakarta Sans", "Poppins", system-ui, sans-serif';
const FONT_SERIF = '"Instrument Serif", Georgia, serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

const SURFACE_BG = '#F7F8FC';
const INK = '#0B1220';
const INK_SECONDARY = '#475569';
const INK_MUTED = '#7A869A';
const HAIRLINE = '#E4E9F2';
const COBALT = '#1D4ED8';
const COBALT_SOFT = '#EFF5FF';
const EMERALD = '#059669';
const EMERALD_SOFT = '#ECFDF5';
const ROSE = '#E11D48';
const ROSE_SOFT = '#FFF1F2';
const CARD_SHADOW =
  '0 1px 2px rgba(11, 18, 32, 0.03), 0 12px 30px -16px rgba(11, 18, 32, 0.09)';

const TestManagement = () => {
  const navigate = useNavigate();
  const [tests, setTests] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [editId, setEditId] = useState(null);

  // Form State
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState('30');
  const [questions, setQuestions] = useState([
    { q: '', options: ['', '', '', ''], correctAnswer: 0 }
  ]);

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const fetchTests = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/tests`);
      const data = await response.json();
      setTests(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching tests:', error);
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const handleEdit = async (test) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/tests/${test._id}`);
      if (res.ok) {
        const fullTest = await res.json();
        setEditId(fullTest._id);
        setTitle(fullTest.title || '');
        setSubject(fullTest.subject || '');
        setDuration(String(fullTest.duration || '30'));
        if (fullTest.questions && fullTest.questions.length > 0) {
          setQuestions(
            fullTest.questions.map((q) => ({
              q: q.q,
              options: q.options || ['', '', '', ''],
              correctAnswer: q.correctAnswer !== undefined ? q.correctAnswer : 0
            }))
          );
        } else {
          setQuestions([{ q: '', options: ['', '', '', ''], correctAnswer: 0 }]);
        }
        setOpenModal(true);
      }
    } catch (err) {
      console.error('Error fetching test for edit:', err);
    }
  };

  const resetForm = () => {
    setEditId(null);
    setTitle('');
    setSubject('');
    setDuration('30');
    setQuestions([{ q: '', options: ['', '', '', ''], correctAnswer: 0 }]);
  };

  const handleAddQuestion = () => {
    setQuestions([...questions, { q: '', options: ['', '', '', ''], correctAnswer: 0 }]);
  };

  const handleRemoveQuestion = (index) => {
    if (questions.length === 1) return;
    const updated = [...questions];
    updated.splice(index, 1);
    setQuestions(updated);
  };

  const handleQuestionChange = (index, value) => {
    const updated = [...questions];
    updated[index].q = value;
    setQuestions(updated);
  };

  const handleOptionChange = (qIndex, optIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[optIndex] = value;
    setQuestions(updated);
  };

  const handleCorrectAnswerChange = (qIndex, optIndex) => {
    const updated = [...questions];
    updated[qIndex].correctAnswer = optIndex;
    setQuestions(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !subject || !duration) {
      alert('Please fill in title, subject and duration');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].q.trim()) {
        alert(`Question ${i + 1} is empty`);
        return;
      }
      for (let j = 0; j < 4; j++) {
        if (!questions[i].options[j]?.trim()) {
          alert(`Option ${j + 1} for Question ${i + 1} is empty`);
          return;
        }
      }
    }

    try {
      const payload = {
        title,
        subject,
        duration: Number(duration),
        questions
      };

      const url = editId ? `${API_BASE_URL}/api/tests/${editId}` : `${API_BASE_URL}/api/tests`;
      const method = editId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        resetForm();
        setOpenModal(false);
        fetchTests();
      } else {
        const err = await response.json();
        alert(err.message || 'Failed to save test');
      }
    } catch (error) {
      console.error('Error saving test:', error);
      alert('Network error while saving test');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this mock test?')) {
      try {
        await fetch(`${API_BASE_URL}/api/tests/${id}`, { method: 'DELETE' });
        fetchTests();
      } catch (error) {
        console.error('Error deleting test:', error);
      }
    }
  };

  const filteredTests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter(
      (t) =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q)
    );
  }, [tests, search]);

  const metrics = useMemo(() => {
    const totalQuestions = tests.reduce((acc, t) => acc + (Array.isArray(t.questions) ? t.questions.length : 0), 0);
    const avgDuration = tests.length
      ? Math.round(tests.reduce((acc, t) => acc + (Number(t.duration) || 0), 0) / tests.length)
      : 0;
    return { totalTests: tests.length, totalQuestions, avgDuration };
  }, [tests]);

  const inputSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: '#F8FAFD',
      fontFamily: FONT_SANS,
      transition: 'all 0.18s ease',
      '& fieldset': { borderColor: '#DDE4F0' },
      '&:hover': { backgroundColor: '#FFFFFF', '& fieldset': { borderColor: '#B8C4D9' } },
      '&.Mui-focused': {
        backgroundColor: '#FFFFFF',
        boxShadow: '0 0 0 4px rgba(29, 78, 216, 0.09)',
        '& fieldset': { borderColor: COBALT, borderWidth: '1.75px' }
      }
    },
    '& label.Mui-focused': { color: COBALT, fontWeight: 700 }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        fontFamily: FONT_SANS,
        backgroundColor: SURFACE_BG,
        backgroundImage:
          'radial-gradient(880px 460px at 8% -6%, rgba(29, 78, 216, 0.065), transparent 62%), radial-gradient(760px 420px at 94% 0%, rgba(5, 150, 105, 0.045), transparent 58%)',
        pt: 3.5,
        pb: 8
      }}
    >
      <Container maxWidth="lg">
        {/* Editorial Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'flex-end' },
            flexWrap: 'wrap',
            gap: 2,
            mb: 3.2
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <IconButton
              onClick={() => navigate('/admin/dashboard')}
              sx={{
                color: INK_SECONDARY,
                bgcolor: '#FFFFFF',
                border: `1px solid ${HAIRLINE}`,
                borderRadius: '12px',
                boxShadow: CARD_SHADOW,
                '&:hover': { color: INK, bgcolor: '#F8FAFD', borderColor: '#CBD5E1' }
              }}
            >
              <ArrowBackRoundedIcon />
            </IconButton>
            <Box>
              <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: COBALT }}>
                Assessment Studio
              </Typography>
              <Typography sx={{ fontFamily: FONT_SERIF, fontSize: { xs: '2rem', sm: '2.45rem' }, lineHeight: 1.02, color: INK, mt: 0.15 }}>
                Mock Tests &amp; Test Series
              </Typography>
              <Typography sx={{ fontSize: '0.84rem', color: INK_MUTED, mt: 0.4 }}>
                Compose, edit, and publish timed MCQ assessments for students.
              </Typography>
            </Box>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => { resetForm(); setOpenModal(true); }}
            sx={{
              background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
              color: '#FFFFFF',
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: '0.88rem',
              px: 2.8,
              py: 1.2,
              borderRadius: '13px',
              textTransform: 'none',
              boxShadow: '0 10px 24px -10px rgba(29, 78, 216, 0.55)',
              '&:hover': {
                background: 'linear-gradient(135deg, #0B2154 0%, #1E40AF 100%)',
                transform: 'translateY(-1px)'
              }
            }}
          >
            Create Mock Test
          </Button>
        </Box>

        {/* Minimal KPI Strip */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 1.8,
            mb: 3
          }}
        >
          {[
            { label: 'Active Tests', val: metrics.totalTests, accent: INK },
            { label: 'Total Questions', val: metrics.totalQuestions, accent: COBALT },
            { label: 'Avg Duration', val: `${metrics.avgDuration}m`, accent: EMERALD }
          ].map((k) => (
            <Paper
              key={k.label}
              elevation={0}
              sx={{
                px: { xs: 1.8, sm: 2.5 },
                py: 2,
                borderRadius: '18px',
                bgcolor: '#FFFFFF',
                border: `1px solid ${HAIRLINE}`,
                boxShadow: CARD_SHADOW
              }}
            >
              <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: INK_MUTED }}>
                {k.label}
              </Typography>
              <Typography sx={{ fontFamily: FONT_MONO, fontSize: { xs: '1.5rem', sm: '1.85rem' }, fontWeight: 700, color: k.accent, mt: 0.4, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>
                {k.val}
              </Typography>
            </Paper>
          ))}
        </Box>

        {/* Existing Tests Table */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: '22px',
            overflow: 'hidden',
            bgcolor: '#FFFFFF',
            border: `1px solid ${HAIRLINE}`,
            boxShadow: CARD_SHADOW
          }}
        >
          <Box
            sx={{
              px: { xs: 2.2, sm: 3 },
              py: 2,
              borderBottom: `1px solid ${HAIRLINE}`,
              bgcolor: '#FCFDFE',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1.5
            }}
          >
            <Typography sx={{ fontWeight: 800, fontSize: '0.98rem', color: INK }}>
              Published Assessments
              <Box
                component="span"
                sx={{
                  ml: 1,
                  fontFamily: FONT_MONO,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  px: 1,
                  py: 0.25,
                  borderRadius: '999px',
                  bgcolor: COBALT_SOFT,
                  color: COBALT
                }}
              >
                {filteredTests.length}
              </Box>
            </Typography>

            <Box display="flex" alignItems="center" gap={1.2} flexWrap="wrap">
              <TextField
                size="small"
                placeholder="Search tests..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchRoundedIcon sx={{ fontSize: 18, color: '#94A3B8' }} />
                      </InputAdornment>
                    )
                  }
                }}
                sx={{ minWidth: 210, ...inputSx }}
              />
              <Button
                onClick={fetchTests}
                startIcon={<RefreshRoundedIcon sx={{ fontSize: 17 }} />}
                sx={{
                  color: INK_SECONDARY,
                  bgcolor: '#F8FAFD',
                  border: `1px solid ${HAIRLINE}`,
                  borderRadius: '10px',
                  px: 1.8,
                  py: 0.72,
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  textTransform: 'none',
                  '&:hover': { bgcolor: COBALT_SOFT, color: COBALT, borderColor: '#C7DCFC' }
                }}
              >
                Refresh
              </Button>
            </Box>
          </Box>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 7 }}>
              <CircularProgress size={30} sx={{ color: COBALT }} />
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFD' }}>
                    {['Test Title', 'Subject', 'Duration', 'Questions', 'Enrolled', 'Created', 'Actions'].map((col, idx) => (
                      <TableCell
                        key={col}
                        align={idx === 6 ? 'right' : 'left'}
                        sx={{
                          fontFamily: FONT_MONO,
                          borderBottom: `1px solid ${HAIRLINE}`,
                          color: INK_MUTED,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          fontSize: '0.68rem',
                          letterSpacing: '0.09em',
                          py: 1.6,
                          pl: idx === 0 ? 3 : 2,
                          pr: idx === 6 ? 3 : 2
                        }}
                      >
                        {col}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredTests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 8, borderBottom: 'none' }}>
                        <Box
                          sx={{
                            width: 58,
                            height: 58,
                            borderRadius: '18px',
                            bgcolor: '#F3F6FB',
                            border: `1px solid ${HAIRLINE}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            mx: 'auto',
                            mb: 1.8
                          }}
                        >
                          <QuizOutlinedIcon sx={{ fontSize: 28, color: '#94A3B8' }} />
                        </Box>
                        <Typography sx={{ fontWeight: 700, fontSize: '0.96rem', color: INK }}>
                          {search ? 'No matching mock tests found' : 'No mock tests created yet'}
                        </Typography>
                        <Typography sx={{ fontSize: '0.82rem', color: INK_MUTED, mt: 0.4 }}>
                          {search ? 'Try another keyword.' : 'Click "Create Mock Test" to build your first assessment.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTests.map((test) => (
                      <TableRow
                        key={test._id}
                        sx={{
                          transition: 'background-color 0.14s ease',
                          '&:hover': { bgcolor: '#FAFBFD' },
                          '&:last-child td': { borderBottom: 'none' },
                          '& td': { borderColor: '#F1F5F9', color: INK_SECONDARY, py: 1.8 }
                        }}
                      >
                        <TableCell sx={{ fontWeight: 700, color: `${INK} !important`, pl: 3 }}>
                          {test.title}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={test.subject}
                            size="small"
                            sx={{
                              bgcolor: COBALT_SOFT,
                              color: COBALT,
                              fontWeight: 700,
                              fontSize: '0.72rem',
                              border: '1px solid #C7DCFC'
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Box display="inline-flex" alignItems="center" gap={0.5} sx={{ fontFamily: FONT_MONO, fontSize: '0.82rem', fontWeight: 700, color: INK }}>
                            <TimerOutlinedIcon sx={{ fontSize: 15, color: INK_MUTED }} />
                            {test.duration}m
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontFamily: FONT_MONO, fontSize: '0.82rem', fontWeight: 600 }}>
                          {test.questions ? test.questions.length : 0} Qs
                        </TableCell>
                        <TableCell sx={{ fontFamily: FONT_MONO, fontSize: '0.82rem' }}>
                          {test.enrolledStudents || 0}
                        </TableCell>
                        <TableCell sx={{ fontFamily: FONT_MONO, fontSize: '0.76rem', color: `${INK_MUTED} !important` }}>
                          {test.createdAt ? new Date(test.createdAt).toLocaleDateString('en-GB') : '—'}
                        </TableCell>
                        <TableCell align="right" sx={{ pr: 3, whiteSpace: 'nowrap' }}>
                          <IconButton
                            onClick={() => handleEdit(test)}
                            size="small"
                            title="Edit Test"
                            sx={{
                              color: COBALT,
                              bgcolor: COBALT_SOFT,
                              border: '1px solid #C7DCFC',
                              borderRadius: '9px',
                              mr: 0.8,
                              '&:hover': { bgcolor: '#DBEAFE' }
                            }}
                          >
                            <EditOutlinedIcon sx={{ fontSize: 17 }} />
                          </IconButton>
                          <IconButton
                            onClick={() => handleDelete(test._id)}
                            size="small"
                            title="Delete Test"
                            sx={{
                              color: ROSE,
                              bgcolor: ROSE_SOFT,
                              border: '1px solid #FECDD3',
                              borderRadius: '9px',
                              '&:hover': { bgcolor: '#FFE4E6' }
                            }}
                          >
                            <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>

        {/* Modal Dialog: Create / Edit Test */}
        <Dialog
          open={openModal}
          onClose={() => { resetForm(); setOpenModal(false); }}
          maxWidth="md"
          fullWidth
          slotProps={{
            backdrop: { sx: { backdropFilter: 'blur(6px)', backgroundColor: 'rgba(11, 18, 32, 0.28)' } }
          }}
          PaperProps={{
            sx: {
              bgcolor: '#FFFFFF',
              color: INK,
              border: `1px solid ${HAIRLINE}`,
              borderRadius: '24px',
              boxShadow: '0 28px 60px -20px rgba(11, 18, 32, 0.22)',
              overflow: 'hidden'
            }
          }}
        >
          <Box sx={{ height: 3, background: 'linear-gradient(90deg, #1D4ED8 0%, #3B82F6 60%, #10B981 100%)' }} />
          <DialogTitle sx={{ borderBottom: `1px solid ${HAIRLINE}`, px: 3, py: 2.2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box>
              <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: COBALT }}>
                {editId ? 'Modify Test Paper' : 'New Test Paper'}
              </Typography>
              <Typography sx={{ fontFamily: FONT_SERIF, fontSize: '1.85rem', lineHeight: 1.05, color: INK, mt: 0.2 }}>
                {editId ? 'Edit Assessment' : 'Create Assessment'}
              </Typography>
            </Box>
            <IconButton onClick={() => { resetForm(); setOpenModal(false); }} size="small" sx={{ color: INK_MUTED, bgcolor: '#F3F6FB', '&:hover': { color: INK } }}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </DialogTitle>

          <DialogContent sx={{ p: 3, bgcolor: '#FCFDFE' }}>
            <Grid container spacing={2} sx={{ mt: 0.2 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Test Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. CCC Mock Test Series 2026"
                  sx={inputSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Subject / Topic"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. LibreOffice & Fundamentals"
                  sx={inputSx}
                />
              </Grid>
              <Grid item xs={12} sm={2}>
                <TextField
                  fullWidth
                  type="number"
                  label="Mins"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  sx={inputSx}
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 3, borderColor: HAIRLINE }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
              <Typography sx={{ fontWeight: 800, fontSize: '0.96rem', color: INK }}>
                Questions &amp; Options
                <Box component="span" sx={{ ml: 1, fontFamily: FONT_MONO, fontSize: '0.72rem', px: 1, py: 0.2, borderRadius: '999px', bgcolor: COBALT_SOFT, color: COBALT }}>
                  {questions.length}
                </Box>
              </Typography>
              <Button
                size="small"
                variant="outlined"
                startIcon={<AddRoundedIcon />}
                onClick={handleAddQuestion}
                sx={{
                  color: COBALT,
                  borderColor: '#C7DCFC',
                  bgcolor: COBALT_SOFT,
                  fontWeight: 700,
                  textTransform: 'none',
                  borderRadius: '10px',
                  px: 1.8,
                  '&:hover': { bgcolor: '#DBEAFE', borderColor: '#93C5FD' }
                }}
              >
                Add Question
              </Button>
            </Box>

            {questions.map((qItem, qIdx) => (
              <Paper
                key={qIdx}
                elevation={0}
                sx={{
                  p: 2.5,
                  mb: 2,
                  bgcolor: '#FFFFFF',
                  borderRadius: '18px',
                  border: `1px solid ${HAIRLINE}`,
                  boxShadow: '0 2px 10px -6px rgba(11, 18, 32, 0.08)'
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.6 }}>
                  <Box display="flex" alignItems="center" gap={1.2}>
                    <Box
                      sx={{
                        fontFamily: FONT_MONO,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        px: 1.1,
                        py: 0.35,
                        borderRadius: '8px',
                        bgcolor: '#F3F6FB',
                        color: INK,
                        border: `1px solid ${HAIRLINE}`
                      }}
                    >
                      Q{String(qIdx + 1).padStart(2, '0')}
                    </Box>
                    <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: INK_SECONDARY }}>
                      Question Prompt
                    </Typography>
                  </Box>
                  {questions.length > 1 && (
                    <IconButton
                      size="small"
                      onClick={() => handleRemoveQuestion(qIdx)}
                      sx={{ color: ROSE, bgcolor: ROSE_SOFT, borderRadius: '8px', '&:hover': { bgcolor: '#FFE4E6' } }}
                    >
                      <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                    </IconButton>
                  )}
                </Box>

                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  placeholder={`Write question ${qIdx + 1} here...`}
                  value={qItem.q}
                  onChange={(e) => handleQuestionChange(qIdx, e.target.value)}
                  sx={{ mb: 2.2, ...inputSx }}
                />

                <Typography sx={{ fontSize: '0.74rem', fontWeight: 700, color: INK_MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.1 }}>
                  Options &mdash; select the correct answer
                </Typography>

                <RadioGroup
                  value={qItem.correctAnswer}
                  onChange={(e) => handleCorrectAnswerChange(qIdx, Number(e.target.value))}
                >
                  <Grid container spacing={1.4}>
                    {qItem.options.map((opt, optIdx) => {
                      const isCorrect = qItem.correctAnswer === optIdx;
                      return (
                        <Grid item xs={12} sm={6} key={optIdx}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 0.8,
                              px: 1,
                              py: 0.4,
                              borderRadius: '12px',
                              bgcolor: isCorrect ? EMERALD_SOFT : '#F8FAFD',
                              border: isCorrect ? '1.5px solid #10B981' : `1px solid ${HAIRLINE}`,
                              transition: 'all 0.16s ease'
                            }}
                          >
                            <Radio
                              size="small"
                              value={optIdx}
                              sx={{ p: 0.6, color: '#94A3B8', '&.Mui-checked': { color: EMERALD } }}
                            />
                            <Box
                              sx={{
                                width: 24,
                                height: 24,
                                borderRadius: '7px',
                                fontFamily: FONT_MONO,
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                bgcolor: isCorrect ? EMERALD : '#FFFFFF',
                                color: isCorrect ? '#FFFFFF' : INK_SECONDARY,
                                border: isCorrect ? 'none' : `1px solid ${HAIRLINE}`
                              }}
                            >
                              {OPTION_LETTERS[optIdx]}
                            </Box>
                            <TextField
                              fullWidth
                              size="small"
                              variant="standard"
                              placeholder={`Option ${OPTION_LETTERS[optIdx]}`}
                              value={opt}
                              onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                              slotProps={{ input: { disableUnderline: true } }}
                              sx={{
                                px: 0.6,
                                '& .MuiInputBase-input': {
                                  fontFamily: FONT_SANS,
                                  fontSize: '0.86rem',
                                  fontWeight: isCorrect ? 700 : 500,
                                  color: isCorrect ? '#065F46' : INK
                                }
                              }}
                            />
                            {isCorrect && <CheckCircleRoundedIcon sx={{ fontSize: 17, color: EMERALD, mr: 0.4 }} />}
                          </Box>
                        </Grid>
                      );
                    })}
                  </Grid>
                </RadioGroup>
              </Paper>
            ))}
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2, borderTop: `1px solid ${HAIRLINE}`, bgcolor: '#FFFFFF', justifyContent: 'space-between' }}>
            <Button
              onClick={() => { resetForm(); setOpenModal(false); }}
              sx={{ color: INK_SECONDARY, fontWeight: 700, textTransform: 'none', borderRadius: '11px', px: 2.2 }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              sx={{
                background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
                color: '#FFFFFF',
                fontWeight: 700,
                px: 3.2,
                py: 1.1,
                textTransform: 'none',
                borderRadius: '12px',
                boxShadow: '0 10px 22px -10px rgba(29, 78, 216, 0.55)',
                '&:hover': { background: 'linear-gradient(135deg, #0B2154 0%, #1E40AF 100%)' }
              }}
            >
              {editId ? 'Update & Save Test' : 'Save & Publish Test'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default TestManagement;
