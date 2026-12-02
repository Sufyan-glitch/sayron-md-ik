import React, { useState, useEffect } from 'react';
import {
  Server,
  ChevronDown,
  Globe,
  Zap,
  Lock,
  Copy,
  Check,
  X,
  Search,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  UserPlus,
  QrCode,
  Power,
  Pause,
  Play,
  ChevronsRight,
  Users,
  Code2,
  Info,
  MapPin,
  Monitor,
} from 'lucide-react';
import type {
  NavSectionId,
  SessionSummary,
  ServerNodeSummary,
  PlatformSlotLimits,
  WhatsAppConnectionState,
} from '../../types.ts';
import {
  COUNTRIES,
  BROWSER_OPTIONS,
  CountryOption,
  platformApi,
  getOrCreateClientId,
  getOrCreateOwnerToken,
  formatDuration,
} from './shared.ts';
import { NeonCrownLogo } from './PlatformShell.tsx';

interface HomeSectionProps {
  activeBotsCount: number;
  totalUsersCount: number;
  sessions: SessionSummary[];
  servers: ServerNodeSummary[];
  slotLimits?: PlatformSlotLimits;
  channelInviteCode?: string;
  whatsapp?: WhatsAppConnectionState;
  onStateRefresh?: () => void;
  onNavigate: (section: NavSectionId) => void;
  onSelectBot?: (sessionId: string) => void;
}

const BrowserBrandIcon: React.FC<{ id: (typeof BROWSER_OPTIONS)[number]['id']; active: boolean }> = ({
  id,
  active,
}) => {
  if (id === 'desktop') {
    return (
      <Monitor className={`w-4 h-4 ${active ? 'text-[#ff4d6d]' : 'text-[#ef1d34]'}`} />
    );
  }
  if (id === 'safari') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1.2" />
        <polygon points="14.8,9.2 13.1,13.1 9.2,14.8 10.9,10.9" fill="#ffffff" />
        <polygon points="14.8,9.2 13.1,13.1 10.9,10.9" fill="#ef4444" />
      </svg>
    );
  }
  if (id === 'chrome_mac') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" fill="#22c55e" />
        <path d="M12 2.5A9.5 9.5 0 0 1 20.4 7.5H12Z" fill="#ef4444" />
        <path d="M20.4 7.5A9.5 9.5 0 0 1 12 21.5L15.8 14.5Z" fill="#eab308" />
        <circle cx="12" cy="12" r="4" fill="#ffffff" />
        <circle cx="12" cy="12" r="2.7" fill="#3b82f6" />
      </svg>
    );
  }
  if (id === 'firefox') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9.2" fill="#f97316" />
        <circle cx="13" cy="12.5" r="5" fill="#6366f1" />
        <path d="M5 9c2-4 7-6 11-4-3 1-5 3-5 6 0 2 1.5 4 4 4.5-4 2.5-9.5-.5-10-6.5Z" fill="#fb923c" />
      </svg>
    );
  }
  if (id === 'edge') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="9.2" fill="#0284c7" />
        <path d="M5.5 14.5c1.2 4 6 5.5 10.2 3.6-2.8.5-5.2-1-5.2-3.4 0-2 1.8-3.6 4.4-3.6 1.8 0 3.3.8 4.1 2-.5-5-4.7-8.1-9.3-7.4-3.4.5-5.2 4.3-4.2 8.8Z" fill="#38bdf8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="#ef1d34" strokeWidth="4" />
    </svg>
  );
};

export const HomeSection: React.FC<HomeSectionProps> = ({
  sessions,
  servers,
  whatsapp,
  onStateRefresh,
  onNavigate,
  onSelectBot,
}) => {
  const [selectedServerId, setSelectedServerId] = useState<string>(servers[0]?.id || 'srv-1');
  const [serverDropdownOpen, setServerDropdownOpen] = useState(false);

  const [phoneInput, setPhoneInput] = useState('');
  const [countryModalOpen, setCountryModalOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  const [selectedBrowserId, setSelectedBrowserId] =
    useState<(typeof BROWSER_OPTIONS)[number]['id']>('safari');
  const [pairMode, setPairMode] = useState<'code' | 'qr'>('code');

  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [countdownSec, setCountdownSec] = useState<number>(60);
  const [busyBotId, setBusyBotId] = useState<string | null>(null);

  useEffect(() => {
    if (servers.length > 0 && !servers.some((s) => s.id === selectedServerId)) {
      setSelectedServerId(servers[0].id);
    }
  }, [servers, selectedServerId]);

  useEffect(() => {
    if (whatsapp?.status === 'pairing_code_ready' || whatsapp?.status === 'qr_ready') {
      setCountdownSec(60);
      const t = setInterval(() => {
        setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearInterval(t);
    }
  }, [whatsapp?.status, whatsapp?.pairingCode, whatsapp?.qrDataUrl]);

  const activeServer =
    servers.find((s) => s.id === selectedServerId) ||
    servers[0] || {
      id: 'srv-1',
      index: 1,
      name: 'Server 01 • PK-Turbo (Islamabad)',
      region: 'Islamabad, PK',
      status: 'online' as const,
      activeSessionsCount: 0,
      pausedSessionsCount: 0,
      totalMessagesHandled: 0,
      loadPercent: 5,
      pingMs: 18,
      maxCapacity: 25,
    };

  const activeBrowser =
    BROWSER_OPTIONS.find((b) => b.id === selectedBrowserId) || BROWSER_OPTIONS[1];

  const handleBrowserClick = (id: (typeof BROWSER_OPTIONS)[number]['id']) => {
    setSelectedBrowserId(id);
    setLocalError(null);
    if (id === 'desktop') {
      setPairMode('qr');
    } else {
      setPairMode('code');
    }
  };

  const handleGenerate = async (overrideMode?: 'code' | 'qr') => {
    const modeToUse = overrideMode || pairMode;
    setLocalError(null);

    let fullPhone = '';
    if (modeToUse === 'code') {
      const cleaned = phoneInput.replace(/[^0-9]/g, '').replace(/^0+/, '');
      if (!cleaned || cleaned.length < 7) {
        setLocalError('Enter your WhatsApp number with country code (e.g. 923170846904).');
        return;
      }
      fullPhone = cleaned;
    }

    setPairMode(modeToUse);
    if (modeToUse === 'qr') setSelectedBrowserId('desktop');

    setSubmitting(true);
    try {
      const clientId = getOrCreateClientId();
      const ownerToken = getOrCreateOwnerToken();
      const res = await platformApi('/api/whatsapp/connect', {
        method: 'POST',
        body: JSON.stringify({
          mode: modeToUse,
          phoneNumber: modeToUse === 'code' ? fullPhone : undefined,
          clientId,
          ownerToken,
          serverId: selectedServerId,
          browserId: modeToUse === 'qr' ? 'desktop' : selectedBrowserId,
        }),
      });
      if (!res.ok || res.data?.error) {
        setLocalError(res.data?.error || 'Failed to request pairing handshake.');
      } else if (res.data?.whatsapp?.errorMessage) {
        setLocalError(res.data.whatsapp.errorMessage);
      }
      onStateRefresh?.();
    } catch (err: any) {
      setLocalError(err?.message || 'Network failure connecting to server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBotAction = async (
    sessionId: string,
    action: 'restart' | 'pause' | 'resume' | 'disconnect'
  ) => {
    setBusyBotId(sessionId);
    try {
      const clientId = getOrCreateClientId();
      const ownerToken = getOrCreateOwnerToken();
      if (action === 'restart') {
        await platformApi(`/api/platform/bots/${encodeURIComponent(sessionId)}/restart`, {
          method: 'POST',
          body: JSON.stringify({ clientId, ownerToken }),
        });
      } else if (action === 'disconnect') {
        await platformApi(`/api/platform/bots/${encodeURIComponent(sessionId)}/disconnect`, {
          method: 'POST',
          body: JSON.stringify({ clientId, ownerToken }),
        });
      } else {
        await platformApi(`/api/whatsapp/sessions/${encodeURIComponent(sessionId)}/${action}`, {
          method: 'POST',
          body: JSON.stringify({ clientId, ownerToken }),
        });
      }
      onStateRefresh?.();
    } finally {
      setBusyBotId(null);
    }
  };

  const handleCopyCode = () => {
    if (!whatsapp?.pairingCode) return;
    navigator.clipboard?.writeText(whatsapp.pairingCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const filteredCountries = COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.code.includes(countrySearch.replace(/[^0-9]/g, ''))
  );

  const displayError = localError || whatsapp?.errorMessage;
  const cleanedDigits = phoneInput.replace(/[^0-9]/g, '');
  const step1Complete = Boolean(activeServer?.id);
  const step2Active = cleanedDigits.length >= 7 || pairMode === 'qr';
  const step3Active =
    submitting ||
    whatsapp?.status === 'pairing_code_ready' ||
    whatsapp?.status === 'qr_ready' ||
    whatsapp?.status === 'connected';

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* =====================================================================
          1. HERO BANNER WITH HOODED MASKED BOY & CYBER CRIMSON EFFECTS
         ===================================================================== */}
      <section className="relative overflow-hidden border border-[#ef1d34]/75 bg-[#060105] cyber-panel-beam clip-cyber-card animate-panel-enter min-h-[205px] sm:min-h-[235px] flex items-center px-4 py-5 sm:px-7 sm:py-6 shadow-[0_14px_38px_rgba(0,0,0,0.78),0_0_26px_rgba(239,29,52,0.28)]">
        {/* Background Character Artwork (Masked Hooded Boy on Right) */}
        <img
          src="/sayron_hero_boy.jpg"
          alt="SAYRON MD Masked Guardian"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[82%_center] sm:object-right scale-[1.03] pointer-events-none select-none"
        />

        {/* Measured Contrast Scrim keeping left typography crisp & right boy bright */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(6, 1, 5, 0.96) 0%, rgba(11, 2, 8, 0.88) 44%, rgba(16, 3, 10, 0.32) 68%, rgba(6, 1, 5, 0.08) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#060105]/85 to-transparent"
        />

        {/* Moving Light Sweep Reflection */}
        <div className="cyber-sheen-layer" aria-hidden="true" />

        {/* Left Hero Typography Lockup (Leaves Right Side Open for the Boy) */}
        <div className="relative z-10 w-[62%] sm:w-[56%] flex flex-col items-center text-center space-y-2">
          <p className="text-[10px] sm:text-[11px] font-bold tracking-[0.2em] uppercase text-[#e6dce9] flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap">
            <span>SECURE</span>
            <span className="text-[#ef1d34]">•</span>
            <span>FAST</span>
            <span className="text-[#ef1d34]">•</span>
            <span>RELIABLE</span>
          </p>

          <NeonCrownLogo className="w-11 h-7 sm:w-12 sm:h-8 shrink-0" />

          <div className="space-y-1">
            <h1 className="font-['Orbitron'] italic font-black text-2xl sm:text-4xl tracking-wider leading-none text-white drop-shadow-[0_2px_14px_rgba(255,255,255,0.22)]">
              SAYRON
            </h1>

            <div className="flex items-center justify-center gap-2 sm:gap-3">
              <span className="w-6 sm:w-10 h-[2px] bg-gradient-to-r from-transparent to-[#ef1d34]" />
              <span className="font-['Orbitron'] italic font-black text-xl sm:text-3xl tracking-widest leading-none text-crimson-neon">
                MD
              </span>
              <span className="w-6 sm:w-10 h-[2px] bg-gradient-to-l from-transparent to-[#ef1d34]" />
            </div>
          </div>

          <div className="pt-0.5 leading-tight">
            <p className="text-[10px] sm:text-xs font-bold tracking-[0.14em] uppercase text-white">
              CONNECT YOUR WHATSAPP
            </p>
            <p className="font-['Orbitron'] text-[11px] sm:text-sm font-black tracking-[0.15em] uppercase text-[#ef1d34]">
              GET PAIRING CODE
            </p>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. 3-STEP ANIMATED PROGRESS BAR: 01 Server —— 02 Number —— 03 Code
         ===================================================================== */}
      <div
        className="animate-panel-enter grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2"
        style={{ animationDelay: '40ms' }}
      >
        {/* Step 01: Server */}
        <div
          className={`cyber-panel clip-cyber-tile px-2.5 sm:px-3.5 py-2.5 flex items-center justify-center gap-2 transition ${
            step1Complete
              ? 'border-[#ef1d34] shadow-[0_0_16px_rgba(239,29,52,0.28)]'
              : 'opacity-75'
          }`}
        >
          <Server className="w-4 h-4 sm:w-5 sm:h-5 text-[#ef1d34] shrink-0" />
          <div className="leading-tight text-left min-w-0">
            <p className="font-['Orbitron'] text-xs sm:text-sm font-black text-[#160912] dark:text-white tabular-nums">
              01
            </p>
            <p className="text-[11px] font-semibold text-[#5c4654] dark:text-[#d4c8de] truncate">
              Server
            </p>
          </div>
        </div>

        {/* Connector 1 -> 2 */}
        <div className="relative w-3 sm:w-8 h-[2px] bg-[#ef1d34]/25 overflow-hidden rounded-full">
          <div
            className={`h-full transition-all duration-300 ${
              step2Active
                ? 'w-full bg-gradient-to-r from-[#ef1d34] to-[#ff5874] shadow-[0_0_8px_#ef1d34]'
                : 'w-1/2 bg-[#ef1d34]/70'
            }`}
          />
          {step1Complete && (
            <div className="animate-progress-energy absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
          )}
        </div>

        {/* Step 02: Number */}
        <div
          className={`cyber-panel clip-cyber-tile px-2.5 sm:px-3.5 py-2.5 flex items-center justify-center gap-2 transition ${
            step2Active
              ? 'border-[#ef1d34] shadow-[0_0_18px_rgba(239,29,52,0.34)]'
              : 'opacity-80'
          }`}
        >
          <Users
            className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${
              step2Active ? 'text-[#ef1d34]' : 'text-[#9d8ea8]'
            }`}
          />
          <div className="leading-tight text-left min-w-0">
            <p className="font-['Orbitron'] text-xs sm:text-sm font-black text-[#160912] dark:text-white tabular-nums">
              02
            </p>
            <p className="text-[11px] font-semibold text-[#5c4654] dark:text-[#d4c8de] truncate">
              Number
            </p>
          </div>
        </div>

        {/* Connector 2 -> 3 */}
        <div className="relative w-3 sm:w-8 h-[2px] bg-[#ef1d34]/25 overflow-hidden rounded-full">
          <div
            className={`h-full transition-all duration-300 ${
              step3Active
                ? 'w-full bg-gradient-to-r from-[#ef1d34] to-[#ff5874] shadow-[0_0_8px_#ef1d34]'
                : step2Active
                ? 'w-1/2 bg-[#ef1d34]/65'
                : 'w-0'
            }`}
          />
          {step2Active && (
            <div className="animate-progress-energy absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
          )}
        </div>

        {/* Step 03: Code */}
        <div
          className={`cyber-panel clip-cyber-tile px-2.5 sm:px-3.5 py-2.5 flex items-center justify-center gap-2 transition ${
            step3Active
              ? 'border-[#ef1d34] shadow-[0_0_20px_rgba(239,29,52,0.42)]'
              : 'opacity-75'
          }`}
        >
          <Code2
            className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${
              step3Active ? 'text-[#ef1d34]' : 'text-[#9d8ea8]'
            }`}
          />
          <div className="leading-tight text-left min-w-0">
            <p className="font-['Orbitron'] text-xs sm:text-sm font-black text-[#160912] dark:text-white tabular-nums">
              03
            </p>
            <p className="text-[11px] font-semibold text-[#5c4654] dark:text-[#d4c8de] truncate">
              Code
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. SERVER SELECTION CARD + ANIMATED DROPDOWN LIST
         ===================================================================== */}
      <div className="animate-panel-enter space-y-2" style={{ animationDelay: '80ms' }}>
        <button
          type="button"
          onClick={() => setServerDropdownOpen((prev) => !prev)}
          aria-expanded={serverDropdownOpen}
          className="w-full text-left cyber-panel cyber-panel-beam clip-cyber-card p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:border-[#ef1d34] transition"
        >
          <div className="cyber-sheen-layer" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-3 text-[#ef1d34] font-black text-xs tracking-tighter pointer-events-none select-none z-10"
          >
            \\
          </span>

          <div className="relative z-10 flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 clip-cyber-tile border border-[#ef1d34]/60 bg-[#fff0f3] dark:bg-[#19050e] flex items-center justify-center shadow-[0_0_16px_rgba(239,29,52,0.22)] shrink-0">
              <Server className="w-5 h-5 text-[#ef1d34]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-extrabold text-[#160912] dark:text-white truncate">
                {activeServer.name}
              </p>
              <p className="text-xs text-[#5c4654] dark:text-[#cbbdd4] flex items-center gap-1.5 mt-0.5 truncate tabular-nums">
                <MapPin className="w-3 h-3 text-[#ef1d34] shrink-0" />
                <span>{activeServer.region}</span>
                <span>·</span>
                <span>{activeServer.pingMs}ms</span>
              </p>
              <p className="text-[11px] italic text-[#5c4654] dark:text-[#b5abc0] flex items-center gap-1 mt-0.5">
                <span>Tap to choose</span>
                <ChevronsRight className="w-3.5 h-3.5 text-[#ef1d34]" />
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 ${
                activeServer.status === 'online'
                  ? 'border-emerald-500/50 bg-emerald-500/15 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shadow-[0_0_14px_rgba(52,211,153,0.22)]'
                  : 'border-amber-500/50 bg-amber-500/15 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  activeServer.status === 'online'
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : 'bg-amber-400'
                }`}
              />
              <span>{activeServer.status === 'online' ? 'Online' : 'Busy'}</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#ef1d34] transition-transform duration-200 ${
                serverDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {/* Smooth Server Dropdown Panel */}
        {serverDropdownOpen && (
          <div className="cyber-panel clip-cyber-card p-2.5 space-y-1.5 animate-panel-enter">
            {servers.map((srv) => {
              const selected = srv.id === selectedServerId;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => {
                    setSelectedServerId(srv.id);
                    setServerDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                    selected
                      ? 'border-[#ef1d34] bg-[#ef1d34]/15 text-[#160912] dark:text-white shadow-[0_0_14px_rgba(239,29,52,0.22)]'
                      : 'border-[#ef1d34]/20 bg-[#fff6f8] dark:bg-[#12040a] text-[#3a1d2a] dark:text-[#d4c8de] hover:border-[#ef1d34]/60'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold truncate">{srv.name}</p>
                    <p className="text-[11px] text-[#5c4654] dark:text-[#9d92a8] tabular-nums mt-0.5">
                      {srv.region} · {srv.pingMs}ms · {srv.activeSessionsCount}/
                      {srv.maxCapacity || 25} slots
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold capitalize shrink-0 ${
                      srv.status === 'online'
                        ? 'text-emerald-600 dark:text-emerald-300'
                        : 'text-amber-600 dark:text-amber-300'
                    }`}
                  >
                    {srv.status}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================================================
          4. WHATSAPP NUMBER INPUT PANEL
         ===================================================================== */}
      <div
        className="cyber-panel cyber-panel-beam clip-cyber-card animate-panel-enter p-4 sm:p-5 space-y-3.5"
        style={{ animationDelay: '120ms' }}
      >
        <div className="cyber-sheen-layer" aria-hidden="true" />
        <span
          aria-hidden="true"
          className="absolute top-1.5 right-3 text-[#ef1d34] font-black text-xs tracking-tighter pointer-events-none select-none z-10"
        >
          \\
        </span>

        {/* Animated Glowing WhatsApp Icon + Title */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-[#25D366] flex items-center justify-center animate-whatsapp-glow shrink-0">
            <svg viewBox="0 0 24 24" className="w-6 h-6 fill-white" aria-hidden="true">
              <path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.3A10 10 0 1 0 12 2zm5.6 14.2c-.2.6-1.4 1.2-2 1.3-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.8-.7-3.1-1.3-5.1-4.5-5.3-4.7-.1-.2-1.3-1.7-1.3-3.2s.8-2.3 1.1-2.6c.3-.3.6-.4.8-.4h.6c.2 0 .5-.1.7.5.2.6.9 2.1.9 2.3.1.2.1.3 0 .5-.1.2-.1.3-.3.5-.1.2-.3.4-.4.5-.2.2-.3.3-.1.6.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.3.1.5.1.7-.1.2-.2.8-1 1-1.3.2-.3.4-.3.7-.2.3.1 2 .9 2.3 1.1.3.2.6.2.7.4.1.2.1.9-.1 1.5z" />
            </svg>
          </div>
          <div className="min-w-0">
            <h2 className="font-['Orbitron'] text-sm sm:text-base font-extrabold tracking-wide text-[#160912] dark:text-white uppercase">
              WHATSAPP NUMBER
            </h2>
            <p className="text-xs text-[#5c4654] dark:text-[#cfc4d8]">
              Include your country code, no + or 00
            </p>
          </div>
        </div>

        {/* Metallic Input Row */}
        <div className="relative z-10 flex items-center rounded-xl border border-[#ef1d34]/50 bg-[#fff9fb] dark:bg-[#060205] focus-within:border-[#ef1d34] focus-within:shadow-[0_0_18px_rgba(239,29,52,0.25)] transition">
          <input
            type="tel"
            inputMode="numeric"
            value={phoneInput}
            onChange={(e) => {
              setPhoneInput(e.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder="923001234567"
            aria-label="WhatsApp Number with country code"
            className="w-full h-12 pl-4 pr-20 bg-transparent text-[#160912] dark:text-white font-mono text-base sm:text-lg tracking-wider placeholder-[#a899b0] dark:placeholder-[#5e5268] focus:outline-none"
          />
          {phoneInput && (
            <button
              type="button"
              onClick={() => setPhoneInput('')}
              aria-label="Clear number"
              className="w-9 h-9 flex items-center justify-center text-[#7a6475] dark:text-[#9d92a8] hover:text-[#ef1d34] dark:hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCountryModalOpen(true)}
            aria-label="Select country code"
            title="Select Country Code"
            className="w-11 h-10 mr-1 rounded-lg flex items-center justify-center text-[#ef1d34] hover:bg-[#ef1d34]/15 transition"
          >
            <UserPlus className="w-5 h-5" />
          </button>
        </div>

        {/* Inline Validation / Pairing Error Alert */}
        {displayError && (
          <div className="relative z-10 rounded-xl border border-[#ef1d34]/65 bg-[#fff0f2] dark:bg-[#2a0710]/90 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#9b1124] dark:text-[#ffb4bd]">
            <AlertCircle className="w-4 h-4 text-[#ef1d34] shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}
      </div>

      {/* =====================================================================
          5. LINKED BROWSER — COMPACT BALANCED TILE STRIP
             (col-span-2 Linked Browser + 6 Browser Tiles = symmetrical 4-col mobile / 8-col desktop)
         ===================================================================== */}
      <div
        className="animate-panel-enter grid grid-cols-4 sm:grid-cols-8 gap-2"
        style={{ animationDelay: '160ms' }}
      >
        {/* Status Indicator Tile: Linked Browser */}
        <div className="col-span-2 cyber-panel clip-cyber-tile px-3 py-2.5 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg border border-[#ef1d34]/50 bg-[#fff0f3] dark:bg-[#19050e] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-[#ef1d34]" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-extrabold text-[#160912] dark:text-white truncate">
              Linked Browser
            </p>
            <p className="text-[10px] text-[#ef1d34] font-semibold truncate">
              {activeBrowser.name} · {activeBrowser.os}
            </p>
          </div>
        </div>

        {/* All 6 Functional Browser Tiles */}
        {BROWSER_OPTIONS.map((br) => {
          const selected = selectedBrowserId === br.id;
          return (
            <button
              key={br.id}
              type="button"
              onClick={() => handleBrowserClick(br.id)}
              aria-pressed={selected}
              className={`col-span-1 clip-cyber-tile min-h-[54px] px-1.5 py-2 border flex flex-col items-center justify-center text-center gap-1 transition active:scale-95 ${
                selected
                  ? 'border-[#ef1d34] bg-[#ef1d34]/18 dark:bg-[#2a0612] text-[#160912] dark:text-white shadow-[0_0_16px_rgba(239,29,52,0.35)]'
                  : 'border-[#ef1d34]/30 bg-[#fff9fb] dark:bg-[#0d0409]/92 text-[#3a1d2a] dark:text-[#d4c8de] hover:border-[#ef1d34]/75'
              }`}
            >
              <BrowserBrandIcon id={br.id} active={selected} />
              <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                {br.name}
              </span>
              <span className="text-[9px] text-[#6d5564] dark:text-[#9d92a8] leading-none whitespace-nowrap truncate max-w-full">
                {br.os}
              </span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          6. MASSIVE NEON-RED GENERATE PAIRING CODE BUTTON
         ===================================================================== */}
      <div className="animate-panel-enter space-y-2.5" style={{ animationDelay: '200ms' }}>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleGenerate()}
          className="w-full h-[56px] clip-cyber-btn sayron-btn-primary text-white font-['Orbitron'] italic font-extrabold text-sm sm:text-base tracking-wider uppercase flex items-center justify-between px-6 disabled:opacity-65 cursor-pointer"
        >
          {submitting ? (
            <RefreshCw className="w-5 h-5 shrink-0 text-white animate-spin" />
          ) : (
            <Zap className="w-5 h-5 shrink-0 text-white fill-white/80 animate-pulse" />
          )}
          <span className="truncate px-2">
            {submitting
              ? 'GENERATING CODE...'
              : pairMode === 'qr'
              ? 'GENERATE QR CODE'
              : 'GENERATE PAIRING CODE'}
          </span>
          <ChevronsRight className="w-5 h-5 shrink-0 text-white" />
        </button>

        {/* Quick QR Trigger Divider */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex-1 h-px bg-[#ef1d34]/35" />
          <button
            type="button"
            onClick={() => void handleGenerate('qr')}
            disabled={submitting}
            className="text-[11px] font-mono tracking-[0.14em] uppercase text-[#5c4654] dark:text-[#cfc4d8] hover:text-[#ef1d34] dark:hover:text-[#ff5888] transition inline-flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5 text-[#ef1d34]" />
            <span>OR LINK BY SCANNING QR CODE</span>
          </button>
          <div className="flex-1 h-px bg-[#ef1d34]/35" />
        </div>
      </div>

      {/* =====================================================================
          7. PAIRING CODE DISPLAY PANEL
         ===================================================================== */}
      <div
        className="cyber-panel cyber-panel-beam clip-cyber-card animate-panel-enter p-4"
        style={{ animationDelay: '240ms' }}
      >
        <div className="cyber-sheen-layer" aria-hidden="true" />

        {submitting ? (
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 clip-cyber-tile border border-[#ef1d34]/60 bg-[#fff0f3] dark:bg-[#1a050d] flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4 text-[#ef1d34] animate-spin" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#160912] dark:text-white">
                  Requesting live WhatsApp handshake...
                </p>
                <p className="text-[11px] text-[#5c4654] dark:text-[#b5abc0]">
                  Connecting to {activeServer.name}
                </p>
              </div>
            </div>
          </div>
        ) : whatsapp?.status === 'pairing_code_ready' && whatsapp.pairingCode ? (
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 clip-cyber-tile border border-[#ef1d34]/70 bg-[#fff0f3] dark:bg-[#1a050d] flex items-center justify-center shadow-[0_0_14px_rgba(239,29,52,0.3)] shrink-0">
                <Lock className="w-4 h-4 text-[#ef1d34]" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#ef1d34] dark:text-[#ff859d] font-medium tabular-nums">
                  Enter in WhatsApp → Linked Devices ({countdownSec}s)
                </p>
                <p className="font-['Orbitron'] text-xl sm:text-2xl font-black tracking-[0.22em] text-metallic-silver select-all">
                  {whatsapp.pairingCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Copy pairing code"
              title="Copy Pairing Code"
              className={`h-10 px-3 clip-cyber-tile border flex items-center justify-center gap-1.5 text-xs font-bold shrink-0 transition ${
                copiedCode
                  ? 'border-emerald-500/70 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                  : 'border-[#ef1d34]/55 bg-[#fff0f3] dark:bg-[#18050d] hover:bg-[#ef1d34]/25 text-[#160912] dark:text-white'
              }`}
            >
              {copiedCode ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#ef1d34]" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>
          </div>
        ) : whatsapp?.status === 'qr_ready' && whatsapp.qrDataUrl ? (
          <div className="relative z-10 text-center space-y-2.5 py-2">
            <img
              src={whatsapp.qrDataUrl}
              alt="WhatsApp Link QR Code"
              className="w-48 h-48 mx-auto rounded-xl bg-white p-2 border-2 border-[#ef1d34] shadow-[0_0_24px_rgba(239,29,52,0.3)]"
            />
            <p className="text-xs text-[#ef1d34] dark:text-[#ff859d] font-medium tabular-nums">
              Scan in WhatsApp → Linked Devices · Expires in {countdownSec}s
            </p>
          </div>
        ) : whatsapp?.status === 'connected' ? (
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 clip-cyber-tile border border-emerald-500/60 bg-emerald-500/15 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 truncate">
                  Connected: {whatsapp.connectedName || whatsapp.connectedPhone}
                </p>
                <p className="text-xs text-[#5c4654] dark:text-[#b5abc0] truncate">
                  Active on {whatsapp.serverName || activeServer.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my_bots')}
              className="px-3.5 h-9 clip-cyber-tile border border-emerald-500/45 bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-200 shrink-0"
            >
              Manage
            </button>
          </div>
        ) : (
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 clip-cyber-tile border border-[#ef1d34]/55 bg-[#fff0f3] dark:bg-[#17050c] flex items-center justify-center shrink-0">
                <Info className="w-4 h-4 text-[#ef1d34]" />
              </div>
              <span className="text-xs sm:text-sm text-[#5c4654] dark:text-[#cfc4d8] truncate">
                Your pairing code will appear here...
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              disabled
              aria-label="Copy pairing code disabled"
              className="w-10 h-10 clip-cyber-tile border border-[#ef1d34]/20 bg-[#fff5f7] dark:bg-[#12040a] flex items-center justify-center text-[#9d8ea8] dark:text-[#6f647b] shrink-0"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* =====================================================================
          8. ACTIVE LINKED BOTS QUICK MANAGEMENT (IF USER HAS LINKED SESSIONS)
         ===================================================================== */}
      {sessions.length > 0 && (
        <div className="cyber-panel clip-cyber-card p-4 space-y-2.5 animate-panel-enter">
          <div className="flex items-center justify-between text-xs">
            <span className="font-['Orbitron'] font-bold text-[#160912] dark:text-white uppercase tracking-wider">
              Active Linked Bots ({sessions.length})
            </span>
            <button
              type="button"
              onClick={() => onNavigate('my_bots')}
              className="text-[#ef1d34] hover:underline font-semibold"
            >
              Open Bot Manager →
            </button>
          </div>

          <div className="space-y-2">
            {sessions.map((bot) => {
              const online = bot.status === 'connected' && !bot.paused;
              const busy = busyBotId === bot.sessionId;
              return (
                <div
                  key={bot.sessionId}
                  className="rounded-xl border border-[#ef1d34]/25 bg-[#fff6f8] dark:bg-[#14050c] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#160912] dark:text-white flex items-center gap-2 truncate">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          online ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-[#ef1d34]'
                        }`}
                      />
                      <span>{bot.connectedName || bot.connectedPhone}</span>
                    </p>
                    <p className="text-[11px] text-[#5c4654] dark:text-[#9d92a8] font-mono tabular-nums mt-0.5">
                      {bot.serverName} · {formatDuration(bot.uptimeSeconds)} ·{' '}
                      {bot.messagesProcessed} msgs
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleBotAction(bot.sessionId, 'restart')}
                      className="h-8 px-2.5 rounded-lg border border-[#ef1d34]/45 bg-[#ef1d34]/15 hover:bg-[#ef1d34]/30 text-[#160912] dark:text-white font-semibold inline-flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 text-[#ef1d34] ${busy ? 'animate-spin' : ''}`} />
                      <span>Restart</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleBotAction(bot.sessionId, bot.paused ? 'resume' : 'pause')
                      }
                      aria-label={bot.paused ? 'Resume bot' : 'Pause bot'}
                      className="h-8 px-2.5 rounded-lg border border-[#ef1d34]/25 bg-white dark:bg-white/[0.05] text-[#160912] dark:text-[#e6d5e0] inline-flex items-center gap-1"
                    >
                      {bot.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        onSelectBot?.(bot.sessionId);
                        onNavigate('my_bots');
                      }}
                      className="h-8 px-2.5 rounded-lg border border-[#ef1d34]/25 bg-white dark:bg-white/[0.05] text-[#ef1d34]"
                      title="Manage Bot"
                      aria-label="Manage Bot"
                    >
                      <Power className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          COUNTRY CODE PICKER MODAL
         ===================================================================== */}
      {countryModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-4 flex items-center justify-center"
          onClick={() => setCountryModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md cyber-panel clip-cyber-card overflow-hidden animate-panel-enter"
          >
            <div className="px-4 py-3.5 border-b border-[#ef1d34]/35 flex items-center justify-between">
              <span className="font-['Orbitron'] text-sm font-bold text-[#160912] dark:text-white">
                SELECT COUNTRY CODE
              </span>
              <button
                type="button"
                onClick={() => setCountryModalOpen(false)}
                aria-label="Close country picker"
                className="w-9 h-9 rounded-lg bg-[#ef1d34]/10 dark:bg-white/[0.06] flex items-center justify-center text-[#160912] dark:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-[#ef1d34]/20">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8f839c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Search country or code..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#ef1d34]/40 bg-[#fff9fb] dark:bg-[#070206] text-sm text-[#160912] dark:text-white focus:outline-none"
                />
              </div>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {filteredCountries.map((c: CountryOption) => (
                <button
                  key={`${c.code}-${c.name}`}
                  type="button"
                  onClick={() => {
                    const localPart = phoneInput.replace(/[^0-9]/g, '');
                    setPhoneInput(
                      localPart.startsWith(c.code)
                        ? localPart
                        : `${c.code}${localPart.replace(/^0+/, '')}`
                    );
                    setCountryModalOpen(false);
                    setCountrySearch('');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-[#ef1d34]/15 flex items-center justify-between text-sm text-[#160912] dark:text-white transition"
                >
                  <span>
                    {c.flag} {c.name}
                  </span>
                  <span className="font-mono font-semibold text-[#ef1d34]">+{c.code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
