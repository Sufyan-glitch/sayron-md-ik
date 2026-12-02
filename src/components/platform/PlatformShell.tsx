import React, { useState, useEffect } from 'react';
import {
  Home,
  Rocket,
  Bot,
  Sliders,
  Brain,
  GitBranch,
  Package,
  FlaskConical,
  BookOpen,
  Archive,
  BarChart3,
  Users,
  ShieldCheck,
  LifeBuoy,
  UserCircle2,
  Crown,
  X,
  Disc3,
  Shield,
  Volume2,
  VolumeX,
  MoreHorizontal,
  Music,
  Settings,
  Info,
  Zap,
  CheckCircle2,
  Server,
} from 'lucide-react';
import type { NavSectionId, PlatformUserPublic } from '../../types.ts';

export interface NavItemDef {
  id: NavSectionId;
  label: string;
  group: 'Core' | 'Intelligence' | 'Operations' | 'Community & Account';
  icon: React.ComponentType<{ className?: string }>;
}

export const PLATFORM_NAV_ITEMS: NavItemDef[] = [
  { id: 'home', label: 'Home', group: 'Core', icon: Home },
  { id: 'deploy', label: 'Deploy Bot', group: 'Core', icon: Rocket },
  { id: 'my_bots', label: 'My Bots', group: 'Core', icon: Bot },
  { id: 'bot_settings', label: 'Bot Settings', group: 'Core', icon: Sliders },

  { id: 'ai_brain', label: 'AI Bot Brain', group: 'Intelligence', icon: Brain },
  { id: 'automation', label: 'Automation Studio', group: 'Intelligence', icon: GitBranch },
  { id: 'plugins', label: 'Plugin Marketplace', group: 'Intelligence', icon: Package },
  { id: 'bot_lab', label: 'Bot Lab', group: 'Intelligence', icon: FlaskConical },
  { id: 'knowledge_base', label: 'Knowledge Base', group: 'Intelligence', icon: BookOpen },

  { id: 'backup_restore', label: 'Backup & Restore', group: 'Operations', icon: Archive },
  { id: 'analytics', label: 'Analytics', group: 'Operations', icon: BarChart3 },
  { id: 'security', label: 'Security Center', group: 'Operations', icon: ShieldCheck },

  { id: 'community', label: 'Community', group: 'Community & Account', icon: Users },
  { id: 'support', label: 'Support Center', group: 'Community & Account', icon: LifeBuoy },
  { id: 'profile', label: 'User Profile', group: 'Community & Account', icon: UserCircle2 },
  { id: 'membership', label: 'Premium Membership', group: 'Community & Account', icon: Crown },
];

export const NeonCrownLogo: React.FC<{ className?: string; animated?: boolean }> = ({
  className = 'w-10 h-7',
  animated = true,
}) => (
  <svg
    viewBox="0 0 88 58"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} ${animated ? 'animate-crown-aura' : ''}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="crownMetal" x1="8" y1="6" x2="80" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="45%" stopColor="#d1d5db" />
        <stop offset="100%" stopColor="#ef1d34" />
      </linearGradient>
      <linearGradient id="crownFill" x1="44" y1="8" x2="44" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="rgba(239, 29, 52, 0.35)" />
        <stop offset="100%" stopColor="rgba(120, 6, 22, 0.65)" />
      </linearGradient>
    </defs>
    <path
      d="M12 42L6 15L26 29L44 7L62 29L82 15L76 42H12Z"
      stroke="url(#crownMetal)"
      strokeWidth="3.2"
      strokeLinejoin="round"
      fill="url(#crownFill)"
    />
    <path d="M14 50H74" stroke="#ef1d34" strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="44" cy="6.5" r="3.2" fill="#ffffff" />
    <circle cx="44" cy="28" r="3.4" fill="#ef1d34" />
    <circle cx="6" cy="14" r="2.8" fill="#ff5874" />
    <circle cx="82" cy="14" r="2.8" fill="#ff5874" />
  </svg>
);

const EMBER_PARTICLES = [
  { left: '6%', delay: '0s', duration: '13s', size: 3 },
  { left: '14%', delay: '-4s', duration: '16s', size: 2 },
  { left: '22%', delay: '-8s', duration: '14s', size: 3 },
  { left: '31%', delay: '-2s', duration: '18s', size: 2 },
  { left: '41%', delay: '-11s', duration: '15s', size: 3 },
  { left: '52%', delay: '-5s', duration: '17s', size: 2 },
  { left: '63%', delay: '-9s', duration: '13.5s', size: 3 },
  { left: '72%', delay: '-1s', duration: '19s', size: 2 },
  { left: '81%', delay: '-7s', duration: '14.5s', size: 3 },
  { left: '90%', delay: '-3s', duration: '16.5s', size: 2 },
  { left: '27%', delay: '-6s', duration: '20s', size: 2.5 },
  { left: '68%', delay: '-12s', duration: '15.5s', size: 2.5 },
];

interface PlatformShellProps {
  activeSection: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
  user: PlatformUserPublic | null;
  connectedBotsCount: number;
  ownedBotsCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  musicPlaying: boolean;
  onOpenMusic: () => void;
  onOpenAdmin: () => void;
  children: React.ReactNode;
}

export const PlatformShell: React.FC<PlatformShellProps> = ({
  activeSection,
  onNavigate,
  user,
  connectedBotsCount,
  ownedBotsCount,
  soundEnabled,
  onToggleSound,
  musicPlaying,
  onOpenMusic,
  onOpenAdmin,
  children,
}) => {
  const theme = 'dark' as const;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!mq.matches) return;

    let rafId = 0;
    const handleMove = (e: PointerEvent) => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        setParallax({ x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3)) });
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const groups: Array<NavItemDef['group']> = [
    'Core',
    'Intelligence',
    'Operations',
    'Community & Account',
  ];

  const handleNav = (id: NavSectionId) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f6f2f5] dark:bg-[#040104] text-[#160912] dark:text-[#f8f5fa] selection:bg-[#ef1d34]/35 selection:text-white relative flex flex-col overflow-x-hidden transition-colors duration-300">
      {/* =====================================================================
          FULL-SHARP LIVE ANIMATED BACKGROUND ARTWORK (NO BLUR)
         ===================================================================== */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040104]">
        {/* Layer 1: Razor-Sharp High-Contrast Artwork with Live Breathing Pan & Pointer Parallax */}
        <div
          className="absolute -inset-4 transition-transform duration-300 ease-out will-change-transform"
          style={{
            transform: `translate3d(${parallax.x * -12}px, ${parallax.y * -10}px, 0)`,
          }}
        >
          <img
            src="/assets/aistudio/9e23d055a4da44361a52852b689f8f83_2687c554.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className={`animate-bg-live w-full h-full object-cover object-top sm:object-[center_18%] select-none transition-opacity duration-300 ${
              theme === 'dark'
                ? 'opacity-95 contrast-[1.08] saturate-[1.16]'
                : 'opacity-28 contrast-[1.04]'
            }`}
          />
        </div>

        {/* Layer 2: Light Crimson Edge Vignette (Keeps Artwork Ultra Sharp in Center, Readable on Edges) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              theme === 'dark'
                ? 'radial-gradient(circle at 55% 28%, rgba(239, 29, 52, 0.06) 0%, rgba(5, 1, 5, 0.24) 55%, rgba(3, 1, 4, 0.62) 100%)'
                : 'linear-gradient(180deg, rgba(246, 242, 245, 0.72) 0%, rgba(246, 242, 245, 0.84) 100%)',
          }}
        />

        {/* Layer 3: Live Blood Moon Radiance Pulse (Screen Blend — Zero Blur on Photo) */}
        <div
          className="animate-moon-pulse absolute -top-16 right-[6%] w-[360px] h-[360px] rounded-full mix-blend-screen"
          style={{
            background:
              theme === 'dark'
                ? 'radial-gradient(circle, rgba(255, 45, 75, 0.34) 0%, rgba(239, 29, 52, 0.12) 48%, transparent 74%)'
                : 'transparent',
          }}
        />

        {/* Layer 4: Live Vertical Katana Energy Glint */}
        <div
          className="animate-katana-glint absolute top-0 left-[36%] w-[2px] h-56 bg-gradient-to-b from-transparent via-[#ff5874] to-transparent shadow-[0_0_16px_#ef1d34]"
        />

        {/* Layer 5: Diagonal Traveling Neon Energy Streaks (Opposing Directions) */}
        <div
          className="animate-diag-fwd absolute top-0 left-0 w-44 h-[1.5px] bg-gradient-to-r from-transparent via-[#ef1d34] to-transparent shadow-[0_0_10px_#ef1d34]"
          style={{ animationDelay: '-1s' }}
        />
        <div
          className="animate-diag-fwd absolute top-0 left-0 w-60 h-[1px] bg-gradient-to-r from-transparent via-[#ff5874] to-transparent"
          style={{ animationDelay: '-6s', animationDuration: '13s' }}
        />
        <div
          className="animate-diag-rev absolute top-0 left-0 w-48 h-[1.5px] bg-gradient-to-r from-transparent via-[#ef1d34] to-transparent shadow-[0_0_10px_#ef1d34]"
          style={{ animationDelay: '-3s' }}
        />

        {/* Layer 6: Thin Horizontal & Vertical Energy Scan Beams */}
        <div
          className="animate-beam-h absolute top-[22%] left-0 w-52 h-[1px] bg-gradient-to-r from-transparent via-[#ef1d34]/85 to-transparent"
          style={{ animationDelay: '-2s' }}
        />
        <div
          className="animate-beam-h absolute top-[68%] left-0 w-64 h-[1px] bg-gradient-to-r from-transparent via-[#ff4d6d]/75 to-transparent"
          style={{ animationDelay: '-5.5s', animationDuration: '9.5s' }}
        />
        <div
          className="animate-beam-v absolute top-0 left-[18%] w-[1px] h-40 bg-gradient-to-b from-transparent via-[#ef1d34]/70 to-transparent"
          style={{ animationDelay: '-3s' }}
        />
        <div
          className="animate-beam-v absolute top-0 right-[16%] w-[1px] h-44 bg-gradient-to-b from-transparent via-[#ef1d34]/70 to-transparent"
          style={{ animationDelay: '-7s', animationDuration: '11s' }}
        />

        {/* Layer 7: Slow Rising Crimson Katana Sparks & Embers */}
        {EMBER_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="animate-ember absolute bottom-0 rounded-full bg-[#ff4769] shadow-[0_0_10px_#ef1d34]"
            style={{
              left: p.left,
              width: `${p.size + 1}px`,
              height: `${p.size + 1}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* =====================================================================
          PREMIUM MOBILE-FIRST CYBER HEADER WITH ANIMATED NEON BORDER
         ===================================================================== */}
      <header className="sticky top-0 z-40 border-b border-[#ef1d34]/55 bg-[#fff9fb]/88 dark:bg-[#070206]/75 shadow-[0_4px_24px_rgba(239,29,52,0.18)]">
        {/* Animated traveling neon underline around header */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden">
          <div className="animate-progress-energy w-1/3 h-full bg-gradient-to-r from-transparent via-[#ff4d6d] to-transparent shadow-[0_0_12px_#ef1d34]" />
        </div>

        <div className="h-[60px] max-w-[1520px] mx-auto px-3 sm:px-5 flex items-center justify-between gap-2">
          {/* Brand Logo + Subtitle */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left min-w-0 shrink-0 group"
          >
            <div className="w-10 h-10 clip-cyber-tile border border-[#ef1d34]/60 bg-gradient-to-b from-[#250711] to-[#0a0206] flex items-center justify-center shadow-[0_0_14px_rgba(239,29,52,0.3)] group-hover:scale-105 transition-transform shrink-0">
              <NeonCrownLogo className="w-7 h-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1 whitespace-nowrap">
                <span className="font-['Orbitron'] italic font-black text-sm sm:text-base tracking-wider text-metallic-silver">
                  SAYRON
                </span>
                <span className="font-['Orbitron'] italic font-black text-sm sm:text-base tracking-wider text-crimson-neon">
                  MD
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#5c4654] dark:text-[#d0c3d8] flex items-center gap-1 whitespace-nowrap">
                <span>WhatsApp Pairing Tool</span>
                <Zap className="w-3 h-3 text-[#ef1d34] fill-[#ef1d34]" />
              </p>
            </div>
          </button>

          {/* Header Cyber Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop live indicator */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-[#ef1d34]/35 bg-[#fff2f4] dark:bg-[#12040a] text-xs font-mono text-[#3a1624] dark:text-[#e2d4ea] mr-1 tabular-nums">
              <span
                className={`w-2 h-2 rounded-full ${
                  connectedBotsCount > 0
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : 'bg-[#ef1d34] shadow-[0_0_6px_#ef1d34]'
                }`}
              />
              <span>{connectedBotsCount} Live</span>
            </div>

            {/* Menu Button (...) opening full platform navigation */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open platform menu"
              title="Platform Menu"
              className="w-10 h-10 clip-cyber-tile border border-[#ef1d34]/55 bg-[#fff0f3] dark:bg-[#14050c] hover:bg-[#ef1d34]/20 text-[#2b0d17] dark:text-white flex items-center justify-center shadow-[0_0_12px_rgba(239,29,52,0.18)] active:scale-95 transition"
            >
              <MoreHorizontal className="w-5 h-5 text-[#ef1d34]" />
            </button>

            {/* Songs / Music Player Button (Replaced Theme Toggle) */}
            <button
              type="button"
              onClick={onOpenMusic}
              aria-label="Open songs player"
              title="Play Songs / Audio Deck"
              className={`w-10 h-10 clip-cyber-tile border flex items-center justify-center shadow-[0_0_12px_rgba(239,29,52,0.18)] active:scale-95 transition ${
                musicPlaying
                  ? 'border-[#ec4899] bg-[#ec4899]/25 text-[#ff8cc6] shadow-[0_0_18px_rgba(236,72,153,0.45)]'
                  : 'border-[#ef1d34]/55 bg-[#14050c] hover:bg-[#ef1d34]/20 text-white'
              }`}
            >
              {musicPlaying ? (
                <Disc3 className="w-4 h-4 text-[#ff8cc6] animate-spin" />
              ) : (
                <Music className="w-4 h-4 text-[#ef1d34]" />
              )}
            </button>

            {/* Information Button */}
            <button
              type="button"
              onClick={() => setInfoModalOpen(true)}
              aria-label="Platform information"
              title="Platform Information"
              className="w-10 h-10 clip-cyber-tile border border-[#ef1d34]/55 bg-[#fff0f3] dark:bg-[#14050c] hover:bg-[#ef1d34]/20 text-[#2b0d17] dark:text-white flex items-center justify-center shadow-[0_0_12px_rgba(239,29,52,0.18)] active:scale-95 transition"
            >
              <Info className="w-4 h-4 text-[#ef1d34]" />
            </button>

            {/* Bot Settings Button */}
            <button
              type="button"
              onClick={() => handleNav('bot_settings')}
              aria-label="Bot settings"
              title="Bot Settings"
              className={`w-10 h-10 clip-cyber-tile border flex items-center justify-center shadow-[0_0_12px_rgba(239,29,52,0.18)] active:scale-95 transition ${
                activeSection === 'bot_settings'
                  ? 'border-[#ef1d34] bg-[#ef1d34] text-white'
                  : 'border-[#ef1d34]/55 bg-[#fff0f3] dark:bg-[#14050c] hover:bg-[#ef1d34]/20 text-[#2b0d17] dark:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:flex h-10 px-3 clip-cyber-tile border border-[#ef1d34]/55 bg-[#fff0f3] dark:bg-[#16050c] hover:bg-[#ef1d34]/20 text-xs font-bold text-[#2b0d17] dark:text-white items-center gap-1.5 whitespace-nowrap transition"
            >
              <Shield className="w-3.5 h-3.5 text-[#ef1d34]" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* =====================================================================
          MAIN WORKSPACE LAYOUT: DESKTOP 16-ITEM SIDEBAR + CENTRAL CANVAS
         ===================================================================== */}
      <div className="relative z-10 flex-1 max-w-[1520px] w-full mx-auto flex gap-5 p-3 sm:p-4 lg:p-6">
        {/* Desktop Full Platform Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 flex-col cyber-panel clip-cyber-card overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ef1d34]/30 flex items-center justify-between text-xs text-[#5c4654] dark:text-[#cfc4d8] tabular-nums">
            <span className="font-['Orbitron'] font-bold tracking-wide text-[#160912] dark:text-white">
              Platform Menu
            </span>
            <span className="font-mono text-[#ef1d34] font-semibold">{ownedBotsCount} bots</span>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
            {groups.map((groupName) => (
              <div key={groupName}>
                <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#ef1d34]">
                  {groupName}
                </p>
                <div className="space-y-0.5">
                  {PLATFORM_NAV_ITEMS.filter((i) => i.group === groupName).map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`w-full px-3 py-2 rounded-lg text-left text-[13px] font-medium flex items-center justify-between gap-2 transition ${
                          active
                            ? 'bg-gradient-to-r from-[#ef1d34] to-[#870922] text-white shadow-[0_0_16px_rgba(239,29,52,0.4)]'
                            : 'text-[#3d2534] dark:text-[#d4c8de] hover:text-[#160912] dark:hover:text-white hover:bg-[#ef1d34]/12'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#ef1d34]'}`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.id === 'my_bots' && ownedBotsCount > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                              active
                                ? 'bg-black/35 text-white'
                                : 'bg-[#ef1d34]/15 text-[#ef1d34] dark:bg-black/50 dark:text-white'
                            }`}
                          >
                            {ownedBotsCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {user && (
            <div className="p-3 border-t border-[#ef1d34]/25 text-xs flex items-center justify-between">
              <span className="font-semibold truncate">{user.name}</span>
              <span className="capitalize text-[#ef1d34] font-semibold">{user.plan}</span>
            </div>
          )}
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 min-w-0 flex flex-col justify-between gap-6">
          <div className="flex-1">{children}</div>

          {/* =================================================================
              CYBERPUNK FOOTER WITH ANIMATED NEON DIVIDER & CROWN
             ================================================================= */}
          <footer className="mt-2 pt-2">
            {/* Neon Animated Divider */}
            <div className="relative h-[1.5px] bg-[#ef1d34]/35 overflow-hidden mb-3">
              <div className="animate-progress-energy w-1/3 h-full bg-gradient-to-r from-transparent via-[#ff5874] to-transparent shadow-[0_0_10px_#ef1d34]" />
            </div>

            <div className="cyber-panel clip-cyber-tile px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 text-xs">
              {/* Left Diagonal Cyber Slashes */}
              <div className="hidden sm:flex items-center gap-1 select-none" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-3.5 bg-[#ef1d34] -skew-x-12 opacity-80"
                    style={{ opacity: 0.45 + i * 0.15 }}
                  />
                ))}
              </div>

              {/* Center Brand & Tagline */}
              <div className="flex-1 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-center">
                <NeonCrownLogo className="w-6 h-4 shrink-0" />
                <span className="font-['Orbitron'] font-extrabold tracking-wider text-[#160912] dark:text-white">
                  SAYRON <span className="text-[#ef1d34]">MD</span>
                </span>
                <span className="text-[#ef1d34]" aria-hidden="true">
                  •
                </span>
                <span className="text-[#5c4654] dark:text-[#d4c8de] font-medium">
                  Stay Connected
                </span>
                <span className="text-[#ef1d34]" aria-hidden="true">
                  •
                </span>
                <span className="text-[#5c4654] dark:text-[#d4c8de] font-medium inline-flex items-center gap-1">
                  <span>Stay Powerful</span>
                  <Zap className="w-3.5 h-3.5 text-[#ef1d34] fill-[#ef1d34]" />
                </span>
              </div>

              {/* Right Diagonal Cyber Slashes */}
              <div className="hidden sm:flex items-center gap-1 select-none" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-3.5 bg-[#ef1d34] skew-x-12 opacity-80"
                    style={{ opacity: 0.9 - i * 0.15 }}
                  />
                ))}
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* =====================================================================
          SLIDE-OUT FULL PLATFORM MENU DRAWER (ALL 16 SECTIONS + CONTROLS)
         ===================================================================== */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex justify-start"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs h-full bg-[#fffbfe] dark:bg-[#080207] border-r border-[#ef1d34]/55 flex flex-col shadow-[0_0_40px_rgba(239,29,52,0.35)]"
          >
            <div className="h-14 px-4 border-b border-[#ef1d34]/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <NeonCrownLogo className="w-7 h-5" />
                <span className="font-['Orbitron'] text-sm font-bold text-[#160912] dark:text-white">
                  SAYRON <span className="text-[#ef1d34]">MENU</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 rounded-lg bg-[#ef1d34]/10 dark:bg-white/[0.06] flex items-center justify-center text-[#160912] dark:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              {groups.map((groupName) => (
                <div key={groupName}>
                  <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#ef1d34]">
                    {groupName}
                  </p>
                  <div className="space-y-1">
                    {PLATFORM_NAV_ITEMS.filter((i) => i.group === groupName).map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNav(item.id)}
                          className={`w-full min-h-[44px] px-3 rounded-lg text-left text-sm font-medium flex items-center justify-between gap-2 transition ${
                            active
                              ? 'bg-gradient-to-r from-[#ef1d34] to-[#7a0924] text-white'
                              : 'text-[#321b29] dark:text-[#d4c8de] hover:bg-[#ef1d34]/15'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon
                              className={`w-4 h-4 ${active ? 'text-white' : 'text-[#ef1d34]'}`}
                            />
                            <span>{item.label}</span>
                          </span>
                          {item.id === 'my_bots' && ownedBotsCount > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                                active
                                  ? 'bg-black/40 text-white'
                                  : 'bg-[#ef1d34]/15 text-[#ef1d34] dark:bg-black/50 dark:text-white'
                              }`}
                            >
                              {ownedBotsCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="pt-2 border-t border-[#ef1d34]/25 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenMusic();
                    }}
                    className="min-h-[44px] px-3 rounded-lg border border-[#ef1d34]/40 bg-[#ef1d34]/10 text-[#160912] dark:text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Disc3 className={`w-4 h-4 text-[#ef1d34] ${musicPlaying ? 'animate-spin' : ''}`} />
                    <span>Audio Deck</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSound}
                    className="min-h-[44px] px-3 rounded-lg border border-[#ef1d34]/40 bg-[#ef1d34]/10 text-[#160912] dark:text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#ef1d34]" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#ef1d34]" />
                    )}
                    <span>{soundEnabled ? 'SFX On' : 'SFX Off'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenAdmin();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-lg border border-[#ef1d34]/50 bg-[#ef1d34]/15 text-[#160912] dark:text-white text-sm font-semibold flex items-center gap-3"
                >
                  <Shield className="w-4 h-4 text-[#ef1d34]" />
                  <span>Admin Control Panel</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          PLATFORM INFORMATION & PAIRING GUIDE MODAL
         ===================================================================== */}
      {infoModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-4 flex items-center justify-center"
          onClick={() => setInfoModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md cyber-panel clip-cyber-card overflow-hidden animate-panel-enter"
          >
            <div className="px-5 py-4 border-b border-[#ef1d34]/35 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <NeonCrownLogo className="w-7 h-5" />
                <div>
                  <h2 className="font-['Orbitron'] text-sm font-extrabold text-[#160912] dark:text-white">
                    SAYRON <span className="text-[#ef1d34]">MD</span> INFO
                  </h2>
                  <p className="text-[11px] text-[#5c4654] dark:text-[#b5abc0]">
                    Developed by SUFYAN-X-IK
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInfoModalOpen(false)}
                aria-label="Close information"
                className="w-9 h-9 rounded-lg bg-[#ef1d34]/10 dark:bg-white/[0.07] flex items-center justify-center text-[#160912] dark:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="rounded-xl border border-[#ef1d34]/35 bg-[#fff5f7] dark:bg-[#12040a] p-3.5 space-y-2">
                <p className="font-['Orbitron'] text-xs font-bold text-[#ef1d34] uppercase">
                  How to Link Your WhatsApp
                </p>
                <div className="space-y-1.5 text-[#381d2b] dark:text-[#d4c8de]">
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#ef1d34] shrink-0 mt-0.5" />
                    <span>Choose your preferred cluster server node in Step 01.</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#ef1d34] shrink-0 mt-0.5" />
                    <span>Enter your WhatsApp number with country code (e.g. 923001234567).</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#ef1d34] shrink-0 mt-0.5" />
                    <span>Pick a browser identity or select Desktop for QR linking.</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#ef1d34] shrink-0 mt-0.5" />
                    <span>Enter the 8-digit pairing code in WhatsApp → Linked Devices.</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#ef1d34]/30 bg-[#fff5f7] dark:bg-[#12040a] tabular-nums">
                <span className="flex items-center gap-2 font-medium text-[#381d2b] dark:text-[#d4c8de]">
                  <Server className="w-4 h-4 text-[#ef1d34]" />
                  <span>Active Cluster Sessions</span>
                </span>
                <span className="font-mono font-bold text-[#160912] dark:text-white">
                  {connectedBotsCount} Online
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setInfoModalOpen(false);
                  handleNav('bot_settings');
                }}
                className="w-full h-11 clip-cyber-btn sayron-btn-primary text-white font-['Orbitron'] text-xs font-bold tracking-wider uppercase"
              >
                Open Bot Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
