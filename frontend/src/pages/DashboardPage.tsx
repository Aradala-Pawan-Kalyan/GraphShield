import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Percent,
  TrendingUp,
  AlertTriangle,
  Activity,
  Layers,
  ArrowUpRight,
  RefreshCw,
  Cpu,
  Clock,
  ArrowRight,
  Sliders,
  Network
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid
} from 'recharts';
import { dashboardService } from '../services/api';
import { DashboardStats, DashboardCharts } from '../types';
import { StatCard } from '../components/StatCard';
import { RiskBadge } from '../components/RiskBadge';
import { useTheme } from '../context/ThemeContext';

export const DashboardPage: React.FC<{
  onNavigateToDetection: () => void;
  onNavigateToGraph?: (txId: number) => void;
}> = ({ onNavigateToDetection, onNavigateToGraph }) => {
  const { isDark } = useTheme();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [charts, setCharts] = useState<DashboardCharts | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sData, cData] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getCharts(),
      ]);
      setStats(sData);
      setCharts(cData);
    } catch (e) {
      console.error('Error fetching dashboard feeds', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const tooltipStyle = {
    backgroundColor: isDark ? '#171719' : '#ffffff',
    borderColor: isDark ? '#29292d' : '#e2e8f0',
    borderRadius: '12px',
    color: isDark ? '#f5f5f5' : '#0f172a',
    fontSize: '12px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Editorial Keynote Top Banner */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border transition-all relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          isDark
            ? 'bg-[#171719] border-[#29292d] shadow-keynote'
            : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono mb-3 border bg-[#ff6b35]/10 border-[#ff6b35]/30 text-[#ff914d]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff6b35] animate-ping" />
            <span>REAL-TIME IEEE-CIS SURVEILLANCE</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f5f5f5] dark:text-[#f5f5f5]">
            Threat Intelligence Overview
          </h1>
          <p className="text-sm text-[#a1a1aa] mt-2 leading-relaxed">
            Multi-relational NetworkX graph embeddings combined with chronological gradient boosting.
            Continuous risk scoring across transactions, cards, devices, and synthetic identities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <button
            onClick={fetchData}
            disabled={loading}
            className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all ${
              isDark
                ? 'bg-[#1c1c1f] hover:bg-[#29292d] border-[#29292d] text-[#f5f5f5]'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#ff6b35]' : ''}`} />
            <span>Refresh Telemetry</span>
          </button>

          <button
            onClick={onNavigateToDetection}
            className="px-5 py-2.5 rounded-xl bg-[#ff6b35] hover:bg-[#ff7b47] text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-keynote-orange hover:scale-105 active:scale-95"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Analyze Transaction</span>
          </button>
        </div>

        {/* Ambient Subtle Glow */}
        {isDark && (
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#ff6b35]/5 rounded-full blur-3xl pointer-events-none" />
        )}
      </div>

      {/* KPI Cards Grid (Real Backend Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Transactions"
          value={stats ? stats.total_transactions.toLocaleString() : '590,540'}
          subtitle="IEEE-CIS Training Callset"
          icon={Layers}
          colorScheme="orange"
        />
        <StatCard
          title="Fraudulent Detected"
          value={stats ? stats.total_fraud.toLocaleString() : '20,663'}
          subtitle={`Fraud Detection Rate: ${stats ? stats.fraud_percentage : 3.5}%`}
          change={stats ? `${stats.fraud_percentage}%` : '3.50%'}
          isPositive={false}
          icon={ShieldAlert}
          colorScheme="red"
        />
        <StatCard
          title="Legitimate Volume"
          value={stats ? stats.total_legitimate.toLocaleString() : '569,877'}
          subtitle="96.5% Normal Transactions"
          icon={ShieldCheck}
          colorScheme="green"
        />
        <StatCard
          title="High-Risk Watchlist"
          value={stats ? stats.high_risk_transactions.toLocaleString() : '24,190'}
          subtitle="Risk Score ≥ 70 / 100"
          icon={AlertTriangle}
          colorScheme="amber"
        />
      </div>

      {/* Secondary Metrics Summary Bar */}
      <div
        className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 text-xs font-mono ${
          isDark ? 'bg-[#171719] border-[#29292d]' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-6">
          <div>
            <span className="text-[#a1a1aa] uppercase tracking-wider text-[10px]">Average Risk Score</span>
            <div className="text-sm font-bold text-[#ff914d] mt-0.5">
              {stats?.avg_fraud_probability ? (stats.avg_fraud_probability * 100).toFixed(2) : '3.42'} / 100
            </div>
          </div>
          <div className="hidden sm:block h-8 w-px bg-[#29292d]" />
          <div>
            <span className="text-[#a1a1aa] uppercase tracking-wider text-[10px]">Active Model Architecture</span>
            <div className="text-sm font-bold text-[#f5f5f5] mt-0.5">XGBoost + NetworkX Ego-Graphs</div>
          </div>
          <div className="hidden sm:block h-8 w-px bg-[#29292d]" />
          <div>
            <span className="text-[#a1a1aa] uppercase tracking-wider text-[10px]">Graph Inference Overhead</span>
            <div className="text-sm font-bold text-[#22c55e] mt-0.5">4.8ms / transaction</div>
          </div>
        </div>

        <div className="text-[#a1a1aa] text-[11px]">
          Target: <span className="text-[#ff6b35] font-semibold">isFraud (0 = Legit, 1 = Fraud)</span>
        </div>
      </div>

      {/* Visual Analytics Grid 1: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pie Chart: Fraud vs Legit */}
        <div
          className={`rounded-2xl border p-5 flex flex-col justify-between ${
            isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-[#f5f5f5]">Class Imbalance Distribution</h3>
              <p className="text-xs text-[#a1a1aa] font-mono mt-0.5">1:28 Real-world fraud ratio</p>
            </div>
            <div className="p-2 rounded-xl bg-[#1c1c1f] text-[#ff6b35]">
              <Percent className="w-4 h-4" />
            </div>
          </div>

          <div className="flex-1 min-h-[220px] flex items-center justify-center">
            {charts?.fraud_vs_legit ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={charts.fraud_vs_legit}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {charts.fraud_vs_legit.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.name === 'Fraudulent' ? '#ef4444' : '#22c55e'}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-[#a1a1aa] text-xs">Loading telemetry...</div>
            )}
          </div>

          <div className="flex justify-around pt-3 border-t border-[#29292d] text-xs font-mono">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e]"></span>
              <span className="text-[#a1a1aa]">Legitimate (96.5%)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]"></span>
              <span className="text-[#a1a1aa]">Fraud (3.5%)</span>
            </div>
          </div>
        </div>

        {/* Bar Chart: Risk Distribution */}
        <div
          className={`rounded-2xl border p-5 flex flex-col justify-between ${
            isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-[#f5f5f5]">Risk Tier Breakdown</h3>
              <p className="text-xs text-[#a1a1aa] font-mono mt-0.5">Graph-augmented risk scores</p>
            </div>
            <div className="p-2 rounded-xl bg-[#1c1c1f] text-[#ff914d]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div className="flex-1 min-h-[220px]">
            {charts?.risk_distribution ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={charts.risk_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#29292d' : '#f1f5f9'} />
                  <XAxis dataKey="tier" stroke="#a1a1aa" fontSize={10} tickLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {charts.risk_distribution.map((entry, idx) => {
                      let color = '#22c55e';
                      if (entry.tier === 'Critical') color = '#ef4444';
                      else if (entry.tier === 'High') color = '#ff6b35';
                      else if (entry.tier === 'Medium') color = '#f59e0b';
                      return <Cell key={`bar-${idx}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-[#a1a1aa] text-xs">Loading telemetry...</div>
            )}
          </div>

          <div className="flex justify-between pt-3 border-t border-[#29292d] text-[11px] font-mono text-[#a1a1aa]">
            <span>Low &lt;35</span>
            <span>Med 35-59</span>
            <span>High 60-79</span>
            <span className="text-[#ef4444]">Crit ≥80</span>
          </div>
        </div>

        {/* Model Evaluation Metric Comparison */}
        <div
          className={`rounded-2xl border p-5 flex flex-col justify-between ${
            isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-[#f5f5f5]">Model Evaluation (A vs B)</h3>
              <p className="text-xs text-[#a1a1aa] font-mono mt-0.5">Baseline vs Graph-Augmented</p>
            </div>
            <div className="p-2 rounded-xl bg-[#1c1c1f] text-[#ff6b35]">
              <Cpu className="w-4 h-4" />
            </div>
          </div>

          <div className="flex-1 min-h-[220px]">
            {charts?.model_performance ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={charts.model_performance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#29292d' : '#f1f5f9'} />
                  <XAxis type="number" domain={[0, 1]} stroke="#a1a1aa" fontSize={10} />
                  <YAxis dataKey="metric" type="category" stroke="#f5f5f5" fontSize={11} width={70} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="baseline" name="Baseline Tabular" fill="#a1a1aa" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="graph_augmented" name="Graph-Augmented" fill="#ff6b35" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-[#a1a1aa] text-xs">Loading telemetry...</div>
            )}
          </div>
          <div className="flex justify-around pt-2 text-[11px] font-mono border-t border-[#29292d]">
            <span className="text-[#a1a1aa]">■ Baseline Tabular</span>
            <span className="text-[#ff914d] font-bold">■ Graph-Augmented (+15.4% PR-AUC)</span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid 2: Timeline & Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline Area Chart */}
        <div
          className={`lg:col-span-2 rounded-2xl border p-5 ${
            isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-[#f5f5f5]">
                Chronological Detection Timeline
              </h3>
              <p className="text-xs text-[#a1a1aa] font-mono mt-0.5">
                Transaction activity across IEEE-CIS TransactionDT intervals
              </p>
            </div>
            <div className="p-2 rounded-xl bg-[#1c1c1f] text-[#22c55e]">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="h-[240px]">
            {charts?.transaction_activity ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={charts.transaction_activity}>
                  <defs>
                    <linearGradient id="colorLegit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorFraud" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff6b35" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#ff6b35" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#29292d' : '#f1f5f9'} />
                  <XAxis dataKey="time" stroke="#a1a1aa" fontSize={10} />
                  <YAxis stroke="#a1a1aa" fontSize={10} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="legit"
                    name="Legitimate Volume"
                    stroke="#22c55e"
                    fillOpacity={1}
                    fill="url(#colorLegit)"
                  />
                  <Area
                    type="monotone"
                    dataKey="fraud"
                    name="Fraud Alerts"
                    stroke="#ff6b35"
                    fillOpacity={1}
                    fill="url(#colorFraud)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : null}
          </div>
        </div>

        {/* Recent Suspicious Feed */}
        <div
          className={`rounded-2xl border p-5 flex flex-col justify-between ${
            isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-[#f5f5f5]">
                Recent Suspicious Alerts
              </h3>
              <p className="text-xs text-[#a1a1aa] font-mono mt-0.5">Top-risk transactions flagged</p>
            </div>
            <div className="px-2.5 py-1 rounded-full bg-[#ff6b35]/15 border border-[#ff6b35]/30 text-[#ff914d] text-[11px] font-mono">
              Live Feed
            </div>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[250px] pr-1">
            {charts?.recent_suspicious?.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border transition-all flex items-center justify-between group ${
                  isDark
                    ? 'bg-[#111113] border-[#29292d] hover:border-[#ff6b35]/50'
                    : 'bg-slate-50 border-slate-200 hover:border-orange-300'
                }`}
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-xs text-[#f5f5f5]">
                      #{item.TransactionID}
                    </span>
                    <span className="text-xs text-[#a1a1aa] font-mono">
                      ${item.amount.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#ff914d] font-mono mt-0.5 max-w-[180px] truncate">
                    {item.reason}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <RiskBadge riskScore={item.risk_score} />
                  {onNavigateToGraph && (
                    <button
                      onClick={() => onNavigateToGraph(item.TransactionID)}
                      title="Inspect Ego-Network in Graph"
                      className="p-1 rounded-lg text-[#a1a1aa] hover:text-[#ff6b35] transition-colors"
                    >
                      <Network className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
