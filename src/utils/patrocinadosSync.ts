import type { Patrocinado } from '../components/PatrocinadosView';

export const PATROCINADOS_STORAGE_KEY = 'coll_patrocinados';
export const PATROCINADOS_MONTHLY_EXTRA_KEY = 'coll_patrocinados_monthly_extra';
export const PATROCINADOS_UPDATED_EVENT = 'patrocinados_updated';
export const BASE_MONTHLY_SPONSOR_INCOME = 125.5;

export function computePatrocinadosTotalCommissions(
  patrocinados: Pick<Patrocinado, 'earningsGenerated'>[]
): number {
  const total = patrocinados.reduce((sum, curr) => sum + (Number(curr.earningsGenerated) || 0), 0);
  return Number(total.toFixed(2));
}

export function readStoredPatrocinados(): Patrocinado[] {
  try {
    const raw = localStorage.getItem(PATROCINADOS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function readMonthlyExtraIncome(): number {
  try {
    const raw = localStorage.getItem(PATROCINADOS_MONTHLY_EXTRA_KEY);
    const parsed = raw ? parseFloat(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Number(parsed.toFixed(2)) : 0;
  } catch {
    return 0;
  }
}

export function addMonthlyExtraIncome(delta: number): number {
  if (!Number.isFinite(delta) || delta <= 0) return readMonthlyExtraIncome();
  const next = Number((readMonthlyExtraIncome() + delta).toFixed(2));
  try {
    localStorage.setItem(PATROCINADOS_MONTHLY_EXTRA_KEY, String(next));
  } catch {}
  return next;
}

export function creditSponsorCommissionToPatrocinados(params: {
  winnerId?: string;
  winnerName: string;
  winnerUsername?: string;
  winnerAvatar?: string;
  winnerRole?: 'model' | 'investor';
  amount: number;
  sponsorId?: string;
}): Patrocinado[] {
  const {
    winnerId,
    winnerName,
    winnerUsername,
    winnerAvatar,
    winnerRole = 'model',
    amount,
    sponsorId,
  } = params;
  const current = readStoredPatrocinados();
  if (!Number.isFinite(amount) || amount <= 0) return current;

  const normalize = (v?: string) =>
    (v || '')
      .replace(' (Tú)', '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const cleanName = normalize(winnerName);
  const cleanUser = normalize(winnerUsername);

  let matched = false;
  const nextList = current.map((pat) => {
    if (matched) return pat;
    const isMatch =
      (winnerId && pat.id === winnerId) ||
      (cleanName && normalize(pat.name) === cleanName) ||
      (cleanUser && normalize(pat.username) === cleanUser);
    if (isMatch) {
      matched = true;
      return {
        ...pat,
        earningsGenerated: Number(((Number(pat.earningsGenerated) || 0) + amount).toFixed(2)),
      };
    }
    return pat;
  });

  if (!matched && cleanName) {
    const cleanSlug = (
      winnerUsername ||
      cleanName.replace(/[^a-z0-9]+/g, '_') ||
      `ref_${Date.now()}`
    ).toLowerCase();
    nextList.unshift({
      id: winnerId || `pat-${Date.now()}`,
      name: winnerName.replace(' (Tú)', '').trim(),
      username: cleanSlug,
      avatar:
        winnerAvatar ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
      role: winnerRole,
      registeredAt: new Date().toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      earningsGenerated: Number(amount.toFixed(2)),
      status: 'active',
      sponsorId,
    });
  }

  try {
    localStorage.setItem(PATROCINADOS_STORAGE_KEY, JSON.stringify(nextList));
  } catch {}
  addMonthlyExtraIncome(amount);
  window.dispatchEvent(
    new CustomEvent(PATROCINADOS_UPDATED_EVENT, { detail: { patrocinados: nextList } })
  );
  window.dispatchEvent(new Event('storage'));
  return nextList;
}
