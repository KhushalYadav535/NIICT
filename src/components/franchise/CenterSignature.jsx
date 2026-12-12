import { useState, useEffect } from 'react';
import { PenTool, UploadCloud, CheckCircle } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const CenterSignature = () => {
  const [signaturePreview, setSignaturePreview] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    const fd = JSON.parse(localStorage.getItem('franchiseData') || '{}');
    if (fd.signatureUrl) {
      setSignaturePreview(fd.signatureUrl.startsWith('http') ? fd.signatureUrl : `${API_BASE_URL}${fd.signatureUrl}`);
    }
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setSignaturePreview(URL.createObjectURL(file));
      setMsg({ type: '', text: '' });
    }
  };

  const handleSave = async () => {
    if (!selectedFile) return;
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const token = localStorage.getItem('franchiseToken');
      const fd = new FormData();
      fd.append('signature', selectedFile);

      const res = await fetch(`${API_BASE_URL}/api/franchise/me/signature`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');

      const updated = { ...data.franchise, token };
      localStorage.setItem('franchiseData', JSON.stringify(updated));
      setSignaturePreview(`${API_BASE_URL}${data.signatureUrl}`);
      setSelectedFile(null);
      window.dispatchEvent(new Event('franchise-data-updated'));
      setMsg({ type: 'success', text: 'Center signature saved! It will appear on generated marksheets.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8">
        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
          <PenTool className="text-indigo-600" size={28} />
          Center Signature
        </h2>
        <p className="text-slate-500 mt-1">Upload an authorized center director signature (PNG/JPG) for marksheets and documents.</p>
      </div>

      {msg.text && (
        <div className={`p-4 rounded-2xl border text-sm font-semibold ${
          msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <h3 className="text-xl font-bold text-slate-800 mb-4">Upload Guidelines</h3>
            <ul className="space-y-4 text-slate-600 text-sm">
              <li className="flex gap-3">
                <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={18} />
                <span>Use a clear dark-ink signature on plain white paper or transparent PNG.</span>
              </li>
              <li className="flex gap-3">
                <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={18} />
                <span>PNG with transparent background looks best on digital marksheets.</span>
              </li>
              <li className="flex gap-3">
                <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={18} />
                <span>Maximum file size 2MB.</span>
              </li>
            </ul>

            <div className="mt-8 border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-indigo-500 hover:bg-indigo-50 transition-all cursor-pointer relative">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <UploadCloud className="mx-auto text-indigo-400 mb-3" size={40} />
              <p className="font-bold text-slate-700">Click to select signature</p>
              <p className="text-xs text-slate-500 mt-1">PNG, JPG or WEBP (Max 2MB)</p>
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold text-slate-800 mb-4">Current Signature</h3>
            <div className="border border-slate-200 bg-slate-50 rounded-2xl h-64 flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc), repeating-linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 10px 10px' }}></div>

              {signaturePreview ? (
                <img src={signaturePreview} alt="Center Signature" className="max-w-[80%] max-h-[80%] object-contain relative z-10" />
              ) : (
                <p className="text-slate-400 font-medium relative z-10">No signature uploaded yet.</p>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSave}
                disabled={!selectedFile || saving}
                className={`px-8 py-3 rounded-xl font-bold transition-all shadow-lg ${
                  selectedFile && !saving
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                }`}
              >
                {saving ? 'Saving...' : 'Save Signature'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CenterSignature;
