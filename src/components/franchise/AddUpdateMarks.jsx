import { useState, useEffect } from 'react';
import { FileText, Search, Save, CheckCircle } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const AddUpdateMarks = () => {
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

  const handleFieldChange = (id, field, value) => {
    setStudents((prev) =>
      prev.map((s) => (s._id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleSaveMarks = async () => {
    setSaving(true);
    setMsg('');
    try {
      const toUpdate = students.filter(
        (s) => s.marks !== '' && s.marks !== null && s.marks !== undefined
      );
      await Promise.all(
        toUpdate.map((s) =>
          fetch(`${API_BASE_URL}/api/students/${s._id}/marks`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              marks: Number(s.marks),
              semester: s.semester || 'Final',
              resultStatus: 'generated'
            })
          })
        )
      );
      setMsg(`Marks saved & results generated for ${toUpdate.length} student(s).`);
      await fetchStudents();
    } catch (err) {
      console.error('Failed to save marks:', err);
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
            <FileText className="text-indigo-600" size={28} />
            Add / Update Marks
          </h2>
          <p className="text-slate-500 mt-1">Input or update exam marks for your center&rsquo;s enrolled students.</p>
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
            onClick={handleSaveMarks}
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 transition-colors shadow-lg shadow-indigo-200 flex-shrink-0 disabled:opacity-50"
          >
            <Save size={18} /> {saving ? 'Saving...' : 'Save & Generate'}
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
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Session</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Course</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Semester / Term</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Marks (%)</th>
                <th className="py-4 px-6 font-semibold text-slate-600 text-sm">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-500">Loading students...</td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-500">
                    No students enrolled at your center yet. Enroll a student via &ldquo;Add Student&rdquo; first.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student._id} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-700">{student.studentId}</td>
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-800">{student.studentName}</p>
                    </td>
                    <td className="py-4 px-6 text-slate-500 font-medium">{student.session}</td>
                    <td className="py-4 px-6">
                      <span className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full text-xs">
                        {student.courseInterest || student.courseType || '—'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <input
                        type="text"
                        value={student.semester || ''}
                        onChange={(e) => handleFieldChange(student._id, 'semester', e.target.value)}
                        placeholder="e.g. Final"
                        className="w-28 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="py-4 px-6">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={student.marks ?? ''}
                        onChange={(e) => handleFieldChange(student._id, 'marks', e.target.value)}
                        placeholder="0-100"
                        className="w-24 px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-center font-bold"
                      />
                    </td>
                    <td className="py-4 px-6">
                      <span className={`items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full inline-flex ${
                        student.resultStatus === 'generated' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {student.resultStatus === 'generated' && <CheckCircle size={14} />}
                        {student.resultStatus === 'generated' ? `Generated (${student.grade || '—'})` : 'Pending'}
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

export default AddUpdateMarks;
