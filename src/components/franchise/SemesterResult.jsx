import { useState, useEffect } from 'react';
import { Calendar, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

const SemesterResult = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('generated');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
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
        console.error('Failed to load semester results:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  const filteredStudents = students.filter((s) => {
    const isGenerated = s.resultStatus === 'generated';
    const matchesTab = activeTab === 'generated' ? isGenerated : !isGenerated;
    const q = searchTerm.toLowerCase();
    return (
      matchesTab &&
      ((s.studentName || '').toLowerCase().includes(q) ||
        (s.studentId || '').toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <Calendar className="text-indigo-600" size={28} />
            Semester Results
          </h2>
          <p className="text-slate-500 mt-1">Manage generated and pending semester results for your center.</p>
        </div>

        <div className="relative w-full md:w-64">
          <input
            type="text"
            placeholder="Search student..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
          />
          <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setActiveTab('generated')}
            className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${activeTab === 'generated' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Generated Results
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex-1 py-4 font-bold text-sm tracking-wide transition-all ${activeTab === 'pending' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Pending Results
          </button>
        </div>

        <div className="overflow-x-auto p-4 md:p-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="py-4 px-4 font-semibold text-slate-600 text-sm">Student Info</th>
                <th className="py-4 px-4 font-semibold text-slate-600 text-sm">Course &amp; Semester</th>
                <th className="py-4 px-4 font-semibold text-slate-600 text-sm text-center">Marks (%)</th>
                <th className="py-4 px-4 font-semibold text-slate-600 text-sm text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-slate-500">Loading...</td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-slate-500">
                    No {activeTab} results found.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student._id} className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-4">
                      <p className="font-bold text-slate-800">{student.studentName}</p>
                      <p className="text-xs text-slate-500 font-medium">{student.studentId} | {student.session}</p>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex flex-col gap-1 items-start">
                        <span className="text-xs text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded">{student.courseInterest || student.courseType}</span>
                        <span className="text-xs text-slate-600 font-bold bg-slate-100 px-2 py-0.5 rounded">{student.semester || 'Final'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      {student.marks !== null && student.marks !== undefined ? (
                        <span className="font-black text-emerald-600 text-lg">{student.marks}%</span>
                      ) : (
                        <span className="text-slate-400 text-sm italic">Not Generated</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <button
                        onClick={() => navigate('/franchise-dashboard/add-update-marks')}
                        className="text-indigo-600 font-bold hover:underline text-sm"
                      >
                        {activeTab === 'generated' ? 'Update Marks' : 'Enter Marks'}
                      </button>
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

export default SemesterResult;
