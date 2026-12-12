import { useState, useEffect } from 'react';
import { Wallet, ArrowDownRight, ArrowUpRight, Search, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const WalletLedger = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const token = localStorage.getItem('franchiseToken');
        const res = await fetch(`${API_BASE_URL}/api/franchise/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setWalletBalance(data.walletBalance || 0);
          setTransactions(Array.isArray(data.walletTransactions) ? data.walletTransactions : []);
        }
      } catch (err) {
        console.error('Failed to load wallet:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchWallet();
  }, []);

  const totalAdded = transactions
    .filter((t) => t.type === 'credit')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalSpent = transactions
    .filter((t) => t.type === 'debit')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const filteredTransactions = transactions.filter(
    (t) =>
      (t.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.txnId || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <Wallet className="text-indigo-600" size={28} />
            Wallet Transactions
          </h2>
          <p className="text-slate-500 mt-1">View your wallet balance, recharges, and fee deductions.</p>
        </div>

        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <input
              type="text"
              placeholder="Search TXN ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
            />
            <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
          </div>
          <button
            onClick={() => navigate('/franchise-dashboard/add-balance')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-3 rounded-xl flex items-center gap-2 transition-colors flex-shrink-0"
          >
            <Plus size={18} /> Add Fund
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
          <p className="text-blue-100 text-sm font-bold uppercase tracking-wider mb-2">Current Balance</p>
          <h3 className="text-4xl font-black">₹ {walletBalance.toLocaleString('en-IN')}</h3>
        </div>
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <ArrowDownRight size={16} />
            </div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">Total Added</p>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 pl-11">₹ {totalAdded.toLocaleString('en-IN')}</h3>
        </div>
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-600">
              <ArrowUpRight size={16} />
            </div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">Total Spent</p>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 pl-11">₹ {totalSpent.toLocaleString('en-IN')}</h3>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Date &amp; Time</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Transaction ID</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Description</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Method</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Amount</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">Loading transactions...</td>
                </tr>
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">No wallet transactions recorded yet.</td>
                </tr>
              ) : (
                filteredTransactions.map((txn, index) => (
                  <tr key={index} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 text-slate-500 font-medium text-sm">
                      {new Date(txn.date).toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-700 text-sm">{txn.txnId}</td>
                    <td className="py-4 px-6 text-slate-600 text-sm">{txn.description}</td>
                    <td className="py-4 px-6 text-slate-500 text-sm">{txn.method || '—'}</td>
                    <td className="py-4 px-6">
                      <span className={`font-bold ${txn.type === 'credit' ? 'text-green-600' : 'text-red-500'}`}>
                        {txn.type === 'credit' ? '+' : '-'} ₹{txn.amount}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-green-100 text-green-700 px-3 py-1 rounded-full inline-block">
                        {txn.status || 'Success'}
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

export default WalletLedger;
