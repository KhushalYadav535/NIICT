import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Assignments from './Assignments';
import CourseMaterials from './CourseMaterials';
import ClassSchedule from './ClassSchedule';
import ProgressReport from './ProgressReport';
import StudentVerification from './StudentVerification';

function StudentPortal() {
  const { section } = useParams();
  const navigate = useNavigate();

  const menuItems = [
    { id: 'verification', label: 'Marksheet Verification', icon: '🛡️' },
    { id: 'materials', label: 'Course Materials', icon: '📚' },
    { id: 'schedule', label: 'Class Schedule', icon: '📅' },
    { id: 'assignments', label: 'Assignments', icon: '📝' },
    { id: 'progress', label: 'Progress Report', icon: '📊' },
  ];

  React.useEffect(() => {
    if (!section) {
      navigate('/student-portal/verification', { replace: true });
    }
  }, [section, navigate]);

  const renderContent = () => {
    switch (section) {
      case 'verification':
        return <StudentVerification />;
      case 'assignments':
        return <Assignments />;
      case 'materials':
        return <CourseMaterials />;
      case 'schedule':
        return <ClassSchedule />;
      case 'progress':
        return <ProgressReport />;
      default:
        return <StudentVerification />;
    }
  };

  return (
    <div className="student-portal min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center gap-2 mb-6 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm no-print">
          {menuItems.map((item) => (
            <Link
              key={item.id}
              to={`/student-portal/${item.id}`}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${
                section === item.id
                  ? 'bg-[#245894] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
          <Link
            to="/student-results"
            className="px-4 py-2 rounded-xl text-sm font-bold text-[#245894] bg-blue-50 hover:bg-blue-100 ml-auto"
          >
            Course Results
          </Link>
          <Link
            to="/admit-card"
            className="px-4 py-2 rounded-xl text-sm font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
          >
            Admit Card
          </Link>
        </div>

        <div className="portal-main">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}

export default StudentPortal;
