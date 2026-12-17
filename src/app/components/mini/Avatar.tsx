// Pixel-art Mini Knwar, 24 x 30 grid. Head and torso are a fixed pixel map;
// eyes, brows, mouth, arms, legs and props are separate layers so they can move.

export type Mood = 'idle' | 'happy' | 'excited' | 'talking' | 'thinking' | 'sleeping' | 'dizzy' | 'surprised';
export type Pose = 'stand' | 'wave' | 'arms-up' | 'type' | 'sip' | 'phone';
export type Prop = 'laptop' | 'coffee' | 'phone' | 'flutter' | 'rocket' | null;

const C = {
  O: '#04152F', // outline
  L: '#5AAEFF', // hoodie highlight
  B: 'var(--color-brand)', // hoodie
  b: '#0060D6', // hoodie shade
  d: '#00418F', // hoodie deep shade / pocket seam
  H: '#1B1B1F', // hair
  h: '#3B3B44', // hair highlight
  S: '#F0BE96', // skin
  s: '#D39A72', // skin shade
  F: '#121214', // glasses frame
  e: '#E4EEFF', // lens
  W: '#F2F2F2', // drawstring
  w: '#9AA4B2', // aglet
  K: '#2E3543', // jeans
  k: '#1F2430', // jeans shade
  T: '#F4F4F4', // shoe
  t: 'var(--color-brand)', // sole
};

const BODY = [
  '.......OOOOOOOOOO.......',
  '.....OOLLLLBBBBBBOO.....',
  '....OLLBBBBBBBBBBBBO....',
  '...OLBBOOOOOOOOOOBBbO...',
  '...OBBOHHhhHHHHHHOBbO...',
  '..OLBOHHHHHHHHHHHHObbO..',
  '..OBBOHHHSSSSSSHHHHObO..',
  '..OBOSSSSSSSSSSSSSSObO..',
  '..OBOSFFFFFFFFFFFFSObO..',
  '..OBOSFeeeFSSFeeeFSObO..',
  '..OBOSFeeeFSSFeeeFSObO..',
  '..OBOSFFFFFSSFFFFFSObO..',
  '..ObOSSSSSSSSSSSSSSObO..',
  '..ObOsSSSSSSSSSSSSsObO..',
  '...ObOssSSSSSSSSssObO...',
  '....ObbOOssssssOObbO....',
  '...OLLBBBBWBBWBBBBBbO...',
  '..OLLBBBBBWBBWBBBBBbbO..',
  '..OLBBBBBBwBBwBBBBBBbO..',
  '..OLBBBBdddddddddBBBbO..',
  '..OBBBBBdBBBBBBBdBBbbO..',
  '..ObBBBBdBBBBBBBdBBbbO..',
  '...ObbbbbbbbbbbbbbbbO...',
  '....OOOOOOOOOOOOOOOO....',
];

const body = BODY.flatMap((row, y) =>
  [...row].flatMap((c, x) => (c === '.' ? [] : [{ x, y, fill: C[c as keyof typeof C] }])),
);

const Px = ({ x, y, w = 1, h = 1, fill, o }: { x: number; y: number; w?: number; h?: number; fill: string; o?: number }) => (
  <rect x={x} y={y} width={w} height={h} fill={fill} opacity={o} />
);

/** Arm hanging at the side. side -1 = left, 1 = right. */
const ArmDown = ({ side }: { side: -1 | 1 }) => {
  const x = side < 0 ? 0 : 22;
  return (
    <g>
      <Px x={x} y={17} w={2} h={5} fill={side < 0 ? C.b : C.B} />
      <Px x={side < 0 ? x : x + 1} y={17} h={5} fill={side < 0 ? C.L : C.b} />
      <Px x={x} y={22} w={2} fill={C.O} />
      <Px x={x} y={22} w={2} h={1.6} fill={C.S} />
    </g>
  );
};

/** Arm raised beside the head: shoulder, upper arm, open hand. */
const ArmUp = ({ side, className }: { side: -1 | 1; className?: string }) => {
  const m = (x: number, w = 1) => (side < 0 ? 24 - x - w : x); // mirror for the left arm
  return (
    <g className={className}>
      <Px x={m(20, 3)} y={15} w={3} h={2} fill={C.B} />
      <Px x={m(21, 2)} y={10} w={2} h={5} fill={C.B} />
      <Px x={m(side < 0 ? 21 : 22)} y={10} h={7} fill={side < 0 ? C.L : C.b} />
      <Px x={m(21, 3)} y={7} w={3} h={3} fill={C.S} />
      <Px x={m(20)} y={8} fill={C.S} />
      <Px x={m(21)} y={6.4} w={0.6} h={0.6} fill={C.S} />
      <Px x={m(22.2)} y={6.2} w={0.6} h={0.8} fill={C.S} />
    </g>
  );
};

/** Arms reaching to the front of the body (typing, holding a phone). */
const ArmsFront = ({ y, className }: { y: number; className?: string }) => (
  <g className={className}>
    <Px x={1} y={17} w={2} h={y - 16} fill={C.b} />
    <Px x={21} y={17} w={2} h={y - 16} fill={C.B} />
    <Px x={2} y={y} w={5} h={1.6} fill={C.d} />
    <Px x={17} y={y} w={5} h={1.6} fill={C.b} />
    <Px x={7} y={y} w={2} h={1.6} fill={C.S} />
    <Px x={15} y={y} w={2} h={1.6} fill={C.S} />
  </g>
);

function Arms({ pose }: { pose: Pose }) {
  switch (pose) {
    case 'wave':
      return (<><ArmDown side={-1} /><ArmUp side={1} className="mini-wave" /></>);
    case 'arms-up':
      return (<><ArmUp side={-1} /><ArmUp side={1} /></>);
    case 'type':
      return <ArmsFront y={20} className="mini-typing-hands" />;
    case 'phone':
      return <ArmsFront y={19} />;
    case 'sip':
      return (
        <>
          <ArmDown side={-1} />
          <g className="mini-sip">
            <Px x={21} y={16} w={2} h={3} fill={C.B} />
            <Px x={21} y={14} w={2} h={2} fill={C.S} />
          </g>
        </>
      );
    default:
      return (<><ArmDown side={-1} /><ArmDown side={1} /></>);
  }
}

function Legs({ walking, step }: { walking: boolean; step: 0 | 1 }) {
  // Walking alternates a wide stride with feet passing each other.
  const [l, r] = walking ? (step === 0 ? [5, 15] : [8, 12]) : [6, 14];
  const leg = (x: number) => (
    <g key={x}>
      <Px x={x} y={24} w={4} h={4} fill={C.K} />
      <Px x={x + 3} y={24} h={4} fill={C.k} />
      <Px x={x - 0.5} y={28} w={5} h={1.2} fill={C.T} />
      <Px x={x - 0.5} y={29.2} w={5} h={0.6} fill={C.t} />
    </g>
  );
  return <g>{leg(l)}{leg(r)}</g>;
}

function PropLayer({ prop }: { prop: Prop }) {
  switch (prop) {
    case 'laptop':
      return (
        <g>
          <Px x={5} y={16.5} w={14} h={4.5} fill="#2B2F38" />
          <Px x={6} y={17.2} w={12} h={3.2} fill="#0E2747" />
          <g className="mini-code" fill="#7FB2FF">
            <rect x={6.8} y={17.8} width={4} height={0.45} />
            <rect x={7.6} y={18.7} width={6} height={0.45} fill="#54C5F8" />
            <rect x={6.8} y={19.6} width={3} height={0.45} />
          </g>
          <circle cx={12} cy={18.8} r={0.5} fill="#F2F2F2" opacity={0.85} />
          <Px x={3.5} y={21} w={17} h={1.2} fill="#A3ABB8" />
        </g>
      );
    case 'coffee':
      return (
        <g className="mini-sip">
          <Px x={21} y={11} w={3} h={3} fill="#F4F4F4" />
          <Px x={24} y={11.6} w={0.8} h={1.6} fill="#F4F4F4" />
          <Px x={21} y={11} w={3} h={0.6} fill="#6B3F22" />
          <Px x={21.6} y={12.4} w={1.8} h={0.6} fill="var(--color-brand)" />
          <g className="mini-steam" fill="#B8C0CC">
            <rect x={21.6} y={8.6} width={0.5} height={1.4} />
            <rect x={23} y={7.8} width={0.5} height={1.4} />
          </g>
        </g>
      );
    case 'phone':
      return (
        <g>
          <Px x={9} y={17} w={6} h={3.2} fill="#16161A" />
          <rect x={9.6} y={17.5} width={4.8} height={2.2} fill="#7FB2FF" className="mini-screen" />
        </g>
      );
    case 'flutter':
      // A little Flutter-ish logo bobbing over the head.
      return (
        <g className="mini-juggle">
          <polygon points="11,-6 14,-6 10.5,-2.5 9,-4" fill="#54C5F8" />
          <polygon points="12,-3.5 14,-3.5 12.5,-2 14,-0.5 12,-0.5 10.5,-2" fill="#01579B" />
        </g>
      );
    case 'rocket':
      return (
        <g className="mini-flame">
          <polygon points="6,30 10,30 8,33.5" fill="#FFB020" />
          <polygon points="14,30 18,30 16,33.5" fill="#FFB020" />
          <polygon points="7,30 9,30 8,32" fill="#FF5A1F" />
          <polygon points="15,30 17,30 16,32" fill="#FF5A1F" />
        </g>
      );
    default:
      return null;
  }
}

interface AvatarProps {
  mood: Mood;
  pose: Pose;
  prop: Prop;
  walking: boolean;
  step: 0 | 1;
  blinking: boolean;
  /** Where the eyes look, each axis -1..1. */
  look: { x: number; y: number };
  mouthOpen: boolean;
}

export function Avatar({ mood, pose, prop, walking, step, blinking, look, mouthOpen }: AvatarProps) {
  const lookDown = pose === 'type' || pose === 'phone';
  const lx = lookDown ? 0 : Math.round(look.x);
  const ly = lookDown ? 1 : look.y > 0.5 ? 1 : 0;
  const closed = blinking || mood === 'sleeping';
  const wide = mood === 'surprised' || mood === 'excited';
  const browY = wide ? 6.4 : mood === 'thinking' ? 7.2 : 7;
  const blush = mood === 'happy' || mood === 'excited';

  return (
    <svg viewBox="-1 -7 26 41" shapeRendering="crispEdges" className="block w-full h-full overflow-visible" aria-hidden>
      {/* Soft glow on the ground */}
      <ellipse cx={12} cy={30.4} rx={9} ry={1.1} fill="var(--color-brand)" opacity={0.22} shapeRendering="auto" />

      <Legs walking={walking} step={step} />
      {body.map((p) => (
        <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={1} height={1} fill={p.fill} />
      ))}
      <Arms pose={pose} />

      {/* Brows */}
      <g fill={C.H}>
        <rect x={7} y={browY} width={3} height={0.6} transform={mood === 'thinking' ? 'rotate(-8 8.5 7)' : undefined} />
        <rect x={14} y={browY} width={3} height={0.6} />
      </g>

      {/* Eyes inside the lenses (x 7-9 and 14-16, rows 9-10) */}
      {mood === 'dizzy' ? (
        <g fill={C.F} fontFamily="monospace" fontSize={2.4}>
          <text x={7} y={10.9}>@</text>
          <text x={14} y={10.9}>@</text>
        </g>
      ) : mood === 'happy' ? (
        <g fill={C.F}>
          <rect x={7} y={10.2} width={0.8} height={0.8} /><rect x={7.6} y={9.4} width={1.8} height={0.8} /><rect x={9.2} y={10.2} width={0.8} height={0.8} />
          <rect x={14} y={10.2} width={0.8} height={0.8} /><rect x={14.6} y={9.4} width={1.8} height={0.8} /><rect x={16.2} y={10.2} width={0.8} height={0.8} />
        </g>
      ) : closed ? (
        <g fill={C.F}>
          <rect x={7} y={10} width={3} height={0.6} />
          <rect x={14} y={10} width={3} height={0.6} />
        </g>
      ) : (
        <g fill={C.F} style={{ transform: `translate(${lx}px, ${ly * 0.5}px)`, transition: 'transform 120ms ease-out' }}>
          <rect x={8} y={wide ? 9 : 9.3} width={1} height={wide ? 2 : 1.4} />
          <rect x={15} y={wide ? 9 : 9.3} width={1} height={wide ? 2 : 1.4} />
        </g>
      )}
      {/* Lens glints */}
      <g fill="#FFFFFF" opacity={0.9}>
        <rect x={9.3} y={9.1} width={0.5} height={0.5} />
        <rect x={16.3} y={9.1} width={0.5} height={0.5} />
      </g>

      {blush && (
        <g fill="#F2867A" opacity={0.75}>
          <rect x={6} y={12} width={2} height={0.8} />
          <rect x={16} y={12} width={2} height={0.8} />
        </g>
      )}

      <Mouth mood={mood} open={mouthOpen} />
      <PropLayer prop={prop} />

      {mood === 'thinking' && (
        <g fill="#9A9A9A">
          <rect x={20} y={2} width={0.9} height={0.9} />
          <rect x={21.5} y={0} width={1.3} height={1.3} />
          <rect x={23.2} y={-2.5} width={1.8} height={1.8} />
        </g>
      )}
      {mood === 'excited' && (
        <g fill="#FFFFFF">
          <rect x={-0.5} y={4} width={0.8} height={0.8} />
          <rect x={23.5} y={5} width={0.8} height={0.8} />
          <rect x={0.5} y={0} width={0.6} height={0.6} />
          <rect x={22.2} y={0.5} width={0.6} height={0.6} />
        </g>
      )}
    </svg>
  );
}

function Mouth({ mood, open }: { mood: Mood; open: boolean }) {
  const dark = '#5A2418';
  const tongue = '#E26B6B';
  if (mood === 'sleeping') return <rect x={11} y={13.3} width={2} height={0.6} fill={dark} />;
  if (mood === 'surprised' || mood === 'dizzy') return <rect x={11.2} y={12.9} width={1.6} height={1.6} fill={dark} />;
  if (open || mood === 'excited') {
    return (
      <g>
        <rect x={10.5} y={12.9} width={3} height={1.5} fill={dark} />
        <rect x={11.2} y={13.8} width={1.6} height={0.6} fill={tongue} />
      </g>
    );
  }
  if (mood === 'thinking') return <rect x={11} y={13.4} width={2.4} height={0.5} fill={dark} />;
  return (
    <g fill={dark}>
      <rect x={10} y={12.9} width={0.7} height={0.7} />
      <rect x={10.7} y={13.5} width={2.6} height={0.7} />
      <rect x={13.3} y={12.9} width={0.7} height={0.7} />
    </g>
  );
}
