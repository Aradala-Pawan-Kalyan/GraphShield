import React, { useState, useEffect } from 'react';
import {
  Database,
  CheckCircle2,
  XCircle,
  Upload,
  RefreshCw,
  Play,
  FileText,
  AlertTriangle,
  Layers,
  HardDrive
} from 'lucide-react';
import { datasetService } from '../services/api';
import { DatasetStatus } from '../types';
import { useTheme } from '../context/ThemeContext';

export const DatasetManagementPage: React.FC = () => {
  const { isDark } = useTheme();
  const [status, setStatus] = useState<DatasetStatus | null>(null);
  const [preview, setPreview] = useState<any | null>(null);
  const [sampleSize, setSampleSize] = useState<number>(30000);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [processMsg, setProcessMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const s = await datasetService.getStatus();
      setStatus(s);
      const p = await datasetService.getPreview(20);
      setPreview(p);
    } catch (e) {
      console.error('Error fetching dataset status', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleProcess = async () => {
    setProcessing(true);
    setProcessMsg(null);
    try {
      const res = await datasetService.processDataset(sampleSize);
      setProcessMsg(res.message);
      await fetchStatus();
    } catch (e: any) {
      setProcessMsg(e.response?.data?.detail || 'Failed to process dataset.');
    } finally {
      setProcessing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadMsg(null);
    try {
      const res = await datasetService.uploadFile(file);
      setUploadMsg(res.message);
      await fetchStatus();
    } catch (err: any) {
      setUploadMsg(err.response?.data?.detail || 'Failed to upload dataset file.');
    } finally {
      setUploading(false);
    }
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
            <Database className="w-3.5 h-3.5 text-[#ff6b35]" />
            <span>LOCAL REPOSITORY INGESTION & VALIDATION</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f5f5f5] tracking-tight">
            IEEE-CIS Fraud Detection Dataset Management
          </h1>
          <p className="text-xs sm:text-sm text-[#a1a1aa] font-mono mt-1">
            Raw callset repository: <code className="text-[#ff914d]">backend/data/raw/</code> • Joined on <code className="text-[#ff6b35]">TransactionID</code>
          </p>
        </div>

        <button
          onClick={fetchStatus}
          disabled={loading}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
            isDark
              ? 'bg-[#1c1c1f] hover:bg-[#29292d] border-[#29292d] text-[#f5f5f5]'
              : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#ff6b35]' : ''}`} />
          <span>Verify Files</span>
        </button>
      </div>

      {/* File Integrity Checklist */}
      <div
        className={`rounded-2xl border p-6 transition-colors ${
          isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <h3 className="text-base font-bold text-[#f5f5f5] mb-1">Required Dataset Files Integrity</h3>
        <p className="text-xs text-[#a1a1aa] font-mono mb-4">
          All 5 competition CSVs automatically verified from local filesystem storage.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {status?.files.map((file, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border flex items-center justify-between ${
                file.exists
                  ? isDark ? 'bg-[#111113] border-[#29292d]' : 'bg-slate-50 border-slate-200'
                  : 'bg-red-950/30 border-red-500/40'
              }`}
            >
              <div className="flex items-center space-x-3">
                {file.exists ? (
                  <CheckCircle2 className="w-5 h-5 text-[#22c55e] flex-shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#ef4444] flex-shrink-0" />
                )}
                <div>
                  <div className="font-mono text-xs font-bold text-[#f5f5f5]">{file.filename}</div>
                  <div className="text-[10px] text-[#a1a1aa] font-mono">
                    {file.exists ? `${file.size_mb} MB on disk` : 'Missing file'}
                  </div>
                </div>
              </div>

              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                  file.exists
                    ? 'bg-[#22c55e]/20 text-[#22c55e] border border-[#22c55e]/30'
                    : 'bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/30'
                }`}
              >
                {file.exists ? 'VERIFIED' : 'ACTION REQ'}
              </span>
            </div>
          ))}
        </div>

        {/* Upload Custom / Missing Dataset CSV */}
        <div className="mt-5 pt-4 border-t border-[#29292d] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-[#a1a1aa] font-mono">
            <span>Upload raw dataset or supplementary CSV to <code className="text-[#ff914d]">backend/data/raw/</code></span>
            {uploadMsg && (
              <span className="block text-[#22c55e] font-bold mt-1">✓ {uploadMsg}</span>
            )}
          </div>
          <label className="cursor-pointer px-4 py-2 rounded-xl bg-[#1c1c1f] hover:bg-[#29292d] border border-[#29292d] text-xs font-semibold text-[#f5f5f5] flex items-center gap-2 transition-all">
            <Upload className={`w-3.5 h-3.5 ${uploading ? 'animate-bounce text-[#ff6b35]' : 'text-[#ff6b35]'}`} />
            <span>{uploading ? 'Uploading CSV...' : 'Upload Dataset CSV'}</span>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Processing & Parquet Caching Controls */}
      <div
        className={`rounded-2xl border p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-colors ${
          isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="space-y-1 max-w-xl">
          <h3 className="text-base font-bold text-[#f5f5f5] flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#ff6b35]" />
            <span>Efficient Dataset Processing & Parquet Caching</span>
          </h3>
          <p className="text-xs text-[#a1a1aa] font-mono">
            Merges transactions and identities with LEFT JOIN on TransactionID, handles hyphenated column names,
            and caches binary Parquet format for fast loading without memory bloat.
          </p>
          {processMsg && (
            <p className="text-xs text-[#22c55e] font-mono font-bold mt-2">✓ {processMsg}</p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center space-x-2 text-xs font-mono text-[#a1a1aa]">
            <span>Sample Rows:</span>
            <select
              value={sampleSize}
              onChange={(e) => setSampleSize(parseInt(e.target.value))}
              className={`px-3 py-2 rounded-xl border font-mono ${
                isDark ? 'bg-[#111113] border-[#29292d] text-[#f5f5f5]' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value={10000}>10,000 records (Fast)</option>
              <option value={30000}>30,000 records (Standard)</option>
              <option value={60000}>60,000 records (Deep)</option>
              <option value={0}>Full Dataset (590,540)</option>
            </select>
          </div>

          <button
            onClick={handleProcess}
            disabled={processing}
            className="px-6 py-3 rounded-xl bg-[#ff6b35] hover:bg-[#ff7b47] text-white font-bold text-xs shadow-keynote-orange transition-all flex items-center justify-center space-x-2 hover:scale-105 active:scale-95"
          >
            <Play className={`w-3.5 h-3.5 ${processing ? 'animate-spin' : ''}`} />
            <span>{processing ? 'PROCESSING & MERGING...' : 'PROCESS & CACHE DATASET'}</span>
          </button>
        </div>
      </div>

      {/* Dataset Statistics Preview */}
      {preview && (
        <div
          className={`rounded-2xl border p-6 space-y-4 transition-colors ${
            isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#f5f5f5] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#ff6b35]" />
              <span>Dataset Preview (First 20 Records Left-Joined)</span>
            </h3>
            <span className="text-xs text-[#a1a1aa] font-mono">
              Total Columns: {preview.columns?.length || 434}
            </span>
          </div>

          <div className={`overflow-x-auto max-h-[350px] rounded-xl border ${
            isDark ? 'border-[#29292d]' : 'border-slate-200'
          }`}>
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead className={`sticky top-0 z-10 border-b ${
                isDark ? 'bg-[#111113] border-[#29292d] text-[#a1a1aa]' : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}>
                <tr>
                  {preview.columns?.map((col: string, idx: number) => (
                    <th key={idx} className="p-2.5 font-bold whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y ${
                isDark ? 'divide-[#29292d] bg-[#171719]/40' : 'divide-slate-100 bg-white'
              }`}>
                {preview.rows?.map((row: any, rIdx: number) => (
                  <tr key={rIdx} className={isDark ? 'hover:bg-[#1c1c1f]' : 'hover:bg-slate-50'}>
                    {preview.columns?.map((col: string, cIdx: number) => (
                      <td key={cIdx} className="p-2.5 whitespace-nowrap text-[#a1a1aa]">
                        {row[col] !== null && row[col] !== undefined ? String(row[col]) : <span className="text-[#52525b]">null</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
