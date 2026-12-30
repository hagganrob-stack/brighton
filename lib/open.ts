// Opening-time logic shared by the server (encoding) and the browser ("open now").
// A week is encoded as seven ';'-separated days (Monday first), each a list of "open-close" minutes.
// A close after midnight runs past 1440. '' means closed that day, '?' means not listed.
import { DAYS, parseRanges } from './hours';

const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const WEEK = 7 * 1440;

export function encodeHours(h: Record<string, string> | null | undefined): string {
  if (!h) return '';
  return DAYS.map((d) => {
    const r = parseRanges(h[d]);
    if (!r) return '?';
    return r
      .map(({ opens, closes }) => {
        const o = mins(opens);
        let c = closes === '23:59' ? 1440 : mins(closes);
        if (c <= o) c += 1440;
        return `${o}-${c}`;
      })
      .join(',');
  }).join(';');
}

export type Status = { known: boolean; open: boolean; /** minutes from now until it closes or next opens */ change?: number; at?: number; day?: number };

/** `t` is minutes since Monday 00:00, Brighton time. */
export function statusAt(enc: string, t: number): Status {
  if (!enc) return { known: false, open: false };
  const days = enc.split(';');
  t = ((t % WEEK) + WEEK) % WEEK;
  if (days[Math.floor(t / 1440)] === '?') return { known: false, open: false };
  let next = Infinity;
  for (let d = 0; d < 7; d++)
    for (const r of days[d] && days[d] !== '?' ? days[d].split(',') : []) {
      const [o, c] = r.split('-').map(Number);
      for (const shift of [-WEEK, 0, WEEK]) {
        const a = d * 1440 + o + shift;
        const b = d * 1440 + c + shift;
        if (t >= a && t < b) return { known: true, open: true, change: b - t, at: c % 1440, day: d };
        if (a > t) next = Math.min(next, a);
      }
    }
  if (next === Infinity) return { known: true, open: false };
  return { known: true, open: false, change: next - t, at: ((next % 1440) + 1440) % 1440, day: Math.floor((((next % WEEK) + WEEK) % WEEK) / 1440) };
}

export function clock(m: number) {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  const h = Math.floor(x / 60);
  const mm = x % 60;
  if (x === 0) return 'midnight';
  if (x === 720) return 'noon';
  return `${h % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`;
}

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function statusText(s: Status, t: number) {
  if (!s.known) return 'Hours not listed';
  if (s.open) return s.change! <= 60 ? `Closes soon, ${clock(s.at!)}` : `Open until ${clock(s.at!)}`;
  if (s.at == null) return 'Closed';
  const today = Math.floor(t / 1440) % 7;
  return `Opens ${s.day === today && s.change! < 1440 ? '' : `${DAY_SHORT[s.day!]} `}${clock(s.at)}`;
}

/** The time in Brighton now, whatever the visitor's own time zone. */
export function brightonNow(date = new Date()) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', year: 'numeric', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  const day = DAY_SHORT.indexOf(p.weekday.slice(0, 3));
  const minutes = +p.hour * 60 + +p.minute;
  const utc = date.getUTCHours() * 60 + date.getUTCMinutes();
  const offset = (((minutes - utc) % 1440) + 1440) % 1440;
  const doy = Math.floor((Date.UTC(+p.year, +p.month - 1, +p.day) - Date.UTC(+p.year, 0, 0)) / 864e5);
  return { day, minutes, week: day * 1440 + minutes, offset, doy };
}
