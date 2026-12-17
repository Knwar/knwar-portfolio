import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MessageCircle, X } from 'lucide-react';
import { Avatar, type Mood, type Pose, type Prop } from './Avatar';
import { useSanityQuery } from '../../../sanity/useSanityQuery';
import { PROJECTS_QUERY, POSTS_QUERY } from '../../../sanity/queries';
import {
  greeting, reply, QUICK_ASKS, SECTION_REMARKS, WAKE,
  type Link, type Post, type Project, type Reply,
} from './brain';
import './mini.css';

interface Message extends Reply {
  from: 'mini' | 'you';
}

type Mode = 'corner' | 'stroll' | 'peek' | 'perch' | 'rocket';
type Gesture = 'wave' | 'duck' | 'hold' | null;
interface Antic { pose: Pose; prop: Prop; mood?: Mood; ms: number }

const SLEEP_AFTER_MS = 45_000;
const MAX_AUTO_BUBBLES = 2; // per visit, on top of the intro
const BUBBLE_MS = 6500;
const WALK_PX_PER_S = 95;
const MARGIN = 16;

const ANTICS: Record<string, Antic> = {
  laptop: { pose: 'type', prop: 'laptop', mood: 'idle', ms: 5200 },
  coffee: { pose: 'sip', prop: 'coffee', mood: 'happy', ms: 4200 },
  phone: { pose: 'phone', prop: 'phone', mood: 'idle', ms: 4500 },
  stretch: { pose: 'arms-up', prop: null, mood: 'happy', ms: 2200 }, // big stretch, eyes shut
  juggle: { pose: 'stand', prop: 'flutter', mood: 'excited', ms: 3600 },
};

function pickAntic(hour: number): Antic {
  const weights: [string, number][] = [
    ['laptop', 3], ['phone', 2], ['juggle', 2],
    ['coffee', hour >= 6 && hour < 12 ? 4 : 1],
    ['stretch', hour >= 22 || hour < 5 ? 4 : 1],
  ];
  let r = Math.random() * weights.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of weights) if ((r -= w) <= 0) return ANTICS[k];
  return ANTICS.laptop;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
const session = {
  get: (k: string) => {
    try { return sessionStorage.getItem(`mini:${k}`); } catch { return null; }
  },
  set: (k: string, v = '1') => {
    try { sessionStorage.setItem(`mini:${k}`, v); } catch { /* storage off: just forget */ }
  },
};

/** useState plus a ref that always holds the latest value (for timers and listeners). */
function useLive<T>(initial: T) {
  const [v, setV] = useState(initial);
  const ref = useRef(v);
  const set = useCallback((next: T) => {
    ref.current = next;
    setV(next);
  }, []);
  return [v, set, ref] as const;
}

export default function MiniKnwar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: projects } = useSanityQuery<Project[]>(PROJECTS_QUERY);
  const { data: posts } = useSanityQuery<Post[]>(POSTS_QUERY);

  const [env] = useState(() => ({
    reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    mobile: window.matchMedia('(max-width: 640px)').matches,
  }));
  const W = env.mobile ? 52 : 64;
  const H = env.mobile ? 82 : 100;
  const corner = useCallback(
    () => ({ x: document.documentElement.clientWidth - W - MARGIN, y: window.innerHeight - H - 8 }),
    [W, H],
  );

  // Body state
  const [mood, setMood, moodRef] = useLive<Mood>('idle');
  const [gesture, setGesture, gestureRef] = useLive<Gesture>(null);
  const [antic, setAntic, anticRef] = useLive<Antic | null>(null);
  const [mode, setMode, modeRef] = useLive<Mode>('corner');
  const [pos, setPos] = useState(corner);
  const [moveMs, setMoveMs] = useState(0);
  const [ease, setEase] = useState('linear');
  const [walking, setWalking] = useState(false);
  const [jumping, setJumping] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [step, setStep] = useState<0 | 1>(0);
  const [blinking, setBlinking] = useState(false);
  const [look, setLook] = useState({ x: 0, y: 0 });

  // Talk state
  const [open, setOpen, openRef] = useLive(false);
  const [bubble, setBubble] = useState<Reply | null>(null);
  const [unread, setUnread] = useState(false);
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');

  const avatarRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(pos);
  const lastInput = useRef(Date.now());
  const scrolling = useRef(false);
  const plan = useRef(0); // bump to cancel the running movement sequence
  const nextAct = useRef(Date.now() + 8000);
  const moodTimer = useRef<number>();
  const bubbleTimer = useRef<number>();
  const gestureTimer = useRef<number>();
  const pending = useRef<Reply | null>(null);
  const [hovering, setHovering] = useState(false);
  // Once someone has opened the chat, they know he's clickable: the "Ask me" tag then shows on hover only.
  const [met, setMet] = useState(() => {
    try { return localStorage.getItem('mini:met') === '1'; } catch { return false; }
  });
  const pokes = useRef<number[]>([]);
  const sleeping = mood === 'sleeping';

  /* ---------- movement ---------- */

  /** Move to (x, y). walk = legs animate at walking speed; otherwise glide/jump over `ms`. */
  const moveTo = useCallback(
    async (x: number, y: number, o: { walk?: boolean; ms?: number; ease?: string } = {}) => {
      const from = posRef.current;
      const dist = Math.hypot(x - from.x, y - from.y);
      const ms = o.walk ? (dist / WALK_PX_PER_S) * 1000 : o.ms ?? 0;
      if (Math.abs(x - from.x) > 2) setFacing(x < from.x ? -1 : 1);
      setMoveMs(ms);
      setEase(o.ease ?? 'linear');
      setWalking(!!o.walk && ms > 0);
      posRef.current = { x, y };
      setPos({ x, y });
      await sleep(ms);
      setWalking(false);
    },
    [],
  );

  /** Cancel whatever he's doing and hop back to the corner. */
  const goHome = useCallback(
    (ms = 380) => {
      plan.current++;
      setAntic(null);
      setJumping(ms > 0);
      const c = corner();
      moveTo(c.x, c.y, { ms, ease: 'cubic-bezier(.3,1.3,.5,1)' }).then(() => {
        setJumping(false);
        setFacing(1);
      });
      setMode('corner');
    },
    [corner, moveTo, setAntic, setMode],
  );

  // Keep the corner glued to the corner when the window resizes.
  useEffect(() => {
    const onResize = () => modeRef.current === 'corner' && moveTo(corner().x, corner().y);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [corner, moveTo, modeRef]);

  // Leg frames while walking.
  useEffect(() => {
    if (!walking) return;
    const t = window.setInterval(() => setStep((s) => (s ? 0 : 1)), 170);
    return () => window.clearInterval(t);
  }, [walking]);

  /* ---------- expression ---------- */

  const flash = useCallback((m: Mood, ms = 1800) => {
    window.clearTimeout(moodTimer.current);
    setMood(m);
    moodTimer.current = window.setTimeout(() => setMood('idle'), ms);
  }, [setMood]);

  const gestureFor = useCallback((g: Gesture, ms: number) => {
    window.clearTimeout(gestureTimer.current);
    setGesture(g);
    gestureTimer.current = window.setTimeout(() => setGesture(null), ms);
  }, [setGesture]);

  /** Speech bubble, unless the visitor asked for quiet or the panel is open. */
  const say = useCallback(
    (r: Reply, { auto = true } = {}) => {
      if (openRef.current) return;
      if (auto) {
        if (session.get('quiet')) return;
        const shown = Number(session.get('bubbles') ?? 0);
        if (shown >= MAX_AUTO_BUBBLES) {
          pending.current = r;
          setUnread(true);
          return;
        }
        session.set('bubbles', String(shown + 1));
      }
      setBubble(r);
      flash(r.mood ?? 'talking', 2200);
      window.clearTimeout(bubbleTimer.current);
      bubbleTimer.current = window.setTimeout(() => setBubble(null), BUBBLE_MS);
    },
    [flash, openRef],
  );

  // Intro, once per visit.
  useEffect(() => {
    if (session.get('intro')) return;
    const t = window.setTimeout(() => {
      if (scrolling.current) return;
      session.set('intro');
      if (session.get('quiet')) return;
      setBubble({ text: greeting(), mood: 'happy' });
      flash('happy', 2200);
      if (!env.reduced) gestureFor('wave', 1600);
      bubbleTimer.current = window.setTimeout(() => setBubble(null), BUBBLE_MS);
    }, 2500);
    return () => window.clearTimeout(t);
  }, [flash, gestureFor, env.reduced]);

  // Blink every few seconds.
  useEffect(() => {
    if (env.reduced) return;
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlinking(true);
        window.setTimeout(() => setBlinking(false), 140);
        loop();
      }, 2500 + Math.random() * 3500);
    };
    loop();
    return () => window.clearTimeout(t);
  }, [env.reduced]);

  /* ---------- idle life: antics, strolls, peeks, sleep ---------- */

  const stroll = useCallback(async () => {
    const id = ++plan.current;
    const vw = document.documentElement.clientWidth;
    const c = corner();
    setMode('stroll');
    await moveTo(rand(vw * 0.55, c.x - 140), c.y, { walk: true });
    if (id !== plan.current) return;
    setAntic(ANTICS.phone);
    await sleep(2600);
    if (id !== plan.current) return;
    setAntic(null);
    await moveTo(c.x, c.y, { walk: true });
    if (id !== plan.current) return;
    setFacing(1);
    setMode('corner');
  }, [corner, moveTo, setAntic, setMode]);

  const peek = useCallback(async () => {
    const id = ++plan.current;
    const vw = document.documentElement.clientWidth;
    const c = corner();
    setMode('peek');
    await moveTo(vw + 12, c.y, { walk: true }); // walk off the right edge
    if (id !== plan.current) return;
    await sleep(900);
    await moveTo(vw + 12, Math.round(window.innerHeight * 0.42)); // jump cut, out of sight
    await sleep(30);
    await moveTo(vw - W * 0.62, posRef.current.y, { ms: 520, ease: 'ease-out' }); // peek in
    if (id !== plan.current) return;
    setFacing(-1);
    flash('excited', 2600);
    gestureFor('wave', 1500);
    await sleep(2800);
    if (id !== plan.current) return;
    await moveTo(vw + 12, posRef.current.y, { ms: 420, ease: 'ease-in' });
    await sleep(600);
    await moveTo(vw + 12, c.y);
    await sleep(30);
    await moveTo(c.x, c.y, { walk: true }); // walk back in
    if (id !== plan.current) return;
    setFacing(1);
    setMode('corner');
  }, [corner, moveTo, flash, gestureFor, setMode, W]);

  useEffect(() => {
    const t = window.setInterval(() => {
      const now = Date.now();
      const idle = now - lastInput.current;
      if (openRef.current || modeRef.current !== 'corner' || gestureRef.current) return;

      if (idle > SLEEP_AFTER_MS) {
        if (moodRef.current === 'idle') {
          setAntic(null);
          setMood('sleeping');
        }
        return;
      }
      if (env.reduced || anticRef.current || moodRef.current === 'sleeping') return;
      if (idle < 4000 || now < nextAct.current) return;

      nextAct.current = now + rand(9000, 16000);
      const roll = Math.random();
      const roomy = !env.mobile && document.documentElement.clientWidth > 900;
      if (roomy && roll > 0.82) peek();
      else if (roomy && roll > 0.58) stroll();
      else {
        const a = pickAntic(new Date().getHours());
        setAntic(a);
        if (a.mood) setMood(a.mood);
        window.setTimeout(() => {
          if (anticRef.current === a) {
            setAntic(null);
            if (moodRef.current === a.mood) setMood('idle');
          }
        }, a.ms);
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [env, peek, stroll, setAntic, setMood, openRef, modeRef, gestureRef, moodRef, anticRef]);

  /* ---------- reacting to the visitor ---------- */

  useEffect(() => {
    let scrollT: number;
    let holdT: number;
    let last = { y: window.scrollY, t: performance.now() };
    let lastPX: number | null = null;
    let lastDir = 0;
    let flips: number[] = [];
    let waveAfter = 0;
    let duckAfter = 0;

    const wake = () => {
      lastInput.current = Date.now();
      if (moodRef.current !== 'sleeping') return;
      moodRef.current = 'surprised';
      if (session.get('quiet')) flash('surprised', 1200);
      else say({ text: WAKE[Math.floor(Math.random() * WAKE.length)], mood: 'surprised' }, { auto: false });
    };

    const onMove = (e: PointerEvent) => {
      wake();
      const a = avatarRef.current?.getBoundingClientRect();
      if (env.reduced || !a) return;
      const cx = a.left + a.width / 2;
      const cy = a.top + a.height * 0.3;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const d = Math.max(1, Math.hypot(dx, dy));
      setLook({ x: dx / d, y: dy / d });

      const now = Date.now();
      if (d < 260 && lastPX !== null) {
        const dir = Math.sign(e.clientX - lastPX);
        if (dir && lastDir && dir !== lastDir) flips = [...flips.filter((t) => now - t < 800), now];
        if (dir) lastDir = dir;
        if (flips.length >= 4 && now > duckAfter) {
          flips = [];
          duckAfter = now + 4000;
          gestureFor('duck', 1300);
          flash('surprised', 1300);
          return;
        }
      }
      lastPX = e.clientX;
      if (d < 160 && d > 40 && now > waveAfter && !gestureRef.current && !openRef.current) {
        waveAfter = now + 12000;
        gestureFor('wave', 1400);
        flash('happy', 1400);
      }
    };

    const onScroll = () => {
      wake();
      scrolling.current = true;
      window.clearTimeout(scrollT);
      scrollT = window.setTimeout(() => (scrolling.current = false), 700);
      if (modeRef.current === 'perch') goHome();

      const now = performance.now();
      const v = Math.abs(window.scrollY - last.y) / Math.max(1, now - last.t); // px per ms
      last = { y: window.scrollY, t: now };
      if (!env.reduced && v > 2.4 && modeRef.current !== 'rocket') {
        setGesture('hold');
        if (moodRef.current !== 'sleeping') setMood('surprised');
        window.clearTimeout(holdT);
        holdT = window.setTimeout(() => {
          setGesture(null);
          if (moodRef.current === 'surprised') setMood('idle');
        }, 450);
      }
    };

    const onKey = () => wake();
    const onCopy = () => flash('happy', 1500);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    document.addEventListener('copy', onCopy);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('copy', onCopy);
      window.clearTimeout(scrollT);
      window.clearTimeout(holdT);
    };
  }, [env.reduced, say, flash, gestureFor, goHome, setGesture, setMood, moodRef, modeRef, gestureRef, openRef]);

  // Excited while a project card is hovered.
  useEffect(() => {
    const onOver = (e: PointerEvent) => {
      const a = (e.target as Element).closest?.('a[href^="/project/"]');
      if (a && !avatarRef.current?.contains(a) && (moodRef.current === 'idle' || moodRef.current === 'happy')) setMood('excited');
    };
    const onOut = (e: PointerEvent) => {
      if ((e.target as Element).closest?.('a[href^="/project/"]') && moodRef.current === 'excited') setMood('idle');
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
    };
  }, [setMood, moodRef]);

  // "Back to top" is a rocket ride.
  useEffect(() => {
    if (env.reduced) return;
    const onClick = async (e: MouseEvent) => {
      const b = (e.target as Element).closest?.('button');
      if (!b || !/back to top/i.test(b.textContent ?? '') || openRef.current) return;
      const id = ++plan.current;
      setAntic(null);
      setMode('rocket');
      setMood('excited');
      await moveTo(posRef.current.x, posRef.current.y - 14, { ms: 260, ease: 'ease-out' }); // crouch-launch
      await moveTo(posRef.current.x, -H - 60, { ms: 900, ease: 'cubic-bezier(.6,0,.9,.5)' });
      await sleep(700);
      if (id !== plan.current) return;
      const c = corner();
      await moveTo(c.x, -H - 60);
      await sleep(30);
      setMode('corner');
      setJumping(true);
      await moveTo(c.x, c.y, { ms: 750, ease: 'cubic-bezier(.3,1.35,.5,1)' }); // drop in with a bounce
      setJumping(false);
      flash('happy', 1600);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [env.reduced, corner, moveTo, flash, setAntic, setMode, setMood, openRef, H]);

  // Home page: settle on a section and he hops up next to its title, then says something.
  useEffect(() => {
    if (pathname !== '/') return;
    const seen = new Set<string>();
    let settleT: number;
    let perchT: number;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries.find((x) => x.isIntersecting);
        if (!e) return;
        const id = e.target.id;
        window.clearTimeout(settleT);
        settleT = window.setTimeout(() => {
          if (seen.has(id) || scrolling.current || openRef.current) return;
          seen.add(id);
          const remark = SECTION_REMARKS[id];
          const spot = !env.mobile && !env.reduced && modeRef.current === 'corner' ? perchSpot(e.target as HTMLElement, W, H) : null;
          if (!spot) return say(remark);
          plan.current++;
          setAntic(null);
          setMode('perch');
          setJumping(true);
          moveTo(spot.x, spot.y, { ms: 650, ease: 'cubic-bezier(.3,1.25,.6,1)' }).then(() => {
            setJumping(false);
            setFacing(-1); // face the title
            say(remark);
          });
          window.clearTimeout(perchT);
          perchT = window.setTimeout(() => modeRef.current === 'perch' && goHome(), 11000);
        }, 3000);
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    Object.keys(SECTION_REMARKS).forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => {
      io.disconnect();
      window.clearTimeout(settleT);
      window.clearTimeout(perchT);
    };
  }, [pathname, say, moveTo, goHome, setAntic, setMode, env, W, H, openRef, modeRef]);

  // Log pages: notices when you reach the end.
  useEffect(() => {
    if (!pathname.startsWith('/log/')) return;
    let done = false;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (!done && max > 600 && window.scrollY / max > 0.92) {
        done = true;
        say({ text: 'You read the whole thing! Want another one?', mood: 'excited', links: [{ label: 'More logs', href: '/logs' }] }, { auto: false });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname, say]);

  // New page: back to the corner.
  useEffect(() => {
    if (modeRef.current !== 'corner') goHome(0);
  }, [pathname, goHome, modeRef]);

  /* ---------- chat panel ---------- */

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        avatarRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  const onAvatar = () => {
    lastInput.current = Date.now();
    const now = Date.now();
    pokes.current = [...pokes.current.filter((t) => now - t < 1200), now];

    if (pokes.current.length >= 3) {
      pokes.current = [];
      setOpen(false);
      flash('dizzy', 1600);
      setBubble({ text: 'Whoa, whoa. Too many taps. Room is spinning.' });
      window.clearTimeout(bubbleTimer.current);
      bubbleTimer.current = window.setTimeout(() => setBubble(null), 2500);
      return;
    }
    if (sleeping) flash('surprised', 1200);

    const next = !open;
    if (next && modeRef.current !== 'corner') goHome(250);
    setAntic(null);
    setOpen(next);
    setBubble(null);
    setUnread(false);
    if (next && !met) {
      setMet(true);
      try { localStorage.setItem('mini:met', '1'); } catch { /* fine */ }
    }
    if (next && messages.length === 0) {
      const hello = greeting();
      const lead: Message[] = [{ from: 'mini', text: hello, mood: 'happy' }];
      // Carry on from whatever he just said in the bubble.
      if (bubble && bubble.text !== hello) lead.push({ from: 'mini', text: bubble.text, links: bubble.links });
      setMessages(lead);
    } else if (next && bubble) {
      setMessages((m) => [...m, { from: 'mini', text: bubble.text, links: bubble.links }]);
    }
    if (next && pending.current) {
      const r = pending.current;
      pending.current = null;
      setMessages((m) => [...m, { from: 'mini', ...r }]);
    }
    if (!next) flash('happy', 900);
  };

  const ask = async (text: string) => {
    const q = text.trim().slice(0, 300);
    if (!q || typing) return;
    setInput('');
    setMessages((m) => [...m, { from: 'you', text: q }]);
    setTyping(true);
    setMood('thinking');
    const r = await reply(q, { projects: projects ?? [], posts: posts ?? [] });
    // A beat of "typing" that scales with the answer, so it feels like a person.
    await sleep(Math.min(1400, 350 + r.text.length * 10));
    setTyping(false);
    setMessages((m) => [...m, { from: 'mini', ...r }]);
    flash(r.mood ?? 'talking', 1800);
  };

  const go = (l: Link) => {
    if (/^(https?:|mailto:)/.test(l.href)) {
      window.open(l.href, l.href.startsWith('mailto:') ? '_self' : '_blank', 'noopener,noreferrer');
      return;
    }
    if (env.mobile) setOpen(false);
    const [path, hash] = l.href.split('#');
    const scroll = () => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    if (hash && (path || '/') === pathname) return scroll();
    navigate(path || '/');
    if (hash) window.setTimeout(scroll, 300);
  };

  const dismissBubble = () => {
    setBubble(null);
    session.set('quiet');
  };

  /* ---------- render ---------- */

  const pose: Pose =
    mode === 'rocket' || gesture === 'hold' || gesture === 'duck' ? 'arms-up'
    : gesture === 'wave' ? 'wave'
    : antic?.pose ?? 'stand';
  const prop: Prop = mode === 'rocket' ? 'rocket' : antic?.prop ?? null;
  const talking = typing || (bubble !== null && mood === 'talking');
  const vw = typeof document !== 'undefined' ? document.documentElement.clientWidth : 1200;
  // Beside him when perched (keeps titles clear), otherwise above.
  const bubbleSide = mode === 'perch' && pos.x + W + 260 < vw ? 'right' : 'above';
  const bodyClass = [
    'mini-body',
    walking && 'mini-walk',
    jumping && 'mini-jump',
    gesture === 'hold' && 'mini-flap',
    gesture === 'duck' && 'mini-duck',
    mode === 'rocket' && 'mini-rocket',
  ].filter(Boolean).join(' ');

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Chat with Mini Knwar"
          className="mini-panel fixed z-50 inset-x-0 bottom-0 sm:inset-x-auto sm:right-4 sm:bottom-[120px] sm:w-[340px] max-h-[70vh] sm:max-h-[520px] flex flex-col bg-paper-2 border border-hairline text-ink shadow-2xl font-sans"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-hairline">
            <div>
              <p className="font-mono text-xs tracking-[0.15em] uppercase">Mini Knwar</p>
              <p className="font-mono text-[10px] tracking-wider uppercase text-ink-faint">Scripted for now · AI soon</p>
            </div>
            <button
              onClick={() => {
                setOpen(false);
                avatarRef.current?.focus();
              }}
              className="p-1.5 text-ink-muted hover:text-ink"
              aria-label="Close chat"
            >
              <X size={16} />
            </button>
          </div>

          <div ref={logRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={m.from === 'you' ? 'flex justify-end' : ''}>
                <div
                  className={
                    m.from === 'you'
                      ? 'max-w-[85%] bg-brand text-white px-3 py-2 text-sm'
                      : 'max-w-[90%] text-sm leading-relaxed text-ink'
                  }
                >
                  {m.text}
                  {m.links && m.links.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {m.links.map((l) => (
                        <button
                          key={l.href}
                          onClick={() => go(l)}
                          className="font-mono text-[11px] tracking-wider uppercase border border-hairline px-2 py-1 hover:border-brand hover:text-brand transition-colors"
                        >
                          {l.label} ↗
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="mini-typing flex gap-1 py-1" aria-label="Mini Knwar is typing">
                <span /><span /><span />
              </div>
            )}
          </div>

          {messages.filter((m) => m.from === 'you').length === 0 && (
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {QUICK_ASKS.map((q) => (
                <button
                  key={q}
                  onClick={() => ask(q)}
                  className="text-xs border border-hairline px-2.5 py-1.5 text-ink-muted hover:text-ink hover:border-ink transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            className="flex border-t border-hairline"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <label htmlFor="mini-input" className="sr-only">Ask Mini Knwar</label>
            <input
              id="mini-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={300}
              autoComplete="off"
              placeholder="Ask me anything about my work…"
              className="flex-1 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-ink-faint"
            />
            <button type="submit" disabled={!input.trim() || typing} className="px-4 font-mono text-xs uppercase tracking-wider text-brand disabled:text-ink-faint">
              Send
            </button>
          </form>
        </div>
      )}

      <div
        className={`fixed left-0 top-0 z-50 font-sans ${open ? 'hidden sm:block' : ''}`}
        style={{
          width: W,
          height: H,
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          transition: `transform ${moveMs}ms ${ease}`,
        }}
      >
        {bubble && !open && (
          <div
            onClick={onAvatar}
            className={`mini-bubble mini-bubble-${bubbleSide} absolute w-max max-w-[240px] bg-ink text-paper text-sm leading-snug pl-3 pr-7 py-2.5 cursor-pointer hover:bg-white`}
            style={
              bubbleSide === 'right'
                ? { left: W + 10, top: H * 0.12 }
                : pos.x > vw / 2 ? { right: 0, bottom: H + 6 } : { left: 0, bottom: H + 6 }
            }
            aria-hidden
          >
            <p>{bubble.text}</p>
            <p className="mt-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-brand">Tap to reply →</p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                dismissBubble();
              }} className="absolute top-1.5 right-1.5 p-0.5 opacity-60 hover:opacity-100" aria-label="Hide tips for this visit" tabIndex={-1}>
              <X size={12} />
            </button>
          </div>
        )}

        {!open && !bubble && mode === 'corner' && (!met || hovering) && (
          <button
            onClick={onAvatar}
            tabIndex={-1}
            aria-hidden
            className={`mini-tag absolute flex items-center gap-1.5 whitespace-nowrap bg-paper-2 border border-brand text-ink font-mono text-[10px] tracking-[0.12em] uppercase px-2 py-1.5 hover:bg-brand hover:text-white transition-colors ${met ? '' : 'mini-tag-nudge'}`}
            style={pos.x > vw / 2 ? { right: W + 4, top: H * 0.34 } : { left: W + 4, top: H * 0.34 }}
          >
            <MessageCircle size={12} />
            Ask me
          </button>
        )}

        <button
          ref={avatarRef}
          onClick={onAvatar}
          onPointerEnter={() => {
            setHovering(true);
            if (!env.reduced && !gestureRef.current && !open) gestureFor('wave', 1200);
          }}
          onPointerLeave={() => setHovering(false)}
          aria-label={open ? 'Close chat with Mini Knwar' : 'Chat with Mini Knwar'}
          aria-expanded={open}
          className={`mini-avatar relative block w-full h-full mood-${mood}`}
        >
          <div className={bodyClass} style={{ transform: facing < 0 ? 'scaleX(-1)' : undefined }}>
            <Avatar
              mood={mood}
              pose={pose}
              prop={prop}
              walking={walking}
              step={step}
              blinking={blinking}
              look={{ x: look.x * facing, y: look.y }}
              mouthOpen={talking}
            />
          </div>
          {sleeping && <span className="mini-zzz absolute top-[14%] -left-1 font-mono text-xs text-ink-muted" aria-hidden>z z</span>}
          {unread && !open && <span className="absolute top-[17%] right-[6%] w-2.5 h-2.5 bg-brand border-2 border-paper" aria-hidden />}
        </button>
      </div>
    </>
  );
}

/** A free spot just right of a section's title text, feet on its baseline, or null. */
function perchSpot(section: HTMLElement, W: number, H: number) {
  const h2 = section.querySelector('h2');
  if (!h2) return null;
  const range = document.createRange();
  range.selectNodeContents(h2);
  const r = range.getBoundingClientRect();
  const x = Math.round(r.right + 22);
  const y = Math.round(r.bottom - H + 4);
  const vw = document.documentElement.clientWidth;
  if (x + W > vw - 32 || y < 72 || y + H > window.innerHeight - 8) return null;
  return { x, y };
}
