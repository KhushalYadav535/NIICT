import { useState, useEffect } from 'react';
import { FileCheck, Search, Plus, X, AlertCircle } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const CertificateOrder = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [orders, setOrders] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [quantity, setQuantity] = useState(3);
  const [remarks, setRemarks] = useState('');
  const [paymentSource, setPaymentSource] = useState('wallet');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('franchiseToken');
      const res = await fetch(`${API_BASE_URL}/api/franchise/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data.certificateOrders) ? data.certificateOrders : []);
        setWalletBalance(data.walletBalance || 0);
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const courierCharge = Number(quantity) >= 3 ? 0 : 70;
  const totalAmount = (Number(quantity) || 0) * 100 + (Number(quantity) > 0 ? courierCharge : 0);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const token = localStorage.getItem('franchiseToken');
      const res = await fetch(`${API_BASE_URL}/api/franchise/me/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          quantity: Number(quantity),
          unitFee: 100,
          remarks,
          paymentSource
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Order failed');

      if (data.franchise) {
        localStorage.setItem('franchiseData', JSON.stringify({ ...data.franchise, token }));
        setOrders(data.franchise.certificateOrders || []);
        setWalletBalance(data.franchise.walletBalance || 0);
      }
      window.dispatchEvent(new Event('franchise-data-updated'));
      setModalOpen(false);
      setRemarks('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = orders.filter(
    (o) =>
      (o.orderId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.trackingNo || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-xl">
        <p className="text-orange-800 font-medium text-sm">
          <strong className="font-black">Notice:</strong> No Courier Charge on Minimum 3 Marksheet/Certificate Orders. For 1–2 orders, a Courier Charge of ₹70/- is applicable.
        </p>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <FileCheck className="text-indigo-600" size={28} />
            Certificate Orders
          </h2>
          <p className="text-slate-500 mt-1">Request physical certificates &amp; marksheets from NIICT Head Office.</p>
        </div>

        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <input
              type="text"
              placeholder="Search Order ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
            />
            <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
          </div>
          <button
            onClick={() => { setError(''); setModalOpen(true); }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition-colors shadow-lg shadow-indigo-200 flex-shrink-0"
          >
            <Plus size={18} /> New Order
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Order ID</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Order Date</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Quantity</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Amount</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Status</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Tracking No.</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">Loading orders...</td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">No certificate orders placed yet. Click &ldquo;New Order&rdquo; to request marksheets.</td>
                </tr>
              ) : (
                filteredOrders.map((order, i) => (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-800">{order.orderId}</td>
                    <td className="py-4 px-6 text-slate-500 font-medium text-sm">
                      {new Date(order.date).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">{order.quantity}</span>
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-700">₹{order.amount}</td>
                    <td className="py-4 px-6">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full inline-block ${
                        order.status === 'Shipped' || order.status === 'Delivered' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-600 font-medium text-sm">
                      {order.trackingNo || 'Pending'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 md:p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-black text-slate-800">Place Certificate Order</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle size={15} /> {error}
              </div>
            )}

            <form onSubmit={handleSubmitOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Number of Marksheets / Certificates</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl font-bold outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Payment Mode (Wallet: ₹{walletBalance})</label>
                <select
                  value={paymentSource}
                  onChange={(e) => setPaymentSource(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none"
                >
                  <option value="wallet">Pay from Wallet</option>
                  <option value="offline">Pay on Dispatch / Direct</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Student Names / Roll Numbers / Notes</label>
                <textarea
                  rows="2"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="List student IDs or delivery instructions"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 text-sm space-y-1">
                <div className="flex justify-between"><span>Printing ({quantity} &times; ₹100)</span><strong>₹{(Number(quantity) || 0) * 100}</strong></div>
                <div className="flex justify-between"><span>Courier Charge</span><strong>₹{courierCharge}</strong></div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-base">
                  <strong>Total Payable</strong><strong className="text-indigo-700">₹{totalAmount}</strong>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Confirm Order'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CertificateOrder;
