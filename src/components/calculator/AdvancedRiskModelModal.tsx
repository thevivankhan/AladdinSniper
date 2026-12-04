import React from 'react';
import { AdvancedRiskModel, ReturnTier, CashFlowFrequency, CurrencyCode } from '../../types/calculator';
import { calculateRiskDragEV } from '../../utils/calculatorMath';
import { X, ShieldAlert, Sliders, Zap, Layers, DollarSign, Plus, Trash2, RotateCcw } from 'lucide-react';

interface AdvancedRiskModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  model: AdvancedRiskModel;
  onChange: (updated: AdvancedRiskModel) => void;
  currency: CurrencyCode;
}

export const AdvancedRiskModelModal: React.FC<AdvancedRiskModelModalProps> = ({
  isOpen,
  onClose,
  model,
  onChange,
}) => {
  if (!isOpen) return null;

  const tradesPerDay = model.sessionsPerDay * model.tradesPerSession;
  const evStats = calculateRiskDragEV(
    model.winRatePercent,
    model.brokerPayoutPercent,
    model.riskPerTradePercent,
    model.lossDragMultiplier,
    tradesPerDay
  );

  const updateTier = (index: number, key: keyof ReturnTier, value: string | number | null) => {
    const newTiers = [...model.tiers];
    newTiers[index] = { ...newTiers[index], [key]: value };
    onChange({ ...model, tiers: newTiers });
  };

  const addTier = () => {
    const lastTier = model.tiers[model.tiers.length - 1];
    const newMin = lastTier?.maxBalance || 10000;
    const newTier: ReturnTier = {
      id: Date.now().toString(),
      name: `Tier ${model.tiers.length + 1}`,
      minBalance: newMin,
      maxBalance: null,
      returnRate: 1.5,
    };
    onChange({ ...model, tiers: [...model.tiers, newTier] });
  };

  const removeTier = (index: number) => {
    if (model.tiers.length <= 1) return;
    const newTiers = model.tiers.filter((_, i) => i !== index);
    onChange({ ...model, tiers: newTiers });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm overflow-y-auto font-sans">
      <div className="bg-[#10141e] border border-[#1b2233] rounded-[4px] w-full max-w-2xl max-h-[90vh] overflow-y-auto hide-scrollbar relative">
        {/* Header */}
        <div className="sticky top-0 bg-[#10141e] border-b border-[#1b2233] p-4 flex items-center justify-between z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[3px] bg-[#0a0d14] border border-[#1b2233] flex items-center justify-center text-emerald-400">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                Risk Engineering Model
              </h3>
              <p className="text-[11px] text-slate-400">
                Session pacing, win-rate EV drag, capital tiers & cash flow
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-[3px] border border-transparent hover:border-[#1b2233] hover:bg-[#0a0d14] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Master Toggle */}
          <div className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] p-3 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-slate-100 block">
                Activate Risk Engine
              </span>
              <span className="text-[11px] text-slate-400">
                Enables mathematical loss drag, session pacing & tiered brackets
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChange({ ...model, enabled: !model.enabled })}
              className={`px-3 py-1.5 rounded-[3px] text-[11px] font-mono font-bold uppercase transition-colors border cursor-pointer whitespace-nowrap ${
                model.enabled
                  ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                  : 'bg-[#10141e] border-[#1b2233] text-slate-400 hover:text-slate-200'
              }`}
            >
              {model.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {/* SECTION 1: Session Multipliers */}
          <div className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>1. Session Pacing</span>
              </span>
              <span className="text-[11px] font-mono text-emerald-400 font-semibold tabular-nums">
                {tradesPerDay} Trades / Day
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase block mb-1.5">
                  Sessions Per Day
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onChange({ ...model, sessionsPerDay: s })}
                      className={`py-1.5 rounded-[3px] text-[11px] font-mono font-semibold transition-colors border cursor-pointer ${
                        model.sessionsPerDay === s
                          ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-bold'
                          : 'bg-[#10141e] border-[#1b2233] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {s}x {s === 1 ? 'Solo' : s === 2 ? 'Dual' : 'Triple'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase block mb-1.5">
                  Trades Per Session
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={model.tradesPerSession}
                    onChange={(e) =>
                      onChange({ ...model, tradesPerSession: Number(e.target.value) })
                    }
                    className="flex-1 accent-emerald-500 h-1.5 bg-[#1b2233] rounded-[2px] cursor-pointer"
                  />
                  <span className="w-10 text-center font-mono font-bold text-xs text-slate-100 bg-[#10141e] px-2 py-1 rounded-[3px] border border-[#1b2233] tabular-nums">
                    {model.tradesPerSession}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: Win Rate vs Average Loss Drag */}
          <div className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                <span>2. Win Rate & EV Drag</span>
              </span>
              <span
                className={`text-[11px] font-mono font-bold tabular-nums ${
                  evStats.netDailyReturnPercent > 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                EV: {evStats.netDailyReturnPercent > 0 ? '+' : ''}
                {evStats.netDailyReturnPercent}% / day
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-[#10141e] border border-[#1b2233] p-2.5 rounded-[3px]">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
                  Win Rate %
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={40}
                    max={95}
                    value={model.winRatePercent}
                    onChange={(e) =>
                      onChange({ ...model, winRatePercent: Number(e.target.value) })
                    }
                    className="w-full bg-transparent text-sm font-mono font-bold text-slate-100 outline-none border-b border-[#1b2233] focus:border-emerald-500 tabular-nums"
                  />
                  <span className="text-[11px] text-slate-500 font-mono">%</span>
                </div>
              </div>

              <div className="bg-[#10141e] border border-[#1b2233] p-2.5 rounded-[3px]">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
                  Payout %
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={60}
                    max={100}
                    value={model.brokerPayoutPercent}
                    onChange={(e) =>
                      onChange({ ...model, brokerPayoutPercent: Number(e.target.value) })
                    }
                    className="w-full bg-transparent text-sm font-mono font-bold text-emerald-400 outline-none border-b border-[#1b2233] focus:border-emerald-500 tabular-nums"
                  />
                  <span className="text-[11px] text-slate-500 font-mono">%</span>
                </div>
              </div>

              <div className="bg-[#10141e] border border-[#1b2233] p-2.5 rounded-[3px]">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
                  Risk / Trade
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0.5}
                    max={20}
                    step={0.5}
                    value={model.riskPerTradePercent}
                    onChange={(e) =>
                      onChange({ ...model, riskPerTradePercent: Number(e.target.value) })
                    }
                    className="w-full bg-transparent text-sm font-mono font-bold text-amber-400 outline-none border-b border-[#1b2233] focus:border-emerald-500 tabular-nums"
                  />
                  <span className="text-[11px] text-slate-500 font-mono">%</span>
                </div>
              </div>

              <div className="bg-[#10141e] border border-[#1b2233] p-2.5 rounded-[3px]">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
                  Loss Drag
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={4}
                    step={0.1}
                    value={model.lossDragMultiplier}
                    onChange={(e) =>
                      onChange({ ...model, lossDragMultiplier: Number(e.target.value) })
                    }
                    className="w-full bg-transparent text-sm font-mono font-bold text-rose-400 outline-none border-b border-[#1b2233] focus:border-emerald-500 tabular-nums"
                  />
                  <span className="text-[11px] text-slate-500 font-mono">x</span>
                </div>
              </div>
            </div>

            <div className="bg-[#10141e] border border-[#1b2233] p-2.5 rounded-[3px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                Break-even: <span className="text-slate-100 font-bold">{evStats.breakEvenWinRate}%</span> · Edge:{' '}
                <span className={evStats.edgeMargin > 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                  {evStats.edgeMargin > 0 ? '+' : ''}
                  {evStats.edgeMargin}%
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...model,
                    useCalculatedDailyReturn: !model.useCalculatedDailyReturn,
                  })
                }
                className={`px-2.5 py-1 rounded-[2px] text-[10px] font-mono font-bold uppercase transition-colors border shrink-0 cursor-pointer ${
                  model.useCalculatedDailyReturn
                    ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                    : 'bg-[#0a0d14] border-[#1b2233] text-slate-300 hover:border-slate-500'
                }`}
              >
                {model.useCalculatedDailyReturn ? 'Applying EV Rate' : 'Apply EV to Schedule'}
              </button>
            </div>
          </div>

          {/* SECTION 3: Tier-Based Return Rates */}
          <div className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  <span>3. Capital Return Tiers</span>
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Scales daily return rate as balance crosses brackets
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...model,
                    enableTieredReturns: !model.enableTieredReturns,
                  })
                }
                className={`px-2.5 py-1 rounded-[2px] text-[10px] font-mono font-bold uppercase border cursor-pointer whitespace-nowrap ${
                  model.enableTieredReturns
                    ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                    : 'bg-[#10141e] border-[#1b2233] text-slate-400'
                }`}
              >
                {model.enableTieredReturns ? 'Tiers On' : 'Tiers Off'}
              </button>
            </div>

            {model.enableTieredReturns && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-12 gap-1.5 text-[9.5px] font-mono font-semibold uppercase text-slate-500 px-1">
                  <span className="col-span-3">Name</span>
                  <span className="col-span-3">Min</span>
                  <span className="col-span-3">Max</span>
                  <span className="col-span-2">Rate %</span>
                  <span className="col-span-1 text-right">Del</span>
                </div>

                {model.tiers.map((tier, idx) => (
                  <div
                    key={tier.id}
                    className="grid grid-cols-12 gap-1.5 items-center bg-[#10141e] border border-[#1b2233] p-1.5 rounded-[3px]"
                  >
                    <input
                      type="text"
                      value={tier.name}
                      onChange={(e) => updateTier(idx, 'name', e.target.value)}
                      className="col-span-3 bg-transparent text-xs font-semibold text-slate-100 outline-none px-1"
                    />
                    <input
                      type="number"
                      value={tier.minBalance}
                      onChange={(e) => updateTier(idx, 'minBalance', Number(e.target.value))}
                      className="col-span-3 bg-[#0a0d14] border border-[#1b2233] rounded-[2px] px-1.5 py-1 text-xs font-mono text-slate-300 outline-none tabular-nums"
                    />
                    <input
                      type="number"
                      placeholder="∞"
                      value={tier.maxBalance === null ? '' : tier.maxBalance}
                      onChange={(e) =>
                        updateTier(
                          idx,
                          'maxBalance',
                          e.target.value === '' ? null : Number(e.target.value)
                        )
                      }
                      className="col-span-3 bg-[#0a0d14] border border-[#1b2233] rounded-[2px] px-1.5 py-1 text-xs font-mono text-slate-300 outline-none tabular-nums"
                    />
                    <input
                      type="number"
                      step={0.1}
                      value={tier.returnRate}
                      onChange={(e) => updateTier(idx, 'returnRate', Number(e.target.value))}
                      className="col-span-2 bg-[#0a0d14] border border-[#1b2233] rounded-[2px] px-1.5 py-1 text-xs font-mono font-bold text-emerald-400 outline-none tabular-nums"
                    />
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => removeTier(idx)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addTier}
                  className="w-full py-1.5 border border-dashed border-[#1b2233] hover:border-slate-500 text-slate-400 hover:text-slate-200 rounded-[3px] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Tier Bracket
                </button>
              </div>
            )}
          </div>

          {/* SECTION 4: Recurring Cash Flow */}
          <div className="bg-[#0a0d14] border border-[#1b2233] rounded-[3px] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-amber-400" />
                  <span>4. Recurring Cash Flow</span>
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Periodic deposits or scheduled lifestyle withdrawals
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...model,
                    cashFlow: { ...model.cashFlow, enabled: !model.cashFlow.enabled },
                  })
                }
                className={`px-2.5 py-1 rounded-[2px] text-[10px] font-mono font-bold uppercase border cursor-pointer whitespace-nowrap ${
                  model.cashFlow.enabled
                    ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                    : 'bg-[#10141e] border-[#1b2233] text-slate-400'
                }`}
              >
                {model.cashFlow.enabled ? 'Active' : 'Disabled'}
              </button>
            </div>

            {model.cashFlow.enabled && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
                    Type
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-[#10141e] p-0.5 rounded-[3px] border border-[#1b2233]">
                    {(['deposit', 'withdrawal'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...model,
                            cashFlow: { ...model.cashFlow, type: t },
                          })
                        }
                        className={`py-1 rounded-[2px] text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                          model.cashFlow.type === t
                            ? t === 'deposit'
                              ? 'bg-emerald-500 text-slate-950 font-bold'
                              : 'bg-amber-500 text-slate-950 font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    value={model.cashFlow.amount}
                    onChange={(e) =>
                      onChange({
                        ...model,
                        cashFlow: { ...model.cashFlow, amount: Number(e.target.value) },
                      })
                    }
                    className="w-full bg-[#10141e] border border-[#1b2233] rounded-[3px] px-2.5 py-1.5 text-xs font-mono font-bold text-slate-100 outline-none focus:border-emerald-500/60 tabular-nums"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-slate-400 uppercase block mb-1">
                    Frequency
                  </label>
                  <select
                    value={model.cashFlow.frequency}
                    onChange={(e) =>
                      onChange({
                        ...model,
                        cashFlow: {
                          ...model.cashFlow,
                          frequency: e.target.value as CashFlowFrequency,
                        },
                      })
                    }
                    className="w-full bg-[#10141e] border border-[#1b2233] rounded-[3px] px-2.5 py-1.5 text-xs font-medium text-slate-100 outline-none focus:border-emerald-500/60"
                  >
                    <option value="daily">Daily (Every session)</option>
                    <option value="weekly">Weekly (Every 5 days)</option>
                    <option value="biweekly">Bi-weekly (Every 10 days)</option>
                    <option value="monthly">Monthly (Every 20 days)</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-[#10141e] border-t border-[#1b2233] p-3.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onChange({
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
              });
            }}
            className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-[3px] text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Done & Save
          </button>
        </div>
      </div>
    </div>
  );
};
