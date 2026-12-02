import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  QrCode,
  Search,
  ChevronDown,
  Server,
  Globe,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
  ArrowRight,
  Clock,
} from 'lucide-react';
import type { WhatsAppConnectionState, ServerNodeSummary, NavSectionId } from '../../types.ts';
import {
  COUNTRIES,
  BROWSER_OPTIONS,
  CountryOption,
  platformApi,
  getOrCreateClientId,
  getOrCreateOwnerToken,
} from './shared.ts';

interface DeployBotSectionProps {
  whatsapp: WhatsAppConnectionState;
  servers: ServerNodeSummary[];
  onStateRefresh: () => void;
  onNavigate: (section: NavSectionId) => void;
  playTone?: (type: 'click' | 'success' | 'beep' | 'toggle') => void;
}

export const DeployBotSection: React.FC<DeployBotSectionProps> = ({
  whatsapp,
  servers,
  onStateRefresh,
  onNavigate,
  playTone,
}) => {
  const [pairMode, setPairMode] = useState<'code' | 'qr'>('code');
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [countryModalOpen, setCountryModalOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [selectedServerId, setSelectedServerId] = useState<string>(servers[0]?.id || 'srv-1');
  const [selectedBrowserId, setSelectedBrowserId] =
    useState<(typeof BROWSER_OPTIONS)[number]['id']>('safari');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [countdownSec, setCountdownSec] = useState<number>(60);

  useEffect(() => {
    if (whatsapp.status === 'pairing_code_ready' || whatsapp.status === 'qr_ready') {
      setCountdownSec(60);
      const t = setInterval(() => {
        setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearInterval(t);
    }
  }, [whatsapp.status, whatsapp.pairingCode, whatsapp.qrDataUrl]);

  const handleBrowserSelect = (id: (typeof BROWSER_OPTIONS)[number]['id']) => {
    playTone?.('click');
    setSelectedBrowserId(id);
    if (id === 'desktop') {
      setPairMode('qr');
    } else if (pairMode === 'qr') {
      setPairMode('code');
    }
  };

  const handleDeploy = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLocalError(null);

    let fullPhone = '';
    if (pairMode === 'code') {
      const cleanLocal = phoneInput.replace(/[^0-9]/g, '').replace(/^0+/, '');
      if (!cleanLocal || cleanLocal.length < 6) {
        setLocalError('Enter your valid WhatsApp phone number without leading zero.');
        return;
      }
      fullPhone = cleanLocal.startsWith(selectedCountry.code)
        ? cleanLocal
        : `${selectedCountry.code}${cleanLocal}`;
    }

    setSubmitting(true);
    playTone?.('click');
    try {
      const clientId = getOrCreateClientId();
      const ownerToken = getOrCreateOwnerToken();
      const res = await platformApi('/api/whatsapp/connect', {
        method: 'POST',
        body: JSON.stringify({
          mode: pairMode === 'qr' ? 'qr' : 'code',
          phoneNumber: pairMode === 'code' ? fullPhone : undefined,
          clientId,
          ownerToken,
          serverId: selectedServerId,
          browserId: pairMode === 'qr' ? 'desktop' : selectedBrowserId,
        }),
      });
      if (!res.ok || res.data?.error) {
        setLocalError(res.data?.error || 'Failed to initiate WhatsApp pairing.');
      } else if (res.data?.whatsapp?.errorMessage) {
        setLocalError(res.data.whatsapp.errorMessage);
      } else {
        playTone?.('success');
      }
      onStateRefresh();
    } catch (err: any) {
      setLocalError(err?.message || 'Network error starting deployment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (!whatsapp.pairingCode) return;
    navigator.clipboard?.writeText(whatsapp.pairingCode).catch(() => {});
    setCopiedCode(true);
    playTone?.('beep');
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const filteredCountries = COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.code.includes(countrySearch.replace(/[^0-9]/g, ''))
  );

  const effectiveError = localError || whatsapp.errorMessage;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Deploy WhatsApp Bot</h1>
          <p className="text-sm text-[#9d92a8]">
            Pair a real WhatsApp device via 8-digit code or QR code onto our managed Baileys cluster
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('my_bots')}
          className="h-9 px-3.5 rounded-lg border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] text-xs font-medium text-white flex items-center gap-1.5"
        >
          <span>View Active Bots</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: DEPLOYMENT CONFIGURATION FORM */}
        <form
          onSubmit={handleDeploy}
          className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 space-y-5"
        >
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/50 border border-white/[0.07]">
            <button
              type="button"
              onClick={() => {
                setPairMode('code');
                if (selectedBrowserId === 'desktop') setSelectedBrowserId('safari');
              }}
              className={`h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                pairMode === 'code'
                  ? 'bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white'
                  : 'text-[#9d92a8] hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>8-Digit Pair Code</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPairMode('qr');
                setSelectedBrowserId('desktop');
              }}
              className={`h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition ${
                pairMode === 'qr'
                  ? 'bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white'
                  : 'text-[#9d92a8] hover:text-white'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>QR Code Link</span>
            </button>
          </div>

          {/* Country + Phone Input (Code mode) */}
          {pairMode === 'code' ? (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#d4c8e0]">
                WhatsApp Number (With Country Code)
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCountryModalOpen(true)}
                  className="h-12 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] hover:border-[#ec4899]/50 text-sm font-medium text-white flex items-center gap-2 shrink-0"
                >
                  <span>{selectedCountry.flag}</span>
                  <span className="font-mono">+{selectedCountry.code}</span>
                  <ChevronDown className="w-4 h-4 text-[#9d92a8]" />
                </button>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder={selectedCountry.format}
                  className="flex-1 h-12 px-4 rounded-xl border border-white/[0.1] bg-[#120d17] text-white placeholder-[#665b73] font-mono text-sm focus:outline-none focus:border-[#ef1d34]"
                />
              </div>
              <p className="text-xs text-[#8f839c]">
                Selected: {selectedCountry.name} (+{selectedCountry.code}). Enter digits without leading 0 or dashes.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.08] bg-[#120d17] p-4 text-xs text-[#b5abc0]">
              QR Code mode uses <strong>Mac Desktop</strong> browser handshake and does not require typing your phone number. Click <strong>Generate QR Code</strong> below and scan using WhatsApp Linked Devices.
            </div>
          )}

          {/* Linked Browser Identity Selector */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#d4c8e0]">
              <Globe className="w-3.5 h-3.5 text-[#ec4899]" />
              <span>Linked Device Browser Fingerprint</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {BROWSER_OPTIONS.map((br) => {
                const active = selectedBrowserId === br.id;
                return (
                  <button
                    key={br.id}
                    type="button"
                    onClick={() => handleBrowserSelect(br.id)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition ${
                      active
                        ? 'border-[#ec4899] bg-[#ec4899]/15 text-white'
                        : 'border-white/[0.08] bg-[#120d17] text-[#9d92a8] hover:text-white'
                    }`}
                  >
                    <p className="text-xs font-semibold">{br.name}</p>
                    <p className="text-[10px] text-[#8f839c] mt-0.5">{br.os}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cluster Server Node Selector */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#d4c8e0]">
              <Server className="w-3.5 h-3.5 text-[#ef1d34]" />
              <span>Deployment Cluster Node</span>
            </label>
            <select
              value={selectedServerId}
              onChange={(e) => setSelectedServerId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white focus:outline-none focus:border-[#ef1d34]"
            >
              {servers.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.name} — {srv.pingMs}ms · {srv.activeSessionsCount}/{srv.maxCapacity || 25} slots
                </option>
              ))}
            </select>
          </div>

          {effectiveError && (
            <div className="rounded-xl border border-[#ef1d34]/50 bg-[#ef1d34]/10 p-3.5 flex items-start gap-2.5 text-xs text-[#ffb4bd]">
              <AlertCircle className="w-4 h-4 text-[#ef1d34] shrink-0 mt-0.5" />
              <span>{effectiveError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-sm font-semibold shadow-[0_0_24px_rgba(239,29,52,0.35)] hover:brightness-110 disabled:opacity-60 flex items-center justify-center gap-2 transition"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Negotiating WhatsApp Handshake...</span>
              </>
            ) : (
              <span>{pairMode === 'code' ? 'Generate Pairing Code' : 'Generate QR Code'}</span>
            )}
          </button>
        </form>

        {/* RIGHT COLUMN: LIVE PAIRING RESULT & INSTRUCTIONS */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-['Orbitron'] text-base font-bold text-white">Live Handshake Output</h2>
              <span className="text-xs font-medium text-[#c4b8d0] capitalize">
                {whatsapp.status.replace(/_/g, ' ')}
              </span>
            </div>

            {whatsapp.status === 'pairing_code_ready' && whatsapp.pairingCode ? (
              <div className="rounded-xl border border-[#ec4899]/50 bg-[#140a15] p-5 text-center space-y-4">
                <p className="text-xs text-[#f9a8d4]">
                  Enter this code in WhatsApp → Linked Devices → Link with phone number
                </p>
                <div className="font-['Orbitron'] text-3xl sm:text-4xl font-extrabold tracking-[0.22em] text-white select-all">
                  {whatsapp.pairingCode}
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="h-9 px-4 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                  </button>
                  <span className="text-xs text-[#9d92a8] inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{countdownSec}s</span>
                  </span>
                </div>
              </div>
            ) : whatsapp.status === 'qr_ready' && whatsapp.qrDataUrl ? (
              <div className="rounded-xl border border-[#ec4899]/50 bg-[#140a15] p-5 text-center space-y-3">
                <img
                  src={whatsapp.qrDataUrl}
                  alt="WhatsApp Link QR Code"
                  className="w-56 h-56 mx-auto rounded-xl bg-white p-2"
                />
                <p className="text-xs text-[#f9a8d4] tabular-nums">
                  Scan QR code in WhatsApp → Linked Devices · Expires in {countdownSec}s
                </p>
              </div>
            ) : whatsapp.status === 'connected' ? (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>WhatsApp Bot Connected</span>
                </div>
                <p className="text-xs text-[#d4f5e5]">
                  {whatsapp.connectedName || 'Linked User'} ({whatsapp.connectedPhone}) is active on{' '}
                  {whatsapp.serverName || selectedServerId}.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('my_bots')}
                  className="h-9 px-4 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-xs font-semibold text-emerald-200"
                >
                  Open Bot Manager
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.08] bg-[#120d17] p-6 text-center space-y-2 text-xs text-[#9d92a8]">
                <Smartphone className="w-7 h-7 text-[#ef1d34] mx-auto" />
                <p className="text-white font-medium">Awaiting deployment trigger</p>
                <p>
                  Enter your country code and number on the left, choose your browser profile, and request a live WhatsApp code.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#120d17] p-4 space-y-2 text-xs text-[#b5abc0]">
            <p className="font-semibold text-white">Linking Instructions</p>
            <p>1. Open WhatsApp on your mobile device.</p>
            <p>2. Open Settings → Linked Devices → Link a Device.</p>
            <p>3. Choose Link with phone number instead (or scan QR) and confirm.</p>
          </div>
        </div>
      </div>

      {/* COUNTRY PICKER MODAL */}
      {countryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-4 flex items-center justify-center">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#0c0810] overflow-hidden">
            <div className="p-4 border-b border-white/[0.08] flex items-center justify-between gap-2">
              <h3 className="font-['Orbitron'] text-sm font-bold text-white">Select Country Code</h3>
              <button
                type="button"
                onClick={() => setCountryModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-white/[0.06]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8f839c] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Search country or dial code..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white focus:outline-none"
                />
              </div>
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {filteredCountries.map((c) => (
                <button
                  key={`${c.code}-${c.name}`}
                  type="button"
                  onClick={() => {
                    setSelectedCountry(c);
                    setCountryModalOpen(false);
                    setCountrySearch('');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-white/[0.06] flex items-center justify-between text-sm text-white"
                >
                  <span>
                    {c.flag} {c.name}
                  </span>
                  <span className="font-mono text-[#ec4899]">+{c.code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
