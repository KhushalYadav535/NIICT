import { useState, useEffect } from 'react';
import { Gift, ArrowDownRight, Search } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const IncentiveLedger = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [incentiveBalance, setIncentiveBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIncentives = async () => {
      try {
        const token = localStorage.getItem('franchiseToken');
        const res = await fetch(`${API_BASE_URL}/api/franchise/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIncentiveBalance(data.incentiveBalance || 0);
          setTransactions(Array.isArray(data.incentiveTransactions) ? data.incentiveTransactions : []);
        }
      } catch (err) {
        console.error('Failed to load incentives:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchIncentives();
  }, []);

  const filteredTransactions = transactions.filter(
    (t) =>
      (t.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.incId || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const lastPayout = transactions.length > 0 ? transactions[0].amount : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <Gift className="text-pink-600" size={28} />
            Incentive Ledger
          </h2>
          <p className="text-slate-500 mt-1">Track center commissions and bonuses credited by NIICT Head Office.</p>
        </div>

        <div className="relative w-full md:w-64">
          <input
            type="text"
            placeholder="Search INC ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all outline-none"
          />
          <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-r from-pink-600 to-rose-700 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
          <p className="text-pink-100 text-sm font-bold uppercase tracking-wider mb-2">Total Incentives Earned</p>
          <h3 className="text-4xl font-black">₹ {incentiveBalance.toLocaleString('en-IN')}</h3>
        </div>
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                <ArrowDownRight size={16} />
              </div>
              <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">Latest Credit</p>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 pl-11">₹ {lastPayout.toLocaleString('en-IN')}</h3>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Date &amp; Time</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Incentive ID</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Description</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Amount</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500">Loading incentives...</td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500">No incentives credited yet.</td>
                </tr>
              ) : (
                filteredTransactions.map((txn, index) => (
                  <tr key={index} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 text-slate-500 font-medium text-sm">
                      {new Date(txn.date).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-700 text-sm">{txn.incId}</td>
                    <td className="py-4 px-6 text-slate-600 text-sm">{txn.description}</td>
                    <td className="py-4 px-6">
                      <span className="font-bold text-green-600">+ ₹{txn.amount}</span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-green-100 text-green-700 px-3 py-1 rounded-full inline-block">
                        {txn.status || 'Credited'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default IncentiveLedger;
