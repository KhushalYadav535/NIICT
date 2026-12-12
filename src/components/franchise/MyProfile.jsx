import { useState, useEffect } from 'react';
import { User, Mail, Phone, MapPin, Building2, Key, ShieldCheck, Monitor, Save } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const MyProfile = () => {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    contact2: '',
    whatsapp: '',
    instituteAddress: '',
    ownerAddress: '',
    totalComputers: 0,
    centerAreaSqFt: 0,
    staffCount: 1,
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    const data = localStorage.getItem('franchiseData');
    if (data) {
      const parsed = JSON.parse(data);
      setProfile(parsed);
      setForm((prev) => ({
        ...prev,
        contact2: parsed.contact2 || '',
        whatsapp: parsed.whatsapp || '',
        instituteAddress: parsed.instituteAddress || '',
        ownerAddress: parsed.ownerAddress || '',
        totalComputers: parsed.totalComputers ?? 0,
        centerAreaSqFt: parsed.centerAreaSqFt ?? 0,
        staffCount: parsed.staffCount ?? 1
      }));
    }
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    if (form.newPassword) {
      if (!form.currentPassword) {
        setMsg({ type: 'error', text: 'Please enter your current password to change password.' });
        return;
      }
      if (form.newPassword.length < 6) {
        setMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
        return;
      }
      if (form.newPassword !== form.confirmPassword) {
        setMsg({ type: 'error', text: 'New password and confirm password do not match.' });
        return;
      }
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('franchiseToken');
      const payload = {
        contact2: form.contact2,
        whatsapp: form.whatsapp,
        instituteAddress: form.instituteAddress,
        ownerAddress: form.ownerAddress,
        totalComputers: Number(form.totalComputers) || 0,
        centerAreaSqFt: Number(form.centerAreaSqFt) || 0,
        staffCount: Number(form.staffCount) || 1
      };
      if (form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword = form.newPassword;
      }

      const res = await fetch(`${API_BASE_URL}/api/franchise/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update profile');

      const updated = { ...data.franchise, token };
      localStorage.setItem('franchiseData', JSON.stringify(updated));
      setProfile(updated);
      setForm((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      window.dispatchEvent(new Event('franchise-data-updated'));
      setMsg({ type: 'success', text: 'Profile updated and saved successfully!' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8">
        <h2 className="text-2xl font-black text-slate-800 mb-1">My Center Profile</h2>
        <p className="text-slate-500">Manage your Authorised Training Centre profile, infrastructure details, and password.</p>
      </div>

      {msg.text && (
        <div className={`p-4 rounded-2xl border text-sm font-semibold ${
          msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 flex flex-col items-center text-center">
          <div className="w-28 h-28 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-4xl font-black border-4 border-white shadow-lg mb-5">
            {(profile.ownerName || 'C').charAt(0).toUpperCase()}
          </div>

          <h3 className="text-2xl font-black text-slate-800">{profile.ownerName}</h3>
          <p className="text-indigo-600 font-bold uppercase tracking-wider text-xs mt-1 mb-4">
            {profile.centerCode || 'Center Director'}
          </p>

          <div className="w-full bg-slate-50 rounded-2xl p-4 space-y-2.5 text-left">
            <div className="flex items-center gap-3 text-slate-600">
              <ShieldCheck size={18} className="text-green-500 flex-shrink-0" />
              <span className="font-medium text-sm">Status: <span className="text-green-600 font-bold uppercase">{profile.status}</span></span>
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <Building2 size={18} className="text-blue-500 flex-shrink-0" />
              <span className="font-medium text-sm">{profile.instituteName}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <Monitor size={18} className="text-purple-500 flex-shrink-0" />
              <span className="font-medium text-sm">{profile.totalComputers || 0} Computers &bull; {profile.centerAreaSqFt || 0} sq.ft</span>
            </div>
          </div>
        </div>

        {/* Details Form */}
        <form onSubmit={handleSave} className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
          <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-4 mb-6">Center Information</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Director Name</label>
              <div className="relative">
                <input type="text" value={profile.ownerName || ''} readOnly className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium outline-none" />
                <User size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
              <div className="relative">
                <input type="email" value={profile.email || ''} readOnly className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium outline-none" />
                <Mail size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Primary Mobile</label>
              <div className="relative">
                <input type="text" value={profile.contact1 || ''} readOnly className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium outline-none" />
                <Phone size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">District &amp; State</label>
              <div className="relative">
                <input type="text" value={`${profile.district || ''}, ${profile.state || ''}`} readOnly className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium outline-none" />
                <MapPin size={18} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">WhatsApp Number</label>
              <input type="text" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Alternate Contact</label>
              <input type="text" value={form.contact2} onChange={(e) => setForm({ ...form, contact2: e.target.value })} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Institute Address</label>
              <input type="text" value={form.instituteAddress} onChange={(e) => setForm({ ...form, instituteAddress: e.target.value })} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Total Computers</label>
              <input type="number" min="0" value={form.totalComputers} onChange={(e) => setForm({ ...form, totalComputers: e.target.value })} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Area (Sq. Ft.)</label>
              <input type="number" min="0" value={form.centerAreaSqFt} onChange={(e) => setForm({ ...form, centerAreaSqFt: e.target.value })} className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
            </div>
          </div>

          <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-4 mt-8 mb-6">Change Password (Optional)</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Current Password</label>
              <div className="relative">
                <input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} placeholder="Current password" className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
                <Key size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">New Password</label>
              <input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} placeholder="Min 6 chars" className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Confirm Password</label>
              <input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Confirm new" className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-slate-700 outline-none focus:border-indigo-500" />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl transition-colors shadow-lg shadow-indigo-200 flex items-center gap-2 disabled:opacity-50"
            >
              <Save size={18} /> {saving ? 'Saving...' : 'Update Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MyProfile;
