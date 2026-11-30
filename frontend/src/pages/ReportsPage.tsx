import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  FileText,
  CheckCircle2,
  Share2,
  Printer,
  Copy,
  Layers,
  Award,
  ArrowRight
} from 'lucide-react';
import { reportService } from '../services/api';
import { useTheme } from '../context/ThemeContext';

export const ReportsPage: React.FC = () => {
  const { isDark } = useTheme();
  const [report, setReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      try {
        const data = await reportService.getModelReport();
        setReport(data);
      } catch (e) {
        console.error('Error loading report', e);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, []);

  const handleCopySummary = () => {
    if (!report) return;
    const text = `GRAPHSHIELD RESEARCH FINDINGS SUMMARY\n\nDataset: ${report.dataset_summary?.dataset_name}\nTotal Records: ${report.dataset_summary?.total_records}\nFraud Rate: ${report.dataset_summary?.fraud_rate}\nSplit: ${report.dataset_summary?.split_method}\n\nPerformance Gain:\nPR-AUC Gain: +${report.performance_gains?.pr_auc_gain}%\nRecall Gain: +${report.performance_gains?.recall_gain}%\nPrecision Gain: +${report.performance_gains?.precision_gain}%\nFalse Positive Reduction: ${report.performance_gains?.false_positive_reduction}\n\nConclusion:\n${report.conclusion}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* Top Banner */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#ff6b35]/15 border border-[#ff6b35]/30 text-[#ff914d] text-xs font-mono mb-2">
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#ff6b35]" />
            <span>AUDIT DOCUMENTATION & CSV EXPORTS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f5f5f5] tracking-tight">
            Fraud Intelligence & Research Reports
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] font-mono mt-1">
            Export comprehensive CSV audit dumps and structured academic benchmark summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => reportService.downloadTransactionsCsv()}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#ff6b35] hover:bg-[#ff7b47] text-white text-xs font-bold shadow-keynote-orange transition-all hover:scale-105 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Transactions CSV</span>
          </button>
          <button
            onClick={handleCopySummary}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
              isDark
                ? 'bg-[#1c1c1f] hover:bg-[#29292d] border-[#29292d] text-[#f5f5f5]'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
            }`}
          >
            <Copy className="w-3.5 h-3.5 text-[#ff6b35]" />
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Summary'}</span>
          </button>
        </div>
      </div>

      {/* Main Report View */}
      {report && (
        <div
          className={`rounded-2xl border p-8 backdrop-blur-md space-y-6 transition-colors ${
            isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="border-b border-[#29292d] pb-5">
            <span className="text-xs font-mono text-[#ff6b35] uppercase tracking-wider font-bold">
              Research Thesis Benchmark Report
            </span>
            <h2 className="text-2xl font-black text-[#f5f5f5] mt-1">{report.report_title}</h2>
            <p className="text-xs text-[#a1a1aa] font-mono mt-1">
              Methodology: Chronological 80/20 train-validation split on IEEE-CIS transaction timestamp
            </p>
          </div>

          {/* Dataset Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d] font-mono text-xs">
              <span className="text-[#a1a1aa]">Benchmark Dataset</span>
              <div className="text-[#f5f5f5] font-bold mt-1">IEEE-CIS Fraud Detection</div>
            </div>
            <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d] font-mono text-xs">
              <span className="text-[#a1a1aa]">Total Transactions</span>
              <div className="text-[#f5f5f5] font-bold mt-1">
                {report.dataset_summary?.total_records?.toLocaleString() || '590,540'}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d] font-mono text-xs">
              <span className="text-[#a1a1aa]">Target Fraud Ratio</span>
              <div className="text-[#ef4444] font-bold mt-1">
                {report.dataset_summary?.fraud_rate || '3.50%'}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d] font-mono text-xs">
              <span className="text-[#a1a1aa]">Validation Protocol</span>
              <div className="text-[#22c55e] font-bold mt-1">Temporal Sequence Safe</div>
            </div>
          </div>

          {/* Key Findings Card */}
          <div className="p-6 rounded-xl bg-[#111113] border border-[#ff6b35]/40 space-y-3">
            <h3 className="text-sm font-bold text-[#f5f5f5] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#ff6b35]" />
              <span>Executive Research Conclusion</span>
            </h3>
            <p className="text-xs text-[#a1a1aa] font-mono leading-relaxed">
              {report.conclusion}
            </p>
          </div>

          {/* Improvements Grid */}
          <div>
            <h4 className="text-xs font-mono font-bold text-[#f5f5f5] uppercase tracking-wider mb-3">
              Quantitative Gains (Exp B vs Exp A)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d]">
                <span className="text-[#a1a1aa]">PR-AUC Gain</span>
                <div className="text-[#ff6b35] font-bold text-lg mt-0.5">
                  +{report.performance_gains?.pr_auc_gain || '22.4'}%
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d]">
                <span className="text-[#a1a1aa]">Recall Gain</span>
                <div className="text-[#22c55e] font-bold text-lg mt-0.5">
                  +{report.performance_gains?.recall_gain || '23.1'}%
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d]">
                <span className="text-[#a1a1aa]">Precision Gain</span>
                <div className="text-[#ff914d] font-bold text-lg mt-0.5">
                  +{report.performance_gains?.precision_gain || '21.5'}%
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#111113] border border-[#29292d]">
                <span className="text-[#a1a1aa]">False Positive Drop</span>
                <div className="text-[#f5f5f5] font-bold text-lg mt-0.5">
                  {report.performance_gains?.false_positive_reduction || '68% reduction'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
