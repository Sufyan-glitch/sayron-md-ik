import { Router, Request } from 'express';
import fs from 'fs';
import path from 'path';
import { store } from './server_store.ts';
import { whatsappManager } from './server_whatsapp.ts';
import { resolveMenuImageBuffer } from './server_commands.ts';
import { testAiBrainPrompt } from './server_ai.ts';
import { requireAdminAuth } from './server_admin.ts';
import type { BotInstanceConfig, PlatformUserPublic, PluginPermission } from './src/types.ts';

export const platformRouter = Router();
export const adminPlatformRouter = Router();

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || '127.0.0.1';
}

export function extractUserToken(req: Request): string | undefined {
  const hdr = req.headers['x-user-token'];
  if (typeof hdr === 'string' && hdr.trim()) return hdr.trim();
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ust_')) {
    return auth.slice(7).trim();
  }
  return undefined;
}

export function resolveCurrentUser(req: Request): PlatformUserPublic | null {
  const token = extractUserToken(req);
  if (!token) return null;
  return store.getUserBySessionToken(token);
}

function getIds(req: Request): { ownerToken?: string; clientId?: string } {
  const clientId =
    (typeof req.query.clientId === 'string' ? req.query.clientId : undefined) ||
    (typeof req.body?.clientId === 'string' ? req.body.clientId : undefined);
  const ownerToken =
    (typeof req.query.ownerToken === 'string' ? req.query.ownerToken : undefined) ||
    (typeof req.body?.ownerToken === 'string' ? req.body.ownerToken : undefined);
  return { ownerToken, clientId };
}

// =========================================================================
// 1. PLATFORM AUTHENTICATION & USER PROFILE
// =========================================================================
platformRouter.post('/auth/register', (req, res) => {
  const { name, email, password, handle } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Display name must be at least 2 characters.' });
  }
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email address is required.' });
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const result = store.registerPlatformUser({ name, email, password, handle });
  if (result.error || !result.user) {
    return res.status(409).json({ error: result.error || 'Registration failed.' });
  }
  const loginRes = store.authenticatePlatformUser(
    email,
    password,
    getClientIp(req),
    String(req.headers['user-agent'] || 'Unknown')
  );
  res.json({
    ok: true,
    user: loginRes.user || result.user,
    token: loginRes.token,
  });
});

platformRouter.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const result = store.authenticatePlatformUser(
    String(email),
    String(password),
    getClientIp(req),
    String(req.headers['user-agent'] || 'Unknown')
  );
  if (result.error || !result.user || !result.token) {
    return res.status(401).json({ error: result.error || 'Authentication failed.' });
  }
  res.json({ ok: true, user: result.user, token: result.token });
});

platformRouter.post('/auth/logout', (req, res) => {
  const token = extractUserToken(req);
  if (token) store.logoutUserToken(token);
  res.json({ ok: true });
});

platformRouter.get('/auth/me', (req, res) => {
  const user = resolveCurrentUser(req);
  res.json({
    ok: true,
    authenticated: Boolean(user),
    user,
    limits: store.getSlotLimits(),
  });
});

platformRouter.post('/profile', (req, res) => {
  const user = resolveCurrentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Sign in to update your profile.' });
  }
  const { name, handle, bio, avatarUrl, showcaseTitle, preferredLanguage } = req.body || {};
  const updated = store.updatePlatformUserProfile(user.id, {
    name,
    handle,
    bio,
    avatarUrl,
    showcaseTitle,
    preferredLanguage,
  });
  if (!updated) {
    return res.status(404).json({ error: 'Account not found.' });
  }
  res.json({ ok: true, user: updated });
});

// =========================================================================
// 2. MULTI-BOT MANAGEMENT, CONFIGS, LOGS & DEPLOYMENT HISTORY
// =========================================================================
const MENU_BANNERS_DIR = path.resolve(process.cwd(), '.data', 'menu_banners');

function removeOldSessionBanners(safeSid: string, keepFilename?: string) {
  try {
    if (!fs.existsSync(MENU_BANNERS_DIR)) return;
    for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
      const fn = `banner_${safeSid}.${ext}`;
      if (keepFilename && fn === keepFilename) continue;
      const p = path.resolve(MENU_BANNERS_DIR, fn);
      if (p.startsWith(MENU_BANNERS_DIR + path.sep) && fs.existsSync(p)) {
        fs.unlinkSync(p);
      }
    }
  } catch {
    // ignore cleanup error
  }
}

function saveSessionMenuBannerBase64(
  sessionId: string,
  imageBase64: string
): { ok: true; relPath: string } | { ok: false; error: string } {
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return { ok: false, error: 'Image payload is required.' };
  }
  let ext = 'jpg';
  let cleanB64 = imageBase64.trim();
  const commaIdx = cleanB64.indexOf(',');
  if (commaIdx !== -1) {
    const header = cleanB64.slice(0, commaIdx).toLowerCase();
    cleanB64 = cleanB64.slice(commaIdx + 1);
    if (header.includes('image/png')) ext = 'png';
    else if (header.includes('image/webp')) ext = 'webp';
    else if (header.includes('image/jpeg') || header.includes('image/jpg')) ext = 'jpg';
    else {
      return { ok: false, error: 'Unsupported image format. Use PNG, JPG, or WEBP.' };
    }
  }
  const buffer = Buffer.from(cleanB64, 'base64');
  if (buffer.length < 100 || buffer.length > 6 * 1024 * 1024) {
    return { ok: false, error: 'Menu banner image must be between 100 bytes and 6 MB.' };
  }
  if (!fs.existsSync(MENU_BANNERS_DIR)) {
    fs.mkdirSync(MENU_BANNERS_DIR, { recursive: true });
  }
  const safeSid = sessionId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `banner_${safeSid}.${ext}`;
  const destPath = path.resolve(MENU_BANNERS_DIR, filename);
  if (!destPath.startsWith(MENU_BANNERS_DIR + path.sep)) {
    return { ok: false, error: 'Invalid banner destination path.' };
  }
  removeOldSessionBanners(safeSid, filename);
  fs.writeFileSync(destPath, buffer);
  return { ok: true, relPath: `.data/menu_banners/${filename}` };
}

function extractPerBotPatch(body: Record<string, any>): Partial<BotInstanceConfig> {
  const patch: Partial<BotInstanceConfig> = {};
  if (typeof body.botName === 'string' && body.botName.trim()) {
    patch.botName = body.botName.trim().slice(0, 40);
  }
  if (typeof body.botBio === 'string') {
    patch.botBio = body.botBio.slice(0, 200);
  }
  if (typeof body.prefix === 'string' && body.prefix.trim()) {
    patch.prefix = body.prefix.trim().slice(0, 3);
  }
  if (typeof body.language === 'string' && body.language.trim()) {
    patch.language = body.language.trim().slice(0, 40);
  }
  if (
    typeof body.personality === 'string' &&
    ['friendly', 'professional', 'funny', 'developer', 'heavy'].includes(body.personality)
  ) {
    patch.personality = body.personality as BotInstanceConfig['personality'];
  }
  if (
    typeof body.botMode === 'string' &&
    ['public', 'self', 'private', 'maintenance'].includes(body.botMode)
  ) {
    patch.botMode = body.botMode as BotInstanceConfig['botMode'];
  }
  if (
    typeof body.presenceMode === 'string' &&
    ['available', 'composing', 'paused', 'unavailable'].includes(body.presenceMode)
  ) {
    patch.presenceMode = body.presenceMode as BotInstanceConfig['presenceMode'];
  }
  if (typeof body.menuTitle === 'string') {
    patch.menuTitle = body.menuTitle.trim().slice(0, 40);
  }
  if (typeof body.aiEnabled === 'boolean') patch.aiEnabled = body.aiEnabled;
  if (typeof body.aiMode === 'boolean') patch.aiEnabled = body.aiMode;
  if (typeof body.typingIndicator === 'boolean') patch.typingIndicator = body.typingIndicator;
  if (typeof body.autoRead === 'boolean') patch.autoRead = body.autoRead;
  if (typeof body.autoReact === 'boolean') patch.autoReact = body.autoReact;
  if (typeof body.antiDelete === 'boolean') patch.antiDelete = body.antiDelete;
  if (typeof body.antiVv === 'boolean') patch.antiVv = body.antiVv;
  if (typeof body.autoStatusView === 'boolean') patch.autoStatusView = body.autoStatusView;
  if (typeof body.autoStatusLike === 'boolean') patch.autoStatusLike = body.autoStatusLike;
  if (typeof body.statusLikeEmoji === 'string' && body.statusLikeEmoji.trim()) {
    patch.statusLikeEmoji = body.statusLikeEmoji.trim().slice(0, 8);
  }
  if (typeof body.autoJoin === 'boolean') patch.autoJoin = body.autoJoin;
  if (typeof body.alwaysOnline === 'boolean') patch.alwaysOnline = body.alwaysOnline;
  if (typeof body.callMusic === 'boolean') patch.callMusic = body.callMusic;
  if (typeof body.maintenanceMode === 'boolean') patch.maintenanceMode = body.maintenanceMode;
  if (typeof body.welcomeMessage === 'string') {
    patch.welcomeMessage = body.welcomeMessage.slice(0, 500);
  }
  return patch;
}

platformRouter.get('/bots/:sessionId/config', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (!owned.some((s) => s.sessionId === req.params.sessionId)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  res.json({
    ok: true,
    config: store.getBotInstanceConfig(req.params.sessionId),
  });
});

platformRouter.post('/bots/:sessionId/config', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (!owned.some((s) => s.sessionId === req.params.sessionId)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  const body = req.body || {};
  if (typeof body.botName === 'string' && body.botName.trim().length < 2) {
    return res.status(400).json({ error: 'Bot name must be at least 2 characters.' });
  }
  if (typeof body.prefix === 'string' && (!body.prefix.trim() || body.prefix.trim().length > 3)) {
    return res.status(400).json({ error: 'Command prefix must be 1 to 3 characters.' });
  }
  const patch = extractPerBotPatch(body);
  if (body.resetMenuImage === true) {
    const safeSid = req.params.sessionId.replace(/[^a-zA-Z0-9_-]/g, '_');
    removeOldSessionBanners(safeSid);
    patch.menuImage = '';
    whatsappManager.invalidateSessionMenuMediaCache(req.params.sessionId);
  } else if (typeof body.menuImageBase64 === 'string' && body.menuImageBase64.trim()) {
    const saved = saveSessionMenuBannerBase64(req.params.sessionId, body.menuImageBase64);
    if ('error' in saved) {
      return res.status(400).json({ error: saved.error });
    }
    patch.menuImage = saved.relPath;
    whatsappManager.invalidateSessionMenuMediaCache(req.params.sessionId);
  }

  const updated = store.updateBotInstanceConfig(req.params.sessionId, patch);
  store.addSessionConnectionLog(req.params.sessionId, 'INFO', `Bot configuration updated (${updated.botName})`);
  res.json({ ok: true, config: updated });
});

platformRouter.get('/bots/:sessionId/menu-image', async (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (!owned.some((s) => s.sessionId === req.params.sessionId)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  const buf = await resolveMenuImageBuffer(req.params.sessionId);
  if (!buf) {
    return res.status(404).send('Menu image not found');
  }
  const isPng = buf.length > 4 && buf[0] === 0x89 && buf[1] === 0x50;
  const isWebp = buf.length > 12 && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  res.setHeader('Content-Type', isPng ? 'image/png' : isWebp ? 'image/webp' : 'image/jpeg');
  res.setHeader('Cache-Control', 'no-store');
  res.send(buf);
});

platformRouter.post('/bots/:sessionId/menu-image', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (!owned.some((s) => s.sessionId === req.params.sessionId)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  const { imageBase64, reset } = req.body || {};
  const safeSid = req.params.sessionId.replace(/[^a-zA-Z0-9_-]/g, '_');

  if (reset === true) {
    removeOldSessionBanners(safeSid);
    const updated = store.updateBotInstanceConfig(req.params.sessionId, { menuImage: '' });
    whatsappManager.invalidateSessionMenuMediaCache(req.params.sessionId);
    store.addSessionConnectionLog(req.params.sessionId, 'INFO', 'Reset top menu picture to default.');
    return res.json({ ok: true, config: updated });
  }

  const saved = saveSessionMenuBannerBase64(req.params.sessionId, imageBase64);
  if ('error' in saved) {
    return res.status(400).json({ error: saved.error });
  }
  const updated = store.updateBotInstanceConfig(req.params.sessionId, { menuImage: saved.relPath });
  whatsappManager.invalidateSessionMenuMediaCache(req.params.sessionId);
  store.addSessionConnectionLog(req.params.sessionId, 'INFO', 'Updated custom top menu picture.');
  res.json({ ok: true, config: updated });
});

platformRouter.post('/bots/:sessionId/restart', async (req, res) => {
  try {
    const { ownerToken, clientId } = getIds(req);
    const updated = await whatsappManager.restartSessionById(req.params.sessionId, ownerToken, clientId);
    if (!updated) {
      return res.status(403).json({ error: 'Unauthorized or session not found.' });
    }
    res.json({
      ok: true,
      session: updated,
      sessions: whatsappManager.getUserSessionsSummary(ownerToken, clientId),
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to restart bot.' });
  }
});

platformRouter.post('/bots/:sessionId/disconnect', async (req, res) => {
  try {
    const { ownerToken, clientId } = getIds(req);
    const ok = await whatsappManager.disconnectSessionById(req.params.sessionId, ownerToken, clientId);
    if (!ok) {
      return res.status(403).json({ error: 'Unauthorized or session not found.' });
    }
    store.addSessionConnectionLog(req.params.sessionId, 'WARN', 'Session disconnected by owner from My Bots.');
    res.json({
      ok: true,
      sessions: whatsappManager.getUserSessionsSummary(ownerToken, clientId),
      servers: whatsappManager.getClusterServersSummary(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to disconnect bot.' });
  }
});

platformRouter.get('/bots/:sessionId/export', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (!owned.some((s) => s.sessionId === req.params.sessionId)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  const config = store.getBotInstanceConfig(req.params.sessionId);
  res.json({
    ok: true,
    bundle: {
      format: 'SAYRON_MD_BOT_CONFIG_V1',
      exportedAt: new Date().toISOString(),
      config,
    },
  });
});

platformRouter.post('/bots/import', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const { sessionId, bundle } = req.body || {};
  if (!sessionId || !bundle?.config) {
    return res.status(400).json({ error: 'sessionId and valid exported config bundle are required.' });
  }
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (!owned.some((s) => s.sessionId === sessionId)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  const c = bundle.config;
  const updated = store.updateBotInstanceConfig(sessionId, {
    botName: c.botName,
    prefix: c.prefix,
    language: c.language,
    personality: c.personality,
    aiEnabled: c.aiEnabled,
    autoRead: c.autoRead,
    antiVv: c.antiVv,
    welcomeMessage: c.welcomeMessage,
  });
  res.json({ ok: true, config: updated });
});

platformRouter.get('/deployments', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const ownedIds = new Set(
    whatsappManager.getUserSessionsSummary(ownerToken, clientId).map((s) => s.sessionId)
  );
  const requestedSessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
  const deployments = store
    .getDeploymentHistory(requestedSessionId)
    .filter((d) => ownedIds.has(d.sessionId));
  res.json({ ok: true, deployments });
});

platformRouter.get('/session-logs', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const ownedIds = new Set(
    whatsappManager.getUserSessionsSummary(ownerToken, clientId).map((s) => s.sessionId)
  );
  const requestedSessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
  const logs = store
    .getSessionConnectionLogs(requestedSessionId)
    .filter((l) => ownedIds.has(l.sessionId));
  res.json({ ok: true, logs });
});

// =========================================================================
// 3. LIVE CHAT CONSOLE (DISABLED FOR USER PRIVACY PROTECTION)
// =========================================================================
platformRouter.all(['/chats', '/chats/*'], (_req, res) => {
  res.status(410).json({
    error: 'Live Chat viewer has been permanently disabled to protect user privacy.',
  });
});

// =========================================================================
// 4. BOT SETTINGS (STRICTLY PER-USER SESSION SCOPED — NEVER GLOBAL OR CHANNEL JID)
// =========================================================================
platformRouter.get('/settings', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (owned.length === 0) {
    return res.status(403).json({
      error: 'Pair and deploy your own WhatsApp bot first to view or edit bot settings.',
      needsSession: true,
    });
  }
  const requestedSid = typeof req.query.sessionId === 'string' ? req.query.sessionId : owned[0].sessionId;
  if (!owned.some((s) => s.sessionId === requestedSid)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  const cfg = store.getBotInstanceConfig(requestedSid);
  res.json({
    ok: true,
    sessionId: requestedSid,
    aiMode: cfg.aiEnabled,
    settings: cfg,
  });
});

platformRouter.post('/settings', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  if (owned.length === 0) {
    return res.status(403).json({
      error: 'Pair and deploy your own WhatsApp bot first to save bot settings.',
      needsSession: true,
    });
  }
  const body = req.body || {};
  const requestedSid = typeof body.sessionId === 'string' ? body.sessionId : owned[0].sessionId;
  if (!owned.some((s) => s.sessionId === requestedSid)) {
    return res.status(403).json({ error: 'Unauthorized: You do not own this bot instance.' });
  }
  if (typeof body.prefix === 'string') {
    const trimmed = body.prefix.trim();
    if (!trimmed || trimmed.length > 3) {
      return res.status(400).json({ error: 'Command prefix must be 1 to 3 characters.' });
    }
  }
  if (typeof body.botName === 'string' && body.botName.trim().length < 2) {
    return res.status(400).json({ error: 'Bot name must be at least 2 characters.' });
  }
  const patch = extractPerBotPatch(body);
  const updated = store.updateBotInstanceConfig(requestedSid, patch);
  store.addSessionConnectionLog(requestedSid, 'INFO', `Bot settings updated (${updated.botName})`);
  res.json({ ok: true, sessionId: requestedSid, aiMode: updated.aiEnabled, settings: updated });
});

platformRouter.get('/knowledge', (_req, res) => {
  res.json({
    ok: true,
    business: store.getBusiness(),
    customCommands: store.getCustomCommands(),
  });
});

platformRouter.post('/knowledge', (req, res) => {
  const updated = store.updateBusiness(req.body || {});
  res.json({ ok: true, business: updated });
});

platformRouter.post('/commands/custom', (req, res) => {
  const { name, response, category, description, enabled } = req.body || {};
  if (!name || typeof name !== 'string' || !response || typeof response !== 'string') {
    return res.status(400).json({ error: 'Command trigger name and response text are required.' });
  }
  const cmd = store.setCustomCommand({
    name,
    response,
    category: category || 'Custom',
    description: description || `Custom command .${name}`,
    enabled: enabled ?? true,
    createdBy: resolveCurrentUser(req)?.name || 'Platform Operator',
  });
  res.json({ ok: true, command: cmd, customCommands: store.getCustomCommands() });
});

platformRouter.delete('/commands/custom/:nameOrId', (req, res) => {
  const ok = store.deleteCustomCommand(req.params.nameOrId);
  res.json({ ok, customCommands: store.getCustomCommands() });
});

// =========================================================================
// 5. AI BOT BRAIN (GEMINI INTEGRATION & PROMPT STUDIO)
// =========================================================================
platformRouter.get('/ai-brain', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  const sid = typeof req.query.sessionId === 'string' && owned.some((s) => s.sessionId === req.query.sessionId)
    ? req.query.sessionId
    : owned[0]?.sessionId;
  const s = sid ? store.getEffectiveSettingsForSession(sid) : store.getSettings();
  const aiCfg = store.getAiConfig();
  const biz = store.getBusiness();
  res.json({
    ok: true,
    sessionId: sid || null,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    aiMode: sid ? store.getBotInstanceConfig(sid).aiEnabled : store.getAiMode(),
    personality: s.personality,
    language: s.language,
    welcomeMessage:
      s.welcomeMessage || `Assalam o Alaikum! Welcome to ${s.botName}. Send ${s.prefix}menu to begin.`,
    aiConfig: aiCfg,
    faqs: biz.faqs,
    customInstructions: biz.customInstructions,
  });
});

platformRouter.post('/ai-brain', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const owned = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  const {
    sessionId,
    aiMode,
    personality,
    language,
    welcomeMessage,
    customInstructions,
    customSystemPrompt,
    autoDetectLanguage,
    handoverEnabled,
    voiceRepliesEnabled,
  } = req.body || {};

  const targetSessionIds =
    typeof sessionId === 'string' && owned.some((s) => s.sessionId === sessionId)
      ? [sessionId]
      : owned.map((s) => s.sessionId);

  const botPatch: Record<string, any> = {};
  if (typeof aiMode === 'boolean') botPatch.aiEnabled = aiMode;
  if (personality) botPatch.personality = personality;
  if (language) botPatch.language = language;
  if (typeof welcomeMessage === 'string') botPatch.welcomeMessage = welcomeMessage.slice(0, 500);

  if (Object.keys(botPatch).length > 0) {
    for (const sid of targetSessionIds) {
      store.updateBotInstanceConfig(sid, botPatch);
    }
  }

  const aiPatch: Record<string, any> = {};
  if (typeof customSystemPrompt === 'string') aiPatch.customSystemPrompt = customSystemPrompt;
  if (typeof customInstructions === 'string') {
    aiPatch.customSystemPrompt = customInstructions;
  }
  if (typeof autoDetectLanguage === 'boolean') aiPatch.autoDetectLanguage = autoDetectLanguage;
  if (typeof handoverEnabled === 'boolean') aiPatch.handoverEnabled = handoverEnabled;
  if (typeof voiceRepliesEnabled === 'boolean') aiPatch.voiceRepliesEnabled = voiceRepliesEnabled;
  const updatedAi = store.updateAiConfig(aiPatch);

  const primarySid = targetSessionIds[0];
  res.json({
    ok: true,
    sessionId: primarySid || null,
    aiMode: primarySid ? store.getBotInstanceConfig(primarySid).aiEnabled : store.getAiMode(),
    settings: primarySid ? store.getBotInstanceConfig(primarySid) : undefined,
    aiConfig: updatedAi,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

platformRouter.post('/ai-brain/test', async (req, res) => {
  const { message, personality, language, customInstructions, welcomeMessage, includeFaqs } =
    req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Test prompt message is required.' });
  }
  const result = await testAiBrainPrompt({
    message: message.trim(),
    personality,
    language,
    customInstructions,
    welcomeMessage,
    includeFaqs,
  });
  if (!result.ok) {
    return res.status(503).json({
      ok: false,
      error: result.error || 'Gemini AI test failed.',
      attempts: result.attempts,
      latencyMs: result.latencyMs,
    });
  }
  res.json(result);
});

// =========================================================================
// 6. VISUAL AUTOMATION STUDIO
// =========================================================================
platformRouter.get('/workflows', (_req, res) => {
  res.json({
    ok: true,
    workflows: store.getWorkflows(),
    executions: store.getWorkflowExecutions(),
  });
});

platformRouter.post('/workflows', (req, res) => {
  const { id, name, description, enabled, triggerType, triggerValue, conditionType, conditionValue, actionType, actionPayload } =
    req.body || {};
  if (!name || typeof name !== 'string' || !triggerType || !actionType) {
    return res.status(400).json({ error: 'Workflow name, triggerType, and actionType are required.' });
  }
  const workflow = store.upsertWorkflow({
    id,
    name,
    description: description || '',
    enabled: enabled ?? true,
    triggerType,
    triggerValue: triggerValue || '',
    conditionType: conditionType || 'always',
    conditionValue: conditionValue || '',
    actionType,
    actionPayload: actionPayload || '',
  });
  res.json({ ok: true, workflow, workflows: store.getWorkflows() });
});

platformRouter.post('/workflows/:id/toggle', (req, res) => {
  const wf = store.toggleWorkflow(req.params.id, req.body?.enabled);
  if (!wf) return res.status(404).json({ error: 'Workflow not found.' });
  res.json({ ok: true, workflow: wf, workflows: store.getWorkflows() });
});

platformRouter.post('/workflows/:id/test', (req, res) => {
  const wf = store.getWorkflows().find((w) => w.id === req.params.id);
  if (!wf) return res.status(404).json({ error: 'Workflow not found.' });
  const sampleText = String(req.body?.sampleMessage || '');
  const isGroup = Boolean(req.body?.isGroup);
  const lower = sampleText.toLowerCase();

  let matched = false;
  if (wf.triggerType === 'keyword') {
    const keys = wf.triggerValue.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
    matched = keys.some((k) => lower.includes(k));
  } else if (wf.triggerType === 'new_user') {
    matched = true;
  } else if (wf.triggerType === 'support_request') {
    const keys = (wf.triggerValue || 'help,support,agent').split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
    matched = keys.some((k) => lower.includes(k));
  } else if (wf.triggerType === 'schedule') {
    matched = true;
  }

  let condPass = true;
  if (wf.conditionType === 'dm_only') condPass = !isGroup;
  else if (wf.conditionType === 'group_only') condPass = isGroup;
  else if (wf.conditionType === 'contains_text' && wf.conditionValue) {
    condPass = lower.includes(wf.conditionValue.toLowerCase());
  }

  const s = store.getSettings();
  const outputPreview =
    matched && condPass
      ? wf.actionPayload.replace(/\{\{name\}\}/gi, 'Sandbox User').replace(/\{\{botName\}\}/gi, s.botName)
      : 'Conditions/Trigger did not match sample input.';
  store.recordWorkflowExecution(
    wf,
    'sandbox-tester',
    matched && condPass ? 'SUCCESS' : 'SKIPPED',
    outputPreview
  );
  res.json({
    ok: true,
    matched: matched && condPass,
    outputPreview,
    executions: store.getWorkflowExecutions(),
    workflows: store.getWorkflows(),
  });
});

platformRouter.delete('/workflows/:id', (req, res) => {
  const ok = store.deleteWorkflow(req.params.id);
  res.json({ ok, workflows: store.getWorkflows() });
});

platformRouter.get('/workflows/executions', (_req, res) => {
  res.json({ ok: true, executions: store.getWorkflowExecutions() });
});

// =========================================================================
// 7. PLUGIN MARKETPLACE
// =========================================================================
platformRouter.get('/plugins', (_req, res) => {
  res.json({ ok: true, plugins: store.getPlugins() });
});

platformRouter.post('/plugins/:id/install', (req, res) => {
  const installed = req.body?.installed !== false;
  const target = store.getPlugins().find((p) => p.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Plugin not found.' });
  if (!target.trusted && installed) {
    return res.status(403).json({ error: 'Blocked: Only verified trusted extensions can be installed.' });
  }
  const updated = store.installPlugin(req.params.id, installed);
  res.json({ ok: true, plugin: updated, plugins: store.getPlugins() });
});

platformRouter.post('/plugins/:id/toggle', (req, res) => {
  const updated = store.togglePlugin(req.params.id, req.body?.enabled);
  if (!updated) return res.status(400).json({ error: 'Install plugin before enabling it.' });
  res.json({ ok: true, plugin: updated, plugins: store.getPlugins() });
});

platformRouter.post('/plugins/:id/permissions', (req, res) => {
  const perms: PluginPermission[] = Array.isArray(req.body?.grantedPermissions)
    ? req.body.grantedPermissions
    : [];
  const updated = store.updatePluginPermissions(req.params.id, perms);
  if (!updated) return res.status(404).json({ error: 'Plugin not found.' });
  res.json({ ok: true, plugin: updated, plugins: store.getPlugins() });
});

platformRouter.post('/plugins/:id/upgrade', (req, res) => {
  const updated = store.upgradePluginVersion(req.params.id);
  if (!updated) return res.status(404).json({ error: 'Plugin not found.' });
  res.json({ ok: true, plugin: updated, plugins: store.getPlugins() });
});

// =========================================================================
// 8. BOT LAB (ISOLATED SANDBOX TESTING — NEVER SENDS PRODUCTION WA MESSAGES)
// =========================================================================
platformRouter.get('/lab/configs', (_req, res) => {
  res.json({
    ok: true,
    configs: store.getBotLabConfigs(),
    logs: store.getBotLabLogs(),
  });
});

platformRouter.post('/lab/configs', (req, res) => {
  const { name, mode, input, senderName, isGroup } = req.body || {};
  if (!name || !mode || typeof input !== 'string') {
    return res.status(400).json({ error: 'Test configuration name, mode, and input are required.' });
  }
  const saved = store.saveBotLabConfig({
    name: String(name).trim().slice(0, 60),
    mode,
    input,
    senderName: String(senderName || 'Sandbox User').slice(0, 40),
    isGroup: Boolean(isGroup),
  });
  res.json({ ok: true, config: saved, configs: store.getBotLabConfigs() });
});

platformRouter.delete('/lab/configs/:id', (req, res) => {
  const ok = store.deleteBotLabConfig(req.params.id);
  res.json({ ok, configs: store.getBotLabConfigs() });
});

platformRouter.get('/lab/logs', (_req, res) => {
  res.json({ ok: true, logs: store.getBotLabLogs() });
});

platformRouter.post('/lab/run', async (req, res) => {
  const started = Date.now();
  const { mode, input, workflowId } = req.body || {};
  if (!mode || typeof input !== 'string') {
    return res.status(400).json({ error: 'Simulation mode and input are required.' });
  }
  const s = store.getSettings();
  const cleanInput = input.trim();

  if (mode === 'command') {
    const prefix = s.prefix || '.';
    const cmdRaw = cleanInput.startsWith(prefix) ? cleanInput.slice(prefix.length).trim() : cleanInput;
    const cmdName = cmdRaw.split(/\s+/)[0]?.toLowerCase() || '';
    const custom = store.getCustomCommands().find((c) => c.name === cmdName);
    if (store.isCommandDisabled(cmdName)) {
      const log = store.addBotLabLog({
        mode: 'command',
        input: cleanInput,
        output: `Blocked: Command "${prefix}${cmdName}" is currently disabled in Command Rules.`,
        status: 'ERROR',
        durationMs: Date.now() - started,
      });
      return res.json({ ok: true, result: log, logs: store.getBotLabLogs() });
    }
    let output = '';
    if (custom) {
      output = custom.response;
    } else if (cmdName === 'ping') {
      output = `${s.botName} Sandbox Latency: ${Date.now() - started + 4}ms • Ready`;
    } else if (cmdName === 'menu' || cmdName === 'help') {
      output = `${s.botName} Sandbox Preview\nPrefix: ${prefix}\nOwner: ${s.ownerNumber}\nLanguage: ${s.language}\nCustom Commands: ${store.getCustomCommands().length}`;
    } else if (cmdName === 'alive') {
      output = `${s.botName} • Active (Simulated Sandbox Mode — Production socket untouched)`;
    } else {
      output = `Sandbox Command Parsed: trigger="${prefix}${cmdName}" | args="${cmdRaw.slice(cmdName.length).trim()}"\nRegistered in handler catalog.`;
    }
    const log = store.addBotLabLog({
      mode: 'command',
      input: cleanInput,
      output,
      status: 'SUCCESS',
      durationMs: Date.now() - started,
    });
    return res.json({ ok: true, result: log, logs: store.getBotLabLogs() });
  }

  if (mode === 'welcome') {
    const tpl =
      s.welcomeMessage ||
      `Assalam o Alaikum {{name}}! Welcome to ${s.botName}. Send ${s.prefix}menu for commands.`;
    const rendered = tpl
      .replace(/\{\{name\}\}/gi, cleanInput || 'Guest User')
      .replace(/\{\{botName\}\}/gi, s.botName);
    const log = store.addBotLabLog({
      mode: 'welcome',
      input: cleanInput || 'Guest User',
      output: rendered,
      status: 'SUCCESS',
      durationMs: Date.now() - started,
    });
    return res.json({ ok: true, result: log, logs: store.getBotLabLogs() });
  }

  if (mode === 'workflow') {
    const wf = store.getWorkflows().find((w) => w.id === workflowId) || store.getWorkflows()[0];
    if (!wf) {
      const log = store.addBotLabLog({
        mode: 'workflow',
        input: cleanInput,
        output: 'No workflow found to test.',
        status: 'ERROR',
        durationMs: Date.now() - started,
      });
      return res.json({ ok: true, result: log, logs: store.getBotLabLogs() });
    }
    const lower = cleanInput.toLowerCase();
    const keys = wf.triggerValue.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
    const matched =
      wf.triggerType === 'new_user' ||
      wf.triggerType === 'schedule' ||
      keys.some((k) => lower.includes(k));
    const output = matched
      ? `[${wf.name}] Trigger matched -> Action(${wf.actionType}): ${wf.actionPayload}`
      : `[${wf.name}] Trigger did not match "${cleanInput}". Expected keyword: ${wf.triggerValue || 'any'}`;
    const log = store.addBotLabLog({
      mode: 'workflow',
      input: cleanInput,
      output,
      status: matched ? 'SUCCESS' : 'ERROR',
      durationMs: Date.now() - started,
    });
    return res.json({ ok: true, result: log, logs: store.getBotLabLogs() });
  }

  // AI simulation via real Gemini API
  const aiRes = await testAiBrainPrompt({ message: cleanInput || 'Hello' });
  const log = store.addBotLabLog({
    mode: 'ai',
    input: cleanInput,
    output: aiRes.ok ? aiRes.reply || '' : aiRes.error || 'Gemini AI unavailable.',
    status: aiRes.ok ? 'SUCCESS' : 'ERROR',
    durationMs: aiRes.latencyMs,
  });
  res.json({ ok: true, result: log, logs: store.getBotLabLogs() });
});

// =========================================================================
// 9. BACKUP & RESTORE
// =========================================================================
platformRouter.get('/backups', (_req, res) => {
  res.json({
    ok: true,
    backups: store.listBackups(),
    schedule: store.getBackupSchedule(),
  });
});

platformRouter.post('/backups/create', (_req, res) => {
  const snap = store.createBackupSnapshot();
  res.json({ ok: true, snapshot: snap, backups: store.listBackups() });
});

platformRouter.get('/backups/download/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const backupsDir = path.resolve(process.cwd(), '.data', 'backups');
  const fullPath = path.resolve(backupsDir, safeName);
  if (!fullPath.startsWith(backupsDir + path.sep) || !fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'Backup file not found.' });
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
    // Strip sensitive hashes/tokens from downloadable browser snapshot
    const sanitized = {
      exportedAt: new Date().toISOString(),
      settings: parsed.settings,
      aiConfig: parsed.aiConfig,
      business: parsed.business,
      customCommands: parsed.customCommands,
      workflows: parsed.workflows,
      botConfigs: parsed.botConfigs,
      websiteConfig: parsed.websiteConfig,
      slotLimits: parsed.slotLimits,
    };
    res.setHeader('Content-Disposition', `attachment; filename="sanitized_${safeName}"`);
    res.json(sanitized);
  } catch {
    res.status(500).json({ error: 'Failed to read backup file.' });
  }
});

platformRouter.get('/backups/export-encrypted', (_req, res) => {
  const bundle = store.exportEncryptedConfigBundle();
  res.json({ ok: true, bundle });
});

platformRouter.post('/backups/import', (req, res) => {
  const { bundle } = req.body || {};
  const result = store.importConfigBundle(bundle);
  if (!result.ok) {
    return res.status(400).json({ error: result.error || 'Import failed.' });
  }
  res.json({ ok: true });
});

platformRouter.post('/backups/restore', (req, res) => {
  const { filename } = req.body || {};
  if (!filename || typeof filename !== 'string') {
    return res.status(400).json({ error: 'Backup filename is required.' });
  }
  const ok = store.restoreBackupSnapshot(path.basename(filename));
  if (!ok) return res.status(404).json({ error: 'Snapshot not found or unreadable.' });
  res.json({ ok: true });
});

platformRouter.post('/backups/schedule', (req, res) => {
  const { enabled, intervalHours, encryptCredentials } = req.body || {};
  const schedule = store.updateBackupSchedule({
    enabled: typeof enabled === 'boolean' ? enabled : undefined,
    intervalHours: typeof intervalHours === 'number' ? Math.max(1, Math.min(168, intervalHours)) : undefined,
    encryptCredentials: typeof encryptCredentials === 'boolean' ? encryptCredentials : undefined,
  });
  res.json({ ok: true, schedule });
});

// =========================================================================
// 10. ANALYTICS
// =========================================================================
platformRouter.get('/analytics', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const base = store.getAnalytics();
  const cmdExecs = store.getCommandExecutions();
  const topCommands = Object.entries(cmdExecs)
    .map(([command, count]) => ({ command, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
  const sessions = whatsappManager.getUserSessionsSummary(ownerToken, clientId);
  const servers = whatsappManager.getClusterServersSummary();
  const workflows = store.getWorkflows();
  const workflowRuns = workflows.reduce((sum, w) => sum + (w.runCount || 0), 0);

  res.json({
    ok: true,
    analytics: {
      ...base,
      activeBotsCount: whatsappManager.getConnectedSessionsCount(),
      totalUsersCount: whatsappManager.getTotalUsersCount(),
      ownedBotsCount: sessions.length,
      workflowRuns,
      installedPluginsCount: store.getPlugins().filter((p) => p.installed).length,
      topCommands,
      servers,
      recentDeployments: store.getDeploymentHistory().slice(0, 10),
    },
  });
});

// =========================================================================
// 11. COMMUNITY & MODERATION
// =========================================================================
platformRouter.get('/community', (_req, res) => {
  res.json({
    ok: true,
    posts: store.getCommunityPosts(),
    guidelines: [
      'Respect all bot builders and community operators.',
      'Never post spam numbers, phishing links, or unauthorized credentials.',
      'Share verified workflows, command ideas, and helpful feedback.',
      'Report abusive content directly so moderators can review it.',
    ],
  });
});

platformRouter.post('/community/posts', (req, res) => {
  const { authorName, authorHandle, type, title, content, botShowcaseName, tags } = req.body || {};
  const user = resolveCurrentUser(req);
  if (!title || typeof title !== 'string' || !content || typeof content !== 'string') {
    return res.status(400).json({ error: 'Post title and content are required.' });
  }
  const safeType = type === 'announcement' ? 'feedback' : type || 'showcase';
  const post = store.createCommunityPost({
    authorName: user?.name || (typeof authorName === 'string' && authorName.trim()) || 'Community Builder',
    authorHandle: user?.handle || (typeof authorHandle === 'string' && authorHandle.trim()) || '@sayron_member',
    authorRole: user?.plan === 'premium' ? 'Premium' : 'Member',
    type: safeType,
    title: title.slice(0, 100),
    content: content.slice(0, 1200),
    botShowcaseName: botShowcaseName ? String(botShowcaseName).slice(0, 40) : undefined,
    tags: Array.isArray(tags) ? tags.slice(0, 5) : [safeType],
  });
  res.json({ ok: true, post, posts: store.getCommunityPosts() });
});

platformRouter.post('/community/posts/:id/like', (req, res) => {
  const post = store.likeCommunityPost(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  res.json({ ok: true, post });
});

platformRouter.post('/community/posts/:id/comment', (req, res) => {
  const { authorName, text } = req.body || {};
  const user = resolveCurrentUser(req);
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Comment text is required.' });
  }
  const post = store.addCommunityComment(
    req.params.id,
    user?.name || (typeof authorName === 'string' && authorName.trim()) || 'Builder',
    user?.handle || '@sayron_member',
    text.trim().slice(0, 400)
  );
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  res.json({ ok: true, post });
});

platformRouter.post('/community/report', (req, res) => {
  const { postId, reason } = req.body || {};
  const user = resolveCurrentUser(req);
  if (!postId || !reason || typeof reason !== 'string') {
    return res.status(400).json({ error: 'Post ID and report reason are required.' });
  }
  const report = store.reportCommunityPost(postId, reason.slice(0, 300), user?.email || 'community_member');
  if (!report) return res.status(404).json({ error: 'Post not found.' });
  res.json({ ok: true, report });
});

// =========================================================================
// 12. SECURITY CENTER
// =========================================================================
platformRouter.get('/security', (req, res) => {
  const user = resolveCurrentUser(req);
  res.json({
    ok: true,
    loginHistory: store.getLoginAttempts().slice(0, 30),
    activeSessions: store.getActiveUserAuthSessions(user?.id),
    apiKeys: store.listApiKeys(user?.id),
    alerts: store.getSecurityAlerts(),
    auditLogs: store.getAuditLogs().slice(0, 40),
    geminiKeyStatus: process.env.GEMINI_API_KEY ? 'Configured on server' : 'Not configured',
  });
});

platformRouter.post('/security/sessions/revoke', (req, res) => {
  const { tokenId } = req.body || {};
  if (!tokenId) return res.status(400).json({ error: 'tokenId is required.' });
  const ok = store.revokeUserSessionByPrefix(String(tokenId));
  res.json({ ok, activeSessions: store.getActiveUserAuthSessions(resolveCurrentUser(req)?.id) });
});

platformRouter.post('/security/apikeys/create', (req, res) => {
  const user = resolveCurrentUser(req);
  const { name, scopes } = req.body || {};
  const created = store.createApiKey(
    user?.id || 'workspace-guest',
    String(name || 'Workspace Key'),
    Array.isArray(scopes) ? scopes : ['bots:read', 'workflows:run']
  );
  res.json({
    ok: true,
    record: created.record,
    plaintextKey: created.plaintextKey,
    apiKeys: store.listApiKeys(user?.id),
  });
});

platformRouter.post('/security/apikeys/:id/revoke', (req, res) => {
  const ok = store.revokeApiKey(req.params.id);
  res.json({ ok, apiKeys: store.listApiKeys(resolveCurrentUser(req)?.id) });
});

platformRouter.post('/security/alerts/:id/ack', (req, res) => {
  const ok = store.acknowledgeSecurityAlert(req.params.id);
  res.json({ ok, alerts: store.getSecurityAlerts() });
});

// =========================================================================
// 13. SUPPORT CENTER & MEMBERSHIP
// =========================================================================
platformRouter.get('/support/tickets', (req, res) => {
  const user = resolveCurrentUser(req);
  res.json({
    ok: true,
    tickets: store.getSupportTickets(user?.id),
  });
});

platformRouter.post('/support/tickets', (req, res) => {
  const user = resolveCurrentUser(req);
  const { email, subject, category, priority, message } = req.body || {};
  const contactName = user?.name || (typeof email === 'string' ? email.trim() : '');
  if (!contactName || !subject || !message) {
    return res.status(400).json({ error: 'Contact email/name, subject, and message are required.' });
  }
  const ticket = store.createSupportTicket({
    userId: user?.id || contactName,
    userName: contactName,
    subject: String(subject).slice(0, 120),
    category: category || 'Deployment',
    priority: priority || 'normal',
    message: String(message).slice(0, 1200),
  });
  res.json({ ok: true, ticket });
});

platformRouter.post('/support/tickets/:id/reply', (req, res) => {
  const { message } = req.body || {};
  const user = resolveCurrentUser(req);
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Reply message is required.' });
  }
  const updated = store.replySupportTicket(
    req.params.id,
    'user',
    user?.name || 'Workspace Member',
    message.slice(0, 1000)
  );
  if (!updated) return res.status(404).json({ error: 'Ticket not found.' });
  res.json({ ok: true, ticket: updated });
});

platformRouter.get('/membership', (req, res) => {
  const { ownerToken, clientId } = getIds(req);
  const user = resolveCurrentUser(req);
  const limits = store.getSlotLimits();
  const ownedBotsCount = whatsappManager.getUserSessionsSummary(ownerToken, clientId).length;
  res.json({
    ok: true,
    user,
    plan: user?.plan || 'free',
    limits,
    ownedBotsCount,
    subscriptionHistory: store.getSubscriptionRequests(user?.id),
    requests: store.getSubscriptionRequests(user?.id),
  });
});

platformRouter.post('/membership/request-upgrade', (req, res) => {
  const user = resolveCurrentUser(req);
  const { paymentMethod, referenceCode, notes, contactEmail, contactName } = req.body || {};
  if (!referenceCode || typeof referenceCode !== 'string' || referenceCode.trim().length < 3) {
    return res.status(400).json({ error: 'Please provide a valid payment or order reference ID for verification.' });
  }
  const reqItem = store.createSubscriptionRequest({
    userId: user?.id || `guest_${Date.now()}`,
    userName: user?.name || String(contactName || 'Workspace Member').slice(0, 60),
    userEmail: user?.email || String(contactEmail || 'unauthenticated@sayron.local').slice(0, 80),
    requestedPlan: 'premium',
    paymentMethod: String(paymentMethod || 'Manual Transfer'),
    referenceCode: referenceCode.trim().slice(0, 64),
    notes: String(notes || '').slice(0, 300),
  });
  res.json({
    ok: true,
    request: reqItem,
    message: 'Upgrade request submitted with status "Pending Verification". An admin must verify it before activating Premium slots.',
  });
});

// =========================================================================
// 14. ADMIN PLATFORM CONTROL EXTENSIONS (/api/admin/platform/*)
// =========================================================================
adminPlatformRouter.use(requireAdminAuth);

adminPlatformRouter.get('/overview', (_req, res) => {
  res.json({
    ok: true,
    users: store.listPlatformUsers(),
    slotLimits: store.getSlotLimits(),
    subscriptionRequests: store.getSubscriptionRequests(),
    tickets: store.getSupportTickets(),
    plugins: store.getPlugins(),
    reports: store.getCommunityReports(),
    announcements: store.getCommunityPosts().filter((p) => p.type === 'announcement'),
  });
});

adminPlatformRouter.post('/users/:userId/suspend', (req, res) => {
  const suspended = Boolean(req.body?.suspended);
  const user = store.setPlatformUserSuspension(req.params.userId, suspended);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ ok: true, user });
});

adminPlatformRouter.post('/slot-limits', (req, res) => {
  const { freeMaxBots, premiumMaxBots, maxSessionsPerServer } = req.body || {};
  const updated = store.updateSlotLimits({
    freeMaxBots: typeof freeMaxBots === 'number' ? Math.max(1, freeMaxBots) : undefined,
    premiumMaxBots: typeof premiumMaxBots === 'number' ? Math.max(2, premiumMaxBots) : undefined,
    maxSessionsPerServer:
      typeof maxSessionsPerServer === 'number' ? Math.max(1, maxSessionsPerServer) : undefined,
  });
  res.json({ ok: true, slotLimits: updated });
});

adminPlatformRouter.post('/subscriptions/:id/resolve', (req, res) => {
  const { status, adminNote } = req.body || {};
  if (status !== 'approved' && status !== 'rejected') {
    return res.status(400).json({ error: 'Status must be approved or rejected.' });
  }
  const updated = store.resolveSubscriptionRequest(req.params.id, status, adminNote);
  if (!updated) return res.status(404).json({ error: 'Subscription request not found.' });
  res.json({ ok: true, request: updated });
});

adminPlatformRouter.post('/tickets/:id/reply', (req, res) => {
  const { message, status } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Reply message is required.' });
  }
  const updated = store.replySupportTicket(req.params.id, 'admin', 'SUFYAN-X-IK Admin', message, status);
  if (!updated) return res.status(404).json({ error: 'Ticket not found.' });
  res.json({ ok: true, ticket: updated });
});

adminPlatformRouter.post('/plugins', (req, res) => {
  const { id, name, description, category, version, latestVersion, developer, trusted, permissions } =
    req.body || {};
  if (!name || !description || !category) {
    return res.status(400).json({ error: 'Plugin name, description, and category are required.' });
  }
  const item = store.upsertPluginListing({
    id,
    name,
    description,
    category,
    version,
    latestVersion,
    developer,
    trusted,
    permissions,
  });
  res.json({ ok: true, plugin: item, plugins: store.getPlugins() });
});

adminPlatformRouter.post('/announcements', (req, res) => {
  const { title, content, botShowcaseName } = req.body || {};
  if (!title || !content) {
    return res.status(400).json({ error: 'Announcement title and content are required.' });
  }
  const post = store.createCommunityPost({
    authorName: 'SUFYAN-X-IK',
    authorHandle: '@sufyan_x_ik',
    authorRole: 'Founder',
    type: 'announcement',
    title: String(title).slice(0, 120),
    content: String(content).slice(0, 1200),
    botShowcaseName: botShowcaseName || 'Official Release',
    tags: ['announcement', 'release'],
  });
  res.json({ ok: true, post });
});

adminPlatformRouter.delete('/community/posts/:id', (req, res) => {
  const ok = store.deleteCommunityPost(req.params.id);
  res.json({ ok });
});

adminPlatformRouter.post('/reports/:id/resolve', (req, res) => {
  const { removePost } = req.body || {};
  const ok = store.resolveCommunityReport(
    req.params.id,
    removePost ? 'resolved' : 'dismissed',
    Boolean(removePost)
  );
  if (!ok) return res.status(404).json({ error: 'Report not found.' });
  res.json({ ok: true });
});
