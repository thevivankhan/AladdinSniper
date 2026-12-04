import React, { useState, useEffect } from 'react';
import { MilestoneItem, CurrencyCode } from '../../types/calculator';
import { formatCurrency } from '../../utils/calculatorMath';
import { Trophy, CheckCircle2, Circle } from 'lucide-react';

interface MilestoneTrackerCardProps {
  milestones: MilestoneItem[];
  currency: CurrencyCode;
  startingCapital: number;
  mode: 'daily' | 'step';
}

export const MilestoneTrackerCard: React.FC<MilestoneTrackerCardProps> = ({
  milestones,
  currency,
  startingCapital,
  mode,
}) => {
  const [completedMilestones, setCompletedMilestones] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('aladdin_milestones_completed');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('aladdin_milestones_completed', JSON.stringify(completedMilestones));
    } catch {
      // ignore
    }
  }, [completedMilestones]);

  const toggleMilestone = (id: string) => {
    setCompletedMilestones((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const achievedCount = milestones.filter((m) => completedMilestones[m.id]).length;
  const progressPercent = milestones.length > 0 ? (achievedCount / milestones.length) * 100 : 0;

  return (
    <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3.5 font-sans select-none space-y-3">
      {/* Header & Progress Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#1b2233]">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
              Milestone Ladder
            </h3>
            <p className="text-[11px] text-slate-400">
              Tap checkpoints to mark achieved targets
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-[#0a0d14] border border-[#1b2233] rounded-[3px] px-2.5 py-1.5">
          <span className="text-[11px] font-mono font-bold text-amber-400 tabular-nums whitespace-nowrap">
            {achievedCount} / {milestones.length} Done
          </span>
          <div className="w-16 bg-[#1b2233] h-1.5 rounded-[2px] overflow-hidden">
            <div
              className="bg-emerald-500 h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Milestones Grid (2 columns max for compact clarity) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {milestones.map((m, idx) => {
          const isDone = !!completedMilestones[m.id];
          const hasProjectedDate = !!m.projectedDate;
          const hasProjectedIndex = m.projectedIndex !== null;

          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleMilestone(m.id)}
              className={`text-left p-3 rounded-[3px] border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                isDone
                  ? 'bg-emerald-500/[0.08] border-emerald-500/60'
                  : 'bg-[#0a0d14] border-[#1b2233] hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <span className="text-[10px] font-mono font-semibold text-slate-400 uppercase">
                    #{idx + 1} · {m.label}
                  </span>
                </div>

                <span
                  className={`text-[10px] font-mono font-bold uppercase whitespace-nowrap ${
                    isDone
                      ? 'text-emerald-400'
                      : hasProjectedIndex
                      ? 'text-slate-300'
                      : 'text-slate-500'
                  }`}
                >
                  {isDone
                    ? 'Achieved'
                    : hasProjectedIndex
                    ? mode === 'daily'
                      ? `Day ${m.projectedIndex}`
                      : `Step ${m.projectedIndex}`
                    : 'Beyond Range'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-base font-mono font-bold text-amber-400 tabular-nums">
                  {formatCurrency(m.targetAmount, currency)}
                </span>
                <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                  {(m.targetAmount / Math.max(1, startingCapital)).toFixed(1)}x
                </span>
              </div>

              <div className="pt-2 border-t border-[#1b2233] flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>
                  {hasProjectedDate
                    ? `Est: ${m.projectedDate}`
                    : hasProjectedIndex
                    ? `Est: ${mode === 'daily' ? 'Day' : 'Step'} ${m.projectedIndex}`
                    : 'Extend timeline'}
                </span>
                <span className={isDone ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                  {isDone ? 'Completed' : 'Mark Done'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
