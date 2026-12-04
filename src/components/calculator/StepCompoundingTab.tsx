import React from 'react';
import {
  StepCompoundingInputs,
  CURRENCIES,
} from '../../types/calculator';

interface StepCompoundingTabProps {
  inputs: StepCompoundingInputs;
  onChange: (updated: StepCompoundingInputs) => void;
}

export const StepCompoundingTab: React.FC<StepCompoundingTabProps> = ({
  inputs,
  onChange,
}) => {
  const curr = CURRENCIES[inputs.currency] || CURRENCIES.USD;

  const handleStartingCapChange = (val: number) => {
    onChange({ ...inputs, startingCapital: Math.max(0.1, val) });
  };

  const handleStepsChange = (val: number) => {
    onChange({ ...inputs, stepsCount: Math.max(2, Math.min(30, val)) });
  };

  const handlePayoutChange = (val: number) => {
    onChange({ ...inputs, payoutRatePercent: Math.max(50, Math.min(100, val)) });
  };

  const applyPreset = (presetName: string) => {
    if (presetName === '333') {
      onChange({
        ...inputs,
        startingCapital: 2.11,
        stepsCount: 9,
        phaseLength: 3,
        compoundingType: 'phases',
        lockProfitAtPhaseEnd: true,
        payoutRatePercent: 92,
      });
    } else if (presetName === '444') {
      onChange({
        ...inputs,
        startingCapital: 5.11,
        stepsCount: 16,
        phaseLength: 4,
        compoundingType: 'phases',
        lockProfitAtPhaseEnd: true,
        payoutRatePercent: 92,
      });
    } else if (presetName === 'sniper10') {
      onChange({
        ...inputs,
        startingCapital: 10,
        stepsCount: 10,
        compoundingType: 'all_in',
        payoutRatePercent: 92,
      });
    } else if (presetName === 'conservative') {
      onChange({
        ...inputs,
        startingCapital: 25,
        stepsCount: 8,
        compoundingType: 'profit_split',
        reinvestmentPercent: 70,
        payoutRatePercent: 92,
      });
    }
  };

  return (
    <div className="space-y-3 font-sans select-none">
      {/* 1. Base Entry Stake & Steps */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3 space-y-3">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#1b2233]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
            Step Parameters
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {curr.code} · {inputs.stepsCount} Steps
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Base Stake */}
          <div>
            <span className="text-[10px] text-slate-400 block mb-1">Base Entry Stake</span>
            <div className="flex items-center gap-1.5 bg-[#0a0d14] border border-[#1b2233] focus-within:border-emerald-500/60 rounded-[3px] px-2.5 py-1.5 transition-colors">
              <span className="font-mono text-slate-400 text-xs font-semibold">{curr.symbol}</span>
              <input
                type="number"
                step={0.1}
                min={0.1}
                value={inputs.startingCapital}
                onChange={(e) => handleStartingCapChange(Number(e.target.value))}
                className="w-full bg-transparent text-sm font-bold font-mono text-slate-100 outline-none tabular-nums"
              />
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {[1.11, 2.11, 5.11, 10, 25].map((amt) => (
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

          {/* Steps & Payout */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-slate-400 block mb-1">Steps</span>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={inputs.stepsCount}
                  onChange={(e) => handleStepsChange(Number(e.target.value))}
                  className="w-full bg-[#0a0d14] border border-[#1b2233] focus:border-emerald-500/60 rounded-[3px] px-2.5 py-1.5 text-sm font-bold font-mono text-slate-100 outline-none tabular-nums"
                />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block mb-1">Payout (%)</span>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={inputs.payoutRatePercent}
                  onChange={(e) => handlePayoutChange(Number(e.target.value))}
                  className="w-full bg-[#0a0d14] border border-[#1b2233] focus:border-emerald-500/60 rounded-[3px] px-2.5 py-1.5 text-sm font-bold font-mono text-emerald-400 outline-none tabular-nums"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {[3, 5, 8, 10, 12].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleStepsChange(s)}
                  className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono border transition-colors cursor-pointer ${
                    inputs.stepsCount === s
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                      : 'bg-[#0a0d14] border-[#1b2233] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s} Steps
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Quick Presets */}
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] p-3 space-y-2">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#1b2233]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
            Step Strategy Presets
          </span>
          <span className="text-[10px] font-mono text-slate-400 uppercase">
            {inputs.compoundingType.replace('_', ' ')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: '333', label: '3x3 Matrix', desc: 'Phase lock · 9 steps' },
            { id: '444', label: '4x4 Matrix', desc: 'Phase lock · 16 steps' },
            { id: 'sniper10', label: '10-Step Streak', desc: '100% compound' },
            { id: 'conservative', label: '70/30 Vault', desc: 'Save 30% per step' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="p-2 rounded-[3px] bg-[#0a0d14] hover:bg-[#141a28] border border-[#1b2233] hover:border-emerald-500/40 text-left transition-colors cursor-pointer"
            >
              <span className="text-[11px] font-mono font-bold text-slate-100 block">{p.label}</span>
              <span className="text-[10px] text-slate-500 block">{p.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
