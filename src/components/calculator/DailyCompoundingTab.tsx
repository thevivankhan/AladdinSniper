import React from 'react';
import {
  DailyCompoundingInputs,
  CURRENCIES,
  ActiveDaysPreset,
  ActiveDaysMap,
} from '../../types/calculator';
import { Sliders } from 'lucide-react';

interface DailyCompoundingTabProps {
  inputs: DailyCompoundingInputs;
  onChange: (updated: DailyCompoundingInputs) => void;
  onOpenRiskModal: () => void;
}

export const DailyCompoundingTab: React.FC<DailyCompoundingTabProps> = ({
  inputs,
  onChange,
  onOpenRiskModal,
}) => {
  const curr = CURRENCIES[inputs.currency] || CURRENCIES.USD;

  const handleStartingCapChange = (val: number) => {
    onChange({ ...inputs, startingCapital: Math.max(1, val) });
  };

  const handleReturnRateChange = (val: number) => {
    onChange({ ...inputs, dailyReturnRate: Math.max(0.1, Math.min(100, val)) });
  };

  const handleDaysChange = (val: number) => {
    onChange({ ...inputs, daysCount: Math.max(1, Math.min(1500, val)) });
  };

  const handleActiveDaysPreset = (preset: ActiveDaysPreset) => {
    let newDays: ActiveDaysMap;
    if (preset === 'weekdays') {
      newDays = { mon: true, tue: true, wed: true, thu: true, fri: true, sat: false, sun: false };
    } else if (preset === 'all') {
      newDays = { mon: true, tue: true, wed: true, thu: true, fri: true, sat: true, sun: true };
    } else {
      newDays = { ...inputs.activeDays };
    }
    onChange({ ...inputs, activeDaysPreset: preset, activeDays: newDays });
  };

  const activeDaysCount = Object.values(inputs.activeDays).filter(Boolean).length;

  return (
    <div className="space-y-3 font-sans select-none">
      {/* 1. Capital & Target Return */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3 space-y-3">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#1b2233]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
            Capital &amp; Target Return
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {curr.code} ({curr.symbol})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Starting Capital */}
          <div>
            <span className="text-[10px] text-slate-400 block mb-1">Starting Capital</span>
            <div className="flex items-center gap-1.5 bg-[#0a0d14] border border-[#1b2233] focus-within:border-emerald-500/60 rounded-[3px] px-2.5 py-1.5 transition-colors">
              <span className="font-mono text-slate-400 text-xs font-semibold">{curr.symbol}</span>
              <input
                type="number"
                min={1}
                value={inputs.startingCapital}
                onChange={(e) => handleStartingCapChange(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-bold font-mono text-slate-100 outline-none tabular-nums"
              />
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[50, 100, 250, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleStartingCapChange(amt)}
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono border transition-colors cursor-pointer ${
                    inputs.startingCapital === amt
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                      : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {curr.symbol}{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Return Target */}
          <div>
            <span className="text-[10px] text-slate-400 block mb-1">Daily Return (%)</span>
            <div className="flex items-center gap-1.5 bg-[#0a0d14] border border-[#1b2233] focus-within:border-emerald-500/60 rounded-[3px] px-2.5 py-1.5 transition-colors">
              <input
                type="number"
                step={0.1}
                min={0.1}
                max={100}
                value={inputs.dailyReturnRate}
                onChange={(e) => handleReturnRateChange(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-bold font-mono text-emerald-400 outline-none tabular-nums"
              />
              <span className="font-mono text-slate-400 text-xs font-semibold">%</span>
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[2, 3, 5, 8, 10].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleReturnRateChange(r)}
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono border transition-colors cursor-pointer ${
                    inputs.dailyReturnRate === r
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                      : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {r}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Horizon & Schedule + Reinvest Split */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Horizon & Active Market Days */}
        <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3 space-y-2.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-[#1b2233]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
              Schedule Horizon
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {activeDaysCount}d / wk
            </span>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 block mb-1">Trading Days</span>
            <div className="flex items-center gap-1.5 bg-[#0a0d14] border border-[#1b2233] focus-within:border-emerald-500/60 rounded-[3px] px-2.5 py-1.5 transition-colors">
              <input
                type="number"
                min={1}
                max={1500}
                value={inputs.daysCount}
                onChange={(e) => handleDaysChange(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-bold font-mono text-slate-100 outline-none tabular-nums"
              />
              <span className="font-mono text-slate-500 text-[11px]">Days</span>
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[30, 60, 90, 180].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDaysChange(d)}
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono border transition-colors cursor-pointer ${
                    inputs.daysCount === d
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                      : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[10px] text-slate-400 block mb-1">Active Weekdays</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleActiveDaysPreset('weekdays')}
                className={`py-1.5 px-2 rounded-[3px] text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                  inputs.activeDaysPreset === 'weekdays'
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                }`}
              >
                Mon–Fri (5d)
              </button>
              <button
                type="button"
                onClick={() => handleActiveDaysPreset('all')}
                className={`py-1.5 px-2 rounded-[3px] text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                  inputs.activeDaysPreset === 'all'
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                }`}
              >
                Mon–Sun (7d)
              </button>
            </div>
          </div>
        </div>

        {/* Reinvestment vs Vault Split */}
        <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3 flex flex-col justify-between space-y-2.5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between pb-1.5 border-b border-[#1b2233]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                Reinvest / Vault
              </span>
              <div className="text-[10px] font-mono font-semibold tabular-nums">
                <span className="text-emerald-400">{inputs.reinvestmentPercent}%</span>
                <span className="text-slate-500"> / </span>
                <span className="text-amber-400">{100 - inputs.reinvestmentPercent}%</span>
              </div>
            </div>

            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={inputs.reinvestmentPercent}
                onChange={(e) => onChange({ ...inputs, reinvestmentPercent: Number(e.target.value) })}
                className="w-full accent-emerald-400 h-1.5 bg-[#0a0d14] rounded-[2px] cursor-pointer"
              />
              <div className="flex justify-between text-[9px] font-mono text-slate-500">
                <span>0% Vault</span>
                <span>50/50</span>
                <span>100% Compound</span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {[
                { label: '100%', val: 100 },
                { label: '80/20', val: 80 },
                { label: '70/30', val: 70 },
                { label: '50/50', val: 50 },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => onChange({ ...inputs, reinvestmentPercent: p.val })}
                  className={`py-1 rounded-[2px] text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                    inputs.reinvestmentPercent === p.val
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                      : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[#1b2233] flex items-center justify-between text-[10px]">
            <span className="text-slate-400">Loss drag modeling</span>
            <button
              type="button"
              onClick={onOpenRiskModal}
              className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors cursor-pointer flex items-center gap-1 font-mono"
            >
              <Sliders className="w-3 h-3" />
              <span>Risk Model</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
