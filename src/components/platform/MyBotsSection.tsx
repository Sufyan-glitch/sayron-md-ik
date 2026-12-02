import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Plus,
  RefreshCw,
  RotateCcw,
  PowerOff,
  Download,
  Upload,
  Save,
  CheckCircle2,
  AlertCircle,
  Terminal,
  History,
} from 'lucide-react';
import type {
  SessionSummary,
  ServerNodeSummary,
  BotInstanceConfig,
  DeploymentHistoryEntry,
  SessionConnectionLog,
  NavSectionId,
} from '../../types.ts';
import {
  platformApi,
  getOrCreateClientId,
  getOrCreateOwnerToken,
  formatDuration,
  formatTimeAgo,
} from './shared.ts';

interface MyBotsSectionProps {
  sessions: SessionSummary[];
  servers: ServerNodeSummary[];
  selectedSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onStateRefresh: () => void;
  onNavigate: (section: NavSectionId) => void;
}

export const MyBotsSection: React.FC<MyBotsSectionProps> = ({
  sessions,
  servers,
  selectedSessionId,
  onSelectSession,
  onStateRefresh,
  onNavigate,
}) => {
  const activeSession =
    sessions.find((s) => s.sessionId === selectedSessionId) || sessions[0] || null;

  const [config, setConfig] = useState<BotInstanceConfig | null>(null);
  const [deployments, setDeployments] = useState<DeploymentHistoryEntry[]>([]);
  const [logs, setLogs] = useState<SessionConnectionLog[]>([]);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const clientId = getOrCreateClientId();
  const ownerToken = getOrCreateOwnerToken();

  const loadBotDetails = async (sid?: string) => {
    const qs = `clientId=${encodeURIComponent(clientId)}&ownerToken=${encodeURIComponent(ownerToken)}${
      sid ? `&sessionId=${encodeURIComponent(sid)}` : ''
    }`;
    const [cfgRes, depRes, logRes] = await Promise.all([
      sid ? platformApi(`/api/platform/bots/${encodeURIComponent(sid)}/config?${qs}`) : Promise.resolve(null),
      platformApi(`/api/platform/deployments?${qs}`),
      platformApi(`/api/platform/session-logs?${qs}`),
    ]);
    if (cfgRes && cfgRes.ok && cfgRes.data?.config) {
      setConfig(cfgRes.data.config);
    }
    if (depRes.ok && Array.isArray(depRes.data?.deployments)) {
      setDeployments(depRes.data.deployments);
    }
    if (logRes.ok && Array.isArray(logRes.data?.logs)) {
      setLogs(logRes.data.logs);
    }
  };

  useEffect(() => {
    void loadBotDetails(activeSession?.sessionId);
  }, [activeSession?.sessionId]);

  const handleAction = async (
    action: 'reconnect' | 'restart' | 'disconnect',
    sessionId: string
  ) => {
    if (
      action === 'disconnect' &&
      !window.confirm('Disconnect this WhatsApp bot and clear its linked session from this server?')
    ) {
      return;
    }
    setBusyAction(`${action}:${sessionId}`);
    setNotice(null);
    const url =
      action === 'reconnect'
        ? '/api/sessions/reconnect'
        : action === 'restart'
        ? `/api/platform/bots/${encodeURIComponent(sessionId)}/restart`
        : `/api/platform/bots/${encodeURIComponent(sessionId)}/disconnect`;
    const res = await platformApi(url, {
      method: 'POST',
      body: JSON.stringify({ sessionId, clientId, ownerToken }),
    });
    setBusyAction(null);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.data?.error || `Failed to ${action} bot.` });
    } else {
      setNotice({
        type: 'ok',
        text:
          action === 'disconnect'
            ? 'Bot session disconnected cleanly.'
            : `Bot ${action} initiated.`,
      });
      onStateRefresh();
      void loadBotDetails(action === 'disconnect' ? undefined : sessionId);
    }
  };

  const handleServerSwitch = async (sessionId: string, serverId: string) => {
    setBusyAction(`srv:${sessionId}`);
    const res = await platformApi('/api/sessions/server', {
      method: 'POST',
      body: JSON.stringify({ sessionId, serverId, clientId, ownerToken }),
    });
    setBusyAction(null);
    if (res.ok) {
      setNotice({ type: 'ok', text: 'Cluster server node updated.' });
      onStateRefresh();
      void loadBotDetails(sessionId);
    } else {
      setNotice({ type: 'err', text: res.data?.error || 'Failed to switch server.' });
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !config) return;
    setBusyAction('save_cfg');
    setNotice(null);
    const res = await platformApi(
      `/api/platform/bots/${encodeURIComponent(activeSession.sessionId)}/config`,
      {
        method: 'POST',
        body: JSON.stringify({ ...config, clientId, ownerToken }),
      }
    );
    setBusyAction(null);
    if (res.ok) {
      setConfig(res.data.config);
      setNotice({ type: 'ok', text: `Saved configuration for ${config.botName}.` });
      void loadBotDetails(activeSession.sessionId);
    } else {
      setNotice({ type: 'err', text: res.data?.error || 'Failed to save configuration.' });
    }
  };

  const handleExportConfig = async () => {
    if (!activeSession) return;
    const qs = `clientId=${encodeURIComponent(clientId)}&ownerToken=${encodeURIComponent(ownerToken)}`;
    const res = await platformApi(
      `/api/platform/bots/${encodeURIComponent(activeSession.sessionId)}/export?${qs}`
    );
    if (!res.ok || !res.data?.bundle) {
      setNotice({ type: 'err', text: res.data?.error || 'Export failed.' });
      return;
    }
    const blob = new Blob([JSON.stringify(res.data.bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sayron_bot_${activeSession.sessionId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSession) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const bundle = JSON.parse(String(reader.result || '{}'));
        const res = await platformApi('/api/platform/bots/import', {
          method: 'POST',
          body: JSON.stringify({
            sessionId: activeSession.sessionId,
            bundle,
            clientId,
            ownerToken,
          }),
        });
        if (res.ok && res.data?.config) {
          setConfig(res.data.config);
          setNotice({ type: 'ok', text: 'Bot configuration imported cleanly.' });
        } else {
          setNotice({ type: 'err', text: res.data?.error || 'Import failed.' });
        }
      } catch {
        setNotice({ type: 'err', text: 'Invalid JSON configuration file.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">My Bots</h1>
          <p className="text-sm text-[#9d92a8]">
            Manage multiple WhatsApp bot instances, restart processes, switch server nodes, and export configs
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('deploy')}
          className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Bot</span>
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border p-3.5 text-xs flex items-center gap-2 ${
            notice.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-[#ef1d34]/40 bg-[#ef1d34]/10 text-[#ffb4bd]'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#0c0810] p-10 text-center space-y-4">
          <Bot className="w-10 h-10 text-[#ec4899] mx-auto" />
          <div>
            <h2 className="text-base font-semibold text-white">No linked WhatsApp bots found</h2>
            <p className="text-xs text-[#9d92a8] mt-1">
              Deploy a WhatsApp bot with your phone number or QR code to unlock multi-bot controls.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('deploy')}
            className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold"
          >
            Deploy Bot Now
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* BOT SWITCHER LIST */}
          <div className="lg:col-span-5 space-y-3">
            {sessions.map((s) => {
              const selected = activeSession?.sessionId === s.sessionId;
              const isLive = s.status === 'connected';
              return (
                <div
                  key={s.sessionId}
                  onClick={() => onSelectSession(s.sessionId)}
                  className={`cursor-pointer rounded-2xl border p-4 space-y-3 transition ${
                    selected
                      ? 'border-[#ef1d34] bg-[#130914] shadow-[0_0_24px_rgba(239,29,52,0.18)]'
                      : 'border-white/[0.08] bg-[#0c0810] hover:border-white/[0.18]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-white">{s.connectedName}</p>
                      <p className="text-xs font-mono text-[#9d92a8] tabular-nums">{s.connectedPhone}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                      <span
                        className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      />
                      <span className={isLive ? 'text-emerald-300' : 'text-amber-300'}>
                        {isLive ? 'Connected' : s.status}
                      </span>
                    </span>
                  </div>

                  <div className="text-xs text-[#8f839c] flex flex-wrap gap-x-2 gap-y-1 tabular-nums">
                    <span>{s.serverName}</span>
                    <span>·</span>
                    <span>{s.browserLabel || 'Chrome'}</span>
                    <span>·</span>
                    <span>{s.messagesProcessed} msgs</span>
                    <span>·</span>
                    <span>Up {formatDuration(s.uptimeSeconds)}</span>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <select
                      value={s.serverId}
                      onChange={(e) => void handleServerSwitch(s.sessionId, e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
                    >
                      {servers.map((srv) => (
                        <option key={srv.id} value={srv.id}>
                          {srv.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void handleAction('reconnect', s.sessionId)}
                      className="h-8 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Reconnect</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void handleAction('restart', s.sessionId)}
                      className="h-8 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restart</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void handleAction('disconnect', s.sessionId)}
                      className="h-8 px-2.5 rounded-lg border border-[#ef1d34]/40 bg-[#ef1d34]/10 hover:bg-[#ef1d34]/20 text-xs text-[#ffb4bd] inline-flex items-center gap-1"
                    >
                      <PowerOff className="w-3 h-3" />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* SELECTED BOT INSTANCE CONFIG EDITOR */}
          <div className="lg:col-span-7 space-y-6">
            {activeSession && config && (
              <form
                onSubmit={handleSaveConfig}
                className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-['Orbitron'] text-base font-bold text-white">
                      Instance Configuration · {activeSession.connectedPhone}
                    </h2>
                    <p className="text-xs text-[#9d92a8]">Session ID: {activeSession.sessionId}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleExportConfig()}
                      className="h-8 px-3 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-xs text-white inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="h-8 px-3 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-xs text-white inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Import</span>
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportConfig}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#d4c8e0]">Bot Display Name</label>
                    <input
                      type="text"
                      value={config.botName}
                      onChange={(e) => setConfig({ ...config, botName: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#d4c8e0]">Command Prefix</label>
                    <input
                      type="text"
                      maxLength={3}
                      value={config.prefix}
                      onChange={(e) => setConfig({ ...config, prefix: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm font-mono text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#d4c8e0]">Language</label>
                    <select
                      value={config.language}
                      onChange={(e) => setConfig({ ...config, language: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white"
                    >
                      <option value="Roman Urdu">Roman Urdu</option>
                      <option value="English">English</option>
                      <option value="Urdu">Urdu</option>
                      <option value="Arabic">Arabic</option>
                      <option value="Hindi">Hindi</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#d4c8e0]">AI Personality Mode</label>
                    <select
                      value={config.personality}
                      onChange={(e) =>
                        setConfig({ ...config, personality: e.target.value as BotInstanceConfig['personality'] })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white"
                    >
                      <option value="friendly">Friendly</option>
                      <option value="professional">Professional</option>
                      <option value="funny">Funny</option>
                      <option value="developer">Developer</option>
                      <option value="heavy">Heavy Defense</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#d4c8e0]">Custom Welcome Response</label>
                  <textarea
                    rows={2}
                    value={config.welcomeMessage}
                    onChange={(e) => setConfig({ ...config, welcomeMessage: e.target.value })}
                    className="w-full p-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
                  />
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {(
                    [
                      ['aiEnabled', 'AI Auto-Reply'],
                      ['autoRead', 'Auto Read DMs'],
                      ['antiVv', 'View-Once Shield'],
                    ] as Array<['aiEnabled' | 'autoRead' | 'antiVv', string]>
                  ).map(([field, label]) => (
                    <label
                      key={field}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-white/[0.08] bg-[#120d17] text-xs text-white cursor-pointer"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(config[field])}
                        onChange={(e) => setConfig({ ...config, [field]: e.target.checked })}
                        className="accent-[#ef1d34] w-4 h-4"
                      />
                    </label>
                  ))}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busyAction === 'save_cfg'}
                    className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{busyAction === 'save_cfg' ? 'Saving...' : 'Save Instance Config'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* DEPLOYMENT HISTORY & LIVE CONNECTION LOGS */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <History className="w-4 h-4 text-[#ec4899]" />
                  <span>Deployment History</span>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {deployments.length === 0 ? (
                    <p className="text-xs text-[#7f748b]">No deployments logged yet.</p>
                  ) : (
                    deployments.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-xl border border-white/[0.06] bg-[#120d17] p-2.5 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between text-white font-medium">
                          <span>{d.phoneMasked}</span>
                          <span className="text-[#9d92a8]">{formatTimeAgo(d.timestamp)}</span>
                        </div>
                        <p className="text-[11px] text-[#8f839c]">
                          {d.serverName} · {d.method.toUpperCase()} · {d.status}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Terminal className="w-4 h-4 text-[#ef1d34]" />
                  <span>Session Connection Logs</span>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto font-mono">
                  {logs.length === 0 ? (
                    <p className="text-xs font-sans text-[#7f748b]">No recent socket events.</p>
                  ) : (
                    logs.map((l) => (
                      <div
                        key={l.id}
                        className="rounded-xl border border-white/[0.06] bg-[#120d17] p-2.5 text-[11px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={
                              l.level === 'SUCCESS'
                                ? 'text-emerald-300'
                                : l.level === 'WARN' || l.level === 'ERROR'
                                ? 'text-amber-300'
                                : 'text-[#ec4899]'
                            }
                          >
                            {l.level}
                          </span>
                          <span className="text-[#7f748b]">{formatTimeAgo(l.timestamp)}</span>
                        </div>
                        <p className="text-[#d4c8e0]">{l.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
