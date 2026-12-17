// Everything Mini Knwar says. reply() is the single seam to swap for a real
// model later (e.g. POST /api/chat), keeping this as the offline fallback.

import type { Mood } from './Avatar';

export interface Link {
  label: string;
  href: string; // '/path' or '/#section'
}

export interface Reply {
  text: string;
  mood?: Mood;
  links?: Link[];
}

export interface Project {
  title: string;
  slug: string;
  summary?: string;
  tags?: string[];
}

export interface Post {
  title: string;
  slug: string;
  excerpt?: string;
}

export interface Knowledge {
  projects: Project[];
  posts: Post[];
}

const EMAIL = 'contact@knwar.com';

export const QUICK_ASKS = ['What are you building?', 'Your latest post?', 'Can we work together?', 'Surprise me'];

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 5) return "Up past 2am? Me too. That's usually when the bugs come out.";
  if (h < 12) return 'Morning. Coffee first, then pick a project to poke at.';
  if (h < 17) return "Hey! I'm the pocket-size Knwar. Ask me anything about the work.";
  if (h < 22) return 'Evening. Good time to see what I shipped lately.';
  return 'Late session? Same. Ask me what I am building.';
}

/** Short remark when the visitor settles on a section (home page). */
export const SECTION_REMARKS: Record<string, Reply> = {
  projects: { text: 'Hover one. I get a bit excited about these.', mood: 'excited' },
  logs: { text: 'I write down the why, not just the how.', mood: 'happy' },
  about: { text: "That's the long version of me. I'm the short one.", mood: 'happy' },
  'tech-stack': { text: 'Flutter is home. Swift when the phone needs it.', mood: 'idle' },
  contact: { text: 'Have an idea? Tap me, I can pass it on.', mood: 'excited' },
};

export const WAKE = ['Huh? I was just compiling.', "I wasn't asleep. I was thinking about state management."];
export const SURPRISES = [
  "Fun fact: I've built the same feature twice, once per platform. That's why I love Flutter.",
  'minim started with one question: what if your home screen was just a sentence?',
  'VikoChat keeps working in airplane mode. The AI lives on the phone.',
  'My favourite bug is the one that only appears on a demo day.',
];

// Match at word starts, so "hi" doesn't fire on "this" or "app" on "happy".
const has = (q: string, ...words: string[]) =>
  words.some((w) => new RegExp(`(^|[^a-z])${w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(q));
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

function projectLink(p: Project): Link {
  return { label: p.title, href: `/project/${p.slug}` };
}

export async function reply(question: string, k: Knowledge): Promise<Reply> {
  const q = question.toLowerCase().trim();

  // A project mentioned by name.
  const words = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
  const named = k.projects.find((p) => {
    const name = p.title.toLowerCase().split(/[\s:—-]+/)[0];
    return words.some((w) => name.startsWith(w));
  });
  if (named) {
    return {
      text: named.summary ? `${named.title}: ${named.summary}` : `${named.title} is one of mine. Here's the full story.`,
      mood: 'excited',
      links: [projectLink(named)],
    };
  }

  if (/^(hi|hello|hey|yo|sup)\b/.test(q)) return { text: 'Hey! Ask me about my apps, my writing, or working together.', mood: 'happy' };

  if (has(q, 'are you real', 'are you ai', 'who are you', 'bot', 'robot', 'chatgpt', 'claude')) {
    return {
      text: "I'm a scripted mini version of Knwar. A real AI brain is coming. For anything important, email the real one.",
      mood: 'thinking',
      links: [{ label: 'Email Knwar', href: `mailto:${EMAIL}` }],
    };
  }

  if (has(q, 'hire', 'work together', 'freelance', 'available', 'job', 'role', 'contract', 'collab', 'rate', 'price', 'cost')) {
    return {
      text: "I'd love to hear about it. I don't talk rates or dates here, so email me with what you're building.",
      mood: 'excited',
      links: [{ label: `Email ${EMAIL}`, href: `mailto:${EMAIL}` }],
    };
  }

  if (has(q, 'offline', 'privacy', 'private', 'on-device', 'llm', 'ai')) {
    const viko = k.projects.find((p) => /viko/i.test(p.title));
    return {
      text: "That's VikoChat: a chat app where the model runs on your phone, so nothing leaves it.",
      mood: 'excited',
      links: viko ? [projectLink(viko)] : [{ label: 'See projects', href: '/projects' }],
    };
  }

  if (has(q, 'build', 'project', 'app', 'work on', 'portfolio', 'made')) {
    const top = k.projects.slice(0, 3);
    return {
      text: top.length
        ? `Right now: ${top.map((p) => p.title).join(', ')}. Pick one and I'll take you there.`
        : 'Mobile apps, mostly Flutter and Swift. Have a look at the projects.',
      mood: 'excited',
      links: top.length ? top.map(projectLink) : [{ label: 'Projects', href: '/projects' }],
    };
  }

  if (has(q, 'blog', 'post', 'write', 'article', 'log', 'read')) {
    const latest = k.posts[0];
    return latest
      ? {
          text: `Latest one: "${latest.title}". ${latest.excerpt ?? ''}`.trim(),
          mood: 'happy',
          links: [{ label: 'Read it', href: `/log/${latest.slug}` }, { label: 'All logs', href: '/logs' }],
        }
      : { text: 'The logs are where I write things down.', links: [{ label: 'Logs', href: '/logs' }] };
  }

  if (has(q, 'experience', 'years', 'stack', 'flutter', 'swift', 'skills', 'background', 'tech')) {
    return {
      text: '12+ years in mobile. Flutter is home, Swift when it has to be native, plus the backend to support it.',
      mood: 'happy',
      links: [{ label: 'About me', href: '/about' }, { label: 'Stack', href: '/#tech-stack' }],
    };
  }

  if (has(q, 'youtube', 'video', 'channel')) {
    return {
      text: 'I break down how I build things on YouTube.',
      mood: 'happy',
      links: [{ label: 'YouTube', href: 'https://youtube.com/@Knwar_dev' }],
    };
  }

  if (has(q, 'contact', 'email', 'reach', 'talk')) {
    return { text: `Easiest is email: ${EMAIL}.`, links: [{ label: 'Email', href: `mailto:${EMAIL}` }] };
  }

  if (has(q, 'surprise', 'fun', 'joke', 'random')) return { text: pick(SURPRISES), mood: 'happy' };

  return {
    text: "That one's beyond my tiny brain for now. Try asking about my apps, or email the real me.",
    mood: 'thinking',
    links: [{ label: 'Projects', href: '/projects' }, { label: 'Email', href: `mailto:${EMAIL}` }],
  };
}
