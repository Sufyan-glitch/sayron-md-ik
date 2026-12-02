import React, { useState, useEffect } from 'react';
import {
  GitBranch,
  Play,
  Pause,
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  Package,
  ShieldCheck,
  Download,
  RefreshCw,
  Search,
} from 'lucide-react';
import type {
  WorkflowItem,
  WorkflowExecutionLog,
  PluginItem,
  PluginPermission,
} from '../../types.ts';
import { platformApi, formatTimeAgo } from './shared.ts';

export const AutomationStudioSection: React.FC = () => {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [executions, setExecutions] = useState<WorkflowExecutionLog[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState<WorkflowItem['triggerType']>('keyword');
  const [triggerValue, setTriggerValue] = useState('price,pricing,buy');
  const [conditionType, setConditionType] = useState<WorkflowItem['conditionType']>('always');
  const [conditionValue, setConditionValue] = useState('');
  const [actionType, setActionType] = useState<WorkflowItem['actionType']>('send_reply');
  const [actionPayload, setActionPayload] = useState(
    'Hi {{name}}! Thanks for reaching out to {{botName}}. Share your question and our team will assist you.'
  );
  const [testInput, setTestInput] = useState('Hi, what is the price?');
  const [testResult, setTestResult] = useState<string | null>(null);

  const loadData = async () => {
    const res = await platformApi('/api/platform/workflows');
    if (res.ok) {
      setWorkflows(res.data.workflows || []);
      setExecutions(res.data.executions || []);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await platformApi('/api/platform/workflows', {
      method: 'POST',
      body: JSON.stringify({
        name: name.trim(),
        description,
        triggerType,
        triggerValue,
        conditionType,
        conditionValue,
        actionType,
        actionPayload,
        enabled: true,
      }),
    });
    if (res.ok) {
      setWorkflows(res.data.workflows || []);
      setName('');
      setDescription('');
    }
  };

  const handleToggle = async (id: string) => {
    const res = await platformApi(`/api/platform/workflows/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.ok) setWorkflows(res.data.workflows || []);
  };

  const handleDelete = async (id: string) => {
    const res = await platformApi(`/api/platform/workflows/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) setWorkflows(res.data.workflows || []);
  };

  const handleTest = async (id: string) => {
    const res = await platformApi(`/api/platform/workflows/${encodeURIComponent(id)}/test`, {
      method: 'POST',
      body: JSON.stringify({ sampleMessage: testInput, isGroup: false }),
    });
    if (res.ok) {
      setTestResult(res.data.outputPreview);
      setExecutions(res.data.executions || []);
      setWorkflows(res.data.workflows || []);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Visual Automation Studio</h1>
        <p className="text-sm text-[#9d92a8]">
          Design visual Trigger → Condition → Action pipelines that execute automatically on incoming WhatsApp events
        </p>
      </div>

      {/* Visual Node Flow Editor */}
      <form
        onSubmit={handleSaveWorkflow}
        className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 space-y-5"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Workflow Name (e.g., VIP Price Auto-Responder)"
            className="h-10 px-3.5 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description..."
            className="h-10 px-3.5 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
          />
        </div>

        {/* 3-Node Visual Graph */}
        <div className="grid lg:grid-cols-11 gap-3 items-stretch">
          {/* NODE 1: TRIGGER */}
          <div className="lg:col-span-3 rounded-xl border border-[#ef1d34]/40 bg-[#140a14] p-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#ef1d34]">
              1. Trigger Event
            </p>
            <select
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value as WorkflowItem['triggerType'])}
              className="w-full h-9 px-2.5 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
            >
              <option value="keyword">Keyword Match</option>
              <option value="new_user">New User First DM</option>
              <option value="support_request">Support Request</option>
              <option value="schedule">Scheduled Rule</option>
            </select>
            <input
              type="text"
              value={triggerValue}
              onChange={(e) => setTriggerValue(e.target.value)}
              placeholder={
                triggerType === 'schedule' ? 'e.g. Daily 09:00' : 'Keywords comma-separated'
              }
              className="w-full h-9 px-2.5 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
            />
          </div>

          <div className="hidden lg:flex items-center justify-center text-[#ec4899]">
            <ArrowRight className="w-5 h-5" />
          </div>

          {/* NODE 2: CONDITION */}
          <div className="lg:col-span-3 rounded-xl border border-[#ec4899]/40 bg-[#140a14] p-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#ec4899]">
              2. Condition Filter
            </p>
            <select
              value={conditionType}
              onChange={(e) => setConditionType(e.target.value as WorkflowItem['conditionType'])}
              className="w-full h-9 px-2.5 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
            >
              <option value="always">Always Run</option>
              <option value="dm_only">Private DM Only</option>
              <option value="group_only">Group Chat Only</option>
              <option value="contains_text">Message Contains Text</option>
            </select>
            {conditionType === 'contains_text' && (
              <input
                type="text"
                value={conditionValue}
                onChange={(e) => setConditionValue(e.target.value)}
                placeholder="Required substring..."
                className="w-full h-9 px-2.5 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
              />
            )}
          </div>

          <div className="hidden lg:flex items-center justify-center text-[#ec4899]">
            <ArrowRight className="w-5 h-5" />
          </div>

          {/* NODE 3: ACTION */}
          <div className="lg:col-span-3 rounded-xl border border-white/[0.16] bg-[#140a14] p-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white">3. Action</p>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value as WorkflowItem['actionType'])}
              className="w-full h-9 px-2.5 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
            >
              <option value="send_reply">Send WhatsApp Reply</option>
              <option value="route_support">Route to Support Queue</option>
              <option value="ai_respond">AI Smart Reply (Gemini)</option>
              <option value="schedule_notify">Schedule Notification</option>
            </select>
            <textarea
              rows={2}
              value={actionPayload}
              onChange={(e) => setActionPayload(e.target.value)}
              placeholder="Reply text ({{name}}, {{botName}} supported)"
              className="w-full p-2 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <input
              type="text"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="Sample incoming text for dry-run..."
              className="flex-1 max-w-sm h-9 px-3 rounded-lg border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            {testResult && <span className="text-xs text-emerald-300 truncate">{testResult}</span>}
          </div>

          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Deploy Workflow</span>
          </button>
        </div>
      </form>

      {/* ACTIVE WORKFLOWS & EXECUTION HISTORY */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">Configured Pipelines</h2>
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className="rounded-xl border border-white/[0.08] bg-[#0c0810] p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-white flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-[#ec4899]" />
                    <span>{wf.name}</span>
                  </p>
                  <p className="text-xs text-[#9d92a8] mt-0.5">
                    Trigger: <strong>{wf.triggerType}</strong> ({wf.triggerValue || 'any'}) ·
                    Condition: {wf.conditionType} · Runs:{' '}
                    <span className="tabular-nums">{wf.runCount}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleTest(wf.id)}
                    className="h-8 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white inline-flex items-center gap-1"
                  >
                    <Play className="w-3 h-3" />
                    <span>Test</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggle(wf.id)}
                    className={`h-8 px-2.5 rounded-lg border text-xs inline-flex items-center gap-1 ${
                      wf.enabled
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    {wf.enabled ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{wf.enabled ? 'Active' : 'Paused'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(wf.id)}
                    className="h-8 w-8 rounded-lg border border-white/[0.08] flex items-center justify-center text-[#8f839c] hover:text-[#ef1d34]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#d4c8e0] bg-[#120d17] rounded-lg px-3 py-2">
                {wf.actionPayload}
              </p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">Execution History</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {executions.length === 0 ? (
              <p className="text-xs text-[#7f748b]">No workflow executions logged yet.</p>
            ) : (
              executions.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-xl border border-white/[0.07] bg-[#120d17] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{ex.workflowName}</span>
                    <span className="text-[11px] text-[#9d92a8]">{formatTimeAgo(ex.timestamp)}</span>
                  </div>
                  <p className="text-[11px] text-[#ec4899]">
                    {ex.status} · target: {ex.targetJid}
                  </p>
                  <p className="text-[#b5abc0]">{ex.outputPreview}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const PluginMarketplaceSection: React.FC = () => {
  const [plugins, setPlugins] = useState<PluginItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const loadPlugins = async () => {
    const res = await platformApi('/api/platform/plugins');
    if (res.ok && Array.isArray(res.data?.plugins)) {
      setPlugins(res.data.plugins);
    }
  };

  useEffect(() => {
    void loadPlugins();
  }, []);

  const handleInstall = async (p: PluginItem) => {
    const res = await platformApi(`/api/platform/plugins/${encodeURIComponent(p.id)}/install`, {
      method: 'POST',
      body: JSON.stringify({ installed: !p.installed }),
    });
    if (res.ok && res.data?.plugins) {
      setPlugins(res.data.plugins);
      setNotice(`${p.name} ${!p.installed ? 'installed' : 'uninstalled'}.`);
    } else if (res.data?.error) {
      setNotice(res.data.error);
    }
  };

  const handleToggle = async (p: PluginItem) => {
    const res = await platformApi(`/api/platform/plugins/${encodeURIComponent(p.id)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ enabled: !p.enabled }),
    });
    if (res.ok && res.data?.plugins) {
      setPlugins(res.data.plugins);
    }
  };

  const handleUpgrade = async (p: PluginItem) => {
    const res = await platformApi(`/api/platform/plugins/${encodeURIComponent(p.id)}/upgrade`, {
      method: 'POST',
    });
    if (res.ok && res.data?.plugins) {
      setPlugins(res.data.plugins);
      setNotice(`Updated ${p.name} to v${p.latestVersion}.`);
    }
  };

  const handleTogglePermission = async (p: PluginItem, perm: PluginPermission) => {
    const exists = p.grantedPermissions.includes(perm);
    const next = exists
      ? p.grantedPermissions.filter((x) => x !== perm)
      : [...p.grantedPermissions, perm];
    const res = await platformApi(
      `/api/platform/plugins/${encodeURIComponent(p.id)}/permissions`,
      {
        method: 'POST',
        body: JSON.stringify({ grantedPermissions: next }),
      }
    );
    if (res.ok && res.data?.plugins) {
      setPlugins(res.data.plugins);
    }
  };

  const categories = ['All', 'Security', 'Automation', 'Media', 'AI & CRM', 'Group Ops'];
  const filtered = plugins.filter((p) => {
    const catOk = categoryFilter === 'All' || p.category === categoryFilter;
    const qOk =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase());
    return catOk && qOk;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Plugin Marketplace</h1>
          <p className="text-sm text-[#9d92a8]">
            Verified, permission-scoped SAYRON MD extensions with version tracking
          </p>
        </div>
        {notice && (
          <span className="text-xs text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{notice}</span>
          </span>
        )}
      </div>

      {/* Category & Search Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white'
                  : 'border border-white/[0.08] bg-[#0c0810] text-[#9d92a8] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#7f748b] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search extensions..."
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-white/[0.08] bg-[#0c0810] text-xs text-white"
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3.5 flex flex-col justify-between"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#ec4899]" />
                    <h2 className="text-sm font-bold text-white">{p.name}</h2>
                  </div>
                  <p className="text-[11px] text-[#9d92a8] mt-0.5">
                    {p.category} · v{p.version} · By {p.developer}
                    {p.trusted && (
                      <span className="text-emerald-300 inline-flex items-center gap-1 ml-2">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </p>
                </div>

                {p.updateAvailable && (
                  <button
                    type="button"
                    onClick={() => void handleUpgrade(p)}
                    className="h-7 px-2.5 rounded-lg bg-[#ec4899]/20 border border-[#ec4899]/50 text-[#f9a8d4] text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Update v{p.latestVersion}</span>
                  </button>
                )}
              </div>

              <p className="text-xs text-[#b5abc0] leading-relaxed">{p.description}</p>

              {/* Permission Scopes */}
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] text-[#8f839c] font-medium">Permission Scopes</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.permissions.map((perm) => {
                    const granted = p.grantedPermissions.includes(perm);
                    return (
                      <button
                        key={perm}
                        type="button"
                        disabled={!p.installed}
                        onClick={() => void handleTogglePermission(p, perm)}
                        className={`px-2 py-1 rounded-md border text-[11px] font-mono transition ${
                          granted
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-white/[0.08] bg-[#120d17] text-[#7f748b]'
                        }`}
                      >
                        {perm}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
              <span className="text-[11px] text-[#7f748b] tabular-nums">
                {p.installCount} installs
              </span>

              <div className="flex items-center gap-2">
                {p.installed && (
                  <button
                    type="button"
                    onClick={() => void handleToggle(p)}
                    className={`h-8 px-3 rounded-lg border text-xs font-semibold ${
                      p.enabled
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    {p.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleInstall(p)}
                  className={`h-8 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                    p.installed
                      ? 'border border-white/[0.1] bg-white/[0.05] text-[#d4c8e0]'
                      : 'bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white'
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{p.installed ? 'Uninstall' : 'Install'}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
