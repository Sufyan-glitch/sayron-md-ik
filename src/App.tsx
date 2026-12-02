import React, { useState, useEffect, useCallback } from 'react';
import {
  NavSectionId,
  WhatsAppConnectionState,
  SessionSummary,
  ServerNodeSummary,
  PlatformSlotLimits,
  PlatformUserPublic,
} from './types.ts';
import { AdminLogin } from './components/AdminLogin.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { CyberMusicPlayer } from './components/CyberMusicPlayer.tsx';
import { PlatformShell } from './components/platform/PlatformShell.tsx';
import { HomeSection } from './components/platform/HomeSection.tsx';
import { DeployBotSection } from './components/platform/DeployBotSection.tsx';
import { MyBotsSection } from './components/platform/MyBotsSection.tsx';
import {
  BotSettingsSection,
  KnowledgeBaseSection,
} from './components/platform/SettingsAndKnowledgeSections.tsx';
import {
  AiBotBrainSection,
  BotLabSection,
} from './components/platform/AiAndLabSections.tsx';
import {
  AutomationStudioSection,
  PluginMarketplaceSection,
} from './components/platform/AutomationAndPluginsSections.tsx';
import {
  SecurityCenterSection,
  BackupRestoreSection,
  AnalyticsSection,
} from './components/platform/SecurityBackupAnalyticsSections.tsx';
import {
  CommunitySection,
  SupportCenterSection,
  UserProfileSection,
  MembershipSection,
} from './components/platform/CommunitySupportProfileMembershipSections.tsx';
import {
  getOrCreateClientId,
  getOrCreateOwnerToken,
  platformApi,
} from './components/platform/shared.ts';

function playCyberTone(type: 'click' | 'success' | 'beep' | 'toggle', soundEnabled: boolean) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    if (type === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.05);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(780, now + 0.08);
      osc.frequency.setValueAtTime(1040, now + 0.16);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(840, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  } catch {
    // ignore browser audio restriction
  }
}

export function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname.startsWith('/sufyan-control') ||
      window.location.hash.includes('admin')
    );
  });
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('xik_admin_token');
    } catch {
      return null;
    }
  });
  const [adminChecking, setAdminChecking] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSectionId>('home');
  const [selectedBotId, setSelectedBotId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [musicOpen, setMusicOpen] = useState<boolean>(false);
  const [musicPlaying, setMusicPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.add('dark');
    }
    try {
      localStorage.removeItem('sayron_theme');
    } catch {
      // ignore
    }
  }, []);

  const [currentUser, setCurrentUser] = useState<PlatformUserPublic | null>(null);
  const [whatsapp, setWhatsapp] = useState<WhatsAppConnectionState>({
    status: 'disconnected',
    qrDataUrl: null,
    pairingCode: null,
    connectedPhone: null,
    connectedName: null,
    lastUpdated: new Date().toISOString(),
    autoReconnect: true,
    errorMessage: null,
  });
  const [activeBotsCount, setActiveBotsCount] = useState<number>(0);
  const [totalUsersCount, setTotalUsersCount] = useState<number>(0);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [servers, setServers] = useState<ServerNodeSummary[]>([]);
  const [slotLimits, setSlotLimits] = useState<PlatformSlotLimits | undefined>(undefined);
  const [channelInviteCode, setChannelInviteCode] = useState<string | undefined>(undefined);

  const fetchState = useCallback(async () => {
    try {
      const clientId = getOrCreateClientId();
      const ownerToken = getOrCreateOwnerToken();
      const res = await fetch(
        `/api/state?clientId=${encodeURIComponent(clientId)}&ownerToken=${encodeURIComponent(
          ownerToken
        )}`
      );
      if (!res.ok) return;
      const d = await res.json();
      if (d.whatsapp) setWhatsapp(d.whatsapp);
      if (typeof d.activeBotsCount === 'number') setActiveBotsCount(d.activeBotsCount);
      if (typeof d.totalUsersCount === 'number') setTotalUsersCount(d.totalUsersCount);
      if (Array.isArray(d.sessions)) setSessions(d.sessions);
      if (Array.isArray(d.servers)) setServers(d.servers);
      if (d.slotLimits) setSlotLimits(d.slotLimits);
      if (d.channelInviteCode) setChannelInviteCode(d.channelInviteCode);
    } catch {
      // ignore transient poll failures
    }
  }, []);

  useEffect(() => {
    void fetchState();
    const interval = setInterval(() => void fetchState(), 3500);
    return () => clearInterval(interval);
  }, [fetchState]);

  useEffect(() => {
    void platformApi('/api/platform/auth/me')
      .then((res) => {
        if (res.ok && res.data?.user) setCurrentUser(res.data.user);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAdminRoute || !adminToken) return;
    setAdminChecking(true);
    fetch('/api/admin/verify', {
      headers: { 'x-admin-token': adminToken },
    })
      .then((res) => {
        if (!res.ok) {
          setAdminToken(null);
          try {
            localStorage.removeItem('xik_admin_token');
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {})
      .finally(() => setAdminChecking(false));
  }, [isAdminRoute, adminToken]);

  const handleOpenAdmin = () => {
    playCyberTone('click', soundEnabled);
    setIsAdminRoute(true);
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/sufyan-control')) {
      window.history.pushState({}, '', '/sufyan-control');
    }
  };

  const handleExitAdmin = () => {
    setIsAdminRoute(false);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    try {
      localStorage.removeItem('xik_admin_token');
    } catch {
      // ignore
    }
    handleExitAdmin();
  };

  if (isAdminRoute) {
    if (adminChecking) {
      return (
        <div className="min-h-screen bg-[#050307] flex items-center justify-center text-xs font-mono text-[#ec4899]">
          Verifying administrator clearance...
        </div>
      );
    }
    if (!adminToken) {
      return (
        <AdminLogin
          onLoginSuccess={(tok) => {
            setAdminToken(tok);
            try {
              localStorage.setItem('xik_admin_token', tok);
            } catch {
              // ignore
            }
          }}
          onExitToMain={handleExitAdmin}
        />
      );
    }
    return (
      <AdminDashboard
        token={adminToken}
        onLogout={handleAdminLogout}
        onExitToMain={handleExitAdmin}
      />
    );
  }

  return (
    <>
      <PlatformShell
        activeSection={activeSection}
        onNavigate={(sec) => {
          playCyberTone('click', soundEnabled);
          setActiveSection(sec);
        }}
        user={currentUser}
        connectedBotsCount={activeBotsCount}
        ownedBotsCount={sessions.length}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        musicPlaying={musicPlaying}
        onOpenMusic={() => setMusicOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      >
        {activeSection === 'home' && (
          <HomeSection
            activeBotsCount={activeBotsCount}
            totalUsersCount={totalUsersCount}
            sessions={sessions}
            servers={servers}
            slotLimits={slotLimits}
            channelInviteCode={channelInviteCode}
            whatsapp={whatsapp}
            onStateRefresh={() => void fetchState()}
            onNavigate={setActiveSection}
            onSelectBot={setSelectedBotId}
          />
        )}

        {activeSection === 'deploy' && (
          <DeployBotSection
            whatsapp={whatsapp}
            servers={servers}
            onStateRefresh={() => void fetchState()}
            onNavigate={setActiveSection}
            playTone={(t) => playCyberTone(t, soundEnabled)}
          />
        )}

        {activeSection === 'my_bots' && (
          <MyBotsSection
            sessions={sessions}
            servers={servers}
            selectedSessionId={selectedBotId}
            onSelectSession={setSelectedBotId}
            onStateRefresh={() => void fetchState()}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'bot_settings' && (
          <BotSettingsSection
            sessions={sessions}
            selectedSessionId={selectedBotId}
            onSelectSession={setSelectedBotId}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'ai_brain' && <AiBotBrainSection />}

        {activeSection === 'automation' && <AutomationStudioSection />}

        {activeSection === 'plugins' && <PluginMarketplaceSection />}

        {activeSection === 'bot_lab' && <BotLabSection />}

        {activeSection === 'knowledge_base' && <KnowledgeBaseSection />}

        {activeSection === 'backup_restore' && <BackupRestoreSection />}

        {activeSection === 'analytics' && <AnalyticsSection />}

        {activeSection === 'community' && <CommunitySection />}

        {activeSection === 'security' && <SecurityCenterSection />}

        {activeSection === 'support' && <SupportCenterSection user={currentUser} />}

        {activeSection === 'profile' && (
          <UserProfileSection user={currentUser} onUserChange={setCurrentUser} />
        )}

        {activeSection === 'membership' && <MembershipSection user={currentUser} />}
      </PlatformShell>

      <CyberMusicPlayer
        isOpen={musicOpen}
        onClose={() => setMusicOpen(false)}
        onOpen={() => setMusicOpen(true)}
        accentColor="#ef1d34"
        isPlayingGlobal={musicPlaying}
        onPlayingStateChange={setMusicPlaying}
      />
    </>
  );
}

export default App;
