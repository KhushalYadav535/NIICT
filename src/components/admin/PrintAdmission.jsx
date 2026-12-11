import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Box, Button, Typography, CircularProgress } from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import {
  generateAdmissionFormHtml,
  openAdmissionFormPrintWindow
} from '../../utils/admissionFormGenerator';

const PrintAdmission = () => {
  const [admission, setAdmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const { id } = useParams();
  const navigate = useNavigate();
  const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.MODE === 'production' ? 'https://niictbackend.onrender.com' : 'http://localhost:5000');

  useEffect(() => {
    let active = true;
    const fetchAdmission = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/api/admissions/${id}`);
        const data = await response.json();
        if (active) setAdmission(data);
      } catch (error) {
        console.error('Error fetching admission:', error);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchAdmission();
    return () => {
      active = false;
    };
  }, [id, API_BASE_URL]);

  if (loading) {
    return (
      <Box minHeight="70vh" display="flex" alignItems="center" justifyContent="center" gap={2}>
        <CircularProgress size={26} />
        <Typography fontWeight={600} color="#475569">Loading Official Admission Form...</Typography>
      </Box>
    );
  }

  if (!admission) {
    return (
      <Box minHeight="60vh" display="flex" flexDirection="column" alignItems="center" justifyContent="center" gap={2}>
        <Typography variant="h6" fontWeight={700}>Admission record not found</Typography>
        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate('/admin/dashboard')}>
          Back to Dashboard
        </Button>
      </Box>
    );
  }

  const htmlContent = generateAdmissionFormHtml(admission);

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#334155', py: 3 }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            mb: 2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5
          }}
        >
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(-1)}
            sx={{ color: '#FFFFFF', borderColor: '#64748B', textTransform: 'none', fontWeight: 700 }}
          >
            Back
          </Button>

          <Box display="flex" gap={1.5} flexWrap="wrap">
            <Button
              variant="outlined"
              startIcon={<DescriptionOutlinedIcon />}
              onClick={() => openAdmissionFormPrintWindow({}, { blank: true })}
              sx={{ color: '#E2E8F0', borderColor: '#64748B', textTransform: 'none', fontWeight: 700 }}
            >
              Print Blank Form
            </Button>
            <Button
              variant="contained"
              startIcon={<PrintIcon />}
              onClick={() => openAdmissionFormPrintWindow(admission)}
              sx={{ backgroundColor: '#2563EB', textTransform: 'none', fontWeight: 700, borderRadius: '10px', px: 2.5 }}
            >
              Print Official Admission Form (A4)
            </Button>
          </Box>
        </Box>

        <Box sx={{ height: '1150px', display: 'flex', justifyContent: 'center' }}>
          <iframe
            srcDoc={htmlContent}
            title="NIICT Official Admission Form"
            style={{
              width: '100%',
              maxWidth: '860px',
              height: '100%',
              border: 'none',
              borderRadius: '10px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
              backgroundColor: '#FFFFFF'
            }}
          />
        </Box>
      </Container>
    </Box>
  );
};

export default PrintAdmission;
