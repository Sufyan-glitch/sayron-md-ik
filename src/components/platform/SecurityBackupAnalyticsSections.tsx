import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  KeyRound,
  AlertTriangle,
  Archive,
  Download,
  Upload,
  RotateCcw,
  Plus,
  Lock,
  CheckCircle2,
  BarChart3,
  Bot,
  MessageSquare,
  GitBranch,
  Terminal,
} from 'lucide-react';
import type { UserApiKeyRecord, SecurityAlert, AutoBackupSchedule } from '../../types.ts';
import {
  platformApi,
  getOrCreateClientId,
  getOrCreateOwnerToken,
  formatTimeAgo,
} from './shared.ts';

export const SecurityCenterSection: React.FC = () => {
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [apiKeys, setApiKeys] = useState<UserApiKeyRecord[]>([]);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [geminiStatus, setGeminiStatus] = useState('Checking...');
  const [newKeyName, setNewKeyName] = useState('');
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const loadSecurity = async () => {
    const res = await platformApi('/api/platform/security');
    if (res.ok) {
      setLoginHistory(res.data.loginHistory || []);
      setActiveSessions(res.data.activeSessions || []);
      setApiKeys(res.data.apiKeys || []);
      setAlerts(res.data.alerts || []);
      setAuditLogs(res.data.auditLogs || []);
      setGeminiStatus(res.data.geminiKeyStatus || 'Server Managed');
    }
  };

  useEffect(() => {
    void loadSecurity();
  }, []);

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await platformApi('/api/platform/security/apikeys/create', {
      method: 'POST',
      body: JSON.stringify({ name: newKeyName || 'Workspace Key', scopes: ['bots:read', 'workflows:run'] }),
    });
    if (res.ok) {
      setRevealedKey(res.data.plaintextKey);
      setApiKeys(res.data.apiKeys || []);
      setNewKeyName('');
    }
  };

  const handleRevokeKey = async (id: string) => {
    const res = await platformApi(`/api/platform/security/apikeys/${encodeURIComponent(id)}/revoke`, {
      method: 'POST',
    });
    if (res.ok) setApiKeys(res.data.apiKeys || []);
  };

  const handleRevokeSession = async (tokenId: string) => {
    const res = await platformApi('/api/platform/security/sessions/revoke', {
      method: 'POST',
      body: JSON.stringify({ tokenId }),
    });
    if (res.ok) setActiveSessions(res.data.activeSessions || []);
  };

  const handleAckAlert = async (id: string) => {
    const res = await platformApi(`/api/platform/security/alerts/${encodeURIComponent(id)}/ack`, {
      method: 'POST',
    });
    if (res.ok) setAlerts(res.data.alerts || []);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Security Center</h1>
          <p className="text-sm text-[#9d92a8]">
            Monitor login activity, revoke browser tokens, manage API keys, and audit critical events
          </p>
        </div>
        <div className="text-xs text-[#9d92a8] flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-400" />
          <span>WhatsApp creds & Gemini keys stay isolated server-side ({geminiStatus})</span>
        </div>
      </div>

      {/* Security Alerts */}
      {alerts.filter((a) => !a.acknowledged).length > 0 && (
        <div className="space-y-2">
          {alerts
            .filter((a) => !a.acknowledged)
            .map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5 text-amber-100">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-amber-200/80">{a.details}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleAckAlert(a.id)}
                  className="h-8 px-3 rounded-lg bg-black/40 text-amber-100 hover:bg-black/60 shrink-0"
                >
                  Acknowledge
                </button>
              </div>
            ))}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* API KEY MANAGEMENT */}
        <div className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#ec4899]" />
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">API Key Management</h2>
          </div>

          <form onSubmit={handleCreateApiKey} className="flex gap-2">
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key label (e.g., Webhook Runner)"
              className="flex-1 h-9 px-3 rounded-lg border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-lg bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Generate</span>
            </button>
          </form>

          {revealedKey && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs space-y-1">
              <p className="font-semibold text-emerald-200">
                Copy this key now — it will not be shown again:
              </p>
              <p className="font-mono break-all text-white select-all">{revealedKey}</p>
            </div>
          )}

          <div className="space-y-2 max-h-52 overflow-y-auto">
            {apiKeys.length === 0 ? (
              <p className="text-xs text-[#7f748b]">No workspace API keys issued.</p>
            ) : (
              apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="rounded-xl border border-white/[0.07] bg-[#120d17] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{k.name}</p>
                    <p className="font-mono text-[11px] text-[#9d92a8]">{k.prefix}</p>
                  </div>
                  {k.revoked ? (
                    <span className="text-[11px] text-[#ef1d34]">Revoked</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleRevokeKey(k.id)}
                      className="h-7 px-2.5 rounded-lg border border-[#ef1d34]/40 text-[11px] text-[#ffb4bd]"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* ACTIVE WEB SESSIONS & LOGIN HISTORY */}
        <div className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#ef1d34]" />
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">
              Active Sessions & Login History
            </h2>
          </div>

          <div className="space-y-2 max-h-40 overflow-y-auto">
            {activeSessions.length === 0 ? (
              <p className="text-xs text-[#7f748b]">No signed-in web user sessions active.</p>
            ) : (
              activeSessions.map((s) => (
                <div
                  key={s.tokenId}
                  className="rounded-xl border border-white/[0.07] bg-[#120d17] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-white truncate">{s.tokenId}</p>
                    <p className="text-[11px] text-[#8f839c] truncate">
                      {s.ip} · {s.userAgent}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRevokeSession(s.tokenId)}
                    className="h-7 px-2.5 rounded-lg border border-[#ef1d34]/40 text-[11px] text-[#ffb4bd] shrink-0"
                  >
                    Revoke
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-white/[0.06] space-y-2 max-h-44 overflow-y-auto">
            <p className="text-xs font-semibold text-[#9d92a8]">Recent Authentication Log</p>
            {loginHistory.slice(0, 8).map((l) => (
              <div key={l.id} className="text-[11px] flex items-center justify-between text-[#b5abc0]">
                <span>
                  <strong className={l.success ? 'text-emerald-300' : 'text-[#ef1d34]'}>
                    {l.success ? 'PASS' : 'DENIED'}
                  </strong>{' '}
                  · {l.ip} {l.reason ? `(${l.reason})` : ''}
                </span>
                <span className="text-[#7f748b] tabular-nums">{formatTimeAgo(l.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
        <h2 className="font-['Orbitron'] text-sm font-bold text-white">Platform Audit Trail</h2>
        <div className="space-y-1.5 max-h-56 overflow-y-auto font-mono text-[11px]">
          {auditLogs.map((a) => (
            <div
              key={a.id}
              className="rounded-lg bg-[#120d17] px-3 py-2 flex flex-wrap items-center justify-between gap-2"
            >
              <span>
                <span className="text-[#ec4899]">{a.action}</span> · {a.actor} —{' '}
                <span className="text-[#d4c8e0]">{a.details}</span>
              </span>
              <span className="text-[#7f748b]">{formatTimeAgo(a.timestamp)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const BackupRestoreSection: React.FC = () => {
  const [backups, setBackups] = useState<Array<{ filename: string; size: number; timestamp: string }>>([]);
  const [schedule, setSchedule] = useState<AutoBackupSchedule>({
    enabled: true,
    intervalHours: 24,
    encryptCredentials: true,
  });
  const [notice, setNotice] = useState<string | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const loadBackups = async () => {
    const res = await platformApi('/api/platform/backups');
    if (res.ok) {
      setBackups(res.data.backups || []);
      if (res.data.schedule) setSchedule(res.data.schedule);
    }
  };

  useEffect(() => {
    void loadBackups();
  }, []);

  const handleCreateSnapshot = async () => {
    const res = await platformApi('/api/platform/backups/create', { method: 'POST' });
    if (res.ok) {
      setBackups(res.data.backups || []);
      setNotice(`Snapshot ${res.data.snapshot?.filename} created.`);
    }
  };

  const handleExportEncrypted = async () => {
    const res = await platformApi('/api/platform/backups/export-encrypted');
    if (res.ok && res.data?.bundle) {
      const blob = new Blob([JSON.stringify(res.data.bundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sayron_encrypted_backup_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice('AES-256-GCM encrypted configuration backup downloaded.');
    }
  };

  const handleImportBundle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm(`Restore platform configuration from "${file.name}"?`)) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const bundle = JSON.parse(String(reader.result || '{}'));
        const res = await platformApi('/api/platform/backups/import', {
          method: 'POST',
          body: JSON.stringify({ bundle }),
        });
        setNotice(res.ok ? 'Configuration restored cleanly.' : res.data?.error || 'Restore failed.');
      } catch {
        setNotice('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRestoreSnapshot = async (filename: string) => {
    if (!window.confirm(`Restore database snapshot "${filename}"? Current settings will revert.`)) {
      return;
    }
    const res = await platformApi('/api/platform/backups/restore', {
      method: 'POST',
      body: JSON.stringify({ filename }),
    });
    setNotice(res.ok ? `Snapshot ${filename} restored.` : res.data?.error || 'Restore failed.');
  };

  const handleSaveSchedule = async (next: AutoBackupSchedule) => {
    setSchedule(next);
    const res = await platformApi('/api/platform/backups/schedule', {
      method: 'POST',
      body: JSON.stringify(next),
    });
    if (res.ok) setNotice('Auto-backup schedule saved.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Backup & Restore</h1>
          <p className="text-sm text-[#9d92a8]">
            Create snapshots, export AES-256-GCM encrypted config bundles, and configure schedules
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleCreateSnapshot()}
            className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Create Snapshot</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportEncrypted()}
            className="h-9 px-3.5 rounded-xl border border-white/[0.1] bg-[#0c0810] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#ec4899]" />
            <span>Encrypted Export</span>
          </button>
          <button
            type="button"
            onClick={() => uploadRef.current?.click()}
            className="h-9 px-3.5 rounded-xl border border-white/[0.1] bg-[#0c0810] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import & Restore</span>
          </button>
          <input
            ref={uploadRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportBundle}
            className="hidden"
          />
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-4">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">
            Automatic Backup Schedule
          </h2>
          <label className="flex items-center justify-between p-3 rounded-xl border border-white/[0.08] bg-[#120d17] text-xs text-white cursor-pointer">
            <span>Enable Scheduled Snapshots</span>
            <input
              type="checkbox"
              checked={schedule.enabled}
              onChange={(e) => void handleSaveSchedule({ ...schedule, enabled: e.target.checked })}
              className="accent-[#ef1d34] w-4 h-4"
            />
          </label>
          <div className="space-y-1.5">
            <label className="text-xs text-[#d4c8e0]">Backup Interval (Hours)</label>
            <select
              value={schedule.intervalHours}
              onChange={(e) =>
                void handleSaveSchedule({ ...schedule, intervalHours: Number(e.target.value) })
              }
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            >
              <option value={6}>Every 6 Hours</option>
              <option value={12}>Every 12 Hours</option>
              <option value={24}>Every 24 Hours</option>
              <option value={72}>Every 72 Hours</option>
            </select>
          </div>
          <label className="flex items-center justify-between p-3 rounded-xl border border-white/[0.08] bg-[#120d17] text-xs text-white cursor-pointer">
            <span>Server-Side AES-256-GCM Vault</span>
            <input
              type="checkbox"
              checked={schedule.encryptCredentials}
              onChange={(e) =>
                void handleSaveSchedule({ ...schedule, encryptCredentials: e.target.checked })
              }
              className="accent-[#ef1d34] w-4 h-4"
            />
          </label>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">Backup Snapshot History</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {backups.length === 0 ? (
              <p className="text-xs text-[#7f748b]">No server snapshots created yet.</p>
            ) : (
              backups.map((b) => (
                <div
                  key={b.filename}
                  className="rounded-xl border border-white/[0.07] bg-[#120d17] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-mono font-medium text-white">{b.filename}</p>
                    <p className="text-[11px] text-[#8f839c] tabular-nums">
                      {Math.max(1, Math.round(b.size / 1024))} KB · {formatTimeAgo(b.timestamp)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/platform/backups/download/${encodeURIComponent(b.filename)}`}
                      className="h-8 px-2.5 rounded-lg border border-white/[0.1] text-white inline-flex items-center gap-1 hover:bg-white/[0.05]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleRestoreSnapshot(b.filename)}
                      className="h-8 px-2.5 rounded-lg border border-[#ef1d34]/40 bg-[#ef1d34]/10 text-[#ffb4bd] inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AnalyticsSection: React.FC = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const clientId = getOrCreateClientId();
    const ownerToken = getOrCreateOwnerToken();
    void platformApi(
      `/api/platform/analytics?clientId=${encodeURIComponent(
        clientId
      )}&ownerToken=${encodeURIComponent(ownerToken)}`
    ).then((res) => {
      if (res.ok && res.data?.analytics) setData(res.data.analytics);
    });
  }, []);

  if (!data) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-8 text-xs text-[#9d92a8]">
        Loading live analytics telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Platform Analytics</h1>
        <p className="text-sm text-[#9d92a8]">
          Live metrics computed directly from backend counters, Baileys sockets, and execution logs
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Messages', val: data.totalMessagesProcessed || 0, icon: MessageSquare },
          { label: 'AI Replies Delivered', val: data.aiRepliesSent || 0, icon: BarChart3 },
          { label: 'Connected Bots', val: data.activeBotsCount || 0, icon: Bot },
          { label: 'Workflow Runs', val: data.workflowRuns || 0, icon: GitBranch },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-xl border border-white/[0.08] bg-[#0c0810] p-4">
              <div className="flex items-center justify-between text-xs text-[#9d92a8]">
                <span>{kpi.label}</span>
                <Icon className="w-4 h-4 text-[#ec4899]" />
              </div>
              <p className="mt-2 font-['Orbitron'] text-2xl font-bold text-white tabular-nums">
                {kpi.val}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Terminal className="w-4 h-4 text-[#ef1d34]" />
            <h2 className="font-['Orbitron']">Top Executed Commands</h2>
          </div>
          {!data.topCommands || data.topCommands.length === 0 ? (
            <p className="text-xs text-[#7f748b]">No command invocations recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.topCommands.map((cmd: { command: string; count: number }) => {
                const max = Math.max(1, data.topCommands[0]?.count || 1);
                return (
                  <div key={cmd.command} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-mono text-white">.{cmd.command}</span>
                      <span className="text-[#9d92a8] tabular-nums">{cmd.count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#ef1d34] to-[#ec4899]"
                        style={{ width: `${Math.round((cmd.count / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">
            Cluster Server Capacity Breakdown
          </h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {(data.servers || []).map((srv: any) => (
              <div
                key={srv.id}
                className="rounded-xl border border-white/[0.07] bg-[#120d17] p-3 text-xs space-y-1.5"
              >
                <div className="flex justify-between text-white">
                  <span className="font-medium">{srv.name}</span>
                  <span className="tabular-nums text-[#ec4899]">
                    {srv.activeSessionsCount}/{srv.maxCapacity || 25} slots · {srv.totalMessagesHandled} msgs
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#ef1d34] to-[#ec4899]"
                    style={{ width: `${Math.max(4, srv.loadPercent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
