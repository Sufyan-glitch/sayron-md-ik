import React, { useState, useEffect } from 'react';
import {
  Brain,
  Save,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FlaskConical,
  Play,
  Trash2,
  BookmarkPlus,
} from 'lucide-react';
import type { BotLabTestConfig, BotLabRunLog, WorkflowItem } from '../../types.ts';
import { platformApi, formatTimeAgo } from './shared.ts';

export const AiBotBrainSection: React.FC = () => {
  const [aiMode, setAiMode] = useState(true);
  const [personality, setPersonality] = useState('friendly');
  const [language, setLanguage] = useState('Roman Urdu');
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [autoDetectLanguage, setAutoDetectLanguage] = useState(true);
  const [handoverEnabled, setHandoverEnabled] = useState(true);
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  const [testPrompt, setTestPrompt] = useState('Assalam o Alaikum! What can this bot do?');
  const [testChat, setTestChat] = useState<Array<{ role: 'user' | 'ai'; text: string; meta?: string }>>([]);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await platformApi('/api/platform/ai-brain');
      if (res.ok) {
        setAiMode(Boolean(res.data.aiMode));
        setPersonality(res.data.personality || 'friendly');
        setLanguage(res.data.language || 'Roman Urdu');
        setWelcomeMessage(res.data.welcomeMessage || '');
        setCustomInstructions(
          res.data.aiConfig?.customSystemPrompt || res.data.customInstructions || ''
        );
        setAutoDetectLanguage(Boolean(res.data.aiConfig?.autoDetectLanguage ?? true));
        setHandoverEnabled(Boolean(res.data.aiConfig?.handoverEnabled ?? true));
        setGeminiConfigured(Boolean(res.data.geminiConfigured));
      }
    })();
  }, []);

  const handleSaveBrain = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await platformApi('/api/platform/ai-brain', {
      method: 'POST',
      body: JSON.stringify({
        aiMode,
        personality,
        language,
        welcomeMessage,
        customInstructions,
        autoDetectLanguage,
        handoverEnabled,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.data?.error || 'Failed to save AI configuration.' });
    } else {
      setNotice({ type: 'ok', text: 'AI Bot Brain configuration persisted cleanly.' });
    }
  };

  const handleRunTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPrompt.trim()) return;
    const q = testPrompt.trim();
    setTestChat((prev) => [...prev, { role: 'user', text: q }]);
    setTestPrompt('');
    setTesting(true);
    const res = await platformApi('/api/platform/ai-brain/test', {
      method: 'POST',
      body: JSON.stringify({
        message: q,
        personality,
        language,
        customInstructions,
        welcomeMessage,
        includeFaqs: true,
      }),
    });
    setTesting(false);
    if (!res.ok || !res.data?.ok) {
      setTestChat((prev) => [
        ...prev,
        {
          role: 'ai',
          text: res.data?.error || 'Gemini AI request could not complete.',
          meta: 'Error',
        },
      ]);
    } else {
      setTestChat((prev) => [
        ...prev,
        {
          role: 'ai',
          text: res.data.reply,
          meta: `${res.data.modelUsed} · ${res.data.latencyMs}ms`,
        },
      ]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">AI Bot Brain</h1>
          <p className="text-sm text-[#9d92a8]">
            Train Gemini personality presets, system instructions, welcome prompts, and verify live responses
          </p>
        </div>
        <span className="text-xs text-[#b5abc0]">
          Gemini Runtime:{' '}
          <strong className={geminiConfigured ? 'text-emerald-300' : 'text-amber-300'}>
            {geminiConfigured ? 'Configured on server' : 'Not configured (GEMINI_API_KEY missing)'}
          </strong>
        </span>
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

      <div className="grid lg:grid-cols-12 gap-6">
        {/* LEFT CONFIG */}
        <form
          onSubmit={handleSaveBrain}
          className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-3 pb-2 border-b border-white/[0.06]">
            <img
              src="/src/assets/images/sayron_ai_core_anime_1795533746698.jpg"
              alt="AI Neural Core"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover border border-white/10"
            />
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">Neural Behavior Profile</p>
              <p className="text-xs text-[#9d92a8]">Controls WhatsApp DM & mention responses</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={aiMode}
                onChange={(e) => setAiMode(e.target.checked)}
                className="w-4 h-4 accent-[#ef1d34]"
              />
              <span>Enabled</span>
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#d4c8e0]">Personality Preset</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                ['friendly', 'Friendly'],
                ['professional', 'Professional'],
                ['funny', 'Funny'],
                ['developer', 'Developer'],
                ['heavy', 'Heavy Defense'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPersonality(id)}
                  className={`h-9 px-3 rounded-xl border text-xs font-medium transition ${
                    personality === id
                      ? 'border-[#ec4899] bg-[#ec4899]/15 text-white'
                      : 'border-white/[0.08] bg-[#120d17] text-[#9d92a8] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#d4c8e0]">Primary Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              >
                <option value="Roman Urdu">Roman Urdu</option>
                <option value="English">English</option>
                <option value="Urdu">Urdu</option>
                <option value="Arabic">Arabic</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>
            <div className="flex items-end gap-3">
              <label className="flex-1 h-10 px-3 rounded-xl border border-white/[0.08] bg-[#120d17] flex items-center justify-between text-xs text-white cursor-pointer">
                <span>Auto Language</span>
                <input
                  type="checkbox"
                  checked={autoDetectLanguage}
                  onChange={(e) => setAutoDetectLanguage(e.target.checked)}
                  className="accent-[#ef1d34]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#d4c8e0]">Welcome Response Template</label>
            <input
              type="text"
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#d4c8e0]">Custom AI Instructions</label>
            <textarea
              rows={4}
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="Write instructions for tone, greeting style, refund policies, or role..."
              className="w-full p-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-[#b5abc0] cursor-pointer">
              <input
                type="checkbox"
                checked={handoverEnabled}
                onChange={(e) => setHandoverEnabled(e.target.checked)}
                className="accent-[#ef1d34]"
              />
              <span>Escalate urgent requests to human owner</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save AI Brain'}</span>
            </button>
          </div>
        </form>

        {/* RIGHT CONVERSATION SIMULATOR */}
        <div className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#ec4899]" />
                <h2 className="font-['Orbitron'] text-sm font-bold text-white">
                  Conversation Testing Console
                </h2>
              </div>
              <span className="text-xs text-[#9d92a8]">Real Gemini API</span>
            </div>

            <div className="h-[340px] overflow-y-auto rounded-xl border border-white/[0.07] bg-[#07040a] p-4 space-y-3">
              {testChat.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#7f748b]">
                  <Brain className="w-7 h-7 text-[#ef1d34] mb-2" />
                  Send a test message below to evaluate your current instructions and FAQ knowledge base live.
                </div>
              ) : (
                testChat.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1 ${
                        m.role === 'user'
                          ? 'bg-[#ef1d34]/20 border border-[#ef1d34]/40 text-white'
                          : 'bg-[#120d17] border border-white/[0.08] text-[#ece6f2]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      {m.meta && <p className="text-[10px] text-[#9d92a8] font-mono">{m.meta}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleRunTest} className="flex gap-2">
            <input
              type="text"
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              placeholder="Test how your AI bot responds..."
              className="flex-1 h-10 px-3.5 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <button
              type="submit"
              disabled={testing || !testPrompt.trim()}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testing ? 'Thinking...' : 'Test'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export const BotLabSection: React.FC = () => {
  const [mode, setMode] = useState<'command' | 'ai' | 'welcome' | 'workflow'>('command');
  const [input, setInput] = useState('.ping');
  const [presetName, setPresetName] = useState('');
  const [workflowId, setWorkflowId] = useState('');
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [configs, setConfigs] = useState<BotLabTestConfig[]>([]);
  const [logs, setLogs] = useState<BotLabRunLog[]>([]);
  const [running, setRunning] = useState(false);

  const loadLab = async () => {
    const [labRes, wfRes] = await Promise.all([
      platformApi('/api/platform/lab/configs'),
      platformApi('/api/platform/workflows'),
    ]);
    if (labRes.ok) {
      setConfigs(labRes.data.configs || []);
      setLogs(labRes.data.logs || []);
    }
    if (wfRes.ok && Array.isArray(wfRes.data?.workflows)) {
      setWorkflows(wfRes.data.workflows);
      if (wfRes.data.workflows[0] && !workflowId) {
        setWorkflowId(wfRes.data.workflows[0].id);
      }
    }
  };

  useEffect(() => {
    void loadLab();
  }, []);

  const handleRunSandbox = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    const res = await platformApi('/api/platform/lab/run', {
      method: 'POST',
      body: JSON.stringify({ mode, input, workflowId: mode === 'workflow' ? workflowId : undefined }),
    });
    setRunning(false);
    if (res.ok && res.data?.logs) {
      setLogs(res.data.logs);
    }
  };

  const handleSavePreset = async () => {
    if (!presetName.trim()) return;
    const res = await platformApi('/api/platform/lab/configs', {
      method: 'POST',
      body: JSON.stringify({
        name: presetName.trim(),
        mode,
        input,
        workflowId: mode === 'workflow' ? workflowId : undefined,
      }),
    });
    if (res.ok) {
      setConfigs(res.data.configs || []);
      setPresetName('');
    }
  };

  const handleDeletePreset = async (id: string) => {
    const res = await platformApi(`/api/platform/lab/configs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) setConfigs(res.data.configs || []);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] overflow-hidden grid lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 p-5 sm:p-6 space-y-2">
          <div className="flex items-center gap-2 text-xs text-[#ec4899] font-semibold">
            <FlaskConical className="w-4 h-4" />
            <span>ISOLATED SANDBOX ENVIRONMENT</span>
          </div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Bot Lab</h1>
          <p className="text-xs sm:text-sm text-[#9d92a8]">
            Simulate commands, welcome templates, AI responses, and automation triggers safely without sending anything to production WhatsApp chats.
          </p>
        </div>
        <div className="lg:col-span-5 h-36 lg:h-40 relative">
          <img
            src="/src/assets/images/sayron_lab_showcase_1795533747585.jpg"
            alt="SAYRON MD Bot Lab"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0c0810] via-[#0c0810]/30 to-transparent" />
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 space-y-4">
          <form onSubmit={handleRunSandbox} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['command', 'Command'],
                  ['ai', 'AI Reply'],
                  ['welcome', 'Welcome Card'],
                  ['workflow', 'Workflow Rule'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`h-9 rounded-xl border text-xs font-semibold ${
                    mode === m
                      ? 'border-[#ec4899] bg-[#ec4899]/15 text-white'
                      : 'border-white/[0.08] bg-[#120d17] text-[#9d92a8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'workflow' && workflows.length > 0 && (
              <select
                value={workflowId}
                onChange={(e) => setWorkflowId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              >
                {workflows.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.triggerType})
                  </option>
                ))}
              </select>
            )}

            <textarea
              rows={3}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'command'
                  ? 'e.g. .ping or .menu'
                  : mode === 'welcome'
                  ? 'Enter simulated customer name...'
                  : 'Enter simulated incoming WhatsApp message...'
              }
              className="w-full p-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs font-mono text-white"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name to save..."
                  className="flex-1 h-9 px-3 rounded-lg border border-white/[0.1] bg-[#120d17] text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => void handleSavePreset()}
                  className="h-9 px-3 rounded-lg border border-white/[0.1] bg-white/[0.05] text-xs text-white inline-flex items-center gap-1"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save Preset</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={running}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{running ? 'Running...' : 'Run Simulation'}</span>
              </button>
            </div>
          </form>

          {/* Saved Presets */}
          {configs.length > 0 && (
            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              <p className="text-xs font-semibold text-[#9d92a8]">Saved Lab Presets</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {configs.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-white/[0.07] bg-[#120d17] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMode(c.mode);
                        setInput(c.input);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="font-semibold text-white truncate">{c.name}</p>
                      <p className="text-[11px] text-[#8f839c] truncate">
                        {c.mode} · {c.input}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePreset(c.id)}
                      className="text-[#8f839c] hover:text-[#ef1d34]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sandbox Logs */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">Sandbox Execution Logs</h2>
          <div className="space-y-2.5 max-h-[430px] overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-xs text-[#7f748b]">Run a simulation to inspect output & timing.</p>
            ) : (
              logs.map((l) => (
                <div
                  key={l.id}
                  className="rounded-xl border border-white/[0.07] bg-[#120d17] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span
                      className={`font-semibold uppercase ${
                        l.status === 'SUCCESS' ? 'text-emerald-300' : 'text-[#ef1d34]'
                      }`}
                    >
                      {l.mode} · {l.status}
                    </span>
                    <span className="text-[#7f748b] font-mono tabular-nums">
                      {l.durationMs}ms · {formatTimeAgo(l.timestamp)}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#9d92a8]">Input: {l.input}</p>
                  <p className="whitespace-pre-wrap text-white bg-black/30 rounded-lg p-2">
                    {l.output}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
