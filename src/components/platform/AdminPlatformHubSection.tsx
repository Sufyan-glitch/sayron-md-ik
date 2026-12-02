import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Crown,
  LifeBuoy,
  Package,
  Megaphone,
  Flag,
  Sliders,
  CheckCircle2,
  XCircle,
  Ban,
  ShieldCheck,
  Send,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  PlatformUserPublic,
  PlatformSlotLimits,
  SubscriptionRequest,
  SupportTicket,
  PluginItem,
  CommunityReport,
  CommunityPost,
} from '../../types.ts';

interface AdminPlatformHubSectionProps {
  token: string;
  onNotify: (msg: string, isErr?: boolean) => void;
}

export const AdminPlatformHubSection: React.FC<AdminPlatformHubSectionProps> = ({
  token,
  onNotify,
}) => {
  const [users, setUsers] = useState<PlatformUserPublic[]>([]);
  const [slotLimits, setSlotLimits] = useState<PlatformSlotLimits>({
    freeMaxBots: 2,
    premiumMaxBots: 8,
    freeMaxWorkflows: 5,
    premiumMaxWorkflows: 50,
    freeMaxPlugins: 4,
    premiumMaxPlugins: 20,
    maxSessionsPerServer: 25,
  });
  const [subscriptions, setSubscriptions] = useState<SubscriptionRequest[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [plugins, setPlugins] = useState<PluginItem[]>([]);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [announcements, setAnnouncements] = useState<CommunityPost[]>([]);

  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [pluginName, setPluginName] = useState('');
  const [pluginCategory, setPluginCategory] = useState<PluginItem['category']>('Automation');
  const [pluginDesc, setPluginDesc] = useState('');

  const adminCall = useCallback(
    async (url: string, opts?: RequestInit) => {
      try {
        const res = await fetch(url, {
          ...opts,
          headers: {
            'Content-Type': 'application/json',
            'x-admin-token': token,
            ...(opts?.headers || {}),
          },
        });
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, data };
      } catch {
        return { ok: false, data: { error: 'Unable to reach the server right now.' } };
      }
    },
    [token]
  );

  const loadOverview = useCallback(async () => {
    const { ok, data } = await adminCall('/api/admin/platform/overview');
    if (ok) {
      setUsers(data.users || []);
      if (data.slotLimits) setSlotLimits(data.slotLimits);
      setSubscriptions(data.subscriptionRequests || []);
      setTickets(data.tickets || []);
      setPlugins(data.plugins || []);
      setReports(data.reports || []);
      setAnnouncements(data.announcements || []);
    }
  }, [adminCall]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSaveSlots = async (e: React.FormEvent) => {
    e.preventDefault();
    const { ok, data } = await adminCall('/api/admin/platform/slot-limits', {
      method: 'POST',
      body: JSON.stringify(slotLimits),
    });
    if (ok) {
      setSlotLimits(data.slotLimits);
      onNotify('Platform slot limits updated.');
    } else {
      onNotify(data.error || 'Failed to update slot limits', true);
    }
  };

  const handleSuspendUser = async (userId: string, suspended: boolean) => {
    const { ok, data } = await adminCall(`/api/admin/platform/users/${userId}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ suspended }),
    });
    if (ok) {
      onNotify(`Account ${suspended ? 'suspended' : 'restored'}.`);
      void loadOverview();
    } else {
      onNotify(data.error || 'Action failed', true);
    }
  };

  const handleResolveSubscription = async (id: string, status: 'approved' | 'rejected') => {
    const { ok, data } = await adminCall(`/api/admin/platform/subscriptions/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    if (ok) {
      onNotify(`Upgrade request ${status}.`);
      void loadOverview();
    } else {
      onNotify(data.error || 'Failed', true);
    }
  };

  const handleTicketReply = async (id: string, closeTicket = false) => {
    const msg = replyText[id]?.trim() || (closeTicket ? 'Marked resolved by Admin.' : '');
    if (!msg) return;
    const { ok, data } = await adminCall(`/api/admin/platform/tickets/${id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message: msg, status: closeTicket ? 'resolved' : 'in_progress' }),
    });
    if (ok) {
      setReplyText((prev) => ({ ...prev, [id]: '' }));
      onNotify('Ticket updated.');
      void loadOverview();
    } else {
      onNotify(data.error || 'Reply failed', true);
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;
    const { ok, data } = await adminCall('/api/admin/platform/announcements', {
      method: 'POST',
      body: JSON.stringify({ title: annTitle.trim(), content: annContent.trim() }),
    });
    if (ok) {
      setAnnTitle('');
      setAnnContent('');
      onNotify('Official announcement published.');
      void loadOverview();
    } else {
      onNotify(data.error || 'Failed to publish announcement', true);
    }
  };

  const handleDeletePost = async (postId: string) => {
    const { ok } = await adminCall(`/api/admin/platform/community/posts/${postId}`, {
      method: 'DELETE',
    });
    if (ok) {
      onNotify('Post removed.');
      void loadOverview();
    }
  };

  const handleResolveReport = async (reportId: string, removePost: boolean) => {
    const { ok } = await adminCall(`/api/admin/platform/reports/${reportId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ removePost }),
    });
    if (ok) {
      onNotify(removePost ? 'Post removed & report resolved.' : 'Report dismissed.');
      void loadOverview();
    }
  };

  const handleAddPlugin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pluginName.trim() || !pluginDesc.trim()) return;
    const { ok, data } = await adminCall('/api/admin/platform/plugins', {
      method: 'POST',
      body: JSON.stringify({
        name: pluginName.trim(),
        category: pluginCategory,
        description: pluginDesc.trim(),
        trusted: true,
      }),
    });
    if (ok) {
      setPluginName('');
      setPluginDesc('');
      onNotify('Plugin listing added to Marketplace.');
      void loadOverview();
    } else {
      onNotify(data.error || 'Failed to add plugin', true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-mono font-bold text-white">Platform Governance Hub</h2>
        <p className="text-xs font-mono text-slate-400">
          Manage registered accounts, bot slot limits, upgrade verification, tickets, marketplace plugins, announcements, and moderation reports
        </p>
      </div>

      {/* SLOT LIMITS & ANNOUNCEMENTS */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveSlots}
          className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
            <Sliders className="w-4 h-4" />
            <span>BOT SLOT & SERVER CAPACITY LIMITS</span>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 text-xs font-mono">
            <label className="space-y-1">
              <span className="text-slate-400">Free Max Bots</span>
              <input
                type="number"
                min={1}
                value={slotLimits.freeMaxBots}
                onChange={(e) =>
                  setSlotLimits({ ...slotLimits, freeMaxBots: Number(e.target.value) || 1 })
                }
                className="w-full h-9 px-2.5 rounded-lg bg-black/50 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Premium Max Bots</span>
              <input
                type="number"
                min={2}
                value={slotLimits.premiumMaxBots}
                onChange={(e) =>
                  setSlotLimits({ ...slotLimits, premiumMaxBots: Number(e.target.value) || 2 })
                }
                className="w-full h-9 px-2.5 rounded-lg bg-black/50 border border-slate-700 text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Max / Server Node</span>
              <input
                type="number"
                min={1}
                value={slotLimits.maxSessionsPerServer}
                onChange={(e) =>
                  setSlotLimits({
                    ...slotLimits,
                    maxSessionsPerServer: Number(e.target.value) || 1,
                  })
                }
                className="w-full h-9 px-2.5 rounded-lg bg-black/50 border border-slate-700 text-white"
              />
            </label>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold cursor-pointer"
          >
            Save Slot Limits
          </button>
        </form>

        <form
          onSubmit={handlePublishAnnouncement}
          className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-pink-300">
            <Megaphone className="w-4 h-4" />
            <span>PUBLISH COMMUNITY ANNOUNCEMENT</span>
          </div>
          <input
            type="text"
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement headline..."
            className="w-full h-9 px-3 rounded-lg bg-black/50 border border-slate-700 text-xs text-white"
          />
          <textarea
            rows={2}
            value={annContent}
            onChange={(e) => setAnnContent(e.target.value)}
            placeholder="Message to display in Community Announcements..."
            className="w-full p-2.5 rounded-lg bg-black/50 border border-slate-700 text-xs text-white"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-mono font-bold cursor-pointer"
          >
            Publish Announcement
          </button>
          {announcements.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-slate-800 max-h-24 overflow-y-auto">
              {announcements.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="truncate">{a.title}</span>
                  <button
                    type="button"
                    onClick={() => void handleDeletePost(a.id)}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* ACCOUNTS & SUBSCRIPTIONS */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-cyan-300">
            <Users className="w-4 h-4" />
            <span>REGISTERED PLATFORM ACCOUNTS ({users.length})</span>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {users.length === 0 ? (
              <p className="text-xs font-mono text-slate-500">No platform accounts registered yet.</p>
            ) : (
              users.map((u) => (
                <div
                  key={u.id}
                  className="rounded-lg bg-black/40 border border-slate-800 p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">
                      {u.name} <span className="text-cyan-400 font-mono">({u.plan})</span>
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">{u.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSuspendUser(u.id, !u.suspended)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer ${
                      u.suspended
                        ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-500/40'
                        : 'bg-rose-900/50 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    {u.suspended ? <ShieldCheck className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                    <span>{u.suspended ? 'Restore' : 'Suspend'}</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-300">
            <Crown className="w-4 h-4" />
            <span>SUBSCRIPTION UPGRADE VERIFICATIONS ({subscriptions.length})</span>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {subscriptions.length === 0 ? (
              <p className="text-xs font-mono text-slate-500">No subscription upgrade requests.</p>
            ) : (
              subscriptions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg bg-black/40 border border-slate-800 p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{s.userEmail}</span>
                    <span className="font-mono text-amber-300">{s.status}</span>
                  </div>
                  <p className="font-mono text-[11px] text-slate-400">
                    {s.paymentMethod} · Ref: {s.referenceCode}
                  </p>
                  {s.status === 'pending_verification' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleResolveSubscription(s.id, 'approved')}
                        className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-mono text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleResolveSubscription(s.id, 'rejected')}
                        className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-600 text-white font-mono text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* SUPPORT TICKETS & PLUGIN LISTINGS */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-indigo-300">
            <LifeBuoy className="w-4 h-4" />
            <span>SUPPORT TICKETS ({tickets.length})</span>
          </div>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {tickets.length === 0 ? (
              <p className="text-xs font-mono text-slate-500">No support tickets found.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="rounded-lg bg-black/40 border border-slate-800 p-3 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-white">{t.subject}</span>
                    <span className="font-mono text-cyan-400">{t.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    From {t.userName} · {t.replies[t.replies.length - 1]?.message || ''}
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyText[t.id] || ''}
                      onChange={(e) => setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="Admin reply..."
                      className="flex-1 h-8 px-2.5 rounded bg-slate-950 border border-slate-700 text-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleTicketReply(t.id, false)}
                      className="px-2.5 rounded bg-cyan-700 text-white text-[11px] font-mono inline-flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleTicketReply(t.id, true)}
                      className="px-2.5 rounded bg-emerald-700 text-white text-[11px] font-mono"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-300">
            <Package className="w-4 h-4" />
            <span>PLUGIN LISTINGS ({plugins.length}) & MODERATION REPORTS ({reports.length})</span>
          </div>

          <form onSubmit={handleAddPlugin} className="grid sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={pluginName}
              onChange={(e) => setPluginName(e.target.value)}
              placeholder="Plugin Name"
              className="h-8 px-2.5 rounded bg-black/50 border border-slate-700 text-xs text-white"
            />
            <select
              value={pluginCategory}
              onChange={(e) => setPluginCategory(e.target.value as PluginItem['category'])}
              className="h-8 px-2.5 rounded bg-black/50 border border-slate-700 text-xs text-white"
            >
              <option value="Security">Security</option>
              <option value="Automation">Automation</option>
              <option value="Media">Media</option>
              <option value="AI & CRM">AI & CRM</option>
              <option value="Group Ops">Group Ops</option>
            </select>
            <button
              type="submit"
              className="h-8 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-mono font-bold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3 h-3" /> Add Plugin
            </button>
            <input
              type="text"
              value={pluginDesc}
              onChange={(e) => setPluginDesc(e.target.value)}
              placeholder="Verified plugin description..."
              className="sm:col-span-3 h-8 px-2.5 rounded bg-black/50 border border-slate-700 text-xs text-white"
            />
          </form>

          {reports.filter((r) => r.status === 'open').length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-800">
              {reports
                .filter((r) => r.status === 'open')
                .map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-lg bg-rose-950/30 border border-rose-500/40 p-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-rose-200 font-semibold flex items-center gap-1">
                        <Flag className="w-3 h-3" /> {rep.reason}
                      </p>
                      <p className="text-[11px] text-slate-400">Post ID: {rep.postId}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleResolveReport(rep.id, true)}
                        className="px-2 py-1 rounded bg-rose-700 text-white text-[11px] font-mono"
                      >
                        Remove Post
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleResolveReport(rep.id, false)}
                        className="px-2 py-1 rounded bg-slate-700 text-white text-[11px] font-mono"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
