export type LogLevel = 'INFO' | 'ACTION' | 'HANDOVER' | 'ERROR' | 'WHATSAPP' | 'SECURITY';

export type NavSectionId =
  | 'home'
  | 'deploy'
  | 'my_bots'
  | 'bot_settings'
  | 'ai_brain'
  | 'automation'
  | 'plugins'
  | 'bot_lab'
  | 'knowledge_base'
  | 'backup_restore'
  | 'analytics'
  | 'community'
  | 'security'
  | 'support'
  | 'profile'
  | 'membership';

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  price: string;
  features: string[];
  availability: 'Available' | 'Limited' | 'Out of Stock';
  paymentMethods: string;
  deliveryMethod: string;
  supportInfo: string;
  category: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface BusinessKnowledge {
  businessName: string;
  ownerName: string;
  ownerRole: string;
  ownerBio: string;
  ownerStatus: 'Available' | 'Busy' | 'Offline';
  contactNumbers: string;
  workingHours: string;
  supportedLanguages: string[];
  toneOfVoice: string;
  customInstructions: string;
  products: ProductItem[];
  faqs: FaqItem[];
}

export interface GeneratedFileAttachment {
  filename: string;
  language: string;
  content: string;
  description?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'ai' | 'owner';
  senderName: string;
  text: string;
  timestamp: string;
  files?: GeneratedFileAttachment[];
  mediaType?: 'image' | 'video' | 'audio' | 'document';
  mediaCaption?: string;
}

export interface Conversation {
  id: string;
  jid: string;
  customerName: string;
  phoneNumber: string;
  isGroup: boolean;
  aiPaused: boolean;
  needsOwnerAttention: boolean;
  handoverReason?: string;
  detectedLanguage: string;
  topicContext: string;
  lastUpdated: string;
  messages: ChatMessage[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  event: string;
  details: string;
}

export interface WhatsAppConnectionState {
  status: 'disconnected' | 'connecting' | 'qr_ready' | 'pairing_code_ready' | 'connected';
  qrDataUrl: string | null;
  pairingCode: string | null;
  connectedPhone: string | null;
  connectedName: string | null;
  lastUpdated: string;
  autoReconnect: boolean;
  errorMessage: string | null;
  sessionId?: string;
  serverId?: string;
  serverName?: string;
  browserId?: string;
  browserLabel?: string;
  paused?: boolean;
}

export interface SessionSummary {
  sessionId: string;
  connectedPhone: string;
  connectedName: string;
  status: 'disconnected' | 'connecting' | 'qr_ready' | 'pairing_code_ready' | 'connected';
  paused: boolean;
  serverId: string;
  serverName: string;
  serverRegion: string;
  browserId?: string;
  browserLabel?: string;
  messagesProcessed: number;
  uptimeSeconds: number;
  lastUpdated: string;
  alwaysOnlineCloud: boolean;
}

export interface ServerNodeSummary {
  id: string;
  index: number;
  name: string;
  region: string;
  status: 'online' | 'busy';
  activeSessionsCount: number;
  pausedSessionsCount: number;
  totalMessagesHandled: number;
  loadPercent: number;
  pingMs: number;
  maxCapacity?: number;
}

export interface AdminSessionInfo extends SessionSummary {
  pairedOwnerNumber: string | null;
  pairedOwnerLid: string | null;
  isSocketOpen: boolean;
  hasRegisteredCreds: boolean;
  linkedClientsCount: number;
  errorMessage: string | null;
}

export interface BotInstanceConfig {
  sessionId: string;
  botName: string;
  botBio?: string;
  prefix: string;
  language: string;
  personality: 'friendly' | 'professional' | 'funny' | 'developer' | 'heavy';
  botMode?: 'public' | 'self' | 'private' | 'maintenance';
  presenceMode?: 'available' | 'composing' | 'paused' | 'unavailable';
  menuImage?: string;
  menuTitle?: string;
  aiEnabled: boolean;
  typingIndicator?: boolean;
  autoRead: boolean;
  autoReact?: boolean;
  autoReactMode?: 'all' | 'dm' | 'group' | 'cmd';
  autoReactStyle?: 'vip' | 'fire' | 'heart' | 'gaming' | 'islamic' | 'savage' | 'custom';
  autoReactEmojis?: string[];
  antiDelete?: boolean;
  antiVv: boolean;
  autoStatusView?: boolean;
  autoStatusLike?: boolean;
  statusLikeEmoji?: string;
  autoJoin?: boolean;
  alwaysOnline?: boolean;
  callMusic?: boolean;
  callMusicTrackPath?: string;
  callMusicTrackTitle?: string;
  callMusicGainDb?: number;
  callMusicAutoReject?: boolean;
  maintenanceMode?: boolean;
  welcomeMessage: string;
  updatedAt: string;
}

export interface DeploymentHistoryEntry {
  id: string;
  sessionId: string;
  serverId: string;
  serverName: string;
  method: 'pairing_code' | 'qr_code' | 'auto_restore' | 'restart';
  browserLabel: string;
  phoneMasked: string;
  status: 'initiated' | 'connected' | 'failed' | 'disconnected';
  details: string;
  timestamp: string;
}

export interface SessionConnectionLog {
  id: string;
  sessionId: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  message: string;
  timestamp: string;
}

export interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  triggerType: 'keyword' | 'new_user' | 'support_request' | 'schedule';
  triggerValue: string;
  conditionType: 'always' | 'dm_only' | 'group_only' | 'contains_text';
  conditionValue: string;
  actionType: 'send_reply' | 'route_support' | 'ai_respond' | 'schedule_notify';
  actionPayload: string;
  runCount: number;
  lastRunAt?: string;
  createdAt: string;
}

export interface WorkflowExecutionLog {
  id: string;
  workflowId: string;
  workflowName: string;
  targetJid: string;
  triggerType: string;
  status: 'SUCCESS' | 'SKIPPED' | 'ERROR';
  outputPreview: string;
  timestamp: string;
}

export type PluginPermission =
  | 'read_messages'
  | 'send_replies'
  | 'manage_media'
  | 'group_moderation'
  | 'status_automation'
  | 'analytics_read';

export interface PluginItem {
  id: string;
  name: string;
  description: string;
  category: 'Security' | 'Automation' | 'Media' | 'AI & CRM' | 'Group Ops';
  version: string;
  latestVersion: string;
  developer: string;
  installed: boolean;
  enabled: boolean;
  trusted: boolean;
  permissions: PluginPermission[];
  grantedPermissions: PluginPermission[];
  updateAvailable: boolean;
  installCount: number;
}

export interface BotLabTestConfig {
  id: string;
  name: string;
  mode: 'command' | 'ai' | 'welcome' | 'workflow';
  input: string;
  senderName: string;
  isGroup: boolean;
  savedAt: string;
}

export interface BotLabRunLog {
  id: string;
  mode: 'command' | 'ai' | 'welcome' | 'workflow';
  input: string;
  output: string;
  status: 'SUCCESS' | 'ERROR';
  durationMs: number;
  timestamp: string;
}

export interface CommunityComment {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  type: 'announcement' | 'showcase' | 'tutorial' | 'feedback';
  title: string;
  content: string;
  authorName: string;
  authorHandle: string;
  authorRole: 'Founder' | 'Member' | 'Premium';
  botShowcaseName?: string;
  tags: string[];
  likes: number;
  pinned?: boolean;
  comments: CommunityComment[];
  createdAt: string;
}

export interface CommunityReport {
  id: string;
  postId: string;
  postTitle: string;
  reason: string;
  reportedBy: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface SupportTicketReply {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  message: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  category: 'Deployment' | 'View-Once & Media' | 'Billing & Plan' | 'Bug Report' | 'Feature Request';
  priority: 'normal' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved';
  replies: SupportTicketReply[];
  createdAt: string;
  updatedAt: string;
}

export type PlanTier = 'free' | 'premium';

export interface PlatformSlotLimits {
  freeMaxBots: number;
  premiumMaxBots: number;
  freeMaxWorkflows: number;
  premiumMaxWorkflows: number;
  freeMaxPlugins: number;
  premiumMaxPlugins: number;
  maxSessionsPerServer: number;
}

export interface SubscriptionRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  requestedPlan: PlanTier;
  paymentMethod: string;
  referenceCode: string;
  notes: string;
  status: 'pending_verification' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformUserPublic {
  id: string;
  name: string;
  handle: string;
  email: string;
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

export interface UserApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string;
  revoked: boolean;
}

export interface SecurityAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  details: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface AutoBackupSchedule {
  enabled: boolean;
  intervalHours: number;
  encryptCredentials: boolean;
  lastRunAt?: string;
}
