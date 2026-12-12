import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle, Building2, Users, TrendingUp, Shield,
  Phone, Mail, MapPin, AlertCircle, ArrowRight, Star, Award,
  Clock, Lock, ChevronRight, FileText, Sparkles, BadgeCheck,
  HeartHandshake, Landmark, Monitor, Wifi, Eye, EyeOff,
  Search, ShieldCheck, LogIn, UserPlus, XCircle
} from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const steps = ['Institute & Lab', 'Contact Info', 'Address', 'Credentials', 'Terms'];

const benefits = [
  { icon: <BadgeCheck size={24} />, title: 'Trusted Brand & Center Code', desc: 'Operate as an official NIICT Authorised Training Centre with a verified Center Code.', color: 'bg-blue-50 text-blue-700' },
  { icon: <Monitor size={24} />, title: 'Complete Center ERP Panel', desc: 'Dedicated Center Login to manage student admissions, fees, marks, ID cards & certificates.', color: 'bg-purple-50 text-purple-700' },
  { icon: <Landmark size={24} />, title: '350+ Job-Ready Courses', desc: 'Offer DCA, ADCA, CCC, Tally Prime, O-Level, DTP, Python, Web Dev & vocational courses.', color: 'bg-teal-50 text-teal-700' },
  { icon: <HeartHandshake size={24} />, title: 'Training & Academic Support', desc: 'Full syllabus, exam papers, study notes, and center setup guidance from NIICT HO.', color: 'bg-green-50 text-green-700' },
  { icon: <Shield size={24} />, title: 'ISO 9001:2015 Certified', desc: 'QR-verifiable student marksheets, admit cards, and certificates recognized nationwide.', color: 'bg-red-50 text-red-700' },
  { icon: <TrendingUp size={24} />, title: 'High ROI & Low Setup Cost', desc: 'Start your own computer institute franchise with transparent fees and fast approvals.', color: 'bg-orange-50 text-orange-700' },
];

const computerCenterRequirements = [
  { label: 'Space Required', value: 'Min. 400 – 800 Sq. Ft.', note: 'Theory classroom + Computer lab area' },
  { label: 'Computer Lab', value: 'Min. 5 – 10 Computers', note: 'Desktop / Laptop systems with internet' },
  { label: 'Faculty & Staff', value: '1+ Computer Instructor', note: 'Plus reception / counseling support' },
  { label: 'Documents (KYC)', value: 'PAN / Aadhaar & Address Proof', note: 'Institute & Director verification' },
];

/* eslint-disable react/prop-types */
const InputField = ({ label, error, children, required }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    <AnimatePresence>
      {error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
          <AlertCircle size={12} />{error}
        </motion.p>
      )}
    </AnimatePresence>
  </div>
);

const inputClass = (error) =>
  `w-full px-4 py-2.5 border rounded-lg text-gray-900 text-sm outline-none transition-all focus:ring-2 focus:ring-[#1a237e]/30 focus:border-[#1a237e] ${error ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-gray-50 hover:border-gray-300'}`;

function Franchise() {
  const location = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    instituteName: '', ownerName: '', dob: '', pan: '', gst: '',
    totalComputers: '5', centerAreaSqFt: '500', staffCount: '2',
    hasInternet: true, hasProjector: false,
    contact1: '', contact2: '', whatsapp: '', email: '',
    ownerAddress: '', instituteAddress: '', pinCode: '', district: '', state: '',
    password: '', confirmPassword: '', agree1: false, agree2: false
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  // Track Application Status state
  const [statusQuery, setStatusQuery] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusResult, setStatusResult] = useState(null);
  const [statusError, setStatusError] = useState('');

  // Verify Center state
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (location.hash === '#registration-form') {
      setTimeout(() => scrollToSection('registration-form'), 120);
    } else if (location.hash === '#track-verify') {
      setTimeout(() => scrollToSection('track-verify'), 120);
    }
  }, [location.hash]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateStep = (step) => {
    const e = {};
    if (step === 0) {
      if (!formData.instituteName.trim()) e.instituteName = 'Institute name is required';
      if (!formData.ownerName.trim()) e.ownerName = 'Owner / Director name is required';
    }
    if (step === 1) {
      if (!formData.contact1.trim()) e.contact1 = 'Primary contact is required';
      else if (!/^[6-9]\d{9}$/.test(formData.contact1.trim())) e.contact1 = 'Enter valid 10-digit mobile number';
      if (!formData.email.trim()) e.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(formData.email.trim())) e.email = 'Invalid email address';
    }
    if (step === 2) {
      if (!formData.instituteAddress.trim()) e.instituteAddress = 'Institute address is required';
      if (!formData.pinCode.trim()) e.pinCode = 'Pin code is required';
      else if (!/^\d{6}$/.test(formData.pinCode.trim())) e.pinCode = 'Enter valid 6-digit pin code';
      if (!formData.district.trim()) e.district = 'District is required';
      if (!formData.state.trim()) e.state = 'State is required';
    }
    if (step === 3) {
      if (!formData.password) e.password = 'Password is required';
      else if (formData.password.length < 6) e.password = 'Minimum 6 characters required';
      if (formData.password !== formData.confirmPassword) e.confirmPassword = 'Passwords do not match';
    }
    if (step === 4) {
      if (!formData.agree1) e.agree1 = 'You must agree to the terms';
      if (!formData.agree2) e.agree2 = 'You must agree to receive communications';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const nextStep = () => { if (validateStep(currentStep)) setCurrentStep(s => s + 1); };
  const prevStep = () => setCurrentStep(s => s - 1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(4)) return;
    setIsSubmitting(true);
    try {
      const payload = { ...formData };
      delete payload.confirmPassword;
      const response = await fetch(`${API_BASE_URL}/api/franchise`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit application');
      }
      setSubmittedRecord(data);
    } catch (error) {
      setErrors({ submit: error.message || 'Failed to submit. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusCheck = async (e) => {
    e.preventDefault();
    if (!statusQuery.trim()) return;
    setStatusLoading(true);
    setStatusError('');
    setStatusResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/franchise/status-check?query=${encodeURIComponent(statusQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Application not found');
      setStatusResult(data);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setStatusLoading(false);
    }
  };

  const handleVerifyCenter = async (e) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    setVerifyLoading(true);
    setVerifyError('');
    setVerifyResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/franchise/verify/${encodeURIComponent(verifyCode.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Center not found');
      setVerifyResult(data);
    } catch (err) {
      setVerifyError(err.message);
    } finally {
      setVerifyLoading(false);
    }
  };

  if (submittedRecord) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a237e] to-[#0d1b5e] flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl p-8 md:p-10 max-w-lg w-full text-center shadow-2xl">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
            className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <Clock size={44} className="text-amber-600" />
          </motion.div>
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 mb-3">
            Status: Pending Admin Approval
          </span>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Registration Submitted!</h2>
          <p className="text-gray-600 text-sm mb-5 leading-relaxed">
            Thank you, <strong>{submittedRecord.ownerName}</strong>! Your franchise application for{' '}
            <strong>{submittedRecord.instituteName}</strong> has been received by NIICT Head Office.
          </p>

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-left text-xs text-blue-900 space-y-1.5 mb-6">
            <p className="font-bold flex items-center gap-1.5"><Lock size={14} /> Important Login Notice:</p>
            <p>
              You will <strong>not be able to log in</strong> to the Center Portal until NIICT Admin verifies and approves your application.
              Once approved, your official <strong>Center Code</strong> will be activated and you can sign in using{' '}
              <span className="font-semibold">{submittedRecord.email}</span>.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/franchise-login"
              className="inline-flex items-center justify-center gap-2 bg-[#1a237e] text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-[#0d1b5e] transition-colors">
              <LogIn size={16} /> Go to Center Login
            </Link>
            <button
              type="button"
              onClick={() => {
                setStatusQuery(submittedRecord.email);
                setSubmittedRecord(null);
                setTimeout(() => scrollToSection('track-verify'), 100);
              }}
              className="inline-flex items-center justify-center gap-2 border border-gray-300 text-gray-700 px-6 py-3 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors"
            >
              <Search size={16} /> Track Status
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Hero with Direct New Registration & Center Login Buttons */}
      <section className="relative bg-gradient-to-br from-[#1a237e] via-[#283593] to-[#1565c0] text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-20 w-96 h-96 bg-blue-300 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6 py-16 md:py-20 text-center">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/20 px-5 py-2 rounded-full text-sm font-medium mb-5">
            <Sparkles size={16} className="text-yellow-300" /> Computer Institute Franchise Portal
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="text-3xl md:text-5xl lg:text-6xl font-extrabold mb-4 leading-tight">
            Start Your Own <span className="text-yellow-300">NIICT</span> Computer Center
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="text-blue-100 text-base md:text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
            Become an Authorised Training Centre (ATC) of NIICT. Offer 350+ computer &amp; vocational courses with complete online student management, exams &amp; certification.
          </motion.p>

          {/* Primary Franchise Actions: New Registration & Center Login */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="flex flex-wrap justify-center gap-4 mb-10">
            <button
              type="button"
              onClick={() => scrollToSection('registration-form')}
              className="inline-flex items-center gap-2.5 bg-yellow-400 hover:bg-yellow-300 text-[#0d1b5e] px-7 py-3.5 rounded-full font-extrabold text-sm md:text-base shadow-lg transition-all transform hover:-translate-y-0.5"
            >
              <UserPlus size={18} /> New Registration
            </button>
            <Link
              to="/franchise-login"
              className="inline-flex items-center gap-2.5 bg-white hover:bg-blue-50 text-[#1a237e] px-7 py-3.5 rounded-full font-extrabold text-sm md:text-base shadow-lg transition-all transform hover:-translate-y-0.5"
            >
              <LogIn size={18} /> Center Login
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('track-verify')}
              className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/30 text-white px-6 py-3.5 rounded-full font-semibold text-sm transition-all"
            >
              <ShieldCheck size={18} /> Track Status / Verify Center
            </button>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="flex flex-wrap justify-center gap-4 md:gap-6">
            {[
              { icon: <Star size={17} className="text-yellow-300" />, text: '50+ Centers' },
              { icon: <Award size={17} className="text-yellow-300" />, text: 'ISO 9001:2015' },
              { icon: <Users size={17} className="text-yellow-300" />, text: '10K+ Students' },
              { icon: <FileText size={17} className="text-yellow-300" />, text: '350+ Courses' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium">
                {item.icon} {item.text}
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-14 max-w-7xl mx-auto px-6">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Why Take an NIICT Computer Franchise?</h2>
          <p className="text-gray-500 max-w-xl mx-auto">Everything required to launch and grow an Authorised Computer Training Centre in your city or town.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {benefits.map((b, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow group">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${b.color} group-hover:scale-110 transition-transform`}>
                {b.icon}
              </div>
              <h3 className="font-semibold text-gray-900 mb-1.5">{b.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{b.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Computer Institute Franchise Setup Requirements & Process */}
      <section className="bg-white py-14 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            <div>
              <span className="inline-block bg-blue-50 text-[#1a237e] text-xs font-semibold px-3 py-1 rounded-full mb-3 uppercase tracking-wide">Center Eligibility</span>
              <h2 className="text-3xl font-bold text-gray-900 mb-4 leading-snug">Computer Center Setup Requirements</h2>
              <p className="text-gray-600 text-sm leading-relaxed mb-6">
                Whether you already run a coaching/computer institute or want to start a new computer training center, NIICT provides full affiliation, digital portal access, and student certification.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {computerCenterRequirements.map((req, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{req.label}</p>
                    <p className="text-base font-bold text-[#1a237e] mt-1">{req.value}</p>
                    <p className="text-xs text-slate-500 mt-1">{req.note}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-[#1a237e]/5 to-blue-50 rounded-2xl p-8 border border-blue-100">
              <h3 className="text-lg font-bold text-[#1a237e] mb-4 flex items-center gap-2">
                <ChevronRight size={20} /> How Approval &amp; Center Login Works
              </h3>
              <ol className="space-y-4">
                {[
                  'Submit the New Registration application below with your institute & computer lab details.',
                  'Your application enters "Pending Approval" — login stays locked until Admin verification.',
                  'NIICT Head Office reviews your documents & infrastructure within 24–48 hours.',
                  'Once approved by Admin, your unique Center Code (e.g. NIICT-ATC-001) is activated.',
                  'Log in via Center Login to enroll students, generate ID cards, upload marks & order certificates.',
                ].map((step, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-700">
                    <span className="w-6 h-6 rounded-full bg-[#1a237e] text-white flex-shrink-0 flex items-center justify-center text-xs font-bold mt-0.5">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Track Application Status & Verify Center */}
      <section id="track-verify" className="py-12 max-w-7xl mx-auto px-6 scroll-mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Tracker */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 md:p-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Track Application Status</h3>
                <p className="text-xs text-gray-500">Check whether your registration is Pending or Approved</p>
              </div>
            </div>
            <form onSubmit={handleStatusCheck} className="flex gap-2">
              <input
                type="text"
                value={statusQuery}
                onChange={(e) => setStatusQuery(e.target.value)}
                placeholder="Enter Email, Mobile, or Center Code"
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#1a237e]/30 focus:border-[#1a237e]"
              />
              <button
                type="submit"
                disabled={statusLoading}
                className="bg-[#1a237e] hover:bg-[#0d1b5e] text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {statusLoading ? 'Checking...' : 'Check'}
              </button>
            </form>
            {statusError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle size={15} /> {statusError}
              </div>
            )}
            {statusResult && (
              <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-gray-900">{statusResult.instituteName}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                    statusResult.status === 'approved' ? 'bg-green-100 text-green-700' :
                    statusResult.status === 'rejected' ? 'bg-red-100 text-red-700' :
                    statusResult.status === 'suspended' ? 'bg-gray-200 text-gray-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {statusResult.status}
                  </span>
                </div>
                <p className="text-xs text-gray-600">Director: <strong>{statusResult.ownerName}</strong> ({statusResult.district}, {statusResult.state})</p>
                {statusResult.centerCode && (
                  <p className="text-xs text-indigo-700 font-bold">Assigned Center Code: {statusResult.centerCode}</p>
                )}
                {statusResult.status === 'pending' && (
                  <p className="text-xs text-amber-700">Your application is awaiting Admin approval. Login is disabled until approved.</p>
                )}
                {statusResult.status === 'rejected' && statusResult.rejectionReason && (
                  <p className="text-xs text-red-700">Reason: {statusResult.rejectionReason}</p>
                )}
                {statusResult.status === 'approved' && (
                  <Link to="/franchise-login" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1a237e] hover:underline mt-1">
                    Proceed to Center Login <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Public Center Verification */}
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 md:p-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Verify Authorised Center</h3>
                <p className="text-xs text-gray-500">Verify an NIICT Computer Center using its Center Code</p>
              </div>
            </div>
            <form onSubmit={handleVerifyCenter} className="flex gap-2">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="e.g. NIICT-ATC-001"
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm uppercase outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={verifyLoading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {verifyLoading ? 'Verifying...' : 'Verify'}
              </button>
            </form>
            {verifyError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <XCircle size={15} /> {verifyError}
              </div>
            )}
            {verifyResult && (
              <div className="mt-4 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle size={16} className="text-emerald-600" /> Verified Active Center
                  </span>
                  <span className="text-xs font-extrabold bg-white text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {verifyResult.centerCode}
                  </span>
                </div>
                <p className="font-bold text-gray-900">{verifyResult.instituteName}</p>
                <p className="text-xs text-gray-600">Director: {verifyResult.ownerName}</p>
                <p className="text-xs text-gray-600">{verifyResult.instituteAddress}, {verifyResult.district}, {verifyResult.state}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Registration Form */}
      <section id="registration-form" className="py-12 max-w-7xl mx-auto px-6 scroll-mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Form */}
          <div className="lg:col-span-2">
            <div className="mb-8">
              <span className="inline-block bg-blue-50 text-[#1a237e] text-xs font-semibold px-3 py-1 rounded-full mb-3 uppercase tracking-wide">New Registration</span>
              <h2 className="text-2xl font-bold text-gray-900">NIICT - ATC Franchise Registration</h2>
              <p className="text-gray-500 mt-1 text-sm">Complete all 5 steps to apply for an NIICT Authorised Computer Training Centre. Login is enabled after Admin approval.</p>
            </div>

            {/* Step Indicator */}
            <div className="flex items-center mb-8 overflow-x-auto pb-2">
              {steps.map((step, i) => (
                <React.Fragment key={i}>
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                      i < currentStep ? 'bg-[#1a237e] border-[#1a237e] text-white' :
                      i === currentStep ? 'bg-white border-[#1a237e] text-[#1a237e]' :
                      'bg-white border-gray-200 text-gray-400'}`}>
                      {i < currentStep ? <CheckCircle size={16} /> : i + 1}
                    </div>
                    <span className={`text-xs mt-1.5 font-medium hidden sm:block ${i === currentStep ? 'text-[#1a237e]' : i < currentStep ? 'text-gray-600' : 'text-gray-400'}`}>
                      {step}
                    </span>
                  </div>
                  {i < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 transition-all ${i < currentStep ? 'bg-[#1a237e]' : 'bg-gray-200'}`} />
                  )}
                </React.Fragment>
              ))}
            </div>

            <motion.form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <AnimatePresence mode="wait">
                {/* Step 0: Institute & Computer Lab Details */}
                {currentStep === 0 && (
                  <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center"><Building2 size={20} className="text-[#1a237e]" /></div>
                      <div><h3 className="font-semibold text-gray-900">Institute &amp; Computer Lab Details</h3><p className="text-xs text-gray-500">Center identity, owner details &amp; infrastructure</p></div>
                    </div>
                    <div className="space-y-5">
                      <InputField label="Institute / Center Name" error={errors.instituteName} required>
                        <input type="text" name="instituteName" value={formData.instituteName} onChange={handleChange} className={inputClass(errors.instituteName)} placeholder="e.g. Sunrise Computer Education Centre" />
                      </InputField>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <InputField label="Owner / Center Director Name" error={errors.ownerName} required>
                          <input type="text" name="ownerName" value={formData.ownerName} onChange={handleChange} className={inputClass(errors.ownerName)} placeholder="Full name of center head" />
                        </InputField>
                        <InputField label="Date of Birth" error={errors.dob}>
                          <input type="date" name="dob" value={formData.dob} onChange={handleChange} className={inputClass(false)} />
                        </InputField>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <InputField label="PAN Number" error={errors.pan}>
                          <input type="text" name="pan" value={formData.pan} onChange={handleChange} className={`${inputClass(false)} uppercase`} placeholder="ABCDE1234F" />
                        </InputField>
                        <InputField label="GST Number (Optional)" error={errors.gst}>
                          <input type="text" name="gst" value={formData.gst} onChange={handleChange} className={`${inputClass(false)} uppercase`} placeholder="22AAAAA0000A1Z5" />
                        </InputField>
                      </div>

                      <div className="pt-3 border-t border-gray-100">
                        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                          <Monitor size={14} className="text-[#1a237e]" /> Computer Lab Infrastructure
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <InputField label="No. of Computers">
                            <input type="number" min="0" name="totalComputers" value={formData.totalComputers} onChange={handleChange} className={inputClass(false)} placeholder="e.g. 10" />
                          </InputField>
                          <InputField label="Center Area (Sq. Ft.)">
                            <input type="number" min="0" name="centerAreaSqFt" value={formData.centerAreaSqFt} onChange={handleChange} className={inputClass(false)} placeholder="e.g. 500" />
                          </InputField>
                          <InputField label="Faculty / Staff Count">
                            <input type="number" min="1" name="staffCount" value={formData.staffCount} onChange={handleChange} className={inputClass(false)} placeholder="e.g. 2" />
                          </InputField>
                        </div>
                        <div className="flex flex-wrap gap-6 mt-4">
                          <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                            <input type="checkbox" name="hasInternet" checked={formData.hasInternet} onChange={handleChange} className="accent-[#1a237e] w-4 h-4" />
                            <Wifi size={15} className="text-blue-600" /> Broadband / Internet Available
                          </label>
                          <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                            <input type="checkbox" name="hasProjector" checked={formData.hasProjector} onChange={handleChange} className="accent-[#1a237e] w-4 h-4" />
                            Projector / Smart Class Available
                          </label>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Step 1: Contact Info */}
                {currentStep === 1 && (
                  <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                      <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center"><Phone size={20} className="text-purple-700" /></div>
                      <div><h3 className="font-semibold text-gray-900">Contact Information</h3><p className="text-xs text-gray-500">How NIICT Head Office can reach you</p></div>
                    </div>
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <InputField label="Primary Mobile" error={errors.contact1} required>
                          <input type="tel" name="contact1" value={formData.contact1} onChange={handleChange} className={inputClass(errors.contact1)} placeholder="10-digit mobile number" />
                        </InputField>
                        <InputField label="Secondary Contact" error={errors.contact2}>
                          <input type="tel" name="contact2" value={formData.contact2} onChange={handleChange} className={inputClass(false)} placeholder="Alternate number" />
                        </InputField>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <InputField label="WhatsApp Number" error={errors.whatsapp}>
                          <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleChange} className={inputClass(false)} placeholder="WhatsApp number" />
                        </InputField>
                        <InputField label="Email Address (Login ID)" error={errors.email} required>
                          <input type="email" name="email" value={formData.email} onChange={handleChange} className={inputClass(errors.email)} placeholder="you@example.com" />
                        </InputField>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Step 2: Address */}
                {currentStep === 2 && (
                  <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                      <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center"><MapPin size={20} className="text-green-700" /></div>
                      <div><h3 className="font-semibold text-gray-900">Address Details</h3><p className="text-xs text-gray-500">Owner and center locations</p></div>
                    </div>
                    <div className="space-y-5">
                      <InputField label="Owner Residential Address" error={errors.ownerAddress}>
                        <textarea name="ownerAddress" value={formData.ownerAddress} onChange={handleChange} rows="2" className={inputClass(false)} placeholder="Owner's residential address" />
                      </InputField>
                      <InputField label="Institute / Center Address" error={errors.instituteAddress} required>
                        <textarea name="instituteAddress" value={formData.instituteAddress} onChange={handleChange} rows="2" className={inputClass(errors.instituteAddress)} placeholder="Full computer center address" />
                      </InputField>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <InputField label="Pin Code" error={errors.pinCode} required>
                          <input type="text" name="pinCode" value={formData.pinCode} onChange={handleChange} className={inputClass(errors.pinCode)} placeholder="222145" />
                        </InputField>
                        <InputField label="District" error={errors.district} required>
                          <input type="text" name="district" value={formData.district} onChange={handleChange} className={inputClass(errors.district)} placeholder="District" />
                        </InputField>
                        <InputField label="State" error={errors.state} required>
                          <input type="text" name="state" value={formData.state} onChange={handleChange} className={inputClass(errors.state)} placeholder="State" />
                        </InputField>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Credentials */}
                {currentStep === 3 && (
                  <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                      <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center"><Lock size={20} className="text-orange-700" /></div>
                      <div><h3 className="font-semibold text-gray-900">Center Login Credentials</h3><p className="text-xs text-gray-500">Activated after NIICT Admin approval</p></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <InputField label="Create Password" error={errors.password} required>
                        <div className="relative">
                          <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} className={`${inputClass(errors.password)} pr-10`} placeholder="Minimum 6 characters" />
                          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                      </InputField>
                      <InputField label="Confirm Password" error={errors.confirmPassword} required>
                        <input type={showPassword ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className={inputClass(errors.confirmPassword)} placeholder="Re-enter password" />
                      </InputField>
                    </div>
                    <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                      Your email (<strong>{formData.email || 'entered in Step 2'}</strong>) will be your Center Login username. You can sign in once Admin approves your application.
                    </div>
                  </motion.div>
                )}

                {/* Step 4: Terms */}
                {currentStep === 4 && (
                  <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                      <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center"><CheckCircle size={20} className="text-teal-700" /></div>
                      <div><h3 className="font-semibold text-gray-900">Review &amp; Terms</h3><p className="text-xs text-gray-500">Confirm details and agree before submitting</p></div>
                    </div>

                    <div className="mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
                      <div><span className="text-slate-400">Institute:</span> <strong>{formData.instituteName}</strong></div>
                      <div><span className="text-slate-400">Director:</span> <strong>{formData.ownerName}</strong></div>
                      <div><span className="text-slate-400">Email:</span> <strong>{formData.email}</strong></div>
                      <div><span className="text-slate-400">Phone:</span> <strong>{formData.contact1}</strong></div>
                      <div><span className="text-slate-400">Location:</span> <strong>{formData.district}, {formData.state} - {formData.pinCode}</strong></div>
                      <div><span className="text-slate-400">Lab Setup:</span> <strong>{formData.totalComputers || 0} PCs &bull; {formData.centerAreaSqFt || 0} sq.ft</strong></div>
                    </div>

                    <div className="space-y-4">
                      <label className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${formData.agree1 ? 'border-[#1a237e] bg-blue-50/50' : 'border-gray-200 hover:border-gray-300'}`}>
                        <input type="checkbox" name="agree1" checked={formData.agree1} onChange={handleChange} className="mt-0.5 accent-[#1a237e] w-4 h-4 flex-shrink-0" />
                        <span className="text-sm text-gray-700 leading-relaxed">I agree to the Terms and Conditions for NIICT ATC, and understand that my Center Login will be activated only after Head Office Admin verification &amp; approval.</span>
                      </label>
                      {errors.agree1 && <p className="text-red-500 text-xs flex items-center gap-1 -mt-2 pl-1"><AlertCircle size={12} />{errors.agree1}</p>}
                      <label className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${formData.agree2 ? 'border-[#1a237e] bg-blue-50/50' : 'border-gray-200 hover:border-gray-300'}`}>
                        <input type="checkbox" name="agree2" checked={formData.agree2} onChange={handleChange} className="mt-0.5 accent-[#1a237e] w-4 h-4 flex-shrink-0" />
                        <span className="text-sm text-gray-700 leading-relaxed">I agree to receive Call / SMS / WhatsApp / Email communication from NIICT regarding my franchise application.</span>
                      </label>
                      {errors.agree2 && <p className="text-red-500 text-xs flex items-center gap-1 -mt-2 pl-1"><AlertCircle size={12} />{errors.agree2}</p>}
                    </div>
                    {errors.submit && (
                      <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-600 text-sm">
                        <AlertCircle size={16} />{errors.submit}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Navigation */}
              <div className="px-6 md:px-8 py-5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                <button type="button" onClick={prevStep} disabled={currentStep === 0}
                  className="px-5 py-2.5 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                  &larr; Previous
                </button>
                <span className="text-xs text-gray-400">Step {currentStep + 1} of {steps.length}</span>
                {currentStep < steps.length - 1 ? (
                  <button type="button" onClick={nextStep}
                    className="px-6 py-2.5 text-sm font-semibold bg-[#1a237e] text-white rounded-lg hover:bg-[#0d1b5e] transition-all flex items-center gap-2">
                    Next <ArrowRight size={16} />
                  </button>
                ) : (
                  <motion.button type="submit" disabled={isSubmitting} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    className="px-8 py-2.5 text-sm font-semibold bg-[#1a237e] text-white rounded-lg hover:bg-[#0d1b5e] transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
                    {isSubmitting ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</> : <>Submit Application <CheckCircle size={16} /></>}
                  </motion.button>
                )}
              </div>
            </motion.form>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-5">
            {/* Quick Links */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sticky top-24">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Links</h3>
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('registration-form')}
                  className="flex items-center justify-between w-full bg-[#1a237e] text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-[#0d1b5e] transition-colors"
                >
                  New Registration <ArrowRight size={16} />
                </button>
                <Link to="/franchise-login" className="flex items-center justify-between w-full border-2 border-[#1a237e] text-[#1a237e] px-5 py-3 rounded-xl text-sm font-semibold hover:bg-blue-50 transition-colors">
                  Center Login <ArrowRight size={16} />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('track-verify')}
                  className="flex items-center justify-between w-full border border-gray-200 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Check Status / Verify <Search size={15} />
                </button>
              </div>
              <div className="mt-6 pt-5 border-t border-gray-100 space-y-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Franchise Support Desk</p>
                <a href="tel:+918182838680" className="flex items-center gap-3 text-sm text-gray-700 hover:text-[#1a237e] transition-colors">
                  <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0"><Phone size={14} className="text-[#1a237e]" /></div>
                  +91 8182838680
                </a>
                <a href="mailto:niict01@gmail.com" className="flex items-center gap-3 text-sm text-gray-700 hover:text-[#1a237e] transition-colors">
                  <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0"><Mail size={14} className="text-[#1a237e]" /></div>
                  niict01@gmail.com
                </a>
              </div>
            </div>

            {/* Stats card */}
            <div className="bg-gradient-to-br from-[#1a237e] to-[#1565c0] rounded-2xl p-6 text-white">
              <h3 className="font-semibold mb-4">Our Network</h3>
              <div className="space-y-4">
                {[
                  { value: '50+', label: 'Active Centers' },
                  { value: '350+', label: 'Courses Offered' },
                  { value: '10K+', label: 'Students Enrolled' },
                  { value: '24-48hr', label: 'Approval Turnaround' },
                ].map((s, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-blue-200 text-sm">{s.label}</span>
                    <span className="font-bold text-lg">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Franchise;
