import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  BookOpen,
  Terminal,
  Upload,
  Lock,
  Bot,
  Rocket,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  BusinessKnowledge,
  ProductItem,
  FaqItem,
  SessionSummary,
  BotInstanceConfig,
  NavSectionId,
} from '../../types.ts';
import {
  platformApi,
  getOrCreateClientId,
  getOrCreateOwnerToken,
} from './shared.ts';

interface BotSettingsSectionProps {
  sessions: SessionSummary[];
  selectedSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onNavigate: (section: NavSectionId) => void;
}

export const BotSettingsSection: React.FC<BotSettingsSectionProps> = ({
  sessions,
  selectedSessionId,
  onSelectSession,
  onNavigate,
}) => {
  const activeSession =
    sessions.find((s) => s.sessionId === selectedSessionId) || sessions[0] || null;
  const activeSessionId = activeSession?.sessionId || null;

  const [settings, setSettings] = useState<BotInstanceConfig | null>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<BotInstanceConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPic, setUploadingPic] = useState(false);
  const [picVersion, setPicVersion] = useState<number>(() => Date.now());
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const picInputRef = useRef<HTMLInputElement>(null);

  const clientId = getOrCreateClientId();
  const ownerToken = getOrCreateOwnerToken();

  const loadSettings = async (sid: string) => {
    setLoading(true);
    setStatusMsg(null);
    const qs = `clientId=${encodeURIComponent(clientId)}&ownerToken=${encodeURIComponent(ownerToken)}`;
    const res = await platformApi(`/api/platform/bots/${encodeURIComponent(sid)}/config?${qs}`);
    setLoading(false);
    if (res.ok && res.data?.config) {
      setSettings(res.data.config);
      setInitialSnapshot(res.data.config);
      setPicVersion(Date.now());
    } else {
      setSettings(null);
      setStatusMsg({ type: 'err', text: res.data?.error || 'Could not load bot settings.' });
    }
  };

  useEffect(() => {
    if (activeSessionId) {
      void loadSettings(activeSessionId);
    } else {
      setSettings(null);
      setInitialSnapshot(null);
    }
  }, [activeSessionId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || !activeSessionId) return;
    if (!settings.botName || settings.botName.trim().length < 2) {
      setStatusMsg({ type: 'err', text: 'Bot Name must be at least 2 characters.' });
      return;
    }
    if (!settings.prefix || settings.prefix.trim().length > 3) {
      setStatusMsg({ type: 'err', text: 'Command prefix must be 1 to 3 characters.' });
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    const res = await platformApi(
      `/api/platform/bots/${encodeURIComponent(activeSessionId)}/config`,
      {
        method: 'POST',
        body: JSON.stringify({ ...settings, clientId, ownerToken }),
      }
    );
    setSaving(false);
    if (!res.ok) {
      setStatusMsg({ type: 'err', text: res.data?.error || 'Failed to save your bot settings.' });
    } else {
      setSettings(res.data.config);
      setInitialSnapshot(res.data.config);
      setStatusMsg({
        type: 'ok',
        text: `Saved settings for ${res.data.config.botName}. Only your bot was updated.`,
      });
    }
  };

  const handleUploadTopPic = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSessionId) return;
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setStatusMsg({ type: 'err', text: 'Please select a PNG, JPG, or WEBP image.' });
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatusMsg({ type: 'err', text: 'Image must be under 5 MB.' });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const imageBase64 = String(reader.result || '');
      setUploadingPic(true);
      setStatusMsg(null);
      const res = await platformApi(
        `/api/platform/bots/${encodeURIComponent(activeSessionId)}/menu-image`,
        {
          method: 'POST',
          body: JSON.stringify({ imageBase64, clientId, ownerToken }),
        }
      );
      setUploadingPic(false);
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: res.data?.error || 'Failed to update top menu pic.' });
      } else {
        setSettings(res.data.config);
        setInitialSnapshot(res.data.config);
        setPicVersion(Date.now());
        setStatusMsg({
          type: 'ok',
          text: 'Your bot top menu pic updated! Send .menu on WhatsApp to preview it.',
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetTopPic = async () => {
    if (!activeSessionId) return;
    setUploadingPic(true);
    setStatusMsg(null);
    const res = await platformApi(
      `/api/platform/bots/${encodeURIComponent(activeSessionId)}/menu-image`,
      {
        method: 'POST',
        body: JSON.stringify({ reset: true, clientId, ownerToken }),
      }
    );
    setUploadingPic(false);
    if (res.ok && res.data?.config) {
      setSettings(res.data.config);
      setInitialSnapshot(res.data.config);
      setPicVersion(Date.now());
      setStatusMsg({ type: 'ok', text: 'Your bot top menu pic was reset to default.' });
    } else {
      setStatusMsg({ type: 'err', text: res.data?.error || 'Failed to reset top menu pic.' });
    }
  };

  const handleReset = () => {
    if (!initialSnapshot) return;
    setSettings({ ...initialSnapshot });
    setStatusMsg({ type: 'ok', text: 'Reverted unsaved form changes.' });
  };

  if (sessions.length === 0) {
    return (
      <div className="rounded-2xl border border-[#ef1d34]/30 bg-[#0c0810] p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#ef1d34]/15 border border-[#ef1d34]/40 flex items-center justify-center">
          <Bot className="w-7 h-7 text-[#ff5888]" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h1 className="font-['Orbitron'] text-xl font-bold text-white">Pair Your Bot First</h1>
          <p className="text-xs text-[#9d92a8]">
            Every user&apos;s Bot Name, Top Menu Picture, and Settings are strictly isolated per linked WhatsApp bot. Pair your number first to customize your own bot.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('deploy')}
          className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-2"
        >
          <Rocket className="w-4 h-4" />
          <span>Deploy / Pair Your Bot</span>
        </button>
      </div>
    );
  }

  if (loading || !settings) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-8 text-xs text-[#9d92a8]">
        Loading your bot settings...
      </div>
    );
  }

  const menuPicUrl = `/api/platform/bots/${encodeURIComponent(
    activeSessionId!
  )}/menu-image?clientId=${encodeURIComponent(clientId)}&ownerToken=${encodeURIComponent(
    ownerToken
  )}&v=${picVersion}`;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Bot Settings</h1>
          <p className="text-sm text-[#9d92a8]">
            Customize only your own bot&apos;s name, top menu picture, prefix, mode, and guards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeSessionId || ''}
            onChange={(e) => onSelectSession(e.target.value)}
            aria-label="Select your bot"
            className="h-10 px-3 rounded-xl border border-[#ef1d34]/40 bg-[#140914] text-xs font-medium text-white"
          >
            {sessions.map((s) => (
              <option key={s.sessionId} value={s.sessionId}>
                {s.connectedName || 'My Bot'} ({s.connectedPhone}) •{' '}
                {s.status === 'connected' ? 'Online' : 'Offline'}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="h-10 px-4 rounded-xl border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save My Bot'}</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border p-3.5 text-xs flex items-center gap-2 ${
            statusMsg.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-[#ef1d34]/40 bg-[#ef1d34]/10 text-[#ffb4bd]'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Top Menu Picture & Locked Channel Notice */}
      <div className="rounded-2xl border border-[#ef1d34]/30 bg-[#0c0810] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-24 h-24 rounded-xl overflow-hidden border border-[#ef1d34]/40 bg-[#150814] shrink-0 flex items-center justify-center">
            <img
              src={menuPicUrl}
              alt="Top menu banner preview"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#ff5888]" />
              <h2 className="font-['Orbitron'] text-sm font-bold text-white">
                Top Menu Picture
              </h2>
            </div>
            <p className="text-xs text-[#9d92a8] max-w-md">
              Yeh picture aapke bot ki <span className="text-white font-mono">.menu</span> card ke top par show hogi. Sirf aapka apna bot update hoga.
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1">
              <Lock className="w-3 h-3 shrink-0" />
              <span>Official Channel JID is locked and cannot be modified.</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={picInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUploadTopPic}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingPic}
            onClick={() => picInputRef.current?.click()}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploadingPic ? 'Uploading...' : 'Change Top Pic'}</span>
          </button>
          {Boolean(settings.menuImage) && (
            <button
              type="button"
              disabled={uploadingPic}
              onClick={handleResetTopPic}
              className="h-10 px-3.5 rounded-xl border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Use Default Pic</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Identity & Access */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 space-y-4">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">
            Your Bot Identity & Mode
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-[#d4c8e0]">Bot Name</label>
              <input
                type="text"
                maxLength={40}
                value={settings.botName || ''}
                onChange={(e) => setSettings({ ...settings, botName: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#d4c8e0]">Command Prefix</label>
              <input
                type="text"
                maxLength={3}
                value={settings.prefix || '.'}
                onChange={(e) => setSettings({ ...settings, prefix: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm font-mono text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#d4c8e0]">Bot Scope Mode</label>
              <select
                value={settings.botMode || 'public'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    botMode: e.target.value as BotInstanceConfig['botMode'],
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white"
              >
                <option value="public">Public (Everyone)</option>
                <option value="private">Private / Self Only</option>
                <option value="self">Owner Self-Chat Only</option>
                <option value="maintenance">Maintenance Notice</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#d4c8e0]">Presence Indicator</label>
              <select
                value={settings.presenceMode || 'available'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    presenceMode: e.target.value as BotInstanceConfig['presenceMode'],
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-sm text-white"
              >
                <option value="available">Always Online</option>
                <option value="composing">Typing Composing</option>
                <option value="paused">Idle / Paused</option>
                <option value="unavailable">Stealth Offline</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#d4c8e0]">Bot Status Bio</label>
            <input
              type="text"
              maxLength={200}
              value={settings.botBio || ''}
              onChange={(e) => setSettings({ ...settings, botBio: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#d4c8e0]">Menu Title Header</label>
            <input
              type="text"
              maxLength={40}
              placeholder={settings.botName || 'SAYRON MD'}
              value={settings.menuTitle || ''}
              onChange={(e) => setSettings({ ...settings, menuTitle: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
          </div>
        </div>

        {/* Automation & Protection Switches */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 sm:p-6 space-y-4">
          <h2 className="font-['Orbitron'] text-sm font-bold text-white">
            Your Bot Automation & Guards
          </h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between p-3.5 rounded-xl border border-white/[0.08] bg-[#120d17] cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">AI Auto-Reply</p>
                <p className="text-[11px] text-[#8f839c]">Respond to DMs with Gemini AI</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.aiEnabled)}
                onChange={(e) => setSettings({ ...settings, aiEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#ef1d34]"
              />
            </label>

            {(
              [
                ['typingIndicator', 'Typing Indicator', 'Show composing status before reply'],
                ['autoRead', 'Auto Read Messages', 'Mark incoming messages blue tick'],
                ['autoReact', 'Auto React Emoji', 'React cleanly on interactions'],
                ['antiDelete', 'Anti-Delete Shield', 'Recover deleted messages'],
                ['antiVv', 'View-Once Capture', 'Save once-viewable media on demand'],
                ['autoStatusView', 'Auto View Status', 'Watch contacts status stories'],
                ['autoStatusLike', 'Auto Like Status', 'Send heart emoji on watched status'],
                ['alwaysOnline', '24/7 Cloud Heartbeat', 'Keep socket presence warm'],
                ['maintenanceMode', 'Maintenance Mode', 'Pause commands & show notice'],
              ] as Array<[keyof BotInstanceConfig, string, string]>
            ).map(([key, title, desc]) => (
              <label
                key={key}
                className="flex items-center justify-between p-3.5 rounded-xl border border-white/[0.08] bg-[#120d17] cursor-pointer"
              >
                <div className="pr-2">
                  <p className="text-xs font-semibold text-white">{title}</p>
                  <p className="text-[11px] text-[#8f839c]">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })}
                  className="w-4 h-4 accent-[#ef1d34]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
};

export const KnowledgeBaseSection: React.FC = () => {
  const [business, setBusiness] = useState<BusinessKnowledge | null>(null);
  const [customCmds, setCustomCmds] = useState<any[]>([]);
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [cmdName, setCmdName] = useState('');
  const [cmdResp, setCmdResp] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const loadKnowledge = async () => {
    const res = await platformApi('/api/platform/knowledge');
    if (res.ok && res.data?.business) {
      setBusiness(res.data.business);
      setCustomCmds(res.data.customCommands || []);
    }
  };

  useEffect(() => {
    void loadKnowledge();
  }, []);

  const saveBusiness = async (updated: BusinessKnowledge, msg: string) => {
    const res = await platformApi('/api/platform/knowledge', {
      method: 'POST',
      body: JSON.stringify(updated),
    });
    if (res.ok && res.data?.business) {
      setBusiness(res.data.business);
      setNotice(msg);
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business || !newFaqQ.trim() || !newFaqA.trim()) return;
    const item: FaqItem = {
      id: `faq-${Date.now()}`,
      question: newFaqQ.trim(),
      answer: newFaqA.trim(),
    };
    await saveBusiness({ ...business, faqs: [item, ...business.faqs] }, 'FAQ added.');
    setNewFaqQ('');
    setNewFaqA('');
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!business || !newProdName.trim()) return;
    const prod: ProductItem = {
      id: `prod-${Date.now()}`,
      name: newProdName.trim(),
      price: newProdPrice.trim() || 'Contact for pricing',
      description: newProdDesc.trim() || 'Digital service item',
      features: ['Instant Delivery'],
      availability: 'Available',
      paymentMethods: 'JazzCash / EasyPaisa / Bank',
      deliveryMethod: 'WhatsApp',
      supportInfo: business.contactNumbers || 'Support Team',
      category: 'Catalog',
    };
    await saveBusiness({ ...business, products: [prod, ...business.products] }, 'Product added.');
    setNewProdName('');
    setNewProdPrice('');
    setNewProdDesc('');
  };

  const handleAddCustomCmd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdName.trim() || !cmdResp.trim()) return;
    const res = await platformApi('/api/platform/commands/custom', {
      method: 'POST',
      body: JSON.stringify({ name: cmdName.trim(), response: cmdResp.trim() }),
    });
    if (res.ok) {
      setCustomCmds(res.data.customCommands || []);
      setCmdName('');
      setCmdResp('');
      setNotice('Custom command saved.');
    }
  };

  const handleDeleteCustomCmd = async (id: string) => {
    const res = await platformApi(`/api/platform/commands/custom/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) setCustomCmds(res.data.customCommands || []);
  };

  if (!business) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-8 text-xs text-[#9d92a8]">
        Loading knowledge base...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Knowledge Base</h1>
          <p className="text-sm text-[#9d92a8]">
            Maintain business FAQs, product catalog, and custom WhatsApp commands synced with your AI Bot Brain
          </p>
        </div>
        {notice && (
          <span className="text-xs text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{notice}</span>
          </span>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* FAQs Manager */}
        <div className="lg:col-span-6 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#ec4899]" />
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">FAQ Knowledge Entries</h2>
          </div>

          <form onSubmit={handleAddFaq} className="space-y-2.5">
            <input
              type="text"
              value={newFaqQ}
              onChange={(e) => setNewFaqQ(e.target.value)}
              placeholder="Customer question (e.g., How do I renew my plan?)"
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <textarea
              rows={2}
              value={newFaqA}
              onChange={(e) => setNewFaqA(e.target.value)}
              placeholder="Official AI answer..."
              className="w-full p-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add FAQ</span>
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {business.faqs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-xl border border-white/[0.07] bg-[#120d17] p-3 flex items-start justify-between gap-2"
              >
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-white">{faq.question}</p>
                  <p className="text-[#9d92a8]">{faq.answer}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void saveBusiness(
                      { ...business, faqs: business.faqs.filter((f) => f.id !== faq.id) },
                      'FAQ deleted.'
                    )
                  }
                  className="text-[#8f839c] hover:text-[#ef1d34] p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Commands & Product Catalog */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#ef1d34]" />
              <h2 className="font-['Orbitron'] text-sm font-bold text-white">Custom Bot Commands</h2>
            </div>

            <form onSubmit={handleAddCustomCmd} className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={cmdName}
                onChange={(e) => setCmdName(e.target.value)}
                placeholder="trigger (no dot)"
                className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs font-mono text-white"
              />
              <input
                type="text"
                value={cmdResp}
                onChange={(e) => setCmdResp(e.target.value)}
                placeholder="Reply text when triggered"
                className="sm:col-span-2 h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <button
                type="submit"
                className="sm:col-span-3 h-9 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Command</span>
              </button>
            </form>

            <div className="space-y-2 max-h-40 overflow-y-auto">
              {customCmds.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-white/[0.07] bg-[#120d17] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-[#ec4899]">.{c.name}</span>
                    <span className="text-[#9d92a8] ml-2 truncate">{c.response}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCustomCmd(c.id)}
                    className="text-[#8f839c] hover:text-[#ef1d34]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">Products & Services</h2>
            <form onSubmit={handleAddProduct} className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={newProdName}
                onChange={(e) => setNewProdName(e.target.value)}
                placeholder="Service / Product Name"
                className="h-9 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <input
                type="text"
                value={newProdPrice}
                onChange={(e) => setNewProdPrice(e.target.value)}
                placeholder="Price (e.g., PKR 1,500)"
                className="h-9 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <input
                type="text"
                value={newProdDesc}
                onChange={(e) => setNewProdDesc(e.target.value)}
                placeholder="Short summary..."
                className="sm:col-span-2 h-9 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <button
                type="submit"
                className="sm:col-span-2 h-9 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white"
              >
                Add Product Item
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
