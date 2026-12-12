import { useState, useEffect, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, Search, AlertCircle, Building2, CheckCircle2,
  Printer, Share2, Check, Clock, Award, User, Calendar, MapPin,
  Hash, BookOpen, RefreshCw, BadgeCheck, FileText
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import niictLogo from '../assets/logo.jpg';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const StudentVerification = () => {
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [dob, setDob] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const runVerification = useCallback(async (searchQuery, searchDob = '') => {
    const trimmed = (searchQuery || '').trim();
    if (!trimmed) {
      setError('Please enter your Roll Number / Student Enrollment ID (or Name + DOB).');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const qs = new URLSearchParams({ query: trimmed });
      if (searchDob) qs.set('dob', searchDob);

      const res = await fetch(`${API_BASE_URL}/api/students/verify-marksheet?${qs.toString()}`);
      const data = await res.json();

      if (!res.ok || !data.verified) {
        setError(data.message || 'No official NIICT record found matching your details.');
        return;
      }
      setResult(data);
    } catch {
      setError('Unable to reach verification server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlId = params.get('id') || params.get('roll') || params.get('query');
    const urlDob = params.get('dob') || '';
    if (urlId) {
      setQuery(urlId);
      setDob(urlDob);
      runVerification(urlId, urlDob);
    }
  }, [location.search, runVerification]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runVerification(query, dob);
  };

  const handleCopyLink = () => {
    if (!result?.student?.studentId) return;
    const url = `${window.location.origin}/verification?id=${encodeURIComponent(result.student.studentId)}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const st = result?.student;
  const center = result?.allottedCenter;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 pb-20">
      <style>{`
        @media print {
          nav, footer, .no-print { display: none !important; }
          body { background: #fff !important; }
          .verify-print-card {
            box-shadow: none !important;
            border: 2px solid #0f172a !important;
            margin: 0 !important;
            border-radius: 0 !important;
          }
        }
      `}</style>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#1a237e] via-[#245894] to-[#0d1b5e] text-white py-14 px-4 no-print">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck size={15} className="text-emerald-300" /> Official NIICT Verification Desk
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight mb-3">
            Marksheet &amp; Center Verification
          </h1>
          <p className="text-blue-100 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Verify whether a student&rsquo;s Marksheet, Certificate, or Enrollment is genuine and confirm the exact NIICT Head Office or Authorised Study Center that allotted it.
          </p>
        </div>
      </section>

      {/* Search Card */}
      <section className="max-w-3xl mx-auto px-4 -mt-8 relative z-10 no-print">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-8"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Enrollment / Student ID / Roll Number (or Student Name) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Hash size={17} className="absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g. 000001, NIICT1655, or Student Name"
                    className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-[#245894]/30 focus:border-[#245894]"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Date of Birth <span className="text-slate-400 font-normal">(Optional for ID)</span>
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3.5 py-3 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#245894]/30 focus:border-[#245894]"
                />
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
                <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Verification Failed</p>
                  <p className="text-xs mt-0.5">{error}</p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 bg-[#245894] hover:bg-[#1a3f6a] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-md disabled:opacity-60"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Verifying Official Records...
                </>
              ) : (
                <>
                  <Search size={18} /> Verify Marksheet &amp; Allotted Center
                </>
              )}
            </button>
          </form>

          <p className="text-xs text-slate-500 mt-4 text-center">
            Tip: To search by Student Name instead of Roll / Enrollment ID, also enter Date of Birth.
          </p>
        </motion.div>
      </section>

      {/* Verification Output */}
      <AnimatePresence>
        {result && st && center && (
          <section className="max-w-4xl mx-auto px-4 mt-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="verify-print-card bg-white rounded-3xl shadow-xl border-2 border-emerald-500/40 overflow-hidden"
            >
              {/* Top Verification Banner */}
              <div className={`px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white ${
                result.marksheetIssued
                  ? 'bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-700'
                  : 'bg-gradient-to-r from-[#1a237e] via-[#245894] to-blue-700'
              }`}>
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center flex-shrink-0">
                    {result.marksheetIssued ? <CheckCircle2 size={28} /> : <Clock size={28} />}
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-white/80">
                      Verification ID: {result.verificationCode}
                    </p>
                    <h2 className="text-xl sm:text-2xl font-black">
                      {result.marksheetIssued
                        ? 'Authentic Marksheet Verified'
                        : 'Verified Student Enrollment (Result Pending)'}
                    </h2>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 bg-white text-emerald-800 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider self-start sm:self-center shadow-sm">
                  <BadgeCheck size={15} /> Official NIICT Record
                </span>
              </div>

              <div className="p-6 sm:p-8 space-y-7">
                {/* Official Header + QR */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-200">
                  <div className="flex items-center gap-4 text-center sm:text-left">
                    <img src={niictLogo} alt="NIICT" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
                    <div>
                      <h3 className="text-lg font-black text-slate-900">
                        Nihanshi Institute of Information &amp; Computer Technology
                      </h3>
                      <p className="text-xs text-slate-500 font-semibold">
                        ISO 9001:2015 Certified Educational Organization &bull; Regd. Under MCA Govt. of India
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="p-1.5 bg-white border border-slate-200 rounded-xl">
                      <QRCodeSVG
                        value={`${window.location.origin}/verification?id=${encodeURIComponent(st.studentId)}`}
                        size={68}
                        level="M"
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 mt-1">Scan to Re-Verify</span>
                  </div>
                </div>

                {/* Allotted Center Proof Box */}
                <div className={`rounded-2xl p-5 border-2 ${
                  center.verifiedCenter
                    ? 'bg-blue-50/70 border-blue-200'
                    : 'bg-amber-50 border-amber-200'
                }`}>
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#245894] text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Building2 size={22} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#245894]">
                          Allotted &amp; Issued By Center
                        </span>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          center.verifiedCenter
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {center.verifiedCenter ? 'Authorised NIICT Center Verified' : `Center Status: ${center.centerStatus}`}
                        </span>
                      </div>
                      <h4 className="text-lg sm:text-xl font-black text-slate-900">
                        {center.centerName}
                      </h4>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                        <p><strong>Center Code:</strong> <span className="font-mono font-bold text-[#245894]">{center.centerCode}</span></p>
                        <p><strong>Center Head / Authority:</strong> {center.directorName}</p>
                        <p className="sm:col-span-2 flex items-start gap-1">
                          <MapPin size={14} className="text-slate-400 flex-shrink-0 mt-0.5" />
                          <span>{center.address || center.location}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Student Particulars */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-5 items-start">
                  {st.profilePhoto && (
                    <div className="flex justify-center md:justify-start">
                      <img
                        src={st.profilePhoto.startsWith('http') ? st.profilePhoto : `${API_BASE_URL}${st.profilePhoto}`}
                        alt={st.studentName}
                        className="w-28 h-32 object-cover rounded-2xl border-2 border-slate-200 shadow-sm"
                      />
                    </div>
                  )}
                  <div className={`${st.profilePhoto ? 'md:col-span-3' : 'md:col-span-4'} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4`}>
                    {[
                      { icon: <User size={14} />, label: 'Student Name', value: st.studentName },
                      { icon: <Hash size={14} />, label: 'Enrollment / Roll No', value: st.studentId },
                      { icon: <User size={14} />, label: "Father's Name", value: st.fatherName || '—' },
                      { icon: <BookOpen size={14} />, label: 'Course / Program', value: st.course },
                      { icon: <Calendar size={14} />, label: 'Session / Term', value: `${st.session || '—'} (${st.semester || 'Final'})` },
                      { icon: <Calendar size={14} />, label: 'Date of Birth', value: st.dob ? new Date(st.dob).toLocaleDateString('en-IN') : 'Verified' },
                    ].map((item, idx) => (
                      <div key={idx} className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          {item.icon} {item.label}
                        </p>
                        <p className="font-bold text-slate-900 text-sm mt-1 break-words">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Marksheet / Score Details */}
                {result.marksheetIssued ? (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                        <Award size={16} className="text-amber-400" /> Verified Marksheet Summary
                      </span>
                      <span className="text-xs font-bold text-emerald-300">
                        Issue Date: {new Date(st.issueDate).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white">
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
                        <p className="text-[11px] font-bold uppercase text-emerald-700">Marks / Score</p>
                        <p className="text-2xl font-black text-emerald-800 mt-0.5">
                          {st.marks} <span className="text-xs font-bold">/ {st.totalMarks || 100}</span>
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-center">
                        <p className="text-[11px] font-bold uppercase text-blue-700">Percentage</p>
                        <p className="text-2xl font-black text-blue-900 mt-0.5">
                          {st.percentage ?? st.marks}%
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-center">
                        <p className="text-[11px] font-bold uppercase text-amber-700">Grade</p>
                        <p className="text-2xl font-black text-amber-800 mt-0.5">{st.grade || 'A'}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                        <p className="text-[11px] font-bold uppercase text-slate-600">Result Status</p>
                        <p className="text-lg font-black text-emerald-700 mt-1">
                          {st.examStatus || (Number(st.marks) >= 33 ? 'PASSED' : 'FAIL')}
                        </p>
                      </div>
                    </div>
                    {(st.typingSpeedEng || st.typingSpeedHin) && (
                      <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-700 flex flex-wrap gap-6">
                        {st.typingSpeedEng && <span><strong>English Typing:</strong> {st.typingSpeedEng} WPM</span>}
                        {st.typingSpeedHin && <span><strong>Hindi Typing:</strong> {st.typingSpeedHin} WPM</span>}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-3">
                    <FileText size={18} className="text-amber-600 flex-shrink-0" />
                    <span>
                      This student&rsquo;s enrollment at <strong>{center.centerName}</strong> is verified. Final marksheet / marks have not been published yet.
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={handlePrint}
                      className="px-5 py-2.5 bg-[#245894] hover:bg-[#1a3f6a] text-white text-sm font-bold rounded-xl flex items-center gap-2 transition-colors"
                    >
                      <Printer size={16} /> Print Verification Slip
                    </button>
                    <button
                      onClick={handleCopyLink}
                      className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold rounded-xl flex items-center gap-2 transition-colors"
                    >
                      {copied ? <Check size={16} className="text-emerald-600" /> : <Share2 size={16} />}
                      {copied ? 'Verification Link Copied' : 'Copy Verification Link'}
                    </button>
                  </div>
                  <button
                    onClick={() => { setResult(null); setQuery(''); setDob(''); setError(''); }}
                    className="text-sm font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
                  >
                    <RefreshCw size={15} /> Verify Another
                  </button>
                </div>
              </div>
            </motion.div>
          </section>
        )}
      </AnimatePresence>

      {/* Quick Navigation Links */}
      <section className="max-w-4xl mx-auto px-4 mt-10 no-print">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm">
            <p className="font-bold text-slate-900">Looking for other Student Services?</p>
            <p className="text-xs text-slate-500">Access Semester/Final Results, Admit Cards, or Verify an Authorised Center.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/student-results?tab=semester" className="px-4 py-2 rounded-xl bg-blue-50 text-[#245894] text-xs font-bold hover:bg-blue-100">
              Semester Result
            </Link>
            <Link to="/student-results?tab=final" className="px-4 py-2 rounded-xl bg-blue-50 text-[#245894] text-xs font-bold hover:bg-blue-100">
              Final Result
            </Link>
            <Link to="/admit-card" className="px-4 py-2 rounded-xl bg-blue-50 text-[#245894] text-xs font-bold hover:bg-blue-100">
              Admit Card
            </Link>
            <Link to="/franchise#track-verify" className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100">
              Verify Center Code
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default StudentVerification;
