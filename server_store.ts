import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  BusinessKnowledge,
  Conversation,
  LogEntry,
  ProductItem,
  FaqItem,
  ChatMessage,
  BotInstanceConfig,
  DeploymentHistoryEntry,
  SessionConnectionLog,
  WorkflowItem,
  WorkflowExecutionLog,
  PluginItem,
  PluginPermission,
  BotLabTestConfig,
  BotLabRunLog,
  CommunityPost,
  CommunityReport,
  SupportTicket,
  PlatformSlotLimits,
  SubscriptionRequest,
  PlatformUserPublic,
  UserApiKeyRecord,
  SecurityAlert,
  AutoBackupSchedule,
  PlanTier,
} from './src/types.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'xik_store.json');
const STORE_BACKUP_PATH = path.join(DATA_DIR, 'xik_store.bak.json');
// Workspace-persistent config directory (NOT in .gitignore so songs, settings & admin edits survive container rebuilds)
const DURABLE_DIR = path.resolve(process.cwd(), 'data');
const DURABLE_CONFIG_PATH = path.join(DURABLE_DIR, 'admin_persisted_state.json');

function writeJsonAtomic(filePath: string, obj: any) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(obj, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export const DEFAULT_MENU_IMAGE_PATH =
  process.env.MENU_IMAGE || '/src/assets/images/sayron_md_banner_1794054357635.jpg';
export const DEFAULT_CHANNEL_INVITE_CODE =
  process.env.CHANNEL_INVITE_CODE || '0029VbD2ggC9WtCAOvZlwe1I';
export const DEFAULT_CHANNEL_URL = `https://whatsapp.com/channel/${DEFAULT_CHANNEL_INVITE_CODE}`;
export const DEFAULT_CHANNEL_JID =
  process.env.CHANNEL_JID || '120363429680836023@newsletter';

export interface BotSettings {
  prefix: string;
  botName: string;
  botBio: string;
  language: string;
  personality: 'friendly' | 'professional' | 'funny' | 'developer' | 'heavy';
  typingIndicator: boolean;
  autoRead: boolean;
  autoReact: boolean;
  autoReactMode?: 'all' | 'dm' | 'group' | 'cmd';
  autoReactStyle?: 'vip' | 'fire' | 'heart' | 'gaming' | 'islamic' | 'savage' | 'custom';
  autoReactEmojis?: string[];
  autoStatusView: boolean;
  autoStatusLike: boolean;
  statusLikeEmoji: string;
  presenceMode: 'available' | 'composing' | 'paused' | 'unavailable';
  autoTyping?: boolean;
  autoRecording?: boolean;
  maintenanceMode?: boolean;
  botMode: 'public' | 'self' | 'private' | 'maintenance';
  ownerNumber?: string;
  channelJid: string;
  channelInviteCode: string;
  channelName: string;
  menuImage: string;
  menuTitle: string;
  antiDelete?: boolean;
  antiVv?: boolean;
  autoJoin?: boolean;
  callMusic?: boolean;
  callMusicTrackPath?: string;
  callMusicTrackTitle?: string;
  callMusicGainDb?: number;
  callMusicAutoReject?: boolean;
  alwaysOnline?: boolean;
  payInfo?: string;
  welcomeMessage?: string;
}

export interface CustomCommandItem {
  id: string;
  name: string;
  response: string;
  category: string;
  description: string;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
}

export interface CommandRule {
  command: string;
  enabled: boolean;
  cooldownSec: number;
  permission: 'all' | 'admin' | 'owner';
  maxDailyUses?: number;
  usageCount: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  status: 'SUCCESS' | 'WARN' | 'FAIL';
  ip?: string;
}

export interface LoginAttempt {
  id: string;
  timestamp: string;
  ip: string;
  userAgent: string;
  success: boolean;
  reason?: string;
}

export interface WebsiteConfig {
  title: string;
  subtitle: string;
  description: string;
  announcement: string;
  showAnnouncement: boolean;
  bannerUrl: string;
  contactPhone: string;
  channelUrl: string;
  theme: 'cyberpunk-neon' | 'matrix-green' | 'royal-gold';
}

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  coverUrl?: string;
  duration?: string;
  category?: string;
}

export const DEFAULT_SONGS: SongItem[] = [
  {
    id: 'song-1',
    title: 'SAYRON Cyber Phonk (VIP Drift)',
    artist: 'X-IK Beats • SUFYAN-X-IK',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=phonk-drift-112269.mp3',
    coverUrl: '/sayron_md_banner.jpg',
    duration: '2:15',
    category: 'Cyber Phonk',
  },
  {
    id: 'song-2',
    title: 'Neon Tokyo Midnight Lo-Fi',
    artist: 'Cyber Dreamscape',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3?filename=lofi-study-112191.mp3',
    coverUrl: '/sayron_md_banner.jpg',
    duration: '2:40',
    category: 'Midnight Lo-Fi',
  },
  {
    id: 'song-3',
    title: 'Electronic Synthwave Overdrive',
    artist: 'SAYRON MD Audio Core',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=synthwave-80s-110045.mp3',
    coverUrl: '/sayron_md_banner.jpg',
    duration: '3:10',
    category: 'Synthwave',
  },
  {
    id: 'song-4',
    title: 'Arabic Trap & Slowed Reverb',
    artist: 'Sufyan Audio Lab',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2021/08/04/audio_bb630cc098.mp3?filename=middle-eastern-beat-9689.mp3',
    coverUrl: '/sayron_md_banner.jpg',
    duration: '2:30',
    category: 'Slowed & Reverb',
  },
];

export interface AiConfig {
  provider: 'gemini' | 'openai' | 'custom';
  apiKeyMasked?: string;
  model: string;
  maxOutputTokens: number;
  temperature: number;
  enabled: boolean;
  rateLimitPerUser: number;
  customSystemPrompt?: string;
}

export interface DownloaderConfig {
  enabled: boolean;
  maxFileSizeMb: number;
  audioBitrate: '128k' | '192k' | '320k';
  allowVideo: boolean;
  allowAudio: boolean;
  supportedPlatforms: string[];
}

export interface UserMeta {
  jid: string;
  phone: string;
  name?: string;
  role: 'normal' | 'vip' | 'bot_admin' | 'banned';
  commandsBlocked: boolean;
  commandCount: number;
  lastActive: string;
  warnings: number;
  notes?: string;
}

export interface GroupConfig {
  rules: string;
  welcome: boolean;
  welcome2?: boolean;
  customWelcome2?: string;
  goodbye: boolean;
  customGoodbye?: string;
  antilink: boolean;
  antispam: boolean;
  groupAi: boolean;
  antiUnauthorizedAdmin?: boolean;
  authorizedAdmins?: string[];
  antiakick?: boolean;
  noraid?: boolean;
  gcstatusdel?: boolean;
  antiadd?: boolean;
  nofwd?: boolean;
  antimedia?: boolean;
  nostick?: boolean;
  antibot?: boolean;
  antipaymsg?: boolean;
  antidel?: boolean;
  antiscam?: boolean;
  antitag?: boolean;
  banstick?: boolean;
  bannedStickerHashes?: string[];
  slowmodeSec?: number;
  mutedUsers?: Record<string, number>;
  antigm?: boolean;
  antigroupstatus?: boolean;
  antimod?: boolean;
  pdm?: boolean;
  approval?: boolean;
  warnLimit?: number;
  customWelcome?: string;
}

export interface ReminderItem {
  id: string;
  jid: string;
  message: string;
  triggerAt: string;
}

export interface TodoItem {
  id: string;
  task: string;
  done: boolean;
  createdAt: string;
}

export interface StoredPlatformUser {
  id: string;
  name: string;
  handle: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: 'user' | 'premium' | 'admin';
  plan: PlanTier;
  suspended: boolean;
  bio: string;
  avatarUrl: string;
  showcaseTitle: string;
  preferredLanguage: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface StoredUserSession {
  token: string;
  userId: string;
  ip: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
}

export interface StoredApiKey extends UserApiKeyRecord {
  userId: string;
  keyHash: string;
}

interface PersistedStore {
  storeVersion?: number;
  aiMode: boolean;
  adminPinHash: string;
  settings: BotSettings;
  groupConfigs: Record<string, GroupConfig>;
  warnings: Record<string, number>;
  memories: Record<string, string[]>;
  notes: Record<string, string[]>;
  todos: Record<string, TodoItem[]>;
  blockedUsers: string[];
  business: BusinessKnowledge;
  conversations: Conversation[];
  logs: LogEntry[];
  customCommands: Record<string, CustomCommandItem>;
  commandRules: Record<string, CommandRule>;
  userMetas: Record<string, UserMeta>;
  auditLogs: AuditLogEntry[];
  loginAttempts: LoginAttempt[];
  aiConfig: AiConfig;
  downloaderConfig: DownloaderConfig;
  websiteConfig: WebsiteConfig;
  songsPlaylist: SongItem[];
  commandExecutions: Record<string, number>;
  sudoNumbers?: string[];
  customVars?: Record<string, string>;
  botConfigs?: Record<string, BotInstanceConfig>;
  deploymentHistory?: DeploymentHistoryEntry[];
  sessionConnectionLogs?: Record<string, SessionConnectionLog[]>;
  workflows?: WorkflowItem[];
  workflowExecutions?: WorkflowExecutionLog[];
  plugins?: PluginItem[];
  botLabConfigs?: BotLabTestConfig[];
  botLabLogs?: BotLabRunLog[];
  communityPosts?: CommunityPost[];
  communityReports?: CommunityReport[];
  supportTickets?: SupportTicket[];
  platformUsers?: Record<string, StoredPlatformUser>;
  userAuthSessions?: Record<string, StoredUserSession>;
  userApiKeys?: StoredApiKey[];
  securityAlerts?: SecurityAlert[];
  subscriptionRequests?: SubscriptionRequest[];
  slotLimits?: PlatformSlotLimits;
  backupSchedule?: AutoBackupSchedule;
  analytics: {
    totalMessagesProcessed: number;
    aiRepliesSent: number;
    ownerTakeovers: number;
    groupFilteredCount: number;
    codeSnippetsGenerated: number;
  };
}

const CURRENT_STORE_VERSION = 10;

const DEFAULT_SLOT_LIMITS: PlatformSlotLimits = {
  freeMaxBots: 2,
  premiumMaxBots: 6,
  freeMaxWorkflows: 5,
  premiumMaxWorkflows: 25,
  freeMaxPlugins: 4,
  premiumMaxPlugins: 12,
  maxSessionsPerServer: 8,
};

const DEFAULT_PLUGINS: PluginItem[] = [
  {
    id: 'plugin-antivv-vault',
    name: 'View-Once Media Vault',
    description: 'Caches incoming View-Once media metadata and enables .vv / .vv2 / .antivv recovery workflows.',
    category: 'Security',
    version: '2.4.0',
    latestVersion: '2.4.0',
    developer: 'SUFYAN-X-IK Core',
    installed: true,
    enabled: true,
    trusted: true,
    permissions: ['read_messages', 'manage_media'],
    grantedPermissions: ['read_messages', 'manage_media'],
    updateAvailable: false,
    installCount: 0,
  },
  {
    id: 'plugin-antidelete-shield',
    name: 'Anti-Delete Message Shield',
    description: 'Retains temporary message snapshots in memory so revoked messages can be inspected when Anti-Delete is enabled.',
    category: 'Security',
    version: '2.1.0',
    latestVersion: '2.2.0',
    developer: 'SUFYAN-X-IK Core',
    installed: true,
    enabled: false,
    trusted: true,
    permissions: ['read_messages', 'send_replies'],
    grantedPermissions: ['read_messages', 'send_replies'],
    updateAvailable: true,
    installCount: 0,
  },
  {
    id: 'plugin-status-reactor',
    name: 'Auto Status View & Reactor',
    description: 'Automatically views WhatsApp contact statuses and optionally sends your configured reaction emoji.',
    category: 'Automation',
    version: '1.8.0',
    latestVersion: '1.8.0',
    developer: 'SAYRON Automation Labs',
    installed: true,
    enabled: true,
    trusted: true,
    permissions: ['status_automation'],
    grantedPermissions: ['status_automation'],
    updateAvailable: false,
    installCount: 0,
  },
  {
    id: 'plugin-keyword-responder',
    name: 'Visual Keyword Auto-Responder',
    description: 'Powers instant rule-based replies and routing triggers created inside the Visual Automation Studio.',
    category: 'Automation',
    version: '3.0.1',
    latestVersion: '3.0.1',
    developer: 'SUFYAN-X-IK Core',
    installed: true,
    enabled: true,
    trusted: true,
    permissions: ['read_messages', 'send_replies'],
    grantedPermissions: ['read_messages', 'send_replies'],
    updateAvailable: false,
    installCount: 0,
  },
  {
    id: 'plugin-group-guardian',
    name: 'Group Sentinel & Anti-Link',
    description: 'Monitors group links, mass-mentions, and warn thresholds per group policy.',
    category: 'Group Ops',
    version: '2.3.0',
    latestVersion: '2.3.0',
    developer: 'SUFYAN-X-IK Core',
    installed: true,
    enabled: true,
    trusted: true,
    permissions: ['read_messages', 'group_moderation', 'send_replies'],
    grantedPermissions: ['read_messages', 'group_moderation', 'send_replies'],
    updateAvailable: false,
    installCount: 0,
  },
  {
    id: 'plugin-gemini-crm',
    name: 'Gemini Lead & Support Router',
    description: 'Analyzes incoming customer inquiries with Gemini AI and flags owner handover conversations in Live Chat.',
    category: 'AI & CRM',
    version: '1.9.2',
    latestVersion: '2.0.0',
    developer: 'SAYRON AI Division',
    installed: false,
    enabled: false,
    trusted: true,
    permissions: ['read_messages', 'send_replies', 'analytics_read'],
    grantedPermissions: ['read_messages', 'analytics_read'],
    updateAvailable: true,
    installCount: 0,
  },
  {
    id: 'plugin-media-studio',
    name: 'HD Media & Sticker Converter',
    description: 'Enhances .sticker, .toimg, .song, and .video pipelines with smart size validation.',
    category: 'Media',
    version: '2.0.4',
    latestVersion: '2.0.4',
    developer: 'SAYRON Media Team',
    installed: false,
    enabled: false,
    trusted: true,
    permissions: ['read_messages', 'manage_media', 'send_replies'],
    grantedPermissions: ['read_messages', 'manage_media'],
    updateAvailable: false,
    installCount: 0,
  },
];

const DEFAULT_WORKFLOWS: WorkflowItem[] = [
  {
    id: 'wf-welcome-starter',
    name: 'New Contact Welcome Greeting',
    description: 'Greets first-time DM contacts with your configured SAYRON MD welcome message.',
    enabled: false,
    triggerType: 'new_user',
    triggerValue: 'first_message',
    conditionType: 'dm_only',
    conditionValue: '',
    actionType: 'send_reply',
    actionPayload: 'Assalam o Alaikum! Welcome to SAYRON MD Bot Platform. Send .menu to explore commands or ask your question directly.',
    runCount: 0,
    createdAt: '2026-11-24T00:00:00.000Z',
  },
  {
    id: 'wf-support-router',
    name: 'Support & Order Handover Router',
    description: 'Flags urgent support or payment queries in Live Chat for immediate owner attention.',
    enabled: false,
    triggerType: 'support_request',
    triggerValue: 'support, help, payment, order, issue, problem',
    conditionType: 'dm_only',
    conditionValue: '',
    actionType: 'route_support',
    actionPayload: 'Your support request has been prioritized in our Live Chat console. Our team will respond shortly.',
    runCount: 0,
    createdAt: '2026-11-24T00:00:00.000Z',
  },
  {
    id: 'wf-price-keyword',
    name: 'Pricing & Packages Auto-Reply',
    description: 'Replies automatically when someone asks about price, package, or rates.',
    enabled: false,
    triggerType: 'keyword',
    triggerValue: 'price, rates, package, buy',
    conditionType: 'dm_only',
    conditionValue: '',
    actionType: 'send_reply',
    actionPayload: 'Check our active services and packages! Reply with .menu or ask specifically about CapCut Pro, ChatGPT Plus, or Custom Bot Development.',
    runCount: 0,
    createdAt: '2026-11-24T00:00:00.000Z',
  },
];

const DEFAULT_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post-launch-sayron',
    type: 'announcement',
    title: 'SAYRON MD Ultimate Bot Platform Now Live',
    content: 'Welcome to the upgraded SAYRON MD SaaS workspace — manage multiple WhatsApp bot nodes, customize Gemini AI Brain, build visual keyword workflows, and test commands safely inside Bot Lab before deploying live.',
    authorName: 'SUFYAN-X-IK',
    authorHandle: '@sufyan_x_ik',
    authorRole: 'Founder',
    tags: ['Release', 'Platform', 'Multi-Device'],
    likes: 0,
    pinned: true,
    comments: [],
    createdAt: '2026-11-24T00:00:00.000Z',
  },
  {
    id: 'post-tutorial-qr-desktop',
    type: 'tutorial',
    title: 'Guide: Desktop (Mac • QR) vs Phone Pairing Code Linking',
    content: 'Use Desktop (Mac • QR) with QR Code scanning for full desktop linked-device capabilities including View-Once recovery (.vv / .vv2 / .antivv on). When using 8-digit phone Pairing Code, the platform automatically routes through Safari/Chrome Web handshake for reliable linking.',
    authorName: 'SUFYAN-X-IK',
    authorHandle: '@sufyan_x_ik',
    authorRole: 'Founder',
    tags: ['Tutorial', 'Linking', 'View-Once'],
    likes: 0,
    pinned: false,
    comments: [],
    createdAt: '2026-11-24T00:00:00.000Z',
  },
];

function hashPin(pin: string): string {
  return crypto.createHash('sha256').update(`xik_salt_${pin}`).digest('hex');
}

const DEFAULT_SETTINGS: BotSettings = {
  prefix: '.',
  botName: 'SAYRON MD',
  botBio: 'Official SAYRON MD • Developed by SUFYAN-X-IK',
  language: 'Roman Urdu',
  personality: 'friendly',
  typingIndicator: true,
  autoRead: true,
  autoReact: false,
  autoStatusView: true,
  autoStatusLike: true,
  statusLikeEmoji: '💚',
  presenceMode: 'available',
  maintenanceMode: false,
  autoTyping: true,
  autoRecording: false,
  botMode: 'public',
  ownerNumber: '923136851406',
  channelJid: DEFAULT_CHANNEL_JID,
  channelInviteCode: DEFAULT_CHANNEL_INVITE_CODE,
  channelName: 'SAYRON MD • X-IK AI',
  menuImage: DEFAULT_MENU_IMAGE_PATH,
  menuTitle: 'SAYRON MD BOT',
  antiDelete: false,
  antiVv: false,
  autoJoin: false,
  callMusic: false,
  alwaysOnline: true,
  payInfo:
    'EasyPaisa / JazzCash / SadaPay: +92 313 6851406 (SUFYAN-X-IK)\nSend payment screenshot after transfer.',
};

const DEFAULT_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-capcut-pro',
    name: 'CapCut Pro Official Subscription',
    description:
      'Full access to CapCut Pro cloud storage, premium transitions, AI captions, 4K 60fps export, and no watermark on PC & Mobile.',
    price: 'PKR 350 / Month (Shared) or PKR 600 / Month (Private Account)',
    features: [
      '4K Ultra HD Export without watermark',
      'All Pro effects, auto-captions & background removal',
      'Works on Android, iOS, Windows & Mac',
      'Full 28-Day replacement warranty included',
    ],
    availability: 'Available',
    paymentMethods: 'EasyPaisa, JazzCash, SadaPay, NayaPay, Bank Transfer',
    deliveryMethod:
      'Instant delivery on WhatsApp within 5–10 minutes after payment verification.',
    supportInfo: '24/7 warranty support via WhatsApp.',
    category: 'AI & Digital Tools',
  },
  {
    id: 'prod-chatgpt-plus',
    name: 'ChatGPT Plus / Pro AI Workspace Access',
    description:
      'High-speed access to latest GPT-4o / Pro models, coding assistant, file analysis, and image generation.',
    price: 'PKR 800 / Month',
    features: [
      'Unlimited fast responses & code generation',
      'Custom GPTs and file uploads',
      'Full 30-day warranty by SUFYAN-X-IK',
    ],
    availability: 'Available',
    paymentMethods: 'EasyPaisa, JazzCash, SadaPay, NayaPay',
    deliveryMethod: 'Instant activation within 10 minutes.',
    supportInfo: 'Full replacement & login support.',
    category: 'AI & Digital Tools',
  },
  {
    id: 'prod-web-dev',
    name: 'Website, Bot & Custom Coding Services',
    description:
      'Full-stack websites, WhatsApp automation bots, Python/Node.js scripts, and custom AI integrations built by SUFYAN-X-IK.',
    price: 'Starting from PKR 3,500 (Custom quote based on project)',
    features: [
      'Modern responsive UI + fast backend',
      'Complete source code & deployment help',
      'Direct technical support from SUFYAN-X-IK',
    ],
    availability: 'Available',
    paymentMethods: 'EasyPaisa, JazzCash, Bank Transfer, USDT',
    deliveryMethod: 'Delivered via GitHub / ZIP / Live Deployment.',
    supportInfo: 'Free bug fixes & maintenance support.',
    category: 'Development & Coding',
  },
];

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-payment',
    question: 'Payment kaise karni hai aur account kab milega?',
    answer:
      'Aap EasyPaisa, JazzCash, SadaPay ya NayaPay par payment bhej kar screenshot send karein. Verification ke foran baad 5 se 10 minute mein aapka account/service activate kar di jati hai.',
  },
  {
    id: 'faq-warranty',
    question: 'Agar account mein koi issue aaye to kya warranty hai?',
    answer:
      'Bilkul! Har subscription ke sath full warranty hoti hai. Agar koi bhi login ya subscription issue aaye to foran replacement ya fix diya jata hai.',
  },
];

const DEFAULT_BUSINESS: BusinessKnowledge = {
  businessName: 'X-IK AI Official Hub',
  ownerName: 'SUFYAN-X-IK',
  ownerRole: 'Founder, Lead Developer & AI Architect',
  ownerBio:
    'SUFYAN-X-IK is a full-stack developer, AI automation specialist, and digital entrepreneur.',
  ownerStatus: 'Available',
  contactNumbers: '+92 313 6851406',
  workingHours: '24/7 Active',
  supportedLanguages: ['Urdu', 'Roman Urdu', 'English', 'Punjabi', 'Hindi'],
  toneOfVoice:
    'Mirror the user: sweet & respectful when spoken to nicely; savage heavy roast if someone is abusive or disrespectful.',
  customInstructions:
    'Always represent X-IK AI and owner SUFYAN-X-IK with loyalty. Keep normal replies short (1-3 lines).',
  products: DEFAULT_PRODUCTS,
  faqs: DEFAULT_FAQS,
};

class StoreManager {
  private data: PersistedStore;
  private activeReminders: ReminderItem[] = [];
  public readonly bootTimeMs = Date.now();

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    const defaults: PersistedStore = {
      storeVersion: CURRENT_STORE_VERSION,
      aiMode: false,
      adminPinHash: hashPin('1234'),
      settings: DEFAULT_SETTINGS,
      groupConfigs: {},
      warnings: {},
      memories: {},
      notes: {},
      todos: {},
      blockedUsers: [],
      business: DEFAULT_BUSINESS,
      conversations: [],
      logs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          level: 'INFO',
          event: 'X-IK AI System Online',
          details: 'SUFYAN-X-IK Official Bot initialized.',
        },
      ],
      customCommands: {},
      commandRules: {},
      userMetas: {},
      auditLogs: [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: 'System',
          action: 'INIT',
          details: 'SUFYAN-X-IK 3D Cyber Admin Engine initialized.',
          status: 'SUCCESS',
        },
      ],
      loginAttempts: [],
      aiConfig: {
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        maxOutputTokens: 2048,
        temperature: 0.7,
        enabled: true,
        rateLimitPerUser: 40,
        customSystemPrompt: 'You are SUFYAN-X-IK AI, an elite, helpful cyber AI assistant.',
      },
      downloaderConfig: {
        enabled: true,
        maxFileSizeMb: 100,
        audioBitrate: '192k',
        allowVideo: true,
        allowAudio: true,
        supportedPlatforms: ['YouTube', 'SoundCloud', 'JioSaavn', 'TikTok', 'Instagram', 'Facebook', 'Spotify'],
      },
      websiteConfig: {
        title: 'SAYRON MD BOT • Supreme Cyber AI',
        subtitle: '24/7 Heavy WhatsApp AI Bot & Multi-Device Automation Engine',
        description: 'SAYRON MD BOT - Supreme 24/7 Heavy WhatsApp AI Bot developed by SUFYAN-X-IK.',
        announcement: '🔥 SAYRON MD Active • Developed by SUFYAN-X-IK',
        showAnnouncement: true,
        bannerUrl: DEFAULT_MENU_IMAGE_PATH,
        contactPhone: '+92 313 6851406',
        channelUrl: DEFAULT_CHANNEL_URL,
        theme: 'cyberpunk-neon',
      },
      songsPlaylist: [...DEFAULT_SONGS],
      commandExecutions: {},
      sudoNumbers: [],
      customVars: {},
      botConfigs: {},
      deploymentHistory: [],
      sessionConnectionLogs: {},
      workflows: [...DEFAULT_WORKFLOWS],
      workflowExecutions: [],
      plugins: [...DEFAULT_PLUGINS],
      botLabConfigs: [],
      botLabLogs: [],
      communityPosts: [...DEFAULT_COMMUNITY_POSTS],
      communityReports: [],
      supportTickets: [],
      platformUsers: {},
      userAuthSessions: {},
      userApiKeys: [],
      securityAlerts: [],
      subscriptionRequests: [],
      slotLimits: { ...DEFAULT_SLOT_LIMITS },
      backupSchedule: {
        enabled: true,
        intervalHours: 24,
        encryptCredentials: true,
      },
      analytics: {
        totalMessagesProcessed: 0,
        aiRepliesSent: 0,
        ownerTakeovers: 0,
        groupFilteredCount: 0,
        codeSnippetsGenerated: 0,
      },
    };

    let loadedLocal: any = null;
    for (const candidatePath of [STORE_PATH, STORE_BACKUP_PATH]) {
      if (fs.existsSync(candidatePath)) {
        try {
          loadedLocal = JSON.parse(fs.readFileSync(candidatePath, 'utf-8'));
          break;
        } catch {
          loadedLocal = null;
        }
      }
    }

    let loadedDurable: any = null;
    if (fs.existsSync(DURABLE_CONFIG_PATH)) {
      try {
        loadedDurable = JSON.parse(fs.readFileSync(DURABLE_CONFIG_PATH, 'utf-8'));
      } catch {
        loadedDurable = null;
      }
    }

    // Prefer whichever durable state exists: if local store was wiped on restart, hydrate from data/admin_persisted_state.json!
    const parsed = loadedLocal || {};
    const durableTimestamp = Date.parse(loadedDurable?.durableUpdatedAt || '') || 0;
    const localTimestamp = Date.parse(parsed?.durableUpdatedAt || '') || 0;
    const useDurableOverride =
      Boolean(loadedDurable) && (!loadedLocal || durableTimestamp >= localTimestamp);

    const effective = useDurableOverride
      ? {
          ...parsed,
          ...loadedDurable,
          settings: {
            ...(parsed?.settings || {}),
            ...(loadedDurable?.settings || {}),
          },
          websiteConfig: {
            ...(parsed?.websiteConfig || {}),
            ...(loadedDurable?.websiteConfig || {}),
          },
          aiConfig: {
            ...(parsed?.aiConfig || {}),
            ...(loadedDurable?.aiConfig || {}),
          },
          downloaderConfig: {
            ...(parsed?.downloaderConfig || {}),
            ...(loadedDurable?.downloaderConfig || {}),
          },
          business: {
            ...(parsed?.business || {}),
            ...(loadedDurable?.business || {}),
          },
        }
      : parsed;

    if (loadedLocal || loadedDurable) {
      try {
        const isUpgradeToV7 = (effective.storeVersion || 0) < 7;
        const oldJid = effective?.settings?.channelJid || '';
        const isFakePlaceholderJid =
          oldJid === '120363398002948512@newsletter' ||
          oldJid === '120363000000000000@newsletter';

        const sanitizeLegacyOwner = (rawVal: string): string => {
          const rawStr = String(rawVal ?? '').trim();
          if (!rawStr) return '';
          const legacyRemoved = new Set(['923464267218', '03464267218', '3464267218', '923708392045', '03708392045', '3708392045']);
          const tokens = rawStr
            .split(/[,;\s|/]+/)
            .map((t) => t.replace(/[^0-9]/g, ''))
            .filter((t) => t.length >= 7)
            .map((t) => (t.length === 11 && t.startsWith('03') ? `92${t.slice(1)}` : t));
          const hadLegacy = tokens.some((t) => legacyRemoved.has(t));
          const filtered = Array.from(new Set(tokens.filter((t) => !legacyRemoved.has(t))));
          if (filtered.length > 0) return filtered.join(', ');
          return hadLegacy ? '923136851406' : '';
        };

        const hasExplicitOwner = Boolean(
          effective?.settings &&
            Object.prototype.hasOwnProperty.call(effective.settings, 'ownerNumber')
        );
        const rawSavedOwner = hasExplicitOwner
          ? String(effective.settings.ownerNumber ?? '')
          : (effective?.business?.contactNumbers ??
            effective?.websiteConfig?.contactPhone ??
            '923136851406');
        const savedOwnerNumber = sanitizeLegacyOwner(rawSavedOwner) || (hasExplicitOwner && !rawSavedOwner.trim() ? '' : '923136851406');
        const rawPayInfo = String(effective?.settings?.payInfo ?? DEFAULT_SETTINGS.payInfo ?? '');
        const cleanPayInfo = rawPayInfo.replace(/(\+?92[\s-]?346[\s-]?4267218|0346[\s-]?4267218)/g, '+92 313 6851406');
        const rawChannelUrl = String(effective?.websiteConfig?.channelUrl || DEFAULT_CHANNEL_URL);
        const cleanChannelUrl = rawChannelUrl.replace(/^(https:\/\/whatsapp\.com\/channel\/)+/i, 'https://whatsapp.com/channel/');

        this.data = {
          ...defaults,
          ...effective,
          songsPlaylist: Array.isArray(effective.songsPlaylist)
            ? effective.songsPlaylist
            : [...DEFAULT_SONGS],
          storeVersion: CURRENT_STORE_VERSION,
          settings: {
            ...DEFAULT_SETTINGS,
            ...(effective.settings || {}),
            ownerNumber: savedOwnerNumber,
            payInfo: cleanPayInfo,
            menuImage: effective?.settings?.menuImage || DEFAULT_MENU_IMAGE_PATH,
            channelInviteCode:
              effective?.settings?.channelInviteCode || DEFAULT_CHANNEL_INVITE_CODE,
            channelJid: isFakePlaceholderJid || isUpgradeToV7 ? '' : oldJid,
          },
          groupConfigs: effective.groupConfigs || {},
          warnings: effective.warnings || {},
          memories: effective.memories || {},
          notes: effective.notes || {},
          todos: effective.todos || {},
          blockedUsers: effective.blockedUsers || [],
          customCommands: effective.customCommands || {},
          commandRules: effective.commandRules || {},
          userMetas: effective.userMetas || {},
          auditLogs: effective.auditLogs || defaults.auditLogs,
          loginAttempts: effective.loginAttempts || [],
          aiConfig: {
            ...defaults.aiConfig,
            ...(effective.aiConfig || {}),
          },
          downloaderConfig: {
            ...defaults.downloaderConfig,
            ...(effective.downloaderConfig || {}),
          },
          websiteConfig: {
            ...defaults.websiteConfig,
            ...(effective.websiteConfig || {}),
            channelUrl: cleanChannelUrl,
            contactPhone:
              effective?.websiteConfig?.contactPhone !== undefined
                ? sanitizeLegacyOwner(String(effective.websiteConfig.contactPhone)) || savedOwnerNumber
                : savedOwnerNumber,
          },
          commandExecutions: effective.commandExecutions || {},
          sudoNumbers: Array.isArray(effective.sudoNumbers) ? effective.sudoNumbers : [],
          customVars:
            effective.customVars && typeof effective.customVars === 'object'
              ? effective.customVars
              : {},
          botConfigs:
            effective.botConfigs && typeof effective.botConfigs === 'object'
              ? effective.botConfigs
              : {},
          deploymentHistory: Array.isArray(effective.deploymentHistory)
            ? effective.deploymentHistory
            : [],
          sessionConnectionLogs:
            effective.sessionConnectionLogs && typeof effective.sessionConnectionLogs === 'object'
              ? effective.sessionConnectionLogs
              : {},
          workflows: Array.isArray(effective.workflows)
            ? effective.workflows
            : [...DEFAULT_WORKFLOWS],
          workflowExecutions: Array.isArray(effective.workflowExecutions)
            ? effective.workflowExecutions
            : [],
          plugins: Array.isArray(effective.plugins) && effective.plugins.length > 0
            ? effective.plugins
            : [...DEFAULT_PLUGINS],
          botLabConfigs: Array.isArray(effective.botLabConfigs) ? effective.botLabConfigs : [],
          botLabLogs: Array.isArray(effective.botLabLogs) ? effective.botLabLogs : [],
          communityPosts:
            Array.isArray(effective.communityPosts) && effective.communityPosts.length > 0
              ? effective.communityPosts
              : [...DEFAULT_COMMUNITY_POSTS],
          communityReports: Array.isArray(effective.communityReports)
            ? effective.communityReports
            : [],
          supportTickets: Array.isArray(effective.supportTickets) ? effective.supportTickets : [],
          platformUsers:
            effective.platformUsers && typeof effective.platformUsers === 'object'
              ? effective.platformUsers
              : {},
          userAuthSessions:
            effective.userAuthSessions && typeof effective.userAuthSessions === 'object'
              ? effective.userAuthSessions
              : {},
          userApiKeys: Array.isArray(effective.userApiKeys) ? effective.userApiKeys : [],
          securityAlerts: Array.isArray(effective.securityAlerts) ? effective.securityAlerts : [],
          subscriptionRequests: Array.isArray(effective.subscriptionRequests)
            ? effective.subscriptionRequests
            : [],
          slotLimits: {
            ...DEFAULT_SLOT_LIMITS,
            ...(effective.slotLimits || {}),
          },
          backupSchedule: {
            enabled: true,
            intervalHours: 24,
            encryptCredentials: true,
            ...(effective.backupSchedule || {}),
          },
          business: {
            ...DEFAULT_BUSINESS,
            ...(effective.business || {}),
            contactNumbers:
              effective?.business?.contactNumbers !== undefined
                ? sanitizeLegacyOwner(String(effective.business.contactNumbers)) || savedOwnerNumber
                : savedOwnerNumber,
          },
          analytics: {
            ...defaults.analytics,
            ...(effective.analytics || {}),
          },
        };
        this.save(true, !loadedDurable);
      } catch {
        this.data = defaults;
        this.save(true, true);
      }
    } else {
      this.data = defaults;
      this.save(true, true);
    }

    const flushSync = () => this.flushPendingSave();
    process.once('SIGTERM', flushSync);
    process.once('SIGINT', flushSync);
    process.once('beforeExit', flushSync);
  }

  private saveTimer: NodeJS.Timeout | null = null;

  private buildDurableSnapshot() {
    return {
      durableUpdatedAt: (this.data as any).durableUpdatedAt || new Date().toISOString(),
      storeVersion: CURRENT_STORE_VERSION,
      aiMode: this.data.aiMode,
      adminPinHash: this.data.adminPinHash,
      settings: this.data.settings,
      groupConfigs: this.data.groupConfigs,
      warnings: this.data.warnings,
      memories: this.data.memories,
      notes: this.data.notes,
      todos: this.data.todos,
      blockedUsers: this.data.blockedUsers,
      business: this.data.business,
      customCommands: this.data.customCommands,
      commandRules: this.data.commandRules,
      userMetas: this.data.userMetas,
      aiConfig: this.data.aiConfig,
      downloaderConfig: this.data.downloaderConfig,
      websiteConfig: this.data.websiteConfig,
      songsPlaylist: this.data.songsPlaylist,
      sudoNumbers: this.data.sudoNumbers || [],
      customVars: this.data.customVars || {},
      botConfigs: this.data.botConfigs || {},
      deploymentHistory: (this.data.deploymentHistory || []).slice(0, 100),
      workflows: this.data.workflows || [],
      plugins: this.data.plugins || [],
      botLabConfigs: this.data.botLabConfigs || [],
      communityPosts: this.data.communityPosts || [],
      communityReports: this.data.communityReports || [],
      supportTickets: this.data.supportTickets || [],
      platformUsers: this.data.platformUsers || {},
      subscriptionRequests: this.data.subscriptionRequests || [],
      slotLimits: this.data.slotLimits || DEFAULT_SLOT_LIMITS,
      backupSchedule: this.data.backupSchedule || {
        enabled: true,
        intervalHours: 24,
        encryptCredentials: true,
      },
    };
  }

  public flushPendingSave() {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    try {
      writeJsonAtomic(STORE_PATH, this.data);
    } catch {
      // ignore
    }
  }

  private save(immediate = false, persistDurable = false) {
    if (persistDurable) {
      (this.data as any).durableUpdatedAt = new Date().toISOString();
      try {
        writeJsonAtomic(DURABLE_CONFIG_PATH, this.buildDurableSnapshot());
      } catch (e) {
        console.error('Failed to persist durable admin config:', e);
      }
    }

    if (immediate) {
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
      }
      try {
        writeJsonAtomic(STORE_PATH, this.data);
        writeJsonAtomic(STORE_BACKUP_PATH, this.data);
      } catch (e) {
        console.error('Failed to persist store:', e);
      }
      return;
    }

    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      try {
        writeJsonAtomic(STORE_PATH, this.data);
      } catch (e) {
        console.error('Failed to persist store async:', e);
      }
    }, 350);
  }

  public getAiMode(): boolean {
    return this.data.aiMode;
  }

  public setAiMode(enabled: boolean, source = 'Dashboard') {
    this.data.aiMode = enabled;
    this.addLog(
      'ACTION',
      `AI Mode turned ${enabled ? 'ON' : 'OFF'}`,
      `Changed via ${source}`
    );
    this.save(true, true);
  }

  public getSettings(): BotSettings {
    return this.data.settings;
  }

  public updateSettings(partial: Partial<BotSettings>): BotSettings {
    const patch: Partial<BotSettings> & { ownerPhone?: string } = { ...partial };
    const hasOwnerField =
      Object.prototype.hasOwnProperty.call(patch, 'ownerNumber') ||
      Object.prototype.hasOwnProperty.call(patch, 'ownerPhone');
    if (hasOwnerField) {
      const raw = String(patch.ownerNumber ?? patch.ownerPhone ?? '').trim();
      if (!raw) {
        patch.ownerNumber = '';
      } else if (raw.includes(',') || raw.includes(';') || raw.includes(' ') || raw.includes('+')) {
        const parts = raw
          .split(/[,;\s/]+/)
          .map((p) => p.replace(/[^0-9]/g, ''))
          .filter((p) => p.length >= 7);
        patch.ownerNumber = parts.length > 0 ? parts.join(', ') : raw;
      } else {
        const cleanDigits = raw.replace(/[^0-9]/g, '');
        patch.ownerNumber = cleanDigits || raw;
      }
      this.data.business.contactNumbers = String(patch.ownerNumber ?? '');
      this.data.websiteConfig.contactPhone = String(patch.ownerNumber ?? '');
    }
    delete patch.ownerPhone;
    this.data.settings = {
      ...this.data.settings,
      ...patch,
    };
    this.save(true, true);
    return this.data.settings;
  }

  public getGroupConfig(groupJid: string): GroupConfig {
    if (!this.data.groupConfigs[groupJid]) {
      this.data.groupConfigs[groupJid] = {
        rules:
          '1. Respect everyone & SUFYAN-X-IK.\n2. No spam or unauthorized links.\n3. Keep discussions clean.',
        welcome: false,
        goodbye: false,
        antilink: false,
        antispam: false,
        groupAi: false,
        antiUnauthorizedAdmin: false,
        authorizedAdmins: [],
        antiakick: false,
        noraid: false,
        gcstatusdel: false,
        antiadd: false,
        nofwd: false,
        antimedia: false,
        nostick: false,
        antibot: false,
        antipaymsg: false,
        antidel: false,
        antiscam: false,
        antitag: false,
        banstick: false,
        bannedStickerHashes: [],
        welcome2: false,
        slowmodeSec: 0,
        mutedUsers: {},
        antigm: false,
        antigroupstatus: false,
        antimod: false,
        pdm: false,
        approval: false,
        warnLimit: 3,
      };
      this.save();
    }
    if (!Array.isArray(this.data.groupConfigs[groupJid].authorizedAdmins)) {
      this.data.groupConfigs[groupJid].authorizedAdmins = [];
    }
    if (!Array.isArray(this.data.groupConfigs[groupJid].bannedStickerHashes)) {
      this.data.groupConfigs[groupJid].bannedStickerHashes = [];
    }
    if (!this.data.groupConfigs[groupJid].mutedUsers || typeof this.data.groupConfigs[groupJid].mutedUsers !== 'object') {
      this.data.groupConfigs[groupJid].mutedUsers = {};
    }
    if (!this.data.groupConfigs[groupJid].warnLimit) {
      this.data.groupConfigs[groupJid].warnLimit = 3;
    }
    return this.data.groupConfigs[groupJid];
  }

  public getGroupConfigs(): Record<string, GroupConfig> {
    return this.data.groupConfigs || {};
  }

  public updateGroupConfig(groupJid: string, partial: Partial<GroupConfig>): GroupConfig {
    const current = this.getGroupConfig(groupJid);
    this.data.groupConfigs[groupJid] = {
      ...current,
      ...partial,
    };
    this.save(true, true);
    return this.data.groupConfigs[groupJid];
  }

  public addAuthorizedAdmin(groupJid: string, userJid: string): string[] {
    const cfg = this.getGroupConfig(groupJid);
    const set = new Set(cfg.authorizedAdmins || []);
    set.add(userJid);
    cfg.authorizedAdmins = Array.from(set);
    this.save(true, true);
    return cfg.authorizedAdmins;
  }

  public removeAuthorizedAdmin(groupJid: string, userJid: string): string[] {
    const cfg = this.getGroupConfig(groupJid);
    const set = new Set(cfg.authorizedAdmins || []);
    set.delete(userJid);
    cfg.authorizedAdmins = Array.from(set);
    this.save(true, true);
    return cfg.authorizedAdmins;
  }

  public getSudoNumbers(): string[] {
    if (!Array.isArray(this.data.sudoNumbers)) this.data.sudoNumbers = [];
    return this.data.sudoNumbers;
  }

  public addSudoNumber(numOrJid: string): string[] {
    const clean = numOrJid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    if (!clean || clean.length < 7) return this.getSudoNumbers();
    const set = new Set(this.getSudoNumbers());
    set.add(clean);
    this.data.sudoNumbers = Array.from(set);
    this.save(true, true);
    return this.data.sudoNumbers;
  }

  public removeSudoNumber(numOrJid: string): string[] {
    const clean = numOrJid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    this.data.sudoNumbers = this.getSudoNumbers().filter(
      (n) => n !== clean && (n.length < 9 || clean.length < 9 || n.slice(-9) !== clean.slice(-9))
    );
    this.save(true, true);
    return this.data.sudoNumbers;
  }

  public getCustomVars(): Record<string, string> {
    if (!this.data.customVars) this.data.customVars = {};
    return this.data.customVars;
  }

  public setCustomVar(key: string, value: string): Record<string, string> {
    const cleanKey = key.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
    if (!cleanKey) return this.getCustomVars();
    if (!this.data.customVars) this.data.customVars = {};
    this.data.customVars[cleanKey] = value;
    if (cleanKey === 'PAY_INFO' || cleanKey === 'PAYMENT') {
      this.data.settings.payInfo = value;
    }
    this.save(true, true);
    return this.data.customVars;
  }

  public deleteCustomVar(key: string): boolean {
    const cleanKey = key.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
    if (!this.data.customVars || !(cleanKey in this.data.customVars)) return false;
    delete this.data.customVars[cleanKey];
    this.save(true, true);
    return true;
  }

  public addWarning(userJid: string): number {
    const current = this.data.warnings[userJid] || 0;
    this.data.warnings[userJid] = current + 1;
    this.save();
    return this.data.warnings[userJid];
  }

  public getWarnings(userJid: string): number {
    return this.data.warnings[userJid] || 0;
  }

  public resetWarnings(userJid: string): void {
    delete this.data.warnings[userJid];
    this.save();
  }

  public clearWarningsBulk(userJids: string[]): number {
    let cleared = 0;
    for (const j of userJids) {
      if (j in this.data.warnings) {
        delete this.data.warnings[j];
        cleared++;
      }
    }
    if (cleared > 0) this.save();
    return cleared;
  }

  public addMemory(jid: string, text: string): string[] {
    if (!this.data.memories[jid]) {
      this.data.memories[jid] = [];
    }
    this.data.memories[jid].push(text);
    if (this.data.memories[jid].length > 30) {
      this.data.memories[jid] = this.data.memories[jid].slice(-30);
    }
    this.save();
    return this.data.memories[jid];
  }

  public forgetMemory(jid: string, query: string): string[] {
    if (!this.data.memories[jid]) return [];
    if (!query || query.toLowerCase() === 'all') {
      this.data.memories[jid] = [];
    } else {
      const q = query.toLowerCase();
      this.data.memories[jid] = this.data.memories[jid].filter(
        (m) => !m.toLowerCase().includes(q)
      );
    }
    this.save();
    return this.data.memories[jid];
  }

  public getMemories(jid: string): string[] {
    return this.data.memories[jid] || [];
  }

  public addNote(jid: string, text: string): string[] {
    if (!this.data.notes[jid]) {
      this.data.notes[jid] = [];
    }
    if (text.toLowerCase() === 'clear' || text.toLowerCase() === 'reset') {
      this.data.notes[jid] = [];
    } else {
      this.data.notes[jid].push(text);
    }
    this.save();
    return this.data.notes[jid];
  }

  public getNotes(jid: string): string[] {
    return this.data.notes[jid] || [];
  }

  public addTodo(jid: string, text: string): TodoItem[] {
    if (!this.data.todos[jid]) {
      this.data.todos[jid] = [];
    }
    const lower = text.trim().toLowerCase();
    if (lower === 'clear' || lower === 'reset') {
      this.data.todos[jid] = [];
    } else if (lower.startsWith('done ')) {
      const idx = parseInt(lower.replace('done ', '').trim(), 10) - 1;
      if (this.data.todos[jid][idx]) {
        this.data.todos[jid][idx].done = true;
      }
    } else {
      this.data.todos[jid].push({
        id: `todo-${Date.now()}`,
        task: text.trim(),
        done: false,
        createdAt: new Date().toISOString(),
      });
    }
    this.save();
    return this.data.todos[jid];
  }

  public getTodos(jid: string): TodoItem[] {
    return this.data.todos[jid] || [];
  }

  public isUserBlocked(userJid: string): boolean {
    const clean = userJid.split(':')[0].split('@')[0];
    return this.data.blockedUsers.some((b) => b.includes(clean));
  }

  public addBlockedUser(userJid: string) {
    if (!this.isUserBlocked(userJid)) {
      this.data.blockedUsers.push(userJid);
      this.save();
    }
  }

  public removeBlockedUser(userJid: string) {
    const clean = userJid.split(':')[0].split('@')[0];
    this.data.blockedUsers = this.data.blockedUsers.filter((b) => !b.includes(clean));
    this.save();
  }

  public getBlockedUsers(): string[] {
    return this.data.blockedUsers;
  }

  public addReminder(item: ReminderItem) {
    this.activeReminders.push(item);
  }

  public removeReminder(id: string) {
    this.activeReminders = this.activeReminders.filter((r) => r.id !== id);
  }

  public getReminders(jid?: string): ReminderItem[] {
    if (!jid) return this.activeReminders;
    return this.activeReminders.filter((r) => r.jid === jid);
  }

  public clearConversationHistory(jid: string) {
    const conv = this.data.conversations.find((c) => c.jid === jid || c.id === jid);
    if (conv) {
      conv.messages = [];
      conv.topicContext = 'Fresh Session';
      conv.needsOwnerAttention = false;
      this.save();
    }
  }

  public verifyPin(pin: string): boolean {
    return hashPin(pin) === this.data.adminPinHash;
  }

  public updatePin(currentPin: string, newPin: string): boolean {
    if (!this.verifyPin(currentPin)) return false;
    this.data.adminPinHash = hashPin(newPin);
    this.addLog('SECURITY', 'Admin PIN Updated', 'Owner updated the security PIN.');
    this.save(true, true);
    return true;
  }

  public getBusiness(): BusinessKnowledge {
    return this.data.business;
  }

  public updateBusiness(partial: Partial<BusinessKnowledge>): BusinessKnowledge {
    this.data.business = {
      ...this.data.business,
      ...partial,
    };
    this.addLog('INFO', 'Knowledge Base Updated', 'Business profile settings updated.');
    this.save(true, true);
    return this.data.business;
  }

  public getConversations(): Conversation[] {
    return this.data.conversations;
  }

  public getConversation(idOrJid: string): Conversation | undefined {
    return this.data.conversations.find((c) => c.id === idOrJid || c.jid === idOrJid);
  }

  public upsertConversation(conv: Conversation) {
    const idx = this.data.conversations.findIndex(
      (c) => c.id === conv.id || c.jid === conv.jid
    );
    if (idx >= 0) {
      this.data.conversations[idx] = conv;
    } else {
      this.data.conversations.unshift(conv);
    }
    this.save();
  }

  public appendMessage(
    jid: string,
    msg: ChatMessage,
    meta?: {
      customerName?: string;
      phoneNumber?: string;
      isGroup?: boolean;
      detectedLanguage?: string;
      topicContext?: string;
      markHandover?: boolean;
      handoverReason?: string;
    }
  ): Conversation {
    let conv = this.getConversation(jid);
    if (!conv) {
      conv = {
        id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        jid,
        customerName: meta?.customerName || 'WhatsApp User',
        phoneNumber: meta?.phoneNumber || jid.replace('@s.whatsapp.net', ''),
        isGroup: Boolean(meta?.isGroup),
        aiPaused: false,
        needsOwnerAttention: false,
        detectedLanguage: meta?.detectedLanguage || 'Roman Urdu',
        topicContext: meta?.topicContext || 'General Chat',
        lastUpdated: new Date().toISOString(),
        messages: [],
      };
      this.data.conversations.unshift(conv);
    }

    conv.messages.push(msg);
    if (conv.messages.length > 80) {
      conv.messages = conv.messages.slice(-80);
    }

    conv.lastUpdated = msg.timestamp;
    if (meta?.customerName) conv.customerName = meta.customerName;
    if (meta?.detectedLanguage) conv.detectedLanguage = meta.detectedLanguage;
    if (meta?.topicContext) conv.topicContext = meta.topicContext;
    if (meta?.markHandover !== undefined) {
      conv.needsOwnerAttention = meta.markHandover;
      conv.handoverReason = meta.handoverReason;
      if (meta.markHandover) {
        this.data.analytics.ownerTakeovers += 1;
      }
    }

    this.data.analytics.totalMessagesProcessed += 1;
    if (msg.sender === 'ai') {
      this.data.analytics.aiRepliesSent += 1;
      if (msg.files && msg.files.length > 0) {
        this.data.analytics.codeSnippetsGenerated += msg.files.length;
      }
    }

    this.data.conversations.sort(
      (a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
    );

    this.save();
    return conv;
  }

  public setConversationAiPaused(idOrJid: string, paused: boolean): Conversation | undefined {
    const conv = this.getConversation(idOrJid);
    if (!conv) return undefined;
    conv.aiPaused = paused;
    if (paused) {
      conv.needsOwnerAttention = false;
    }
    this.save();
    return conv;
  }

  public incrementGroupFiltered() {
    this.data.analytics.groupFilteredCount += 1;
    this.save();
  }

  public getLogs(): LogEntry[] {
    return this.data.logs;
  }

  public addLog(level: LogEntry['level'], event: string, details: string) {
    const entry: LogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      level,
      event,
      details,
    };
    this.data.logs.unshift(entry);
    if (this.data.logs.length > 150) {
      this.data.logs = this.data.logs.slice(0, 150);
    }
    this.save();
  }

  public getAnalytics() {
    return {
      ...this.data.analytics,
      activeConversations: this.data.conversations.length,
      handoverPendingCount: this.data.conversations.filter((c) => c.needsOwnerAttention)
        .length,
    };
  }

  // =========================================================================
  // 🛡️ ADMIN AUDIT & LOGIN METHODS
  // =========================================================================
  public getAuditLogs(): AuditLogEntry[] {
    return this.data.auditLogs || [];
  }

  public addAuditLog(
    actor: string,
    action: string,
    details: string,
    status: 'SUCCESS' | 'WARN' | 'FAIL' = 'SUCCESS',
    ip?: string
  ) {
    const entry: AuditLogEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actor,
      action,
      details,
      status,
      ip,
    };
    if (!this.data.auditLogs) this.data.auditLogs = [];
    this.data.auditLogs.unshift(entry);
    if (this.data.auditLogs.length > 250) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 250);
    }
    this.save();
    return entry;
  }

  public clearAuditLogs() {
    this.data.auditLogs = [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: 'Admin',
        action: 'LOGS_PURGED',
        details: 'Audit logs history was purged with confirmation.',
        status: 'WARN',
      },
    ];
    this.save();
  }

  public getLoginAttempts(): LoginAttempt[] {
    return this.data.loginAttempts || [];
  }

  public addLoginAttempt(ip: string, userAgent: string, success: boolean, reason?: string) {
    const item: LoginAttempt = {
      id: `login-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ip,
      userAgent: userAgent.slice(0, 120),
      success,
      reason,
    };
    if (!this.data.loginAttempts) this.data.loginAttempts = [];
    this.data.loginAttempts.unshift(item);
    if (this.data.loginAttempts.length > 100) {
      this.data.loginAttempts = this.data.loginAttempts.slice(0, 100);
    }
    this.save();
  }

  // =========================================================================
  // ⚡ COMMAND MANAGEMENT
  // =========================================================================
  public getCustomCommands(): CustomCommandItem[] {
    return Object.values(this.data.customCommands || {});
  }

  public setCustomCommand(item: Omit<CustomCommandItem, 'id' | 'createdAt'> & { id?: string }): CustomCommandItem {
    const id = item.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const full: CustomCommandItem = {
      id,
      name: item.name.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
      response: item.response,
      category: item.category || 'Custom',
      description: item.description || `Custom bot command .${item.name}`,
      enabled: item.enabled ?? true,
      createdBy: item.createdBy || 'Admin',
      createdAt: new Date().toISOString(),
    };
    if (!this.data.customCommands) this.data.customCommands = {};
    this.data.customCommands[full.name] = full;
    this.save(true, true);
    return full;
  }

  public deleteCustomCommand(nameOrId: string): boolean {
    if (!this.data.customCommands) return false;
    const clean = nameOrId.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (this.data.customCommands[clean]) {
      delete this.data.customCommands[clean];
      this.save(true, true);
      return true;
    }
    for (const [k, v] of Object.entries(this.data.customCommands)) {
      if (v.id === nameOrId) {
        delete this.data.customCommands[k];
        this.save(true, true);
        return true;
      }
    }
    return false;
  }

  public getCommandRules(): Record<string, CommandRule> {
    return this.data.commandRules || {};
  }

  public setCommandRule(rule: Partial<CommandRule> & { command: string }): CommandRule {
    const cmd = rule.command.toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!this.data.commandRules) this.data.commandRules = {};
    const existing = this.data.commandRules[cmd] || {
      command: cmd,
      enabled: true,
      cooldownSec: 2,
      permission: 'all',
      usageCount: 0,
    };
    const updated: CommandRule = {
      ...existing,
      ...rule,
      command: cmd,
    };
    this.data.commandRules[cmd] = updated;
    this.save(true, true);
    return updated;
  }

  public isCommandDisabled(cmdName: string): boolean {
    const clean = cmdName.toLowerCase().trim();
    const rule = this.data.commandRules?.[clean];
    if (rule && rule.enabled === false) return true;
    const custom = this.data.customCommands?.[clean];
    if (custom && custom.enabled === false) return true;
    return false;
  }

  public recordCommandExecution(cmdName: string, userJid?: string) {
    const clean = cmdName.toLowerCase().trim();
    if (!this.data.commandExecutions) this.data.commandExecutions = {};
    this.data.commandExecutions[clean] = (this.data.commandExecutions[clean] || 0) + 1;

    if (this.data.commandRules?.[clean]) {
      this.data.commandRules[clean].usageCount = (this.data.commandRules[clean].usageCount || 0) + 1;
    }

    if (userJid) {
      this.touchUserActivity(userJid, true);
    }
    this.save();
  }

  public getCommandExecutions(): Record<string, number> {
    return this.data.commandExecutions || {};
  }

  // =========================================================================
  // 👥 USER MANAGEMENT
  // =========================================================================
  public touchUserActivity(jid: string, incrementCommand = false, name?: string) {
    if (!this.data.userMetas) this.data.userMetas = {};
    const phone = jid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const existing = this.data.userMetas[jid] || {
      jid,
      phone: `+${phone}`,
      name: name || `User +${phone.slice(-4)}`,
      role: 'normal',
      commandsBlocked: false,
      commandCount: 0,
      lastActive: new Date().toISOString(),
      warnings: this.getWarnings(jid),
    };

    if (name) existing.name = name;
    if (incrementCommand) existing.commandCount = (existing.commandCount || 0) + 1;
    existing.lastActive = new Date().toISOString();
    existing.warnings = this.getWarnings(jid);

    this.data.userMetas[jid] = existing;
    this.save();
  }

  public getUserMetas(): UserMeta[] {
    if (!this.data.userMetas) this.data.userMetas = {};
    // Seed from conversations if empty
    for (const conv of this.data.conversations) {
      if (conv.jid && !this.data.userMetas[conv.jid]) {
        const phone = conv.jid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
        this.data.userMetas[conv.jid] = {
          jid: conv.jid,
          phone: `+${phone}`,
          name: conv.customerName || `User +${phone.slice(-4)}`,
          role: 'normal',
          commandsBlocked: false,
          commandCount: 0,
          lastActive: conv.lastUpdated,
          warnings: this.getWarnings(conv.jid),
        };
      }
    }
    return Object.values(this.data.userMetas);
  }

  public setUserBanned(jidOrPhone: string, banned: boolean) {
    const phoneDigits = jidOrPhone.replace(/[^0-9]/g, '');
    const cleanJid = jidOrPhone.includes('@') ? jidOrPhone : `${phoneDigits}@s.whatsapp.net`;
    if (banned) {
      if (!this.data.blockedUsers.includes(cleanJid)) {
        this.data.blockedUsers.push(cleanJid);
      }
    } else {
      this.data.blockedUsers = this.data.blockedUsers.filter(
        (u) => u !== cleanJid && !u.includes(phoneDigits)
      );
    }
    if (this.data.userMetas?.[cleanJid]) {
      this.data.userMetas[cleanJid].role = banned ? 'banned' : 'normal';
    }
    this.save(true, true);
  }

  public setUserCommandsBlocked(jidOrPhone: string, blocked: boolean) {
    const cleanJid = jidOrPhone.includes('@')
      ? jidOrPhone
      : `${jidOrPhone.replace(/[^0-9]/g, '')}@s.whatsapp.net`;
    if (!this.data.userMetas) this.data.userMetas = {};
    if (!this.data.userMetas[cleanJid]) {
      this.touchUserActivity(cleanJid);
    }
    if (this.data.userMetas[cleanJid]) {
      this.data.userMetas[cleanJid].commandsBlocked = blocked;
    }
    this.save(true, true);
  }

  public setUserRole(jidOrPhone: string, role: UserMeta['role']) {
    const cleanJid = jidOrPhone.includes('@')
      ? jidOrPhone
      : `${jidOrPhone.replace(/[^0-9]/g, '')}@s.whatsapp.net`;
    if (!this.data.userMetas) this.data.userMetas = {};
    if (!this.data.userMetas[cleanJid]) {
      this.touchUserActivity(cleanJid);
    }
    if (this.data.userMetas[cleanJid]) {
      this.data.userMetas[cleanJid].role = role;
    }
    this.save(true, true);
  }

  public isUserCommandsBlocked(jid: string): boolean {
    const meta = this.data.userMetas?.[jid];
    return Boolean(meta?.commandsBlocked);
  }

  // =========================================================================
  // 🧠 AI & 💾 DOWNLOADER CONFIGS
  // =========================================================================
  public getAiConfig(): AiConfig {
    return this.data.aiConfig;
  }

  public updateAiConfig(patch: Partial<AiConfig>): AiConfig {
    this.data.aiConfig = {
      ...this.data.aiConfig,
      ...patch,
    };
    this.save(true, true);
    return this.data.aiConfig;
  }

  public getDownloaderConfig(): DownloaderConfig {
    return this.data.downloaderConfig;
  }

  public updateDownloaderConfig(patch: Partial<DownloaderConfig>): DownloaderConfig {
    this.data.downloaderConfig = {
      ...this.data.downloaderConfig,
      ...patch,
    };
    this.save(true, true);
    return this.data.downloaderConfig;
  }

  // =========================================================================
  // 🌐 WEBSITE CONFIGURATION
  // =========================================================================
  public getWebsiteConfig(): WebsiteConfig {
    return this.data.websiteConfig;
  }

  public updateWebsiteConfig(patch: Partial<WebsiteConfig>): WebsiteConfig {
    if (Object.prototype.hasOwnProperty.call(patch, 'contactPhone')) {
      const raw = String(patch.contactPhone ?? '').trim();
      const cleanDigits = raw.replace(/[^0-9]/g, '');
      this.data.settings.ownerNumber = raw ? cleanDigits || raw : '';
      this.data.business.contactNumbers = raw;
    }
    this.data.websiteConfig = {
      ...this.data.websiteConfig,
      ...patch,
    };
    this.save(true, true);
    return this.data.websiteConfig;
  }

  // =========================================================================
  // 🎵 CYBER MUSIC & PLAYLIST ENGINE
  // =========================================================================
  public getSongs(): SongItem[] {
    if (!this.data.songsPlaylist) {
      this.data.songsPlaylist = [...DEFAULT_SONGS];
      this.save(true, true);
    }
    return this.data.songsPlaylist;
  }

  public addSong(song: Omit<SongItem, 'id'>): SongItem {
    const id = `song-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newSong: SongItem = { id, ...song };
    if (!this.data.songsPlaylist) {
      this.data.songsPlaylist = [];
    }
    this.data.songsPlaylist.unshift(newSong);
    this.addAuditLog('Admin', 'SONG_ADDED', `Added track "${newSong.title}"`, 'SUCCESS');
    this.save(true, true);
    return newSong;
  }

  public deleteSong(id: string): boolean {
    if (!this.data.songsPlaylist) return false;
    const initialLen = this.data.songsPlaylist.length;
    this.data.songsPlaylist = this.data.songsPlaylist.filter((s) => s.id !== id);
    if (this.data.songsPlaylist.length !== initialLen) {
      this.addAuditLog('Admin', 'SONG_DELETED', `Deleted track ID ${id}`, 'WARN');
      this.save(true, true);
      return true;
    }
    return false;
  }

  // =========================================================================
  // 📦 DATABASE BACKUP & RESTORE
  // =========================================================================
  public createBackupSnapshot(): { filename: string; size: number; timestamp: string } {
    const backupDir = path.join(DATA_DIR, 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `xik_backup_${timestamp}.json`;
    const targetPath = path.join(backupDir, filename);

    const snapshot = JSON.stringify(this.data, null, 2);
    fs.writeFileSync(targetPath, snapshot, 'utf-8');
    const stat = fs.statSync(targetPath);

    this.addAuditLog(
      'Admin',
      'BACKUP_CREATED',
      `Manual snapshot ${filename} created (${Math.round(stat.size / 1024)} KB).`,
      'SUCCESS'
    );

    return {
      filename,
      size: stat.size,
      timestamp: new Date().toISOString(),
    };
  }

  public listBackups(): Array<{ filename: string; size: number; timestamp: string }> {
    const backupDir = path.join(DATA_DIR, 'backups');
    if (!fs.existsSync(backupDir)) return [];
    try {
      const files = fs.readdirSync(backupDir).filter((f) => f.endsWith('.json'));
      return files
        .map((f) => {
          const stat = fs.statSync(path.join(backupDir, f));
          return {
            filename: f,
            size: stat.size,
            timestamp: stat.mtime.toISOString(),
          };
        })
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch {
      return [];
    }
  }

  public restoreBackupSnapshot(filename: string): boolean {
    const backupDir = path.join(DATA_DIR, 'backups');
    const targetPath = path.join(backupDir, filename);
    if (!fs.existsSync(targetPath)) return false;
    try {
      const raw = fs.readFileSync(targetPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        this.data = {
          ...this.data,
          ...parsed,
        };
        this.save(true);
        this.addAuditLog(
          'Admin',
          'BACKUP_RESTORED',
          `Restored database snapshot from ${filename}`,
          'WARN'
        );
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // =========================================================================
  // 🤖 MULTI-BOT INSTANCE CONFIGS, LOGS & DEPLOYMENTS
  // =========================================================================
  public getBotInstanceConfig(sessionId: string): BotInstanceConfig {
    const s = this.data.settings;
    if (!this.data.botConfigs) this.data.botConfigs = {};
    const existing = this.data.botConfigs[sessionId];
    const baseWelcome =
      s.welcomeMessage ||
      `Assalam o Alaikum! Welcome to ${s.botName}. Send ${s.prefix || '.'}menu to explore commands.`;
    return {
      sessionId,
      botName: existing?.botName || s.botName,
      botBio: existing?.botBio ?? s.botBio ?? '',
      prefix: existing?.prefix || s.prefix || '.',
      language: existing?.language || s.language || 'Roman Urdu',
      personality: existing?.personality || s.personality || 'friendly',
      botMode: existing?.botMode || s.botMode || 'public',
      presenceMode: existing?.presenceMode || s.presenceMode || 'available',
      menuImage: existing?.menuImage ?? '',
      menuTitle: existing?.menuTitle ?? '',
      aiEnabled: existing?.aiEnabled ?? this.data.aiMode,
      typingIndicator: existing?.typingIndicator ?? Boolean(s.typingIndicator),
      autoRead: existing?.autoRead ?? Boolean(s.autoRead),
      autoReact: existing?.autoReact ?? Boolean(s.autoReact),
      autoReactMode: existing?.autoReactMode || s.autoReactMode || 'all',
      autoReactStyle: existing?.autoReactStyle || s.autoReactStyle || 'vip',
      autoReactEmojis: Array.isArray(existing?.autoReactEmojis)
        ? existing.autoReactEmojis
        : Array.isArray(s.autoReactEmojis)
        ? s.autoReactEmojis
        : ['🔥', '⚡', '👑', '💎', '✨', '🚀'],
      antiDelete: existing?.antiDelete ?? Boolean(s.antiDelete),
      antiVv: existing?.antiVv ?? Boolean(s.antiVv),
      autoStatusView: existing?.autoStatusView ?? Boolean(s.autoStatusView),
      autoStatusLike: existing?.autoStatusLike ?? Boolean(s.autoStatusLike),
      statusLikeEmoji: existing?.statusLikeEmoji ?? (s.statusLikeEmoji || '💚'),
      autoJoin: existing?.autoJoin ?? Boolean(s.autoJoin),
      alwaysOnline: existing?.alwaysOnline ?? Boolean(s.alwaysOnline),
      callMusic: existing?.callMusic ?? Boolean(s.callMusic),
      callMusicTrackPath: existing?.callMusicTrackPath ?? '',
      callMusicTrackTitle: existing?.callMusicTrackTitle ?? '',
      callMusicGainDb: typeof existing?.callMusicGainDb === 'number' ? existing.callMusicGainDb : 10,
      callMusicAutoReject: existing?.callMusicAutoReject ?? true,
      maintenanceMode: existing?.maintenanceMode ?? Boolean(s.maintenanceMode),
      welcomeMessage: existing?.welcomeMessage || baseWelcome,
      updatedAt: existing?.updatedAt || new Date().toISOString(),
    };
  }

  public updateBotInstanceConfig(
    sessionId: string,
    patch: Partial<BotInstanceConfig>
  ): BotInstanceConfig {
    if (!this.data.botConfigs) this.data.botConfigs = {};
    const current = this.getBotInstanceConfig(sessionId);
    const sanitizedPatch: Record<string, any> = {};
    const allowedKeys: Array<keyof BotInstanceConfig> = [
      'botName',
      'botBio',
      'prefix',
      'language',
      'personality',
      'botMode',
      'presenceMode',
      'menuImage',
      'menuTitle',
      'aiEnabled',
      'typingIndicator',
      'autoRead',
      'autoReact',
      'autoReactMode',
      'autoReactStyle',
      'autoReactEmojis',
      'antiDelete',
      'antiVv',
      'autoStatusView',
      'autoStatusLike',
      'statusLikeEmoji',
      'autoJoin',
      'alwaysOnline',
      'callMusic',
      'callMusicTrackPath',
      'callMusicTrackTitle',
      'callMusicGainDb',
      'callMusicAutoReject',
      'maintenanceMode',
      'welcomeMessage',
    ];
    for (const key of allowedKeys) {
      if (patch[key] !== undefined) {
        sanitizedPatch[key] = patch[key];
      }
    }
    // Explicitly strip immutable global keys in case caller passed them
    delete sanitizedPatch.channelJid;
    delete sanitizedPatch.channelInviteCode;
    delete sanitizedPatch.channelName;
    delete sanitizedPatch.ownerNumber;

    const updated: BotInstanceConfig = {
      ...current,
      ...sanitizedPatch,
      sessionId,
      botName:
        typeof sanitizedPatch.botName === 'string' && sanitizedPatch.botName.trim().length >= 2
          ? sanitizedPatch.botName.trim().slice(0, 40)
          : current.botName,
      prefix:
        typeof sanitizedPatch.prefix === 'string' && sanitizedPatch.prefix.trim()
          ? sanitizedPatch.prefix.trim().slice(0, 3)
          : current.prefix || '.',
      updatedAt: new Date().toISOString(),
    };
    this.data.botConfigs[sessionId] = updated;
    this.save(true, true);
    return updated;
  }

  public getEffectiveSettingsForSession(
    sessionId?: string
  ): BotSettings & { aiEnabled: boolean; welcomeMessage: string } {
    const base = this.data.settings;
    if (!sessionId || !this.data.botConfigs?.[sessionId]) {
      return {
        ...base,
        autoReactMode: base.autoReactMode || 'all',
        autoReactStyle: base.autoReactStyle || 'vip',
        autoReactEmojis: base.autoReactEmojis || ['🔥', '⚡', '👑', '💎', '✨', '🚀'],
        callMusicGainDb: base.callMusicGainDb ?? 10,
        callMusicAutoReject: base.callMusicAutoReject ?? true,
        aiEnabled: this.data.aiMode,
        welcomeMessage:
          base.welcomeMessage ||
          `Assalam o Alaikum! Welcome to ${base.botName}. Send ${base.prefix || '.'}menu to explore commands.`,
      };
    }
    const inst = this.data.botConfigs[sessionId];
    return {
      ...base,
      botName: inst.botName || base.botName,
      botBio: inst.botBio !== undefined ? inst.botBio : base.botBio,
      prefix: inst.prefix || base.prefix,
      language: inst.language || base.language,
      personality: inst.personality || base.personality,
      botMode: inst.botMode || base.botMode,
      presenceMode: inst.presenceMode || base.presenceMode,
      menuImage: inst.menuImage ? inst.menuImage : base.menuImage,
      menuTitle: inst.menuTitle ? inst.menuTitle : inst.botName || base.menuTitle,
      typingIndicator: inst.typingIndicator ?? base.typingIndicator,
      autoRead: inst.autoRead ?? base.autoRead,
      autoReact: inst.autoReact ?? base.autoReact,
      autoReactMode: inst.autoReactMode || base.autoReactMode || 'all',
      autoReactStyle: inst.autoReactStyle || base.autoReactStyle || 'vip',
      autoReactEmojis: Array.isArray(inst.autoReactEmojis)
        ? inst.autoReactEmojis
        : base.autoReactEmojis || ['🔥', '⚡', '👑', '💎', '✨', '🚀'],
      antiDelete: inst.antiDelete ?? base.antiDelete,
      antiVv: inst.antiVv ?? base.antiVv,
      autoStatusView: inst.autoStatusView ?? base.autoStatusView,
      autoStatusLike: inst.autoStatusLike ?? base.autoStatusLike,
      statusLikeEmoji: inst.statusLikeEmoji || base.statusLikeEmoji,
      autoJoin: inst.autoJoin ?? base.autoJoin,
      alwaysOnline: inst.alwaysOnline ?? base.alwaysOnline,
      callMusic: inst.callMusic ?? base.callMusic,
      callMusicTrackPath: inst.callMusicTrackPath || '',
      callMusicTrackTitle: inst.callMusicTrackTitle || '',
      callMusicGainDb: typeof inst.callMusicGainDb === 'number' ? inst.callMusicGainDb : 10,
      callMusicAutoReject: inst.callMusicAutoReject ?? true,
      maintenanceMode: inst.maintenanceMode ?? base.maintenanceMode,
      aiEnabled: inst.aiEnabled ?? this.data.aiMode,
      welcomeMessage:
        inst.welcomeMessage ||
        base.welcomeMessage ||
        `Assalam o Alaikum! Welcome to ${inst.botName || base.botName}. Send ${
          inst.prefix || base.prefix || '.'
        }menu to explore commands.`,
      // Lock official newsletter/channel fields strictly to platform-level defaults
      channelJid: base.channelJid,
      channelInviteCode: base.channelInviteCode,
      channelName: base.channelName,
      ownerNumber: base.ownerNumber,
    };
  }

  public addDeploymentHistory(entry: Omit<DeploymentHistoryEntry, 'id' | 'timestamp'>): DeploymentHistoryEntry {
    if (!this.data.deploymentHistory) this.data.deploymentHistory = [];
    const item: DeploymentHistoryEntry = {
      id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.data.deploymentHistory.unshift(item);
    if (this.data.deploymentHistory.length > 150) {
      this.data.deploymentHistory = this.data.deploymentHistory.slice(0, 150);
    }
    this.save();
    return item;
  }

  public getDeploymentHistory(sessionId?: string): DeploymentHistoryEntry[] {
    const all = this.data.deploymentHistory || [];
    return sessionId ? all.filter((d) => d.sessionId === sessionId) : all;
  }

  public addSessionConnectionLog(
    sessionId: string,
    level: SessionConnectionLog['level'],
    message: string
  ) {
    if (!this.data.sessionConnectionLogs) this.data.sessionConnectionLogs = {};
    if (!this.data.sessionConnectionLogs[sessionId]) {
      this.data.sessionConnectionLogs[sessionId] = [];
    }
    this.data.sessionConnectionLogs[sessionId].unshift({
      id: `slog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sessionId,
      level,
      message,
      timestamp: new Date().toISOString(),
    });
    if (this.data.sessionConnectionLogs[sessionId].length > 80) {
      this.data.sessionConnectionLogs[sessionId] = this.data.sessionConnectionLogs[sessionId].slice(0, 80);
    }
    this.save();
  }

  public getSessionConnectionLogs(sessionId?: string): SessionConnectionLog[] {
    if (!this.data.sessionConnectionLogs) return [];
    if (sessionId) return this.data.sessionConnectionLogs[sessionId] || [];
    return Object.values(this.data.sessionConnectionLogs)
      .flat()
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 100);
  }

  // =========================================================================
  // ⚙️ AUTOMATION STUDIO (WORKFLOWS)
  // =========================================================================
  public getWorkflows(): WorkflowItem[] {
    if (!this.data.workflows) this.data.workflows = [...DEFAULT_WORKFLOWS];
    return this.data.workflows;
  }

  public upsertWorkflow(
    wf: Partial<WorkflowItem> & Pick<WorkflowItem, 'name' | 'triggerType' | 'actionType' | 'actionPayload'>
  ): WorkflowItem {
    if (!this.data.workflows) this.data.workflows = [...DEFAULT_WORKFLOWS];
    if (wf.id) {
      const idx = this.data.workflows.findIndex((w) => w.id === wf.id);
      if (idx >= 0) {
        this.data.workflows[idx] = {
          ...this.data.workflows[idx],
          ...wf,
        };
        this.save(true, true);
        return this.data.workflows[idx];
      }
    }
    const created: WorkflowItem = {
      id: `wf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: wf.name.trim(),
      description: (wf.description || '').trim(),
      enabled: wf.enabled ?? true,
      triggerType: wf.triggerType,
      triggerValue: (wf.triggerValue || '').trim(),
      conditionType: wf.conditionType || 'always',
      conditionValue: (wf.conditionValue || '').trim(),
      actionType: wf.actionType,
      actionPayload: wf.actionPayload,
      runCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.data.workflows.unshift(created);
    this.save(true, true);
    return created;
  }

  public toggleWorkflow(id: string, enabled?: boolean): WorkflowItem | undefined {
    const wf = this.getWorkflows().find((w) => w.id === id);
    if (!wf) return undefined;
    wf.enabled = typeof enabled === 'boolean' ? enabled : !wf.enabled;
    this.save(true, true);
    return wf;
  }

  public deleteWorkflow(id: string): boolean {
    const before = this.getWorkflows().length;
    this.data.workflows = this.getWorkflows().filter((w) => w.id !== id);
    if (this.data.workflows.length !== before) {
      this.save(true, true);
      return true;
    }
    return false;
  }

  public recordWorkflowExecution(
    wf: WorkflowItem,
    targetJid: string,
    status: WorkflowExecutionLog['status'],
    outputPreview: string
  ) {
    if (!this.data.workflowExecutions) this.data.workflowExecutions = [];
    wf.runCount = (wf.runCount || 0) + 1;
    wf.lastRunAt = new Date().toISOString();
    this.data.workflowExecutions.unshift({
      id: `wfexec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      workflowId: wf.id,
      workflowName: wf.name,
      targetJid,
      triggerType: wf.triggerType,
      status,
      outputPreview: outputPreview.slice(0, 140),
      timestamp: wf.lastRunAt,
    });
    if (this.data.workflowExecutions.length > 150) {
      this.data.workflowExecutions = this.data.workflowExecutions.slice(0, 150);
    }
    this.save();
  }

  public getWorkflowExecutions(): WorkflowExecutionLog[] {
    return this.data.workflowExecutions || [];
  }

  // =========================================================================
  // 🧩 PLUGIN MARKETPLACE
  // =========================================================================
  public getPlugins(): PluginItem[] {
    if (!this.data.plugins || this.data.plugins.length === 0) {
      this.data.plugins = [...DEFAULT_PLUGINS];
    }
    return this.data.plugins;
  }

  public installPlugin(id: string, installed: boolean): PluginItem | undefined {
    const plugin = this.getPlugins().find((p) => p.id === id);
    if (!plugin) return undefined;
    if (!plugin.trusted) return undefined;
    plugin.installed = installed;
    if (!installed) {
      plugin.enabled = false;
    } else {
      plugin.installCount = (plugin.installCount || 0) + 1;
    }
    this.syncPluginToBotSettings(plugin);
    this.addAuditLog('Platform', installed ? 'PLUGIN_INSTALL' : 'PLUGIN_UNINSTALL', `${plugin.name} v${plugin.version}`, 'SUCCESS');
    this.save(true, true);
    return plugin;
  }

  public togglePlugin(id: string, enabled?: boolean): PluginItem | undefined {
    const plugin = this.getPlugins().find((p) => p.id === id);
    if (!plugin || !plugin.installed) return undefined;
    plugin.enabled = typeof enabled === 'boolean' ? enabled : !plugin.enabled;
    this.syncPluginToBotSettings(plugin);
    this.addAuditLog('Platform', 'PLUGIN_TOGGLE', `${plugin.name} ${plugin.enabled ? 'ENABLED' : 'DISABLED'}`, 'SUCCESS');
    this.save(true, true);
    return plugin;
  }

  public updatePluginPermissions(id: string, granted: PluginPermission[]): PluginItem | undefined {
    const plugin = this.getPlugins().find((p) => p.id === id);
    if (!plugin) return undefined;
    plugin.grantedPermissions = granted.filter((g) => plugin.permissions.includes(g));
    this.save(true, true);
    return plugin;
  }

  public upgradePluginVersion(id: string): PluginItem | undefined {
    const plugin = this.getPlugins().find((p) => p.id === id);
    if (!plugin) return undefined;
    plugin.version = plugin.latestVersion;
    plugin.updateAvailable = false;
    this.addAuditLog('Platform', 'PLUGIN_UPDATE', `Updated ${plugin.name} to v${plugin.version}`, 'SUCCESS');
    this.save(true, true);
    return plugin;
  }

  public upsertPluginListing(item: Partial<PluginItem> & Pick<PluginItem, 'name' | 'description' | 'category'>): PluginItem {
    const list = this.getPlugins();
    if (item.id) {
      const idx = list.findIndex((p) => p.id === item.id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...item };
        this.save(true, true);
        return list[idx];
      }
    }
    const created: PluginItem = {
      id: `plugin-${Date.now().toString(36)}`,
      name: item.name,
      description: item.description,
      category: item.category,
      version: item.version || '1.0.0',
      latestVersion: item.latestVersion || item.version || '1.0.0',
      developer: item.developer || 'SUFYAN-X-IK Verified',
      installed: false,
      enabled: false,
      trusted: item.trusted ?? true,
      permissions: item.permissions || ['read_messages', 'send_replies'],
      grantedPermissions: item.permissions || ['read_messages', 'send_replies'],
      updateAvailable: false,
      installCount: 0,
    };
    list.unshift(created);
    this.save(true, true);
    return created;
  }

  private syncPluginToBotSettings(plugin: PluginItem) {
    if (plugin.id === 'plugin-antidelete-shield') {
      this.data.settings.antiDelete = plugin.installed && plugin.enabled;
    } else if (plugin.id === 'plugin-status-reactor') {
      this.data.settings.autoStatusView = plugin.installed && plugin.enabled;
    } else if (plugin.id === 'plugin-antivv-vault' && plugin.installed && !plugin.enabled) {
      this.data.settings.antiVv = false;
    }
  }

  // =========================================================================
  // 🧪 BOT LAB (ISOLATED SANDBOX)
  // =========================================================================
  public getBotLabConfigs(): BotLabTestConfig[] {
    return this.data.botLabConfigs || [];
  }

  public saveBotLabConfig(cfg: Omit<BotLabTestConfig, 'id' | 'savedAt'>): BotLabTestConfig {
    if (!this.data.botLabConfigs) this.data.botLabConfigs = [];
    const created: BotLabTestConfig = {
      id: `lab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      savedAt: new Date().toISOString(),
      ...cfg,
    };
    this.data.botLabConfigs.unshift(created);
    if (this.data.botLabConfigs.length > 30) {
      this.data.botLabConfigs = this.data.botLabConfigs.slice(0, 30);
    }
    this.save(true, true);
    return created;
  }

  public deleteBotLabConfig(id: string): boolean {
    if (!this.data.botLabConfigs) return false;
    const before = this.data.botLabConfigs.length;
    this.data.botLabConfigs = this.data.botLabConfigs.filter((c) => c.id !== id);
    if (this.data.botLabConfigs.length !== before) {
      this.save(true, true);
      return true;
    }
    return false;
  }

  public addBotLabLog(entry: Omit<BotLabRunLog, 'id' | 'timestamp'>): BotLabRunLog {
    if (!this.data.botLabLogs) this.data.botLabLogs = [];
    const item: BotLabRunLog = {
      id: `lablog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.data.botLabLogs.unshift(item);
    if (this.data.botLabLogs.length > 50) {
      this.data.botLabLogs = this.data.botLabLogs.slice(0, 50);
    }
    this.save();
    return item;
  }

  public getBotLabLogs(): BotLabRunLog[] {
    return this.data.botLabLogs || [];
  }

  // =========================================================================
  // 🌐 COMMUNITY, MODERATION & SUPPORT TICKETS
  // =========================================================================
  public getCommunityPosts(): CommunityPost[] {
    if (!this.data.communityPosts || this.data.communityPosts.length === 0) {
      this.data.communityPosts = [...DEFAULT_COMMUNITY_POSTS];
    }
    return this.data.communityPosts;
  }

  public createCommunityPost(
    post: Omit<CommunityPost, 'id' | 'likes' | 'comments' | 'createdAt'>
  ): CommunityPost {
    if (!this.data.communityPosts) this.data.communityPosts = [...DEFAULT_COMMUNITY_POSTS];
    const created: CommunityPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      likes: 0,
      comments: [],
      createdAt: new Date().toISOString(),
      ...post,
    };
    this.data.communityPosts.unshift(created);
    this.save(true, true);
    return created;
  }

  public deleteCommunityPost(id: string): boolean {
    const before = this.getCommunityPosts().length;
    this.data.communityPosts = this.getCommunityPosts().filter((p) => p.id !== id);
    if (this.data.communityPosts.length !== before) {
      this.save(true, true);
      return true;
    }
    return false;
  }

  public likeCommunityPost(id: string): CommunityPost | undefined {
    const post = this.getCommunityPosts().find((p) => p.id === id);
    if (!post) return undefined;
    post.likes = (post.likes || 0) + 1;
    this.save(true, true);
    return post;
  }

  public addCommunityComment(
    postId: string,
    authorName: string,
    authorHandle: string,
    text: string
  ): CommunityPost | undefined {
    const post = this.getCommunityPosts().find((p) => p.id === postId);
    if (!post) return undefined;
    post.comments.push({
      id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      authorName,
      authorHandle,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });
    this.save(true, true);
    return post;
  }

  public reportCommunityPost(postId: string, reason: string, reportedBy: string): CommunityReport | undefined {
    const post = this.getCommunityPosts().find((p) => p.id === postId);
    if (!post) return undefined;
    if (!this.data.communityReports) this.data.communityReports = [];
    const rep: CommunityReport = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      postId,
      postTitle: post.title,
      reason: reason.trim(),
      reportedBy,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    this.data.communityReports.unshift(rep);
    this.addAuditLog('Community', 'POST_REPORTED', `Post "${post.title}" reported by ${reportedBy}`, 'WARN');
    this.save(true, true);
    return rep;
  }

  public getCommunityReports(): CommunityReport[] {
    return this.data.communityReports || [];
  }

  public resolveCommunityReport(reportId: string, status: 'resolved' | 'dismissed', removePost = false): boolean {
    const rep = this.getCommunityReports().find((r) => r.id === reportId);
    if (!rep) return false;
    rep.status = status;
    if (removePost) {
      this.deleteCommunityPost(rep.postId);
    }
    this.save(true, true);
    return true;
  }

  public getSupportTickets(userId?: string): SupportTicket[] {
    const all = this.data.supportTickets || [];
    return userId ? all.filter((t) => t.userId === userId) : all;
  }

  public createSupportTicket(params: {
    userId: string;
    userName: string;
    subject: string;
    category: SupportTicket['category'];
    priority: SupportTicket['priority'];
    message: string;
  }): SupportTicket {
    if (!this.data.supportTickets) this.data.supportTickets = [];
    const now = new Date().toISOString();
    const ticket: SupportTicket = {
      id: `tkt-${Date.now().toString(36).toUpperCase()}`,
      userId: params.userId,
      userName: params.userName,
      subject: params.subject.trim(),
      category: params.category,
      priority: params.priority,
      status: 'open',
      replies: [
        {
          id: `trep-${Date.now()}`,
          sender: 'user',
          senderName: params.userName,
          message: params.message.trim(),
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    this.data.supportTickets.unshift(ticket);
    this.save(true, true);
    return ticket;
  }

  public replySupportTicket(
    ticketId: string,
    sender: 'user' | 'admin',
    senderName: string,
    message: string,
    newStatus?: SupportTicket['status']
  ): SupportTicket | undefined {
    const ticket = this.getSupportTickets().find((t) => t.id === ticketId);
    if (!ticket) return undefined;
    const now = new Date().toISOString();
    ticket.replies.push({
      id: `trep-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender,
      senderName,
      message: message.trim(),
      timestamp: now,
    });
    if (newStatus) ticket.status = newStatus;
    else if (sender === 'admin' && ticket.status === 'open') ticket.status = 'in_progress';
    ticket.updatedAt = now;
    this.save(true, true);
    return ticket;
  }

  // =========================================================================
  // 🔐 USER ACCOUNTS, SECURITY CENTER & SUBSCRIPTIONS
  // =========================================================================
  private hashPasswordScrypt(password: string, salt: string): string {
    return crypto.scryptSync(password, salt, 32).toString('hex');
  }

  public toPublicUser(u: StoredPlatformUser): PlatformUserPublic {
    return {
      id: u.id,
      name: u.name,
      handle: u.handle,
      email: u.email,
      role: u.role,
      plan: u.plan,
      suspended: u.suspended,
      bio: u.bio,
      avatarUrl: u.avatarUrl,
      showcaseTitle: u.showcaseTitle,
      preferredLanguage: u.preferredLanguage,
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
    };
  }

  public registerPlatformUser(params: {
    name: string;
    email: string;
    password: string;
    handle?: string;
  }): { user?: PlatformUserPublic; error?: string } {
    if (!this.data.platformUsers) this.data.platformUsers = {};
    const cleanEmail = params.email.trim().toLowerCase();
    const exists = Object.values(this.data.platformUsers).some((u) => u.email === cleanEmail);
    if (exists) return { error: 'An account with this email already exists.' };

    const salt = crypto.randomBytes(16).toString('hex');
    const id = `usr_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const rawHandle = (params.handle || params.name).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 18) || 'sayron_user';
    const now = new Date().toISOString();
    const user: StoredPlatformUser = {
      id,
      name: params.name.trim(),
      handle: `@${rawHandle}`,
      email: cleanEmail,
      passwordSalt: salt,
      passwordHash: this.hashPasswordScrypt(params.password, salt),
      role: 'user',
      plan: 'free',
      suspended: false,
      bio: 'SAYRON MD Bot Architect',
      avatarUrl: '/src/assets/images/sayron_ai_core_anime_1795533746698.jpg',
      showcaseTitle: `${params.name.trim()} • SAYRON MD Node`,
      preferredLanguage: 'Roman Urdu',
      createdAt: now,
      lastLoginAt: now,
    };
    this.data.platformUsers[id] = user;
    this.addAuditLog('Auth', 'USER_REGISTER', `New account registered: ${cleanEmail}`, 'SUCCESS');
    this.save(true, true);
    return { user: this.toPublicUser(user) };
  }

  public authenticatePlatformUser(
    email: string,
    password: string,
    ip: string,
    userAgent: string
  ): { user?: PlatformUserPublic; token?: string; error?: string } {
    if (!this.data.platformUsers) this.data.platformUsers = {};
    const cleanEmail = email.trim().toLowerCase();
    const user = Object.values(this.data.platformUsers).find((u) => u.email === cleanEmail);
    if (!user) {
      this.addLoginAttempt(ip, userAgent, false, `Unknown email: ${cleanEmail}`);
      return { error: 'Invalid email or password.' };
    }
    if (user.suspended) {
      this.addLoginAttempt(ip, userAgent, false, `Suspended account login: ${cleanEmail}`);
      return { error: 'This account is suspended. Contact Support Center.' };
    }
    const candidateHash = this.hashPasswordScrypt(password, user.passwordSalt);
    const match = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(user.passwordHash, 'hex')
    );
    if (!match) {
      this.addLoginAttempt(ip, userAgent, false, `Wrong password for ${cleanEmail}`);
      this.addSecurityAlert('warning', 'Failed Sign-In Attempt', `Failed password attempt for ${cleanEmail} from ${ip}`);
      return { error: 'Invalid email or password.' };
    }
    user.lastLoginAt = new Date().toISOString();
    const token = `ust_${crypto.randomBytes(24).toString('hex')}`;
    if (!this.data.userAuthSessions) this.data.userAuthSessions = {};
    this.data.userAuthSessions[token] = {
      token,
      userId: user.id,
      ip,
      userAgent: userAgent.slice(0, 120),
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
    this.addLoginAttempt(ip, userAgent, true, `User sign-in: ${cleanEmail}`);
    this.save(true, true);
    return { user: this.toPublicUser(user), token };
  }

  public getUserBySessionToken(token?: string): PlatformUserPublic | null {
    if (!token || !this.data.userAuthSessions) return null;
    const sess = this.data.userAuthSessions[token];
    if (!sess) return null;
    if (Date.parse(sess.expiresAt) < Date.now()) {
      delete this.data.userAuthSessions[token];
      this.save();
      return null;
    }
    const u = this.data.platformUsers?.[sess.userId];
    if (!u || u.suspended) return null;
    return this.toPublicUser(u);
  }

  public updatePlatformUserProfile(
    userId: string,
    patch: Partial<Pick<PlatformUserPublic, 'name' | 'handle' | 'bio' | 'avatarUrl' | 'showcaseTitle' | 'preferredLanguage'>>
  ): PlatformUserPublic | null {
    const u = this.data.platformUsers?.[userId];
    if (!u) return null;
    if (patch.name) u.name = patch.name.trim().slice(0, 50);
    if (patch.handle) {
      const cleanH = patch.handle.replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20);
      if (cleanH) u.handle = `@${cleanH}`;
    }
    if (patch.bio !== undefined) u.bio = patch.bio.slice(0, 240);
    if (patch.avatarUrl) u.avatarUrl = patch.avatarUrl;
    if (patch.showcaseTitle !== undefined) u.showcaseTitle = patch.showcaseTitle.slice(0, 80);
    if (patch.preferredLanguage) u.preferredLanguage = patch.preferredLanguage;
    this.save(true, true);
    return this.toPublicUser(u);
  }

  public listPlatformUsers(): PlatformUserPublic[] {
    return Object.values(this.data.platformUsers || {}).map((u) => this.toPublicUser(u));
  }

  public setPlatformUserSuspension(userId: string, suspended: boolean): PlatformUserPublic | null {
    const u = this.data.platformUsers?.[userId];
    if (!u) return null;
    u.suspended = suspended;
    if (suspended && this.data.userAuthSessions) {
      for (const [tk, sess] of Object.entries(this.data.userAuthSessions)) {
        if (sess.userId === userId) delete this.data.userAuthSessions[tk];
      }
    }
    this.addAuditLog('Admin', suspended ? 'ACCOUNT_SUSPEND' : 'ACCOUNT_RESTORE', `${u.email}`, suspended ? 'WARN' : 'SUCCESS');
    this.save(true, true);
    return this.toPublicUser(u);
  }

  public getActiveUserAuthSessions(userId?: string): Array<Omit<StoredUserSession, 'token'> & { tokenId: string }> {
    const entries = Object.values(this.data.userAuthSessions || {});
    const now = Date.now();
    return entries
      .filter((s) => Date.parse(s.expiresAt) > now && (!userId || s.userId === userId))
      .map((s) => ({
        tokenId: `${s.token.slice(0, 8)}...${s.token.slice(-4)}`,
        userId: s.userId,
        ip: s.ip,
        userAgent: s.userAgent,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
      }));
  }

  public revokeUserSessionByPrefix(tokenIdMask: string): boolean {
    if (!this.data.userAuthSessions) return false;
    const prefix = tokenIdMask.split('...')[0];
    if (!prefix) return false;
    for (const key of Object.keys(this.data.userAuthSessions)) {
      if (key.startsWith(prefix)) {
        delete this.data.userAuthSessions[key];
        this.save(true, true);
        return true;
      }
    }
    return false;
  }

  public logoutUserToken(token: string) {
    if (this.data.userAuthSessions?.[token]) {
      delete this.data.userAuthSessions[token];
      this.save(true, true);
    }
  }

  public createApiKey(userId: string, name: string, scopes: string[]): { record: UserApiKeyRecord; plaintextKey: string } {
    if (!this.data.userApiKeys) this.data.userApiKeys = [];
    const raw = `sk_sayron_${crypto.randomBytes(20).toString('hex')}`;
    const keyHash = crypto.createHash('sha256').update(raw).digest('hex');
    const rec: StoredApiKey = {
      id: `key-${Date.now().toString(36)}`,
      userId,
      name: name.trim() || 'Workspace Key',
      prefix: `${raw.slice(0, 14)}••••${raw.slice(-4)}`,
      keyHash,
      scopes: scopes.length > 0 ? scopes : ['bots:read', 'workflows:run'],
      createdAt: new Date().toISOString(),
      revoked: false,
    };
    this.data.userApiKeys.unshift(rec);
    this.addAuditLog('Security', 'API_KEY_CREATED', `Issued API key "${rec.name}" (${rec.prefix})`, 'SUCCESS');
    this.save(true, true);
    return {
      record: {
        id: rec.id,
        name: rec.name,
        prefix: rec.prefix,
        scopes: rec.scopes,
        createdAt: rec.createdAt,
        lastUsedAt: rec.lastUsedAt,
        revoked: rec.revoked,
      },
      plaintextKey: raw,
    };
  }

  public listApiKeys(userId?: string): UserApiKeyRecord[] {
    return (this.data.userApiKeys || [])
      .filter((k) => !userId || k.userId === userId)
      .map(({ keyHash: _h, userId: _u, ...pub }) => pub);
  }

  public revokeApiKey(id: string): boolean {
    const k = (this.data.userApiKeys || []).find((x) => x.id === id);
    if (!k) return false;
    k.revoked = true;
    this.addAuditLog('Security', 'API_KEY_REVOKED', `Revoked API key ${k.prefix}`, 'WARN');
    this.save(true, true);
    return true;
  }

  public addSecurityAlert(severity: SecurityAlert['severity'], title: string, details: string) {
    if (!this.data.securityAlerts) this.data.securityAlerts = [];
    this.data.securityAlerts.unshift({
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      severity,
      title,
      details,
      timestamp: new Date().toISOString(),
      acknowledged: false,
    });
    if (this.data.securityAlerts.length > 50) {
      this.data.securityAlerts = this.data.securityAlerts.slice(0, 50);
    }
    this.save();
  }

  public getSecurityAlerts(): SecurityAlert[] {
    return this.data.securityAlerts || [];
  }

  public acknowledgeSecurityAlert(id: string): boolean {
    const a = (this.data.securityAlerts || []).find((x) => x.id === id);
    if (!a) return false;
    a.acknowledged = true;
    this.save();
    return true;
  }

  public getSlotLimits(): PlatformSlotLimits {
    return this.data.slotLimits || { ...DEFAULT_SLOT_LIMITS };
  }

  public updateSlotLimits(patch: Partial<PlatformSlotLimits>): PlatformSlotLimits {
    this.data.slotLimits = {
      ...this.getSlotLimits(),
      ...patch,
    };
    this.addAuditLog('Admin', 'SLOT_LIMITS_UPDATE', JSON.stringify(this.data.slotLimits), 'SUCCESS');
    this.save(true, true);
    return this.data.slotLimits;
  }

  public getSubscriptionRequests(userId?: string): SubscriptionRequest[] {
    const all = this.data.subscriptionRequests || [];
    return userId ? all.filter((r) => r.userId === userId) : all;
  }

  public createSubscriptionRequest(params: {
    userId: string;
    userName: string;
    userEmail: string;
    requestedPlan: PlanTier;
    paymentMethod: string;
    referenceCode: string;
    notes: string;
  }): SubscriptionRequest {
    if (!this.data.subscriptionRequests) this.data.subscriptionRequests = [];
    const now = new Date().toISOString();
    const reqItem: SubscriptionRequest = {
      id: `sub-${Date.now().toString(36).toUpperCase()}`,
      userId: params.userId,
      userName: params.userName,
      userEmail: params.userEmail,
      requestedPlan: params.requestedPlan,
      paymentMethod: params.paymentMethod.trim(),
      referenceCode: params.referenceCode.trim(),
      notes: params.notes.trim(),
      status: 'pending_verification',
      createdAt: now,
      updatedAt: now,
    };
    this.data.subscriptionRequests.unshift(reqItem);
    this.addAuditLog('Billing', 'UPGRADE_REQUESTED', `${params.userEmail} requested ${params.requestedPlan} (Ref: ${params.referenceCode})`, 'INFO' as any);
    this.save(true, true);
    return reqItem;
  }

  public resolveSubscriptionRequest(
    requestId: string,
    status: 'approved' | 'rejected',
    adminNote?: string
  ): SubscriptionRequest | undefined {
    const reqItem = this.getSubscriptionRequests().find((r) => r.id === requestId);
    if (!reqItem) return undefined;
    reqItem.status = status;
    reqItem.adminNote = adminNote;
    reqItem.updatedAt = new Date().toISOString();
    if (status === 'approved' && this.data.platformUsers?.[reqItem.userId]) {
      this.data.platformUsers[reqItem.userId].plan = reqItem.requestedPlan;
      if (reqItem.requestedPlan === 'premium' && this.data.platformUsers[reqItem.userId].role === 'user') {
        this.data.platformUsers[reqItem.userId].role = 'premium';
      }
    }
    this.addAuditLog('Admin', `SUBSCRIPTION_${status.toUpperCase()}`, `${reqItem.userEmail} -> ${reqItem.requestedPlan}`, status === 'approved' ? 'SUCCESS' : 'WARN');
    this.save(true, true);
    return reqItem;
  }

  public getBackupSchedule(): AutoBackupSchedule {
    return (
      this.data.backupSchedule || {
        enabled: true,
        intervalHours: 24,
        encryptCredentials: true,
      }
    );
  }

  public updateBackupSchedule(patch: Partial<AutoBackupSchedule>): AutoBackupSchedule {
    this.data.backupSchedule = {
      ...this.getBackupSchedule(),
      ...patch,
    };
    this.save(true, true);
    return this.data.backupSchedule;
  }

  private getBackupEncryptionKey(): Buffer {
    const secret =
      process.env.SESSION_BACKUP_SECRET ||
      process.env.ADMIN_PASSWORD ||
      'sayron_md_default_aes_key_v10';
    return crypto.createHash('sha256').update(secret).digest();
  }

  public exportEncryptedConfigBundle(): {
    format: string;
    encrypted: boolean;
    iv: string;
    tag: string;
    payload: string;
    createdAt: string;
  } {
    const safeSnapshot = {
      exportedAt: new Date().toISOString(),
      settings: this.data.settings,
      aiConfig: this.data.aiConfig,
      business: this.data.business,
      customCommands: this.data.customCommands,
      workflows: this.data.workflows,
      botConfigs: this.data.botConfigs,
      websiteConfig: this.data.websiteConfig,
      slotLimits: this.data.slotLimits,
    };
    const key = this.getBackupEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify(safeSnapshot), 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return {
      format: 'SAYRON_MD_AES256_GCM_V1',
      encrypted: true,
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
      payload: encrypted.toString('base64'),
      createdAt: new Date().toISOString(),
    };
  }

  public importConfigBundle(bundle: any): { ok: boolean; error?: string } {
    try {
      let decoded: any = bundle;
      if (bundle?.format === 'SAYRON_MD_AES256_GCM_V1' && bundle.encrypted && bundle.payload) {
        const key = this.getBackupEncryptionKey();
        const decipher = crypto.createDecipheriv(
          'aes-256-gcm',
          key,
          Buffer.from(bundle.iv, 'hex')
        );
        decipher.setAuthTag(Buffer.from(bundle.tag, 'hex'));
        const plain = Buffer.concat([
          decipher.update(Buffer.from(bundle.payload, 'base64')),
          decipher.final(),
        ]).toString('utf8');
        decoded = JSON.parse(plain);
      }
      if (!decoded || typeof decoded !== 'object') {
        return { ok: false, error: 'Invalid backup bundle format.' };
      }
      if (decoded.settings) this.data.settings = { ...this.data.settings, ...decoded.settings };
      if (decoded.aiConfig) this.data.aiConfig = { ...this.data.aiConfig, ...decoded.aiConfig };
      if (decoded.business) this.data.business = { ...this.data.business, ...decoded.business };
      if (decoded.customCommands) this.data.customCommands = decoded.customCommands;
      if (Array.isArray(decoded.workflows)) this.data.workflows = decoded.workflows;
      if (decoded.botConfigs) this.data.botConfigs = decoded.botConfigs;
      if (decoded.websiteConfig) this.data.websiteConfig = { ...this.data.websiteConfig, ...decoded.websiteConfig };
      this.addAuditLog('Backup', 'CONFIG_IMPORTED', 'Restored platform configuration bundle.', 'WARN');
      this.save(true, true);
      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e?.message || 'Decryption or parse failed.' };
    }
  }
}

export const store = new StoreManager();
