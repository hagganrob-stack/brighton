import { applySky } from '@/lib/sky';
import { Murmuration } from './client/Seafront';

// Looking out from the beach east of the Palace Pier, so the pier runs out from the right and the winter sun
// goes down behind it, which is where the starlings gather. Colours come from the CSS variables
// that lib/sky.ts sets from the sun's real height, so the same drawing works from dawn to closing time.
const H = 392; // horizon

function Dome({ x, y, w, h, fill = 'var(--p1)' }: { x: number; y: number; w: number; h: number; fill?: string }) {
  return (
    <g>
      <path d={`M${x} ${y}C${x} ${y - h * 0.75} ${x + w * 0.4} ${y - h * 0.8} ${x + w / 2} ${y - h}C${x + w * 0.6} ${y - h * 0.8} ${x + w} ${y - h * 0.75} ${x + w} ${y}Z`} fill={fill} />
      <path d={`M${x + w * 0.58} ${y}C${x + w * 0.66} ${y - h * 0.5} ${x + w * 0.6} ${y - h * 0.8} ${x + w / 2} ${y - h}C${x + w * 0.6} ${y - h * 0.8} ${x + w} ${y - h * 0.75} ${x + w} ${y}Z`} fill="var(--p2)" />
      <path d={`M${x + w / 2} ${y - h}v-15`} stroke="var(--p1)" strokeWidth="2" />
    </g>
  );
}
const Flag = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g>
    <path d={`M${x} ${y}v-26`} stroke="var(--p2)" strokeWidth="2" />
    <path d={`M${x} ${y - 26}q7-4 12 0t10 0v11q-5 4-10 0t-12 0Z`} fill={c} />
  </g>
);

function Windows({ x, y, n, gap, w = 7, h = 14 }: { x: number; y: number; n: number; gap: number; w?: number; h?: number }) {
  let d = '';
  for (let i = 0; i < n; i++) d += `M${x + i * gap} ${y}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}Z`;
  return (
    <>
      <path d={d} fill="var(--p3)" />
      <path d={d} fill="#ffd977" style={{ opacity: 'var(--lit)' }} />
    </>
  );
}

function PalacePier() {
  const deck = 372;
  const end = 735;
  let piles = '';
  for (let x = -20; x < end; x += 23) piles += `M${x} ${deck + 6}V${H + 34}`;
  let brace = '';
  for (let x = -20; x < end - 23; x += 46) brace += `M${x} ${deck + 8}l23 34M${x + 23} ${deck + 8}l-23 34`;
  const bulbs: React.ReactNode[] = [];
  for (let x = -14; x < end; x += 13) bulbs.push(<circle key={x} cx={x} cy={deck - 5} r="1.7" />);
  const swag = (a: number, b: number, y: number, dip: number) => {
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      bulbs.push(<circle key={`${a}-${i}`} cx={a + (b - a) * k} cy={y + dip * 4 * k * (1 - k)} r="1.6" />);
    }
  };
  swag(148, 236, 292, 13);
  swag(236, 324, 292, 13);
  swag(420, 508, 286, 16);
  // Rollercoaster at the pier head
  const ride = `M560 ${deck - 14}C580 ${deck - 14} 588 ${deck - 78} 606 ${deck - 78}S628 ${deck - 24} 644 ${deck - 24}S664 ${deck - 58} 680 ${deck - 58}S704 ${deck - 14} 726 ${deck - 14}`;
  let legs = '';
  for (const [x, y] of [[588, 52], [606, 76], [624, 48], [662, 38], [680, 56], [698, 34]]) legs += `M${x} ${deck}V${deck - y}`;
  return (
    <g>
      <path d={piles} stroke="var(--p2)" strokeWidth="3" />
      <path d={brace} stroke="var(--p2)" strokeWidth="1.2" opacity=".6" />
      {/* Long pavilion behind */}
      <rect x="20" y={deck - 30} width="560" height="30" fill="var(--p2)" />
      <path d={`M14 ${deck - 30}h572l-10-9H24Z`} fill="var(--p1)" />
      <Windows x={30} y={deck - 4} n={30} gap={18.2} w={9} h={18} />
      {/* The central hall: arched roof between two domed towers */}
      <path d={`M160 ${deck}v-52q82-58 164 0v52Z`} fill="var(--p1)" />
      <path d={`M256 ${deck}v-79q38 3 68 27v52Z`} fill="var(--p2)" opacity=".7" />
      <Windows x={178} y={deck - 22} n={8} gap={16.8} w={10} h={26} />
      <path d={`M190 ${deck - 58}q52-32 104 0Z`} fill="var(--p3)" />
      <path d={`M190 ${deck - 58}q52-32 104 0Z`} fill="#ffd977" style={{ opacity: 'var(--lit)' }} />
      {[136, 322].map((x) => (
        <g key={x}>
          <rect x={x} y={deck - 66} width="26" height="66" fill="var(--p1)" />
          <rect x={x + 15} y={deck - 66} width="11" height="66" fill="var(--p2)" />
          <Windows x={x + 4} y={deck - 40} n={2} gap={11} w={6} h={14} />
          <Dome x={x - 4} y={deck - 65} w={34} h={34} />
        </g>
      ))}
      {/* Helter-skelter */}
      <path d={`M448 ${deck}l9-84h22l9 84Z`} fill="var(--p1)" />
      <path d={`M449 ${deck - 10}l38 -16 -1.5-12-35 15ZM452 ${deck - 38}l32-14-1.3-12-29.500 13ZM455 ${deck - 64}l26-12-1.300-8h-6l-17.500 8Z`} fill="var(--coral)" />
      <path d={`M452 ${deck - 84}h32l-16-26Z`} fill="var(--coral)" />
      <Flag x={468} y={deck - 108} c="#ffc93c" />
      {/* Carousel */}
      <path d={`M512 ${deck - 26}h48l-24-20Z`} fill="#ffc93c" />
      <path d={`M516 ${deck}v-26M526 ${deck}v-26M536 ${deck}v-26M546 ${deck}v-26M556 ${deck}v-26`} stroke="var(--p1)" strokeWidth="2.5" />
      <path d={legs} stroke="var(--p2)" strokeWidth="2.200" />
      <path d={ride} fill="none" stroke="var(--coral)" strokeWidth="4.500" strokeLinecap="round" />
      <rect x="-20" y={deck - 1} width={end + 22} height="8" rx="2" fill="var(--p1)" />
      <rect x="-20" y={deck + 4} width={end + 22} height="3" fill="var(--p2)" />
      <Flag x={242} y={deck - 80} c="#fff" />
      <Flag x={60} y={deck - 38} c="#ffc93c" />
      <g fill="#ffe9a8" style={{ opacity: 'var(--lit)' }}>
        {bulbs}
      </g>
    </g>
  );
}

function Gull({ x, y, s, d }: { x: number; y: number; s: number; d: string }) {
  return (
    <g style={{ transformOrigin: `${x}px ${y}px`, animationDelay: d }} className="gull">
      <path d={`M${x - 17 * s} ${y - 5 * s}q${9 * s} ${-8 * s} ${17 * s} ${4 * s}q${8 * s} ${-12 * s} ${17 * s} ${-4 * s}q${-9 * s} ${-3 * s} ${-14 * s} ${7 * s}q${-3 * s} ${4 * s} ${-6 * s} 0q${-5 * s} ${-9 * s} ${-14 * s} ${-7 * s}Z`} fill="#fff" />
    </g>
  );
}

const wave = (y: number, a: number, l: number) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < 2000; x += l) d += `q${l / 4} ${-a} ${l / 2} 0t${l / 2} 0`;
  return `${d}V620H0Z`;
};

const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1;
  return [Math.round(r(1) * 760 + 500), Math.round(r(2) * 640 - 330), +(0.8 + r(3) * 1.3).toFixed(1)];
});

export function Scene() {
  return (
    <>
      <svg viewBox="0 0 1240 560" preserveAspectRatio="xMidYMax slice" overflow="visible" aria-hidden="true" className="scene">
        <defs>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--w1)" />
            <stop offset="1" stopColor="var(--w2)" />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#fff2c4" stopOpacity=".95" />
            <stop offset=".25" stopColor="#ffcf7a" stopOpacity=".5" />
            <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill="#fff" className="hidden sm:block" style={{ opacity: 'var(--stars)' }}>
          {STARS.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} />
          ))}
        </g>
        <g className="sun">
          <circle r="260" fill="url(#glow)" style={{ opacity: 'var(--glow)' }} />
          <circle r="36" fill="#ffd34d" />
          <circle r="29" fill="#ffe48a" />
        </g>
        <g fill="#fff" style={{ opacity: 'calc(.07 + var(--day) * .7)' }} className="cloud">
          <path transform="translate(-40 40)" d="M690 150c4-20 34-24 46-9 10-16 44-14 48 6 20-2 28 18 12 24H684c-16-4-12-22 6-21Z" opacity=".85" />
          <path d="M1015 82c3-14 24-16 32-6 8-11 31-9 34 5 14-1 19 12 8 16h-79c-11-3-8-15 5-15Z" opacity=".6" />
        </g>
        <rect x="-900" y={H} width="3100" height="400" fill="url(#sea)" />
        {/* The sun's path on the water */}
        <g className="path" fill="#ffdf94" style={{ opacity: 'calc(var(--glow) * .8)' }}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <rect key={i} x={-(34 + ((i * 37) % 29)) + i * 1.5} y={H + 5 + i * 13} width={2 * (34 + ((i * 37) % 29)) - i * 4} height={2.5 + i * 0.5} rx="2" />
          ))}
        </g>
        <g transform="matrix(-1 0 0 1 1240 0)">
          <PalacePier />
        </g>
        {/* Pier lights in the water */}
        <g fill="#ffd977" style={{ opacity: 'calc(var(--lit) * .55)' }}>
          {Array.from({ length: 24 }, (_, i) => (
            <rect key={i} x={516 + i * 30} y={H + 30 + ((i * 17) % 9)} width={i % 3 ? 5 : 11} height={22 + ((i * 29) % 34)} rx="3" opacity={i % 2 ? 0.5 : 0.9} />
          ))}
        </g>
        <Gull x={760} y={215} s={1.1} d="0s" />
        <Gull x={828} y={184} s={0.8} d="-2.100s" />
        <Gull x={1090} y={150} s={0.7} d="-3.400s" />
        <g className="waves">
          <path d={wave(446, 7, 120)} fill="var(--w2)" opacity=".5" />
          <path d={wave(478, 9, 160)} fill="var(--w2)" opacity=".75" />
          <path d={wave(508, 10, 200)} fill="#fff" opacity=".35" />
        </g>
      </svg>
      <Murmuration />
      <svg viewBox="0 0 1240 60" preserveAspectRatio="none" aria-hidden="true" className="absolute -bottom-px left-0 h-8 w-full sm:h-14">
        <path d="M0 34c120-34 210-30 320-6s220 26 340 0 230-24 330-2 170 20 250-4v38H0Z" fill="#fff" />
      </svg>
    </>
  );
}

/** Sets the right sky before first paint. */
export function SkyScript() {
  const js = `(function(){var e=document.getElementById('seafront'),d=new Date(),p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).forEach(function(x){p[x.type]=+x.value});var m=p.hour*60+p.minute,o=((m-d.getUTCHours()*60-d.getUTCMinutes())%1440+1440)%1440;(${applySky.toString()})(e,m,Math.floor((d-new Date(Date.UTC(d.getUTCFullYear(),0,0)))/864e5),o)})()`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
