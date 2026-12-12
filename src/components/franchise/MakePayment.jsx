import { useState, useEffect } from 'react';
import { CreditCard, Search, CheckCircle, ArrowRight, Wallet, Banknote } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const MakePayment = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [feePerStudent, setFeePerStudent] = useState(500);
  const [paymentSource, setPaymentSource] = useState('wallet');
  const [processing, setProcessing] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchPendingStudents();
  }, []);

  const fetchPendingStudents = async () => {
    setLoading(true);
    try {
      const franchiseData = JSON.parse(localStorage.getItem('franchiseData') || '{}');
      const token = localStorage.getItem('franchiseToken');
      setWalletBalance(franchiseData.walletBalance || 0);

      const res = await fetch(
        `${API_BASE_URL}/api/students?franchiseId=${franchiseData._id}&status=pending`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch pending students', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = searchTerm.toLowerCase();
    return (
      (s.studentName || '').toLowerCase().includes(q) ||
      (s.studentId || '').toLowerCase().includes(q) ||
      (s.mobile || '').includes(q)
    );
  });

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(filteredStudents.map((s) => s._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalAmount = selectedIds.length * (Number(feePerStudent) || 0);

  const handleBulkPayment = async () => {
    if (selectedIds.length === 0) return;
    setFeedback({ type: '', text: '' });
    setProcessing(true);

    try {
      const token = localStorage.getItem('franchiseToken');
      const res = await fetch(`${API_BASE_URL}/api/franchise/me/pay-students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          studentIds: selectedIds,
          feePerStudent: Number(feePerStudent) || 0,
          paymentSource
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Payment failed');

      if (data.franchise) {
        const updated = { ...data.franchise, token };
        localStorage.setItem('franchiseData', JSON.stringify(updated));
        setWalletBalance(updated.walletBalance || 0);
      }
      window.dispatchEvent(new Event('franchise-data-updated'));
      setStudents((prev) => prev.filter((s) => !selectedIds.includes(s._id)));
      setSelectedIds([]);
      setFeedback({ type: 'success', text: data.message });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <CreditCard className="text-indigo-600" size={28} />
            Make Student Fee Payment
          </h2>
          <p className="text-slate-500 mt-1">Select pending students to settle registration fees and move them to Paid Students.</p>
        </div>

        <div className="relative w-full md:w-64">
          <input
            type="text"
            placeholder="Search name, ID, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
          />
          <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
        </div>
      </div>

      {feedback.text && (
        <div className={`p-4 rounded-2xl border text-sm font-semibold ${
          feedback.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {feedback.text}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="w-full lg:w-3/4 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="py-4 px-6 w-12 text-center">
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={filteredStudents.length > 0 && selectedIds.length === filteredStudents.length}
                      className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300 cursor-pointer"
                    />
                  </th>
                  <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Student Name &amp; ID</th>
                  <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Course</th>
                  <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Contact</th>
                  <th className="py-4 px-6 font-semibold text-slate-600 text-sm text-center">Fee</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center">
                      <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto mb-3"></div>
                      <p className="text-slate-500 font-medium">Loading pending students...</p>
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center">
                      <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-3">
                        <CheckCircle className="text-green-500" size={32} />
                      </div>
                      <p className="text-slate-600 font-medium text-lg">No pending student payments!</p>
                      <p className="text-slate-400 text-sm mt-1">All enrolled students at your center are paid.</p>
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr key={student._id} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(student._id)}
                          onChange={() => handleSelectOne(student._id)}
                          className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300 cursor-pointer"
                        />
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              student.profilePhoto
                                ? `${API_BASE_URL}${student.profilePhoto}`
                                : `https://ui-avatars.com/api/?name=${encodeURIComponent(student.studentName || 'S')}&background=random`
                            }
                            alt={student.studentName}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                          />
                          <div>
                            <p className="font-bold text-slate-800">{student.studentName}</p>
                            <p className="text-xs text-slate-500">ID: {student.studentId} &bull; {student.session}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <p className="font-medium text-slate-700 text-sm">{student.courseInterest || student.courseType || '—'}</p>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-slate-600 text-sm">{student.mobile}</p>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="font-black text-slate-800">₹{Number(feePerStudent || 0).toLocaleString('en-IN')}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="w-full lg:w-1/4 sticky top-6">
          <div className="bg-indigo-900 rounded-3xl p-6 shadow-xl text-white relative overflow-hidden space-y-5">
            <div>
              <h3 className="text-lg font-bold text-indigo-100">Payment Summary</h3>
              <p className="text-xs text-indigo-300 mt-0.5">Available Wallet: ₹{walletBalance.toLocaleString('en-IN')}</p>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs text-indigo-200 block mb-1">Fee Per Student (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={feePerStudent}
                  onChange={(e) => setFeePerStudent(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-indigo-800/80 border border-indigo-700 text-white font-bold outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-indigo-200 block mb-1.5">Payment Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentSource('wallet')}
                    className={`p-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border ${
                      paymentSource === 'wallet'
                        ? 'bg-white text-indigo-900 border-white'
                        : 'bg-indigo-800/60 text-indigo-200 border-indigo-700'
                    }`}
                  >
                    <Wallet size={14} /> Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentSource('offline')}
                    className={`p-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border ${
                      paymentSource === 'offline'
                        ? 'bg-white text-indigo-900 border-white'
                        : 'bg-indigo-800/60 text-indigo-200 border-indigo-700'
                    }`}
                  >
                    <Banknote size={14} /> Direct / Cash
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <span className="text-indigo-200">Selected Students</span>
                <span className="font-bold">{selectedIds.length}</span>
              </div>
              <div className="h-px bg-indigo-800 w-full"></div>
              <div className="flex justify-between items-center">
                <span className="text-indigo-100 font-bold uppercase tracking-wider text-xs">Total</span>
                <span className="text-3xl font-black">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              onClick={handleBulkPayment}
              disabled={selectedIds.length === 0 || processing}
              className={`w-full py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${
                selectedIds.length > 0 && !processing
                  ? 'bg-white text-indigo-900 hover:bg-indigo-50'
                  : 'bg-indigo-800 text-indigo-400 cursor-not-allowed'
              }`}
            >
              {processing ? 'Processing...' : <>Mark Paid <ArrowRight size={18} /></>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MakePayment;
