import React, { useState, useEffect } from 'react';
import {
  TableProperties,
  Search,
  Filter,
  Download,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Network,
  SlidersHorizontal,
  DollarSign
} from 'lucide-react';
import { transactionService, reportService } from '../services/api';
import { Transaction } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import { useTheme } from '../context/ThemeContext';

export const TransactionExplorerPage: React.FC<{
  onInspectTransaction: (txId: number) => void;
}> = ({ onInspectTransaction }) => {
  const { isDark } = useTheme();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'id' | 'amount' | 'risk'>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(false);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await transactionService.getTransactions({
        page,
        limit,
        filter_type: filterType,
        search: search.trim() || undefined,
      });
      setTransactions(res.transactions);
      setTotal(res.total);
    } catch (e) {
      console.error('Error fetching transactions', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [page, filterType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchTransactions();
  };

  const handleExportCSV = () => {
    reportService.downloadTransactionsCsv();
  };

  // Client-side sort on current page
  const sortedTransactions = [...transactions].sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'amount') {
      comparison = a.TransactionAmt - b.TransactionAmt;
    } else if (sortBy === 'risk') {
      comparison = (a.risk_score || 0) - (b.risk_score || 0);
    } else {
      comparison = a.TransactionID - b.TransactionID;
    }
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* Header Banner */}
      <div className="border-b border-[#29292d] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f5f5f5]">
            Transaction Explorer
          </h1>
          <p className="text-sm text-[#a1a1aa] mt-1">
            Query, filter, and audit verified transactions from the IEEE-CIS competition callset.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchTransactions}
            disabled={loading}
            className={`p-2.5 rounded-xl border text-xs font-medium transition-all ${isDark
              ? 'bg-[#171719] hover:bg-[#1c1c1f] border-[#29292d] text-[#f5f5f5]'
              : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
              }`}
            title="Refresh Transactions"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#ff6b35]' : ''}`} />
          </button>

          <button
            onClick={handleExportCSV}
            className="px-5 py-2.5 rounded-xl bg-[#ff6b35] hover:bg-[#ff7b47] text-white text-xs font-semibold flex items-center space-x-2 transition-all shadow-keynote-orange hover:scale-105 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 transition-colors ${isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote' : 'bg-white border-slate-200 shadow-sm'
          }`}
      >
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[260px] max-w-md relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Transaction ID (e.g. 2987019)..."
            className={`w-full pl-9 pr-4 py-2.5 rounded-xl font-mono text-xs focus:outline-none transition-colors border ${isDark
              ? 'bg-[#111113] border-[#29292d] text-[#f5f5f5] focus:border-[#ff6b35]'
              : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-orange-500'
              }`}
          />
          <Search className="w-4 h-4 text-[#a1a1aa] absolute left-3 top-3" />
        </form>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          {/* Status Filter */}
          <div className="flex items-center space-x-2">
            <span className="text-[#a1a1aa]">Status:</span>
            <select
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setPage(1);
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none ${isDark
                ? 'bg-[#111113] border-[#29292d] text-[#f5f5f5]'
                : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
            >
              <option value="all">All Records</option>
              <option value="fraud">Fraud Only (isFraud=1)</option>
              <option value="legit">Legitimate Only (isFraud=0)</option>
              <option value="high_risk">High Risk (&gt;70 Risk)</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center space-x-2">
            <span className="text-[#a1a1aa]">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className={`px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none ${isDark
                ? 'bg-[#111113] border-[#29292d] text-[#f5f5f5]'
                : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
            >
              <option value="id">Transaction ID</option>
              <option value="amount">Amount ($ USD)</option>
              <option value="risk">Risk Score</option>
            </select>

            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className={`p-2 rounded-xl border ${isDark ? 'bg-[#111113] border-[#29292d] text-[#ff6b35]' : 'bg-slate-50 border-slate-200 text-orange-600'
                }`}
              title="Toggle Sort Order"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div
        className={`rounded-2xl border overflow-hidden transition-colors ${isDark ? 'bg-[#171719] border-[#29292d] shadow-keynote-card' : 'bg-white border-slate-200 shadow-sm'
          }`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr
                className={`border-b ${isDark ? 'border-[#29292d] bg-[#111113] text-[#a1a1aa]' : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
              >
                <th className="py-3.5 px-4 font-semibold">Transaction ID</th>
                <th className="py-3.5 px-4 font-semibold">Amount (USD)</th>
                <th className="py-3.5 px-4 font-semibold">Product</th>
                <th className="py-3.5 px-4 font-semibold">Card Bin (card1)</th>
                <th className="py-3.5 px-4 font-semibold">Device / OS</th>
                <th className="py-3.5 px-4 font-semibold">P_Email</th>
                <th className="py-3.5 px-4 font-semibold">Ground Truth</th>
                <th className="py-3.5 px-4 font-semibold">Risk Score</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-[#29292d]' : 'divide-slate-100'}`}>
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#a1a1aa]">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#ff6b35] mb-2" />
                    <span>Loading transactions from IEEE-CIS database...</span>
                  </td>
                </tr>
              ) : sortedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#a1a1aa]">
                    No transactions match the specified filter criteria.
                  </td>
                </tr>
              ) : (
                sortedTransactions.map((tx) => (
                  <tr
                    key={tx.TransactionID}
                    className={`transition-colors ${isDark ? 'hover:bg-[#1c1c1f]' : 'hover:bg-slate-50'
                      }`}
                  >
                    <td className="py-3 px-4 font-bold text-[#f5f5f5]">
                      #{tx.TransactionID}
                    </td>
                    <td className="py-3 px-4 text-[#ff914d] font-bold">
                      ${tx.TransactionAmt.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-[#a1a1aa]">
                      <span className="px-2 py-0.5 rounded bg-[#111113] border border-[#29292d]">
                        {tx.ProductCD || 'W'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#a1a1aa]">
                      {tx.card1 ? `${tx.card1} (${tx.card4 || 'visa'})` : 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-[#a1a1aa] truncate max-w-[130px]">
                      {tx.DeviceInfo || tx.DeviceType || 'Unknown'}
                    </td>
                    <td className="py-3 px-4 text-[#a1a1aa] truncate max-w-[120px]">
                      {tx.P_emaildomain || 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      {tx.isFraud === 1 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/40 font-bold text-[10px]">
                          <ShieldAlert className="w-3 h-3" />
                          <span>FRAUD</span>
                        </span>
                      ) : tx.isFraud === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#22c55e]/20 text-[#22c55e] border border-[#22c55e]/40 font-bold text-[10px]">
                          <ShieldCheck className="w-3 h-3" />
                          <span>LEGIT</span>
                        </span>
                      ) : (
                        <span className="text-[#a1a1aa] text-[10px]">Test Set</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <RiskBadge riskScore={tx.risk_score || (tx.isFraud ? 85.0 : 12.0)} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onInspectTransaction(tx.TransactionID)}
                        className="px-2.5 py-1 rounded-lg bg-[#1c1c1f] hover:bg-[#ff6b35] hover:text-white text-[#ff914d] border border-[#29292d] text-[11px] font-semibold transition-all inline-flex items-center gap-1"
                        title="Inspect in Graph"
                      >
                        <Network className="w-3 h-3" />
                        <span>Graph</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div
          className={`p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono ${isDark ? 'border-[#29292d] bg-[#111113] text-[#a1a1aa]' : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
        >
          <div>
            Showing <strong className="text-[#f5f5f5]">{(page - 1) * limit + 1}</strong> to{' '}
            <strong className="text-[#f5f5f5]">{Math.min(page * limit, total)}</strong> of{' '}
            <strong className="text-[#ff6b35]">{total.toLocaleString()}</strong> transactions
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page <= 1}
              className={`p-2 rounded-xl border transition-colors disabled:opacity-30 ${isDark
                ? 'bg-[#171719] hover:bg-[#1c1c1f] border-[#29292d] text-[#f5f5f5]'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
                }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 font-bold text-[#f5f5f5]">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page >= totalPages}
              className={`p-2 rounded-xl border transition-colors disabled:opacity-30 ${isDark
                ? 'bg-[#171719] hover:bg-[#1c1c1f] border-[#29292d] text-[#f5f5f5]'
                : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-800'
                }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
