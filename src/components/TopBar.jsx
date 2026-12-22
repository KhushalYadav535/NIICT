import { Mail, Phone } from 'lucide-react';

const DISCLAIMER_EN =
  'Our organization does not claim that certificates are applicable for any type of government job. Because only certificates according to recruitment advertisements are valid for government jobs.';
const DISCLAIMER_HI =
  'हमारा संगठन यह दावा नहीं करता है कि प्रमाणपत्र किसी भी सरकारी नौकरी के लिए मान्य होंगे। क्योंकि सरकारी नौकरियों के लिए केवल भर्ती विज्ञापनों के अनुसार प्राप्त प्रमाणपत्र ही वैध होते हैं।';

const TopBar = () => {
  return (
    <>
      {/* Top strip — #0062cc bar with glass contact pills */}
      <div className="relative overflow-hidden bg-[#0062cc]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(480px_140px_at_12%_50%,rgba(245,158,11,0.14),transparent_70%),radial-gradient(520px_140px_at_88%_50%,rgba(37,99,235,0.16),transparent_70%)]"
        />
        <div className="relative mx-auto flex h-11 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
            <a
              href="mailto:niict01@gmail.com"
              aria-label="Email niict01@gmail.com"
              className="group flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-3 pr-3.5 backdrop-blur transition-all duration-300 hover:-translate-y-px hover:border-amber-400/50 hover:bg-white/[0.08] hover:shadow-[0_6px_20px_-6px_rgba(245,158,11,0.45)]"
            >
              <Mail size={13} className="shrink-0 text-amber-400 transition-transform duration-300 group-hover:scale-125" />
              <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 md:inline">
                Email
              </span>
              <span className="text-[12px] font-medium text-slate-100 sm:text-[13px]">niict01@gmail.com</span>
            </a>
            <a
              href="tel:+918182838680"
              aria-label="Call +91 8182838680"
              className="group flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-3 pr-3.5 backdrop-blur transition-all duration-300 hover:-translate-y-px hover:border-amber-400/50 hover:bg-white/[0.08] hover:shadow-[0_6px_20px_-6px_rgba(245,158,11,0.45)]"
            >
              <Phone size={13} className="shrink-0 text-amber-400 transition-transform duration-300 group-hover:scale-125" />
              <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 md:inline">
                Phone
              </span>
              <span className="text-[12px] font-medium text-slate-100 sm:text-[13px]">+91 8182838680</span>
            </a>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-amber-400 via-pink-500 to-blue-500 opacity-90"
        />
      </div>

      {/* Scrolling Disclaimer — English followed by Hindi (original light strip) */}
      <div className="bg-amber-50 border-b border-amber-200 py-1">
        <marquee
          direction="left"
          onMouseOver={(e) => e.target.stop()}
          onMouseOut={(e) => e.target.start()}
          className="text-xs text-amber-800"
        >
          <span className="font-semibold">Disclaimer!</span> {DISCLAIMER_EN}{' '}
          <span className="font-semibold">अस्वीकरण!</span>{' '}
          <span lang="hi">{DISCLAIMER_HI}</span>
        </marquee>
      </div>
    </>
  );
};

export default TopBar;
