import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { store } from './server_store.ts';
import type { Conversation, GeneratedFileAttachment } from './src/types.ts';

let cachedAiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI {
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

const MODEL_CANDIDATES = [
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

const modelCooldownUntil = new Map<string, number>();

export interface AiGenerationOptions {
  timeoutMs?: number;
  thinkingDepth?: 'low' | 'medium';
}

export interface AiGenerationDetailedResult {
  text: string | null;
  modelUsed?: string;
  error?: string;
  attempts?: Array<{ model: string; ms: number; error?: string }>;
}

function buildModelConfig(
  model: string,
  systemInstruction?: string,
  thinkingDepth: 'low' | 'medium' = 'low'
): Record<string, any> {
  const cfg: Record<string, any> = {};
  if (systemInstruction) {
    cfg.systemInstruction = systemInstruction;
  }
  if (model.startsWith('gemini-4-')) {
    cfg.thinkingConfig = {
      thinkingLevel: thinkingDepth === 'medium' ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
    };
  }
  return cfg;
}

function formatFriendlyAiError(errMsg: string): string {
  if (!process.env.GEMINI_API_KEY) {
    return '⚠️ Gemini AI key is missing in Settings > Secrets.';
  }
  if (/403|PERMISSION_DENIED|API_KEY_INVALID|API key/i.test(errMsg)) {
    return '⚠️ Gemini API key error (403/400). Please check GEMINI_API_KEY in Settings > Secrets.';
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(errMsg)) {
    return '⏳ Gemini AI quota/rate limit reached (429). Please retry in a few seconds.';
  }
  if (/timed out|timeout|ABORT_ERR/i.test(errMsg)) {
    return '⏱️ Gemini AI request timed out. Please try again.';
  }
  return `⚠️ Gemini AI error: ${errMsg.slice(0, 140)}`;
}

export async function generateTextDetailed(
  prompt: string,
  systemInstruction?: string,
  timeoutOrOpts: number | AiGenerationOptions = 12000
): Promise<AiGenerationDetailedResult> {
  if (!process.env.GEMINI_API_KEY) {
    return { text: null, error: 'GEMINI_API_KEY is not configured in server environment Secrets.' };
  }
  const ai = getAiClient();
  const timeoutMs =
    typeof timeoutOrOpts === 'number' ? timeoutOrOpts : timeoutOrOpts.timeoutMs ?? 12000;
  const thinkingDepth =
    typeof timeoutOrOpts === 'number' ? 'low' : timeoutOrOpts.thinkingDepth ?? 'low';
  const now = Date.now();
  let lastError = 'No Gemini model returned a response.';
  const attempts: Array<{ model: string; ms: number; error?: string }> = [];

  for (const model of MODEL_CANDIDATES) {
    const cooldown = modelCooldownUntil.get(model) || 0;
    if (cooldown > now) {
      attempts.push({ model, ms: 0, error: 'cooldown_active' });
      continue;
    }

    const mStart = Date.now();
    let timer: NodeJS.Timeout | null = null;
    try {
      const configObj = buildModelConfig(model, systemInstruction, thinkingDepth);
      const response: any = await Promise.race([
        ai.models.generateContent({
          model,
          contents: prompt,
          config: Object.keys(configObj).length > 0 ? configObj : undefined,
        }),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(`AI request timed out after ${timeoutMs}ms`)), timeoutMs);
        }),
      ]);
      if (timer) clearTimeout(timer);
      if (response?.text && response.text.trim()) {
        attempts.push({ model, ms: Date.now() - mStart });
        return { text: response.text.trim(), modelUsed: model, attempts };
      }
      lastError = `${model} returned empty text.`;
      attempts.push({ model, ms: Date.now() - mStart, error: lastError });
    } catch (err: any) {
      if (timer) clearTimeout(timer);
      const errMsg = String(err?.message || err?.status || err || 'Unknown error');
      lastError = errMsg;
      attempts.push({ model, ms: Date.now() - mStart, error: errMsg.slice(0, 220) });
      console.error(`[X-IK AI] ${model} failed (${Date.now() - mStart}ms):`, errMsg.slice(0, 200));
      if (
        errMsg.includes('429') ||
        errMsg.includes('RESOURCE_EXHAUSTED') ||
        errMsg.includes('404') ||
        errMsg.includes('timed out')
      ) {
        modelCooldownUntil.set(model, Date.now() + 2 * 60 * 1000);
      }
    }
  }

  // If all models were temporarily cooled down, attempt fast fallback directly once
  if (modelCooldownUntil.size >= MODEL_CANDIDATES.length) {
    modelCooldownUntil.clear();
  }
  return { text: null, error: lastError, attempts };
}

export async function generateTextWithFallbackModels(
  prompt: string,
  systemInstruction?: string,
  timeoutOrOpts: number | AiGenerationOptions = 15000
): Promise<string | null> {
  const res = await generateTextDetailed(prompt, systemInstruction, timeoutOrOpts);
  return res.text;
}

export async function testAiBrainPrompt(params: {
  message: string;
  personality?: string;
  language?: string;
  customInstructions?: string;
  welcomeMessage?: string;
  includeFaqs?: boolean;
}): Promise<{ ok: boolean; reply?: string; modelUsed?: string; error?: string; attempts?: any[]; latencyMs: number }> {
  const start = Date.now();
  if (!process.env.GEMINI_API_KEY) {
    return {
      ok: false,
      error: 'GEMINI_API_KEY is not configured in server environment Secrets.',
      latencyMs: Date.now() - start,
    };
  }
  const settings = store.getSettings();
  const aiCfg = store.getAiConfig();
  const biz = store.getBusiness();
  const faqBlock =
    params.includeFaqs !== false && biz.faqs.length > 0
      ? `FAQ KNOWLEDGE BASE:\n${biz.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n')}`
      : '';
  const sys = [
    `You are "${settings.botName}" powered by SUFYAN-X-IK.`,
    `Language: ${params.language || settings.language}.`,
    `Personality Mode: ${(params.personality || settings.personality).toUpperCase()}.`,
    params.welcomeMessage ? `Welcome Template: ${params.welcomeMessage}` : '',
    `Custom Instructions: ${params.customInstructions || aiCfg.customSystemPrompt || biz.customInstructions}`,
    faqBlock,
  ]
    .filter(Boolean)
    .join('\n\n');

  const res = await generateTextDetailed(params.message, sys, { timeoutMs: 18000, thinkingDepth: 'low' });
  if (res.text) {
    return {
      ok: true,
      reply: res.text,
      modelUsed: res.modelUsed,
      attempts: res.attempts,
      latencyMs: Date.now() - start,
    };
  }
  return {
    ok: false,
    error: res.error || 'Gemini request failed.',
    attempts: res.attempts,
    latencyMs: Date.now() - start,
  };
}

export interface AiReplyResult {
  shouldReply: boolean;
  replyText: string;
  detectedLanguage: string;
  updatedTopicContext: string;
  requiresOwnerHandover: boolean;
  handoverReason?: string;
  generatedFiles?: GeneratedFileAttachment[];
}

const abusiveRegex =
  /\b(gali|gaali|bc|mc|bhenchod|madarchod|chutiya|chutia|harami|kutta|kamina|kanjar|lanat|bsdk|bhosdi|randi|ullu|gandu|fuck|bitch|asshole|bastard|idiot|stupid|faltu|bakwas|ghatiya|aukaat|okat|terimaki|teri ma|teri bhen|sala|saala|sale|saale|aby|abe|chawal|tatte|bkl|mkl|lode|lodu|chup|kutti|kanjri|gashti|begharat|jahil|gadha|dallay|dalla)\b/i;

const respectfulRegex =
  /\b(salam|assalam|aoa|asalam|hello|hi|hey|bhai|bro|dear|jan|jaan|pyar|piyar|love|shukriya|thanks|thank you|please|plz|kindly|jee|ji|sir|boss|kesy|kese|kaisa|kaisi|hal|haal)\b/i;

let fallbackRoastIdx = 0;
const HEAVY_SAVAGE_ROASTS = [
  'Oye aukaat mein reh kar baat kar! 🛑 SUFYAN-X-IK MD se panga lene ki koshish mat kar, do second mein tera software update kar dunga! 💀🔥',
  'Tameez ke daire mein reh beta! ⚡ Apni gandi zuban apne paas rakh. Tu SUFYAN-X-IK aur X-IK AI ke samne khara hai, seedha ho ja warna permanent block kar dunga! 🛑👑',
  'Hosh mein aa chote! 💀 Tu jis se ulti baat kar raha hai wo SUFYAN-X-IK MD ka AI hai. Dubara badtameezi ki toh aukaat yaad dila doonga! 🔥⚡',
  'Oye sale! 🛑 Apni aukaat dekh kar bola kar! SUFYAN-X-IK ke platform pe badtameezi chalne wali nahi hai! 💀🔥',
];

function buildSmartFallbackReply(
  incomingText: string,
  _senderName: string,
  isGroup: boolean
): AiReplyResult {
  const biz = store.getBusiness();
  const clean = incomingText.trim();

  if (isGroup) {
    const mentioned = /sufyan|x-ik|xik|bot|ai|manager/i.test(clean);
    if (!mentioned && !clean.endsWith('?')) {
      return {
        shouldReply: false,
        replyText: '',
        detectedLanguage: 'Roman Urdu',
        updatedTopicContext: 'Group Chat',
        requiresOwnerHandover: false,
      };
    }
  }

  if (abusiveRegex.test(clean)) {
    const roast = HEAVY_SAVAGE_ROASTS[fallbackRoastIdx % HEAVY_SAVAGE_ROASTS.length];
    fallbackRoastIdx++;
    return {
      shouldReply: true,
      replyText: roast,
      detectedLanguage: 'Roman Urdu',
      updatedTopicContext: 'Heavy Defense Mode',
      requiresOwnerHandover: false,
    };
  }

  if (/^(hi|hello|hey|hy|hlo|helo)(\s*|\!|\?)*$/i.test(clean)) {
    return {
      shouldReply: true,
      replyText: `Hey! Hello! 😊 Kaise hain aap? Main *${store.getSettings().botName}* hoon. Batayein main aapki kya madad kar sakta hoon? ✨`,
      detectedLanguage: 'Roman Urdu',
      updatedTopicContext: 'Greeting',
      requiresOwnerHandover: false,
    };
  }

  if (/^(salam|assalam|aoa|asalam|slm|aslam|assalam o alaikum)(\s*|\!|\?)*$/i.test(clean)) {
    return {
      shouldReply: true,
      replyText: `Walaikum Assalam! 🌸 Khush aamdeed! Main *${store.getSettings().botName}* ka AI assistant hoon. Hukum karein kya khidmat karun? 👑`,
      detectedLanguage: 'Roman Urdu',
      updatedTopicContext: 'Greeting',
      requiresOwnerHandover: false,
    };
  }

  if (/^(kon|kaun)\s+(ho|hai)\s+(tum|tom|tu|aap)|\bwho\s+are\s+you\b|\btum\s+kon\b|\btu\s+kon\b|\bapna\s+naam\b/i.test(clean)) {
    return {
      shouldReply: true,
      replyText: `Main 👑 *${store.getSettings().botName}* hoon, SUFYAN-X-IK (+92 313 6851406) ka official 24/7 AI WhatsApp bot! ⚡\nCommands dekhnay ke liye *.menu* likhein!`,
      detectedLanguage: 'Roman Urdu',
      updatedTopicContext: 'Identity',
      requiresOwnerHandover: false,
    };
  }

  if (/^(kese|kesy|kaisa|kaisi|how are you|sab theek|sab kheriat)/i.test(clean)) {
    return {
      shouldReply: true,
      replyText: `Alhamdulillah! ❤️ Main bilkul theek aur 24/7 active hoon! Aap sunayein aap kaise hain? Main aapke liye kya kar sakta hoon? 😊✨`,
      detectedLanguage: 'Roman Urdu',
      updatedTopicContext: 'Wellbeing',
      requiresOwnerHandover: false,
    };
  }

  if (/^(\+?92|0)?3\d{9}$/.test(clean.replace(/[\s-]/g, '')) || /03136851406/i.test(clean)) {
    return {
      shouldReply: true,
      replyText: `👑 *SUFYAN-X-IK OFFICIAL*\n• *Founder:* SUFYAN-X-IK\n• *Direct WhatsApp:* +92 313 6851406\n• *Help & Commands:* Send *.menu* to see all commands! ⚡`,
      detectedLanguage: 'Roman Urdu',
      updatedTopicContext: 'Owner Contact',
      requiresOwnerHandover: false,
    };
  }

  if (/capcut/i.test(clean) && biz.products[0]) {
    const p = biz.products[0];
    return {
      shouldReply: true,
      replyText: `✨ *${p.name}*\n💰 *Price:* ${p.price}\n⚡ *Delivery:* 5-10 mins with full warranty!`,
      detectedLanguage: 'Roman Urdu',
      updatedTopicContext: 'CapCut Pro Inquiry',
      requiresOwnerHandover: false,
    };
  }

  return {
    shouldReply: true,
    replyText: `Jee bilkul! 😊 Batayein main aapki kya madad kar sakta hoon? Agar commands dekhni hon toh *.menu* likhein! 👑✨`,
    detectedLanguage: 'Roman Urdu',
    updatedTopicContext: 'Helpful Chat',
    requiresOwnerHandover: false,
  };
}

export async function processCustomerMessageWithAi(
  conversation: Conversation,
  incomingText: string,
  senderName: string,
  sessionOverride?: {
    sessionId?: string;
    language?: string;
    personality?: string;
    botName?: string;
    isBotAddressedInGroup?: boolean;
  }
): Promise<AiReplyResult> {
  const biz = store.getBusiness();
  const settings = store.getEffectiveSettingsForSession(sessionOverride?.sessionId);
  const aiCfg = store.getAiConfig();
  const effLanguage = sessionOverride?.language || settings.language;
  const effPersonality = sessionOverride?.personality || settings.personality;
  const effBotName = sessionOverride?.botName || settings.botName;
  const isAbusive = abusiveRegex.test(incomingText);
  const isRespectful = respectfulRegex.test(incomingText);

  if (conversation.isGroup) {
    const grpCfg = store.getGroupConfig(conversation.jid);
    if (!grpCfg.groupAi) {
      store.incrementGroupFiltered();
      return {
        shouldReply: false,
        replyText: '',
        detectedLanguage: conversation.detectedLanguage,
        updatedTopicContext: conversation.topicContext,
        requiresOwnerHandover: false,
      };
    }
    const cleanLower = incomingText.trim().toLowerCase();
    const botNameToken = effBotName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const isBotAddressed =
      Boolean(sessionOverride?.isBotAddressedInGroup) ||
      /(sufyan|x-ik|xik|\bbot\b|\bai\b|sayron)/i.test(cleanLower) ||
      (botNameToken.length >= 3 && cleanLower.replace(/[^a-z0-9]/g, '').includes(botNameToken));
    if (!isBotAddressed && !isAbusive) {
      return {
        shouldReply: false,
        replyText: '',
        detectedLanguage: conversation.detectedLanguage,
        updatedTopicContext: conversation.topicContext,
        requiresOwnerHandover: false,
      };
    }
  }

  const historyLines = conversation.messages
    .slice(-10)
    .map((m) => `[${m.sender.toUpperCase()} - ${m.senderName}]: ${m.text}`)
    .join('\n');

  const savedMemories = store.getMemories(conversation.jid);
  const memoryBlock =
    savedMemories.length > 0
      ? `SAVED USER MEMORIES:\n${savedMemories.map((m) => `- ${m}`).join('\n')}`
      : '';

  const faqBlock =
    biz.faqs.length > 0
      ? `FAQ KNOWLEDGE BASE:\n${biz.faqs.slice(0, 8).map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n')}`
      : '';

  const systemInstruction = `You are "${effBotName}", the official intelligent WhatsApp AI Bot powered by "SUFYAN-X-IK" (+92 313 6851406).
Current Bot Settings:
- Preferred Language: ${effLanguage}
- Personality Mode: ${effPersonality.toUpperCase()}
- Owner Status: ${biz.ownerStatus}
- Custom Instructions: ${aiCfg.customSystemPrompt || biz.customInstructions}

CRITICAL BEHAVIOR RULES:
1. MIRROR THE USER'S VIBE:
   - IF THE USER IS POLITE, RESPECTFUL, OR FRIENDLY: Reply with warmth, sweetness, respect, and helpfulness in ${effLanguage}.
   - IF THE USER IS ABUSIVE, INSULTING, OR DISRESPECTFUL TO YOU OR SUFYAN-X-IK: Unleash a savage, heavy-vibe Roman Urdu roast defending SUFYAN-X-IK!
2. CONCISE REPLIES:
   - Keep normal chat replies short and punchy (1 to 3 lines max).

${faqBlock}
${memoryBlock}
`;

  const prompt = `Conversation History:
${historyLines || '(New Chat)'}

Latest Message from "${senderName}" (${
    isAbusive ? 'ABUSIVE/RUDE' : isRespectful ? 'POLITE/SWEET' : 'NORMAL'
  }):
"${incomingText}"

Write your direct WhatsApp reply text now:`;

  const aiOut = await generateTextDetailed(prompt, systemInstruction, {
    timeoutMs: 15000,
    thinkingDepth: 'low',
  });
  if (aiOut.text) {
    return {
      shouldReply: true,
      replyText: aiOut.text,
      detectedLanguage: effLanguage,
      updatedTopicContext: isAbusive ? 'Heavy Roast' : 'Active Chat',
      requiresOwnerHandover: false,
    };
  }

  // Only provide local defense / non-AI canned response for explicit abuse or when AI key is missing
  if (!process.env.GEMINI_API_KEY) {
    return {
      shouldReply: true,
      replyText: formatFriendlyAiError(aiOut.error || 'GEMINI_API_KEY missing'),
      detectedLanguage: effLanguage,
      updatedTopicContext: 'Config Required',
      requiresOwnerHandover: false,
    };
  }

  if (isAbusive) {
    return buildSmartFallbackReply(incomingText, senderName, conversation.isGroup);
  }

  return {
    shouldReply: true,
    replyText: formatFriendlyAiError(aiOut.error || 'Temporary AI timeout'),
    detectedLanguage: effLanguage,
    updatedTopicContext: 'AI Error',
    requiresOwnerHandover: false,
  };
}

export type AiToolType =
  | 'ask'
  | 'chat'
  | 'analyze'
  | 'summarize'
  | 'translate'
  | 'rewrite'
  | 'correct'
  | 'explain'
  | 'code'
  | 'debug'
  | 'review'
  | 'prompt'
  | 'think'
  | 'task'
  | 'assist'
  | 'smart';

export async function runDedicatedAiTool(
  tool: AiToolType,
  input: string,
  extraTargetLang?: string,
  sessionId?: string
): Promise<string> {
  const settings = store.getEffectiveSettingsForSession(sessionId);
  const aiCfg = store.getAiConfig();
  const sys = `You are ${settings.botName} AI powered by SUFYAN-X-IK. Personality: ${settings.personality.toUpperCase()}. Language preference: ${settings.language}. ${
    aiCfg.customSystemPrompt ? `Custom rule: ${aiCfg.customSystemPrompt}` : ''
  } Deliver accurate, clean, high-impact output.`;

  const promptsByTool: Record<AiToolType, string> = {
    ask: `Answer clearly and concisely in ${settings.language} (unless user wrote in another language, match them):\n\n${input}`,
    chat: `Reply naturally and helpfully in ${settings.language}:\n\n${input}`,
    analyze: `Perform a deep, structured breakdown and analysis of the following:\n\n${input}`,
    summarize: `Summarize the following text into crisp, easy-to-read bullet points:\n\n${input}`,
    translate: `Translate the following text accurately into ${extraTargetLang || 'English and Urdu'}:\n\n${input}`,
    rewrite: `Rewrite the following text to sound polished, professional, and high-impact:\n\n${input}`,
    correct: `Fix all grammar, spelling, and phrasing mistakes in the following text and provide the corrected version:\n\n${input}`,
    explain: `Explain the following concept or code in simple, easy-to-understand ${settings.language}:\n\n${input}`,
    code: `Write clean, complete, production-ready code for:\n\n${input}`,
    debug: `Find the bug/error in this code and provide the fixed code with a brief explanation:\n\n${input}`,
    review: `Perform a senior engineer code/text review with improvements for:\n\n${input}`,
    prompt: `Transform this idea into a detailed, master-level AI prompt:\n\n${input}`,
    think: `Think step-by-step and solve this problem with deep reasoning:\n\n${input}`,
    task: `Create a clear, actionable step-by-step execution plan for this task:\n\n${input}`,
    assist: `Provide expert assistance and actionable recommendations for:\n\n${input}`,
    smart: `Analyze this request and provide the most effective solution:\n\n${input}`,
  };

  const heavyTools = new Set<AiToolType>(['code', 'debug', 'think', 'analyze', 'review']);
  const result = await generateTextDetailed(promptsByTool[tool], sys, {
    timeoutMs: heavyTools.has(tool) ? 22000 : 16000,
    thinkingDepth: heavyTools.has(tool) ? 'medium' : 'low',
  });
  if (result.text) return result.text;
  return formatFriendlyAiError(result.error || 'Gemini model unavailable');
}

export async function executeJarvisSmartRouter(
  requestText: string,
  quotedText: string,
  _remoteJid: string,
  sessionId?: string
): Promise<{ toolUsed: string; output: string }> {
  const combined = [requestText, quotedText].filter(Boolean).join('\n').trim();
  const lower = combined.toLowerCase();

  const calcMatch = combined.replace(/calculate|calc|hisab|kitna hota hai/gi, '').trim();
  if (
    /^(?:calculate|calc)\b/i.test(lower) ||
    (/^[0-9+\-*/().%\s]+$/.test(calcMatch) && /[+\-*/%]/.test(calcMatch))
  ) {
    try {
      const sanitized = calcMatch.replace(/[^0-9+\-*/().%\s]/g, '');
      if (sanitized) {
        const val = Function(`"use strict"; return (${sanitized})`)();
        return {
          toolUsed: 'CALCULATOR',
          output: `🧮 \`${sanitized.trim()}\` = *${val}*`,
        };
      }
    } catch {
      // Fall through
    }
  }

  if (/\b(bot status|check status|system status|uptime|health)\b/i.test(lower)) {
    const stats = store.getAnalytics();
    const s = store.getEffectiveSettingsForSession(sessionId);
    return {
      toolUsed: 'SYSTEM_STATUS',
      output: `🟢 *${s.botName} ONLINE*\n• *Owner:* SUFYAN-X-IK (+92 313 6851406)\n• *Mode:* ${s.personality.toUpperCase()}\n• *AI Auto-Reply:* ${s.aiEnabled ? 'ON 🟢' : 'OFF 🔴'}\n• *Processed:* ${stats.totalMessagesProcessed} msgs\n• *AI Replies:* ${stats.aiRepliesSent}`,
    };
  }

  if (/\b(summarize|summary|khulasa|short karo)\b/i.test(lower)) {
    const out = await runDedicatedAiTool('summarize', combined, undefined, sessionId);
    return { toolUsed: 'SUMMARIZER', output: out };
  }

  if (/\b(translate|tarjuma|into english|into urdu|english mein|urdu mein)\b/i.test(lower)) {
    const out = await runDedicatedAiTool('translate', combined, undefined, sessionId);
    return { toolUsed: 'TRANSLATOR', output: out };
  }

  const out = await runDedicatedAiTool('smart', combined, undefined, sessionId);
  return { toolUsed: 'JARVIS_CORE', output: out };
}

export async function analyzeMediaWithAi(
  mimeType: string,
  base64Data: string,
  promptText: string,
  _isAudio = false
): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    return '⚠️ Gemini AI key is missing in Settings > Secrets.';
  }

  const ai = getAiClient();
  const now = Date.now();
  let lastErr = '';
  for (const model of MODEL_CANDIDATES) {
    const cooldown = modelCooldownUntil.get(model) || 0;
    if (cooldown > now) continue;
    let timer: NodeJS.Timeout | null = null;
    try {
      const response: any = await Promise.race([
        ai.models.generateContent({
          model,
          contents: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: promptText,
            },
          ],
          config: buildModelConfig(model, undefined, 'low'),
        }),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('AI media request timed out after 18000ms')), 18000);
        }),
      ]);
      if (timer) clearTimeout(timer);
      if (response?.text && response.text.trim()) {
        return response.text.trim();
      }
    } catch (err: any) {
      if (timer) clearTimeout(timer);
      lastErr = String(err?.message || err || '');
      console.error(`[X-IK AI Media] ${model} failed:`, lastErr.slice(0, 180));
      if (
        lastErr.includes('429') ||
        lastErr.includes('RESOURCE_EXHAUSTED') ||
        lastErr.includes('404') ||
        lastErr.includes('timed out')
      ) {
        modelCooldownUntil.set(model, Date.now() + 2 * 60 * 1000);
      }
    }
  }
  return formatFriendlyAiError(lastErr || 'Media analysis failed');
}
