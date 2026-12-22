/* eslint-disable react/prop-types */
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  InputAdornment,
  Select,
  MenuItem,
  Typography,
  Box,
  Paper,
  Checkbox,
  FormControlLabel,
  Alert,
  CircularProgress,
  Divider,
  Chip,
  IconButton,
  ToggleButtonGroup,
  ToggleButton,
  Autocomplete
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import EditIcon from '@mui/icons-material/Edit';
import SchoolIcon from '@mui/icons-material/School';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LocalAtmIcon from '@mui/icons-material/LocalAtm';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import BadgeIcon from '@mui/icons-material/Badge';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import adminTheme from './adminTheme';
import { feeApi } from '../../utils/feeApi';
import { formatINR } from '../../utils/feeReceiptGenerator';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const YEARS = [2025, 2026, 2027, 2028];
const ONLINE_CHANNELS = ['Online', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

const formatDobPassword = (dobVal) => {
  const m = String(dobVal || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}${m[2]}${m[1]}` : '';
};

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const blobToCompressedDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round((img.width || maxDim) * scale);
        canvas.height = Math.round((img.height || maxDim) * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(blob);
  });

const FeeStudentEnrollModal = ({
  open,
  onClose,
  coursePlans = [],
  editStudent = null,
  prefillAdmission = null,
  prefillEnquiry = null,
  pendingEnquiries = [],
  prefillRollNumber = '',
  onSuccess
}) => {
  const isEdit = Boolean(editStudent);
  const now = new Date();
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);

  const [form, setForm] = useState({
    rollNumber: '',
    admissionId: '',
    enquiryId: '',
    coursePlanId: '',
    studentName: '',
    fatherName: '',
    motherName: '',
    phone: '',
    email: '',
    address: '',
    courseName: '',
    shortCode: '',
    session: '2026-2027',
    batchTiming: 'Morning (09:00 AM)',
    admissionDate: now.toISOString().split('T')[0],
    dateOfBirth: '',
    religion: '',
    sex: 'Male',
    aadhaarNumber: '',
    education: '',
    centerName: 'NIICT Janghai',
    photo: '',
    durationMonths: 3,
    admissionFeeTotal: 0,
    admissionFeeDiscount: 0,
    bookFeeTotal: 0,
    bookFeeDiscount: 0,
    monthlyFeeAmount: 0,
    billingStatus: 'active',
    remarks: ''
  });

  // Photo Upload / Drag-Drop / Webcam State
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [webcamOpen, setWebcamOpen] = useState(false);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Initial fee collection options (only on create)
  const [collectNow, setCollectNow] = useState(true);
  const [collectAdm, setCollectAdm] = useState(true);
  const [admPayAmt, setAdmPayAmt] = useState('0');
  const [collectBook, setCollectBook] = useState(true);
  const [bookPayAmt, setBookPayAmt] = useState('0');
  const [collectMonth, setCollectMonth] = useState(false);
  const [monthPayAmt, setMonthPayAmt] = useState('0');
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[now.getMonth()]);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [markBooksIssued, setMarkBooksIssued] = useState(true);

  const [paymentType, setPaymentType] = useState('Cash'); // 'Cash' | 'Online'
  const [onlineChannel, setOnlineChannel] = useState('Online');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(now.toISOString().split('T')[0]);
  const [collectedBy, setCollectedBy] = useState(
    () => localStorage.getItem('niict_fee_collector_name') || 'Admin Office'
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWebcamOpen(false);
  }, []);

  const findMatchingCoursePlan = useCallback(
    (courseStr) => {
      if (!courseStr || !coursePlans.length) return null;
      const q = courseStr.trim().toLowerCase();
      return (
        coursePlans.find((p) => p.courseName.toLowerCase() === q) ||
        coursePlans.find((p) => (p.shortCode || '').toLowerCase() === q) ||
        coursePlans.find(
          (p) =>
            p.courseName.toLowerCase().includes(q) ||
            q.includes((p.shortCode || '').toLowerCase())
        ) ||
        null
      );
    },
    [coursePlans]
  );

  useEffect(() => {
    if (!open) {
      stopWebcam();
      return;
    }
    setError('');
    setIsDraggingPhoto(false);
    const todayIso = new Date().toISOString().split('T')[0];

    if (editStudent) {
      setForm({
        rollNumber: editStudent.rollNumber || '',
        admissionId: editStudent.admissionId || '',
        enquiryId: '',
        coursePlanId: editStudent.coursePlanId || '',
        studentName: editStudent.studentName || '',
        fatherName: editStudent.fatherName || '',
        motherName: editStudent.motherName || '',
        phone: editStudent.phone || '',
        email: editStudent.email || '',
        address: editStudent.address || '',
        courseName: editStudent.courseName || '',
        shortCode: editStudent.shortCode || '',
        session: editStudent.session || '2026-2027',
        batchTiming: editStudent.batchTiming || '',
        admissionDate: editStudent.admissionDate
          ? new Date(editStudent.admissionDate).toISOString().split('T')[0]
          : todayIso,
        dateOfBirth: editStudent.dateOfBirth
          ? new Date(editStudent.dateOfBirth).toISOString().split('T')[0]
          : '',
        religion: editStudent.religion || '',
        sex: editStudent.sex || 'Male',
        aadhaarNumber: editStudent.aadhaarNumber || '',
        education: editStudent.education || '',
        centerName: editStudent.centerName || 'NIICT Janghai',
        photo: editStudent.photo || '',
        durationMonths: editStudent.durationMonths || 3,
        admissionFeeTotal: editStudent.admissionFee?.total ?? 0,
        admissionFeeDiscount: editStudent.admissionFee?.discount ?? 0,
        bookFeeTotal: editStudent.bookFee?.total ?? 0,
        bookFeeDiscount: editStudent.bookFee?.discount ?? 0,
        monthlyFeeAmount: editStudent.monthlyFeeAmount ?? 0,
        billingStatus: editStudent.billingStatus || 'active',
        remarks: editStudent.remarks || ''
      });
      setCollectNow(false);
    } else if (prefillAdmission) {
      const matched = findMatchingCoursePlan(prefillAdmission.course);
      const admAmt = matched?.admissionFee ?? 500;
      const bkAmt = matched?.bookFee ?? 400;
      const monAmt = matched?.monthlyFee ?? 500;

      setForm({
        rollNumber: prefillAdmission.rollNumber || prefillRollNumber || '',
        admissionId: prefillAdmission._id || '',
        enquiryId: '',
        coursePlanId: matched?._id || '',
        studentName: prefillAdmission.name || '',
        fatherName: prefillAdmission.fathersName || '',
        motherName: prefillAdmission.mothersName || '',
        phone: prefillAdmission.phone || '',
        email: prefillAdmission.email || '',
        address: prefillAdmission.address || '',
        courseName: matched ? matched.courseName : (prefillAdmission.course || ''),
        shortCode: matched?.shortCode || '',
        session: '2026-2027',
        batchTiming: 'Morning (09:00 AM)',
        admissionDate: prefillAdmission.dateOfAdmission
          ? new Date(prefillAdmission.dateOfAdmission).toISOString().split('T')[0]
          : todayIso,
        dateOfBirth: prefillAdmission.dateOfBirth
          ? new Date(prefillAdmission.dateOfBirth).toISOString().split('T')[0]
          : '',
        religion: prefillAdmission.religion || '',
        sex: prefillAdmission.sex || 'Male',
        aadhaarNumber: prefillAdmission.aadhaarNumber || '',
        education: prefillAdmission.education || '',
        centerName: prefillAdmission.centerName || 'NIICT Janghai',
        photo: prefillAdmission.image || '',
        durationMonths: matched?.durationMonths || 3,
        admissionFeeTotal: admAmt,
        admissionFeeDiscount: 0,
        bookFeeTotal: bkAmt,
        bookFeeDiscount: 0,
        monthlyFeeAmount: monAmt,
        remarks: 'Imported from Online Admission'
      });
      setCollectNow(true);
      setCollectAdm(true);
      setAdmPayAmt(String(admAmt));
      setCollectBook(true);
      setBookPayAmt(String(bkAmt));
      setCollectMonth(false);
      setMonthPayAmt(String(monAmt));
      setPaymentDate(todayIso);
      setSelectedEnquiry(null);
    } else if (prefillEnquiry) {
      const matched = findMatchingCoursePlan(prefillEnquiry.courseName);
      const admAmt = matched?.admissionFee ?? 500;
      const bkAmt = matched?.bookFee ?? 400;
      const monAmt = matched?.monthlyFee ?? 500;

      setSelectedEnquiry(prefillEnquiry);
      setForm({
        rollNumber: prefillRollNumber || '',
        admissionId: '',
        enquiryId: prefillEnquiry._id || '',
        coursePlanId: matched?._id || '',
        studentName: prefillEnquiry.name || '',
        fatherName: prefillEnquiry.fatherName || '',
        motherName: '',
        phone: prefillEnquiry.phone || '',
        email: '',
        address: prefillEnquiry.address || '',
        courseName: matched ? matched.courseName : (prefillEnquiry.courseName || ''),
        shortCode: matched?.shortCode || '',
        session: '2026-2027',
        batchTiming: 'Morning (09:00 AM)',
        admissionDate: todayIso,
        dateOfBirth: '',
        religion: '',
        sex: 'Male',
        aadhaarNumber: '',
        education: '',
        centerName: 'NIICT Janghai',
        photo: '',
        durationMonths: matched?.durationMonths || 3,
        admissionFeeTotal: admAmt,
        admissionFeeDiscount: 0,
        bookFeeTotal: bkAmt,
        bookFeeDiscount: 0,
        monthlyFeeAmount: monAmt,
        billingStatus: 'active',
        remarks: prefillEnquiry.remarks ? `Enquiry: ${prefillEnquiry.remarks}` : 'Converted from Walk-in Enquiry'
      });
      setCollectNow(true);
      setCollectAdm(true);
      setAdmPayAmt(String(admAmt));
      setCollectBook(true);
      setBookPayAmt(String(bkAmt));
      setCollectMonth(false);
      setMonthPayAmt(String(monAmt));
      setPaymentDate(todayIso);
    } else {
      const defaultPlan = coursePlans[0] || null;
      const admAmt = defaultPlan?.admissionFee ?? 500;
      const bkAmt = defaultPlan?.bookFee ?? 400;
      const monAmt = defaultPlan?.monthlyFee ?? 500;

      setSelectedEnquiry(null);
      setForm({
        rollNumber: prefillRollNumber || '',
        admissionId: '',
        enquiryId: '',
        coursePlanId: defaultPlan?._id || '',
        studentName: '',
        fatherName: '',
        motherName: '',
        phone: '',
        email: '',
        address: '',
        courseName: defaultPlan?.courseName || '',
        shortCode: defaultPlan?.shortCode || '',
        session: '2026-2027',
        batchTiming: 'Morning (09:00 AM)',
        admissionDate: todayIso,
        dateOfBirth: '',
        religion: '',
        sex: 'Male',
        aadhaarNumber: '',
        education: '',
        centerName: 'NIICT Janghai',
        photo: '',
        durationMonths: defaultPlan?.durationMonths || 3,
        admissionFeeTotal: admAmt,
        admissionFeeDiscount: 0,
        bookFeeTotal: bkAmt,
        bookFeeDiscount: 0,
        monthlyFeeAmount: monAmt,
        remarks: ''
      });
      setCollectNow(true);
      setCollectAdm(true);
      setAdmPayAmt(String(admAmt));
      setCollectBook(true);
      setBookPayAmt(String(bkAmt));
      setCollectMonth(false);
      setMonthPayAmt(String(monAmt));
      setSelectedMonth(MONTHS[new Date().getMonth()]);
      setSelectedYear(new Date().getFullYear());
      setMarkBooksIssued(true);
      setPaymentType('Cash');
      setOnlineChannel('Online');
      setTransactionRef('');
      setPaymentDate(todayIso);
      setCollectedBy(localStorage.getItem('niict_fee_collector_name') || 'Admin Office');
    }
  }, [open, editStudent, prefillAdmission, prefillEnquiry, prefillRollNumber, coursePlans, findMatchingCoursePlan, stopWebcam]);

  const uploadPhotoBlob = useCallback(async (blob, customFilename = null) => {
    if (!blob) return;
    if (blob.size > 5 * 1024 * 1024) {
      setError('Student photo size must be less than 5MB.');
      return;
    }
    setUploadingPhoto(true);
    setError('');
    try {
      const mf = new FormData();
      const filename = customFilename || (blob.name ? blob.name : `student_${Date.now()}.jpg`);
      mf.append('image', blob, filename);
      const mr = await fetch(`${API_BASE_URL}/api/upload-image-mongo`, { method: 'POST', body: mf });
      if (mr.ok) {
        const mj = await mr.json();
        if (mj.secure_url) {
          setForm((prev) => ({ ...prev, photo: mj.secure_url }));
          return;
        }
      }
      const fallbackUrl = await blobToCompressedDataUrl(blob);
      setForm((prev) => ({ ...prev, photo: fallbackUrl }));
    } catch {
      try {
        const fallbackUrl = await blobToCompressedDataUrl(blob);
        setForm((prev) => ({ ...prev, photo: fallbackUrl }));
      } catch {
        setError('Photo upload failed. Please choose a JPG or PNG file.');
      }
    } finally {
      setUploadingPhoto(false);
    }
  }, []);

  const handlePhotoFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    uploadPhotoBlob(file);
  };

  const handlePhotoDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      uploadPhotoBlob(file);
    }
  };

  const handleRemovePhoto = () => {
    setForm((prev) => ({ ...prev, photo: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startWebcam = async () => {
    try {
      setError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
      });
      streamRef.current = stream;
      setWebcamOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 150);
    } catch {
      setError('Unable to access camera. Please check camera permission or upload photo file.');
    }
  };

  const captureWebcamPhoto = () => {
    if (!videoRef.current) return;
    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      stopWebcam();
      canvas.toBlob((blob) => {
        if (blob) uploadPhotoBlob(blob, `webcam_student_${Date.now()}.jpg`);
      }, 'image/jpeg', 0.92);
    } catch {
      setError('Failed to capture photo from camera.');
    }
  };

  // Support Ctrl+V paste of copied passport photo while modal is open
  useEffect(() => {
    if (!open) return;
    const handlePaste = (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            uploadPhotoBlob(file, `paste_student_${Date.now()}.jpg`);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [open, uploadPhotoBlob]);

  const handleSelectEnquiry = (enq) => {
    setSelectedEnquiry(enq || null);
    if (!enq) return;
    const matched = findMatchingCoursePlan(enq.courseName);
    const admAmt = matched?.admissionFee ?? form.admissionFeeTotal ?? 500;
    const bkAmt = matched?.bookFee ?? form.bookFeeTotal ?? 400;
    const monAmt = matched?.monthlyFee ?? form.monthlyFeeAmount ?? 500;

    setForm((prev) => ({
      ...prev,
      enquiryId: enq._id || '',
      studentName: enq.name || prev.studentName,
      fatherName: enq.fatherName || prev.fatherName,
      phone: enq.phone || prev.phone,
      address: enq.address || prev.address,
      coursePlanId: matched?._id || prev.coursePlanId,
      courseName: matched ? matched.courseName : (enq.courseName || prev.courseName),
      shortCode: matched?.shortCode || prev.shortCode,
      durationMonths: matched?.durationMonths || prev.durationMonths,
      admissionFeeTotal: admAmt,
      bookFeeTotal: bkAmt,
      monthlyFeeAmount: monAmt,
      remarks: enq.remarks ? `Enquiry: ${enq.remarks}` : prev.remarks
    }));
    setAdmPayAmt(String(admAmt));
    setBookPayAmt(String(bkAmt));
    setMonthPayAmt(String(monAmt));
  };

  const handleCourseSelect = (planId) => {
    const plan = coursePlans.find((p) => p._id === planId);
    if (!plan) return;
    const admAmt = plan.admissionFee || 0;
    const bkAmt = plan.bookFee || 0;
    const monAmt = plan.monthlyFee || 0;

    setForm((prev) => ({
      ...prev,
      coursePlanId: plan._id,
      courseName: plan.courseName,
      shortCode: plan.shortCode || '',
      durationMonths: plan.durationMonths || 3,
      admissionFeeTotal: admAmt,
      bookFeeTotal: bkAmt,
      monthlyFeeAmount: monAmt
    }));
    setAdmPayAmt(String(admAmt));
    setBookPayAmt(String(bkAmt));
    setMonthPayAmt(String(monAmt));
  };

  const initialPayableTotal = useMemo(() => {
    if (!collectNow || isEdit) return 0;
    let total = 0;
    if (collectAdm) total += Math.max(0, Number(admPayAmt) || 0);
    if (collectBook) total += Math.max(0, Number(bookPayAmt) || 0);
    if (collectMonth) total += Math.max(0, Number(monthPayAmt) || 0);
    return total;
  }, [collectNow, isEdit, collectAdm, admPayAmt, collectBook, bookPayAmt, collectMonth, monthPayAmt]);

  const totalCoursePackage = useMemo(() => {
    const adm = Math.max(0, Number(form.admissionFeeTotal) || 0);
    const bk = Math.max(0, Number(form.bookFeeTotal) || 0);
    const mon = Math.max(0, Number(form.monthlyFeeAmount) || 0);
    const dur = Math.max(1, Number(form.durationMonths) || 1);
    return adm + bk + mon * dur;
  }, [form.admissionFeeTotal, form.bookFeeTotal, form.monthlyFeeAmount, form.durationMonths]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.studentName.trim() || !form.phone.trim() || !form.courseName.trim()) {
      setError('Student Name, Mobile Number, and Computer Course are required.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        const updated = await feeApi.updateStudent(editStudent._id, {
          studentName: form.studentName,
          fatherName: form.fatherName,
          motherName: form.motherName,
          phone: form.phone,
          email: form.email,
          address: form.address,
          batchTiming: form.batchTiming,
          session: form.session,
          dateOfBirth: form.dateOfBirth || null,
          religion: form.religion,
          sex: form.sex,
          aadhaarNumber: form.aadhaarNumber,
          education: form.education,
          centerName: form.centerName,
          photo: form.photo,
          remarks: form.remarks,
          durationMonths: Number(form.durationMonths),
          admissionFeeTotal: Number(form.admissionFeeTotal),
          admissionFeeDiscount: Number(form.admissionFeeDiscount),
          bookFeeTotal: Number(form.bookFeeTotal),
          bookFeeDiscount: Number(form.bookFeeDiscount),
          monthlyFeeAmount: Number(form.monthlyFeeAmount),
          billingStatus: form.billingStatus
        });
        onSuccess && onSuccess({ studentFee: updated, receipt: null, mode: 'edit' });
      } else {
        const initialItems = [];
        if (collectNow) {
          const aAmt = Math.max(0, Number(admPayAmt) || 0);
          const bAmt = Math.max(0, Number(bookPayAmt) || 0);
          const mAmt = Math.max(0, Number(monthPayAmt) || 0);

          if (collectAdm && aAmt > 0) {
            initialItems.push({ category: 'admission', amount: aAmt, discount: 0 });
          }
          if (collectBook && bAmt > 0) {
            initialItems.push({ category: 'book', amount: bAmt, discount: 0, markBooksIssued });
          }
          if (collectMonth && mAmt > 0) {
            const monthLabel = `${selectedMonth} ${selectedYear}`;
            initialItems.push({
              category: 'monthly',
              monthLabel,
              label: `Monthly Tuition Fee - ${monthLabel}`,
              amount: mAmt,
              discount: 0
            });
          }
        }

        if (collectNow && initialItems.length > 0 && !collectedBy.trim()) {
          setError('Please enter the name of the person collecting the fee (Collected By).');
          setSubmitting(false);
          return;
        }
        const collectorName = collectedBy.trim() || 'Admin Office';
        if (collectNow && initialItems.length > 0) {
          localStorage.setItem('niict_fee_collector_name', collectorName);
        }

        const effectiveMode = paymentType === 'Cash' ? 'Cash' : onlineChannel;

        const payload = {
          ...form,
          admissionId: form.admissionId || null,
          enquiryId: form.enquiryId || null,
          coursePlanId: form.coursePlanId || null,
          durationMonths: Number(form.durationMonths) || 3,
          admissionFeeTotal: Number(form.admissionFeeTotal) || 0,
          admissionFeeDiscount: Number(form.admissionFeeDiscount) || 0,
          bookFeeTotal: Number(form.bookFeeTotal) || 0,
          bookFeeDiscount: Number(form.bookFeeDiscount) || 0,
          monthlyFeeAmount: Number(form.monthlyFeeAmount) || 0,
          initialPayment: initialItems.length > 0
            ? {
                items: initialItems,
                paymentMode: effectiveMode,
                transactionRef,
                paymentDate: paymentDate || form.admissionDate,
                collectedBy: collectorName,
                remarks: 'Fee at Enrollment'
              }
            : null
        };

        const res = await feeApi.createStudent(payload);
        onSuccess &&
          onSuccess({
            studentFee: res.studentFee,
            receipt: res.receipt,
            examCandidate: res.examCandidate,
            mode: 'create'
          });
      }
      stopWebcam();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save student fee account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      fullScreen
      scroll="paper"
      PaperProps={{
        component: 'form',
        onSubmit: handleSubmit,
        sx: {
          backgroundColor: '#E2E8F0',
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      {/* Top Official Header Band */}
      <DialogTitle
        sx={{
          background: 'linear-gradient(135deg, #0F2B6B 0%, #1E3A8A 55%, #2563EB 100%)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          py: 1.8,
          px: 3,
          borderBottom: '3px solid #F59E0B',
          flexShrink: 0
        }}
      >
        <Box display="flex" alignItems="center" gap={1.5}>
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: '12px',
              bgcolor: 'rgba(255,255,255,0.16)',
              border: '1.5px solid rgba(255,255,255,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isEdit ? <EditIcon sx={{ color: '#FDE68A' }} /> : <PersonAddIcon sx={{ color: '#FDE68A' }} />}
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF', lineHeight: 1.15 }}>
              {isEdit ? 'Edit Student Admission & Course Plan' : 'New Student Admission Form'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#DBEAFE', display: 'block', mt: 0.2 }}>
              {isEdit
                ? `Official Roll No: ${editStudent.rollNumber}`
                : 'NIICT Computer Institute Janghai — Complete Details, Photo & Fee Enrollment'}
            </Typography>
          </Box>
        </Box>
        <Box display="flex" alignItems="center" gap={1.2}>
          <Chip
            size="small"
            icon={<VerifiedUserOutlinedIcon sx={{ fontSize: 15, color: '#FDE68A !important' }} />}
            label={`Session ${form.session || '2026-2027'}`}
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              fontWeight: 800,
              bgcolor: 'rgba(255,255,255,0.15)',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.3)'
            }}
          />
          <IconButton onClick={() => !submitting && onClose()} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.1)', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      {/* Form Body — Full-Page Centered A4 Sheet */}
      <DialogContent sx={{ p: { xs: 1.5, sm: 3 }, backgroundColor: '#CBD5E1', overflowY: 'auto', flex: '1 1 auto' }}>
        <Box
          sx={{
            width: '100%',
            maxWidth: '1040px',
            mx: 'auto',
            p: { xs: 1.5, sm: 3 },
            borderRadius: '8px',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 18px 45px rgba(15, 23, 42, 0.18)'
          }}
        >
        <Box
          sx={{
            p: { xs: 1.5, sm: 2.2 },
            borderRadius: '14px',
            border: '2px solid #0F172A',
            backgroundColor: '#FFFFFF',
            boxShadow: 'inset 0 0 0 1px #CBD5E1'
          }}
        >
          {/* Official Form Sub-Header Strip */}
          <Box
            sx={{
              mb: 2.2,
              pb: 1.4,
              borderBottom: '2px dashed #CBD5E1',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1
            }}
          >
            <Box>
              <Typography variant="caption" fontWeight={900} color="#1E3A8A" sx={{ letterSpacing: '0.08em', display: 'block' }}>
                OFFICIAL A4 ADMISSION &amp; ENROLLMENT SHEET (210mm &times; 297mm)
              </Typography>
              <Typography variant="caption" color="#64748B">
                Center: <strong>{form.centerName || 'NIICT Janghai'}</strong> &bull; Fill required fields marked with <strong style={{ color: '#DC2626' }}>*</strong>
              </Typography>
            </Box>
            <Box display="flex" gap={1} flexWrap="wrap">
              <Chip
                size="small"
                label="A4 Size"
                sx={{ fontWeight: 800, bgcolor: '#F1F5F9', color: '#0F172A', border: '1px solid #94A3B8' }}
              />
              <Chip
                size="small"
                label={form.rollNumber ? `Reg No: ${form.rollNumber}` : 'Reg No: Auto 8-Digit'}
                sx={{ fontWeight: 800, bgcolor: '#EFF6FF', color: '#1D4ED8', border: '1px solid #93C5FD' }}
              />
              <Chip
                size="small"
                label={`Course Package: ${formatINR(totalCoursePackage)}`}
                sx={{ fontWeight: 800, bgcolor: '#F0FDF4', color: '#15803D', border: '1px solid #86EFAC' }}
              />
            </Box>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2.2, borderRadius: '12px', border: '1px solid #FCA5A5' }}>
              {error}
            </Alert>
          )}

          {/* Auto-Fill from Walk-in Enquiry Banner */}
          {!isEdit && pendingEnquiries.length > 0 && (
            <Paper
              elevation={0}
              sx={{
                p: 1.8,
                mb: 2.2,
                borderRadius: '14px',
                border: '1.5px dashed #3B82F6',
                backgroundColor: '#EFF6FF'
              }}
            >
              <Typography variant="caption" fontWeight={800} color="#1E3A8A" display="block" mb={1}>
                AUTO-FILL FROM WALK-IN ENQUIRY ({pendingEnquiries.length} Pending)
              </Typography>
              <Autocomplete
                options={pendingEnquiries}
                value={selectedEnquiry}
                onChange={(e, val) => handleSelectEnquiry(val)}
                getOptionLabel={(opt) =>
                  opt ? `${opt.name} — ${opt.phone} • ${opt.courseName}${opt.address ? ` (${opt.address})` : ''}` : ''
                }
                isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                    label="Select Walk-in Enquiry Student to Auto-Fill..."
                    placeholder="Type name, mobile, address, or course..."
                    sx={adminTheme.inputSx}
                  />
                )}
              />
            </Paper>
          )}

          {/* TOP SPLIT: LEFT (Student Personal Details Card) + RIGHT (Bordered Passport Photo Frame Card) */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '8.4fr 3.6fr' },
              gap: 2.2,
              mb: 2.2,
              alignItems: 'stretch'
            }}
          >
            {/* 1. Student Details Card with Strong Border */}
            <Paper
              elevation={0}
              sx={{
                p: 2.2,
                borderRadius: '16px',
                border: '1.5px solid #94A3B8',
                borderTop: '4px solid #1E3A8A',
                backgroundColor: '#FFFFFF'
              }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={800}
                color="#0F2B6B"
                mb={1.8}
                pb={1}
                sx={{ borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: 1 }}
              >
                <PersonOutlineIcon sx={{ fontSize: 19, color: '#2563EB' }} />
                1. Student Personal Details (छात्र व्यक्तिगत विवरण)
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
                  gap: 1.8
                }}
              >
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Reg / Roll No (Auto 8-Digit)"
                  value={form.rollNumber}
                  onChange={(e) => setForm({ ...form, rollNumber: e.target.value.toUpperCase() })}
                  disabled={isEdit}
                  placeholder="Auto 8-Digit (e.g. 20260001)"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <BadgeIcon sx={{ fontSize: 17, color: '#64748B' }} />
                      </InputAdornment>
                    )
                  }}
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  type="date"
                  label="Admission Date"
                  InputLabelProps={{ shrink: true }}
                  value={form.admissionDate}
                  onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
                  disabled={isEdit}
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Session"
                  value={form.session}
                  onChange={(e) => setForm({ ...form, session: e.target.value })}
                />

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Student Full Name"
                  placeholder="Enter candidate full name"
                  value={form.studentName}
                  onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                  required
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Father's Name"
                  placeholder="Enter father's name"
                  value={form.fatherName}
                  onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Mother's Name"
                  placeholder="Enter mother's name"
                  value={form.motherName}
                  onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                />

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Mobile Number"
                  placeholder="10-digit mobile"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                  required
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <PhoneAndroidIcon sx={{ fontSize: 17, color: '#64748B' }} />
                      </InputAdornment>
                    )
                  }}
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  type="date"
                  label="Date of Birth"
                  InputLabelProps={{ shrink: true }}
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  helperText={
                    form.dateOfBirth
                      ? `Exam Password: ${formatDobPassword(form.dateOfBirth)}`
                      : 'Also used as Exam Password (DDMMYYYY)'
                  }
                />
                <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                  <InputLabel>Sex</InputLabel>
                  <Select value={form.sex} label="Sex" onChange={(e) => setForm({ ...form, sex: e.target.value })}>
                    <MenuItem value="Male">Male</MenuItem>
                    <MenuItem value="Female">Female</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Religion"
                  placeholder="e.g. Hindu / Muslim"
                  value={form.religion}
                  onChange={(e) => setForm({ ...form, religion: e.target.value })}
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Qualification"
                  placeholder="e.g. 10th / 12th / BA"
                  value={form.education}
                  onChange={(e) => setForm({ ...form, education: e.target.value })}
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Aadhaar No. (12 Digits)"
                  placeholder="Optional 12-digit ID"
                  value={form.aadhaarNumber}
                  onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, '').slice(0, 12) })}
                />

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Batch / Timing"
                  value={form.batchTiming}
                  onChange={(e) => setForm({ ...form, batchTiming: e.target.value })}
                  placeholder="e.g. Morning 09:00 AM"
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Center Name"
                  value={form.centerName}
                  onChange={(e) => setForm({ ...form, centerName: e.target.value })}
                />
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Email (Optional)"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />

                <Box sx={{ gridColumn: { xs: 'span 1', sm: '1 / -1' } }}>
                  <TextField
                    sx={adminTheme.inputSx}
                    fullWidth
                    size="small"
                    label="Permanent Address"
                    placeholder="Village / Post / Town / District"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <HomeOutlinedIcon sx={{ fontSize: 18, color: '#64748B' }} />
                        </InputAdornment>
                      )
                    }}
                  />
                </Box>
              </Box>
            </Paper>

            {/* Right: Dedicated Bordered Passport Photo Studio Card */}
            <Paper
              elevation={0}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingPhoto(true);
              }}
              onDragLeave={() => setIsDraggingPhoto(false)}
              onDrop={handlePhotoDrop}
              sx={{
                p: 2.2,
                borderRadius: '16px',
                border: isDraggingPhoto
                  ? '2px dashed #2563EB'
                  : '1.5px solid #94A3B8',
                borderTop: '4px solid #F59E0B',
                backgroundColor: isDraggingPhoto ? '#EFF6FF' : '#FFFDF7',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                textAlign: 'center'
              }}
            >
              <Box width="100%">
                <Typography
                  variant="subtitle2"
                  fontWeight={800}
                  color="#92400E"
                  mb={1.5}
                  pb={1}
                  sx={{ borderBottom: '1px solid #FDE68A' }}
                >
                  Student Photo (पासपोर्ट फोटो)
                </Typography>

                {/* Passport Frame Box with Inner Mat Border */}
                <Box
                  onClick={() => !uploadingPhoto && fileInputRef.current && fileInputRef.current.click()}
                  sx={{
                    width: 152,
                    height: 186,
                    mx: 'auto',
                    p: 0.6,
                    borderRadius: '14px',
                    border: form.photo ? '2.5px solid #2563EB' : '2px dashed #94A3B8',
                    backgroundColor: '#FFFFFF',
                    boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    position: 'relative',
                    cursor: 'pointer',
                    transition: 'border-color 0.2s ease, transform 0.15s ease',
                    '&:hover': { borderColor: '#2563EB', transform: 'translateY(-1px)' }
                  }}
                >
                  {uploadingPhoto ? (
                    <Box display="flex" flexDirection="column" alignItems="center" gap={1}>
                      <CircularProgress size={28} />
                      <Typography variant="caption" color="#2563EB" fontWeight={700}>
                        Uploading...
                      </Typography>
                    </Box>
                  ) : form.photo ? (
                    <>
                      <img
                        src={form.photo}
                        alt="Student"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: '10px',
                          border: '1px solid #CBD5E1'
                        }}
                      />
                      <Chip
                        size="small"
                        icon={<CheckCircleIcon sx={{ fontSize: 13, color: '#fff !important' }} />}
                        label="Added"
                        sx={{
                          position: 'absolute',
                          bottom: 8,
                          right: 8,
                          height: 20,
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          bgcolor: '#059669',
                          color: '#FFFFFF'
                        }}
                      />
                    </>
                  ) : (
                    <Box px={1.2}>
                      <PhotoCameraIcon sx={{ fontSize: 38, color: '#94A3B8', mb: 0.8 }} />
                      <Typography variant="caption" fontWeight={800} color="#334155" display="block">
                        Click or Drop Photo
                      </Typography>
                      <Typography variant="caption" color="#64748B" sx={{ fontSize: '0.68rem', display: 'block', mt: 0.3 }}>
                        Passport Size (JPG / PNG)
                      </Typography>
                    </Box>
                  )}
                </Box>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileChange}
                  style={{ display: 'none' }}
                />

                {/* Photo Action Buttons */}
                <Box display="flex" gap={0.8} justifyContent="center" flexWrap="wrap" mt={1.8}>
                  <Button
                    variant="contained"
                    size="small"
                    disabled={uploadingPhoto}
                    startIcon={<CloudUploadIcon sx={{ fontSize: 16 }} />}
                    onClick={() => fileInputRef.current && fileInputRef.current.click()}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      borderRadius: '10px',
                      backgroundColor: '#D97706',
                      '&:hover': { backgroundColor: '#B45309' }
                    }}
                  >
                    {form.photo ? 'Change Photo' : 'Upload Photo'}
                  </Button>

                  <Button
                    variant="outlined"
                    size="small"
                    disabled={uploadingPhoto}
                    startIcon={<PhotoCameraIcon sx={{ fontSize: 16 }} />}
                    onClick={startWebcam}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      borderRadius: '10px',
                      borderColor: '#D97706',
                      color: '#B45309',
                      '&:hover': { borderColor: '#B45309', backgroundColor: '#FEF3C7' }
                    }}
                  >
                    Camera
                  </Button>

                  {form.photo && (
                    <Button
                      variant="outlined"
                      size="small"
                      color="error"
                      startIcon={<DeleteOutlineIcon sx={{ fontSize: 16 }} />}
                      onClick={handleRemovePhoto}
                      sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.76rem', borderRadius: '10px' }}
                    >
                      Remove
                    </Button>
                  )}
                </Box>

                {/* Live Webcam Box */}
                {webcamOpen && (
                  <Box
                    sx={{
                      mt: 1.5,
                      p: 1.4,
                      borderRadius: '12px',
                      border: '2px solid #D97706',
                      backgroundColor: '#1E293B',
                      color: '#fff'
                    }}
                  >
                    <Box sx={{ width: '100%', height: 150, borderRadius: '8px', overflow: 'hidden', bgcolor: '#000', mb: 1 }}>
                      <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </Box>
                    <Box display="flex" gap={1} justifyContent="center">
                      <Button size="small" variant="contained" onClick={captureWebcamPhoto} sx={{ bgcolor: '#059669', textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}>
                        Capture
                      </Button>
                      <Button size="small" variant="outlined" onClick={stopWebcam} sx={{ borderColor: '#94A3B8', color: '#E2E8F0', textTransform: 'none', borderRadius: '8px' }}>
                        Cancel
                      </Button>
                    </Box>
                  </Box>
                )}
              </Box>

              {/* Quick Tip Box */}
              <Box
                sx={{
                  mt: 2,
                  p: 1.2,
                  width: '100%',
                  borderRadius: '10px',
                  backgroundColor: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  textAlign: 'left'
                }}
              >
                <Typography variant="caption" fontWeight={800} color="#92400E" display="flex" alignItems="center" gap={0.5}>
                  <LightbulbOutlinedIcon sx={{ fontSize: 15 }} /> Quick Photo Tip
                </Typography>
                <Typography variant="caption" color="#78350F" display="block" sx={{ fontSize: '0.7rem', lineHeight: 1.35, mt: 0.2 }}>
                  Drag &amp; drop a photo here, use live Camera, or press <strong>Ctrl+V</strong> to paste directly!
                </Typography>
              </Box>
            </Paper>
          </Box>

          {/* 2. Course & Fee Rates Card with Strong Border */}
          <Paper
            elevation={0}
            sx={{
              p: 2.2,
              mb: 2.2,
              borderRadius: '16px',
              border: '1.5px solid #94A3B8',
              borderTop: '4px solid #0284C7',
              backgroundColor: '#FFFFFF'
            }}
          >
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              mb={1.8}
              pb={1}
              flexWrap="wrap"
              gap={1}
              sx={{ borderBottom: '1px solid #E2E8F0' }}
            >
              <Typography variant="subtitle2" fontWeight={800} color="#0F172A" display="flex" alignItems="center" gap={1}>
                <SchoolIcon sx={{ fontSize: 19, color: '#0284C7' }} />
                2. Computer Course &amp; Fee Rates (कोर्स एवं फीस दर)
              </Typography>
              <Chip
                size="small"
                label={`Full Course Total: ${formatINR(totalCoursePackage)}`}
                sx={{ fontWeight: 800, bgcolor: '#E0F2FE', color: '#0369A1', border: '1px solid #7DD3FC' }}
              />
            </Box>

            <Box display="flex" flexDirection="column" gap={1.8}>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: isEdit ? '1fr' : '2fr 1fr' },
                  gap: 1.8
                }}
              >
                {!isEdit && (
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <InputLabel>Select Computer Course</InputLabel>
                    <Select
                      value={form.coursePlanId}
                      label="Select Computer Course"
                      onChange={(e) => handleCourseSelect(e.target.value)}
                    >
                      {coursePlans.map((plan) => (
                        <MenuItem key={plan._id} value={plan._id}>
                          {plan.courseName} ({plan.durationMonths} Months &bull; Monthly {formatINR(plan.monthlyFee)})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  label="Course Title"
                  value={form.courseName}
                  onChange={(e) => setForm({ ...form, courseName: e.target.value })}
                  disabled={isEdit}
                  required
                />
              </Box>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: isEdit ? 'repeat(5, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))' },
                  gap: 1.8
                }}
              >
                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  type="number"
                  label="Duration (Months)"
                  inputProps={{ min: 1, max: 48 }}
                  value={form.durationMonths}
                  onChange={(e) => setForm({ ...form, durationMonths: e.target.value })}
                  required
                />

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  type="number"
                  label="Admission Fee (₹)"
                  inputProps={{ min: 0 }}
                  value={form.admissionFeeTotal}
                  onChange={(e) => {
                    setForm({ ...form, admissionFeeTotal: e.target.value });
                    setAdmPayAmt(e.target.value);
                  }}
                />

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  type="number"
                  label="Book / Kit Fee (₹)"
                  inputProps={{ min: 0 }}
                  value={form.bookFeeTotal}
                  onChange={(e) => {
                    setForm({ ...form, bookFeeTotal: e.target.value });
                    setBookPayAmt(e.target.value);
                  }}
                />

                <TextField
                  sx={adminTheme.inputSx}
                  fullWidth
                  size="small"
                  type="number"
                  label="Monthly Fee (₹)"
                  inputProps={{ min: 0 }}
                  value={form.monthlyFeeAmount}
                  onChange={(e) => {
                    setForm({ ...form, monthlyFeeAmount: e.target.value });
                    setMonthPayAmt(e.target.value);
                  }}
                />

                {isEdit && (
                  <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                    <InputLabel>Monthly Billing Status</InputLabel>
                    <Select
                      value={form.billingStatus || 'active'}
                      label="Monthly Billing Status"
                      onChange={(e) => setForm({ ...form, billingStatus: e.target.value })}
                    >
                      <MenuItem value="active">Active (Include in Monthly Billing)</MenuItem>
                      <MenuItem value="completed">Course Completed</MenuItem>
                      <MenuItem value="paused">Paused / On Leave</MenuItem>
                      <MenuItem value="dropped">Dropped / Left Institute</MenuItem>
                    </Select>
                  </FormControl>
                )}
              </Box>
            </Box>
          </Paper>

          {/* 3. Optional Instant Fee Collection & Receipt Card */}
          {!isEdit && (
            <Paper
              elevation={0}
              sx={{
                p: 2.2,
                borderRadius: '16px',
                border: collectNow ? '1.5px solid #10B981' : '1.5px solid #94A3B8',
                borderTop: `4px solid ${collectNow ? '#059669' : '#64748B'}`,
                backgroundColor: collectNow ? '#F0FDF4' : '#FFFFFF'
              }}
            >
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={collectNow}
                      onChange={(e) => setCollectNow(e.target.checked)}
                      color="success"
                    />
                  }
                  label={
                    <Typography variant="subtitle2" fontWeight={800} color="#065F46">
                      3. Collect Fee &amp; Generate Receipt Now (अभी फीस जमा करें व रसीद बनाएं)
                    </Typography>
                  }
                />
                {collectNow && (
                  <Chip
                    icon={<ReceiptLongIcon sx={{ fontSize: 16 }} />}
                    label={`Collecting Now: ${formatINR(initialPayableTotal)}`}
                    color="success"
                    size="small"
                    sx={{ fontWeight: 800 }}
                  />
                )}
              </Box>

              {collectNow && (
                <>
                  <Divider sx={{ my: 1.5, borderColor: '#A7F3D0' }} />
                  <Box display="flex" flexDirection="column" gap={1.8}>
                    {/* Admission Fee + Book Fee side by side */}
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                        gap: 1.8,
                        alignItems: 'start'
                      }}
                    >
                      <Box sx={{ p: 1.5, borderRadius: '12px', background: '#FFFFFF', border: '1.5px solid #CBD5E1' }}>
                        <FormControlLabel
                          control={<Checkbox checked={collectAdm} onChange={(e) => setCollectAdm(e.target.checked)} color="success" size="small" />}
                          label={<Typography variant="body2" fontWeight={700}>Admission Fee (एडमिशन फीस)</Typography>}
                        />
                        {collectAdm && (
                          <TextField
                            sx={{ ...adminTheme.inputSx, mt: 1 }}
                            fullWidth
                            size="small"
                            type="number"
                            label="Admission Amount (₹)"
                            inputProps={{ min: 0 }}
                            value={admPayAmt}
                            onChange={(e) => setAdmPayAmt(e.target.value)}
                          />
                        )}
                      </Box>

                      <Box sx={{ p: 1.5, borderRadius: '12px', background: '#FFFFFF', border: '1.5px solid #CBD5E1' }}>
                        <FormControlLabel
                          control={<Checkbox checked={collectBook} onChange={(e) => setCollectBook(e.target.checked)} color="success" size="small" />}
                          label={<Typography variant="body2" fontWeight={700}>Book / Study Kit Fee (किताब फीस)</Typography>}
                        />
                        {collectBook && (
                          <Box mt={1}>
                            <TextField
                              sx={adminTheme.inputSx}
                              fullWidth
                              size="small"
                              type="number"
                              label="Book Amount (₹)"
                              inputProps={{ min: 0 }}
                              value={bookPayAmt}
                              onChange={(e) => setBookPayAmt(e.target.value)}
                            />
                            <FormControlLabel
                              control={<Checkbox checked={markBooksIssued} onChange={(e) => setMarkBooksIssued(e.target.checked)} color="primary" size="small" />}
                              label={<Typography variant="caption" fontWeight={700}>Books Issued ✓</Typography>}
                            />
                          </Box>
                        )}
                      </Box>
                    </Box>

                    {/* Monthly Fee + Month Picker */}
                    <Box sx={{ p: 1.5, borderRadius: '12px', background: '#FFFFFF', border: '1.5px solid #CBD5E1' }}>
                      <FormControlLabel
                        control={<Checkbox checked={collectMonth} onChange={(e) => setCollectMonth(e.target.checked)} color="success" size="small" />}
                        label={<Typography variant="body2" fontWeight={700}>Monthly Fee (किस मंथ की फीस जमा हो रही है)</Typography>}
                      />
                      {collectMonth && (
                        <Box
                          sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
                            gap: 1.5,
                            mt: 1
                          }}
                        >
                          <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                            <InputLabel>Month</InputLabel>
                            <Select value={selectedMonth} label="Month" onChange={(e) => setSelectedMonth(e.target.value)}>
                              {MONTHS.map((m) => (
                                <MenuItem key={m} value={m}>{m}</MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                          <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                            <InputLabel>Year</InputLabel>
                            <Select value={selectedYear} label="Year" onChange={(e) => setSelectedYear(e.target.value)}>
                              {YEARS.map((y) => (
                                <MenuItem key={y} value={y}>{y}</MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                          <TextField
                            sx={adminTheme.inputSx}
                            fullWidth
                            size="small"
                            type="number"
                            label="Monthly Amount (₹)"
                            inputProps={{ min: 0 }}
                            value={monthPayAmt}
                            onChange={(e) => setMonthPayAmt(e.target.value)}
                          />
                        </Box>
                      )}
                    </Box>

                    {/* Payment Date, Mode (Cash / Online), Collector */}
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
                        gap: 1.6,
                        alignItems: 'center'
                      }}
                    >
                      <TextField
                        sx={adminTheme.inputSx}
                        fullWidth
                        size="small"
                        type="date"
                        label="Fee Payment Date"
                        InputLabelProps={{ shrink: true }}
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        required={collectNow && initialPayableTotal > 0}
                      />

                      <ToggleButtonGroup
                        exclusive
                        fullWidth
                        size="small"
                        value={paymentType}
                        onChange={(e, v) => v && setPaymentType(v)}
                        sx={{
                          height: 42,
                          p: 0.35,
                          backgroundColor: '#F1F5F9',
                          borderRadius: '12px',
                          border: '1.25px solid #CBD5E1',
                          '& .MuiToggleButtonGroup-grouped': {
                            border: 0,
                            borderRadius: '9px !important',
                            textTransform: 'none',
                            fontWeight: 700
                          }
                        }}
                      >
                        <ToggleButton value="Cash" sx={{ '&.Mui-selected': { backgroundColor: '#059669', color: '#fff', '&:hover': { backgroundColor: '#047857' } } }}>
                          <LocalAtmIcon sx={{ fontSize: 16, mr: 0.6 }} /> Cash
                        </ToggleButton>
                        <ToggleButton value="Online" sx={{ '&.Mui-selected': { backgroundColor: '#2563EB', color: '#fff', '&:hover': { backgroundColor: '#1D4ED8' } } }}>
                          <SmartphoneIcon sx={{ fontSize: 16, mr: 0.6 }} /> Online
                        </ToggleButton>
                      </ToggleButtonGroup>

                      <TextField
                        sx={adminTheme.inputSx}
                        fullWidth
                        size="small"
                        label="Collected By"
                        placeholder="e.g. Ramesh Sir / Admin"
                        value={collectedBy}
                        onChange={(e) => setCollectedBy(e.target.value)}
                        required={collectNow && initialPayableTotal > 0}
                      />
                    </Box>

                    {paymentType === 'Online' && (
                      <Box
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', sm: '1fr 2fr' },
                          gap: 1.6
                        }}
                      >
                        <FormControl fullWidth size="small" sx={adminTheme.inputSx}>
                          <InputLabel>Online Channel</InputLabel>
                          <Select value={onlineChannel} label="Online Channel" onChange={(e) => setOnlineChannel(e.target.value)}>
                            {ONLINE_CHANNELS.map((c) => (
                              <MenuItem key={c} value={c}>{c}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                        <TextField
                          sx={adminTheme.inputSx}
                          fullWidth
                          size="small"
                          label="UTR / Transaction Ref No. (Optional)"
                          value={transactionRef}
                          onChange={(e) => setTransactionRef(e.target.value)}
                        />
                      </Box>
                    )}
                  </Box>
                </>
              )}
            </Paper>
          )}
        </Box>
        </Box>
      </DialogContent>

      {/* Bottom Action Footer */}
      <DialogActions sx={{ px: 3, py: 2, background: '#FFFFFF', borderTop: '2px solid #E2E8F0', justifyContent: 'space-between', flexShrink: 0, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="caption" color="#64748B" fontWeight={600} sx={{ display: { xs: 'none', sm: 'block' } }}>
          {form.photo ? '✓ Student photo attached for A4 Admission Form & ID Card' : 'A4 Official Format (210mm) • Attach photo above for Print'}
        </Typography>
        <Box display="flex" gap={1.2} ml="auto" flexWrap="wrap">
          <Button onClick={() => !submitting && onClose()} sx={{ color: '#64748B', fontWeight: 700, textTransform: 'none', borderRadius: '10px', px: 2.2 }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || uploadingPhoto}
            sx={{
              background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
              color: '#fff',
              fontWeight: 800,
              textTransform: 'none',
              borderRadius: '12px',
              px: 3,
              py: 1,
              boxShadow: '0 6px 16px rgba(37, 99, 235, 0.28)'
            }}
          >
            {submitting ? (
              <CircularProgress size={20} sx={{ color: '#fff' }} />
            ) : isEdit ? (
              'Save Changes'
            ) : collectNow && initialPayableTotal > 0 ? (
              `Save Student & Receipt (${formatINR(initialPayableTotal)})`
            ) : (
              'Save New Student'
            )}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default FeeStudentEnrollModal;
