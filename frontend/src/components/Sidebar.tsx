import React, { useState } from 'react';
import {
  Sparkles,
  LayoutDashboard,
  SearchCode,
  TableProperties,
  Network,
  Database,
  Cpu,
  BarChart3,
  FileSpreadsheet,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isCollapsed?: boolean;
  setIsCollapsed?: (collapsed: boolean) => void;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isCollapsed = false,
  setIsCollapsed,
  isMobileOpen = false,
  setIsMobileOpen,
}) => {
  const { logout, user } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const [collapsedInternal, setCollapsedInternal] = useState(false);

  const collapsed = setIsCollapsed !== undefined ? isCollapsed : collapsedInternal;
  const setCollapsed = setIsCollapsed || setCollapsedInternal;

  const navItems = [
    { id: 'landing', label: 'Product Overview', icon: Sparkles, badge: 'Keynote' },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'detection', label: 'Transaction Detection', icon: SearchCode, badge: 'Live' },
    { id: 'explorer', label: 'Transaction Explorer', icon: TableProperties, badge: null },
    { id: 'graph', label: 'Graph Visualization', icon: Network, badge: 'NetworkX' },
    { id: 'dataset', label: 'Dataset Management', icon: Database, badge: 'IEEE-CIS' },
    { id: 'model', label: 'Model Training', icon: Cpu, badge: '8 Models' },
    { id: 'analytics', label: 'Fraud Analytics', icon: BarChart3, badge: null },
    { id: 'reports', label: 'Reports', icon: FileSpreadsheet, badge: 'Audit' },
    { id: 'settings', label: 'Settings', icon: Settings, badge: null },
  ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    if (setIsMobileOpen) setIsMobileOpen(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsMobileOpen && setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed md:sticky top-0 z-50 h-screen transition-all duration-300 flex flex-col border-r select-none
          ${collapsed ? 'w-20' : 'w-64'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          ${
            isDark
              ? 'bg-[#111113] border-[#29292d] text-[#f5f5f5]'
              : 'bg-white border-slate-200 text-slate-800'
          }
        `}
      >
        {/* Brand header */}
        <div
          className={`h-16 border-b flex items-center px-4 justify-between ${
            isDark ? 'border-[#29292d]' : 'border-slate-200'
          }`}
        >
          <div
            className="flex items-center gap-3 cursor-pointer overflow-hidden"
            onClick={() => handleSelect('landing')}
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ff6b35] to-[#ff914d] flex items-center justify-center flex-shrink-0 shadow-[0_0_15px_rgba(255,107,53,0.35)]">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-extrabold text-sm tracking-wider font-mono text-[#f5f5f5] dark:text-[#f5f5f5]">
                  GRAPH<span className="text-[#ff6b35]">SHIELD</span>
                </span>
                <span className="text-[10px] text-[#a1a1aa] font-mono tracking-tight truncate">
                  FRAUD INTELLIGENCE
                </span>
              </div>
            )}
          </div>

          {/* Collapse toggle (desktop only) */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`hidden md:flex p-1.5 rounded-lg text-[#a1a1aa] hover:text-[#f5f5f5] transition-colors ${
              isDark ? 'hover:bg-[#1c1c1f]' : 'hover:bg-slate-100'
            }`}
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {!collapsed && (
            <div className="px-3 pb-2 text-[10px] uppercase tracking-wider text-[#a1a1aa]/70 font-semibold font-mono">
              Intelligence Modules
            </div>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center rounded-xl text-sm font-medium transition-all duration-200 relative group
                  ${collapsed ? 'justify-center p-3' : 'justify-between px-3.5 py-2.5'}
                  ${
                    isActive
                      ? isDark
                        ? 'bg-[#1c1c1f] text-[#f5f5f5] border border-[#ff6b35]/50 shadow-[0_0_12px_rgba(255,107,53,0.2)]'
                        : 'bg-orange-50 text-orange-600 border border-orange-200'
                      : isDark
                      ? 'text-[#a1a1aa] hover:text-[#f5f5f5] hover:bg-[#171719]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }
                `}
              >
                {/* Active left indicator pill */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-[#ff6b35]" />
                )}

                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#ff6b35]'
                        : isDark
                        ? 'text-[#a1a1aa] group-hover:text-[#f5f5f5]'
                        : 'text-slate-500 group-hover:text-slate-900'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!collapsed && item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                      isActive
                        ? isDark
                          ? 'bg-[#ff6b35]/20 text-[#ff914d] border border-[#ff6b35]/30'
                          : 'bg-orange-100 text-orange-700'
                        : isDark
                        ? 'bg-[#171719] text-[#a1a1aa]'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer with Theme Switcher & Logout */}
        <div
          className={`p-3 border-t space-y-2 ${
            isDark ? 'border-[#29292d] bg-[#0b0b0c]/80' : 'border-slate-200 bg-slate-50'
          }`}
        >
          {/* Theme toggle switch */}
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center rounded-xl p-2.5 text-xs font-medium transition-colors ${
              collapsed ? 'justify-center' : 'justify-between px-3'
            } ${
              isDark
                ? 'bg-[#171719] hover:bg-[#1c1c1f] text-[#f5f5f5] border border-[#29292d]'
                : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-sm'
            }`}
            title={`Switch to ${isDark ? 'Normal/Light' : 'Keynote Dark'} mode`}
          >
            <div className="flex items-center gap-2">
              {isDark ? (
                <Sun className="w-4 h-4 text-[#ff914d]" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
              {!collapsed && (
                <span>{isDark ? 'Keynote Dark' : 'Normal Light'}</span>
              )}
            </div>
            {!collapsed && (
              <span className="text-[10px] font-mono text-[#a1a1aa]">
                {isDark ? 'Toggle' : 'Toggle'}
              </span>
            )}
          </button>

          {/* User / Sign Out */}
          <button
            onClick={logout}
            className={`w-full flex items-center rounded-xl p-2.5 text-xs transition-colors ${
              collapsed ? 'justify-center' : 'justify-start space-x-2'
            } ${
              isDark
                ? 'text-[#a1a1aa] hover:text-[#ef4444] hover:bg-[#171719]'
                : 'text-slate-600 hover:text-red-600 hover:bg-slate-100'
            }`}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
