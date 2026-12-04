/** 계획 작성일 기준 '살 때'(송금 보낼 때, 전신환매도율) 원/달러 환율을 가져온다. */
export interface FxQuote {
  requestedDate: string;
  rateDate: string;
  tts: number;
  ttb: number;
  base: number;
  source: string;
}

/** ISO 시각을 한국 날짜(YYYY-MM-DD)로 */
export function kstDate(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso.slice(0, 10);
  return new Date(t + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function fetchUsdSellRate(date: string): Promise<FxQuote> {
  const res = await fetch('/api/fx?date=' + encodeURIComponent(date));
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // 정적 미리보기 등 /api 가 없는 환경
  }
  if (!res.ok || !body || typeof (body as FxQuote).tts !== 'number') {
    const msg = body && typeof (body as { message?: unknown }).message === 'string' ? (body as { message: string }).message : '환율 서버에 연결하지 못했습니다.';
    throw new Error(msg);
  }
  return body as FxQuote;
}

export function fxNoteFor(q: FxQuote): string {
  const shifted = q.rateDate !== q.requestedDate ? ` (작성일 ${q.requestedDate} 직전 고시일)` : '';
  return `${q.rateDate} ${q.source} 송금 보낼 때(전신환매도율)${shifted} · 자동`;
}

/** 이 메모면 아직 자동 환율을 넣지 않은 출장안으로 본다 */
export const PLACEHOLDER_FX_NOTE = '가정치(실제 적용 환율로 수정)';
