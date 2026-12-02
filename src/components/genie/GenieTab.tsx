import React, { useState, useMemo } from 'react';
import { Download, Zap, ShieldCheck, ArrowUpRight, Copy, Check } from 'lucide-react';

const POCKET_OPTION_AFFILIATE_URL = 'https://pocket-friends.co/r/mphdnyllo5';
const LEMUR_PACKAGE_ID = 'com.lemurbrowser.exts';
const LEMUR_PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${LEMUR_PACKAGE_ID}`;
const AUTO_LOADER_URL =
  'https://raw.githubusercontent.com/thevivankhan/AladdinSniper/main/public/aladdin-genie-loader.user.js';

function buildLemurIntentUrl(targetUrl: string, fallbackUrl: string): string {
  const withoutProtocol = targetUrl.replace(/^https?:\/\//i, '');
  return `intent://${withoutProtocol}#Intent;scheme=https;package=${LEMUR_PACKAGE_ID};S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`;
}

export const GenieTab: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<'loader' | 'direct' | 'affiliate' | null>(null);

  const { lemurLaunchHref, launchTarget } = useMemo(() => {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const android = /android/i.test(ua);
    const lemur = /lemur/i.test(ua);
    const intentUrl = buildLemurIntentUrl(POCKET_OPTION_AFFILIATE_URL, LEMUR_PLAY_STORE_URL);

    return {
      lemurLaunchHref: android && !lemur ? intentUrl : POCKET_OPTION_AFFILIATE_URL,
      launchTarget: android && !lemur ? undefined : '_blank',
    };
  }, []);

  const handleCopy = (key: 'loader' | 'direct' | 'affiliate', value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  return (
    <div className="w-full max-w-3xl mx-auto py-3 px-2 sm:px-4 space-y-4 text-slate-100 select-none">
      {/* 1. MINIMAL ALADDIN GENIE LAUNCH CARD */}
      <div className="relative overflow-hidden bg-[#0b111e] border border-cyan-500/25 rounded-2xl p-5 sm:p-6 shadow-[0_12px_40px_-16px_rgba(6,182,212,0.22)]">
        <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-900/90 border border-cyan-500/25 flex items-center justify-center shrink-0 p-2 shadow-inner">
              <img
                src="/aladdin-blue-genie-icon.png"
                alt="Aladdin Genie"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Aladdin Genie
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  Live HUD
                </span>
              </div>
              <p className="text-xs text-slate-400">
                1-click gateway to Pocket Option with auto-overlay
              </p>
            </div>
          </div>

          <a
            href={lemurLaunchHref}
            target={launchTarget}
            rel={launchTarget ? 'noopener noreferrer' : undefined}
            className="group relative inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 hover:from-cyan-300 hover:to-teal-200 text-slate-950 font-bold text-sm tracking-tight shadow-[0_4px_20px_-4px_rgba(34,211,238,0.45)] transition-all active:scale-[0.98] shrink-0"
          >
            <span>Launch Aladdin Genie</span>
            <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>

        <div className="relative mt-4 pt-3 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>Opens Pocket Option directly with your active Genie overlay</span>
          <div className="flex items-center gap-4">
            <a
              href={POCKET_OPTION_AFFILIATE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-cyan-300 transition-colors inline-flex items-center gap-1"
            >
              <span>Open in Tab</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => handleCopy('affiliate', POCKET_OPTION_AFFILIATE_URL)}
              className="hover:text-emerald-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'affiliate' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. AUTO-UPDATE BRIDGE & EXTENSION PACKAGE */}
      <div className="bg-[#0b0f19] border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Auto-Update Bridge &amp; Extension Package
            <span className="text-[11px] font-extrabold text-sky-400 bg-sky-500/15 border border-sky-500/35 px-1.5 py-0.5 rounded">
              Version 1.0.0.024
            </span>
          </span>
          <div className="flex items-center gap-4 text-xs font-medium">
            <a
              href="/aladdin-sniper-extension.zip"
              download
              className="text-sky-400 hover:underline flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download Extension ZIP Version 1.0.0.024
            </a>
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-slate-200 hover:underline"
            >
              Privacy Policy
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/aladdin-pocket-bridge.user.js"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            1-Tap Install Direct Script
          </a>
          <button
            type="button"
            onClick={() => handleCopy('direct', `${window.location.origin}/aladdin-pocket-bridge.user.js`)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs rounded-lg cursor-pointer transition-colors"
          >
            {copiedKey === 'direct' ? 'Direct URL Copied ✓' : 'Copy Direct Script URL'}
          </button>
          <a
            href={AUTO_LOADER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg inline-flex items-center gap-1.5 transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            1-Tap Install Auto-Loader (GitHub)
          </a>
          <button
            type="button"
            onClick={() => handleCopy('loader', AUTO_LOADER_URL)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs rounded-lg cursor-pointer transition-colors"
          >
            {copiedKey === 'loader' ? 'Auto-Loader URL Copied ✓' : 'Copy Auto-Loader URL'}
          </button>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 font-mono text-xs">
          <span className="text-sky-300 truncate">{AUTO_LOADER_URL}</span>
          <span className="text-[11px] text-emerald-400 font-semibold shrink-0">GitHub Auto-Loader</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/70 text-xs">
          <p className="text-slate-400 leading-relaxed">
            Use <strong className="text-emerald-400">1-Tap Install Auto-Loader (GitHub)</strong> once for automatic updates on refresh, or download <code className="text-slate-300">aladdin-sniper-extension.zip</code>.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <a href="https://www.aladdin.org.in" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">www.Aladdin.Org.in</a>
            <span className="text-slate-600">·</span>
            <a href="https://www.aladdinai.org" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">www.AladdinAI.org</a>
            <span className="text-slate-600">·</span>
            <a href="https://www.aladdinai.trade" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">www.AladdinAI.trade</a>
          </div>
        </div>
      </div>
    </div>
  );
};
