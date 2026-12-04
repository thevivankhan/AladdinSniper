import React, { useState, useEffect, useMemo } from 'react';
import {
  CurrencyCode,
  DailyScheduleRow,
  StepScheduleRow,
} from '../../types/calculator';
import { formatCurrency } from '../../utils/calculatorMath';
import {
  exportDailyScheduleToCSV,
  exportStepScheduleToCSV,
  exportPlanToPDF,
  copyPlanSummaryToClipboard,
} from '../../utils/exportUtils';
import {
  Search,
  Download,
  FileText,
  Copy,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface InteractiveScheduleTableProps {
  mode: 'daily' | 'step';
  dailyRows?: DailyScheduleRow[];
  stepRows?: StepScheduleRow[];
  currency: CurrencyCode;
  startingCapital: number;
  finalBalance: number;
  totalWithdrawn: number;
  dailyOrPayoutRate: number;
  reinvestmentPercent: number;
}

export const InteractiveScheduleTable: React.FC<InteractiveScheduleTableProps> = ({
  mode,
  dailyRows = [],
  stepRows = [],
  currency,
  startingCapital,
  finalBalance,
  totalWithdrawn,
  dailyOrPayoutRate,
  reinvestmentPercent,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'milestones' | 'completed' | 'pending'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;
  const [copied, setCopied] = useState(false);

  // Persistence of completed execution rows
  const storageKey = mode === 'daily' ? 'aladdin_completed_daily_days' : 'aladdin_completed_steps';
  const [completedItems, setCompletedItems] = useState<Record<number, boolean>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(completedItems));
    } catch {
      // ignore
    }
  }, [completedItems, storageKey]);

  const toggleComplete = (idx: number) => {
    setCompletedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const handleCopy = async () => {
    const success = await copyPlanSummaryToClipboard(mode, {
      startingCapital,
      finalBalance,
      totalProfit: finalBalance + totalWithdrawn - startingCapital,
      totalWithdrawn,
      currency,
      daysOrStepsCount: mode === 'daily' ? dailyRows.length : stepRows.length,
      dailyOrPayoutRate,
      reinvestmentPercent,
    });
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const filteredDaily = useMemo(() => {
    if (mode !== 'daily') return [];
    return dailyRows.filter((row) => {
      const matchesSearch =
        row.dayIndex.toString().includes(searchTerm) ||
        row.formattedDate.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (row.milestoneHit && row.milestoneHit.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (row.tierName && row.tierName.toLowerCase().includes(searchTerm.toLowerCase()));

      const isDone = !!completedItems[row.dayIndex];
      if (filterType === 'milestones') return matchesSearch && (!!row.milestoneHit || row.cashFlowAmount !== 0);
      if (filterType === 'completed') return matchesSearch && isDone;
      if (filterType === 'pending') return matchesSearch && !isDone;
      return matchesSearch;
    });
  }, [mode, dailyRows, searchTerm, filterType, completedItems]);

  const filteredStep = useMemo(() => {
    if (mode !== 'step') return [];
    return stepRows.filter((row) => {
      const matchesSearch =
        row.stepIndex.toString().includes(searchTerm) ||
        row.phaseIndex.toString().includes(searchTerm) ||
        (row.milestoneHit && row.milestoneHit.toLowerCase().includes(searchTerm.toLowerCase()));

      const isDone = !!completedItems[row.stepIndex];
      if (filterType === 'milestones') return matchesSearch && (!!row.milestoneHit || row.isPhaseTarget);
      if (filterType === 'completed') return matchesSearch && isDone;
      if (filterType === 'pending') return matchesSearch && !isDone;
      return matchesSearch;
    });
  }, [mode, stepRows, searchTerm, filterType, completedItems]);

  const totalItems = mode === 'daily' ? filteredDaily.length : filteredStep.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;

  const paginatedDaily = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDaily.slice(start, start + pageSize);
  }, [filteredDaily, currentPage, pageSize]);

  const paginatedStep = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStep.slice(start, start + pageSize);
  }, [filteredStep, currentPage, pageSize]);

  const getShortTierLabel = (tierName?: string) => {
    if (!tierName) return 'T1';
    const match = tierName.match(/T[1-4]/i);
    if (match) return match[0].toUpperCase();
    return tierName.split(' ')[0];
  };

  return (
    <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3.5 font-sans select-none">
      {/* Header Controls */}
      <div className="space-y-2.5 mb-3 pb-3 border-b border-[#1b2233]">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={`Search ${mode === 'daily' ? 'day, date, tier...' : 'step, phase...'}`}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#0a0d14] border border-[#1b2233] rounded-[3px] pl-8 pr-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 font-mono outline-none focus:border-emerald-500/60 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-[#0a0d14] hover:border-slate-600 border border-[#1b2233] text-slate-300 hover:text-slate-100 text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
              title="Copy formatted summary to clipboard"
            >
              {copied ? <CheckCircle2 className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (mode === 'daily') {
                  exportDailyScheduleToCSV(dailyRows, currency);
                } else {
                  exportStepScheduleToCSV(stepRows, currency);
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
              title="Export CSV spreadsheet"
            >
              <Download className="w-3 h-3" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportPlanToPDF(
                  mode,
                  {
                    startingCapital,
                    finalBalance,
                    totalProfit: finalBalance + totalWithdrawn - startingCapital,
                    totalWithdrawn,
                    currency,
                    daysOrStepsCount: mode === 'daily' ? dailyRows.length : stepRows.length,
                    dailyOrPayoutRate,
                    reinvestmentPercent,
                  },
                  dailyRows,
                  stepRows
                );
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-[#0a0d14] hover:border-amber-500/50 border border-[#1b2233] text-amber-400 text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
              title="Generate print-ready PDF audit"
            >
              <FileText className="w-3 h-3" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-4 bg-[#0a0d14] border border-[#1b2233] p-0.5 rounded-[3px] gap-0.5">
          {(['all', 'milestones', 'completed', 'pending'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFilterType(f);
                setCurrentPage(1);
              }}
              className={`py-1 rounded-[2px] text-[10px] font-mono uppercase transition-colors cursor-pointer whitespace-nowrap ${
                filterType === f
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200 font-semibold'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto hide-scrollbar border border-[#1b2233] rounded-[3px] bg-[#0a0d14]">
        <table className="w-full text-left text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-[#1b2233] text-slate-400 text-[10px] font-mono font-semibold uppercase tracking-wider bg-[#10141e]">
              <th className="py-2 px-2.5 w-9 text-center">Done</th>
              <th className="py-2 px-2.5">{mode === 'daily' ? 'Day / Date' : 'Step / Phase'}</th>
              <th className="py-2 px-2.5">{mode === 'daily' ? 'Tier' : 'Stage'}</th>
              <th className="py-2 px-2.5">{mode === 'daily' ? 'Start' : 'Stake'}</th>
              <th className="py-2 px-2.5">{mode === 'daily' ? 'Rate' : 'Payout'}</th>
              <th className="py-2 px-2.5">Gross</th>
              <th className="py-2 px-2.5">Reinvest</th>
              <th className="py-2 px-2.5">{mode === 'daily' ? 'Vault' : 'Locked'}</th>
              <th className="py-2 px-2.5 text-right">Balance</th>
              <th className="py-2 px-2.5 text-right">Portfolio</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#1b2233] font-mono tabular-nums">
            {mode === 'daily' ? (
              paginatedDaily.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500 text-xs font-sans">
                    No matching days found.
                  </td>
                </tr>
              ) : (
                paginatedDaily.map((row) => {
                  const isDone = !!completedItems[row.dayIndex];
                  const hasMilestone = !!row.milestoneHit;

                  return (
                    <tr
                      key={row.dayIndex}
                      className={`transition-colors hover:bg-[#141a28] ${
                        isDone
                          ? 'bg-emerald-500/[0.07]'
                          : hasMilestone
                          ? 'bg-amber-500/[0.06]'
                          : ''
                      }`}
                    >
                      <td className="py-2 px-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleComplete(row.dayIndex)}
                          className="p-0.5 text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer inline-flex items-center justify-center"
                          aria-label={`Toggle day ${row.dayIndex}`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-slate-600" />
                          )}
                        </button>
                      </td>

                      <td className="py-2 px-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-100">D{row.dayIndex}</span>
                          <span className="text-[10px] text-slate-500 font-sans">
                            {row.formattedDate}
                          </span>
                        </div>
                        {row.milestoneHit && (
                          <div className="text-[9.5px] text-amber-400 font-sans font-semibold mt-0.5">
                            Milestone · {row.milestoneHit}
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-2.5">
                        <span className="text-[10px] font-mono font-semibold text-slate-300">
                          {getShortTierLabel(row.tierName)}
                        </span>
                      </td>

                      <td className="py-2 px-2.5 text-slate-300">
                        {formatCurrency(row.startBalance, currency)}
                      </td>

                      <td className="py-2 px-2.5 text-slate-300">
                        {row.effectiveReturnRate > 0 ? '+' : ''}
                        {row.effectiveReturnRate.toFixed(1)}%
                      </td>

                      <td className="py-2 px-2.5 text-emerald-400 font-semibold">
                        +{formatCurrency(row.grossProfit, currency)}
                      </td>

                      <td className="py-2 px-2.5 text-slate-300">
                        +{formatCurrency(row.reinvestedProfit, currency)}
                      </td>

                      <td className="py-2 px-2.5 text-amber-400 font-semibold">
                        {row.withdrawnProfit > 0 ? `+${formatCurrency(row.withdrawnProfit, currency)}` : '—'}
                      </td>

                      <td className="py-2 px-2.5 text-right font-bold text-slate-100">
                        {formatCurrency(row.endBalance, currency)}
                      </td>

                      <td className="py-2 px-2.5 text-right font-bold text-amber-400">
                        {formatCurrency(row.totalNetWorth, currency)}
                      </td>
                    </tr>
                  );
                })
              )
            ) : paginatedStep.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-10 text-center text-slate-500 text-xs font-sans">
                  No matching steps found.
                </td>
              </tr>
            ) : (
              paginatedStep.map((row) => {
                const isDone = !!completedItems[row.stepIndex];
                const hasMilestone = !!row.milestoneHit;

                return (
                  <tr
                    key={row.stepIndex}
                    className={`transition-colors hover:bg-[#141a28] ${
                      isDone
                        ? 'bg-emerald-500/[0.07]'
                        : hasMilestone
                        ? 'bg-amber-500/[0.06]'
                        : ''
                    }`}
                  >
                    <td className="py-2 px-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => toggleComplete(row.stepIndex)}
                        className="p-0.5 text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer inline-flex items-center justify-center"
                        aria-label={`Toggle step ${row.stepIndex}`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-slate-600" />
                        )}
                      </button>
                    </td>

                    <td className="py-2 px-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-100">Step {row.stepIndex}</span>
                        <span className="text-[10px] text-slate-500">
                          P{row.phaseIndex}
                        </span>
                      </div>
                    </td>

                    <td className="py-2 px-2.5 text-slate-300 font-semibold">
                      P{row.phaseIndex}.{row.stepInPhase}
                    </td>

                    <td className="py-2 px-2.5 text-slate-300">
                      {formatCurrency(row.stakeAmount, currency)}
                    </td>

                    <td className="py-2 px-2.5 text-slate-300">
                      {dailyOrPayoutRate}%
                    </td>

                    <td className="py-2 px-2.5 text-emerald-400 font-semibold">
                      +{formatCurrency(row.grossProfit, currency)}
                    </td>

                    <td className="py-2 px-2.5 text-slate-300">
                      {formatCurrency(row.reinvestedAmount, currency)}
                    </td>

                    <td className="py-2 px-2.5 text-amber-400 font-semibold">
                      {row.lockedProfit > 0 ? `+${formatCurrency(row.lockedProfit, currency)}` : '—'}
                    </td>

                    <td className="py-2 px-2.5 text-right font-bold text-slate-100">
                      {formatCurrency(row.endBalance, currency)}
                    </td>

                    <td className="py-2 px-2.5 text-right font-bold text-amber-400">
                      {formatCurrency(row.totalValue, currency)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="mt-3 pt-2.5 border-t border-[#1b2233] flex items-center justify-between text-xs font-mono tabular-nums">
          <span className="text-slate-500 text-[10px]">
            {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, totalItems)} of {totalItems}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-[3px] border border-[#1b2233] bg-[#0a0d14] text-slate-300 hover:border-slate-600 hover:text-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-semibold text-slate-200 text-[11px]">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-[3px] border border-[#1b2233] bg-[#0a0d14] text-slate-300 hover:border-slate-600 hover:text-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
