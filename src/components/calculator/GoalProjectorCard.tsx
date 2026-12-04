import React, { useState, useEffect } from 'react';
import { Target, Calendar, AlertTriangle, ShieldCheck, Zap, Clock, CheckCircle2 } from 'lucide-react';
import { CurrencyCode, ActiveDaysMap } from '../../types/calculator';
import { formatCurrency, calculateGoalProjection } from '../../utils/calculatorMath';

interface GoalProjectorCardProps {
  startingCapital: number;
  targetGoal: number;
  dailyReturnRate: number;
  reinvestmentPercent: number;
  currency: CurrencyCode;
  activeDays: ActiveDaysMap;
  startDate: string;
  onUpdateTargetGoal?: (newGoal: number) => void;
}

export const GoalProjectorCard: React.FC<GoalProjectorCardProps> = ({
  startingCapital,
  targetGoal,
  dailyReturnRate,
  reinvestmentPercent,
  currency,
  activeDays,
  startDate,
  onUpdateTargetGoal,
}) => {
  const [customDaysTarget, setCustomDaysTarget] = useState<number>(60);
  const [tempGoalInput, setTempGoalInput] = useState<string>(targetGoal.toString());

  useEffect(() => {
    setTempGoalInput(targetGoal.toString());
  }, [targetGoal]);

  const projection = calculateGoalProjection(
    startingCapital,
    targetGoal,
    dailyReturnRate,
    reinvestmentPercent,
    activeDays,
    startDate,
    customDaysTarget
  );

  const riskBadgeStyles = {
    CONSERVATIVE: {
      text: 'text-emerald-400',
      bar: 'bg-emerald-500',
    },
    BALANCED: {
      text: 'text-emerald-400',
      bar: 'bg-emerald-500',
    },
    AGGRESSIVE: {
      text: 'text-amber-400',
      bar: 'bg-amber-500',
    },
    EXTREME_RISK: {
      text: 'text-rose-400',
      bar: 'bg-rose-500',
    },
  }[projection.riskRating];

  return (
    <div className="space-y-3 font-sans select-none">
      {/* Header & Goal Input */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 mb-3 border-b border-[#1b2233]">
          <div className="flex items-center gap-2 min-w-0">
            <Target className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                Goal Projector
              </h3>
              <p className="text-[11px] text-slate-400">
                Target timeline & feasibility analysis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-[#0a0d14] border border-[#1b2233] rounded-[3px] px-2 py-1">
            <span className="text-[10px] font-semibold text-slate-400 uppercase">Target:</span>
            <input
              type="number"
              value={tempGoalInput}
              onChange={(e) => {
                setTempGoalInput(e.target.value);
                const val = Number(e.target.value);
                if (val > startingCapital && onUpdateTargetGoal) {
                  onUpdateTargetGoal(val);
                }
              }}
              className="w-20 bg-transparent font-mono text-xs font-bold text-amber-400 outline-none tabular-nums"
              placeholder="10000"
            />
            <button
              type="button"
              onClick={() => {
                const val = Number(tempGoalInput);
                if (val > startingCapital && onUpdateTargetGoal) {
                  onUpdateTargetGoal(val);
                }
              }}
              className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-emerald-500 text-slate-950 rounded-[2px] hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Apply
            </button>
          </div>
        </div>

        {/* Core 2x2 Projection Grid */}
        <div className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] overflow-hidden divide-y divide-[#1b2233]">
          <div className="grid grid-cols-2 divide-x divide-[#1b2233]">
            <div className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Days Needed
                </span>
                <Clock className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <div className="text-lg font-bold font-mono text-slate-100 tabular-nums">
                {projection.targetDaysNeeded !== null ? `${projection.targetDaysNeeded} Days` : '> 1,500 Days'}
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Active trading sessions
              </span>
            </div>

            <div className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Projected Date
                </span>
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="text-lg font-bold font-mono text-emerald-400 tabular-nums truncate">
                {projection.targetDateEstimated || 'Indefinite'}
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Forecast completion
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-[#1b2233]">
            <div className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Safe Vaulted
                </span>
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="text-lg font-bold font-mono text-amber-400 tabular-nums">
                {formatCurrency(projection.totalBankedAtTarget, currency)}
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {100 - reinvestmentPercent}% vault split secured
              </span>
            </div>

            <div className="p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Risk Rating
                </span>
                <Zap className={`w-3.5 h-3.5 ${riskBadgeStyles.text}`} />
              </div>
              <div className="flex items-baseline justify-between gap-1">
                <span className={`text-sm font-bold uppercase font-mono ${riskBadgeStyles.text}`}>
                  {projection.riskRating.replace('_', ' ')}
                </span>
                <span className="text-xs font-mono font-semibold text-slate-300 tabular-nums">
                  {projection.riskScore}/100
                </span>
              </div>
              <div className="w-full bg-[#1b2233] h-1.5 rounded-[2px] mt-2 overflow-hidden">
                <div
                  className={`h-full transition-all ${riskBadgeStyles.bar}`}
                  style={{ width: `${projection.riskScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reverse Horizon Solver */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Reverse Horizon Solver
          </span>
          <span className="text-[11px] font-mono text-emerald-400 font-semibold tabular-nums">
            {customDaysTarget} Trading Days
          </span>
        </div>

        <p className="text-[11px] text-slate-400">
          Target <span className="text-slate-100 font-mono font-semibold tabular-nums">{formatCurrency(targetGoal, currency)}</span> within your chosen timeline:
        </p>

        <div className="flex items-center gap-2.5">
          <input
            type="range"
            min={10}
            max={365}
            value={customDaysTarget}
            onChange={(e) => setCustomDaysTarget(Number(e.target.value))}
            className="flex-1 accent-emerald-500 cursor-pointer h-1.5 bg-[#0a0d14] rounded-[2px]"
          />
          <div className="flex gap-1 font-mono">
            {[30, 60, 90, 180].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setCustomDaysTarget(d)}
                className={`px-2 py-1 rounded-[2px] text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                  customDaysTarget === d
                    ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-bold'
                    : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] px-3 py-2 flex items-center justify-between font-mono">
          <span className="text-[11px] text-slate-400">Required Daily Net Yield</span>
          <span className="text-sm font-bold text-emerald-400 tabular-nums">
            +{projection.requiredDailyRateForInputDays}% / day
          </span>
        </div>
      </div>

      {/* Tactical Risk Directives */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Tactical Directives</span>
          </span>
          <span className="text-[11px] font-mono text-amber-400 font-semibold tabular-nums">
            {(targetGoal / Math.max(1, startingCapital)).toFixed(1)}x Capital Target
          </span>
        </div>

        <ul className="space-y-1.5">
          {projection.recommendations.map((rec, i) => (
            <li key={i} className="text-[11px] text-slate-300 flex items-start gap-2 bg-[#0a0d14] border border-[#1b2233] rounded-[3px] px-2.5 py-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
