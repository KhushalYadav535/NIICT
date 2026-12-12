/* eslint-disable react/prop-types */
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  Divider
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PaymentsIcon from '@mui/icons-material/Payments';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';

const ONLINE_CHANNELS = ['Online', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

const CollectInvoicePaymentModal = ({ open, onClose, invoice, onSuccess }) => {
  const [amount, setAmount] = useState('0');
  const [paymentType, setPaymentType] = useState('Cash'); // 'Cash' | 'Online'
  const [onlineChannel, setOnlineChannel] = useState('Online');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [collectedBy, setCollectedBy] = useState(
    () => localStorage.getItem('niict_fee_collector_name') || 'Admin Office'
  );
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !invoice) return;
    setError('');
    setAmount(String(invoice.balanceAmount ?? invoice.totalAmount ?? 0));
    setPaymentType('Cash');
    setOnlineChannel('Online');
    setTransactionRef('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setRemarks('');
  }, [open, invoice]);

  if (!invoice) return null;

  const balance = Number(invoice.balanceAmount) || 0;
  const numAmount = Math.max(0, Number(amount) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (numAmount <= 0) {
      setError('Enter payment amount greater than ₹0.');
      return;
    }
    if (numAmount > balance) {
      setError(`Amount (${formatINR(numAmount)}) cannot exceed invoice balance (${formatINR(balance)}).`);
      return;
    }
    if (!collectedBy.trim()) {
      setError('Please enter the name of the person collecting the fee (Collected By).');
      return;
    }
    localStorage.setItem('niict_fee_collector_name', collectedBy.trim());

    setSubmitting(true);
    try {
      const effectiveMode = paymentType === 'Cash' ? 'Cash' : onlineChannel;
      const res = await feeApi.payInvoice(invoice._id, {
        amount: numAmount,
        paymentMode: effectiveMode,
        transactionRef: paymentType === 'Cash' ? '' : transactionRef,
        paymentDate,
        collectedBy: collectedBy.trim(),
        remarks: remarks.trim()
      });
      onSuccess && onSuccess(res);
      onClose();
    } catch (err) {
      setError(err.message || 'Payment collection failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      scroll="paper"
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit,
        sx: {
          borderRadius: '20px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2.3,
          background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.5}>
          <PaymentsIcon sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
              Collect Payment &bull; {invoice.invoiceNumber}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.88)' }}>
              {invoice.studentName} ({invoice.rollNumber}) &bull; {invoice.billingMonth}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: '#FFFFFF' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#EEF2F6', overflowY: 'auto', flex: '1 1 auto' }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: '6px' }}>
            {error}
          </Alert>
        )}

        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2.5,
            borderRadius: '8px',
            border: '1.5px solid #CBD5E1',
            borderLeft: '5px solid #0F2B6B',
            backgroundColor: '#FFFFFF'
          }}
        >
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={1}>
            <Typography component="div" variant="subtitle2" fontWeight={800} sx={{ color: '#0B2447' }}>
              {invoice.studentName} (S/O {invoice.fatherName || 'N/A'})
            </Typography>
            <Chip size="small" label={invoice.courseName} sx={{ fontWeight: 700, borderRadius: '4px', backgroundColor: '#EFF6FF', color: '#0F2B6B' }} />
          </Box>

          <Box display="flex" gap={0.8} flexWrap="wrap" mb={1.5}>
            {(invoice.items || []).map((it, idx) => (
              <Chip
                key={idx}
                size="small"
                label={`${it.label} (${formatINR(it.amount)})`}
                sx={{ fontSize: '0.72rem', fontWeight: 600, borderRadius: '4px', backgroundColor: '#F1F5F9' }}
              />
            ))}
          </Box>

          <Box display="flex" justifyContent="space-between" pt={1} borderTop="1px dashed #CBD5E1">
            <Typography variant="caption" color="#475569" fontWeight={700}>
              Invoice Total: <strong>{formatINR(invoice.totalAmount)}</strong> &bull; Paid: <strong style={{ color: '#059669' }}>{formatINR(invoice.paidAmount)}</strong>
            </Typography>
            <Typography variant="body2" fontWeight={800} color="#DC2626">
              Pending Balance: {formatINR(balance)}
            </Typography>
          </Box>
        </Paper>

        <Paper elevation={0} sx={{ p: 2.2, borderRadius: '8px', border: '1.5px solid #CBD5E1', backgroundColor: '#FFFFFF' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(12, minmax(0, 1fr))' },
              gap: 2
            }}
          >
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Amount Receiving Now (₹) *"
                inputProps={{ min: 1, max: balance }}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                helperText={numAmount < balance ? `Remaining after this: ${formatINR(Math.max(0, balance - numAmount))}` : 'Full Settlement'}
                sx={adminTheme.inputSx}
              />
            </Box>
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Payment Date *"
                InputLabelProps={{ shrink: true }}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
              <Typography variant="caption" color="#475569" fontWeight={700} display="block" mb={0.5}>
                Payment Mode (Cash / Online) *
              </Typography>
              <ToggleButtonGroup
                fullWidth
                size="small"
                exclusive
                value={paymentType}
                onChange={(e, val) => val && setPaymentType(val)}
              >
                <ToggleButton
                  value="Cash"
                  sx={{ textTransform: 'none', fontWeight: 700, '&.Mui-selected': { backgroundColor: '#ECFDF5', color: '#047857' } }}
                >
                  <LocalAtmIcon sx={{ fontSize: 16, mr: 0.6 }} />
                  Cash
                </ToggleButton>
                <ToggleButton
                  value="Online"
                  sx={{ textTransform: 'none', fontWeight: 700, '&.Mui-selected': { backgroundColor: '#EFF6FF', color: '#1D4ED8' } }}
                >
                  <SmartphoneIcon sx={{ fontSize: 16, mr: 0.6 }} />
                  Online
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 6' } }}>
              <TextField
                fullWidth
                size="small"
                label="Collected By (किसने जमा ली) *"
                value={collectedBy}
                onChange={(e) => setCollectedBy(e.target.value)}
                placeholder="e.g. Sachin Sir"
                sx={adminTheme.inputSx}
              />
            </Box>

            {paymentType === 'Online' && (
              <>
                <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 5' } }}>
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <InputLabel>Online Channel</InputLabel>
                    <Select value={onlineChannel} label="Online Channel" onChange={(e) => setOnlineChannel(e.target.value)}>
                      {ONLINE_CHANNELS.map((c) => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
                <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 7' } }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Transaction / UTR Ref"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    sx={adminTheme.inputSx}
                  />
                </Box>
              </>
            )}

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 12' } }}>
              <TextField
                fullWidth
                size="small"
                label="Remarks (Optional)"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                sx={adminTheme.inputSx}
              />
            </Box>
          </Box>
        </Paper>
      </DialogContent>

      <Divider />
      <DialogActions sx={{ p: 2, px: 3, backgroundColor: '#FFFFFF', justifyContent: 'space-between', flexShrink: 0 }}>
        <Typography variant="caption" fontWeight={700} color="#047857">
          Receiving: {formatINR(numAmount)} &bull; Half-A4 Receipt ready on save
        </Typography>
        <Box display="flex" gap={1.5}>
          <Button onClick={onClose} disabled={submitting} sx={{ textTransform: 'none', fontWeight: 700, color: '#475569' }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <ReceiptLongIcon />}
            sx={{ backgroundColor: '#047857', textTransform: 'none', fontWeight: 800, borderRadius: '6px', px: 3, '&:hover': { backgroundColor: '#065F46' } }}
          >
            {submitting ? 'Saving...' : `Collect ${formatINR(numAmount)} & Print Receipt`}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default CollectInvoicePaymentModal;
