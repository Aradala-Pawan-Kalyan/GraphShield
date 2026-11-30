import React from 'react';
import { useTheme } from '../context/ThemeContext';

interface RiskBadgeProps {
  riskScore: number;
  riskLevel?: string;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({ riskScore, riskLevel }) => {
  const { isDark } = useTheme();

  let level = riskLevel;
  if (!level) {
    if (riskScore >= 80) level = 'Critical';
    else if (riskScore >= 60) level = 'High';
    else if (riskScore >= 35) level = 'Medium';
    else level = 'Low';
  }

  const styles = {
    Critical: isDark
      ? 'bg-[#ef4444]/20 text-[#ef4444] border-[#ef4444]/40 shadow-[0_0_10px_rgba(239,68,68,0.25)]'
      : 'bg-red-100 text-red-700 border-red-300',
    High: isDark
      ? 'bg-[#ff6b35]/20 text-[#ff6b35] border-[#ff6b35]/40 shadow-[0_0_10px_rgba(255,107,53,0.25)]'
      : 'bg-orange-100 text-orange-700 border-orange-300',
    Medium: isDark
      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
      : 'bg-amber-100 text-amber-700 border-amber-300',
    Low: isDark
      ? 'bg-[#22c55e]/20 text-[#22c55e] border-[#22c55e]/40'
      : 'bg-emerald-100 text-emerald-700 border-emerald-300',
  };

  const currentStyle = styles[level as keyof typeof styles] || styles.Low;

  return (
    <span
      className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border ${currentStyle}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      <span>{level}</span>
      <span className="opacity-75 text-[10px]">({riskScore.toFixed(1)})</span>
    </span>
  );
};
