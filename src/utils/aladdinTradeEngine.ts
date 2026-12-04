/**
 * ============================================================================
 * ALADDIN AI TRADE MANAGER - CORE CALCULATION ENGINE (STANDALONE MODULE)
 * ============================================================================
 * 1. Exact Masaniello Dynamic Programming (DP) Memoization Matrix (Sheet Engine)
 * 2. Live Currency Scaling, Min Capital Needed, Stop Loss, Re-Invest & MT Reset
 * 3. Daily Goals Estimator & Pre-Calculated Schedule Generator
 * 4. Real-Time Pocket Option DOM Scrapers & Amount Parsers
 * ============================================================================
 */

export type SystemEngineMode = 'TRADE_MANAGER';

export type TradeManagerCurrencyCode =
  | 'USD'
  | 'EUR'
  | 'AUD'
  | 'CAD'
  | 'PHP'
  | 'NGN'
  | 'SAR'
  | 'THB'
  | 'CNY'
  | 'ZAR';

export interface TradeManagerCurrencyMeta {
  code: TradeManagerCurrencyCode;
  label: string;
  symbol: string;
  minUnit: number;
}

export const TRADE_MANAGER_CURRENCIES: Record<TradeManagerCurrencyCode, TradeManagerCurrencyMeta> = {
  USD: { code: 'USD', label: 'USD ($)', symbol: '$', minUnit: 1 },
  EUR: { code: 'EUR', label: 'EUR (€)', symbol: '€', minUnit: 1 },
  AUD: { code: 'AUD', label: 'AUD (A$)', symbol: 'A$', minUnit: 1.5 },
  CAD: { code: 'CAD', label: 'CAD (C$)', symbol: 'C$', minUnit: 1.5 },
  PHP: { code: 'PHP', label: 'PHP (₱)', symbol: '₱', minUnit: 50 },
  NGN: { code: 'NGN', label: 'NGN (₦)', symbol: '₦', minUnit: 2000 },
  SAR: { code: 'SAR', label: 'SAR (SAR)', symbol: 'SAR ', minUnit: 4 },
  THB: { code: 'THB', label: 'THB (฿)', symbol: '฿', minUnit: 40 },
  CNY: { code: 'CNY', label: 'CNY (¥)', symbol: '¥', minUnit: 8 },
  ZAR: { code: 'ZAR', label: 'ZAR (R)', symbol: 'R', minUnit: 20 },
};

export function formatTradeMoney(
  amount: number,
  currency: TradeManagerCurrencyCode = 'USD',
  decimals: number = 2
): string {
  const meta = TRADE_MANAGER_CURRENCIES[currency] || TRADE_MANAGER_CURRENCIES.USD;
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return amount < 0 ? `-${meta.symbol}${formatted}` : `${meta.symbol}${formatted}`;
}

export interface TradeManagerPlanParams {
  initialCapital: number;
  totalTrades: number;
  winsNeeded: number;
  payoutPercent: number;
  currency?: TradeManagerCurrencyCode;
  stopLossPercent?: number;
  dailyProfitTarget?: number;
  dailyGoalFormat?: '%' | '$';
  reinvestPercent?: number;
  peakResetMT?: boolean;
}

export interface TradeManagerPlanMetrics {
  initialCapital: number;
  totalTrades: number;
  winsNeeded: number;
  payoutPercent: number;
  currency: TradeManagerCurrencyCode;
  currencySymbol: string;
  currencyMinUnit: number;
  winRatePercent: number;
  maxLossLimit: number;
  gainRatio: number;
  accountGainPercent: number;
  capitalFinal: number;
  winProfit: number;
  stopLossBalance: number;
  stopLossPercent: number;
  firstStake: number;
  firstFraction: number;
  minCapitalNeededStart: number;
  dailyGoals: {
    profitTarget: number;
    format: '%' | '$';
    sessionsRequired: number;
    estAccountGainPercent: number;
    estCapitalFinal: number;
  };
}

export interface TradeManagerSimulationStep {
  step: number;
  result: 'WIN' | 'LOSS' | 'TIE';
  stake: number;
  grossReturn: number;
  pocketed: number;
  balanceAfter: number;
  peakBalanceAfter: number;
  cycleLossesAfter: number;
  cycleWinsAfter: number;
  runningWinRate: number;
}

export interface TradeManagerLiveState {
  currentBalance: number;
  peakBalance: number;
  totalPocketed: number;
  cycleLosses: number;
  cycleWins: number;
  eventsWon: number;
  eventsLost: number;
  eventWinRate: number;
  nextStake: number;
  nextFraction: number;
  liveMinCapitalNeeded: number;
  isBelowMinUnit: boolean;
  isStopLossHit: boolean;
  isLowTradeWarning: boolean;
  lowTradeMessage: string | null;
  isSessionGoalAchieved: boolean;
  isLiquidated: boolean;
  tradesRemaining: number;
  winsRemaining: number;
  steps: TradeManagerSimulationStep[];
}

export interface DPStakeParams {
  totalTrades?: number;
  winsNeeded?: number;
  payoutPercent?: number;
  currentBalance?: number;
  tradesDone?: number;
  winsAchieved?: number;
  minStake?: number;
}

export interface ScheduleMatrixPresetParams {
  preset?: '10/2' | '10/3' | '10/4' | '12/2' | '12/3' | '14/2' | '20/4' | string;
  capital?: number;
  payoutPercent?: number;
  totalTrades?: number;
  winsNeeded?: number;
  currency?: TradeManagerCurrencyCode;
  mode?: SystemEngineMode;
}

export interface ScheduleStepItem {
  step: number;
  stake: number;
  balanceBefore: number;
  profitIfWon: number;
  balanceIfWon: number;
  balanceIfLost: number;
  minCapitalNeeded?: number;
  cumulativeLoss?: number;
}

export interface ScheduleMatrixResult {
  preset: string;
  config: { totalTrades: number; winsNeeded: number };
  capital: number;
  payoutPercent: number;
  schedule: ScheduleStepItem[];
  capitalRequired: number;
}

/**
 * Exact Masaniello DP Matrix builder matching the Algo sheet (up to 100 trades)
 * M[t][w] = expected multiplier from state (tradesDone=t, winsAchieved=w)
 */
export function buildMasanielloDPMatrix(
  totalTrades: number,
  winsNeeded: number,
  payoutPercent: number
): number[][] {
  const N = Math.max(2, Math.min(100, Math.round(totalTrades)));
  const K = Math.max(1, Math.min(N, Math.round(winsNeeded)));
  const R = 1 + Math.max(0.01, payoutPercent / 100);

  const M: number[][] = Array.from({ length: N + 1 }, () => Array(K + 1).fill(Infinity));

  for (let t = N; t >= 0; t--) {
    for (let w = K; w >= 0; w--) {
      if (w >= K) {
        M[t][w] = 1.0;
      } else if (K - w === N - t) {
        M[t][w] = Math.pow(R, N - t);
      } else if (K - w > N - t) {
        M[t][w] = Infinity;
      } else {
        const nextL = M[t + 1][w];
        const nextW = M[t + 1][w + 1];
        if (isFinite(nextL) && isFinite(nextW)) {
          M[t][w] = (R * nextL * nextW) / (nextL + (R - 1) * nextW);
        } else {
          M[t][w] = Infinity;
        }
      }
    }
  }

  return M;
}

/**
 * Computes exact DP stake fraction for state (t, w) from matrix M
 * Returns fraction in [0, 1] matching Algo!C3 formula (including ISERROR -> 1.0 all-in fallback)
 */
export function getMasanielloFraction(
  M: number[][],
  t: number,
  w: number,
  totalTrades: number,
  winsNeeded: number,
  payoutPercent: number
): number {
  const N = Math.max(2, Math.min(100, Math.round(totalTrades)));
  const K = Math.max(1, Math.min(N, Math.round(winsNeeded)));
  if (w >= K || t >= N) return 0;
  if (K - w > N - t) return 0;

  const R = 1 + Math.max(0.01, payoutPercent / 100);
  const nextL = M[t + 1]?.[w] ?? Infinity;
  const nextW = M[t + 1]?.[w + 1] ?? Infinity;

  if (!isFinite(nextW)) return 0;
  if (!isFinite(nextL)) return 1.0; // Final must-win trade = 100% of remaining balance

  const denom = nextL + (R - 1) * nextW;
  if (denom <= 0) return 1.0;

  const frac = 1 - (R * nextW) / denom;
  return Math.max(0, Math.min(1, frac));
}

export class AladdinTradeEngine {
  /**
   * 1A. Full Sheet-Exact Trade Manager Plan Metrics
   */
  static calculateTradeManagerPlan(params: TradeManagerPlanParams): TradeManagerPlanMetrics {
    const initialCapital = Math.max(0, params.initialCapital || 0);
    const totalTrades = Math.max(2, Math.min(100, Math.round(params.totalTrades || 20)));
    const winsNeeded = Math.max(1, Math.min(totalTrades, Math.round(params.winsNeeded || 4)));
    const payoutPercent = Math.max(1, Math.min(200, params.payoutPercent || 92));
    const currency: TradeManagerCurrencyCode = params.currency || 'USD';
    const currMeta = TRADE_MANAGER_CURRENCIES[currency] || TRADE_MANAGER_CURRENCIES.USD;
    const stopLossPercent = Math.max(0, Math.min(100, params.stopLossPercent ?? 20));
    const dailyProfitTarget = Math.max(0, params.dailyProfitTarget ?? 2.0);
    const dailyGoalFormat = params.dailyGoalFormat || '%';

    const M = buildMasanielloDPMatrix(totalTrades, winsNeeded, payoutPercent);
    const m00 = isFinite(M[0][0]) ? M[0][0] : 1;
    const gainRatio = Math.max(0, m00 - 1);
    const accountGainPercent = gainRatio * 100;
    const capitalFinal = initialCapital * (1 + gainRatio);
    const winProfit = capitalFinal - initialCapital;

    const firstFraction = getMasanielloFraction(M, 0, 0, totalTrades, winsNeeded, payoutPercent);
    const firstStake = firstFraction * initialCapital;
    const minCapitalNeededStart = firstFraction > 0 ? currMeta.minUnit / firstFraction : 0;

    const stopLossBalance = Math.max(0, initialCapital - (stopLossPercent / 100) * initialCapital);
    const maxLossLimit = totalTrades - (winsNeeded - 1);
    const winRatePercent = (winsNeeded / totalTrades) * 100;

    let sessionsRequired = 0;
    if (dailyGoalFormat === '$') {
      sessionsRequired = winProfit > 0 ? Math.max(1, Math.round(dailyProfitTarget / winProfit)) : 0;
    } else {
      sessionsRequired = gainRatio > 0 ? (dailyProfitTarget / 100) / gainRatio : 0;
    }

    const estAccountGainPercent = gainRatio * sessionsRequired * 100;
    const estCapitalFinal = initialCapital * (1 + gainRatio * sessionsRequired);

    return {
      initialCapital,
      totalTrades,
      winsNeeded,
      payoutPercent,
      currency,
      currencySymbol: currMeta.symbol,
      currencyMinUnit: currMeta.minUnit,
      winRatePercent,
      maxLossLimit,
      gainRatio,
      accountGainPercent,
      capitalFinal,
      winProfit,
      stopLossBalance,
      stopLossPercent,
      firstStake,
      firstFraction,
      minCapitalNeededStart,
      dailyGoals: {
        profitTarget: dailyProfitTarget,
        format: dailyGoalFormat,
        sessionsRequired,
        estAccountGainPercent,
        estCapitalFinal,
      },
    };
  }

  /**
   * 1B. Full Sheet-Exact Session Simulation (`Algo` rows 2..N + live `J5` Min Capital Needed)
   */
  static simulateTradeManagerSession(params: {
    initialCapital: number;
    totalTrades: number;
    winsNeeded: number;
    payoutPercent: number;
    currency?: TradeManagerCurrencyCode;
    stopLossPercent?: number;
    reinvestPercent?: number;
    peakResetMT?: boolean;
    results: Array<'WIN' | 'LOSS' | 'TIE'>;
  }): TradeManagerLiveState {
    const initialCapital = Math.max(0, params.initialCapital || 0);
    const totalTrades = Math.max(2, Math.min(100, Math.round(params.totalTrades || 20)));
    const winsNeeded = Math.max(1, Math.min(totalTrades, Math.round(params.winsNeeded || 4)));
    const payoutPercent = Math.max(1, Math.min(200, params.payoutPercent || 92));
    const payout = payoutPercent / 100;
    const currency: TradeManagerCurrencyCode = params.currency || 'USD';
    const currMeta = TRADE_MANAGER_CURRENCIES[currency] || TRADE_MANAGER_CURRENCIES.USD;
    const stopLossPercent = Math.max(0, Math.min(100, params.stopLossPercent ?? 20));
    const reinvestPercent = Math.max(0, Math.min(100, params.reinvestPercent ?? 100));
    const peakResetMT = Boolean(params.peakResetMT);

    const stopLossBalance = Math.max(0, initialCapital - (stopLossPercent / 100) * initialCapital);
    const M = buildMasanielloDPMatrix(totalTrades, winsNeeded, payoutPercent);

    let balance = initialCapital;
    let peakBalance = initialCapital;
    let totalPocketed = 0;
    let cycleLosses = 0; // Algo H
    let cycleWins = 0;   // Algo I
    let eventsWon = 0;
    let eventsLost = 0;
    let isLiquidated = false;

    const steps: TradeManagerSimulationStep[] = [];

    for (let idx = 0; idx < params.results.length; idx++) {
      if (cycleWins >= winsNeeded || cycleLosses >= 1 + totalTrades - winsNeeded) {
        isLiquidated = cycleLosses >= 1 + totalTrades - winsNeeded;
        break;
      }

      const t = cycleLosses + cycleWins;
      const frac = getMasanielloFraction(M, t, cycleWins, totalTrades, winsNeeded, payoutPercent);
      const stake = frac * balance;
      const res = params.results[idx];

      let grossReturn = 0;
      let pocketed = 0;
      let newBalance = balance;

      if (res === 'TIE') {
        steps.push({
          step: idx + 1,
          result: 'TIE',
          stake,
          grossReturn: 0,
          pocketed: 0,
          balanceAfter: balance,
          peakBalanceAfter: peakBalance,
          cycleLossesAfter: cycleLosses,
          cycleWinsAfter: cycleWins,
          runningWinRate: eventsWon + eventsLost > 0 ? eventsWon / (eventsWon + eventsLost) : 0,
        });
        continue;
      }

      if (res === 'WIN') {
        eventsWon += 1;
        grossReturn = stake * payout;
        if (balance + grossReturn <= peakBalance) {
          newBalance = balance + grossReturn;
          pocketed = 0;
        } else {
          const recoveryNeed = Math.max(0, peakBalance - balance);
          const excess = Math.max(0, grossReturn - recoveryNeed);
          pocketed = (excess * (100 - reinvestPercent)) / 100;
          newBalance = balance + recoveryNeed + (excess * reinvestPercent) / 100;
        }
      } else {
        eventsLost += 1;
        grossReturn = -stake;
        pocketed = 0;
        newBalance = Math.max(0, balance - stake);
      }

      totalPocketed += pocketed;
      const newPeak = newBalance > peakBalance ? newBalance : peakBalance;

      // Exact Algo H3 / I3 counter rules
      let nextLosses = cycleLosses;
      let nextWins = cycleWins;

      if (!peakResetMT) {
        if (res === 'WIN' && cycleWins + 1 >= winsNeeded) {
          nextWins = cycleWins + 1;
        } else if (res === 'LOSS') {
          nextLosses = cycleLosses + 1;
        } else {
          nextWins = cycleWins + 1;
        }
      } else {
        if (newBalance >= peakBalance) {
          nextLosses = 0;
          nextWins = 0;
        } else if (res === 'LOSS') {
          nextLosses = cycleLosses + 1;
        } else {
          nextWins = cycleWins + 1;
        }
      }

      balance = newBalance;
      peakBalance = newPeak;
      cycleLosses = nextLosses;
      cycleWins = nextWins;

      const totalEv = eventsWon + eventsLost;
      steps.push({
        step: idx + 1,
        result: res,
        stake,
        grossReturn,
        pocketed,
        balanceAfter: balance,
        peakBalanceAfter: peakBalance,
        cycleLossesAfter: cycleLosses,
        cycleWinsAfter: cycleWins,
        runningWinRate: totalEv > 0 ? eventsWon / totalEv : 0,
      });

      if (cycleLosses >= 1 + totalTrades - winsNeeded && cycleWins < winsNeeded) {
        isLiquidated = true;
      }
    }

    const totalEvents = eventsWon + eventsLost;
    const eventWinRate = totalEvents > 0 ? (eventsWon / totalEvents) * 100 : 0;
    const isSessionGoalAchieved = cycleWins >= winsNeeded;
    const winsRemaining = Math.max(0, winsNeeded - cycleWins);
    const tradesRemaining = Math.max(0, totalTrades - (cycleLosses + cycleWins));

    let nextFraction = 0;
    let nextStake = 0;
    let liveMinCapitalNeeded = 0;

    if (!isSessionGoalAchieved && !isLiquidated && tradesRemaining > 0 && winsRemaining <= tradesRemaining) {
      nextFraction = getMasanielloFraction(
        M,
        cycleLosses + cycleWins,
        cycleWins,
        totalTrades,
        winsNeeded,
        payoutPercent
      );
      nextStake = nextFraction * balance;
      liveMinCapitalNeeded = nextFraction > 0 ? currMeta.minUnit / nextFraction : 0;
    }

    const isBelowMinUnit = !isSessionGoalAchieved && !isLiquidated && nextStake > 0 && nextStake < currMeta.minUnit;
    const isStopLossHit = stopLossPercent > 0 && balance <= stopLossBalance;
    const isLowTradeWarning = isBelowMinUnit || (tradesRemaining > 0 && winsRemaining === tradesRemaining);

    let lowTradeMessage: string | null = null;
    if (isLiquidated) {
      lowTradeMessage = 'Max Loss Limit reached for this session cycle.';
    } else if (!isSessionGoalAchieved && isBelowMinUnit) {
      lowTradeMessage = `Exact plan stake is ${formatTradeMoney(nextStake, currency)}, below ${formatTradeMoney(
        currMeta.minUnit,
        currency
      )} minimum. Min capital required at this step: ${formatTradeMoney(liveMinCapitalNeeded, currency)}.`;
    } else if (!isSessionGoalAchieved && winsRemaining > 0 && winsRemaining === tradesRemaining) {
      lowTradeMessage = `Final survival window: all ${winsRemaining} remaining trade(s) must win.`;
    }

    return {
      currentBalance: balance,
      peakBalance,
      totalPocketed,
      cycleLosses,
      cycleWins,
      eventsWon,
      eventsLost,
      eventWinRate,
      nextStake,
      nextFraction,
      liveMinCapitalNeeded,
      isBelowMinUnit,
      isStopLossHit,
      isLowTradeWarning,
      lowTradeMessage,
      isSessionGoalAchieved,
      isLiquidated,
      tradesRemaining,
      winsRemaining,
      steps,
    };
  }

  /**
   * 1C. Dynamic Programming (DP) Stake Calculator (Exact Sheet Fraction, Unclamped if minStake=0)
   */
  static calculateDPStake({
    totalTrades = 20,
    winsNeeded = 4,
    payoutPercent = 92,
    currentBalance = 100,
    tradesDone = 0,
    winsAchieved = 0,
    minStake = 0,
  }: DPStakeParams): number {
    const M = buildMasanielloDPMatrix(totalTrades, winsNeeded, payoutPercent);
    const frac = getMasanielloFraction(M, tradesDone, winsAchieved, totalTrades, winsNeeded, payoutPercent);
    const raw = frac * currentBalance;
    return minStake > 0 ? Math.max(minStake, Number(raw.toFixed(2))) : Number(raw.toFixed(2));
  }

  /**
   * 2. Pre-Calculated DP Schedule Generator (Trade Manager Sheet Engine)
   */
  static generateScheduleMatrix({
    preset = '20/4',
    capital = 100,
    payoutPercent = 92,
    totalTrades,
    winsNeeded,
    currency = 'USD',
  }: ScheduleMatrixPresetParams): ScheduleMatrixResult {
    const presets: Record<string, { totalTrades: number; winsNeeded: number }> = {
      '6/1': { totalTrades: 6, winsNeeded: 1 },
      '6/2': { totalTrades: 6, winsNeeded: 2 },
      '7/1': { totalTrades: 7, winsNeeded: 1 },
      '7/2': { totalTrades: 7, winsNeeded: 2 },
      '8/1': { totalTrades: 8, winsNeeded: 1 },
      '8/2': { totalTrades: 8, winsNeeded: 2 },
      '9/1': { totalTrades: 9, winsNeeded: 1 },
      '9/2': { totalTrades: 9, winsNeeded: 2 },
      '10/1': { totalTrades: 10, winsNeeded: 1 },
      '10/2': { totalTrades: 10, winsNeeded: 2 },
      '10/3': { totalTrades: 10, winsNeeded: 3 },
      '10/4': { totalTrades: 10, winsNeeded: 4 },
      '11/1': { totalTrades: 11, winsNeeded: 1 },
      '11/2': { totalTrades: 11, winsNeeded: 2 },
      '12/1': { totalTrades: 12, winsNeeded: 1 },
      '12/2': { totalTrades: 12, winsNeeded: 2 },
      '12/3': { totalTrades: 12, winsNeeded: 3 },
      '13/1': { totalTrades: 13, winsNeeded: 1 },
      '13/2': { totalTrades: 13, winsNeeded: 2 },
      '14/1': { totalTrades: 14, winsNeeded: 1 },
      '14/2': { totalTrades: 14, winsNeeded: 2 },
      '15/1': { totalTrades: 15, winsNeeded: 1 },
      '15/2': { totalTrades: 15, winsNeeded: 2 },
      '16/1': { totalTrades: 16, winsNeeded: 1 },
      '16/2': { totalTrades: 16, winsNeeded: 2 },
      '17/1': { totalTrades: 17, winsNeeded: 1 },
      '17/2': { totalTrades: 17, winsNeeded: 2 },
      '18/1': { totalTrades: 18, winsNeeded: 1 },
      '18/2': { totalTrades: 18, winsNeeded: 2 },
      '19/1': { totalTrades: 19, winsNeeded: 1 },
      '19/2': { totalTrades: 19, winsNeeded: 2 },
      '20/1': { totalTrades: 20, winsNeeded: 1 },
      '20/2': { totalTrades: 20, winsNeeded: 2 },
      '20/4': { totalTrades: 20, winsNeeded: 4 },
    };

    const config =
      totalTrades && winsNeeded
        ? { totalTrades, winsNeeded }
        : presets[preset] || presets['20/4'];

    const payout = Math.max(0.1, payoutPercent / 100);
    const currMeta = TRADE_MANAGER_CURRENCIES[currency] || TRADE_MANAGER_CURRENCIES.USD;
    const schedule: ScheduleStepItem[] = [];
    let runningBalance = capital;
    let cumLoss = 0;

    const N = Math.max(2, Math.min(100, config.totalTrades));
    const K = Math.max(1, Math.min(N, config.winsNeeded));
    const M = buildMasanielloDPMatrix(N, K, payoutPercent);
    const maxConsecSteps = N - (K - 1);

    for (let step = 1; step <= maxConsecSteps; step++) {
      const t = step - 1;
      const frac = getMasanielloFraction(M, t, 0, N, K, payoutPercent);
      const stake = Number((frac * runningBalance).toFixed(2));
      const profitIfWon = Number((stake * payout).toFixed(2));
      const minCapAtStep = frac > 0 ? Number((currMeta.minUnit / frac).toFixed(2)) : 0;
      cumLoss += stake;

      schedule.push({
        step,
        stake,
        balanceBefore: Number(runningBalance.toFixed(2)),
        profitIfWon,
        balanceIfWon: Number((runningBalance + profitIfWon).toFixed(2)),
        balanceIfLost: Number(Math.max(0, runningBalance - stake).toFixed(2)),
        minCapitalNeeded: minCapAtStep,
        cumulativeLoss: Number(cumLoss.toFixed(2)),
      });

      runningBalance = Math.max(0, runningBalance - frac * runningBalance);
    }

    const startFrac = getMasanielloFraction(M, 0, 0, N, K, payoutPercent);
    const minCapStart = startFrac > 0 ? Number((currMeta.minUnit / startFrac).toFixed(2)) : Number(cumLoss.toFixed(2));

    return {
      preset,
      config,
      capital,
      payoutPercent,
      schedule,
      capitalRequired: minCapStart,
    };
  }

  /**
   * 5. Parse exact integer, decimal, or floating-point amount from raw DOM text/input
   */
  static parseExactAmount(raw: string | number | null | undefined): number | null {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number') {
      if (!isFinite(raw) || raw < 0.1 || raw > 50000) return null;
      return Number(raw.toFixed(2));
    }

    const str = String(raw).trim();
    if (!str) return null;

    if (str.includes(':') || str.includes('%')) return null;

    const match = str.match(
      /^\$?\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]+)?|[0-9]+(?:\.[0-9]+)?)\s*(?:\$|USD)?$/i
    );
    if (!match) return null;

    const numeric = parseFloat(match[1].replace(/,/g, ''));
    if (isNaN(numeric) || !isFinite(numeric) || numeric < 0.1 || numeric > 50000) return null;

    return Math.round(numeric * 100) / 100;
  }

  /**
   * 6. Reverse-calculate exact stake from Pocket Option Payout & Profit
   */
  static calculateStakeFromPayoutProfit(
    payoutAmount: number | null,
    profitAmount: number | null,
    payoutPercent?: number | null
  ): number | null {
    if (
      payoutAmount !== null &&
      profitAmount !== null &&
      isFinite(payoutAmount) &&
      isFinite(profitAmount) &&
      payoutAmount > profitAmount
    ) {
      const diff = Math.round((payoutAmount - profitAmount) * 100) / 100;
      if (diff >= 0.1 && diff <= 50000) return diff;
    }

    if (
      profitAmount !== null &&
      payoutPercent !== null &&
      payoutPercent !== undefined &&
      isFinite(profitAmount) &&
      isFinite(payoutPercent) &&
      profitAmount > 0 &&
      payoutPercent > 0
    ) {
      const derived = Math.round((profitAmount / (payoutPercent / 100)) * 100) / 100;
      if (derived >= 0.1 && derived <= 50000) return derived;
    }

    return null;
  }

  /**
   * 7. Real-Time DOM Scraper for Pocket Option Amount Input, Payout %, Payout $, and Profit $
   */
  static scrapePocketOptionAmountFromDOM(
    doc: Document = typeof document !== 'undefined' ? document : (null as unknown as Document),
    excludeSelector = '#aladdin-floating-root'
  ): {
    stake: number | null;
    payoutPercent: number | null;
    payoutAmount: number | null;
    profitAmount: number | null;
    source: 'INPUT' | 'PAYOUT_MATH' | 'MOBILE_VALUE' | 'NONE';
  } {
    if (!doc) {
      return { stake: null, payoutPercent: null, payoutAmount: null, profitAmount: null, source: 'NONE' };
    }

    let payoutAmount: number | null = null;
    let profitAmount: number | null = null;
    let payoutPercent: number | null = null;

    try {
      const dealContainers = doc.querySelectorAll(
        '.trading-panel, .deal-form, [class*="deal"], [class*="trading-panel"], [class*="action-panel"]'
      );
      for (const container of Array.from(dealContainers)) {
        if (excludeSelector && container.closest(excludeSelector)) continue;
        const text = (container as HTMLElement).innerText || container.textContent || '';
        if (!text || text.length > 400) continue;

        if (/payout/i.test(text) && /profit/i.test(text)) {
          const mPay = text.match(/Payout[\s:$]*([0-9,]+(?:\.[0-9]{1,2})?)/i);
          const mProf = text.match(/Profit[\s:+$]*([0-9,]+(?:\.[0-9]{1,2})?)/i);
          const mPct = text.match(/\+(\d{2,3})\s*%/);
          if (mPay) payoutAmount = parseFloat(mPay[1].replace(/,/g, ''));
          if (mProf) profitAmount = parseFloat(mProf[1].replace(/,/g, ''));
          if (mPct) payoutPercent = parseInt(mPct[1], 10);
          if (payoutAmount !== null && profitAmount !== null) break;
        }
      }
    } catch {
      // Ignore DOM access errors
    }

    try {
      const allInputs = doc.querySelectorAll('input');
      const candidates: Array<{ val: number; score: number }> = [];
      const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
      const winW = typeof window !== 'undefined' ? window.innerWidth : 400;

      for (const inp of Array.from(allInputs)) {
        if (excludeSelector && inp.closest(excludeSelector)) continue;
        const type = (inp.type || 'text').toLowerCase();
        if (type === 'hidden' || type === 'checkbox' || type === 'radio' || type === 'search') continue;

        const rect = inp.getBoundingClientRect();
        if (rect.width < 12 || rect.height < 12) continue;
        if (rect.right <= 0 || rect.left >= winW || rect.bottom <= 0 || rect.top >= winH) continue;

        const rawVal = (inp.value || '').trim();
        const parsed = this.parseExactAmount(rawVal);
        if (parsed === null) continue;

        const meta = `${inp.id} ${inp.name} ${inp.className} ${inp.getAttribute('data-qa') || ''} ${inp.placeholder || ''}`.toLowerCase();
        if (/time|expir|timer|clock|search|promo|chat|email|pass/i.test(meta)) continue;

        const parentText = (
          (inp.parentElement?.parentElement as HTMLElement | null)?.innerText ||
          (inp.parentElement as HTMLElement | null)?.innerText ||
          ''
        ).toLowerCase();
        if (/time|expir/i.test(parentText) && !/amount|stake/i.test(parentText)) continue;

        let score = 0;
        if (/amount|stake|invest|deal|sum|val|trade-input|d-val/i.test(meta)) score += 60;
        if (/\bamount\b|\bstake\b/i.test(parentText)) score += 90;
        if (inp.closest('[class*="deal"], [class*="amount"], [class*="stake"], [class*="trading-panel"], .deal-form')) {
          score += 45;
        }
        if (rect.top > winH * 0.5) score += 30;
        if (rect.left > winW * 0.35) score += 20;

        const mathStake = this.calculateStakeFromPayoutProfit(payoutAmount, profitAmount, payoutPercent);
        if (mathStake !== null && Math.abs(parsed - mathStake) < 0.02) score += 160;

        candidates.push({ val: parsed, score });
      }

      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score);
        if (candidates[0].score >= 60) {
          const bestVal = candidates[0].val;
          if (payoutPercent === null && profitAmount !== null && bestVal > 0) {
            const derivedPct = Math.round((profitAmount / bestVal) * 100);
            if (derivedPct >= 10 && derivedPct <= 100) payoutPercent = derivedPct;
          }
          return {
            stake: bestVal,
            payoutPercent,
            payoutAmount,
            profitAmount,
            source: 'INPUT',
          };
        }
      }
    } catch {
      // Ignore DOM access errors
    }

    const mathStake = this.calculateStakeFromPayoutProfit(payoutAmount, profitAmount, payoutPercent);
    if (mathStake !== null) {
      if (payoutPercent === null && profitAmount !== null && mathStake > 0) {
        const derivedPct = Math.round((profitAmount / mathStake) * 100);
        if (derivedPct >= 10 && derivedPct <= 100) payoutPercent = derivedPct;
      }
      return {
        stake: mathStake,
        payoutPercent,
        payoutAmount,
        profitAmount,
        source: 'PAYOUT_MATH',
      };
    }

    try {
      const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
      const winW = typeof window !== 'undefined' ? window.innerWidth : 400;
      const nodes = doc.querySelectorAll(
        '.deal-form [class*="val"], .trading-panel [class*="val"], [class*="amount"] span, [class*="amount"] div'
      );
      for (const el of Array.from(nodes)) {
        if (excludeSelector && el.closest(excludeSelector)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) continue;
        if (rect.top < winH * 0.5 || rect.left < winW * 0.35) continue;
        const parsed = this.parseExactAmount((el as HTMLElement).innerText || el.textContent);
        if (parsed !== null) {
          return {
            stake: parsed,
            payoutPercent,
            payoutAmount,
            profitAmount,
            source: 'MOBILE_VALUE',
          };
        }
      }
    } catch {
      // Ignore
    }

    return { stake: null, payoutPercent, payoutAmount, profitAmount, source: 'NONE' };
  }
}
