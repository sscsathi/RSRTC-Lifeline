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
  'abu-road': ['abu road', 'aburoad', 'आबू रोड', 'आबूरोड'],
  'agra-idgah': ['agra', 'idgah', 'आगरा', 'ईदगाह'],
  ajmer: ['ajmer', 'अजमेर'],
  alwar: ['alwar', 'अलवर'],
  anupgarh: ['anupgarh', 'अनूपगढ़'],
  balotra: ['balotra', 'बालोतरा'],
  banswara: ['banswara', 'बांसवाड़ा'],
  baran: ['baran', 'बारां'],
  barmer: ['barmer', 'बाड़मेर'],
  beawar: ['beawar', 'ब्यावर'],
  bharatpur: ['bharatpur', 'lohagarh', 'भरतपुर', 'लोहागढ़'],
  bhilwara: ['bhilwara', 'भीलवाड़ा'],
  bikaner: ['bikaner', 'बीकानेर'],
  bundi: ['bundi', 'बूंदी'],
  chandigarh: ['chandigarh', 'चंडीगढ़'],
  chittorgarh: ['chittorgarh', 'chittor', 'चित्तौड़गढ़', 'चित्तौड़'],
  churu: ['churu', 'चूरू'],
  dausa: ['dausa', 'दौसा'],
  deeg: ['deeg', 'dig', 'डीग'],
  delhi: ['delhi', 'dilli', 'new delhi', 'isbt', 'दिल्ली', 'नई दिल्ली'],
  dholpur: ['dholpur', 'धौलपुर'],
  'didwana-kuchaman': ['didwana', 'kuchaman', 'डीडवाना', 'कुचामन'],
  dudu: ['dudu', 'दूदू'],
  dungarpur: ['dungarpur', 'डूंगरपुर'],
  'gangapur-city': ['gangapur', 'gangapur city', 'गंगापुर', 'गंगापुर सिटी'],
  'gurugram-iffco-chowk-bus-stand': ['gurugram', 'gurgaon', 'गुरुग्राम', 'गुड़गांव'],
  gwalior: ['gwalior', 'ग्वालियर'],
  hanumangarh: ['hanumangarh', 'हनुमानगढ़'],
  'hindaun-city': ['hindaun', 'hindaun city', 'हिंडौन'],
  indore: ['indore', 'इंदौर'],
  'jaipur-sindhi-camp': ['jaipur', 'jaypur', 'sindhi camp', 'जयपुर', 'सिंधी कैंप'],
  'jaipur-rural': ['jaipur rural', 'जयपुर ग्रामीण'],
  jaisalmer: ['jaisalmer', 'जैसलमेर'],
  jalore: ['jalore', 'जालोर'],
  jhalawar: ['jhalawar', 'झालावाड़'],
  jhunjhunu: ['jhunjhunu', 'झुंझुनू'],
  jodhpur: ['jodhpur', 'जोधपुर'],
  'jodhpur-rural': ['jodhpur rural', 'जोधपुर ग्रामीण'],
  karauli: ['karauli', 'करौली'],
  kekri: ['kekri', 'केकड़ी'],
  'khairthal-tijara': ['khairthal', 'tijara', 'खैरथल', 'तिजारा'],
  khetri: ['khetri', 'खेतड़ी'],
  kota: ['kota', 'कोटा'],
  'kotputli-behror': ['kotputli', 'behror', 'कोटपूतली', 'बहरोड़'],
  lucknow: ['lucknow', 'लखनऊ'],
  mathura: ['mathura', 'मथुरा'],
  nagaur: ['nagaur', 'नागौर'],
  nathdwara: ['nathdwara', 'नाथद्वारा'],
  'neem-ka-thana': ['neem ka thana', 'नीम का थाना'],
  pali: ['pali', 'पाली'],
  phalodi: ['phalodi', 'फलोदी'],
  pilani: ['pilani', 'पिलानी'],
  pratapgarh: ['pratapgarh', 'प्रतापगढ़'],
  rajsamand: ['rajsamand', 'राजसमंद'],
  salumber: ['salumber', 'सलूंबर'],
  sanchore: ['sanchore', 'सांचौर'],
  'sawai-madhopur': ['sawai madhopur', 'सवाई माधोपुर'],
  shahpura: ['shahpura', 'शाहपुरा'],
  sikar: ['sikar', 'सीकर'],
  sirohi: ['sirohi', 'सिरोही'],
  'sri-ganganagar': ['sri ganganagar', 'ganganagar', 'श्री गंगानगर', 'गंगानगर'],
  suratgarh: ['suratgarh', 'सूरतगढ़'],
  tonk: ['tonk', 'टोंक'],
  udaipur: ['udaipur', 'उदयपुर'],
};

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
      // Use boundary-safe check for Latin words; substring match for Devanagari
      const isLatin = /^[a-z0-9\s-]+$/i.test(alias);
      const pattern = isLatin
        ? new RegExp(`(?:^|[^a-z0-9])(${escapeRegExp(alias)})(?=$|[^a-z0-9])`, 'i')
        : new RegExp(`(${escapeRegExp(alias)})`, 'i');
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
  if (/(pehli|pahli|first|earliest|subah ki pehli|पहली|प्रथम)/i.test(text)) {
    return 'first';
  }
  if (/(last|aakhri|akhiri|aakhiri|antim|आखिरी|अंतिम|लास्ट)/i.test(text)) {
    return 'last';
  }
  if (/(agli|agla|next|upcoming|abhi|kab hai|kab milegi|अगली|अगला|अभी|कब है|कब मिलेगी|नेक्स्ट)/i.test(text)) {
    return 'next';
  }
  return 'all';
}

function detectBusFilter(text: string): BusFilterOption {
  if (/(volvo|वोल्वो)/i.test(text)) return 'Volvo AC';
  if (/(sleeper|स्लीपर)/i.test(text)) return 'Sleeper';
  if (/(deluxe|डीलक्स)/i.test(text)) return 'Deluxe';
  if (/(ordinary|साधारण|लोकल|local)/i.test(text)) return 'Ordinary';
  if (/(express|एक्सप्रेस)/i.test(text)) return 'Express';
  return 'All';
}

function detectDayOffset(text: string): 0 | 1 {
  if (/(^|[^a-z0-9])(kal|tomorrow|कल)($|[^a-z0-9])/i.test(text)) {
    return 1;
  }
  return 0;
}

export function parseHinglishBusQuery(rawText: string): ParsedBusQuery {
  const normalized = rawText.trim().toLowerCase().replace(/\s+/g, ' ');
  const mentions = findCityMentions(normalized);
  const intent = detectIntent(normalized);
  const busFilter = detectBusFilter(normalized);
  const dayOffset = detectDayOffset(normalized);

  let fromCity: CityHub | null = null;
  let toCity: CityHub | null = null;

  if (mentions.length >= 2) {
    // Check explicit "to <A> from <B>" reversal pattern in English
    const first = mentions[0];
    const second = mentions[1];
    const between = normalized.slice(first.index + first.length, second.index);
    const beforeFirst = normalized.slice(0, first.index);

    if (
      /\bfrom\b/i.test(between) &&
      (/\bto\b/i.test(beforeFirst) || /\bfor\b/i.test(beforeFirst))
    ) {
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
      /^(se|से|from)\b/i.test(after) || /\b(from)$/i.test(before);
    const isDestMarker =
      /^(ke liye|ki|ko|tak|jaane|jane|के लिए|को|तक|जाने)/i.test(after) ||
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
    rawText: rawText.trim(),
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
