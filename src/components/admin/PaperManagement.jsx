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
  CircularProgress,
  Link,
  Chip,
  InputAdornment
} from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';

const FONT_SANS = '"Plus Jakarta Sans", "Poppins", system-ui, sans-serif';
const FONT_SERIF = '"Instrument Serif", Georgia, serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

const SURFACE_BG = '#F7F8FC';
const INK = '#0B1220';
const INK_SECONDARY = '#475569';
const INK_MUTED = '#7A869A';
const HAIRLINE = '#E4E9F2';
const VIOLET = '#6D28D9';
const VIOLET_SOFT = '#F5F3FF';
const COBALT = '#1D4ED8';
const COBALT_SOFT = '#EFF5FF';
const ROSE = '#E11D48';
const ROSE_SOFT = '#FFF1F2';
const EMERALD = '#059669';
const EMERALD_SOFT = '#ECFDF5';
const CARD_SHADOW =
  '0 1px 2px rgba(11, 18, 32, 0.03), 0 12px 30px -16px rgba(11, 18, 32, 0.09)';

const PaperManagement = () => {
  const [papers, setPapers] = useState([]);
  const [search, setSearch] = useState('');
  const [formData, setFormData] = useState({ title: '', type: 'PDF' });
  const [file, setFile] = useState(null);
  const [existingFileUrl, setExistingFileUrl] = useState('');
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const fetchPapers = useCallback(async () => {
    setFetching(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/papers`);
      const data = await response.json();
      setPapers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching papers:', error);
    } finally {
      setFetching(false);
    }
  }, [API_BASE_URL]);

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleEdit = (item) => {
    setEditId(item._id);
    setFormData({
      title: item.title || '',
      type: item.type || 'PDF'
    });
    setExistingFileUrl(item.fileUrl || '');
    setFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditId(null);
    setExistingFileUrl('');
    setFormData({ title: '', type: 'PDF' });
    setFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file && !existingFileUrl) {
      alert('Please select a file to upload');
      return;
    }
    setLoading(true);
    try {
      let fileUrl = existingFileUrl;
      if (file) {
        const fileData = new FormData();
        fileData.append('media', file);
        const uploadRes = await fetch(`${API_BASE_URL}/api/upload-media`, {
          method: 'POST',
          body: fileData
        });
        const uploadData = await uploadRes.json();
        fileUrl = uploadData.secure_url || uploadData.fileUrl || uploadData.url;
      }

      const payload = { ...formData, fileUrl };
      const url = editId ? `${API_BASE_URL}/api/papers/${editId}` : `${API_BASE_URL}/api/papers`;
      const method = editId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        handleCancel();
        fetchPapers();
      } else {
        const err = await response.json();
        alert(err.message || 'Failed to save paper');
      }
    } catch (error) {
      console.error('Error saving paper:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this paper?')) {
      try {
        await fetch(`${API_BASE_URL}/api/papers/${id}`, { method: 'DELETE' });
        fetchPapers();
      } catch (error) {
        console.error('Error deleting paper:', error);
      }
    }
  };

  const filteredPapers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return papers;
    return papers.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.type || '').toLowerCase().includes(q)
    );
  }, [papers, search]);

  const pdfCount = useMemo(
    () => papers.filter((p) => String(p.type || '').toUpperCase().includes('PDF')).length,
    [papers]
  );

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
        boxShadow: '0 0 0 4px rgba(109, 40, 217, 0.09)',
        '& fieldset': { borderColor: VIOLET, borderWidth: '1.75px' }
      }
    },
    '& label.Mui-focused': { color: VIOLET, fontWeight: 700 }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        fontFamily: FONT_SANS,
        backgroundColor: SURFACE_BG,
        backgroundImage:
          'radial-gradient(880px 460px at 8% -6%, rgba(109, 40, 217, 0.065), transparent 62%), radial-gradient(760px 420px at 94% 0%, rgba(29, 78, 216, 0.055), transparent 58%)',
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
          <Box display="flex" alignItems="center" gap={2}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: '16px',
                bgcolor: '#FFFFFF',
                border: `1px solid ${HAIRLINE}`,
                boxShadow: CARD_SHADOW,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <DescriptionOutlinedIcon sx={{ fontSize: 26, color: VIOLET }} />
            </Box>
            <Box>
              <Typography sx={{ fontFamily: FONT_MONO, fontSize: '0.67rem', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: VIOLET }}>
                Question Archive
              </Typography>
              <Typography sx={{ fontFamily: FONT_SERIF, fontSize: { xs: '2rem', sm: '2.45rem' }, lineHeight: 1.02, color: INK, mt: 0.15 }}>
                Exam Papers Library
              </Typography>
              <Typography sx={{ fontSize: '0.84rem', color: INK_MUTED, mt: 0.4 }}>
                Upload past question papers, sample practice tests, and reference documents.
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Minimal KPI Strip */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(3, minmax(0, 1fr))' },
            gap: 1.8,
            mb: 3
          }}
        >
          {[
            { label: 'Total Papers', val: papers.length, accent: INK, bg: '#FFFFFF' },
            { label: 'PDF Documents', val: pdfCount, accent: VIOLET, bg: '#FFFFFF' },
            { label: 'Other Formats', val: Math.max(0, papers.length - pdfCount), accent: COBALT, bg: '#FFFFFF' }
          ].map((k) => (
            <Paper
              key={k.label}
              elevation={0}
              sx={{
                px: { xs: 1.8, sm: 2.5 },
                py: 2,
                borderRadius: '18px',
                bgcolor: k.bg,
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

        {/* Upload / Edit Form Card */}
        <Paper
          elevation={0}
          sx={{
            mb: 3.5,
            borderRadius: '22px',
            bgcolor: '#FFFFFF',
            border: `1px solid ${HAIRLINE}`,
            boxShadow: CARD_SHADOW,
            overflow: 'hidden'
          }}
        >
          <Box sx={{ height: 3, background: 'linear-gradient(90deg, #6D28D9 0%, #2563EB 65%, #F59E0B 100%)' }} />
          <Box sx={{ p: { xs: 2.4, sm: 3.4 } }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2.4}>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: '1.02rem', color: INK }}>
                  {editId ? 'Edit Question Paper Details' : 'Publish New Question Paper'}
                </Typography>
                <Typography sx={{ fontSize: '0.78rem', color: INK_MUTED, mt: 0.2 }}>
                  Attach a clean PDF or Word file so students can view and download instantly.
                </Typography>
              </Box>
              {editId && (
                <Chip
                  size="small"
                  label="Editing Mode"
                  sx={{ fontWeight: 700, fontSize: '0.72rem', bgcolor: VIOLET_SOFT, color: VIOLET, border: '1px solid #DDD6FE' }}
                />
              )}
            </Box>

            <form onSubmit={handleSubmit}>
              <Grid container spacing={2.2} alignItems="stretch">
                <Grid item xs={12} md={6}>
                  <TextField
                    sx={inputSx}
                    fullWidth
                    label="Paper Title (e.g. CCC 2026 Model Paper)"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                  />
                </Grid>
                <Grid item xs={12} md={2}>
                  <TextField
                    sx={inputSx}
                    fullWidth
                    label="Format"
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    required
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Button
                    variant="outlined"
                    component="label"
                    fullWidth
                    startIcon={file || existingFileUrl ? <CheckCircleRoundedIcon sx={{ color: EMERALD }} /> : <UploadFileRoundedIcon sx={{ color: VIOLET }} />}
                    sx={{
                      height: '100%',
                      minHeight: 54,
                      px: 2,
                      borderRadius: '12px',
                      borderStyle: 'dashed',
                      borderWidth: '1.5px',
                      borderColor: file || existingFileUrl ? '#6EE7B7' : '#CBD5E1',
                      color: file || existingFileUrl ? '#065F46' : INK_SECONDARY,
                      backgroundColor: file || existingFileUrl ? EMERALD_SOFT : '#F8FAFD',
                      textTransform: 'none',
                      fontFamily: FONT_SANS,
                      fontWeight: 600,
                      fontSize: '0.84rem',
                      overflow: 'hidden',
                      '&:hover': {
                        borderColor: VIOLET,
                        backgroundColor: VIOLET_SOFT,
                        color: VIOLET
                      }
                    }}
                  >
                    <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {file ? file.name : (existingFileUrl ? 'Document attached (Click to replace)' : 'Select Document (.pdf, .doc)')}
                    </Box>
                    <input type="file" hidden accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                  </Button>
                </Grid>

                <Grid item xs={12}>
                  <Box display="flex" justifyContent="flex-end" gap={1.4} mt={0.5} flexWrap="wrap">
                    {editId && (
                      <Button
                        variant="outlined"
                        onClick={handleCancel}
                        sx={{
                          borderColor: HAIRLINE,
                          color: INK_SECONDARY,
                          px: 3,
                          py: 1.1,
                          textTransform: 'none',
                          fontWeight: 700,
                          borderRadius: '12px',
                          '&:hover': { borderColor: '#FECDD3', color: ROSE, backgroundColor: ROSE_SOFT }
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={loading}
                      startIcon={loading ? <CircularProgress size={17} sx={{ color: '#fff' }} /> : <UploadFileRoundedIcon />}
                      sx={{
                        background: 'linear-gradient(135deg, #6D28D9 0%, #4F46E5 100%)',
                        color: '#FFFFFF',
                        px: 3.4,
                        py: 1.15,
                        textTransform: 'none',
                        fontFamily: FONT_SANS,
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        borderRadius: '12px',
                        boxShadow: '0 10px 22px -10px rgba(109, 40, 217, 0.55)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #5B21B6 0%, #4338CA 100%)',
                          transform: 'translateY(-1px)'
                        }
                      }}
                    >
                      {loading ? 'Uploading...' : (editId ? 'Update Paper' : 'Upload & Publish Paper')}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </form>
          </Box>
        </Paper>

        {/* Papers Directory Card */}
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
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: '0.98rem', color: INK }}>
                Available Question Papers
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
                    bgcolor: VIOLET_SOFT,
                    color: VIOLET
                  }}
                >
                  {filteredPapers.length}
                </Box>
              </Typography>
            </Box>

            <TextField
              size="small"
              placeholder="Search papers..."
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
              sx={{ minWidth: 230, ...inputSx }}
            />
          </Box>

          {fetching ? (
            <Box py={7} textAlign="center">
              <CircularProgress size={30} sx={{ color: VIOLET }} />
            </Box>
          ) : filteredPapers.length === 0 ? (
            <Box textAlign="center" py={8} px={3}>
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
                <FolderOpenOutlinedIcon sx={{ fontSize: 28, color: '#94A3B8' }} />
              </Box>
              <Typography sx={{ fontWeight: 700, fontSize: '0.98rem', color: INK }}>
                {search ? 'No matching papers found' : 'No question papers uploaded yet'}
              </Typography>
              <Typography sx={{ fontSize: '0.82rem', color: INK_MUTED, mt: 0.4 }}>
                {search ? 'Try clearing your search filter.' : 'Use the form above to upload your first exam paper.'}
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F8FAFD' }}>
                    <TableCell sx={{ fontFamily: FONT_MONO, color: INK_MUTED, fontWeight: 700, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.09em', borderBottom: `1px solid ${HAIRLINE}`, py: 1.6, pl: 3 }}>
                      Paper Title
                    </TableCell>
                    <TableCell sx={{ fontFamily: FONT_MONO, color: INK_MUTED, fontWeight: 700, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.09em', borderBottom: `1px solid ${HAIRLINE}`, py: 1.6 }}>
                      Format
                    </TableCell>
                    <TableCell sx={{ fontFamily: FONT_MONO, color: INK_MUTED, fontWeight: 700, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.09em', borderBottom: `1px solid ${HAIRLINE}`, py: 1.6 }}>
                      Document
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: FONT_MONO, color: INK_MUTED, fontWeight: 700, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.09em', borderBottom: `1px solid ${HAIRLINE}`, py: 1.6, pr: 3 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredPapers.map((item) => (
                    <TableRow
                      key={item._id}
                      sx={{
                        transition: 'background-color 0.14s ease',
                        '&:hover': { bgcolor: '#FAFBFD' },
                        '&:last-child td': { borderBottom: 'none' }
                      }}
                    >
                      <TableCell sx={{ borderBottom: `1px solid #F1F5F9`, py: 1.8, pl: 3 }}>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: '10px',
                              bgcolor: VIOLET_SOFT,
                              border: '1px solid #EDE9FE',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            <PictureAsPdfOutlinedIcon sx={{ fontSize: 19, color: VIOLET }} />
                          </Box>
                          <Typography sx={{ color: INK, fontWeight: 700, fontSize: '0.9rem' }}>
                            {item.title}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid #F1F5F9` }}>
                        <Chip
                          size="small"
                          label={item.type || 'PDF'}
                          sx={{
                            fontFamily: FONT_MONO,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            bgcolor: VIOLET_SOFT,
                            color: VIOLET,
                            border: '1px solid #DDD6FE'
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid #F1F5F9` }}>
                        <Link
                          href={item.fileUrl}
                          target="_blank"
                          rel="noopener"
                          sx={{
                            color: COBALT,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.6,
                            textDecoration: 'none',
                            px: 1.5,
                            py: 0.55,
                            borderRadius: '9px',
                            bgcolor: COBALT_SOFT,
                            border: '1px solid #C7DCFC',
                            fontSize: '0.78rem',
                            transition: 'all 0.15s ease',
                            '&:hover': { bgcolor: '#DBEAFE', borderColor: '#93C5FD' }
                          }}
                        >
                          View Paper
                          <OpenInNewRoundedIcon sx={{ fontSize: 14 }} />
                        </Link>
                      </TableCell>
                      <TableCell align="right" sx={{ borderBottom: `1px solid #F1F5F9`, pr: 3, whiteSpace: 'nowrap' }}>
                        <IconButton
                          onClick={() => handleEdit(item)}
                          size="small"
                          title="Edit Paper"
                          sx={{
                            color: VIOLET,
                            bgcolor: VIOLET_SOFT,
                            border: '1px solid #DDD6FE',
                            borderRadius: '9px',
                            mr: 0.8,
                            '&:hover': { bgcolor: '#EDE9FE' }
                          }}
                        >
                          <EditOutlinedIcon sx={{ fontSize: 17 }} />
                        </IconButton>
                        <IconButton
                          onClick={() => handleDelete(item._id)}
                          size="small"
                          title="Delete Paper"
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
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Container>
    </Box>
  );
};

export default PaperManagement;
