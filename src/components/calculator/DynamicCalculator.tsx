import React, { useState, useEffect, useMemo } from 'react';
import {
  CurrencyCode,
  CURRENCIES,
  DailyCompoundingInputs,
  StepCompoundingInputs,
  AdvancedRiskModel,
} from '../../types/calculator';
import {
  formatCurrency,
  calculateDailyCompoundingSchedule,
  calculateStepCompoundingSchedule,
  getActiveTier,
} from '../../utils/calculatorMath';
import { DailyCompoundingTab } from './DailyCompoundingTab';
import { StepCompoundingTab } from './StepCompoundingTab';
import { InteractiveScheduleTable } from './InteractiveScheduleTable';
import { GoalProjectorCard } from './GoalProjectorCard';
import { MilestoneTrackerCard } from './MilestoneTrackerCard';
import { AdvancedRiskModelModal } from './AdvancedRiskModelModal';
import {
  Calendar,
  Zap,
  Target,
  Trophy,
  BarChart2,
  Table,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AnimatePresence, motion } from 'motion/react';

const DEFAULT_RISK_MODEL: AdvancedRiskModel = {
  enabled: true,
  sessionsPerDay: 2,
  tradesPerSession: 3,
  winRatePercent: 75,
  brokerPayoutPercent: 85,
  riskPerTradePercent: 2,
  lossDragMultiplier: 1.0,
  useCalculatedDailyReturn: false,
  enableTieredReturns: true,
  tiers: [
    { id: '1', name: 'Micro Spark (T1)', minBalance: 0, maxBalance: 1000, returnRate: 5.0 },
    { id: '2', name: 'Velocity Scale (T2)', minBalance: 1000, maxBalance: 5000, returnRate: 3.5 },
    { id: '3', name: 'Fortress Vault (T3)', minBalance: 5000, maxBalance: 25000, returnRate: 2.0 },
    { id: '4', name: 'Apex Sovereign (T4)', minBalance: 25000, maxBalance: null, returnRate: 1.0 },
  ],
  cashFlow: {
    enabled: false,
    type: 'withdrawal',
    amount: 100,
    frequency: 'weekly',
  },
};

export const DynamicCalculator: React.FC = () => {
  const [activeMode, setActiveMode] = useState<'daily' | 'step'>('daily');
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'chart' | 'schedule' | 'projector' | 'milestones'>('chart');

  const [dailyInputs, setDailyInputs] = useState<DailyCompoundingInputs>(() => {
    try {
      const saved = localStorage.getItem('aladdin_daily_calc_inputs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.riskModel) parsed.riskModel = DEFAULT_RISK_MODEL;
        return parsed;
      }
    } catch {
      // ignore
    }
    return {
      startingCapital: 250,
      currency: 'USD',
      dailyReturnRate: 5,
      daysCount: 60,
      startDate: new Date().toISOString().slice(0, 10),
      activeDaysPreset: 'weekdays',
      activeDays: {
        mon: true,
        tue: true,
        wed: true,
        thu: true,
        fri: true,
        sat: false,
        sun: false,
      },
      reinvestmentPercent: 70,
      targetGoal: 10000,
      riskModel: DEFAULT_RISK_MODEL,
    };
  });

  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(
    () => dailyInputs.currency || 'USD'
  );

  const [stepInputs, setStepInputs] = useState<StepCompoundingInputs>(() => {
    try {
      const saved = localStorage.getItem('aladdin_step_calc_inputs');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      startingCapital: 10,
      currency: 'USD',
      stepsCount: 10,
      payoutRatePercent: 92,
      compoundingType: 'all_in',
      reinvestmentPercent: 70,
      phaseLength: 3,
      lockProfitAtPhaseEnd: true,
      sessionMultiplier: 2,
      targetGoal: 5000,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('aladdin_daily_calc_inputs', JSON.stringify(dailyInputs));
    } catch {
      // ignore
    }
  }, [dailyInputs]);

  useEffect(() => {
    try {
      localStorage.setItem('aladdin_step_calc_inputs', JSON.stringify(stepInputs));
    } catch {
      // ignore
    }
  }, [stepInputs]);

  const handleCurrencyChange = (newCurr: CurrencyCode) => {
    setSelectedCurrency(newCurr);
    setDailyInputs((prev) => ({ ...prev, currency: newCurr }));
    setStepInputs((prev) => ({ ...prev, currency: newCurr }));
  };

  const dailyResults = useMemo(() => {
    return calculateDailyCompoundingSchedule({
      ...dailyInputs,
      currency: selectedCurrency,
    });
  }, [dailyInputs, selectedCurrency]);

  const stepResults = useMemo(() => {
    return calculateStepCompoundingSchedule({
      ...stepInputs,
      currency: selectedCurrency,
    });
  }, [stepInputs, selectedCurrency]);

  const summary = useMemo(() => {
    if (activeMode === 'daily') {
      const start = dailyInputs.startingCapital;
      const end = dailyResults.finalBalance;
      const withdrawn = dailyResults.totalWithdrawn;
      const totalGen = end + withdrawn;
      const netProfit = totalGen - start;
      const multiple = totalGen / Math.max(1, start);

      return {
        start,
        end,
        withdrawn,
        totalGen,
        netProfit,
        multiple,
        durationLabel: `${dailyInputs.daysCount} Days`,
        rateLabel: `${dailyInputs.dailyReturnRate}% Target`,
      };
    } else {
      const start = stepInputs.startingCapital;
      const end = stepResults.finalBalance;
      const locked = stepResults.totalLocked;
      const totalGen = end + locked;
      const netProfit = totalGen - start;
      const multiple = totalGen / Math.max(0.1, start);

      return {
        start,
        end,
        withdrawn: locked,
        totalGen,
        netProfit,
        multiple,
        durationLabel: `${stepInputs.stepsCount} Steps`,
        rateLabel: `${stepInputs.payoutRatePercent}% Payout`,
      };
    }
  }, [activeMode, dailyInputs, dailyResults, stepInputs, stepResults]);

  const activeEndTier = useMemo(() => {
    const tiers = dailyInputs.riskModel?.tiers || DEFAULT_RISK_MODEL.tiers;
    return getActiveTier(dailyResults.finalBalance, tiers);
  }, [dailyResults.finalBalance, dailyInputs.riskModel]);

  const handleToggleTieredReturns = () => {
    setDailyInputs((prev) => ({
      ...prev,
      riskModel: {
        ...prev.riskModel,
        enabled: true,
        enableTieredReturns: !prev.riskModel.enableTieredReturns,
      },
    }));
  };

  const chartData = useMemo(() => {
    if (activeMode === 'daily') {
      return dailyResults.rows.map((r) => ({
        label: `D${r.dayIndex}`,
        balance: Math.round(r.endBalance),
        withdrawn: Math.round(r.cumulativeWithdrawn),
        total: Math.round(r.totalNetWorth),
      }));
    } else {
      return stepResults.rows.map((r) => ({
        label: `S${r.stepIndex}`,
        balance: Math.round(r.endBalance),
        withdrawn: Math.round(r.cumulativeLocked),
        total: Math.round(r.totalValue),
      }));
    }
  }, [activeMode, dailyResults, stepResults]);

  return (
    <div className="space-y-3 text-slate-100 font-sans select-none">
      {/* 1. HEADER & MODE SWITCH */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-100">
            Compounding Matrix
          </h2>
          <p className="text-[11px] text-slate-400">
            {summary.durationLabel} · {summary.rateLabel}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex bg-[#0a0d14] border border-[#1b2233] p-0.5 rounded-[3px] text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setActiveMode('daily')}
              className={`px-2.5 py-1 rounded-[2px] transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeMode === 'daily'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-3 h-3" />
              <span>Daily</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('step')}
              className={`px-2.5 py-1 rounded-[2px] transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeMode === 'step'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>Steps</span>
            </button>
          </div>

          <select
            value={selectedCurrency}
            onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
            className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] px-2 py-1 text-[11px] font-mono font-semibold text-slate-200 outline-none cursor-pointer focus:border-emerald-500/60"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code} className="bg-[#0e1420]">
                {c.symbol} {c.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. SUMMARY METRIC GRID (2x2 Clean Square Grid) */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] overflow-hidden divide-y divide-[#1b2233]">
        <div className="grid grid-cols-2 divide-x divide-[#1b2233]">
          <div className="p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">
              Initial Capital
            </span>
            <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
              {formatCurrency(summary.start, selectedCurrency)}
            </div>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              Starting principal
            </span>
          </div>

          <div className="p-3">
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Active Balance
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-semibold">
                {activeEndTier?.name.split(' ')[0] || 'T2'}
              </span>
            </div>
            <div className="text-lg font-mono font-bold text-emerald-400 tabular-nums">
              {formatCurrency(summary.end, selectedCurrency)}
            </div>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              Compounded balance
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-[#1b2233]">
          <div className="p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">
              Banked Vault
            </span>
            <div className="text-lg font-mono font-bold text-amber-400 tabular-nums">
              {formatCurrency(summary.withdrawn, selectedCurrency)}
            </div>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              Profit secured
            </span>
          </div>

          <div className="p-3">
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total Portfolio
              </span>
              <span className="text-[10px] font-mono text-slate-300 font-semibold tabular-nums">
                {summary.multiple.toFixed(1)}x
              </span>
            </div>
            <div className="text-lg font-mono font-bold text-slate-100 tabular-nums">
              {formatCurrency(summary.totalGen, selectedCurrency)}
            </div>
            <span className="text-[10px] font-mono text-emerald-400 block mt-0.5 tabular-nums">
              +{formatCurrency(summary.netProfit, selectedCurrency)} Net
            </span>
          </div>
        </div>
      </div>

      {/* 3. ADAPTIVE TIER MATRIX */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3 space-y-2">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#1b2233]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
            Adaptive Tiers (T1 – T4)
          </span>

          <button
            type="button"
            onClick={handleToggleTieredReturns}
            className={`px-2 py-0.5 rounded-[3px] text-[10px] font-mono font-semibold transition-colors cursor-pointer border ${
              dailyInputs.riskModel.enableTieredReturns
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-[#0a0d14] text-slate-500 border-[#1b2233]'
            }`}
          >
            {dailyInputs.riskModel.enableTieredReturns ? 'Active' : 'Disabled'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 font-mono">
          {(dailyInputs.riskModel.tiers || DEFAULT_RISK_MODEL.tiers).map((tier, idx) => {
            const isEndTier = activeEndTier?.id === tier.id;

            return (
              <div
                key={tier.id}
                className={`p-2 rounded-[3px] border transition-colors ${
                  isEndTier
                    ? 'bg-emerald-500/[0.08] border-emerald-500/50 text-slate-100'
                    : 'bg-[#0a0d14] border-[#1b2233] text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[10px] font-semibold uppercase text-slate-300">
                    {tier.name.split(' ')[0]} · T{idx + 1}
                  </span>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      isEndTier ? 'text-emerald-400' : 'text-slate-200'
                    }`}
                  >
                    {tier.returnRate}%
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {tier.maxBalance === null
                    ? `>${formatCurrency(tier.minBalance, selectedCurrency, 0)}`
                    : `${formatCurrency(tier.minBalance, selectedCurrency, 0)} – ${formatCurrency(tier.maxBalance, selectedCurrency, 0)}`}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. PARAMETER INPUTS */}
      <AnimatePresence mode="wait">
        {activeMode === 'daily' ? (
          <motion.div
            key="daily-inputs"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
          >
            <DailyCompoundingTab
              inputs={dailyInputs}
              onChange={setDailyInputs}
              onOpenRiskModal={() => setIsRiskModalOpen(true)}
            />
          </motion.div>
        ) : (
          <motion.div
            key="step-inputs"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
          >
            <StepCompoundingTab inputs={stepInputs} onChange={setStepInputs} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. VIEW SWITCHER */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-1 grid grid-cols-4 gap-1">
        {[
          { id: 'chart' as const, label: 'Chart', icon: BarChart2 },
          { id: 'schedule' as const, label: 'Schedule', icon: Table },
          { id: 'projector' as const, label: 'Projector', icon: Target },
          { id: 'milestones' as const, label: 'Milestones', icon: Trophy },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = viewMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`py-1.5 px-2 rounded-[3px] text-[11px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 6. ACTIVE VIEW PANEL */}
      <AnimatePresence mode="wait">
        {viewMode === 'chart' && (
          <motion.div
            key="view-chart"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3.5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-200">Capital &amp; Vault Projection</span>
              <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                <span className="flex items-center gap-1 text-slate-300">
                  <span className="w-2 h-2 bg-slate-400 rounded-[1px] inline-block" />
                  <span>Total</span>
                </span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2 h-2 bg-emerald-500 rounded-[1px] inline-block" />
                  <span>Balance</span>
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <span className="w-2 h-2 bg-amber-500 rounded-[1px] inline-block" />
                  <span>Vault</span>
                </span>
              </div>
            </div>

            <div className="h-56 sm:h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cleanTotalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="cleanBalanceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="cleanVaultGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1b2233" />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                    fontFamily="monospace"
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                    fontFamily="monospace"
                    tickFormatter={(v) => formatCurrency(v, selectedCurrency, 0)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0a0d14',
                      borderColor: '#1b2233',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontFamily: 'monospace',
                    }}
                    formatter={(val: unknown) => [formatCurrency(Number(val), selectedCurrency), '']}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total Portfolio"
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#cleanTotalGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    name="Active Balance"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#cleanBalanceGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="withdrawn"
                    name="Banked Vault"
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#cleanVaultGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}

        {viewMode === 'schedule' && (
          <motion.div
            key="view-schedule"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <InteractiveScheduleTable
              mode={activeMode}
              dailyRows={dailyResults.rows}
              stepRows={stepResults.rows}
              currency={selectedCurrency}
              startingCapital={summary.start}
              finalBalance={summary.end}
              totalWithdrawn={summary.withdrawn}
              dailyOrPayoutRate={
                activeMode === 'daily'
                  ? dailyInputs.dailyReturnRate
                  : stepInputs.payoutRatePercent
              }
              reinvestmentPercent={
                activeMode === 'daily'
                  ? dailyInputs.reinvestmentPercent
                  : stepInputs.reinvestmentPercent
              }
            />
          </motion.div>
        )}

        {viewMode === 'projector' && (
          <motion.div
            key="view-projector"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <GoalProjectorCard
              startingCapital={summary.start}
              targetGoal={
                activeMode === 'daily' ? dailyInputs.targetGoal : stepInputs.targetGoal
              }
              dailyReturnRate={
                activeMode === 'daily' ? dailyInputs.dailyReturnRate : 5
              }
              reinvestmentPercent={
                activeMode === 'daily'
                  ? dailyInputs.reinvestmentPercent
                  : stepInputs.reinvestmentPercent
              }
              currency={selectedCurrency}
              activeDays={dailyInputs.activeDays}
              startDate={dailyInputs.startDate}
              onUpdateTargetGoal={(newGoal) => {
                if (activeMode === 'daily') {
                  setDailyInputs((prev) => ({ ...prev, targetGoal: newGoal }));
                } else {
                  setStepInputs((prev) => ({ ...prev, targetGoal: newGoal }));
                }
              }}
            />
          </motion.div>
        )}

        {viewMode === 'milestones' && (
          <motion.div
            key="view-milestones"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <MilestoneTrackerCard
              milestones={
                activeMode === 'daily'
                  ? dailyResults.milestones
                  : stepResults.milestones
              }
              currency={selectedCurrency}
              startingCapital={summary.start}
              mode={activeMode}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Advanced Risk Modal */}
      <AdvancedRiskModelModal
        isOpen={isRiskModalOpen}
        onClose={() => setIsRiskModalOpen(false)}
        model={dailyInputs.riskModel}
        onChange={(updated) => setDailyInputs((prev) => ({ ...prev, riskModel: updated }))}
        currency={selectedCurrency}
      />
    </div>
  );
};
