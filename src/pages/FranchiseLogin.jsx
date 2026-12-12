import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, AlertCircle, Clock, Eye, EyeOff, Building2, ArrowRight, ShieldAlert } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const FranchiseLogin = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [statusCode, setStatusCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const existingSession = localStorage.getItem('franchiseToken') && localStorage.getItem('franchiseData');

  useEffect(() => {
    // Keep user on login screen unless they click Continue, or let them switch center
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusCode('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/franchise/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), email: identifier.trim(), password })
      });

      const data = await response.json();

      if (!response.ok) {
        setStatusCode(data.code || '');
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('franchiseToken', data.token);
      localStorage.setItem('franchiseData', JSON.stringify(data));
      navigate('/franchise-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#1a237e] via-[#283593] to-[#0d1b5e] py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white rounded-2xl shadow-2xl p-8 md:p-10 w-full max-w-md"
      >
        <div className="text-center mb-7">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
            className="inline-flex items-center justify-center w-16 h-16 bg-[#1a237e] rounded-full mb-4 shadow-md"
          >
            <Building2 size={32} className="text-white" />
          </motion.div>
          <h1 className="text-2xl font-bold text-gray-900">Center Login</h1>
          <p className="text-gray-500 mt-1 text-sm">Sign in to your NIICT Authorised Training Centre</p>
        </div>

        {existingSession && (
          <div className="mb-5 p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2">
            <div className="text-xs text-blue-900">
              <p className="font-bold">Already signed in</p>
              <p className="text-blue-700">Open your active Center Dashboard</p>
            </div>
            <Link
              to="/franchise-dashboard"
              className="px-3 py-1.5 rounded-lg bg-[#1a237e] text-white text-xs font-bold flex items-center gap-1 hover:bg-[#0d1b5e]"
            >
              Dashboard <ArrowRight size={13} />
            </Link>
          </div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`px-4 py-3 rounded-xl flex items-start gap-2.5 mb-6 border text-sm ${
              statusCode === 'PENDING_APPROVAL'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : statusCode === 'SUSPENDED'
                ? 'bg-orange-50 border-orange-200 text-orange-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {statusCode === 'PENDING_APPROVAL' ? (
              <Clock size={18} className="flex-shrink-0 mt-0.5 text-amber-600" />
            ) : statusCode === 'SUSPENDED' ? (
              <ShieldAlert size={18} className="flex-shrink-0 mt-0.5 text-orange-600" />
            ) : (
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-medium leading-snug">{error}</p>
              {statusCode === 'PENDING_APPROVAL' && (
                <Link to="/franchise#track-verify" className="text-xs font-bold underline mt-1 inline-block">
                  Check Application Status &rarr;
                </Link>
              )}
            </div>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              <Mail size={14} className="inline mr-1" /> Email Address or Center Code
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#1a237e] focus:border-transparent outline-none transition-all text-gray-900"
              placeholder="e.g. center@gmail.com or NIICT-ATC-001"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              <Lock size={14} className="inline mr-1" /> Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#1a237e] focus:border-transparent outline-none transition-all text-gray-900 pr-12"
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1a237e] hover:bg-[#0d1b5e] text-white py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md"
          >
            {loading ? (
              <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Signing in...</>
            ) : (
              'Sign In to Center Portal'
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-between text-sm">
          <div>
            <p className="text-gray-500 text-xs">Want a new franchise?</p>
            <Link to="/franchise#registration-form" className="text-[#1a237e] font-bold hover:underline">
              New Registration
            </Link>
          </div>
          <Link to="/franchise#track-verify" className="text-xs font-semibold text-gray-600 hover:text-[#1a237e] hover:underline">
            Track Status
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default FranchiseLogin;
