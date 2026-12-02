export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  format: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: '92', name: 'Pakistan', flag: '🇵🇰', format: '345 1234567' },
  { code: '91', name: 'India', flag: '🇮🇳', format: '98765 43210' },
  { code: '1', name: 'USA / Canada', flag: '🇺🇸', format: '202 555 0123' },
  { code: '44', name: 'United Kingdom', flag: '🇬🇧', format: '7911 123456' },
  { code: '971', name: 'United Arab Emirates', flag: '🇦🇪', format: '50 123 4567' },
  { code: '966', name: 'Saudi Arabia', flag: '🇸🇦', format: '50 123 4567' },
  { code: '880', name: 'Bangladesh', flag: '🇧🇩', format: '1712 345678' },
  { code: '62', name: 'Indonesia', flag: '🇮🇩', format: '812 3456 7890' },
  { code: '234', name: 'Nigeria', flag: '🇳🇬', format: '802 123 4567' },
  { code: '90', name: 'Turkey', flag: '🇹🇷', format: '532 123 4567' },
  { code: '20', name: 'Egypt', flag: '🇪🇬', format: '10 1234 5678' },
  { code: '968', name: 'Oman', flag: '🇴🇲', format: '9123 4567' },
  { code: '974', name: 'Qatar', flag: '🇶🇦', format: '3312 3456' },
  { code: '965', name: 'Kuwait', flag: '🇰🇼', format: '9123 4567' },
  { code: '60', name: 'Malaysia', flag: '🇲🇾', format: '12 345 6789' },
  { code: '49', name: 'Germany', flag: '🇩🇪', format: '151 1234567' },
  { code: '33', name: 'France', flag: '🇫🇷', format: '6 12 34 56 78' },
  { code: '55', name: 'Brazil', flag: '🇧🇷', format: '11 91234 5678' },
];

export interface BrowserOption {
  id: 'desktop' | 'safari' | 'chrome_mac' | 'firefox' | 'edge' | 'opera';
  name: string;
  os: string;
}

export const BROWSER_OPTIONS: BrowserOption[] = [
  { id: 'desktop', name: 'Desktop', os: 'Mac • QR' },
  { id: 'safari', name: 'Safari', os: 'Mac OS' },
  { id: 'chrome_mac', name: 'Chrome', os: 'Mac OS' },
  { id: 'firefox', name: 'Firefox', os: 'Ubuntu' },
  { id: 'edge', name: 'Edge', os: 'Windows' },
  { id: 'opera', name: 'Opera', os: 'Windows' },
];

export function getOrCreateOwnerToken(): string {
  try {
    const saved = localStorage.getItem('xik_owner_token');
    if (saved && saved.startsWith('owner_')) return saved;
    const fresh = `owner_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
    localStorage.setItem('xik_owner_token', fresh);
    return fresh;
  } catch {
    return `owner_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
  }
}

export function getOrCreateClientId(): string {
  try {
    const saved = localStorage.getItem('xik_client_id');
    if (saved && saved.startsWith('client_')) return saved;
    const fresh = `client_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
    localStorage.setItem('xik_client_id', fresh);
    return fresh;
  } catch {
    return `client_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
  }
}

export function getStoredUserToken(): string {
  try {
    return localStorage.getItem('sayron_user_token') || '';
  } catch {
    return '';
  }
}

export function setStoredUserToken(token: string) {
  try {
    if (token) localStorage.setItem('sayron_user_token', token);
    else localStorage.removeItem('sayron_user_token');
  } catch {
    // ignore
  }
}

export async function platformApi<T = any>(
  url: string,
  options?: RequestInit
): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const userToken = getStoredUserToken();
  const headers: Record<string, string> = {
    ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
    ...(userToken ? { Authorization: `Bearer ${userToken}`, 'x-user-token': userToken } : {}),
    ...(options?.headers as Record<string, string> | undefined),
  };
  const method = (options?.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({} as any));
      return { ok: res.ok, status: res.status, data };
    } catch (err: any) {
      if (attempt < maxAttempts && err?.name !== 'AbortError') {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      return {
        ok: false,
        status: 0,
        data: { error: 'Unable to reach the server right now. Please try again.' } as T & {
          error?: string;
        },
      };
    }
  }

  return {
    ok: false,
    status: 0,
    data: { error: 'Unable to reach the server right now. Please try again.' } as T & {
      error?: string;
    },
  };
}

export function formatTimeAgo(iso?: string): string {
  if (!iso) return 'Just now';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
