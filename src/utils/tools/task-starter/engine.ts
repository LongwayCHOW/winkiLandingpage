/**
 * Task Starter rule engine (front-end, synchronous, no AI).
 * Matches input against the category library, extracts the core verb phrase,
 * renders a 5-rung ladder, and self-validates against the §3 hard rules.
 */
import { CATEGORIES, SHARED, PERMISSION_WORDS, SLOT_META, type Category } from './rules';

export interface Rung {
  slot: string;
  text: string;
  timing: string;
  optional: boolean;
}

export interface StarterResult {
  task: string;
  categoryId: number;
  categorySlug: string;
  checkup: string;
  doneWhen: string;
  rungs: Rung[];
  pitfall: string;
  unstick: string;
  reward: string;
  encouragement: string;
}

/**
 * Symmetric coarse stemmer: inflections and spelling variants of the same word
 * converge on one token (clean/cleaning/cleans, study/studies, organise/organize).
 * Applied to BOTH input and triggers so matching stays word-boundary safe — this
 * is what prevents false hits like "pr" inside "prepare" or "art" inside "start".
 */
/** Bare stems produced by stripping -ing/-ed that must map back to the base verb. */
const STEM_FIX: Record<string, string> = {
  mov: 'move',
  mak: 'make',
  tak: 'take',
  com: 'come',
  giv: 'give',
  hav: 'have',
  writ: 'write',
  prepar: 'prepare',
};

const stemWord = (word: string): string => {
  let w = word.toLowerCase();
  if (w.length <= 3) return w;
  w = w.replace(/ies$/, 'y').replace(/ied$/, 'y');
  w = w
    .replace(/isation$/, 'ize')
    .replace(/ization$/, 'ize')
    .replace(/ising$/, 'ize')
    .replace(/izing$/, 'ize')
    .replace(/ised$/, 'ize')
    .replace(/ized$/, 'ize');
  if (w.length > 5) w = w.replace(/(ing|ed)$/, '');
  // Strip plural BEFORE collapsing doubled letters so "bill" and "bills" converge
  // (both -> "bill"). 'l' is excluded because it is doubled legitimately in words
  // like "bill"/"fill" and collapsing it would break noun matching.
  if (w.length > 4 && /[^s]s$/.test(w) && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1); // chores -> chore
  w = w.replace(/([bdfgmnprt])\1$/, '$1'); // running -> runn -> run, stopped -> stop
  w = w.replace(/(iz|is)e$/, 'iz'); // organise/organize -> organiz
  // Silent-e verbs: removing -ing/-ed leaves a bare stem (moving -> mov,
  // making -> mak) that never equals the base form (move, make). Pin the few
  // families the strip cannot reconcile back to their base form.
  w = STEM_FIX[w] ?? w;
  return w;
};

const tokenize = (phrase: string): string[] =>
  phrase
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(stemWord);

/** Weak verbs that mark the start of the core verb phrase. */
const VERB_HINTS = [
  'clean',
  'tidy',
  'organize',
  'study',
  'revise',
  'review',
  'memorize',
  'write',
  'draft',
  'fill',
  'open',
  'build',
  'fix',
  'debug',
  'refactor',
  'ship',
  'sketch',
  'ship',
  'workout',
  'train',
  'run',
  'jog',
  'walk',
  'stretch',
  'sleep',
  'pack',
  'move',
  'label',
  'file',
  'pay',
  'book',
  'reserve',
  'schedule',
  'delete',
  'backup',
  'reply',
  'answer',
  'call',
  'text',
  'apologize',
  'plan',
  'check',
  'compare',
  'buy',
  'cancel',
  'cook',
  'prep',
  'learn',
  'practice',
  'journal',
  'meditate',
  'read',
  'update',
  'rewrite',
  'send',
  'submit',
  'start',
  'do',
  'finish',
  'make',
  'draw',
  'paint',
  'edit',
  'record',
  'wash',
  'fold',
  'iron',
  'water',
  'sort',
  'archive',
  'unsubscribe',
  'research',
  'apply',
];

export interface MatchResult {
  category: Category;
  /** Longest matched trigger (used for GA4 param). */
  trigger: string;
}

/**
 * Generic single verbs that describe intent but not the domain. They must never
 * beat a specific object noun ("clean my inbox" -> inbox, not cleaning).
 */
const GENERIC_VERBS = new Set(
  [
    'do',
    'make',
    'start',
    'finish',
    'get',
    'deal',
    'go',
    'work',
    'handle',
    'check',
    'fix',
    'clean',
    'tidy',
    'sort',
    'write',
    'read',
    'plan',
    'prepare',
    'update',
    'open',
    'review',
    'fill',
    'send',
    'call',
    'buy',
    'pay',
    'find',
    'put',
    'take',
    'look',
  ].map(stemWord)
);

export function matchCategory(input: string): MatchResult | null {
  const tokens = tokenize(input);
  if (!tokens.length) return null;
  const tokenSet = new Set(tokens);

  let best: MatchResult | null = null;
  let bestScore = -Infinity;

  for (const category of CATEGORIES) {
    for (const trigger of category.triggers) {
      const tTokens = tokenize(trigger);
      if (!tTokens.length) continue;
      // Word-boundary safe: every trigger token must exist as a whole input token.
      if (!tTokens.every((t) => tokenSet.has(t))) continue;

      // Prefer multi-word (specific) triggers and longer words over generic verbs.
      const score = tTokens.length * 1000 + tTokens.reduce((a, t) => a + t.length, 0);
      const penalty = tTokens.length === 1 && GENERIC_VERBS.has(tTokens[0]) ? 1500 : 0;

      if (score - penalty > bestScore) {
        bestScore = score - penalty;
        best = { category, trigger };
      }
    }
  }
  return best;
}

/** §5 task-object extraction: core verb phrase, capped. */
export function extractTask(input: string): string {
  let task = input.trim().replace(/[.!?，。！？;；]+$/, '');
  if (!task) return '';

  // Prefer the last verb group: "finally clean out my garage and call mom" -> "clean out my garage and call mom".
  const verbStems = VERB_HINTS.map(stemWord);
  const words = task.split(/\s+/);
  let verbIndex = -1;
  for (let i = words.length - 1; i >= 0; i--) {
    const s = stemWord(words[i]);
    if (verbStems.some((v) => s.startsWith(v))) {
      verbIndex = i;
      break;
    }
  }
  if (verbIndex > 0) task = words.slice(verbIndex).join(' ');

  // Cap at 12 words, drop trailing conjunctions.
  const phrase = task.split(/\s+/).slice(0, 12);
  while (phrase.length && /^(and|or|but|to)$/i.test(phrase[phrase.length - 1])) phrase.pop();
  task = phrase.join(' ');

  return task.slice(0, 50);
}

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const countWords = (s: string) => s.trim().split(/\s+/).length;

/** Validate a rendered rung batch against §3 hard rules. */
function validBatch(rungTexts: string[]): boolean {
  return rungTexts.every((text, i) => {
    // {task} always renders as "it" — raw task text never parses inside a template sentence.
    const stripped = text.replace(/\{task\}/g, 'it');
    if (countWords(stripped) > 14) return false; // ≤12 words + small tolerance for {task} expansion
    if (i === 3 && !PERMISSION_WORDS.some((w) => stripped.toLowerCase().includes(w))) return false;
    return true;
  });
}

function fill(template: string): string {
  return template.replace(/\{task\}/g, 'it').replace(/\{year\}/g, String(new Date().getFullYear()));
}

/**
 * Generate a full result. Category 28 (fallback) is intentionally NOT matched in v1 —
 * it is the v2 AI output format reference; unmatched input shows the "still learning" message.
 */
export function generate(category: Category, task: string): StarterResult | null {
  if (!task) return null;

  // Try a few times to satisfy the hard rules (templates are pre-vetted, this is a safety net).
  for (let attempt = 0; attempt < 3; attempt++) {
    const chosen = category.rungs.map((alts) => pick(alts));
    if (!validBatch(chosen)) continue;

    const rungs: Rung[] = chosen.map((text, i) => ({
      slot: `S${i + 1}`,
      text: fill(text),
      timing: SLOT_META[i].timing,
      optional: SLOT_META[i].optional,
    }));

    return {
      task,
      categoryId: category.id,
      categorySlug: category.slug,
      checkup: category.checkup,
      doneWhen: category.doneWhen,
      rungs,
      pitfall: category.pitfall,
      unstick: pick(SHARED.unstick),
      reward: pick(SHARED.reward),
      encouragement: pick(SHARED.encouragement),
    };
  }
  return null;
}

/** One-shot API used by the page: input string -> result or null (no match). */
export function breakdown(input: string): StarterResult | null {
  const match = matchCategory(input);
  if (!match) return null;
  const task = extractTask(input);
  return generate(match.category, task);
}

/** Plain-text rendering used for "Copy all" and the email body. */
export function renderText(result: StarterResult): string {
  const lines: string[] = [];
  lines.push(`🩺 Task checkup: ${result.checkup} — that's not laziness.`);
  lines.push('Starter ladder — finish Rung 1 and today is a win');
  result.rungs.forEach((r, i) => {
    lines.push(`${i + 1}. ${r.text}  ${r.timing}${r.optional ? ' (optional)' : ''}`);
  });
  lines.push(`✅ Done when: ${result.doneWhen}`);
  lines.push(`⚠️ Watch out: ${result.pitfall}`);
  lines.push(`🆘 Stuck? Try: ${result.unstick}`);
  lines.push(`🎁 After any rung, treat yourself: ${result.reward}`);
  lines.push(`💬 ${result.encouragement}`);
  return lines.join('\n');
}
