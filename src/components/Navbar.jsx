import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, X, LogIn, UserPlus, Building2 } from 'lucide-react';
import niictLogo from '../assets/logo.jpg';

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const location = useLocation();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 60);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.hash, location.search]);

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'About Us', path: '/about' },
    { label: 'Courses', path: '/courses' },
    { label: 'Affiliations', path: '/about' },
    {
      label: 'Student',
      dropdown: [
        { label: 'Semester Result', path: '/student-results?tab=semester' },
        { label: 'Final Result', path: '/student-results?tab=final' },
        { label: 'Admit Card', path: '/admit-card' },
        { label: 'Marksheet Verification', path: '/verification', isSpecial: true },
      ]
    },
    { label: 'Results', path: '/results' },
    { label: 'Exam', path: '/exam', badge: 'LIVE' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav ref={dropdownRef} className={`sticky top-0 z-[1030] transition-all duration-300 bg-white ${isScrolled ? 'shadow-md' : 'shadow-sm'}`}>
      {/* Top gradient border */}
      <div className="h-1 bg-gradient-to-r from-purple-700 via-pink-600 to-orange-500"></div>
      
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          {/* Left Logo & Name - NIICT */}
          <Link to="/" className="flex items-center gap-3">
            <img 
              src={niictLogo} 
              alt="NIICT Logo" 
              className="h-20"
            />
            <div className="flex flex-col">
              <span className="text-[#245894] font-bold text-xl tracking-wide">NIICT</span>
              <span className="text-gray-600 text-xs uppercase tracking-wider">NIICT Computer Institute Janghai</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-0">
            {navItems.map((item, idx) => (
              <div key={idx} className="relative">
                {item.dropdown ? (
                  <>
                    <button
                      onClick={() => setOpenDropdown(openDropdown === idx ? null : idx)}
                      className={`flex items-center gap-1 px-4 py-2 text-sm font-semibold transition-colors h-20 ${
                        openDropdown === idx ? 'text-[#d13030]' : 'text-gray-800 hover:text-[#d13030]'
                      }`}
                    >
                      {item.label}
                      <ChevronDown size={12} className={`transition-transform ${openDropdown === idx ? 'rotate-180' : ''}`} />
                    </button>
                    {openDropdown === idx && (
                      <div className="absolute top-full left-0 mt-0 w-52 bg-white shadow-lg border border-gray-100 py-2 z-50 rounded-b-lg">
                        {item.dropdown.map((drop, di) => (
                          <Link
                            key={di}
                            to={drop.path}
                            className={`block px-4 py-2.5 text-sm transition-colors ${
                              drop.isSpecial
                                ? 'text-emerald-700 font-bold bg-emerald-50/70 hover:bg-emerald-100/80 hover:text-emerald-800'
                                : 'text-gray-700 hover:text-[#d13030] hover:bg-gray-50'
                            }`}
                          >
                            {drop.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    to={item.path}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold transition-colors h-20 ${
                      isActive(item.path) ? 'text-[#d13030] border-b-2 border-[#d13030]' : 'text-gray-800 hover:text-[#d13030]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="relative flex items-center">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60"></span>
                        <span className="relative inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white tracking-wide shadow-sm">
                          {item.badge}
                        </span>
                      </span>
                    )}
                  </Link>
                )}
              </div>
            ))}

            {/* Franchise Dropdown Button */}
            <div className="relative ml-3">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'franchise' ? null : 'franchise')}
                className="flex items-center gap-1.5 bg-[#245894] text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[#1a3f6a] transition-colors uppercase shadow-sm"
              >
                <span>Franchise</span>
                <ChevronDown size={14} className={`transition-transform ${openDropdown === 'franchise' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'franchise' && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white shadow-xl border border-gray-100 rounded-2xl py-2 z-50 overflow-hidden">
                  <div className="px-4 py-2 border-b border-gray-100 bg-slate-50/70">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">NIICT Franchise Portal</p>
                  </div>
                  <Link
                    to="/franchise#registration-form"
                    onClick={() => setOpenDropdown(null)}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-blue-50/70 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#245894] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <UserPlus size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">New Registration</p>
                      <p className="text-xs text-gray-500">Apply for a new computer center</p>
                    </div>
                  </Link>
                  <Link
                    to="/franchise-login"
                    onClick={() => setOpenDropdown(null)}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-emerald-50/70 transition-colors border-t border-gray-50"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <LogIn size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">Center Login</p>
                      <p className="text-xs text-gray-500">Approved center dashboard login</p>
                    </div>
                  </Link>
                  <Link
                    to="/franchise"
                    onClick={() => setOpenDropdown(null)}
                    className="flex items-start gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors border-t border-gray-100 text-xs font-semibold text-[#245894]"
                  >
                    <Building2 size={15} className="mt-0.5 flex-shrink-0" />
                    <span>Franchise Details &amp; Verify Center</span>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile menu button */}
          <button onClick={() => setIsMobileOpen(!isMobileOpen)} className="lg:hidden p-2 text-gray-800 hover:text-[#d13030]">
            {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileOpen && (
        <div className="lg:hidden bg-white border-t border-gray-100 shadow-lg">
          <div className="px-4 py-3 space-y-1">
            {navItems.map((item, idx) => (
              <div key={idx}>
                {item.dropdown ? (
                  <>
                    <button
                      onClick={() => setOpenDropdown(openDropdown === idx ? null : idx)}
                      className="flex items-center justify-between w-full px-4 py-3 text-sm font-semibold text-gray-800 hover:text-[#d13030] hover:bg-gray-50 rounded-md"
                    >
                      {item.label}
                      <ChevronDown size={14} className={`transition-transform ${openDropdown === idx ? 'rotate-180' : ''}`} />
                    </button>
                    {openDropdown === idx && (
                      <div className="pl-4 space-y-1 pb-2">
                        {item.dropdown.map((drop, di) => (
                          <Link key={di} to={drop.path} className={`block px-4 py-2.5 text-sm rounded-md transition-colors ${
                            drop.isSpecial
                              ? 'text-emerald-700 font-bold bg-emerald-50 hover:bg-emerald-100'
                              : 'text-gray-700 hover:text-[#d13030] hover:bg-gray-50'
                          }`}>
                            {drop.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <Link to={item.path} className={`flex items-center justify-between px-4 py-3 text-sm font-semibold rounded-md ${
                    isActive(item.path) ? 'text-[#d13030] bg-gray-50' : 'text-gray-800 hover:text-[#d13030] hover:bg-gray-50'
                  }`}>
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-sm">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                )}
              </div>
            ))}
            <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
              <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">Franchise</p>
              <Link
                to="/franchise#registration-form"
                onClick={() => setIsMobileOpen(false)}
                className="flex items-center justify-center gap-2 bg-[#245894] text-white px-5 py-3 rounded-full text-sm font-semibold hover:bg-[#1a3f6a] transition-colors uppercase"
              >
                <UserPlus size={16} /> New Registration
              </Link>
              <Link
                to="/franchise-login"
                onClick={() => setIsMobileOpen(false)}
                className="flex items-center justify-center gap-2 border border-[#245894] text-[#245894] px-5 py-3 rounded-full text-sm font-semibold hover:bg-gray-50 transition-colors uppercase"
              >
                <LogIn size={16} /> Center Login
              </Link>
              <Link
                to="/franchise"
                onClick={() => setIsMobileOpen(false)}
                className="block text-center text-xs font-semibold text-gray-500 py-1.5 hover:text-[#245894]"
              >
                Franchise Details &amp; Verify Center
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
