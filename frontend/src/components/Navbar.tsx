import React from 'react';
import { Shield, Activity, Sun, Moon, Menu, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface NavbarProps {
  activeTab: string;
  onMobileMenuToggle?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onMobileMenuToggle }) => {
  const { user } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();

  const getPageTitle = (tab: string) => {
    switch (tab) {
      case 'landing': return 'Product Overview & Architecture';
      case 'dashboard': return 'Threat Intelligence Overview';
      case 'detection': return 'Transaction Risk Scoring Engine';
      case 'explorer': return 'Transaction Audit Explorer';
      case 'graph': return 'Heterogeneous Graph Topology';
      case 'dataset': return 'IEEE-CIS Dataset Management';
      case 'model': return 'Model Training & Evaluation';
      case 'analytics': return 'Graph & Behavioral Analytics';
      case 'reports': return 'Intelligence & Audit Reports';
      case 'settings': return 'System Settings & Config';
      default: return 'GraphShield Enterprise';
    }
  };

  return (
    <header
      className={`h-16 border-b px-6 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md transition-colors ${
        isDark
          ? 'bg-[#0b0b0c]/90 border-[#29292d] text-[#f5f5f5]'
          : 'bg-white/90 border-slate-200 text-slate-900 shadow-sm'
      }`}
    >
      <div className="flex items-center space-x-4">
        {onMobileMenuToggle && (
          <button
            onClick={onMobileMenuToggle}
            className="md:hidden p-2 rounded-lg text-[#a1a1aa] hover:text-[#f5f5f5]"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-base sm:text-lg font-semibold tracking-wide flex items-center gap-2">
            <span>{getPageTitle(activeTab)}</span>
          </h1>
          <p className="text-xs text-[#a1a1aa] font-mono hidden sm:block">
            IEEE-CIS Dataset • Graph-Augmented XGBoost Engine Active
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-3 sm:space-x-4">
        {/* Backend health status badge */}
        <div
          className={`hidden sm:flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono border ${
            isDark
              ? 'bg-[#171719] border-[#29292d] text-[#22c55e]'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse"></span>
          <span>Engine Online</span>
        </div>

        {/* Model status pill */}
        <div
          className={`hidden md:flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs border ${
            isDark
              ? 'bg-[#171719] border-[#29292d] text-[#ff914d]'
              : 'bg-orange-50 border-orange-200 text-orange-700'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-[#ff6b35]" />
          <span>XGBoost + NetworkX</span>
        </div>

        {/* Theme Toggle Button in Navbar */}
        <button
          onClick={toggleTheme}
          className={`p-2 rounded-xl transition-colors border ${
            isDark
              ? 'bg-[#171719] hover:bg-[#1c1c1f] text-[#ff914d] border-[#29292d]'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
          }`}
          title={`Switch to ${isDark ? 'Light' : 'Keynote Dark'} mode`}
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User profile */}
        <div
          className={`flex items-center space-x-3 pl-3 border-l ${
            isDark ? 'border-[#29292d]' : 'border-slate-200'
          }`}
        >
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-xs font-medium">{user?.full_name || 'Lead Fraud Analyst'}</span>
            <span className="text-[10px] text-[#ff6b35] font-mono capitalize">
              {user?.role || 'Admin'}
            </span>
          </div>
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#ff6b35] to-[#ff914d] flex items-center justify-center text-white font-bold text-xs shadow-[0_0_10px_rgba(255,107,53,0.3)]">
            {user?.username ? user.username[0].toUpperCase() : 'A'}
          </div>
        </div>
      </div>
    </header>
  );
};
