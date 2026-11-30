import React, { useState } from 'react';
import {
  Settings,
  ShieldCheck,
  Key,
  Sliders,
  Server,
  Database,
  Lock,
  Save,
  CheckCircle2,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const [threshold, setThreshold] = useState(0.50);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 font-sans">
      {/* Top Banner */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border transition-all ${
          isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#ff6b35]/15 border border-[#ff6b35]/30 text-[#ff914d] text-xs font-mono mb-2">
          <Settings className="w-3.5 h-3.5 text-[#ff6b35]" />
          <span>SYSTEM & DECISION CONFIGURATION</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f5f5f5] tracking-tight">
          System Settings & Model Thresholds
        </h1>
        <p className="text-xs sm:text-sm text-[#a1a1aa] font-mono mt-1">
          Adjust risk classification thresholds, toggle display theme, and inspect security credentials.
        </p>
      </div>

      {saved && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>Configuration saved successfully.</span>
        </div>
      )}

      {/* Theme Preference Setting */}
      <div
        className={`rounded-2xl border p-6 space-y-4 transition-colors ${
          isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <h3 className="text-sm font-semibold text-[#f5f5f5] flex items-center gap-2">
          {isDark ? <Sun className="w-4 h-4 text-[#ff914d]" /> : <Moon className="w-4 h-4 text-slate-700" />}
          <span>Visual Theme Preference</span>
        </h3>
        <p className="text-xs text-[#a1a1aa] font-mono">
          Switch between the Apple-Keynote cinematic dark theme and clean financial light mode.
        </p>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => isDark || toggleTheme()}
            className={`px-4 py-2.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 transition-all ${
              isDark
                ? 'bg-[#ff6b35] text-white border-[#ff6b35] shadow-keynote-orange'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Apple Keynote Dark (Default)</span>
          </button>
          <button
            type="button"
            onClick={() => isDark && toggleTheme()}
            className={`px-4 py-2.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-2 transition-all ${
              !isDark
                ? 'bg-[#ff6b35] text-white border-[#ff6b35] shadow-keynote-orange'
                : 'bg-[#111113] text-[#a1a1aa] border-[#29292d]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Normal / Light Mode</span>
          </button>
        </div>
      </div>

      {/* Threshold Setting */}
      <div
        className={`rounded-2xl border p-6 space-y-4 transition-colors ${
          isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <h3 className="text-sm font-semibold text-[#f5f5f5] flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#ff6b35]" />
          <span>Fraud Classification Threshold</span>
        </h3>
        <p className="text-xs text-[#a1a1aa] font-mono">
          Transactions with probability ≥ threshold are flagged as Fraudulent. Lowering threshold boosts recall.
        </p>

        <form onSubmit={handleSave} className="space-y-4 max-w-md">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-[#a1a1aa]">Current Threshold:</span>
              <span className="text-[#ff914d] font-bold font-mono">
                {(threshold * 100).toFixed(0)}% ({threshold.toFixed(2)})
              </span>
            </div>
            <input
              type="range"
              min="0.10"
              max="0.90"
              step="0.05"
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              className="w-full h-2 rounded-lg cursor-pointer accent-[#ff6b35] bg-[#29292d]"
            />
            <div className="flex justify-between text-[10px] text-[#a1a1aa] font-mono">
              <span>0.10 (Aggressive Recall)</span>
              <span>0.50 (Standard)</span>
              <span>0.90 (High Precision)</span>
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#ff6b35] hover:bg-[#ff7b47] text-white font-semibold text-xs flex items-center gap-2 transition-all shadow-keynote-orange hover:scale-105 active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Update Threshold</span>
          </button>
        </form>
      </div>

      {/* Backend & Environment Metadata */}
      <div
        className={`rounded-2xl border p-6 space-y-4 transition-colors ${
          isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <h3 className="text-sm font-semibold text-[#f5f5f5] flex items-center gap-2">
          <Server className="w-4 h-4 text-[#ff6b35]" />
          <span>System Environment & Engine Telemetry</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-3.5 rounded-xl bg-[#111113] border border-[#29292d]">
            <span className="text-[#a1a1aa]">FastAPI Backend Host</span>
            <div className="text-[#f5f5f5] font-bold mt-1">http://127.0.0.1:8000/api</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#111113] border border-[#29292d]">
            <span className="text-[#a1a1aa]">Graph Engine</span>
            <div className="text-[#f5f5f5] font-bold mt-1">NetworkX 3.2.1 In-Memory</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#111113] border border-[#29292d]">
            <span className="text-[#a1a1aa]">Database Engine</span>
            <div className="text-[#f5f5f5] font-bold mt-1">SQLite 3 + SQLAlchemy ORM</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#111113] border border-[#29292d]">
            <span className="text-[#a1a1aa]">Active Authenticated User</span>
            <div className="text-[#ff914d] font-bold mt-1">{user?.username} ({user?.role})</div>
          </div>
        </div>
      </div>
    </div>
  );
};
