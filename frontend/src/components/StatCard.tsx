import React from 'react';
import { LucideIcon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  change?: string;
  isPositive?: boolean;
  icon: LucideIcon;
  colorScheme?: 'orange' | 'purple' | 'cyan' | 'red' | 'green' | 'amber';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  change,
  isPositive,
  icon: Icon,
  colorScheme = 'orange',
}) => {
  const { isDark } = useTheme();

  const colorMap = {
    orange: {
      border: isDark ? 'border-[#29292d] hover:border-[#ff6b35]/50' : 'border-slate-200 hover:border-orange-300',
      iconBg: isDark ? 'bg-[#ff6b35]/15 text-[#ff6b35]' : 'bg-orange-100 text-orange-600',
      glow: 'shadow-[0_0_20px_rgba(255,107,53,0.15)]',
    },
    purple: {
      border: isDark ? 'border-[#29292d] hover:border-purple-500/50' : 'border-slate-200 hover:border-purple-300',
      iconBg: isDark ? 'bg-purple-500/15 text-purple-400' : 'bg-purple-100 text-purple-600',
      glow: 'shadow-purple-500/5',
    },
    cyan: {
      border: isDark ? 'border-[#29292d] hover:border-cyan-500/50' : 'border-slate-200 hover:border-cyan-300',
      iconBg: isDark ? 'bg-cyan-500/15 text-cyan-400' : 'bg-cyan-100 text-cyan-600',
      glow: 'shadow-cyan-500/5',
    },
    red: {
      border: isDark ? 'border-[#29292d] hover:border-[#ef4444]/50' : 'border-slate-200 hover:border-red-300',
      iconBg: isDark ? 'bg-[#ef4444]/15 text-[#ef4444]' : 'bg-red-100 text-red-600',
      glow: 'shadow-[0_0_20px_rgba(239,68,68,0.15)]',
    },
    green: {
      border: isDark ? 'border-[#29292d] hover:border-[#22c55e]/50' : 'border-slate-200 hover:border-emerald-300',
      iconBg: isDark ? 'bg-[#22c55e]/15 text-[#22c55e]' : 'bg-emerald-100 text-emerald-600',
      glow: 'shadow-[0_0_20px_rgba(34,197,94,0.15)]',
    },
    amber: {
      border: isDark ? 'border-[#29292d] hover:border-amber-500/50' : 'border-slate-200 hover:border-amber-300',
      iconBg: isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-100 text-amber-600',
      glow: 'shadow-amber-500/5',
    },
  };

  const scheme = colorMap[colorScheme] || colorMap.orange;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-0.5 group ${scheme.border} ${
        isDark
          ? 'bg-[#171719] text-[#f5f5f5] shadow-keynote-card'
          : 'bg-white text-slate-900 shadow-sm hover:shadow-md'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-[#a1a1aa] tracking-wide uppercase font-mono">
          {title}
        </span>
        <div className={`p-2 rounded-xl ${scheme.iconBg} transition-transform group-hover:scale-110`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="flex items-baseline space-x-2">
        <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">{value}</h3>
        {change && (
          <span
            className={`text-xs font-semibold font-mono ${
              isPositive ? 'text-[#22c55e]' : 'text-[#ef4444]'
            }`}
          >
            {change}
          </span>
        )}
      </div>

      {subtitle && <p className="text-xs text-[#a1a1aa] mt-1.5 font-mono">{subtitle}</p>}
    </div>
  );
};
