import { GoogleGenAI } from '@google/genai';
import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface TtsSynthesisResult {
  buffer: Buffer;
  mimetype: string;
  ptt: boolean;
  engine: string;
  voice: string;
}

interface BingSessionCache {
  ig: string;
  iid: string;
  token: string;
  key: string;
  cookies: string;
  fetchedAt: number;
}

let bingSessionCache: BingSessionCache | null = null;
let cachedTtsAiClient: GoogleGenAI | null = null;

function getTtsAiClient(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!cachedTtsAiClient) {
    cachedTtsAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAiClient;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const ROMAN_URDU_WORDS_RE =
  /\b(salam|assalam|asalam|aoa|walaikum|walikum|kya|kia|kaise|kesy|kese|kesi|kaisa|kaisi|hain|hai|hn|ho|hoon|hun|hu|nahi|nhi|nai|na|kar|kr|kro|karo|karna|karni|karne|krna|krni|krne|krdo|kardo|rha|rhi|rahe|raha|rahi|rhy|bhai|yar|yaar|janab|shukriya|theek|thik|acha|achha|achi|achhi|boht|bohat|bahut|bhot|mera|meri|mere|mery|tera|teri|tere|tery|aap|ap|apka|apki|apke|aapka|aapki|aapke|tum|tumhara|tumhari|hum|hm|ham|hmara|hamara|sab|sb|koch|kuch|kch|kidhar|kahan|kaha|kab|kb|kyu|kyun|q|jaan|jaani|janeman|pyar|pyari|pyara|dil|zindagi|waqt|aaj|aj|kal|kl|abhi|abi|phir|phr|lekin|magar|agar|toh|to|bhi|bi|mein|main|me|ma|par|pr|sy|se|ko|ka|ki|ke|wala|wali|wale|dekh|dekho|dekhna|sun|suno|bata|batao|bolo|bolna|jao|jana|aao|ana|dost|larki|ladki|larka|ladka|awaz|awaaz|samj|samajh|lagta|lagti|chahiye|chaiye|chahye|atee|aati|jata|jati|gaya|gayi|gai|hoga|hogi|allah|khuda|inshallah|mashallah|subhanallah|alhamdulillah|meherbani|zaroor|bilkul|pata|pta|matlab|baat|bat|kaam|kam|ghar|paani|pani|khana|khairiyat|pagal|sona|gussa|naraz|khush|milte|sunao|likhna|likho|likha|esa|aisa|jasa|jaisa|wasa|waisa|kisi|kasi|koii|koi|ane|anee|aane|cheez|esma|isma|isme|ismein|osma|usma|usme|usmein|wo|woh|ye|yeh|jis|kis|jab|jb|tab|tb|taka|taake|saky|sake|sakey|hona|honi|hone|rehna|rehna|zyda|zyada|ziyada|thora|thoda|bura|buri|buraa|sahi|galt|galat|naam|nam|shukar|dua|yaad|yad|mohabbat|ishq|wada|subah|raat|sham|kalma|roza|namaz)\b/i;

function normalizeRomanUrduForTranslit(input: string): string {
  return input
    .replace(/\b(aoa|assalam\s*o\s*alaikum|asalam\s*o\s*alaikum|assalamualaikum)\b/gi, 'assalam o alaikum')
    .replace(/\b(ws|w\.?salam|walaikum\s*assalam|walikum\s*salam)\b/gi, 'walaikum assalam')
    .replace(/\bnhi\b|\bnai\b/gi, 'nahi')
    .replace(/\bkch\b|\bkoch\b/gi, 'kuch')
    .replace(/\bsb\b/gi, 'sab')
    .replace(/\bhm\b/gi, 'hum')
    .replace(/\byr\b|\byar\b/gi, 'yaar')
    .replace(/\bap\b/gi, 'aap')
    .replace(/\bapka\b/gi, 'aap ka')
    .replace(/\bapki\b/gi, 'aap ki')
    .replace(/\bapke\b/gi, 'aap ke')
    .replace(/\bkrdo\b|\bkardo\b/gi, 'kar do')
    .replace(/\bkrna\b/gi, 'karna')
    .replace(/\bkrni\b/gi, 'karni')
    .replace(/\bkrne\b/gi, 'karne')
    .replace(/\bkr\b/gi, 'kar')
    .replace(/\bkro\b/gi, 'karo')
    .replace(/\brha\b/gi, 'raha')
    .replace(/\brhi\b/gi, 'rahi')
    .replace(/\brhy\b/gi, 'rahe')
    .replace(/\bboht\b|\bbhot\b|\bbohat\b/gi, 'bahut')
    .replace(/\bsamj\b/gi, 'samajh')
    .replace(/\batee\b/gi, 'aati')
    .replace(/\banee\b/gi, 'aani')
    .replace(/\baane\b/gi, 'aane')
    .replace(/\bchaiye\b|\bchahye\b/gi, 'chahiye')
    .replace(/\bkesy\b|\bkese\b/gi, 'kaise')
    .replace(/\bkesi\b/gi, 'kaisi')
    .replace(/\bkyu\b|\bqn\b/gi, 'kyun')
    .replace(/\bpta\b/gi, 'pata')
    .replace(/\bsy\b/gi, 'se')
    .replace(/\bha\b|\bh\b/gi, 'hai')
    .replace(/\bhn\b/gi, 'hain')
    .replace(/\bhu\b/gi, 'hoon')
    .replace(/\bma\b/gi, 'mein')
    .replace(/\besma\b|\bisma\b|\bisme\b/gi, 'is mein')
    .replace(/\bosma\b|\busma\b|\busme\b/gi, 'us mein')
    .replace(/\besa\b/gi, 'aisa')
    .replace(/\bjasa\b/gi, 'jaisa')
    .replace(/\bwasa\b/gi, 'waisa')
    .replace(/\btaka\b/gi, 'taake')
    .replace(/\bsaky\b|\bsakey\b/gi, 'sake')
    .replace(/\blarki\b/gi, 'ladki')
    .replace(/\blarka\b/gi, 'ladka')
    .replace(/\bawaz\b|\bawaaz\b/gi, 'aawaaz')
    .replace(/\bthik\b/gi, 'theek')
    .replace(/\bachi\b/gi, 'achhi')
    .replace(/\bacha\b/gi, 'achha')
    .replace(/\bkasi\b/gi, 'kisi')
    .replace(/\bkoii\b/gi, 'koi')
    .replace(/\bsunao\b/gi, 'sunaao')
    .replace(/\bbatao\b/gi, 'bataao')
    .replace(/\bzyada\b|\bziada\b/gi, 'ziyada')
    .replace(/\bthora\b/gi, 'thoda')
    .replace(/\bplz\b|\bpls\b/gi, 'please')
    .replace(/\bmsgs?\b/gi, 'message')
    .replace(/\s+/g, ' ')
    .trim();
}

async function convertRomanUrduToNaturalUrduWithAi(text: string): Promise<string | null> {
  const ai = getTtsAiClient();
  if (!ai) return null;
  try {
    const res = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents:
          'Convert the following Roman Urdu / mixed Urdu-English message into completely natural, everyday spoken Pakistani Urdu script (Nastaliq-ready Urdu characters), keeping English tech words phonetically smooth in Urdu (like وائس، میسج، بوٹ) and adding natural Urdu punctuation (، and ۔) for expressive human speech pauses. Output ONLY the Urdu text, nothing else:\n\n' +
          text,
      }),
      new Promise<null>((r) => setTimeout(() => r(null), 5000)),
    ]);
    const out = res?.text?.trim();
    if (out && /[\u0600-\u06FF]/.test(out) && out.length < text.length * 4 + 80) {
      return out;
    }
  } catch {
    // ignore & fallback to transliterator
  }
  return null;
}

async function transliterateRomanUrduToUrdu(text: string): Promise<string> {
  const aiUrdu = await convertRomanUrduToNaturalUrduWithAi(text);
  if (aiUrdu) return aiUrdu;

  const prepared = normalizeRomanUrduForTranslit(text);
  try {
    const url = `https://inputtools.google.com/request?text=${encodeURIComponent(prepared)}&itc=ur-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const json: any = await res.json();
      if (Array.isArray(json) && json[0] === 'SUCCESS' && Array.isArray(json[1])) {
        const converted = json[1]
          .map((item: any) => {
            const candidate = item?.[1]?.[0];
            return typeof candidate === 'string' && candidate.trim()
              ? candidate.trim()
              : String(item?.[0] || '');
          })
          .join(' ')
          // Clean up common broken single-letter transliteration artifacts
          .replace(/(^|\s)ہ(\s|$|،|۔)/g, '$1ہے$2')
          .replace(/(^|\s)ک(\s|$)/g, '$1کے$2')
          .replace(/(^|\s)س(\s|$)/g, '$1سے$2')
          .replace(/لارکی/g, 'لڑکی')
          .replace(/سنو\s+کیا/g, 'سناؤ، کیا')
          .replace(/,/g, '،')
          .replace(/\s+/g, ' ')
          .trim();
        if (converted && /[\u0600-\u06FF]/.test(converted)) {
          return converted;
        }
      }
    }
  } catch {
    // ignore transliteration error
  }
  return prepared;
}

async function getBingSession(forceRefresh = false): Promise<BingSessionCache | null> {
  if (!forceRefresh && bingSessionCache && Date.now() - bingSessionCache.fetchedAt < 8 * 60 * 1000) {
    return bingSessionCache;
  }
  try {
    const page = await fetch('https://www.bing.com/translator', {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!page.ok) return null;
    const rawCookies = (page.headers as any).getSetCookie?.() as string[] | undefined;
    const cookies = Array.isArray(rawCookies)
      ? rawCookies.map((c) => c.split(';')[0]).join('; ')
      : '';
    const html = await page.text();
    const ig = html.match(/IG:"([^"]+)"/)?.[1] || '';
    const iid = html.match(/data-iid="([^"]+)"/)?.[1] || 'translator.5028';
    const params = html.match(/params_AbusePreventionHelper\s*=\s*\[(\d+),"([^"]+)",(\d+)\]/);
    if (!ig || !params) return null;
    bingSessionCache = {
      ig,
      iid,
      key: params[1],
      token: params[2],
      cookies,
      fetchedAt: Date.now(),
    };
    return bingSessionCache;
  } catch {
    return null;
  }
}

async function synthesizeWithBingNeural(
  text: string,
  xmlLang: string,
  voiceName: string,
  useChatStyle = true
): Promise<Buffer | null> {
  // IMPORTANT: Avoid <prosody pitch="..."> DSP shifting — zero pitch distortion keeps human timbre warm & natural!
  const escaped = escapeXml(text).replace(/([،,؛])/g, '$1<break time="160ms"/>');
  const ssml = useChatStyle
    ? `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${xmlLang}"><voice xml:lang="${xmlLang}" xml:gender="Female" name="${voiceName}"><mstts:express-as style="chat" styledegree="1.2">${escaped}</mstts:express-as></voice></speak>`
    : `<speak version="1.0" xml:lang="${xmlLang}"><voice xml:lang="${xmlLang}" xml:gender="Female" name="${voiceName}">${escaped}</voice></speak>`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const sess = await getBingSession(attempt === 1);
    if (!sess) continue;
    try {
      const res = await fetch(
        `https://www.bing.com/tfettts?isVertical=1&&IG=${encodeURIComponent(sess.ig)}&IID=${encodeURIComponent(sess.iid)}.1`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Referer: 'https://www.bing.com/translator',
            Origin: 'https://www.bing.com',
            ...(sess.cookies ? { Cookie: sess.cookies } : {}),
          },
          body: new URLSearchParams({
            ssml,
            token: sess.token,
            key: sess.key,
          }).toString(),
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        const buf = Buffer.from(await res.arrayBuffer());
        if (
          buf.length > 400 &&
          (ct.includes('audio') || ct.includes('mpeg') || buf[0] === 0xff || buf.subarray(0, 3).toString() === 'ID3')
        ) {
          return buf;
        }
      }
      bingSessionCache = null;
    } catch {
      bingSessionCache = null;
    }
  }
  return null;
}

async function synthesizeWithGeminiTts(
  text: string,
  isUrdu: boolean
): Promise<{ buffer: Buffer; model: string; voice: string } | null> {
  const ai = getTtsAiClient();
  if (!ai) return null;

  const voiceStyle = isUrdu
    ? 'Sweet, soft-spoken young Pakistani girl speaking everyday conversational Urdu naturally like a real WhatsApp voice note to a friend, with warm gentle breath, natural smile, expressive feminine intonation, smooth pacing, and zero robotic stiffness'
    : 'Warm, expressive, natural young woman speaking casually like a real friend sending a voice note, soft friendly tone, never robotic';

  const attempts: Array<{ model: string; voiceName: string }> = [
    { model: 'gemini-3.8-flash-tts', voiceName: 'Zephyr' },
    { model: 'gemini-3.8-flash-lite-tts', voiceName: 'Zephyr' },
    { model: 'gemini-3.8-flash-lite-tts', voiceName: 'Kore' },
  ];

  for (const cfg of attempts) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: cfg.model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text,
                  speechMetadata: {
                    style: voiceStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: cfg.voiceName },
              },
            },
          },
        }),
        new Promise<null>((r) => setTimeout(() => r(null), 10000)),
      ]);
      const base64Audio = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const wavBuf = Buffer.from(base64Audio, 'base64');
        if (wavBuf.length > 500) {
          return { buffer: wavBuf, model: cfg.model, voice: cfg.voiceName };
        }
      }
    } catch {
      // try next Gemini TTS configuration
    }
  }
  return null;
}

async function synthesizeWithTikTokFemale(text: string): Promise<Buffer | null> {
  try {
    const res = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: text.slice(0, 280),
        voice: 'en_us_001',
      }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const json: any = await res.json().catch(() => null);
    if (json?.success && typeof json?.data === 'string') {
      const buf = Buffer.from(json.data, 'base64');
      if (buf.length > 400) return buf;
    }
  } catch {
    // ignore
  }
  return null;
}

async function convertAudioBufferToWhatsAppPtt(
  inputBuf: Buffer,
  inputExt: 'mp3' | 'wav'
): Promise<{ buffer: Buffer; mimetype: string; ptt: boolean }> {
  const tmpId = `xik_tts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const inFile = path.join(os.tmpdir(), `${tmpId}_in.${inputExt}`);
  const outFile = path.join(os.tmpdir(), `${tmpId}_out.ogg`);

  try {
    await fs.promises.writeFile(inFile, inputBuf);
    // Use high-clarity studio audio profile (-application audio, 96kbps) with subtle vocal warmth instead of narrow voip compression
    const audioFilter =
      'highpass=f=70,equalizer=f=210:width_type=o:width=1.4:g=2.2,equalizer=f=3200:width_type=o:width=1.4:g=1.4,loudnorm=I=-15:TP=-1.2:LRA=6,alimiter=limit=0.95';
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      inFile,
      '-vn',
      '-af',
      audioFilter,
      '-c:a',
      'libopus',
      '-b:a',
      '96k',
      '-vbr',
      'on',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-application',
      'audio',
      outFile,
    ]);
    if (fs.existsSync(outFile)) {
      const converted = await fs.promises.readFile(outFile);
      if (converted.length > 200) {
        return {
          buffer: converted,
          mimetype: 'audio/ogg; codecs=opus',
          ptt: true,
        };
      }
    }
  } catch {
    // Fallback cleanly to native format
  } finally {
    fs.promises.unlink(inFile).catch(() => {});
    fs.promises.unlink(outFile).catch(() => {});
  }

  return {
    buffer: inputBuf,
    mimetype: inputExt === 'wav' ? 'audio/wav' : 'audio/mpeg',
    ptt: false,
  };
}

export async function synthesizeNaturalFemaleSpeech(
  rawInput: string
): Promise<TtsSynthesisResult | null> {
  // Optional language override: `.tts en <text>`, `.tts ur <text>`, `.tts hindi <text>`, `.tts ar <text>`
  let forcedLang = '';
  let textToSpeak = rawInput.trim();
  const langMatch = /^(ur|urdu|en|eng|english|hindi|ar|arabic|tr|es|fr)\s+([\s\S]+)$/i.exec(
    textToSpeak
  );
  if (langMatch) {
    forcedLang = langMatch[1].toLowerCase();
    textToSpeak = langMatch[2].trim();
  }

  // Strip decorative borders, bot headers, footers, and emojis so voice reads clean speech
  let cleanText = textToSpeak
    .replace(/^[─━═\-_\[\]\(\)\{\}\s|•❖*#]+/gm, '')
    .replace(/[─━═\-_\[\]\(\)\{\}\s|•❖*#]+$/gm, '')
    .replace(/SUFYAN-X-IK(\s+MD)?/gi, '')
    .replace(/X-IK\s+AI(\s+OFFICIAL)?/gi, '')
    .replace(/[─━═|•❖*#~_`]/g, ' ')
    .replace(
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F018}-\u{1F270}\u{2388}\u{200D}\u{FE0F}]/gu,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) cleanText = textToSpeak.slice(0, 450);
  if (!cleanText) return null;
  const boundedText = cleanText.slice(0, 550);

  const hasUrduScript = /[\u0600-\u06FF]/.test(boundedText);
  const hasHindiScript = /[\u0900-\u097F]/.test(boundedText);
  const normalizedCheck = normalizeRomanUrduForTranslit(boundedText);
  const romanUrduMatches = normalizedCheck.match(new RegExp(ROMAN_URDU_WORDS_RE.source, 'gi')) || [];
  const isRomanUrdu =
    forcedLang === 'ur' ||
    forcedLang === 'urdu' ||
    (!hasUrduScript &&
      !hasHindiScript &&
      forcedLang !== 'en' &&
      forcedLang !== 'eng' &&
      forcedLang !== 'english' &&
      romanUrduMatches.length >= 1);

  const isUrduTarget = Boolean(hasUrduScript || isRomanUrdu);

  let speechText = boundedText;
  let xmlLang = 'en-US';
  let primaryVoice = 'en-US-EmmaMultilingualNeural';
  let secondaryVoice = 'en-US-AvaMultilingualNeural';
  let fallbackTranslateLang = 'en';

  if (forcedLang === 'ar' || forcedLang === 'arabic') {
    xmlLang = 'ar-SA';
    primaryVoice = 'ar-SA-ZariyahNeural';
    secondaryVoice = 'ar-EG-SalmaNeural';
    fallbackTranslateLang = 'ar';
  } else if (forcedLang === 'hi' || forcedLang === 'hindi' || hasHindiScript) {
    xmlLang = 'hi-IN';
    primaryVoice = 'hi-IN-SwaraNeural';
    secondaryVoice = 'en-IN-NeerjaNeural';
    fallbackTranslateLang = 'hi';
  } else if (forcedLang === 'tr') {
    xmlLang = 'tr-TR';
    primaryVoice = 'tr-TR-EmelNeural';
    secondaryVoice = 'en-US-EmmaMultilingualNeural';
    fallbackTranslateLang = 'tr';
  } else if (forcedLang === 'es') {
    xmlLang = 'es-ES';
    primaryVoice = 'es-ES-ElviraNeural';
    secondaryVoice = 'en-US-EmmaMultilingualNeural';
    fallbackTranslateLang = 'es';
  } else if (forcedLang === 'fr') {
    xmlLang = 'fr-FR';
    primaryVoice = 'fr-FR-DeniseNeural';
    secondaryVoice = 'en-US-EmmaMultilingualNeural';
    fallbackTranslateLang = 'fr';
  } else if (isUrduTarget) {
    // ur-IN-GulNeural has a naturally sweeter, younger, conversational female timbre than ur-PK-UzmaNeural
    xmlLang = 'ur-IN';
    primaryVoice = 'ur-IN-GulNeural';
    secondaryVoice = 'ur-PK-UzmaNeural';
    fallbackTranslateLang = 'ur';
    if (!hasUrduScript) {
      speechText = await transliterateRomanUrduToUrdu(boundedText);
    }
  }

  // Tier 1: Gemini 3.8 Flash TTS Voice Design (Zephyr/Kore - Studio Real Human Female) when GEMINI_API_KEY is available
  const geminiResult = await synthesizeWithGeminiTts(speechText, isUrduTarget);
  if (geminiResult) {
    const encoded = await convertAudioBufferToWhatsAppPtt(geminiResult.buffer, 'wav');
    return {
      ...encoded,
      engine: geminiResult.model,
      voice: geminiResult.voice,
    };
  }

  // Tier 2: Microsoft Neural Female Voices (GulNeural / UzmaNeural / EmmaMultilingual / Swara) with ZERO pitch distortion
  let neuralMp3 = await synthesizeWithBingNeural(speechText, xmlLang, primaryVoice, true);
  if (!neuralMp3) {
    neuralMp3 = await synthesizeWithBingNeural(speechText, xmlLang, primaryVoice, false);
  }
  let usedVoice = primaryVoice;

  if (!neuralMp3 && secondaryVoice !== primaryVoice) {
    const secLang = secondaryVoice.split('-').slice(0, 2).join('-');
    neuralMp3 = await synthesizeWithBingNeural(speechText, secLang, secondaryVoice, true);
    if (!neuralMp3) {
      neuralMp3 = await synthesizeWithBingNeural(speechText, secLang, secondaryVoice, false);
    }
    usedVoice = secondaryVoice;
  }

  if (neuralMp3) {
    const encoded = await convertAudioBufferToWhatsAppPtt(neuralMp3, 'mp3');
    return {
      ...encoded,
      engine: 'neural-female',
      voice: usedVoice,
    };
  }

  // Tier 3: TikTok Natural Female Voice for Latin text
  if (!hasUrduScript && !hasHindiScript && !isUrduTarget) {
    const ttMp3 = await synthesizeWithTikTokFemale(boundedText);
    if (ttMp3) {
      const encoded = await convertAudioBufferToWhatsAppPtt(ttMp3, 'mp3');
      return {
        ...encoded,
        engine: 'tiktok-female',
        voice: 'en_us_001',
      };
    }
  }

  // Tier 4: Last-resort fallback (Google Translate TTS 24kHz)
  try {
    const ttsUrl = `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${fallbackTranslateLang}&q=${encodeURIComponent(
      speechText.slice(0, 220)
    )}`;
    const ttsRes = await fetch(ttsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(7000),
    });
    if (ttsRes.ok) {
      const ttsBuf = Buffer.from(await ttsRes.arrayBuffer());
      if (ttsBuf.length > 300) {
        const encoded = await convertAudioBufferToWhatsAppPtt(ttsBuf, 'mp3');
        return {
          ...encoded,
          engine: 'translate-fallback',
          voice: fallbackTranslateLang,
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}
