'use client';

import { useState, useEffect } from 'react';
import { Tooltip, Button, Popover } from 'antd';
import { 
  Map, 
  BookOpen, 
  Bus, 
  Wallet, 
  CloudSun, 
  Mic
} from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

export default function TripPlannerButton() {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
  };

  const options = [
    {
      key: 'planner',
      icon: <Map size={18} className="text-blue-500" />,
      title: 'Trip Planner',
      desc: 'Plan trips, stops, packing and expenses',
      path: '/planner'
    },
    {
      key: 'guide',
      icon: <BookOpen size={18} className="text-pink-500" />,
      title: 'Travel Guide',
      desc: 'Local tips and information',
      path: '/toolkit?tool=guide'
    },
    {
      key: 'bus',
      icon: <Bus size={18} className="text-teal-500" />,
      title: 'Bus & Train',
      desc: 'Official timetables and tickets',
      path: '/toolkit?tool=transport'
    },
    {
      key: 'currency',
      icon: <Wallet size={18} className="text-orange-500" />,
      title: 'Currency Converter',
      desc: 'Convert currencies easily',
      path: '/toolkit?tool=currency'
    },
    {
      key: 'weather',
      icon: <CloudSun size={18} className="text-yellow-500" />,
      title: 'Weather',
      desc: 'Seven-day forecast for your city',
      path: '/toolkit?tool=weather'
    },
    {
      key: 'phrasebook',
      icon: <Mic size={18} className="text-indigo-500" />,
      title: 'Phrasebook',
      desc: 'Everyday Darija, the Arabic of Morocco',
      path: '/toolkit?tool=phrases'
    }
  ];

  const [searchTerm, setSearchTerm] = useState('');

  const filteredOptions = options.filter(option => {
    const matchesSearch = option.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         option.desc.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const handleClick = (opt: { path: string }) => {
    setOpen(false);
    router.push(opt.path);
  };

  const content = (
    <div className="w-80 md:w-96 max-h-[80vh] flex flex-col bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-cyan-50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Map className="text-blue-500" size={20} />
            Travel Toolkit
          </h3>
        </div>

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search travel tools..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
          />
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={14} />
        </div>
      </div>

      {/* Options List */}
      <div className="flex-1 overflow-y-auto p-2">
        <AnimatePresence>
          {filteredOptions.length > 0 ? (
            <div className="space-y-1">
              {filteredOptions.map((opt) => (
                <motion.div
                  key={opt.key}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.2 }}
                >
                  <Button
                    onClick={() => handleClick(opt)}
                    className="flex items-center gap-3 !h-auto !py-3 px-4 rounded-lg transition-all hover:bg-gray-50 w-full text-left"
                  >
                    <div className="flex-shrink-0">
                      {opt.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-800 truncate">
                        {opt.title}
                      </div>
                      <div className="text-xs text-gray-500 truncate">{opt.desc}</div>
                    </div>
                    <div className="flex-shrink-0 text-gray-300">
                      <ChevronRight size={16} />
                    </div>
                  </Button>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Map size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">No tools found for "{searchTerm}"</p>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-100 bg-gray-50">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{filteredOptions.length} tool{filteredOptions.length === 1 ? '' : 's'}</span>
          <span className="flex items-center gap-1">
            <Map size={12} />
            For your trip to Morocco
          </span>
        </div>
      </div>
    </div>
  );

  // It would only cover the forms there, or the toolkit itself.
  if (/^\/(auth|toolkit)/.test(pathname)) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={`fixed z-[44] ${isMobile ? 'bottom-20 right-4' : 'bottom-6 right-6'}`}
    >
      <Popover
        content={content}
        trigger="click"
        open={open}
        onOpenChange={handleOpenChange}
        placement={isMobile ? "topRight" : "topLeft"}
        styles={{ body: { borderRadius: 12, padding: 0 } }}
      >
        <Tooltip
          title="Travel Toolkit"
          placement={isMobile ? "top" : "left"}
          mouseEnterDelay={0.2}
        >
          <div className="relative">
            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 opacity-20 blur-xl" />
            <Button
              shape="circle"
              size="large"
              icon={<Globe size={22} />}
              aria-label="Travel Toolkit"
              className="relative shadow-xl hover:shadow-2xl transition-all duration-300 backdrop-blur-md border border-white/20"
              style={{
                background: 'linear-gradient(135deg, #1890ff 0%, #13c2c2 100%)',
                borderColor: '#1890ff',
                color: '#fff',
                width: isMobile ? '48px' : '64px',
                height: isMobile ? '48px' : '64px',
              }}
            />
          </div>
        </Tooltip>
      </Popover>
    </motion.div>
  );
}

// Helper Icons
const SearchIcon = ({ size = 16, className = "" }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    className={className}
  >
    <circle cx="11" cy="11" r="8"></circle>
    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
  </svg>
);

const Globe = ({ size = 22 }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2"
  >
    <circle cx="12" cy="12" r="10"></circle>
    <line x1="2" y1="12" x2="22" y2="12"></line>
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
  </svg>
);

const ChevronRight = ({ size = 16 }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2"
  >
    <polyline points="9 18 15 12 9 6"></polyline> 
  </svg>
);