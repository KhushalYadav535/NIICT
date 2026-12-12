import { useState, useEffect, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award, Search, Printer, AlertCircle, Building2, ShieldCheck,
  Calendar, ArrowRight, FileText
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import niictLogo from '../assets/logo.jpg';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const StudentResults = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('final');
  const [query, setQuery] = useState('');
  const [dob, setDob] = useState('');
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');

  const lookupResult = useCallback(async (searchQuery, searchDob = '') => {
    const trimmed = (searchQuery || '').trim();
    if (!trimmed) {
      setError('Please enter your Student ID / Enrollment No / Roll Number.');
      return;
    }
    setLoading(true);
    setError('');
    setRecord(null);
    try {
      const qs = new URLSearchParams({ query: trimmed });
      if (searchDob) qs.set('dob', searchDob);

      const res = await fetch(`${API_BASE_URL}/api/students/verify-marksheet?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setError(data.message || 'Result not found. Please check your Roll / Enrollment Number.');
        return;
      }
      setRecord(data);
    } catch {
      setError('Unable to connect to result server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'semester' || tab === 'final') {
      setActiveTab(tab);
    }
    const id = params.get('id') || params.get('roll');
    if (id) {
      setQuery(id);
      lookupResult(id);
    }
  }, [location.search, lookupResult]);

  const handleSearch = (e) => {
    e.preventDefault();
    lookupResult(query, dob);
  };

  const st = record?.student;
  const center = record?.allottedCenter;

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      <style>{`
        @media print {
          nav, footer, .no-print { display: none !important; }
          body { background: #fff !important; }
          .print-marksheet { box-shadow: none !important; border: 2px solid #1e293b !important; }
        }
      `}</style>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#1a237e] via-[#245894] to-[#1565c0] text-white py-14 px-4 no-print">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold uppercase tracking-wider mb-4">
            <Award size={15} className="text-yellow-300" /> NIICT Course &amp; Examination Results
          </div>
          <h1 className="text-3xl sm:text-5xl font-black mb-3">
            {activeTab === 'semester' ? 'Semester Result Portal' : 'Final Result & Statement of Marks'}
          </h1>
          <p className="text-blue-100 text-sm sm:text-base max-w-2xl mx-auto">
            Check your NIICT course semester/final marksheet, grades, and allotted study center details.
          </p>
        </div>
      </section>

      {/* Tabs + Search Card */}
      <section className="max-w-3xl mx-auto px-4 -mt-8 relative z-10 no-print">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-8">
          <div className="flex p-1.5 bg-slate-100 rounded-2xl mb-6 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setActiveTab('semester')}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'semester' ? 'bg-white text-[#245894] shadow-sm' : 'text-slate-600'
              }`}
            >
              Semester Result
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('final')}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'final' ? 'bg-white text-[#245894] shadow-sm' : 'text-slate-600'
              }`}
            >
              Final Result
            </button>
          </div>

          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Student Enrollment / Roll Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. 000001 or NIICT1655"
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-[#245894]/30 focus:border-[#245894]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Date of Birth <span className="text-slate-400 font-normal">(Optional)</span>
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
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                <AlertCircle size={17} /> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#245894] hover:bg-[#1a3f6a] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {loading ? 'Searching...' : <><Search size={18} /> View {activeTab === 'semester' ? 'Semester' : 'Final'} Result</>}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Looking for State GK Competition Top 20?</span>
            <Link to="/results" className="text-[#245894] font-bold inline-flex items-center gap-1 hover:underline">
              Open GK Competition Results <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      {/* Result Scorecard */}
      {record && st && center && (
        <section className="max-w-4xl mx-auto px-4 mt-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="print-marksheet bg-white rounded-3xl shadow-xl border-2 border-indigo-900/20 p-6 sm:p-10"
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b-2 border-slate-200 mb-6">
              <div className="flex items-center gap-4 text-center sm:text-left">
                <img src={niictLogo} alt="NIICT" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
                <div>
                  <h2 className="text-xl font-black text-indigo-950 uppercase">
                    Nihanshi Institute of Information &amp; Computer Technology
                  </h2>
                  <p className="text-xs text-slate-500 font-semibold">
                    ISO 9001:2015 Certified &bull; {activeTab === 'semester' ? 'Semester Statement of Marks' : 'Final Statement of Marks'}
                  </p>
                </div>
              </div>
              <QRCodeSVG
                value={`${window.location.origin}/verification?id=${encodeURIComponent(st.studentId)}`}
                size={68}
                level="M"
              />
            </div>

            {/* Student & Center Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 mb-6 text-sm">
              <div className="space-y-1.5">
                <p><strong className="text-slate-500">Student Name:</strong> <span className="font-black text-slate-900">{st.studentName}</span></p>
                <p><strong className="text-slate-500">Father&rsquo;s Name:</strong> {st.fatherName || '—'}</p>
                <p><strong className="text-slate-500">Roll / Student ID:</strong> <span className="font-mono font-bold text-[#245894]">{st.studentId}</span></p>
              </div>
              <div className="space-y-1.5">
                <p><strong className="text-slate-500">Course:</strong> <strong>{st.course}</strong></p>
                <p><strong className="text-slate-500">Session / Term:</strong> {st.session} ({st.semester || 'Final'})</p>
                <p className="flex items-center gap-1">
                  <Building2 size={14} className="text-[#245894]" />
                  <strong className="text-slate-500">Center:</strong>
                  <span className="font-bold text-slate-900">{center.centerName} ({center.centerCode})</span>
                </p>
              </div>
            </div>

            {record.marksheetIssued ? (
              <>
                <table className="w-full border-collapse border border-slate-300 text-sm mb-6">
                  <thead>
                    <tr className="bg-[#245894] text-white">
                      <th className="border border-slate-300 p-3 text-left">Subject / Assessment</th>
                      <th className="border border-slate-300 p-3 text-center">Max Marks</th>
                      <th className="border border-slate-300 p-3 text-center">Obtained</th>
                      <th className="border border-slate-300 p-3 text-center">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(st.subjects && st.subjects.length > 0
                      ? st.subjects
                      : [{ name: st.course, max: st.totalMarks || 100, obt: st.marks }]
                    ).map((sub, i) => (
                      <tr key={i}>
                        <td className="border border-slate-300 p-3 font-semibold">{sub.name}</td>
                        <td className="border border-slate-300 p-3 text-center">{sub.max}</td>
                        <td className="border border-slate-300 p-3 text-center font-bold">{sub.obt}</td>
                        <td className="border border-slate-300 p-3 text-center font-bold text-indigo-800">{st.grade || 'A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 mb-6">
                  <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                    <ShieldCheck size={18} className="text-emerald-600" />
                    Percentage: <span className="text-lg font-black">{st.percentage ?? st.marks}%</span> &bull; Result: <span className="text-emerald-700 font-black">{st.examStatus || (Number(st.marks) >= 33 ? 'PASS' : 'FAIL')}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-600 flex items-center gap-1">
                    <Calendar size={14} /> Issued: {new Date(st.issueDate).toLocaleDateString('en-IN')}
                  </div>
                </div>
              </>
            ) : (
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900 mb-6 flex items-center gap-3">
                <FileText size={20} className="text-amber-600 flex-shrink-0" />
                <span>
                  Student enrollment at <strong>{center.centerName}</strong> is verified, and marks are currently pending declaration by the examination cell.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <button
                onClick={() => window.print()}
                className="px-6 py-2.5 bg-[#245894] hover:bg-[#1a3f6a] text-white font-bold rounded-xl text-sm flex items-center gap-2"
              >
                <Printer size={16} /> Print Result
              </button>
              <Link
                to={`/verification?id=${encodeURIComponent(st.studentId)}`}
                className="px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl text-sm flex items-center gap-2 border border-emerald-200"
              >
                <ShieldCheck size={16} /> Open Full Verification Certificate
              </Link>
            </div>
          </motion.div>
        </section>
      )}
    </div>
  );
};

export default StudentResults;
