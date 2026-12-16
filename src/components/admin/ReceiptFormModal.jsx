/* eslint-disable react/prop-types */
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Autocomplete,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  Chip,
  Alert,
  CircularProgress,
  IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];
const PAYMENT_MODES = ['Cash', 'Online', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];
const CATEGORIES = [
  { value: 'monthly', label: 'Monthly Tuition Fee' },
  { value: 'admission', label: 'Admission Fee' },
  { value: 'book', label: 'Book / Study Kit Fee' },
  { value: 'exam', label: 'Examination Fee' },
  { value: 'lab', label: 'Lab / Practical Fee' },
  { value: 'certificate', label: 'Certificate Fee' },
  { value: 'other', label: 'Other / Custom Fee' }
];

const ReceiptFormModal = ({
  open,
  onClose,
  students = [],
  editReceipt = null,
  preselectStudent = null,
  onSuccess
}) => {
  const isEdit = Boolean(editReceipt);
  const now = new Date();
  const todayIso = now.toISOString().split('T')[0];

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [category, setCategory] = useState('monthly');
  const [monthName, setMonthName] = useState(MONTHS[now.getMonth()]);
  const [yearNum, setYearNum] = useState(now.getFullYear());
  const [itemLabel, setItemLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [discount, setDiscount] = useState('0');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayIso);
  const [collectedBy, setCollectedBy] = useState(
    () => localStorage.getItem('niict_fee_collector_name') || 'Admin Office'
  );
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editReceipt) {
      const firstItem = (editReceipt.items && editReceipt.items[0]) || {};
      const mParts = (firstItem.monthLabel || '').split(' ');
      const stu = students.find((s) => String(s._id) === String(editReceipt.studentFeeId)) || null;
      setSelectedStudent(stu);
      setCategory(firstItem.category || 'monthly');
      setMonthName(mParts.length === 2 && MONTHS.includes(mParts[0]) ? mParts[0] : MONTHS[now.getMonth()]);
      setYearNum(mParts.length === 2 && Number(mParts[1]) ? Number(mParts[1]) : now.getFullYear());
      setItemLabel(firstItem.label || '');
      setAmount(String(editReceipt.totalAmount ?? firstItem.amount ?? ''));
      setDiscount(String(editReceipt.discount ?? firstItem.discount ?? 0));
      setPaymentMode(editReceipt.paymentMode || 'Cash');
      setTransactionRef(editReceipt.transactionRef || '');
      const pd = editReceipt.paymentDate ? new Date(editReceipt.paymentDate) : now;
      setPaymentDate(!isNaN(pd.getTime()) ? pd.toISOString().split('T')[0] : todayIso);
      setCollectedBy(editReceipt.collectedBy || 'Admin Office');
      setRemarks(editReceipt.remarks || '');
    } else {
      const stu = preselectStudent || null;
      setSelectedStudent(stu);
      setCategory('monthly');
      setMonthName(MONTHS[now.getMonth()]);
      setYearNum(now.getFullYear());
      setItemLabel('');
      setAmount(stu ? String(stu.monthlyFeeAmount || '') : '');
      setDiscount('0');
      setPaymentMode('Cash');
      setTransactionRef('');
      setPaymentDate(todayIso);
      setCollectedBy(localStorage.getItem('niict_fee_collector_name') || 'Admin Office');
      setRemarks('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editReceipt?._id, preselectStudent?._id]);

  const isMultiConsolidated =
    isEdit && Array.isArray(editReceipt?.invoiceAllocations) && editReceipt.invoiceAllocations.length > 1;
  const isCancelledEdit = isEdit && editReceipt?.status === 'cancelled';
  const financialLocked = isMultiConsolidated || isCancelledEdit;

  const monthLabel = `${monthName} ${yearNum}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isEdit && !selectedStudent?._id) {
      setError('Please select a student first.');
      return;
    }

    const numAmt = Number(amount);
    if (!financialLocked && (!numAmt || numAmt <= 0)) {
      setError('Please enter a valid fee amount greater than ₹0.');
      return;
    }

    const collectorTrimmed = (collectedBy || '').trim() || 'Admin Office';
    try {
      localStorage.setItem('niict_fee_collector_name', collectorTrimmed);
    } catch {
      // ignore storage errors
    }

    setSaving(true);
    try {
      if (isEdit) {
        const payload = {
          paymentMode,
          transactionRef: paymentMode === 'Cash' ? '' : transactionRef.trim(),
          paymentDate,
          collectedBy: collectorTrimmed,
          remarks: remarks.trim()
        };
        if (!financialLocked) {
          payload.category = category;
          payload.monthLabel = monthLabel;
          payload.label = itemLabel.trim() || `${CATEGORIES.find((c) => c.value === category)?.label || 'Fee'} - ${monthLabel}`;
          payload.amount = numAmt;
          payload.discount = Math.max(0, Number(discount) || 0);
        }
        const res = await feeApi.updateReceipt(editReceipt._id, payload);
        onSuccess && onSuccess(res);
        onClose();
      } else {
        const res = await feeApi.createReceipt({
          studentFeeId: selectedStudent._id,
          category,
          monthLabel,
          customLabel: itemLabel.trim(),
          amount: numAmt,
          paymentMode,
          transactionRef: paymentMode === 'Cash' ? '' : transactionRef.trim(),
          paymentDate,
          collectedBy: collectorTrimmed,
          remarks: remarks.trim()
        });
        onSuccess && onSuccess(res);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Failed to save receipt');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '18px',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle
        sx={{
          background: 'linear-gradient(135deg, #0F2B6B 0%, #1D4ED8 100%)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 1.8,
          px: 2.5
        }}
      >
        <Box display="flex" alignItems="center" gap={1.2}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '10px',
              bgcolor: 'rgba(255,255,255,0.16)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isEdit ? <EditIcon sx={{ fontSize: 20, color: '#FDE68A' }} /> : <ReceiptLongIcon sx={{ fontSize: 20, color: '#34D399' }} />}
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={800} sx={{ lineHeight: 1.15 }}>
              {isEdit ? `Edit Receipt • ${editReceipt.receiptNumber}` : 'Add Official Fee Receipt'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#DBEAFE' }}>
              {isEdit
                ? `${editReceipt.studentName} (${editReceipt.rollNumber})`
                : 'Create a fee receipt & auto-sync student ledger'}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#FFFFFF' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ p: 2.5, backgroundColor: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: 1.6 }}>
          {error && <Alert severity="error" sx={{ borderRadius: '10px' }}>{error}</Alert>}

          {isEdit ? (
            <Box p={1.3} borderRadius="10px" bgcolor="#FFFFFF" border="1px solid #CBD5E1" display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
              <Box>
                <Typography variant="body2" fontWeight={800} color="#0F172A">
                  {editReceipt.studentName}
                </Typography>
                <Typography variant="caption" color="#64748B">
                  {editReceipt.rollNumber} &bull; {editReceipt.courseName}
                </Typography>
              </Box>
              <Chip
                size="small"
                label={editReceipt.status === 'cancelled' ? 'CANCELLED' : 'ACTIVE RECEIPT'}
                sx={{
                  fontWeight: 800,
                  bgcolor: editReceipt.status === 'cancelled' ? '#FEE2E2' : '#DCFCE7',
                  color: editReceipt.status === 'cancelled' ? '#DC2626' : '#15803D'
                }}
              />
            </Box>
          ) : (
            <Autocomplete
              options={students}
              value={selectedStudent}
              onChange={(e, val) => {
                setSelectedStudent(val);
                if (val && !amount) setAmount(String(val.monthlyFeeAmount || ''));
              }}
              getOptionLabel={(opt) => (opt ? `${opt.rollNumber} — ${opt.studentName} (${opt.courseName})` : '')}
              isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
              renderInput={(params) => (
                <TextField
                  {...params}
                  size="small"
                  required
                  label="Select Student *"
                  placeholder="Search by Roll No or Student Name..."
                  sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
                />
              )}
            />
          )}

          {financialLocked && (
            <Alert severity="info" sx={{ borderRadius: '10px', py: 0.4 }}>
              {isCancelledEdit
                ? 'Receipt is cancelled — only mode/date/collector/remarks can be updated.'
                : 'Multi-invoice consolidated receipt — amount is locked; you can update mode, date, collector & remarks.'}
            </Alert>
          )}

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1.3fr 1fr 0.8fr' }, gap: 1.3 }}>
            <FormControl size="small" disabled={financialLocked} sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}>
              <InputLabel>Fee Category</InputLabel>
              <Select label="Fee Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" disabled={financialLocked} sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}>
              <InputLabel>Month</InputLabel>
              <Select label="Month" value={monthName} onChange={(e) => setMonthName(e.target.value)}>
                {MONTHS.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
              </Select>
            </FormControl>

            <FormControl size="small" disabled={financialLocked} sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}>
              <InputLabel>Year</InputLabel>
              <Select label="Year" value={yearNum} onChange={(e) => setYearNum(Number(e.target.value))}>
                {YEARS.map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>

          <TextField
            size="small"
            fullWidth
            disabled={financialLocked}
            label="Fee Particulars / Label (Optional)"
            placeholder={`e.g. Monthly Tuition Fee - ${monthLabel}`}
            value={itemLabel}
            onChange={(e) => setItemLabel(e.target.value)}
            sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
          />

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: isEdit ? '1fr 1fr' : '1fr' }, gap: 1.3 }}>
            <TextField
              size="small"
              type="number"
              required
              disabled={financialLocked}
              label="Amount Paid (₹) *"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputProps={{ min: 1 }}
              sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
            />
            {isEdit && (
              <TextField
                size="small"
                type="number"
                disabled={financialLocked}
                label="Discount (₹)"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                inputProps={{ min: 0 }}
                sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
              />
            )}
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.3 }}>
            <FormControl size="small" sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}>
              <InputLabel>Payment Mode</InputLabel>
              <Select label="Payment Mode" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                {PAYMENT_MODES.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
              </Select>
            </FormControl>

            <TextField
              size="small"
              type="date"
              label="Payment Date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
            />
          </Box>

          {paymentMode !== 'Cash' && (
            <TextField
              size="small"
              fullWidth
              label="Transaction / UPI Reference ID"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
            />
          )}

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1.2fr' }, gap: 1.3 }}>
            <TextField
              size="small"
              label="Collected By"
              value={collectedBy}
              onChange={(e) => setCollectedBy(e.target.value)}
              sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
            />
            <TextField
              size="small"
              label="Remarks (Optional)"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              sx={{ ...adminTheme.inputSx, backgroundColor: '#FFFFFF' }}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: '1px solid #E2E8F0', backgroundColor: '#FFFFFF', justifyContent: 'space-between' }}>
          <Button onClick={onClose} disabled={saving} sx={{ textTransform: 'none', fontWeight: 700, color: '#64748B' }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '10px',
              px: 2.5,
              backgroundColor: isEdit ? '#1D4ED8' : '#059669',
              '&:hover': { backgroundColor: isEdit ? '#1E40AF' : '#047857' }
            }}
          >
            {saving ? 'Saving...' : isEdit ? 'Save Receipt Changes' : 'Save & Issue Receipt'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ReceiptFormModal;
