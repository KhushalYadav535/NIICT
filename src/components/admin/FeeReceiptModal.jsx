/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  Chip,
  Tooltip,
  Autocomplete,
  TextField,
  ToggleButtonGroup,
  ToggleButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda';
import VerticalAlignTopIcon from '@mui/icons-material/VerticalAlignTop';
import VerticalAlignBottomIcon from '@mui/icons-material/VerticalAlignBottom';
import ContentCutIcon from '@mui/icons-material/ContentCut';
import {
  generateMultiFeeReceiptsHtml,
  openMultiFeeReceiptsPrintWindow,
  downloadMultiFeeReceiptsPdf,
  buildWhatsAppSummaryText,
  formatINR
} from '../../utils/feeReceiptGenerator';

const PENDING_HALF_STORAGE_KEY = 'niict_half_a4_pending_top';

const readPendingTopReceipt = () => {
  try {
    const raw = localStorage.getItem(PENDING_HALF_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const FeeReceiptModal = ({
  open,
  onClose,
  receipt,
  studentFee,
  allReceipts = [],
  allStudents = [],
  initialPairedReceipt = null
}) => {
  const [copied, setCopied] = useState(false);
  const [pairedReceipt, setPairedReceipt] = useState(null);
  const [placement, setPlacement] = useState('top'); // 'top' | 'bottom' | 'a5' | 'pair'
  const [pendingTopInfo, setPendingTopInfo] = useState(null);

  useEffect(() => {
    if (open) {
      if (initialPairedReceipt) {
        setPairedReceipt(initialPairedReceipt);
        setPlacement('pair');
      } else {
        setPairedReceipt(null);
        setPlacement('top');
      }
      setPendingTopInfo(readPendingTopReceipt());
      setCopied(false);
    }
  }, [open, receipt?._id, initialPairedReceipt]);

  const pairOptions = useMemo(() => {
    if (!receipt || !Array.isArray(allReceipts)) return [];
    return allReceipts.filter(
      (r) => r && String(r._id) !== String(receipt._id) && r.status === 'active'
    );
  }, [allReceipts, receipt]);

  const pairedStudentFee = useMemo(() => {
    if (!pairedReceipt) return null;
    return allStudents.find((s) => String(s._id) === String(pairedReceipt.studentFeeId)) || null;
  }, [pairedReceipt, allStudents]);

  if (!receipt) return null;

  const isCancelled = receipt.status === 'cancelled';
  const effectivePaired = placement === 'pair' && pairedReceipt ? pairedReceipt : null;
  const entries = effectivePaired
    ? [
        { receipt, studentFee },
        { receipt: effectivePaired, studentFee: pairedStudentFee }
      ]
    : [{ receipt, studentFee }];

  const printOptions = effectivePaired ? {} : { placement: placement === 'pair' ? 'top' : placement };
  const htmlContent = generateMultiFeeReceiptsHtml(entries, printOptions);
  const isTwoOnOne = Boolean(effectivePaired);

  const trackHalfSheetUsage = () => {
    try {
      if (effectivePaired) {
        return;
      }
      if (placement === 'top') {
        const info = {
          receiptId: receipt._id,
          receiptNumber: receipt.receiptNumber,
          studentName: receipt.studentName,
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        };
        localStorage.setItem(PENDING_HALF_STORAGE_KEY, JSON.stringify(info));
        setPendingTopInfo(info);
      } else if (placement === 'bottom') {
        localStorage.removeItem(PENDING_HALF_STORAGE_KEY);
        setPendingTopInfo(null);
      }
    } catch {
      // ignore storage errors
    }
  };

  const handlePrint = () => {
    trackHalfSheetUsage();
    openMultiFeeReceiptsPrintWindow(entries, printOptions);
  };

  const handleDownloadPdf = () => {
    trackHalfSheetUsage();
    downloadMultiFeeReceiptsPdf(entries, printOptions);
  };

  const handleDismissPendingHalf = () => {
    try {
      localStorage.removeItem(PENDING_HALF_STORAGE_KEY);
    } catch {
      // ignore
    }
    setPendingTopInfo(null);
  };

  const handleCopySummary = async () => {
    try {
      const text = buildWhatsAppSummaryText(receipt);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const handleOpenWhatsApp = () => {
    const rawPhone = (receipt.phone || studentFee?.phone || '').replace(/\D/g, '');
    const phone10 = rawPhone.slice(-10);
    const msg = encodeURIComponent(buildWhatsAppSummaryText(receipt));
    const url = phone10.length === 10
      ? `https://wa.me/91${phone10}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getStatusLabel = () => {
    if (isTwoOnOne) return '2 Receipts on 1 A4 Sheet (Ready)';
    if (placement === 'bottom') return 'Bottom Half A4 (Top Blank)';
    if (placement === 'a5') return 'Cut Half Paper (A5 210x148mm)';
    return 'Top Half A4 (Bottom Blank for Next Student)';
  };

  const getPrintBtnText = () => {
    if (isTwoOnOne) return 'Print 2-on-1 A4';
    if (placement === 'bottom') return 'Print Bottom Half (A4)';
    if (placement === 'a5') return 'Print Cut Half (A5)';
    return 'Print Top Half (A4)';
  };

  const showPendingReminder =
    pendingTopInfo &&
    String(pendingTopInfo.receiptId) !== String(receipt._id) &&
    placement !== 'bottom' &&
    !isTwoOnOne;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      scroll="paper"
      PaperProps={{
        sx: {
          borderRadius: '20px',
          background: '#0F172A',
          boxShadow: '0 25px 60px -15px rgba(0,0,0,0.6)',
          overflow: 'hidden',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2.2,
          background: '#1E293B',
          borderBottom: '1px solid #334155',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 1.5,
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.5}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '12px',
              background: isCancelled
                ? 'linear-gradient(135deg, #DC2626, #991B1B)'
                : 'linear-gradient(135deg, #059669, #047857)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff'
            }}
          >
            <ReceiptLongIcon sx={{ fontSize: 24 }} />
          </Box>
          <Box>
            <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
              <Typography variant="h6" fontWeight={800} color="#FFFFFF">
                Fee Receipt &bull; {receipt.receiptNumber}
              </Typography>
              <Chip
                icon={isCancelled ? <CancelIcon sx={{ fontSize: 14 }} /> : <CheckCircleIcon sx={{ fontSize: 14 }} />}
                label={isCancelled ? 'CANCELLED' : `PAID ${formatINR(receipt.totalAmount)}`}
                size="small"
                sx={{
                  backgroundColor: isCancelled ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)',
                  color: isCancelled ? '#FCA5A5' : '#34D399',
                  border: `1px solid ${isCancelled ? '#EF4444' : '#10B981'}`,
                  fontWeight: 800,
                  fontSize: '0.72rem'
                }}
              />
            </Box>
            <Typography variant="caption" color="#94A3B8">
              Student: <strong style={{ color: '#F1F5F9' }}>{receipt.studentName}</strong> ({receipt.rollNumber}) &bull; {receipt.courseName}
            </Typography>
          </Box>
        </Box>

        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
          <Tooltip title="Copy formatted receipt summary">
            <Button
              variant="outlined"
              size="small"
              startIcon={<ContentCopyIcon sx={{ fontSize: 15 }} />}
              onClick={handleCopySummary}
              sx={{
                borderColor: '#475569',
                color: copied ? '#34D399' : '#CBD5E1',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '10px'
              }}
            >
              {copied ? 'Copied!' : 'Copy Text'}
            </Button>
          </Tooltip>

          <Button
            variant="outlined"
            size="small"
            startIcon={<WhatsAppIcon sx={{ fontSize: 16 }} />}
            onClick={handleOpenWhatsApp}
            sx={{
              borderColor: '#10B981',
              color: '#34D399',
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '10px',
              '&:hover': { backgroundColor: 'rgba(16,185,129,0.1)' }
            }}
          >
            WhatsApp
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<DownloadIcon />}
            onClick={handleDownloadPdf}
            sx={{
              borderColor: '#60A5FA',
              color: '#93C5FD',
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: '10px',
              '&:hover': { backgroundColor: 'rgba(37,99,235,0.15)' }
            }}
          >
            {isTwoOnOne ? 'Download 2-on-1 PDF' : 'Download PDF'}
          </Button>

          <Button
            variant="contained"
            size="small"
            startIcon={<PrintIcon />}
            onClick={handlePrint}
            sx={{
              background: isTwoOnOne
                ? 'linear-gradient(135deg, #059669, #047857)'
                : placement === 'bottom'
                  ? 'linear-gradient(135deg, #7C3AED, #6D28D9)'
                  : 'linear-gradient(135deg, #2563EB, #1D4ED8)',
              color: '#fff',
              fontWeight: 700,
              textTransform: 'none',
              borderRadius: '10px',
              px: 2
            }}
          >
            {getPrintBtnText()}
          </Button>

          <IconButton
            onClick={onClose}
            sx={{ color: '#94A3B8', '&:hover': { color: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.1)' } }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      {/* Half-A4 Print Position & 2-per-A4 Toolbar */}
      <Box
        sx={{
          px: 2.5,
          py: 1.25,
          backgroundColor: '#162032',
          borderBottom: '1px solid #334155',
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
          flexShrink: 0
        }}
      >
        <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1.5}>
          <Box display="flex" alignItems="center" gap={1.2} flexWrap="wrap">
            <Typography variant="caption" fontWeight={800} color="#94A3B8" sx={{ textTransform: 'uppercase', letterSpacing: 0.4 }}>
              Paper Position:
            </Typography>

            <ToggleButtonGroup
              size="small"
              exclusive
              value={placement}
              onChange={(e, val) => {
                if (val) setPlacement(val);
              }}
              sx={{
                backgroundColor: '#0F172A',
                borderRadius: '10px',
                border: '1px solid #334155',
                '& .MuiToggleButton-root': {
                  color: '#CBD5E1',
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.76rem',
                  px: 1.3,
                  py: 0.6,
                  border: 'none',
                  '&.Mui-selected': {
                    backgroundColor: '#2563EB',
                    color: '#FFFFFF',
                    '&:hover': { backgroundColor: '#1D4ED8' }
                  }
                }
              }}
            >
              <ToggleButton value="top">
                <VerticalAlignTopIcon sx={{ fontSize: 15, mr: 0.5 }} />
                Top Half (ऊपरी 1/2)
              </ToggleButton>
              <ToggleButton value="bottom">
                <VerticalAlignBottomIcon sx={{ fontSize: 15, mr: 0.5 }} />
                Bottom Half (निचला 1/2)
              </ToggleButton>
              <ToggleButton value="a5">
                <ContentCutIcon sx={{ fontSize: 15, mr: 0.5 }} />
                Cut Paper (A5)
              </ToggleButton>
              <ToggleButton value="pair">
                <ViewAgendaIcon sx={{ fontSize: 15, mr: 0.5 }} />
                Pair 2 (1 A4)
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <Chip
            size="small"
            label={getStatusLabel()}
            sx={{
              fontWeight: 700,
              fontSize: '0.72rem',
              backgroundColor: isTwoOnOne
                ? 'rgba(16,185,129,0.18)'
                : placement === 'bottom'
                  ? 'rgba(124,58,237,0.22)'
                  : 'rgba(59,130,246,0.16)',
              color: isTwoOnOne ? '#34D399' : placement === 'bottom' ? '#C4B5FD' : '#93C5FD',
              border: `1px solid ${isTwoOnOne ? '#10B981' : placement === 'bottom' ? '#8B5CF6' : '#3B82F6'}`
            }}
          />
        </Box>

        {placement === 'pair' && (
          <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
            <Typography variant="caption" fontWeight={700} color="#CBD5E1">
              2nd Student for Bottom Half:
            </Typography>
            <Autocomplete
              size="small"
              options={pairOptions}
              value={pairedReceipt}
              onChange={(e, newVal) => setPairedReceipt(newVal)}
              getOptionLabel={(opt) =>
                `${opt.receiptNumber} — ${opt.studentName} (${opt.rollNumber}) • ${formatINR(opt.totalAmount)}`
              }
              isOptionEqualToValue={(opt, val) => String(opt._id) === String(val?._id)}
              sx={{
                minWidth: { xs: '100%', sm: 380 },
                '& .MuiOutlinedInput-root': {
                  backgroundColor: '#0F172A',
                  color: '#F8FAFC',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  '& fieldset': { borderColor: '#334155' },
                  '&:hover fieldset': { borderColor: '#60A5FA' },
                  '&.Mui-focused fieldset': { borderColor: '#3B82F6' }
                },
                '& .MuiSvgIcon-root': { color: '#94A3B8' }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder={
                    pairOptions.length > 0
                      ? 'Select 2nd student receipt for Bottom Half...'
                      : 'No other active receipts available to pair'
                  }
                />
              )}
            />
            {pairedReceipt && (
              <Button
                size="small"
                onClick={() => setPairedReceipt(null)}
                sx={{ color: '#FCA5A5', textTransform: 'none', fontWeight: 700, fontSize: '0.78rem' }}
              >
                Clear 2nd
              </Button>
            )}
          </Box>
        )}

        {showPendingReminder && (
          <Box
            sx={{
              px: 1.5,
              py: 0.75,
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1
            }}
          >
            <Typography variant="caption" color="#FDE68A" fontWeight={600}>
              पिछली रसीद <strong>{pendingTopInfo.studentName}</strong> ({pendingTopInfo.receiptNumber}) Top Half में प्रिंट हुई थी — अगर वही आधा खाली A4 पेपर प्रिंटर में लगा रहे हैं तो <strong>Bottom Half (निचला 1/2)</strong> चुनें।
            </Typography>
            <Box display="flex" gap={1} alignItems="center">
              <Button
                size="small"
                variant="contained"
                onClick={() => setPlacement('bottom')}
                sx={{
                  backgroundColor: '#7C3AED',
                  color: '#fff',
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  py: 0.3,
                  borderRadius: '6px'
                }}
              >
                Use Bottom Half (निचला 1/2)
              </Button>
              <IconButton size="small" onClick={handleDismissPendingHalf} sx={{ color: '#FDE68A', p: 0.25 }}>
                <CloseIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Box>
          </Box>
        )}
      </Box>

      <DialogContent
        sx={{
          p: 0,
          backgroundColor: '#334155',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          overflowY: 'auto'
        }}
      >
        <Box
          sx={{
            width: '100%',
            height: placement === 'a5' && !isTwoOnOne ? '610px' : '1180px',
            display: 'flex',
            justifyContent: 'center',
            p: { xs: 1, md: 2.5 }
          }}
        >
          <iframe
            srcDoc={htmlContent}
            title="Fee Receipt Preview"
            style={{
              width: '100%',
              maxWidth: '860px',
              height: '100%',
              border: 'none',
              borderRadius: '8px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
              backgroundColor: '#FFFFFF'
            }}
          />
        </Box>
      </DialogContent>

      <DialogActions
        sx={{
          p: 2,
          background: '#1E293B',
          borderTop: '1px solid #334155',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <Typography variant="caption" color="#94A3B8">
          Half-A4 Compact Receipt &bull; Mode: <strong style={{ color: '#E2E8F0' }}>{receipt.paymentMode}</strong>
          {receipt.transactionRef ? ` (${receipt.transactionRef})` : ''}
          {effectivePaired ? ` + Paired: ${effectivePaired.receiptNumber} (${effectivePaired.studentName})` : ''}
        </Typography>
        <Button onClick={onClose} sx={{ color: '#CBD5E1', textTransform: 'none', fontWeight: 600 }}>
          Close Preview
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FeeReceiptModal;
