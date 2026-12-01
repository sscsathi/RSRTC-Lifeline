import { BusFilterOption, CITY_HUBS, CityHub } from '../data/rsrtcData';

export type QueryIntent = 'all' | 'next' | 'first' | 'last';

export interface ParsedBusQuery {
  fromCity: CityHub | null;
  toCity: CityHub | null;
  intent: QueryIntent;
  busFilter: BusFilterOption;
  dayOffset: 0 | 1;
  rawText: string;
}

const CITY_ALIASES: Record<string, string[]> = {
  'abu-road': ['abu road', 'aburoad'],
  'agra-idgah': ['agra', 'idgah'],
  ajmer: ['ajmer'],
  alwar: ['alwar', 'alvar', 'alavar'],
  anupgarh: ['anupgarh'],
  balotra: ['balotra'],
  banswara: ['banswara'],
  baran: ['baran'],
  barmer: ['barmer'],
  beawar: ['beawar'],
  bharatpur: ['bharatpur', 'bharat pur', 'bharathpur', 'bharatapur', 'lohagarh'],
  bhilwara: ['bhilwara'],
  bikaner: ['bikaner'],
  bundi: ['bundi'],
  chandigarh: ['chandigarh'],
  chittorgarh: ['chittorgarh', 'chittor'],
  churu: ['churu'],
  dausa: ['dausa'],
  deeg: ['deeg', 'dig', 'theek', 'thik', 'deep', 'deek', 'digh', 'deag'],
  delhi: ['delhi', 'dilli', 'dillee', 'new delhi', 'isbt', 'kashmere gate', 'dhaula kuan'],
  dholpur: ['dholpur'],
  'didwana-kuchaman': ['didwana', 'kuchaman'],
  dudu: ['dudu'],
  dungarpur: ['dungarpur'],
  'gangapur-city': ['gangapur', 'gangapur city'],
  'gurugram-iffco-chowk-bus-stand': ['gurugram', 'gurgaon', 'iffco chowk'],
  gwalior: ['gwalior'],
  hanumangarh: ['hanumangarh'],
  'hindaun-city': ['hindaun', 'hindaun city'],
  indore: ['indore'],
  'jaipur-sindhi-camp': ['jaipur', 'jaypur', 'jayapur', 'jaipoor', 'sindhi camp'],
  'jaipur-rural': ['jaipur rural'],
  jaisalmer: ['jaisalmer'],
  jalore: ['jalore'],
  jhalawar: ['jhalawar'],
  jhunjhunu: ['jhunjhunu'],
  jodhpur: ['jodhpur'],
  'jodhpur-rural': ['jodhpur rural'],
  karauli: ['karauli'],
  kekri: ['kekri'],
  'khairthal-tijara': ['khairthal', 'tijara'],
  khetri: ['khetri'],
  kota: ['kota'],
  'kotputli-behror': ['kotputli', 'behror'],
  lucknow: ['lucknow'],
  mathura: ['mathura', 'matura', 'mathoora'],
  nagaur: ['nagaur'],
  nathdwara: ['nathdwara'],
  'neem-ka-thana': ['neem ka thana'],
  pali: ['pali'],
  phalodi: ['phalodi'],
  pilani: ['pilani'],
  pratapgarh: ['pratapgarh'],
  rajsamand: ['rajsamand'],
  salumber: ['salumber'],
  sanchore: ['sanchore'],
  'sawai-madhopur': ['sawai madhopur'],
  shahpura: ['shahpura'],
  sikar: ['sikar'],
  sirohi: ['sirohi'],
  'sri-ganganagar': ['sri ganganagar', 'ganganagar'],
  suratgarh: ['suratgarh'],
  tonk: ['tonk'],
  udaipur: ['udaipur'],
};

const DEVANAGARI_CONSONANTS: Record<string, string> = {
  '\u0915': 'k', '\u0916': 'kh', '\u0917': 'g', '\u0918': 'gh', '\u0919': 'n',
  '\u091a': 'ch', '\u091b': 'chh', '\u091c': 'j', '\u091d': 'jh', '\u091e': 'n',
  '\u091f': 't', '\u0920': 'th', '\u0921': 'd', '\u0922': 'dh', '\u0923': 'n',
  '\u0924': 't', '\u0925': 'th', '\u0926': 'd', '\u0927': 'dh', '\u0928': 'n',
  '\u092a': 'p', '\u092b': 'ph', '\u092c': 'b', '\u092d': 'bh', '\u092e': 'm',
  '\u092f': 'y', '\u0930': 'r', '\u0932': 'l', '\u0935': 'v', '\u0936': 'sh',
  '\u0937': 'sh', '\u0938': 's', '\u0939': 'h',
  '\u0958': 'q', '\u0959': 'kh', '\u095a': 'g', '\u095b': 'z', '\u095c': 'd',
  '\u095d': 'dh', '\u095e': 'f', '\u095f': 'y',
};

const DEVANAGARI_VOWELS: Record<string, string> = {
  '\u0905': 'a', '\u0906': 'aa', '\u0907': 'i', '\u0908': 'ee', '\u0909': 'u',
  '\u090a': 'oo', '\u090f': 'e', '\u0910': 'ai', '\u0913': 'o', '\u0914': 'au',
};

const DEVANAGARI_MATRAS: Record<string, string> = {
  '\u093e': 'a', '\u093f': 'i', '\u0940': 'ee', '\u0941': 'u', '\u0942': 'oo',
  '\u0947': 'e', '\u0948': 'ai', '\u094b': 'o', '\u094c': 'au', '\u094d': '',
  '\u093c': '', '\u0902': 'n', '\u0901': 'n', '\u0903': 'h',
};

const PHONETIC_CITY_CORRECTIONS: Array<{ pattern: RegExp; replacement: string }> = [
  // Common en-IN speech recognition mishearings for Deeg (always Deeg, Rajasthan)
  {
    pattern: /(^|[^a-z0-9])(?:theek|thik|dig|deep|deek|digh|deag|deeg)(?=$|[^a-z0-9])/gi,
    replacement: '$1Deeg',
  },
  // Common phonetic variations for Rajasthan & NCR cities
  {
    pattern: /(^|[^a-z0-9])(?:alwar|alvar|alavar)(?=$|[^a-z0-9])/gi,
    replacement: '$1Alwar',
  },
  {
    pattern: /(^|[^a-z0-9])(?:mathura|matura|mathoora)(?=$|[^a-z0-9])/gi,
    replacement: '$1Mathura',
  },
  {
    pattern: /(^|[^a-z0-9])(?:bharat\s+pur|bharatpur|bharathpur|bharatapur)(?=$|[^a-z0-9])/gi,
    replacement: '$1Bharatpur',
  },
  {
    pattern: /(^|[^a-z0-9])(?:jaipur|jaypur|jayapur|jaipoor)(?=$|[^a-z0-9])/gi,
    replacement: '$1Jaipur',
  },
  {
    pattern: /(^|[^a-z0-9])(?:new\s+dilli|new\s+delhi)(?=$|[^a-z0-9])/gi,
    replacement: '$1New Delhi',
  },
  {
    pattern: /(^|[^a-z0-9])(?:delhi|dilli|dillee)(?=$|[^a-z0-9])/gi,
    replacement: '$1Delhi',
  },
];

/**
 * Ensures voice transcripts and query text always output strictly in English/Latin letters
 * (converting any stray Devanagari script into Romanized Latin characters).
 */
export function toLatinQueryText(rawText: string): string {
  const input = rawText.trim();
  if (!/[\u0900-\u097F]/.test(input)) {
    return input.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  let out = '';
  const chars = Array.from(input);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (DEVANAGARI_VOWELS[ch]) {
      out += DEVANAGARI_VOWELS[ch];
    } else if (DEVANAGARI_CONSONANTS[ch]) {
      out += DEVANAGARI_CONSONANTS[ch];
      const next = chars[i + 1];
      const nextIsMatra = next && DEVANAGARI_MATRAS[next] !== undefined;
      const nextIsWordEnd = !next || /\s/.test(next);
      if (!nextIsMatra && !nextIsWordEnd) {
        out += 'a';
      }
    } else if (DEVANAGARI_MATRAS[ch] !== undefined) {
      out += DEVANAGARI_MATRAS[ch];
    } else if (/[\x20-\x7E]/.test(ch)) {
      out += ch;
    } else {
      out += ' ';
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Normalizes common Indian-English speech recognition mishearings and phonetic
 * spelling variations (especially for Deeg -> "Deeg") in both display text and matching.
 */
export function normalizeBusQueryPhonetics(rawText: string): string {
  const preNormalized = rawText.replace(/डीग\u093c?/g, ' Deeg ');
  let text = toLatinQueryText(preNormalized);
  if (!text) return '';

  for (const rule of PHONETIC_CITY_CORRECTIONS) {
    text = text.replace(rule.pattern, rule.replacement);
  }

  return text.replace(/\s+/g, ' ').trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface CityMention {
  city: CityHub;
  index: number;
  length: number;
  matchedAlias: string;
}

function findCityMentions(normalizedText: string): CityMention[] {
  const mentions: CityMention[] = [];

  for (const city of CITY_HUBS) {
    const aliases = new Set<string>([
      city.name.toLowerCase(),
      city.district.toLowerCase(),
      ...(CITY_ALIASES[city.id] ?? []),
    ]);

    // Prefer longest aliases first so "jaipur rural" wins over "jaipur"
    const sortedAliases = Array.from(aliases).sort((a, b) => b.length - a.length);

    let bestForCity: CityMention | null = null;
    for (const alias of sortedAliases) {
      if (!alias || alias.length < 2) continue;
      const pattern = new RegExp(
        `(?:^|[^a-z0-9])(${escapeRegExp(alias)})(?=$|[^a-z0-9])`,
        'i'
      );
      const match = pattern.exec(normalizedText);
      if (match) {
        const idx = match.index + (match[0].length - match[1].length);
        if (
          !bestForCity ||
          idx < bestForCity.index ||
          (idx === bestForCity.index && alias.length > bestForCity.length)
        ) {
          bestForCity = {
            city,
            index: idx,
            length: match[1].length,
            matchedAlias: match[1],
          };
        }
      }
    }

    if (bestForCity) {
      mentions.push(bestForCity);
    }
  }

  // Sort by position in text, then longer match first, and remove overlapping spans
  mentions.sort((a, b) => a.index - b.index || b.length - a.length);
  const nonOverlapping: CityMention[] = [];
  for (const m of mentions) {
    const overlaps = nonOverlapping.some(
      (existing) =>
        m.index < existing.index + existing.length &&
        m.index + m.length > existing.index
    );
    if (!overlaps) {
      nonOverlapping.push(m);
    }
  }

  return nonOverlapping;
}

function detectIntent(text: string): QueryIntent {
  if (/(pehli|pahli|first|earliest|subah ki pehli|morning first)/i.test(text)) {
    return 'first';
  }
  if (/(last|aakhri|akhiri|aakhiri|antim|final bus)/i.test(text)) {
    return 'last';
  }
  if (/(agli|agla|next|upcoming|abhi|kab hai|kab milegi|when is)/i.test(text)) {
    return 'next';
  }
  return 'all';
}

function detectBusFilter(text: string): BusFilterOption {
  if (/\bvolvo\b/i.test(text)) return 'Volvo AC';
  if (/\bsleeper\b/i.test(text)) return 'Sleeper';
  if (/\bdeluxe\b/i.test(text)) return 'Deluxe';
  if (/\b(ordinary|local)\b/i.test(text)) return 'Ordinary';
  if (/\bexpress\b/i.test(text)) return 'Express';
  return 'All';
}

function detectDayOffset(text: string): 0 | 1 {
  if (/(^|[^a-z0-9])(kal|tomorrow)($|[^a-z0-9])/i.test(text)) {
    return 1;
  }
  return 0;
}

export function parseHinglishBusQuery(rawText: string): ParsedBusQuery {
  const cleanLatin = normalizeBusQueryPhonetics(rawText);
  const normalized = cleanLatin.toLowerCase();
  const mentions = findCityMentions(normalized);
  const intent = detectIntent(normalized);
  const busFilter = detectBusFilter(normalized);
  const dayOffset = detectDayOffset(normalized);

  let fromCity: CityHub | null = null;
  let toCity: CityHub | null = null;

  if (mentions.length >= 2) {
    const first = mentions[0];
    const second = mentions[1];
    const between = normalized.slice(first.index + first.length, second.index);
    const beforeFirst = normalized.slice(0, first.index);
    const afterSecond = normalized.slice(second.index + second.length);

    const isEnglishReversed =
      !/\bfrom\b/i.test(beforeFirst) && /\bfrom\b/i.test(between);
    const isHinglishReversed =
      /\b(ke liye|ki|ko|for|to)\b/i.test(between) && /^\s*se\b/i.test(afterSecond);

    if (isEnglishReversed || isHinglishReversed) {
      fromCity = second.city;
      toCity = first.city;
    } else {
      fromCity = first.city;
      toCity = second.city;
    }
  } else if (mentions.length === 1) {
    const only = mentions[0];
    const after = normalized.slice(only.index + only.length).trim();
    const before = normalized.slice(0, only.index).trim();

    const isOriginMarker =
      /^(se|from|to)\b/i.test(after) || /\b(from)$/i.test(before);
    const isDestMarker =
      /^(ke liye|ki|ko|tak|jaane|jane)\b/i.test(after) ||
      /\b(to|for|towards)$/i.test(before);

    if (isOriginMarker && !isDestMarker) {
      fromCity = only.city;
    } else {
      toCity = only.city;
    }
  }

  return {
    fromCity,
    toCity,
    intent,
    busFilter,
    dayOffset,
    rawText: cleanLatin,
  };
}

export function getIstNow(): { istDateIso: string; istMinutes: number } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute'));
  return {
    istDateIso: `${year}-${month}-${day}`,
    istMinutes: hour * 60 + minute,
  };
}

export function formatMinutesRemaining(diffMins: number): string {
  if (diffMins <= 0) return 'Departing now';
  if (diffMins < 60) return `in ${diffMins}m`;
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return mins > 0 ? `in ${hours}h ${mins}m` : `in ${hours}h`;
}
