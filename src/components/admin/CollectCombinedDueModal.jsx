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
  TextField,
  FormControl,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  FormControlLabel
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

const MONTH_MAP = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
};

function monthKeyClient(label, fallbackDate) {
  if (label) {
    const m = String(label).trim().match(/^([a-zA-Z]+)[\s,\-/]+(\d{2,4})$/);
    if (m) {
      const mm = MONTH_MAP[m[1].toLowerCase()];
      if (mm) {
        let yy = parseInt(m[2], 10);
        if (yy < 100) yy += 2000;
        return yy * 100 + mm;
      }
    }
  }
  if (fallbackDate) {
    const d = new Date(fallbackDate);
    if (!isNaN(d.getTime())) return d.getFullYear() * 100 + (d.getMonth() + 1);
  }
  return 0;
}

const CollectCombinedDueModal = ({
  open,
  onClose,
  studentDueRow,
  targetMonth = '',
  onSuccess
}) => {
  const [amount, setAmount] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [includeFuture, setIncludeFuture] = useState(false);
  const [paymentType, setPaymentType] = useState('Cash');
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
    if (!open || !studentDueRow) return;
    setError('');
    setIncludeFuture(false);
    setAmount(String(studentDueRow.totalDue ?? 0));
    setDiscount('0');
    setPaymentType('Cash');
    setOnlineChannel('Online');
    setTransactionRef('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setRemarks('');
  }, [open, studentDueRow]);

  const targetKey = useMemo(() => monthKeyClient(targetMonth, new Date()), [targetMonth]);

  const eligibleDuesList = useMemo(() => {
    if (!studentDueRow) return [];
    const invRows = (studentDueRow.openInvoices || [])
      .filter((inv) => {
        if (includeFuture || !targetKey) return true;
        const k = inv.monthKey || monthKeyClient(inv.billingMonth, inv.dueDate);
        return k <= targetKey;
      })
      .sort((a, b) => (a.monthKey || 0) - (b.monthKey || 0))
      .map((inv) => ({
        key: `inv_${inv._id}`,
        title: inv.invoiceNumber,
        period: inv.billingMonth || 'Invoice',
        desc: (inv.items || []).map((i) => i.label).join(' + '),
        balance: Number(inv.balanceAmount) || 0,
        isOverdue: Boolean(inv.isOverdue),
        isArrear: (inv.monthKey || monthKeyClient(inv.billingMonth, inv.dueDate)) < targetKey
      }));

    const unbilledRows = (studentDueRow.unbilledItems || [])
      .filter((u) => includeFuture || !targetKey || (u.monthKey || 0) <= targetKey)
      .map((u, i) => ({
        key: `unb_${i}_${u.monthLabel}`,
        title: 'Ledger Due',
        period: u.monthLabel || 'Due',
        desc: u.label,
        balance: Number(u.balance) || 0,
        isOverdue: Boolean(u.isOverdue),
        isArrear: (u.monthKey || 0) < targetKey
      }));

    return [...invRows, ...unbilledRows];
  }, [studentDueRow, includeFuture, targetKey]);

  const maxTotalDue = useMemo(() => {
    if (!studentDueRow) return 0;
    return includeFuture
      ? Number(studentDueRow.overallTotalDue) || 0
      : Number(studentDueRow.totalDue) || 0;
  }, [studentDueRow, includeFuture]);

  const numAmount = Math.max(0, Number(amount) || 0);
  const numDiscount = Math.max(0, Number(discount) || 0);

  // Live FIFO Settlement Simulation
  const fifoPreview = useMemo(() => {
    let remDisc = numDiscount;
    let remPay = numAmount;
    return eligibleDuesList.map((row) => {
      const d = Math.min(remDisc, row.balance);
      remDisc -= d;
      const p = Math.min(remPay, Math.max(0, row.balance - d));
      remPay -= p;
      const left = Math.max(0, row.balance - d - p);
      let statusLabel = 'Pending';
      let color = '#64748B';
      let bg = '#F1F5F9';
      if (left === 0 && (p > 0 || d > 0)) {
        statusLabel = 'Settled ✓';
        color = '#15803D';
        bg = '#DCFCE7';
      } else if (p > 0 || d > 0) {
        statusLabel = `Partial (₹${left.toLocaleString('en-IN')} left)`;
        color = '#B45309';
        bg = '#FEF3C7';
      }
      return { ...row, appliedDisc: d, appliedPay: p, left, statusLabel, color, bg };
    });
  }, [eligibleDuesList, numAmount, numDiscount]);

  if (!studentDueRow) return null;

  const handleToggleIncludeFuture = (checked) => {
    setIncludeFuture(checked);
    const nextMax = checked
      ? Number(studentDueRow.overallTotalDue) || 0
      : Number(studentDueRow.totalDue) || 0;
    setAmount(String(Math.max(0, nextMax - numDiscount)));
  };

  const handleQuickFill = (amtVal) => {
    setDiscount('0');
    setAmount(String(Math.max(0, amtVal)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (numAmount + numDiscount <= 0) {
      setError('Enter payment amount or discount greater than ₹0.');
      return;
    }
    if (numAmount + numDiscount > maxTotalDue) {
      setError(
        `Amount + Discount (${formatINR(numAmount + numDiscount)}) cannot exceed pending due (${formatINR(maxTotalDue)}).`
      );
      return;
    }
    if (!collectedBy.trim()) {
      setError('Please enter who collected this fee (Collected By).');
      return;
    }
    localStorage.setItem('niict_fee_collector_name', collectedBy.trim());

    setSubmitting(true);
    try {
      const effectiveMode = paymentType === 'Cash' ? 'Cash' : onlineChannel;
      const res = await feeApi.collectCombinedDue(studentDueRow.studentFeeId, {
        amount: numAmount,
        discount: numDiscount,
        upToMonth: targetMonth,
        includeFuture,
        paymentMode: effectiveMode,
        transactionRef: paymentType === 'Cash' ? '' : transactionRef,
        paymentDate,
        collectedBy: collectedBy.trim(),
        remarks: remarks.trim()
      });
      onSuccess && onSuccess(res);
      onClose();
    } catch (err) {
      setError(err.message || 'Combined payment collection failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      maxWidth="md"
      fullWidth
      scroll="paper"
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit,
        sx: {
          borderRadius: '18px',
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
          p: 2.2,
          background: 'linear-gradient(135deg, #065F46 0%, #059669 100%)',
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
              Collect Combined Fee (FIFO — Oldest Month First)
            </Typography>
            <Typography variant="caption" sx={{ color: '#D1FAE5' }}>
              {studentDueRow.studentName} ({studentDueRow.rollNumber}) &bull; {studentDueRow.courseName} &bull; Till {targetMonth}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={() => !submitting && onClose()} sx={{ color: '#FFFFFF' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 2.5, backgroundColor: '#F1F5F9', overflowY: 'auto', flex: '1 1 auto' }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>
            {error}
          </Alert>
        )}

        {/* Top 3-Box Breakup: Previous Arrears + Current Month = Total Payable */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
            gap: 1.5,
            mb: 2
          }}
        >
          <Paper elevation={0} sx={{ p: 1.6, borderRadius: '10px', border: '1.5px solid #FECACA', backgroundColor: '#FEF2F2' }}>
            <Typography variant="caption" fontWeight={800} color="#991B1B" display="block">
              PREVIOUS MONTHS DUE (पिछला बकाया)
            </Typography>
            <Typography variant="h5" fontWeight={900} color="#DC2626" my={0.3}>
              {formatINR(studentDueRow.previousDue || 0)}
            </Typography>
            <Box display="flex" gap={0.5} flexWrap="wrap">
              {(studentDueRow.previousMonthsSummary || []).length === 0 ? (
                <Typography variant="caption" color="#64748B">No previous arrears</Typography>
              ) : (
                studentDueRow.previousMonthsSummary.map((m) => (
                  <Chip
                    key={m.monthLabel}
                    size="small"
                    label={`${m.monthLabel}: ${formatINR(m.amount)}`}
                    sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#FEE2E2', color: '#991B1B' }}
                  />
                ))
              )}
            </Box>
          </Paper>

          <Paper elevation={0} sx={{ p: 1.6, borderRadius: '10px', border: '1.5px solid #FDE68A', backgroundColor: '#FFFBEB' }}>
            <Typography variant="caption" fontWeight={800} color="#92400E" display="block">
              CURRENT MONTH ({targetMonth})
            </Typography>
            <Typography variant="h5" fontWeight={900} color="#D97706" my={0.3}>
              {formatINR(studentDueRow.currentMonthDue || 0)}
            </Typography>
            <Typography variant="caption" color="#78350F">
              {studentDueRow.currentMonthDue > 0
                ? studentDueRow.currentMonthPaid > 0
                  ? `Already Paid: ${formatINR(studentDueRow.currentMonthPaid)}`
                  : 'Due for current billing month'
                : 'Current month already clear'}
            </Typography>
          </Paper>

          <Paper elevation={0} sx={{ p: 1.6, borderRadius: '10px', border: '1.5px solid #93C5FD', backgroundColor: '#EFF6FF' }}>
            <Typography variant="caption" fontWeight={800} color="#1E3A8A" display="block">
              TOTAL PAYABLE DUE (कुल बकाया)
            </Typography>
            <Typography variant="h5" fontWeight={900} color="#0F2B6B" my={0.3}>
              {formatINR(maxTotalDue)}
            </Typography>
            <Typography variant="caption" color="#1E40AF">
              Prev + Current settled in 1 Receipt
            </Typography>
          </Paper>
        </Box>

        {/* Quick-Fill Pills + Optional Future Months */}
        <Box display="flex" flexWrap="wrap" alignItems="center" justifyContent="space-between" gap={1} mb={2}>
          <Box display="flex" gap={1} flexWrap="wrap">
            <Button
              size="small"
              variant="outlined"
              onClick={() => handleQuickFill(maxTotalDue)}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#FFFFFF' }}
            >
              Pay Full Total ({formatINR(maxTotalDue)})
            </Button>
            {(studentDueRow.previousDue || 0) > 0 && (studentDueRow.currentMonthDue || 0) > 0 && (
              <Button
                size="small"
                variant="outlined"
                color="error"
                onClick={() => handleQuickFill(studentDueRow.previousDue)}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', backgroundColor: '#FFFFFF' }}
              >
                Clear Arrears Only ({formatINR(studentDueRow.previousDue)})
              </Button>
            )}
          </Box>

          {(studentDueRow.futureDue || 0) > 0 && (
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={includeFuture}
                  onChange={(e) => handleToggleIncludeFuture(e.target.checked)}
                />
              }
              label={
                <Typography variant="caption" fontWeight={700} color="#334155">
                  Include Future Due (+{formatINR(studentDueRow.futureDue)})
                </Typography>
              }
            />
          )}
        </Box>

        {/* Payment Entry Form */}
        <Paper elevation={0} sx={{ p: 2, mb: 2, borderRadius: '10px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(12, minmax(0, 1fr))' },
              gap: 1.5
            }}
          >
            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label={`Amount Collecting (₹) *`}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputProps={{ min: 0, max: maxTotalDue }}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 3' } }}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Discount / Waiver (₹)"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                inputProps={{ min: 0, max: maxTotalDue }}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 5' } }}>
              <Typography variant="caption" fontWeight={700} color="#475569" display="block" mb={0.4}>
                Payment Mode
              </Typography>
              <ToggleButtonGroup
                fullWidth
                size="small"
                exclusive
                value={paymentType}
                onChange={(e, v) => v && setPaymentType(v)}
              >
                <ToggleButton value="Cash" sx={{ fontWeight: 700, textTransform: 'none' }}>
                  <LocalAtmIcon sx={{ fontSize: 16, mr: 0.6 }} /> Cash
                </ToggleButton>
                <ToggleButton value="Online" sx={{ fontWeight: 700, textTransform: 'none' }}>
                  <SmartphoneIcon sx={{ fontSize: 16, mr: 0.6 }} /> Online / UPI
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>

            {paymentType === 'Online' && (
              <>
                <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 5' } }}>
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <Select value={onlineChannel} onChange={(e) => setOnlineChannel(e.target.value)}>
                      {ONLINE_CHANNELS.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                    </Select>
                  </FormControl>
                </Box>
                <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 7' } }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Transaction ID / UTR"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    sx={adminTheme.inputSx}
                  />
                </Box>
              </>
            )}

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Payment Date"
                InputLabelProps={{ shrink: true }}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField
                fullWidth
                size="small"
                label="Collected By *"
                value={collectedBy}
                onChange={(e) => setCollectedBy(e.target.value)}
                sx={adminTheme.inputSx}
              />
            </Box>

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 4' } }}>
              <TextField
                fullWidth
                size="small"
                label="Remarks (Optional)"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Cleared old + current"
                sx={adminTheme.inputSx}
              />
            </Box>
          </Box>
        </Paper>

        {/* Live FIFO Allocation Preview Table */}
        <Paper elevation={0} sx={{ borderRadius: '10px', border: '1px solid #CBD5E1', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <Box px={2} py={1.2} bgcolor="#0F2B6B" color="#FFFFFF" display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="caption" fontWeight={800} sx={{ letterSpacing: '0.04em' }}>
              LIVE FIFO SETTLEMENT PREVIEW (सबसे पुराना बकाया पहले कटेगा)
            </Typography>
            <Typography variant="caption" fontWeight={700} sx={{ color: '#93C5FD' }}>
              Remaining After Payment: {formatINR(Math.max(0, maxTotalDue - numAmount - numDiscount))}
            </Typography>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ backgroundColor: '#F8FAFC' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Month / Bill</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Fee Particulars</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Pending Due</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Paying Now</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Result After Pay</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {fifoPreview.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2" fontWeight={700} color="#0F172A">
                        {row.period}
                      </Typography>
                      <Typography variant="caption" color="#64748B">{row.title}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" color="#334155" fontWeight={600}>
                        {row.desc}
                      </Typography>
                      {row.isArrear && (
                        <Chip
                          size="small"
                          label="Previous Arrear"
                          sx={{ ml: 0.8, height: 18, fontSize: '0.65rem', fontWeight: 800, backgroundColor: '#FEE2E2', color: '#DC2626' }}
                        />
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{formatINR(row.balance)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: '#059669' }}>
                      {formatINR(row.appliedPay)}
                      {row.appliedDisc > 0 && (
                        <Typography variant="caption" color="#D97706" display="block">
                          + {formatINR(row.appliedDisc)} disc
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={row.statusLabel}
                        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700, backgroundColor: row.bg, color: row.color }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.8, backgroundColor: '#FFFFFF', borderTop: '1px solid #E2E8F0', justifyContent: 'space-between' }}>
        <Typography variant="body2" fontWeight={700} color="#334155">
          Single Receipt Amount: <span style={{ color: '#059669', fontSize: '1.05rem', fontWeight: 900 }}>{formatINR(numAmount)}</span>
        </Typography>
        <Box display="flex" gap={1.2}>
          <Button onClick={onClose} disabled={submitting} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <ReceiptLongIcon />}
            sx={{
              backgroundColor: '#059669',
              fontWeight: 800,
              textTransform: 'none',
              borderRadius: '10px',
              px: 2.5,
              '&:hover': { backgroundColor: '#047857' }
            }}
          >
            {submitting ? 'Settling...' : `Collect ${formatINR(numAmount)} & Print Receipt`}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default CollectCombinedDueModal;
