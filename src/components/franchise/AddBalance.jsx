import { useState, useEffect } from 'react';
import { CreditCard, Wallet, AlertCircle, ArrowRight, CheckCircle } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const AddBalance = () => {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [reference, setReference] = useState('');
  const [balance, setBalance] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    const fd = JSON.parse(localStorage.getItem('franchiseData') || '{}');
    setBalance(fd.walletBalance || 0);
  }, []);

  const handleAddBalance = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!amount || Number(amount) < 100) {
      setMsg({ type: 'error', text: 'Minimum amount to add is ₹100' });
      return;
    }
    setSubmitting(true);
    try {
      const token = localStorage.getItem('franchiseToken');
      const res = await fetch(`${API_BASE_URL}/api/franchise/me/wallet/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: Number(amount),
          method: paymentMethod,
          reference
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Recharge failed');

      const updated = { ...data.franchise, token };
      localStorage.setItem('franchiseData', JSON.stringify(updated));
      setBalance(data.walletBalance);
      setAmount('');
      setReference('');
      window.dispatchEvent(new Event('franchise-data-updated'));
      setMsg({ type: 'success', text: `${data.message} (TXN: ${data.txnId})` });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8">
        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
          <CreditCard className="text-indigo-600" size={28} />
          Add Wallet Balance
        </h2>
        <p className="text-slate-500 mt-1">Recharge your center wallet to settle student fees and order physical certificates.</p>
      </div>

      {msg.text && (
        <div className={`p-4 rounded-2xl border text-sm font-semibold flex items-center gap-2 ${
          msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {msg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
            <div className="flex justify-between items-start mb-12 relative z-10">
              <Wallet className="text-indigo-400" size={32} />
              <span className="bg-white/10 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest backdrop-blur-md">Active</span>
            </div>
            <div className="relative z-10">
              <p className="text-slate-400 text-sm font-semibold uppercase tracking-wider mb-2">Available Balance</p>
              <h3 className="text-5xl font-black tracking-tight">₹ {balance.toLocaleString('en-IN')}</h3>
            </div>
          </div>

          <div className="bg-indigo-50 border border-indigo-100 rounded-3xl p-6">
            <div className="flex gap-3 mb-3">
              <AlertCircle className="text-indigo-600 flex-shrink-0" size={20} />
              <h4 className="font-bold text-indigo-900">Why Add Balance?</h4>
            </div>
            <p className="text-indigo-800/80 text-sm leading-relaxed mb-4">
              Your wallet balance is used for student fee clearance and physical certificate/marksheet orders. Every transaction is visible to Head Office Admin.
            </p>
            <ul className="text-sm text-indigo-800/70 space-y-2 font-medium">
              <li>• Instant student paid status</li>
              <li>• Seamless certificate ordering</li>
              <li>• Real-time ledger tracking</li>
            </ul>
          </div>
        </div>

        <div className="md:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8">
          <h3 className="text-xl font-bold text-slate-800 mb-6 border-b border-slate-100 pb-4">Recharge Details</h3>

          <form onSubmit={handleAddBalance} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3">Amount to Add (₹)</label>
              <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="100"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-3xl font-black text-slate-800 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-3 mt-4">
                {[500, 1000, 2000, 5000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(val.toString())}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-xl transition-colors text-sm"
                  >
                    + ₹{val}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3">Payment Method</label>
              <div className="grid grid-cols-2 gap-4">
                <div
                  onClick={() => setPaymentMethod('upi')}
                  className={`relative cursor-pointer border-2 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 transition-all ${paymentMethod === 'upi' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-100 bg-white hover:border-slate-300'}`}
                >
                  <div className="font-black text-indigo-900 text-xl tracking-tighter italic">UPI</div>
                  <span className="text-xs font-bold text-slate-500">Google Pay, PhonePe</span>
                </div>

                <div
                  onClick={() => setPaymentMethod('bank')}
                  className={`relative cursor-pointer border-2 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 transition-all ${paymentMethod === 'bank' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-100 bg-white hover:border-slate-300'}`}
                >
                  <CreditCard size={24} className={paymentMethod === 'bank' ? 'text-indigo-600' : 'text-slate-400'} />
                  <span className="text-xs font-bold text-slate-500">NEFT / IMPS / Card</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">UTR / Reference Number (Optional)</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. UPI Ref / UTR Number"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-lg py-4 rounded-2xl transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting ? 'Adding Funds...' : <>Add {amount ? `₹${amount}` : 'Balance'} to Wallet <ArrowRight size={20} /></>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddBalance;
