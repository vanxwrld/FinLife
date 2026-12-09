export type Tone = 'blue' | 'mint' | 'amber' | 'violet' | 'red' | 'gray';

export const Palette = {
  bgApp: '#f2f2fa',
  bgAuth: '#fdfdfd',
  white: '#ffffff',
  ink: '#12172b',
  muted: '#626b7c',
  border: '#dedfed',
  borderLight: '#e2e3ef',
  divider: '#e9e9f2',
  primary: '#2942ce',
  primaryBright: '#3047d6',
  mintSolid: '#0c805f',
  mintText: '#087658',
  mintBright: '#1bc69b',
  mintDarkText: '#102d28',
  redButton: '#cf2534',
  redText: '#b72430',
  errorText: '#ad2431',
  errorBg: '#fdeaea',
  amberText: '#915100',
  heroSubtitle: '#e0e5ff',
  welcomeBadgeText: '#e3e5ff',
  switchOn: '#12ad86',
  switchOff: '#697389',
  unreadDot: '#ee4646',
  navMuted: '#9ca3af',
} as const;

export const Gradients = {
  primary: ['#3958da', '#253bc4'] as const,
  hero: ['#2d46d3', '#1b277f'] as const,
  mint: ['#39d8ad', '#13b98d'] as const,
  brand: ['#2ed8a3', '#3b5bdb'] as const,
  fab: ['#4be3b5', '#12b886'] as const,
  welcomeDeposit: ['#2a47d0', '#1b2a8a'] as const,
};

export const Tones: Record<Tone, { bg: string; fg: string }> = {
  blue: { bg: '#e7ebff', fg: '#2942ce' },
  mint: { bg: '#dff9f1', fg: '#087658' },
  amber: { bg: '#fff2d9', fg: '#915100' },
  violet: { bg: '#efe7ff', fg: '#6736bc' },
  red: { bg: '#fdeaea', fg: '#b72430' },
  gray: { bg: '#ededf3', fg: '#596276' },
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  panel: 22,
  hero: 26,
  cardLg: 28,
  pill: 999,
} as const;
