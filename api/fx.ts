/**
 * GET /api/fx?date=YYYY-MM-DD
 *
 * 한국수출입은행 환율 API에서 미국 달러의 '송금 보낼 때'(전신환매도율, TTS)를
 * 가져온다. 은행이 달러를 파는 값 = 고객이 달러를 살 때 환율이다.
 * 주말·공휴일이거나 그날 고시(영업일 오전 11시경) 전이면 값이 없으므로
 * 하루씩 앞으로 거슬러 올라가 가장 가까운 고시일 값을 돌려준다.
 *
 * 인증키는 브라우저에 노출되지 않도록 Vercel 환경 변수 EXIM_API_KEY 에 둔다.
 */
declare const process: { env: Record<string, string | undefined> };

const ENDPOINT = 'https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON';
const MAX_LOOKBACK_DAYS = 10;

interface EximRow {
  result: number;
  cur_unit: string;
  tts: string;
  ttb: string;
  deal_bas_r: string;
}

const json = (body: unknown, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache },
  });

const toNumber = (s: string | undefined) => Number(String(s ?? '').replace(/,/g, ''));

function shiftDay(iso: string, delta: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function todayKST(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function GET(request: Request): Promise<Response> {
  const key = process.env.EXIM_API_KEY;
  if (!key) return json({ error: 'EXIM_API_KEY_MISSING', message: '서버에 한국수출입은행 API 인증키(EXIM_API_KEY)가 설정되지 않았습니다.' }, 503);

  const url = new URL(request.url);
  const asked = url.searchParams.get('date') ?? todayKST();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asked)) return json({ error: 'BAD_DATE', message: '날짜는 YYYY-MM-DD 형식이어야 합니다.' }, 400);
  // 미래 날짜는 오늘로 맞춘다
  let day = asked > todayKST() ? todayKST() : asked;

  for (let i = 0; i < MAX_LOOKBACK_DAYS; i++, day = shiftDay(day, -1)) {
    const q = `${ENDPOINT}?authkey=${encodeURIComponent(key)}&searchdate=${day.replace(/-/g, '')}&data=AP01`;
    let rows: EximRow[];
    try {
      const res = await fetch(q, { headers: { accept: 'application/json' } });
      if (!res.ok) continue;
      rows = (await res.json()) as EximRow[];
    } catch {
      continue;
    }
    if (!Array.isArray(rows) || rows.length === 0) continue; // 비영업일·고시 전
    const usd = rows.find((r) => r.cur_unit === 'USD');
    if (!usd) continue;
    if (usd.result !== 1) {
      const message = usd.result === 3 ? '인증키가 올바르지 않습니다.' : usd.result === 4 ? '오늘 호출 한도를 넘었습니다.' : '환율 API가 오류를 돌려주었습니다.';
      return json({ error: 'EXIM_RESULT_' + usd.result, message }, 502);
    }
    const tts = toNumber(usd.tts);
    if (!tts) continue;
    // 지난 날짜의 고시값은 바뀌지 않으므로 오래 캐시해도 된다
    const cache = day < todayKST() ? 'public, s-maxage=86400, max-age=3600' : 'public, s-maxage=600, max-age=300';
    return json({
      requestedDate: asked,
      rateDate: day,
      tts,
      ttb: toNumber(usd.ttb),
      base: toNumber(usd.deal_bas_r),
      source: '한국수출입은행',
    }, 200, cache);
  }
  return json({ error: 'NOT_FOUND', message: `${asked} 이전 ${MAX_LOOKBACK_DAYS}일 안에 고시된 환율이 없습니다.` }, 404);
}
