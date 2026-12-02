import React from 'react';
import {
  Target,
  ShieldAlert,
  Coins,
  Repeat,
  Bell,
  ToggleLeft,
  ToggleRight,
  ChevronUp,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import {
  TRADE_MANAGER_CURRENCIES,
  TradeManagerCurrencyCode,
  formatTradeMoney,
} from '../../utils/aladdinTradeEngine';

interface TradeManagerControlsCardProps {
  currency: TradeManagerCurrencyCode;
  setCurrency: (c: TradeManagerCurrencyCode) => void;
  stopLossPercent: number;
  setStopLossPercent: (val: number) => void;
  stopLossBalance: number;
  reinvestPercent: number;
  setReinvestPercent: (val: number) => void;
  peakResetMT: boolean;
  setPeakResetMT: (val: boolean) => void;
  dailyProfitTarget: number;
  setDailyProfitTarget: (val: number) => void;
  dailyGoalFormat: '%' | '$';
  setDailyGoalFormat: (fmt: '%' | '$') => void;
  dailyGoals: {
    sessionsRequired: number;
    estAccountGainPercent: number;
    estCapitalFinal: number;
  };
  sessionCounter: number;
  setSessionCounter: React.Dispatch<React.SetStateAction<number>>;
  sessionEndAlert: boolean;
  setSessionEndAlert: (v: boolean) => void;
  lowTradeAlert: boolean;
  setLowTradeAlert: (v: boolean) => void;
  autoCopyBalance: boolean;
  setAutoCopyBalance: (v: boolean) => void;
  autoLogSession: boolean;
  setAutoLogSession: (v: boolean) => void;
  autoCountSession: boolean;
  setAutoCountSession: (v: boolean) => void;
  playClick: () => void;
}

export const TradeManagerControlsCard: React.FC<TradeManagerControlsCardProps> = ({
  currency,
  setCurrency,
  stopLossPercent,
  setStopLossPercent,
  stopLossBalance,
  reinvestPercent,
  setReinvestPercent,
  peakResetMT,
  setPeakResetMT,
  dailyProfitTarget,
  setDailyProfitTarget,
  dailyGoalFormat,
  setDailyGoalFormat,
  dailyGoals,
  sessionCounter,
  setSessionCounter,
  sessionEndAlert,
  setSessionEndAlert,
  lowTradeAlert,
  setLowTradeAlert,
  autoCopyBalance,
  setAutoCopyBalance,
  autoLogSession,
  setAutoLogSession,
  autoCountSession,
  setAutoCountSession,
  playClick,
}) => {
  const currMeta = TRADE_MANAGER_CURRENCIES[currency] || TRADE_MANAGER_CURRENCIES.USD;

  const automationRows: Array<{
    label: string;
    desc: string;
    value: boolean;
    onToggle: () => void;
  }> = [
    {
      label: 'Session End Alert',
      desc: 'Lock session & notify when target wins hit',
      value: sessionEndAlert,
      onToggle: () => {
        playClick();
        setSessionEndAlert(!sessionEndAlert);
      },
    },
    {
      label: 'Low Trade Alert',
      desc: `Warn if stake drops below ${formatTradeMoney(currMeta.minUnit, currency)} or max loss nears`,
      value: lowTradeAlert,
      onToggle: () => {
        playClick();
        setLowTradeAlert(!lowTradeAlert);
      },
    },
    {
      label: 'Auto-Copy Balance',
      desc: 'Carry ending balance into next session capital',
      value: autoCopyBalance,
      onToggle: () => {
        playClick();
        setAutoCopyBalance(!autoCopyBalance);
      },
    },
    {
      label: 'Auto-Log Session',
      desc: 'Automatically save completed sessions to Log',
      value: autoLogSession,
      onToggle: () => {
        playClick();
        setAutoLogSession(!autoLogSession);
      },
    },
    {
      label: 'Auto-Count Session',
      desc: 'Increment session counter automatically on end',
      value: autoCountSession,
      onToggle: () => {
        playClick();
        setAutoCountSession(!autoCountSession);
      },
    },
  ];

  return (
    <div className="bg-[#0e131e] border border-cyan-500/25 rounded-[4px] p-3 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/5">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-cyan-400" />
            <span>Trade Manager Controls &amp; Daily Goals</span>
          </span>
          <span className="text-[9px] text-slate-500 block">
            Aladdin AI Internal Sheet Engine · Active Mode:{' '}
            <strong className="text-slate-300">Trade Manager</strong>
          </span>
        </div>
        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-[2px] bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
          AUTO
        </span>
      </div>

      {/* 1. Currency + Stop Loss Alert % */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-[#121826] border border-[#1b2233] p-2 rounded-[3px]">
          <span className="text-[9px] font-black uppercase text-slate-500 flex items-center gap-1 mb-1">
            <Coins className="w-3 h-3 text-amber-400" />
            <span>Currency</span>
          </span>
          <select
            value={currency}
            onChange={(e) => {
              playClick();
              setCurrency(e.target.value as TradeManagerCurrencyCode);
            }}
            className="w-full bg-black/50 border border-white/10 rounded-[2px] px-1.5 py-1 text-[11px] font-mono font-bold text-white outline-none cursor-pointer"
          >
            {Object.values(TRADE_MANAGER_CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          <span className="text-[9px] text-slate-500 block mt-1 font-mono">
            Min unit: {formatTradeMoney(currMeta.minUnit, currency)}
          </span>
        </div>

        <div className="bg-[#121826] border border-[#1b2233] p-2 rounded-[3px]">
          <span className="text-[9px] font-black uppercase text-slate-500 flex items-center gap-1 mb-1">
            <ShieldAlert className="w-3 h-3 text-rose-400" />
            <span>Stop Loss Alert %</span>
          </span>
          <div className="flex items-center justify-between gap-1 bg-black/50 border border-white/10 rounded-[2px] px-1.5 py-1">
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={stopLossPercent}
              onChange={(e) => setStopLossPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              className="w-16 bg-transparent font-mono font-bold text-[11px] text-rose-300 outline-none"
            />
            <span className="text-[10px] font-bold text-slate-500">%</span>
          </div>
          <span className="text-[9px] text-rose-400/90 block mt-1 font-mono">
            SL Trigger: {formatTradeMoney(stopLossBalance, currency)}
          </span>
        </div>
      </div>

      {/* 2. Re-Invest % & Peak Reset (MT) */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-[#121826] border border-[#1b2233] p-2 rounded-[3px]">
          <span className="text-[9px] font-black uppercase text-slate-500 flex items-center gap-1 mb-1">
            <Repeat className="w-3 h-3 text-emerald-400" />
            <span>% Re-Invest Profit</span>
          </span>
          <div className="flex items-center justify-between gap-1 bg-black/50 border border-white/10 rounded-[2px] px-1.5 py-1">
            <input
              type="number"
              min={0}
              max={100}
              step={5}
              value={reinvestPercent}
              onChange={(e) => setReinvestPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              className="w-16 bg-transparent font-mono font-bold text-[11px] text-emerald-300 outline-none"
            />
            <span className="text-[10px] font-bold text-slate-500">%</span>
          </div>
          <span className="text-[9px] text-slate-500 block mt-1">
            {100 - reinvestPercent}% pocketed above peak
          </span>
        </div>

        <div className="bg-[#121826] border border-[#1b2233] p-2 rounded-[3px] flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-black uppercase text-slate-500 block mb-1">
              Peak Recovery Reset (MT)
            </span>
            <p className="text-[9px] text-slate-400 leading-tight">
              {peakResetMT ? 'Resets cycle once peak recovered' : 'Resets cycle on target win count'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              setPeakResetMT(!peakResetMT);
            }}
            className={`mt-1.5 py-1 px-2 rounded-[2px] text-[10px] font-mono font-black uppercase border transition-colors cursor-pointer ${
              peakResetMT
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-black/40 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            {peakResetMT ? 'ON (Peak Reset)' : 'OFF (Target Wins)'}
          </button>
        </div>
      </div>

      {/* 3. Daily Goals Estimator */}
      <div className="bg-[#121826] border border-[#1b2233] p-2.5 rounded-[3px] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-black uppercase tracking-wider text-amber-400">
            Daily Goals Estimator
          </span>
          <div className="flex items-center gap-1 bg-black/50 p-0.5 rounded-[2px] border border-white/10">
            {(['%', '$'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => {
                  playClick();
                  setDailyGoalFormat(fmt);
                }}
                className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                  dailyGoalFormat === fmt
                    ? 'bg-amber-500 text-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {fmt === '$' ? currMeta.symbol : '%'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-[9px] text-slate-500 uppercase font-bold block mb-0.5">
              Profit Target ({dailyGoalFormat === '$' ? currMeta.symbol : '%'})
            </span>
            <input
              type="number"
              min={0}
              step={dailyGoalFormat === '%' ? 0.5 : 1}
              value={dailyProfitTarget}
              onChange={(e) => setDailyProfitTarget(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-black/50 border border-white/10 rounded-[2px] px-2 py-1 font-mono font-bold text-xs text-white outline-none"
            />
          </div>
          <div>
            <span className="text-[9px] text-slate-500 uppercase font-bold block mb-0.5">
              Sessions Required
            </span>
            <div className="bg-black/30 border border-white/5 rounded-[2px] px-2 py-1 font-mono font-bold text-xs text-cyan-300">
              {dailyGoalFormat === '$'
                ? Math.round(dailyGoals.sessionsRequired)
                : dailyGoals.sessionsRequired.toFixed(1)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-white/5 text-[10px] font-mono">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Est. Gain:</span>
            <span className="text-emerald-400 font-bold">
              +{dailyGoals.estAccountGainPercent.toFixed(2)}%
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Est. Final:</span>
            <span className="text-white font-bold">
              {formatTradeMoney(dailyGoals.estCapitalFinal, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Session Counter */}
      <div className="bg-[#121826] border border-[#1b2233] p-2.5 rounded-[3px] flex items-center justify-between gap-2">
        <div>
          <span className="text-[9px] font-black uppercase text-slate-500 block">
            Session Counter
          </span>
          <span className="text-base font-mono font-black text-white">{sessionCounter}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              playClick();
              setSessionCounter((c) => c + 1);
            }}
            className="px-2 py-1 rounded-[2px] bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-0.5 cursor-pointer"
          >
            <ChevronUp className="w-3 h-3" />
            <span>UP</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              setSessionCounter((c) => Math.max(0, c - 1));
            }}
            className="px-2 py-1 rounded-[2px] bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-bold flex items-center gap-0.5 cursor-pointer"
          >
            <ChevronDown className="w-3 h-3" />
            <span>DOWN</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              setSessionCounter(0);
            }}
            className="px-2 py-1 rounded-[2px] bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[10px] font-mono font-bold flex items-center gap-0.5 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>RESET</span>
          </button>
        </div>
      </div>

      {/* 5. 5 Sheet Automation & Alert Switches */}
      <div className="bg-[#121826] border border-[#1b2233] p-2.5 rounded-[3px] space-y-1.5">
        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
          <Bell className="w-3 h-3 text-cyan-400" />
          <span>Automation &amp; Alerts</span>
        </span>
        <div className="divide-y divide-white/5">
          {automationRows.map((row) => (
            <div key={row.label} className="py-1.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-200 block truncate">
                  {row.label}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">{row.desc}</span>
              </div>
              <button
                type="button"
                onClick={row.onToggle}
                className={`px-2 py-1 rounded-[2px] text-[10px] font-mono font-black uppercase flex items-center gap-1 shrink-0 border transition-colors cursor-pointer ${
                  row.value
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-black/40 border-white/10 text-slate-500 hover:text-slate-300'
                }`}
              >
                {row.value ? (
                  <ToggleRight className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <ToggleLeft className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>{row.value ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
