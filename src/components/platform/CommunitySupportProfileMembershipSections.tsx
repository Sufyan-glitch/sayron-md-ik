import React, { useState, useEffect } from 'react';
import {
  Users,
  Heart,
  MessageSquare,
  Flag,
  Send,
  LifeBuoy,
  UserCircle2,
  Crown,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Plus,
} from 'lucide-react';
import type {
  CommunityPost,
  SupportTicket,
  PlatformUserPublic,
  PlatformSlotLimits,
  SubscriptionRequest,
} from '../../types.ts';
import {
  platformApi,
  setStoredUserToken,
  getOrCreateClientId,
  getOrCreateOwnerToken,
  formatTimeAgo,
} from './shared.ts';

export const CommunitySection: React.FC = () => {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [guidelines, setGuidelines] = useState<string[]>([]);
  const [filter, setFilter] = useState<'all' | CommunityPost['type']>('all');
  const [category, setCategory] = useState<'showcase' | 'tutorial' | 'feedback'>('showcase');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [botTag, setBotTag] = useState('');
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const loadCommunity = async () => {
    const res = await platformApi('/api/platform/community');
    if (res.ok) {
      setPosts(res.data.posts || []);
      setGuidelines(res.data.guidelines || []);
    }
  };

  useEffect(() => {
    void loadCommunity();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const res = await platformApi('/api/platform/community/posts', {
      method: 'POST',
      body: JSON.stringify({ type: category, title, content, botShowcaseName: botTag }),
    });
    if (res.ok) {
      setPosts(res.data.posts || []);
      setTitle('');
      setContent('');
      setBotTag('');
      setNotice('Community post published.');
    }
  };

  const handleLike = async (postId: string) => {
    const res = await platformApi(`/api/platform/community/posts/${encodeURIComponent(postId)}/like`, {
      method: 'POST',
    });
    if (res.ok && res.data?.post) {
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.data.post : p)));
    }
  };

  const handleComment = async (postId: string) => {
    const txt = commentMap[postId]?.trim();
    if (!txt) return;
    const res = await platformApi(
      `/api/platform/community/posts/${encodeURIComponent(postId)}/comment`,
      {
        method: 'POST',
        body: JSON.stringify({ text: txt }),
      }
    );
    if (res.ok && res.data?.post) {
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.data.post : p)));
      setCommentMap((prev) => ({ ...prev, [postId]: '' }));
    }
  };

  const handleReportSubmit = async (postId: string) => {
    if (!reportReason.trim()) return;
    const res = await platformApi('/api/platform/community/report', {
      method: 'POST',
      body: JSON.stringify({ postId, reason: reportReason.trim() }),
    });
    if (res.ok) {
      setReportingPostId(null);
      setReportReason('');
      setNotice('Report sent to moderation queue.');
    }
  };

  const visiblePosts =
    filter === 'all' ? posts : posts.filter((p) => p.type === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Community Hub</h1>
          <p className="text-sm text-[#9d92a8]">
            Explore bot showcases, tutorials, official announcements, and share builder feedback
          </p>
        </div>
        {notice && <span className="text-xs text-emerald-300">{notice}</span>}
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          {/* Publish Post */}
          <form
            onSubmit={handlePublish}
            className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3"
          >
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">Share With Community</h2>
            <div className="grid sm:grid-cols-3 gap-2.5">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              >
                <option value="showcase">Bot Showcase</option>
                <option value="tutorial">Tutorial</option>
                <option value="feedback">Feedback</option>
              </select>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Post headline..."
                className="sm:col-span-2 h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe your workflow, bot setup, tutorial, or suggestion..."
              className="w-full p-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={botTag}
                onChange={(e) => setBotTag(e.target.value)}
                placeholder="Bot tag (optional)"
                className="h-9 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold"
              >
                Publish Post
              </button>
            </div>
          </form>

          {/* Filter Bar */}
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'announcement', 'showcase', 'tutorial', 'feedback'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`h-8 px-3 rounded-lg text-xs font-medium capitalize ${
                  filter === f
                    ? 'bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white'
                    : 'border border-white/[0.08] bg-[#0c0810] text-[#9d92a8]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Posts Feed */}
          <div className="space-y-4">
            {visiblePosts.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#9d92a8]">
                      <strong className="text-white">{p.authorName}</strong> · {p.authorHandle} ·{' '}
                      <span className="capitalize text-[#ec4899]">{p.type}</span>
                      {p.botShowcaseName ? ` · ${p.botShowcaseName}` : ''}
                    </p>
                    <h3 className="text-base font-bold text-white mt-1">{p.title}</h3>
                  </div>
                  <span className="text-[11px] text-[#7f748b]">{formatTimeAgo(p.createdAt)}</span>
                </div>

                <p className="text-xs sm:text-sm text-[#d4c8e0] whitespace-pre-wrap leading-relaxed">
                  {p.content}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => void handleLike(p.id)}
                      className="text-[#d4c8e0] hover:text-[#ec4899] inline-flex items-center gap-1 tabular-nums"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      <span>{p.likes}</span>
                    </button>
                    <span className="text-[#9d92a8] inline-flex items-center gap-1 tabular-nums">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{p.comments.length}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setReportingPostId(reportingPostId === p.id ? null : p.id);
                      setReportReason('');
                    }}
                    className="text-[#8f839c] hover:text-[#ef1d34] inline-flex items-center gap-1"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report</span>
                  </button>
                </div>

                {reportingPostId === p.id && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Reason for reporting to moderators..."
                      className="flex-1 h-9 px-3 rounded-lg border border-[#ef1d34]/40 bg-[#120d17] text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReportSubmit(p.id)}
                      className="h-9 px-3 rounded-lg bg-[#ef1d34] text-white text-xs font-semibold"
                    >
                      Submit Report
                    </button>
                  </div>
                )}

                {p.comments.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {p.comments.map((c) => (
                      <div key={c.id} className="rounded-lg bg-[#120d17] px-3 py-2 text-xs">
                        <strong className="text-white">{c.authorName}:</strong>{' '}
                        <span className="text-[#b5abc0]">{c.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commentMap[p.id] || ''}
                    onChange={(e) =>
                      setCommentMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    placeholder="Write a comment..."
                    className="flex-1 h-9 px-3 rounded-lg border border-white/[0.08] bg-[#120d17] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleComment(p.id)}
                    className="h-9 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white"
                  >
                    Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Guidelines Column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Users className="w-4 h-4 text-[#ec4899]" />
              <h2 className="font-['Orbitron']">Community Guidelines</h2>
            </div>
            <ul className="space-y-2 text-xs text-[#b5abc0]">
              {guidelines.map((g, i) => (
                <li key={i} className="rounded-xl bg-[#120d17] border border-white/[0.06] p-3">
                  {i + 1}. {g}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SupportCenterSection: React.FC<{ user: PlatformUserPublic | null }> = ({ user }) => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicket['category']>('Deployment');
  const [priority, setPriority] = useState<SupportTicket['priority']>('normal');
  const [message, setMessage] = useState('');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const loadTickets = async () => {
    const res = await platformApi('/api/platform/support/tickets');
    if (res.ok) setTickets(res.data.tickets || []);
  };

  useEffect(() => {
    void loadTickets();
  }, [user?.email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await platformApi('/api/platform/support/tickets', {
      method: 'POST',
      body: JSON.stringify({ email: user?.email || email, subject, category, priority, message }),
    });
    if (res.ok) {
      setSubject('');
      setMessage('');
      setNotice(`Ticket ${res.data.ticket?.id} opened.`);
      void loadTickets();
    } else {
      setNotice(res.data?.error || 'Could not submit ticket.');
    }
  };

  const handleReply = async (id: string) => {
    const msg = replyMap[id]?.trim();
    if (!msg) return;
    const res = await platformApi(`/api/platform/support/tickets/${encodeURIComponent(id)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message: msg }),
    });
    if (res.ok) {
      setReplyMap((prev) => ({ ...prev, [id]: '' }));
      void loadTickets();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Support Center</h1>
        <p className="text-sm text-[#9d92a8]">
          Open priority support tickets directly with the SAYRON MD & SUFYAN-X-IK administration desk
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-[#ec4899]" />
            <h2 className="font-['Orbitron'] text-sm font-bold text-white">Submit Ticket</h2>
          </div>

          {!user && (
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your contact email..."
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
          )}

          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ticket subject..."
            className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            >
              <option value="Deployment">Deployment & Pairing</option>
              <option value="View-Once & Media">View-Once & Media</option>
              <option value="Billing & Plan">Membership / Billing</option>
              <option value="Bug Report">Bug Report</option>
              <option value="Feature Request">Feature Request</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            >
              <option value="normal">Normal Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your issue, session ID, or request..."
            className="w-full p-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
          />

          {notice && <p className="text-xs text-emerald-300">{notice}</p>}

          <button
            type="submit"
            className="w-full h-10 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Submit Support Ticket</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {tickets.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-8 text-center text-xs text-[#7f748b]">
              No support tickets opened yet.
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-white text-sm">{t.subject}</p>
                    <p className="text-[#9d92a8]">
                      {t.id} · {t.category} · {t.priority} · <strong className="text-[#ec4899]">{t.status}</strong>
                    </p>
                  </div>
                  <span className="text-[#7f748b]">{formatTimeAgo(t.updatedAt)}</span>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {t.replies.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 text-xs ${
                        m.sender === 'admin'
                          ? 'bg-[#ef1d34]/15 border border-[#ef1d34]/40 text-white'
                          : 'bg-[#120d17] border border-white/[0.06] text-[#d4c8e0]'
                      }`}
                    >
                      <p className="font-semibold text-[11px] mb-0.5">
                        {m.sender === 'admin' ? 'SAYRON Admin Desk' : m.senderName || t.userName}
                      </p>
                      <p>{m.message}</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyMap[t.id] || ''}
                    onChange={(e) => setReplyMap((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Add follow-up note..."
                    className="flex-1 h-9 px-3 rounded-lg border border-white/[0.1] bg-[#120d17] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReply(t.id)}
                    className="h-9 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white inline-flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    <span>Reply</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const UserProfileSection: React.FC<{
  user: PlatformUserPublic | null;
  onUserChange: (u: PlatformUserPublic | null) => void;
}> = ({ user, onUserChange }) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState(user?.bio || '');
  const [showcaseTitle, setShowcaseTitle] = useState(user?.showcaseTitle || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'Roman Urdu');
  const [editName, setEditName] = useState(user?.name || '');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setHandle(user.handle);
      setBio(user.bio);
      setShowcaseTitle(user.showcaseTitle);
      setPreferredLanguage(user.preferredLanguage);
    }
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const url = authTab === 'login' ? '/api/platform/auth/login' : '/api/platform/auth/register';
    const res = await platformApi(url, {
      method: 'POST',
      body: JSON.stringify(
        authTab === 'login' ? { email, password } : { name, email, password, handle }
      ),
    });
    if (!res.ok || !res.data?.token) {
      setMsg({ type: 'err', text: res.data?.error || 'Authentication failed.' });
      return;
    }
    setStoredUserToken(res.data.token);
    onUserChange(res.data.user);
    setPassword('');
    setMsg({ type: 'ok', text: `Signed in as ${res.data.user.name}` });
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await platformApi('/api/platform/profile', {
      method: 'POST',
      body: JSON.stringify({
        name: editName,
        handle,
        bio,
        showcaseTitle,
        preferredLanguage,
      }),
    });
    if (res.ok && res.data?.user) {
      onUserChange(res.data.user);
      setMsg({ type: 'ok', text: 'Profile updated cleanly.' });
    } else {
      setMsg({ type: 'err', text: res.data?.error || 'Could not update profile.' });
    }
  };

  const handleLogout = async () => {
    await platformApi('/api/platform/auth/logout', { method: 'POST' });
    setStoredUserToken('');
    onUserChange(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Orbitron'] text-2xl font-bold text-white">User Profile & Account</h1>
        <p className="text-sm text-[#9d92a8]">
          Manage your SAYRON MD builder account, showcase identity, and authentication
        </p>
      </div>

      {msg && (
        <div
          className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
            msg.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-[#ef1d34]/40 bg-[#ef1d34]/10 text-[#ffb4bd]'
          }`}
        >
          {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{msg.text}</span>
        </div>
      )}

      {!user ? (
        <div className="max-w-lg rounded-2xl border border-white/[0.08] bg-[#0c0810] p-6 space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/50 border border-white/[0.07]">
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`h-9 rounded-lg text-xs font-semibold ${
                authTab === 'login' ? 'bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white' : 'text-[#9d92a8]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`h-9 rounded-lg text-xs font-semibold ${
                authTab === 'register' ? 'bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white' : 'text-[#9d92a8]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            {authTab === 'register' && (
              <>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
                />
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@handle (optional)"
                  className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
                />
              </>
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 characters)"
              className="w-full h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold"
            >
              {authTab === 'login' ? 'Sign In' : 'Register & Sign In'}
            </button>
          </form>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={user.avatarUrl || '/src/assets/images/sayron_ai_core_anime_1795533746698.jpg'}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border border-[#ec4899]/40"
              />
              <div>
                <h2 className="text-base font-bold text-white">{user.name}</h2>
                <p className="text-xs text-[#ec4899]">{user.handle}</p>
                <p className="text-xs text-[#9d92a8] capitalize mt-0.5">{user.plan} Membership</p>
              </div>
            </div>
            <p className="text-xs text-[#b5abc0]">{user.bio}</p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full h-9 rounded-xl border border-[#ef1d34]/40 bg-[#ef1d34]/10 text-xs font-semibold text-[#ffb4bd] inline-flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          <form
            onSubmit={handleUpdateProfile}
            className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[#0c0810] p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserCircle2 className="w-4 h-4 text-[#ec4899]" />
              <h2 className="font-['Orbitron'] text-sm font-bold text-white">Edit Profile Details</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Display Name"
                className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@handle"
                className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <input
                type="text"
                value={showcaseTitle}
                onChange={(e) => setShowcaseTitle(e.target.value)}
                placeholder="Bot Showcase Title"
                className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              />
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="h-10 px-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
              >
                <option value="Roman Urdu">Roman Urdu</option>
                <option value="English">English</option>
                <option value="Urdu">Urdu</option>
                <option value="Arabic">Arabic</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Builder bio..."
              className="w-full p-3 rounded-xl border border-white/[0.1] bg-[#120d17] text-xs text-white"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold"
            >
              Save Profile Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export const MembershipSection: React.FC<{ user: PlatformUserPublic | null }> = ({ user }) => {
  const [plan, setPlan] = useState<'free' | 'premium'>('free');
  const [limits, setLimits] = useState<PlatformSlotLimits>({
    freeMaxBots: 2,
    premiumMaxBots: 8,
    freeMaxWorkflows: 5,
    premiumMaxWorkflows: 50,
    freeMaxPlugins: 4,
    premiumMaxPlugins: 20,
    maxSessionsPerServer: 25,
  });
  const [ownedBotsCount, setOwnedBotsCount] = useState(0);
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('JazzCash / EasyPaisa');
  const [referenceCode, setReferenceCode] = useState('');
  const [notes, setNotes] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const loadMembership = async () => {
    const clientId = getOrCreateClientId();
    const ownerToken = getOrCreateOwnerToken();
    const res = await platformApi(
      `/api/platform/membership?clientId=${encodeURIComponent(
        clientId
      )}&ownerToken=${encodeURIComponent(ownerToken)}`
    );
    if (res.ok) {
      setPlan(res.data.plan || 'free');
      if (res.data.limits) setLimits(res.data.limits);
      setOwnedBotsCount(res.data.ownedBotsCount || 0);
      setRequests(res.data.requests || []);
    }
  };

  useEffect(() => {
    void loadMembership();
  }, [user]);

  const handleRequestUpgrade = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await platformApi('/api/platform/membership/request-upgrade', {
      method: 'POST',
      body: JSON.stringify({
        paymentMethod,
        referenceCode,
        notes,
        contactEmail: user?.email || contactEmail,
        contactName: user?.name || 'Workspace Member',
      }),
    });
    if (res.ok) {
      setReferenceCode('');
      setNotes('');
      setNotice(res.data.message || 'Upgrade request submitted for admin verification.');
      void loadMembership();
    } else {
      setNotice(res.data?.error || 'Request failed.');
    }
  };

  const maxSlots = plan === 'premium' ? limits.premiumMaxBots : limits.freeMaxBots;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-['Orbitron'] text-2xl font-bold text-white">Premium Membership</h1>
        <p className="text-sm text-[#9d92a8]">
          Compare plan capacities, track slot usage, and submit verified upgrade requests
        </p>
      </div>

      {/* Live Usage Banner */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#9d92a8]">Current Plan & Active Slot Allocation</p>
          <p className="font-['Orbitron'] text-xl font-bold text-white mt-1 capitalize">
            {plan} Plan ·{' '}
            <span className="text-[#ec4899] tabular-nums">
              {ownedBotsCount} / {maxSlots} Bot Slots Used
            </span>
          </p>
        </div>
        <div className="text-xs text-[#8f839c] tabular-nums">
          Per-Node Capacity Cap: {limits.maxSessionsPerServer} bots/node
        </div>
      </div>

      {/* Plans Comparison */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-6 space-y-3">
          <h2 className="font-['Orbitron'] text-lg font-bold text-white">Free Tier</h2>
          <p className="text-xs text-[#9d92a8]">Standard multi-device Baileys runtime</p>
          <ul className="space-y-2 text-xs text-[#d4c8e0] pt-2">
            <li>• Up to {limits.freeMaxBots} active WhatsApp bot slots</li>
            <li>• Full AI Bot Brain & Visual Automation Studio</li>
            <li>• Isolated Bot Lab Sandbox testing</li>
            <li>• Encrypted AES-256-GCM Backup export</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-[#ec4899]/50 bg-[#140a14] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-['Orbitron'] text-lg font-bold text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-[#ec4899]" />
              <span>Premium Tier</span>
            </h2>
            <span className="text-xs text-[#f9a8d4] font-semibold">Admin Verified</span>
          </div>
          <ul className="space-y-2 text-xs text-[#f5f3f7]">
            <li>• Up to {limits.premiumMaxBots} active WhatsApp bot slots</li>
            <li>• Priority Global-VIP & regional cluster routing</li>
            <li>• Expanded custom command & workflow quotas</li>
            <li>• Priority Support Center SLA</li>
          </ul>

          <form onSubmit={handleRequestUpgrade} className="space-y-2.5 pt-2 border-t border-white/[0.08]">
            {!user && (
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Your contact email..."
                className="w-full h-9 px-3 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
              />
            )}
            <div className="grid sm:grid-cols-2 gap-2">
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="h-9 px-3 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
              >
                <option value="JazzCash / EasyPaisa">JazzCash / EasyPaisa</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Binance / USDT">Binance / USDT</option>
              </select>
              <input
                type="text"
                required
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="Transaction / Reference ID"
                className="h-9 px-3 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs font-mono text-white"
              />
            </div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional verification notes..."
              className="w-full h-9 px-3 rounded-lg border border-white/[0.1] bg-[#09050c] text-xs text-white"
            />
            {notice && <p className="text-xs text-emerald-300">{notice}</p>}
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-gradient-to-r from-[#ef1d34] to-[#ec4899] text-white text-xs font-semibold"
            >
              Submit Upgrade Request (Pending Verification)
            </button>
          </form>
        </div>
      </div>

      {/* Subscription Request History */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0810] p-5 space-y-3">
        <h2 className="font-['Orbitron'] text-sm font-bold text-white">Subscription History</h2>
        {requests.length === 0 ? (
          <p className="text-xs text-[#7f748b]">No subscription upgrade requests recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {requests.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-white/[0.07] bg-[#120d17] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">
                    {r.requestedPlan.toUpperCase()} · Ref: <span className="font-mono">{r.referenceCode}</span>
                  </p>
                  <p className="text-[11px] text-[#8f839c]">
                    {r.paymentMethod} · {formatTimeAgo(r.createdAt)}
                  </p>
                </div>
                <span
                  className={`font-semibold capitalize ${
                    r.status === 'approved'
                      ? 'text-emerald-300'
                      : r.status === 'rejected'
                      ? 'text-[#ef1d34]'
                      : 'text-amber-300'
                  }`}
                >
                  {r.status.replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
