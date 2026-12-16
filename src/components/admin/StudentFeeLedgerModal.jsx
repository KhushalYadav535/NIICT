/* eslint-disable react/prop-types */
import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  Typography,
  Box,
  Paper,
  Chip,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Switch,
  FormControlLabel,
  CircularProgress
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PaymentsIcon from '@mui/icons-material/Payments';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CancelIcon from '@mui/icons-material/Cancel';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import PrintIcon from '@mui/icons-material/Print';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';
import { openAdmissionFormPrintWindow } from '../../utils/admissionFormGenerator';

const StudentFeeLedgerModal = ({
  open,
  onClose,
  studentId,
  onCollectFee,
  onCollectCombined,
  onEditStudent,
  onDeleteStudent,
  onEditReceipt,
  onViewReceipt,
  onLedgerUpdated
}) => {
  const [loading, setLoading] = useState(false);
  const [studentFee, setStudentFee] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const loadDetail = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const data = await feeApi.getStudentDetail(studentId);
      setStudentFee(data.studentFee);
      setReceipts(data.receipts || []);
      setInvoices(data.invoices || []);
    } catch (err) {
      console.error('Failed to load student ledger:', err);
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    if (open && studentId) {
      loadDetail();
    }
  }, [open, studentId, loadDetail]);

  const handleToggleBooksIssued = async (checked) => {
    if (!studentFee) return;
    try {
      const updated = await feeApi.toggleBooksIssued(studentFee._id, { booksIssued: checked });
      setStudentFee(updated);
      onLedgerUpdated && onLedgerUpdated();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddExtraMonth = async () => {
    if (!studentFee) return;
    if (!window.confirm(`Add 1 extra monthly slot (${formatINR(studentFee.monthlyFeeAmount)}) for ${studentFee.studentName}?`)) {
      return;
    }
    try {
      const updated = await feeApi.addExtraMonth(studentFee._id, {});
      setStudentFee(updated);
      onLedgerUpdated && onLedgerUpdated();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCancelReceipt = async (receipt) => {
    const reason = window.prompt(
      `Cancel Receipt ${receipt.receiptNumber} (${formatINR(receipt.totalAmount)})?\nEnter reason:`,
      'Entered by mistake'
    );
    if (reason === null) return;
    try {
      await feeApi.cancelReceipt(receipt._id, reason);
      await loadDetail();
      onLedgerUpdated && onLedgerUpdated();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteReceipt = async (receipt) => {
    if (
      !window.confirm(
        `Delete Receipt ${receipt.receiptNumber} (${formatINR(receipt.totalAmount)}) permanently?`
      )
    ) {
      return;
    }
    try {
      await feeApi.deleteReceipt(receipt._id);
      await loadDetail();
      onLedgerUpdated && onLedgerUpdated();
    } catch (err) {
      alert(err.message || 'Failed to delete receipt');
    }
  };

  const handleDeleteCurrentStudent = async () => {
    if (!studentFee) return;
    if (onDeleteStudent) {
      await onDeleteStudent(studentFee);
      return;
    }
    if (!window.confirm(`Delete fee record for ${studentFee.studentName} (${studentFee.rollNumber})?`)) return;
    try {
      await feeApi.deleteStudent(studentFee._id);
      onLedgerUpdated && onLedgerUpdated();
      onClose();
    } catch (err) {
      alert(err.message || 'Failed to delete student');
    }
  };

  const paidMonthsCount = (studentFee?.monthlyInstallments || []).filter((m) => (m.paidAmount || 0) > 0).length;
  const openInvoices = invoices.filter((i) => i.status !== 'cancelled' && (i.balanceAmount || 0) > 0);
  const pendingInvoiceDue = openInvoices.reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0);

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
          overflow: 'hidden',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      <DialogTitle
        sx={{
          background: 'linear-gradient(135deg, #0F172A, #1E3A8A)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 2,
          px: 3,
          flexShrink: 0
        }}
      >
        <Box>
          <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
            {studentFee ? `${studentFee.studentName} — Fee History` : 'Student Fee History'}
          </Typography>
          {studentFee && (
            <Typography variant="caption" sx={{ color: '#CBD5E1' }}>
              Roll No: <strong style={{ color: '#93C5FD' }}>{studentFee.rollNumber}</strong> &bull; S/O{' '}
              {studentFee.fatherName || 'N/A'} &bull; {studentFee.courseName} &bull; Phone: {studentFee.phone}
            </Typography>
          )}
        </Box>
        <Box display="flex" alignItems="center" gap={1}>
          {studentFee && (
            <>
              <Button
                size="small"
                variant="outlined"
                startIcon={<PrintIcon />}
                onClick={() => openAdmissionFormPrintWindow(studentFee)}
                sx={{ color: '#93C5FD', borderColor: '#3B82F6', textTransform: 'none', borderRadius: '8px', fontWeight: 700 }}
              >
                Admission Form
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => onEditStudent && onEditStudent(studentFee)}
                sx={{ color: '#E2E8F0', borderColor: '#475569', textTransform: 'none', borderRadius: '8px' }}
              >
                Edit Student
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="error"
                startIcon={<DeleteOutlineIcon />}
                onClick={handleDeleteCurrentStudent}
                sx={{ borderColor: 'rgba(248,113,113,0.5)', color: '#FCA5A5', textTransform: 'none', borderRadius: '8px' }}
              >
                Delete Student
              </Button>
              <Button
                size="small"
                variant="contained"
                startIcon={<PaymentsIcon />}
                onClick={() => onCollectFee && onCollectFee(studentFee)}
                sx={{
                  backgroundColor: '#10B981',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: '8px',
                  '&:hover': { backgroundColor: '#059669' }
                }}
              >
                Collect Fee
              </Button>
            </>
          )}
          <IconButton onClick={onClose} sx={{ color: '#fff' }}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, backgroundColor: '#F8FAFC', overflowY: 'auto', flex: '1 1 auto' }}>
        {loading || !studentFee ? (
          <Box py={8} textAlign="center">
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            {/* Top Summary Strip (No Balance Due shown) */}
            <Grid container spacing={2} mb={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Paper elevation={0} sx={{ p: 2, borderRadius: '14px', border: '1px solid #A7F3D0', backgroundColor: '#ECFDF5' }}>
                  <Typography variant="caption" color="#047857" fontWeight={700}>TOTAL FEE PAID</Typography>
                  <Typography variant="h5" fontWeight={800} color="#059669">{formatINR(studentFee.totalPaid)}</Typography>
                  <Typography variant="caption" color="#047857">
                    {receipts.filter((r) => r.status === 'active').length} active receipt(s)
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper elevation={0} sx={{ p: 2, borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                  <Box display="flex" alignItems="center" gap={0.8}>
                    <HowToRegIcon sx={{ fontSize: 16, color: '#2563EB' }} />
                    <Typography variant="caption" color="#64748B" fontWeight={700}>ADMISSION FEE</Typography>
                  </Box>
                  <Typography variant="h5" fontWeight={800} color="#2563EB">
                    {formatINR(studentFee.admissionFee?.paid)}
                  </Typography>
                  <Typography variant="caption" color="#64748B">
                    {studentFee.admissionFee?.paidDate
                      ? `Paid: ${new Date(studentFee.admissionFee.paidDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                      : 'Not paid yet'}
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper elevation={0} sx={{ p: 2, borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                  <Box display="flex" alignItems="center" gap={0.8}>
                    <MenuBookIcon sx={{ fontSize: 16, color: '#7C3AED' }} />
                    <Typography variant="caption" color="#64748B" fontWeight={700}>BOOK / KIT FEE</Typography>
                  </Box>
                  <Typography variant="h5" fontWeight={800} color="#7C3AED">
                    {formatINR(studentFee.bookFee?.paid)}
                  </Typography>
                  <Typography variant="caption" color="#64748B">
                    {studentFee.bookFee?.paidDate
                      ? `Paid: ${new Date(studentFee.bookFee.paidDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                      : 'Not paid yet'}
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Paper elevation={0} sx={{ p: 2, borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                  <Typography variant="caption" color="#64748B" fontWeight={700}>BOOKS / KIT STATUS</Typography>
                  <Box mt={0.5}>
                    <FormControlLabel
                      control={
                        <Switch
                          size="small"
                          color="success"
                          checked={Boolean(studentFee.bookFee?.booksIssued)}
                          onChange={(e) => handleToggleBooksIssued(e.target.checked)}
                        />
                      }
                      label={
                        <Typography variant="body2" fontWeight={700} color={studentFee.bookFee?.booksIssued ? '#059669' : '#64748B'}>
                          {studentFee.bookFee?.booksIssued ? 'Books Issued ✓' : 'Not Issued'}
                        </Typography>
                      }
                    />
                  </Box>
                </Paper>
              </Grid>
            </Grid>

            {/* Open / Pending Invoices Summary Banner */}
            {pendingInvoiceDue > 0 && (
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  mb: 3,
                  borderRadius: '14px',
                  border: '1.5px solid #FECACA',
                  backgroundColor: '#FEF2F2',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.5
                }}
              >
                <Box>
                  <Typography variant="subtitle2" fontWeight={800} color="#991B1B">
                    Pending / Overdue Invoices Balance: {formatINR(pendingInvoiceDue)} ({openInvoices.length} bill{openInvoices.length > 1 ? 's' : ''})
                  </Typography>
                  <Box display="flex" gap={0.6} flexWrap="wrap" mt={0.6}>
                    {openInvoices.map((inv) => (
                      <Chip
                        key={inv._id}
                        size="small"
                        label={`${inv.billingMonth || inv.invoiceNumber}: ${formatINR(inv.balanceAmount)}`}
                        sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700, bgcolor: '#FEE2E2', color: '#991B1B' }}
                      />
                    ))}
                  </Box>
                </Box>
                {onCollectCombined && (
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<PaymentsIcon />}
                    onClick={() => onCollectCombined(studentFee)}
                    sx={{
                      backgroundColor: '#059669',
                      fontWeight: 800,
                      textTransform: 'none',
                      borderRadius: '9px',
                      '&:hover': { backgroundColor: '#047857' }
                    }}
                  >
                    Collect Combined Due ({formatINR(pendingInvoiceDue)})
                  </Button>
                )}
              </Paper>
            )}

            {/* Month-wise Fee Status Grid */}
            <Paper elevation={0} sx={{ p: 2.5, mb: 3, borderRadius: '16px', border: '1px solid #E2E8F0' }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2} flexWrap="wrap" gap={1}>
                <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                  Month-wise Fee Details ({paidMonthsCount} month(s) paid &bull; Rate {formatINR(studentFee.monthlyFeeAmount)}/mo)
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<AddCircleOutlineIcon />}
                  onClick={handleAddExtraMonth}
                  sx={{ textTransform: 'none', borderRadius: '8px', fontWeight: 600 }}
                >
                  + Add Extra Month
                </Button>
              </Box>
              <Grid container spacing={1.5}>
                {(studentFee.monthlyInstallments || []).map((m) => {
                  const isPaid = (m.paidAmount || 0) > 0;
                  return (
                    <Grid item xs={6} sm={4} md={3} lg={2} key={`${m.monthIndex}_${m.monthLabel}`}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          borderRadius: '12px',
                          border: isPaid ? '1px solid #A7F3D0' : '1px solid #E2E8F0',
                          backgroundColor: isPaid ? '#ECFDF5' : '#F8FAFC',
                          textAlign: 'center'
                        }}
                      >
                        <Typography variant="body2" fontWeight={800} color="#0F172A">
                          {m.monthLabel}
                        </Typography>
                        {isPaid ? (
                          <>
                            <Typography variant="subtitle2" fontWeight={800} color="#059669" mt={0.3}>
                              {formatINR(m.paidAmount)}
                            </Typography>
                            {m.paidDate && (
                              <Typography variant="caption" color="#047857" fontWeight={700} display="block" mb={0.6} sx={{ fontSize: '0.66rem' }}>
                                Paid: {new Date(m.paidDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </Typography>
                            )}
                            <Chip label="Paid ✓" size="small" sx={{ height: 22, fontSize: '0.7rem', fontWeight: 800, backgroundColor: '#DCFCE7', color: '#15803D' }} />
                          </>
                        ) : (
                          <>
                            <Typography variant="caption" color="#64748B" display="block" my={0.6}>
                              Rate: {formatINR(m.dueAmount || studentFee.monthlyFeeAmount)}
                            </Typography>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => onCollectFee && onCollectFee(studentFee, m.monthIndex)}
                              sx={{
                                py: 0.2,
                                px: 1.2,
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                textTransform: 'none',
                                borderRadius: '6px'
                              }}
                            >
                              Collect
                            </Button>
                          </>
                        )}
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            </Paper>

            {/* Student Receipts Table */}
            <Paper elevation={0} sx={{ borderRadius: '16px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
              <Box px={2.5} py={2} borderBottom="1px solid #E2E8F0" display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle1" fontWeight={800} color="#0F172A">
                  Payment Receipts &amp; Date-wise History ({receipts.length})
                </Typography>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#F8FAFC' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Receipt No.</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Date &amp; Time</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Fee Details &amp; Month (किस मद/महीने की फीस)</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Mode &amp; Collected By</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Amount Paid</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {receipts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 4, color: '#64748B' }}>
                          No receipts issued yet for this student.
                        </TableCell>
                      </TableRow>
                    ) : (
                      receipts.map((rcp) => (
                        <TableRow key={rcp._id} hover>
                          <TableCell sx={{ fontWeight: 700, color: '#2563EB' }}>{rcp.receiptNumber}</TableCell>
                          <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                            {new Date(rcp.paymentDate || rcp.createdAt).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </TableCell>
                          <TableCell>
                            <Box display="flex" gap={0.5} flexWrap="wrap">
                              {(rcp.items || []).map((it, idx) => (
                                <Chip key={idx} size="small" label={`${it.label} (${formatINR(it.amount)})`} sx={{ fontSize: '0.7rem' }} />
                              ))}
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {rcp.paymentMode}{rcp.transactionRef ? ` (${rcp.transactionRef})` : ''}
                            </Typography>
                            <Chip
                              size="small"
                              label={`Collected by: ${rcp.collectedBy || 'Admin Office'}`}
                              sx={{ mt: 0.4, height: 20, fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8' }}
                            />
                          </TableCell>
                          <TableCell>
                            <Typography fontWeight={800} color={rcp.status === 'cancelled' ? '#94A3B8' : '#059669'}>
                              {formatINR(rcp.totalAmount)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={rcp.status === 'cancelled' ? 'Cancelled' : 'Active'}
                              sx={{
                                fontWeight: 700,
                                backgroundColor: rcp.status === 'cancelled' ? '#FEF2F2' : '#ECFDF5',
                                color: rcp.status === 'cancelled' ? '#DC2626' : '#059669'
                              }}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Box display="flex" justifyContent="flex-end" gap={0.6} alignItems="center">
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<ReceiptLongIcon sx={{ fontSize: 14 }} />}
                                onClick={() => onViewReceipt && onViewReceipt(rcp, studentFee)}
                                sx={{ textTransform: 'none', borderRadius: '8px', fontWeight: 600 }}
                              >
                                Receipt
                              </Button>
                              {onEditReceipt && (
                                <IconButton
                                  size="small"
                                  color="primary"
                                  title="Edit Receipt"
                                  onClick={() => {
                                    onClose();
                                    onEditReceipt(rcp);
                                  }}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              )}
                              {rcp.status === 'active' && (
                                <IconButton
                                  size="small"
                                  sx={{ color: '#D97706' }}
                                  title="Cancel / Void Receipt"
                                  onClick={() => handleCancelReceipt(rcp)}
                                >
                                  <CancelIcon fontSize="small" />
                                </IconButton>
                              )}
                              <IconButton
                                size="small"
                                color="error"
                                title="Delete Receipt Permanently"
                                onClick={() => handleDeleteReceipt(rcp)}
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, backgroundColor: '#FFFFFF', borderTop: '1px solid #E2E8F0', flexShrink: 0 }}>
        <Button onClick={onClose} sx={{ fontWeight: 600, textTransform: 'none' }}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default StudentFeeLedgerModal;
