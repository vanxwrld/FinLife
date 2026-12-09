import type { Tone } from '@/constants/theme';
import type { Group, GroupStats, Tx } from '@/types/finlife';

const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agt',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDots(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = safe < 0 ? '-' : '';
  const digits = Math.abs(safe).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${digits}`;
}

export function money(amount: number): string {
  return `Rp ${formatDots(amount)}`;
}

export function signedMoney(amount: number): string {
  if (amount > 0) return `+${money(amount)}`;
  if (amount < 0) return `−${money(Math.abs(amount))}`;
  return money(0);
}

export function parseNumber(value: string): number {
  const cleaned = value.replace(/[^\d]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

export function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function dateAt(daysAgo = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function dateText(date: string, full = false): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  const day = parsed.getDate();
  const month = MONTHS_ID[parsed.getMonth()] ?? '';
  return full ? `${day} ${month} ${parsed.getFullYear()}` : `${day} ${month}`;
}

export function localTime(time: number): string {
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (minutes === 0) return 'Baru saja';
  if (minutes < 60) return `${minutes} mnt lalu`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} jam lalu`;
  const d = new Date(time);
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()] ?? ''}`;
}

export function initials(name: string): string {
  const fixed: Record<string, string> = {
    Novan: 'NV',
    Alifatuz: 'AL',
    Rina: 'RN',
    Bagas: 'BG',
    Dian: 'DN',
  };
  if (fixed[name]) return fixed[name];
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase() || '?'
  );
}

export function personTone(name: string): Tone {
  const map: Record<string, Tone> = {
    Novan: 'blue',
    Alifatuz: 'mint',
    Rina: 'violet',
    Bagas: 'amber',
    Dian: 'red',
  };
  return map[name] ?? 'blue';
}

export function totals(group: Group, items: Tx[]): GroupStats {
  const current = items.filter((t) => t.group === group.id && !t.deleted);
  const deposits = current.filter((t) => t.kind === 'Setoran');
  const costs = current.filter((t) => t.kind === 'Pengeluaran');
  const members = group.members
    .map((name) => ({
      name,
      paid: deposits.filter((t) => t.who === name).reduce((s, t) => s + t.amount, 0),
      due: costs.reduce((s, t) => s + (t.split?.[name] ?? 0), 0),
    }))
    .map((m) => ({ ...m, balance: m.paid - m.due }));

  const deposited = deposits.reduce((s, t) => s + t.amount, 0);
  const spent = costs.reduce((s, t) => s + t.amount, 0);

  return {
    current,
    deposits,
    costs,
    members,
    deposited,
    spent,
    balance: deposited - spent,
    short: members.filter((m) => m.balance < 0).length,
    equal: members.filter((m) => m.balance === 0).length,
  };
}

export function personalBalance(group: Group, items: Tx[], name: string): number {
  return totals(group, items).members.find((member) => member.name === name)?.balance ?? 0;
}
