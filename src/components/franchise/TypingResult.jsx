import { useState, useEffect } from 'react';
import { Keyboard, Search, Save } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const TypingResult = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const fd = JSON.parse(localStorage.getItem('franchiseData') || '{}');
      const token = localStorage.getItem('franchiseToken') || '';
      const res = await fetch(`${API_BASE_URL}/api/students?franchiseId=${fd._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStudents(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSpeedChange = (id, field, value) => {
    setStudents((prev) =>
      prev.map((s) => (s._id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const changed = students.filter(
        (s) =>
          (s.typingSpeedEng !== null && s.typingSpeedEng !== undefined && s.typingSpeedEng !== '') ||
          (s.typingSpeedHin !== null && s.typingSpeedHin !== undefined && s.typingSpeedHin !== '')
      );
      await Promise.all(
        changed.map((s) => {
          const bestWpm = Math.max(Number(s.typingSpeedEng) || 0, Number(s.typingSpeedHin) || 0);
          const grade = bestWpm >= 45 ? 'A+' : bestWpm >= 35 ? 'A' : bestWpm >= 25 ? 'B' : 'C';
          return fetch(`${API_BASE_URL}/api/students/${s._id}/marks`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              typingSpeedEng: s.typingSpeedEng === '' ? null : Number(s.typingSpeedEng),
              typingSpeedHin: s.typingSpeedHin === '' ? null : Number(s.typingSpeedHin),
              grade
            })
          });
        })
      );
      setMsg('Typing speeds saved!');
      await fetchStudents();
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const q = searchTerm.toLowerCase();
    return (
      (s.studentName || '').toLowerCase().includes(q) ||
      (s.studentId || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <Keyboard className="text-indigo-600" size={28} />
            Typing Results
          </h2>
          <p className="text-slate-500 mt-1">Record and view English &amp; Hindi typing speeds (WPM) for your students.</p>
        </div>

        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <input
              type="text"
              placeholder="Search student..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
            />
            <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-3 rounded-xl flex items-center gap-2 transition-colors flex-shrink-0 disabled:opacity-50"
          >
            <Save size={18} /> {saving ? 'Saving...' : 'Save WPM'}
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {msg}
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Student ID</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Student Name</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Course</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm text-center">English (WPM)</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm text-center">Hindi (WPM)</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm text-center">Grade</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">Loading...</td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">No students enrolled at your center yet.</td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student._id} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-700">{student.studentId}</td>
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-800">{student.studentName}</p>
                      <p className="text-xs text-slate-500">{student.session}</p>
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-medium text-slate-700 bg-slate-100 px-3 py-1 rounded-full text-xs">
                        {student.courseInterest || student.courseType || '—'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <input
                        type="number"
                        min="0"
                        value={student.typingSpeedEng ?? ''}
                        onChange={(e) => handleSpeedChange(student._id, 'typingSpeedEng', e.target.value)}
                        placeholder="-"
                        className="w-20 px-2 py-1.5 border border-slate-200 rounded-lg text-center font-bold text-indigo-600 outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="py-4 px-6 text-center">
                      <input
                        type="number"
                        min="0"
                        value={student.typingSpeedHin ?? ''}
                        onChange={(e) => handleSpeedChange(student._id, 'typingSpeedHin', e.target.value)}
                        placeholder="-"
                        className="w-20 px-2 py-1.5 border border-slate-200 rounded-lg text-center font-bold text-indigo-600 outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-black flex items-center justify-center mx-auto text-sm border-2 border-emerald-200">
                        {student.grade || '—'}
                      </div>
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

export default TypingResult;
