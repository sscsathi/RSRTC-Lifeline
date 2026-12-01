import React, { useState, useRef, useEffect } from 'react';
import {
  Building2,
  MapPin,
  ArrowUpDown,
  Calendar,
  Search,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  Mic,
  MicOff,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CITY_HUBS,
  CityHub,
  BusFilterOption,
  formatIsoDateParts,
  shiftIsoDate,
  findCityById,
} from '../data/rsrtcData';
import {
  QueryIntent,
  parseHinglishBusQuery,
  normalizeBusQueryPhonetics,
} from '../utils/hinglishQueryParser';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  0: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

const BUS_FILTERS: BusFilterOption[] = [
  'All',
  'Ordinary',
  'Express',
  'Deluxe',
  'Volvo AC',
  'Sleeper',
];

interface SearchWidgetProps {
  fromId: string;
  toId: string;
  dateIso: string;
  todayIso: string;
  busFilter: BusFilterOption;
  onChangeFrom: (id: string) => void;
  onChangeTo: (id: string) => void;
  onSwapCities: () => void;
  onChangeDate: (iso: string) => void;
  onChangeBusFilter: (filter: BusFilterOption) => void;
  onSearch: (intent?: QueryIntent) => void;
  onSmartQuerySearch: (
    fromId: string,
    toId: string,
    dateIso: string,
    filter: BusFilterOption,
    intent: QueryIntent
  ) => void;
}

export const SearchWidget: React.FC<SearchWidgetProps> = ({
  fromId,
  toId,
  dateIso,
  todayIso,
  busFilter,
  onChangeFrom,
  onChangeTo,
  onSwapCities,
  onChangeDate,
  onChangeBusFilter,
  onSearch,
  onSmartQuerySearch,
}) => {
  const [openDropdown, setOpenDropdown] = useState<'from' | 'to' | 'calendar' | null>(null);
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [swapTurns, setSwapTurns] = useState(0);
  const [smartQuery, setSmartQuery] = useState('');
  const [pendingIntent, setPendingIntent] = useState<QueryIntent>('all');
  const [queryFeedback, setQueryFeedback] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [validationError, setValidationError] = useState<{
    message: string;
    missingFrom: boolean;
    missingTo: boolean;
  } | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const [y, m] = dateIso.split('-').map(Number);
    const now = new Date();
    return {
      year: Number.isFinite(y) ? y : now.getFullYear(),
      month: Number.isFinite(m) ? m - 1 : now.getMonth(),
    };
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const fromCity = findCityById(fromId);
  const toCity = findCityById(toId);
  const dateParts = formatIsoDateParts(dateIso);
  const todayParts = formatIsoDateParts(todayIso);
  const tomorrowIso = shiftIsoDate(todayIso, 1);
  const tomorrowParts = formatIsoDateParts(tomorrowIso);

  useEffect(() => {
    const [y, m] = dateIso.split('-').map(Number);
    if (Number.isFinite(y) && Number.isFinite(m)) {
      setCalendarMonth({ year: y, month: m - 1 });
    }
  }, [dateIso]);

  useEffect(() => {
    setValidationError(null);
  }, [fromId, toId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore cleanup errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const handleSwapClick = () => {
    setSwapTurns((t) => t + 1);
    onSwapCities();
    setOpenDropdown(null);
  };

  const filterCities = (query: string, excludeId?: string): CityHub[] => {
    const rawQ = query.trim().toLowerCase();
    const normalizedQ = normalizeBusQueryPhonetics(query).trim().toLowerCase();
    return CITY_HUBS.filter((city) => {
      if (excludeId && city.id === excludeId) return false;
      if (!rawQ) return true;
      const matchesRaw =
        city.name.toLowerCase().includes(rawQ) ||
        city.stand.toLowerCase().includes(rawQ) ||
        city.code.toLowerCase().includes(rawQ);
      if (matchesRaw) return true;
      if (normalizedQ && normalizedQ !== rawQ) {
        return (
          city.name.toLowerCase().includes(normalizedQ) ||
          city.stand.toLowerCase().includes(normalizedQ) ||
          city.code.toLowerCase().includes(normalizedQ)
        );
      }
      return false;
    });
  };

  const handleSelectCity = (field: 'from' | 'to', city: CityHub) => {
    if (field === 'from') {
      if (toId && city.id === toId) {
        onSwapCities();
      } else {
        onChangeFrom(city.id);
      }
      setFromQuery('');
    } else {
      if (fromId && city.id === fromId) {
        onSwapCities();
      } else {
        onChangeTo(city.id);
      }
      setToQuery('');
    }
    setValidationError(null);
    setOpenDropdown(null);
  };

  const handleSearchClick = () => {
    const missingFrom = !fromCity;
    const missingTo = !toCity;

    if (missingFrom && missingTo) {
      setValidationError({
        message: 'Please select both departure and destination cities before searching.',
        missingFrom: true,
        missingTo: true,
      });
      return;
    }
    if (missingFrom) {
      setValidationError({
        message: 'Please select a departure city / bus stand in Leaving From.',
        missingFrom: true,
        missingTo: false,
      });
      return;
    }
    if (missingTo) {
      setValidationError({
        message: 'Please select a destination city / bus stand in Going To.',
        missingFrom: false,
        missingTo: true,
      });
      return;
    }
    if (fromCity.id === toCity.id) {
      setValidationError({
        message: 'Departure and destination cities must be different.',
        missingFrom: true,
        missingTo: true,
      });
      return;
    }

    setValidationError(null);
    const activeIntent = pendingIntent;
    setPendingIntent('all');
    onSearch(activeIntent);
  };

  const applySmartQuery = (rawInput: string) => {
    const trimmed = normalizeBusQueryPhonetics(rawInput);
    if (!trimmed) {
      setQueryFeedback(
        'Type or speak a query like "Next bus Deeg to Mathura" or "Deeg se Mathura agli bus".'
      );
      return;
    }

    setSmartQuery(trimmed);
    const parsed = parseHinglishBusQuery(trimmed);
    const targetDateIso = parsed.dayOffset === 1 ? tomorrowIso : dateIso;
    const targetFilter = parsed.busFilter;

    if (parsed.dayOffset === 1) {
      onChangeDate(tomorrowIso);
    }
    if (targetFilter !== busFilter) {
      onChangeBusFilter(targetFilter);
    }

    const intentLabel =
      parsed.intent === 'next'
        ? 'next bus'
        : parsed.intent === 'first'
        ? 'first bus'
        : parsed.intent === 'last'
        ? 'last bus'
        : null;

    if (parsed.fromCity && parsed.toCity) {
      if (parsed.fromCity.id === parsed.toCity.id) {
        setQueryFeedback('Departure and destination cities cannot be the same.');
        return;
      }
      onChangeFrom(parsed.fromCity.id);
      onChangeTo(parsed.toCity.id);
      setPendingIntent('all');
      setQueryFeedback(null);
      setValidationError(null);
      onSmartQuerySearch(
        parsed.fromCity.id,
        parsed.toCity.id,
        targetDateIso,
        targetFilter,
        parsed.intent
      );
      return;
    }

    if (parsed.toCity && !parsed.fromCity) {
      const hasExistingFromOnly = Boolean(fromId) && !toId && fromId !== parsed.toCity.id;
      if (hasExistingFromOnly) {
        onChangeTo(parsed.toCity.id);
        setPendingIntent('all');
        setQueryFeedback(null);
        setValidationError(null);
        onSmartQuerySearch(
          fromId,
          parsed.toCity.id,
          targetDateIso,
          targetFilter,
          parsed.intent
        );
        return;
      }

      onChangeTo(parsed.toCity.id);
      if (fromId === parsed.toCity.id) {
        onChangeFrom('');
      }
      setPendingIntent(parsed.intent);
      setQueryFeedback(
        `Going To set to ${parsed.toCity.name}${
          intentLabel ? ` (${intentLabel})` : ''
        }. Pick Leaving From and tap Search Buses.`
      );
      return;
    }

    if (parsed.fromCity && !parsed.toCity) {
      const hasExistingToOnly = Boolean(toId) && !fromId && toId !== parsed.fromCity.id;
      if (hasExistingToOnly) {
        onChangeFrom(parsed.fromCity.id);
        setPendingIntent('all');
        setQueryFeedback(null);
        setValidationError(null);
        onSmartQuerySearch(
          parsed.fromCity.id,
          toId,
          targetDateIso,
          targetFilter,
          parsed.intent
        );
        return;
      }

      onChangeFrom(parsed.fromCity.id);
      if (toId === parsed.fromCity.id) {
        onChangeTo('');
      }
      setPendingIntent(parsed.intent);
      setQueryFeedback(
        `Leaving From set to ${parsed.fromCity.name}${
          intentLabel ? ` (${intentLabel})` : ''
        }. Pick Going To and tap Search Buses.`
      );
      return;
    }

    setQueryFeedback(
      'Could not match city names. Try "Next bus Deeg to Mathura" or "Alwar ke liye last bus".'
    );
  };

  const handleToggleVoice = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors
      }
      setIsListening(false);
      return;
    }

    const win = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setQueryFeedback(
        'Voice input is not supported in this browser. Type your English or Hinglish query in the box.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const rawTranscript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        const latinTranscript = normalizeBusQueryPhonetics(rawTranscript);
        setIsListening(false);
        if (latinTranscript) {
          setSmartQuery(latinTranscript);
          applySmartQuery(latinTranscript);
        } else {
          setQueryFeedback('Could not understand speech. Please try again or type your query.');
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setQueryFeedback('Microphone permission denied. Please allow mic access or type your query.');
        } else if (event.error === 'no-speech') {
          setQueryFeedback('No speech detected. Tap the mic and speak clearly.');
        } else if (event.error !== 'aborted') {
          setQueryFeedback('Voice input unavailable right now. Please type your query.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setQueryFeedback(null);
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setQueryFeedback('Could not start voice input. Please type your query instead.');
    }
  };

  // Calendar grid helpers
  const firstDayOfMonth = new Date(calendarMonth.year, calendarMonth.month, 1);
  const daysInMonth = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
  const startWeekday = firstDayOfMonth.getDay();
  const monthLabel = firstDayOfMonth.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const [todayYear, todayMonthNum] = todayIso.split('-').map(Number);
  const isAtMinMonth =
    calendarMonth.year < todayYear ||
    (calendarMonth.year === todayYear && calendarMonth.month <= todayMonthNum - 1);

  const shiftCalendarMonth = (delta: number) => {
    if (delta < 0 && isAtMinMonth) return;
    const next = new Date(calendarMonth.year, calendarMonth.month + delta, 1);
    const nextYear = next.getFullYear();
    const nextMonth = next.getMonth();
    if (
      nextYear < todayYear ||
      (nextYear === todayYear && nextMonth < todayMonthNum - 1)
    ) {
      setCalendarMonth({ year: todayYear, month: todayMonthNum - 1 });
      return;
    }
    setCalendarMonth({ year: nextYear, month: nextMonth });
  };

  return (
    <section className="relative">
      {/* Curved Crimson-Magenta Hero Backdrop */}
      <div className="rsrtc-gradient pt-6 pb-28 sm:pt-9 sm:pb-32 px-4 sm:px-6 rounded-b-[28px] sm:rounded-b-[36px]">
        <div className="max-w-5xl mx-auto">
          <div className="max-w-2xl">
            <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight uppercase leading-tight [text-wrap:balance]">
              Where would you like to go?
            </h1>
            <p className="text-white/85 text-sm sm:text-base mt-1.5 font-medium">
              Safe, Reliable &amp; Fast Bus Services Across Rajasthan &amp; Beyond
            </p>
          </div>
        </div>
      </div>

      {/* Floating Search Card overlapping Hero Backdrop */}
      <div ref={containerRef} className="max-w-5xl mx-auto px-4 sm:px-6 -mt-22 sm:-mt-24">
        <div className="rsrtc-card relative px-4 pt-5 pb-11 sm:px-7 sm:pt-6 sm:pb-12">
          {/* Smart Hinglish / Hindi Text & Voice Query Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applySmartQuery(smartQuery);
            }}
            className="mb-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl border border-[#F8BBD0]/90 bg-[#FDF2F6]/70 px-3 py-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-white border border-[#F8BBD0] flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#D81B60]" strokeWidth={2.2} />
                </span>
                <input
                  type="text"
                  value={smartQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/[^\x20-\x7E]/.test(val)) {
                      const trailingSpace = val.match(/\s+$/)?.[0] ?? '';
                      const normalized = normalizeBusQueryPhonetics(val);
                      setSmartQuery(normalized ? `${normalized}${trailingSpace}` : '');
                    } else if (e.target.selectionStart === val.length && /\s$/.test(val)) {
                      const trailingSpace = val.match(/\s+$/)?.[0] ?? '';
                      const normalized = normalizeBusQueryPhonetics(val);
                      setSmartQuery(normalized ? `${normalized}${trailingSpace}` : val);
                    } else {
                      setSmartQuery(val);
                    }
                    if (queryFeedback) setQueryFeedback(null);
                  }}
                  placeholder='Ask: "Agli bus kab hai?" 🎙️'
                  aria-label="Quick English or Hinglish bus search query"
                  className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none py-1"
                />
                {smartQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSmartQuery('');
                      setPendingIntent('all');
                      setQueryFeedback(null);
                    }}
                    aria-label="Clear smart query"
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-end gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  aria-label={isListening ? 'Stop voice search' : 'Speak in English or Hinglish'}
                  title={isListening ? 'Listening... tap to stop' : 'Voice search (Indian English)'}
                  className={`min-h-[34px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    isListening
                      ? 'bg-[#D81B60] text-white shadow-sm animate-pulse'
                      : 'bg-white text-[#B0124D] border border-[#F8BBD0] hover:bg-[#FDF2F6]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" />
                      <span>Listening</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-[#D81B60]" />
                      <span className="hidden sm:inline">Speak</span>
                    </>
                  )}
                </button>
                <button
                  type="submit"
                  className="min-h-[34px] px-3.5 rounded-xl bg-[#D81B60] hover:bg-[#B0124D] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Find
                </button>
              </div>
            </div>

            {queryFeedback && (
              <p className="mt-1.5 px-1 text-xs font-medium text-[#B0124D]">
                {queryFeedback}
              </p>
            )}
          </form>

          {/* Top Inputs Grid: Responsive 1-col on mobile, 2-col on desktop with centered/right swap */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
            {/* From & To Combined Input Block */}
            <div
              className={`lg:col-span-7 relative rounded-2xl border bg-[#FAFBFD] transition-colors ${
                validationError ? 'border-[#D81B60]/55' : 'border-[#EAECEF]'
              }`}
            >
              {/* FROM Input */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setOpenDropdown(openDropdown === 'from' ? null : 'from');
                    setFromQuery('');
                  }}
                  className={`w-full min-h-[72px] px-4 py-3.5 pr-16 flex items-center gap-3.5 text-left rounded-t-2xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D81B60] ${
                    validationError?.missingFrom
                      ? 'bg-[#FDF2F6]/65 hover:bg-[#FDF2F6]/90'
                      : 'hover:bg-white/90'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FDF2F6] border border-[#FCE4EC] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-[#D81B60]" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-slate-500">
                      Leaving From
                    </span>
                    {fromCity ? (
                      <>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="text-base sm:text-lg font-bold text-slate-900 truncate">
                            {fromCity.name}
                          </span>
                          <span className="text-xs font-mono font-semibold text-slate-400 shrink-0">
                            {fromCity.code}
                          </span>
                        </div>
                        <span className="block text-xs text-slate-500 truncate mt-0.5">
                          {fromCity.stand}
                        </span>
                      </>
                    ) : (
                      <span
                        className={`block text-sm sm:text-base font-medium truncate mt-1 ${
                          validationError?.missingFrom ? 'text-[#C2185B]' : 'text-slate-400'
                        }`}
                      >
                        Select departure city / bus stand
                      </span>
                    )}
                  </div>
                </button>

                {/* From Auto-complete Dropdown */}
                {openDropdown === 'from' && (
                  <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 bg-white rounded-2xl border border-[#EAECEF] shadow-[0_16px_40px_rgba(15,23,42,0.14)] overflow-hidden">
                    <div className="p-3 border-b border-[#EAECEF] bg-[#FAFBFD]">
                      <input
                        type="text"
                        autoFocus
                        value={fromQuery}
                        onChange={(e) => setFromQuery(e.target.value)}
                        placeholder="Search all 50 Rajasthan districts (e.g., Jaipur, Deeg, Pali)..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EAECEF] rounded-xl focus:outline-none focus:border-[#D81B60] focus:ring-2 focus:ring-[#D81B60]/15"
                      />
                    </div>
                    <ul className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {filterCities(fromQuery).map((city) => {
                        const isSelected = city.id === fromId;
                        return (
                          <li key={city.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectCity('from', city)}
                              className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FDF2F6] transition-colors cursor-pointer ${
                                isSelected ? 'bg-[#FDF2F6]/70' : ''
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900">
                                    {city.name}
                                  </span>
                                  <span className="text-xs font-mono text-slate-400">
                                    {city.code}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                  {city.stand} · {city.state}
                                </p>
                              </div>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#D81B60] shrink-0" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                      {filterCities(fromQuery).length === 0 && (
                        <li className="px-4 py-6 text-center text-sm text-slate-500">
                          No matching Rajasthan bus hub found.
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>

              {/* Clean Hairline Divider + Floating Circular Swap Button on Right Edge */}
              <div className="relative h-px bg-[#EAECEF] mx-4">
                <button
                  type="button"
                  onClick={handleSwapClick}
                  aria-label="Swap departure and destination cities"
                  title="Swap cities"
                  style={{ transform: `translateY(-50%) rotate(${swapTurns * 180}deg)` }}
                  className="absolute right-1 top-1/2 z-20 w-11 h-11 rounded-full bg-white border-2 border-[#D81B60] text-[#D81B60] shadow-[0_6px_16px_rgba(216,27,96,0.18)] hover:bg-[#FDF2F6] active:scale-95 flex items-center justify-center transition-all duration-300 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D81B60]"
                >
                  <ArrowUpDown className="w-4 h-4" strokeWidth={2.4} />
                </button>
              </div>

              {/* TO Input */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setOpenDropdown(openDropdown === 'to' ? null : 'to');
                    setToQuery('');
                  }}
                  className={`w-full min-h-[72px] px-4 py-3.5 pr-16 flex items-center gap-3.5 text-left rounded-b-2xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D81B60] ${
                    validationError?.missingTo
                      ? 'bg-[#FDF2F6]/65 hover:bg-[#FDF2F6]/90'
                      : 'hover:bg-white/90'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-slate-700" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-slate-500">
                      Going To
                    </span>
                    {toCity ? (
                      <>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="text-base sm:text-lg font-bold text-slate-900 truncate">
                            {toCity.name}
                          </span>
                          <span className="text-xs font-mono font-semibold text-slate-400 shrink-0">
                            {toCity.code}
                          </span>
                        </div>
                        <span className="block text-xs text-slate-500 truncate mt-0.5">
                          {toCity.stand}
                        </span>
                      </>
                    ) : (
                      <span
                        className={`block text-sm sm:text-base font-medium truncate mt-1 ${
                          validationError?.missingTo ? 'text-[#C2185B]' : 'text-slate-400'
                        }`}
                      >
                        Select destination city / bus stand
                      </span>
                    )}
                  </div>
                </button>

                {/* To Auto-complete Dropdown */}
                {openDropdown === 'to' && (
                  <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 bg-white rounded-2xl border border-[#EAECEF] shadow-[0_16px_40px_rgba(15,23,42,0.14)] overflow-hidden">
                    <div className="p-3 border-b border-[#EAECEF] bg-[#FAFBFD]">
                      <input
                        type="text"
                        autoFocus
                        value={toQuery}
                        onChange={(e) => setToQuery(e.target.value)}
                        placeholder="Search all 50 Rajasthan districts (e.g., Bharatpur, Udaipur)..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#EAECEF] rounded-xl focus:outline-none focus:border-[#D81B60] focus:ring-2 focus:ring-[#D81B60]/15"
                      />
                    </div>
                    <ul className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {filterCities(toQuery).map((city) => {
                        const isSelected = city.id === toId;
                        return (
                          <li key={city.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectCity('to', city)}
                              className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FDF2F6] transition-colors cursor-pointer ${
                                isSelected ? 'bg-[#FDF2F6]/70' : ''
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-slate-900">
                                    {city.name}
                                  </span>
                                  <span className="text-xs font-mono text-slate-400">
                                    {city.code}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                  {city.stand} · {city.state}
                                </p>
                              </div>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#D81B60] shrink-0" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                      {filterCities(toQuery).length === 0 && (
                        <li className="px-4 py-6 text-center text-sm text-slate-500">
                          No matching destination found.
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Journey Date Picker Block */}
            <div className="lg:col-span-5 relative rounded-2xl border border-[#EAECEF] bg-[#FAFBFD] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown(openDropdown === 'calendar' ? null : 'calendar')
                  }
                  className="flex items-center gap-3.5 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D81B60] rounded-xl flex-1"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FDF2F6] border border-[#FCE4EC] flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5 text-[#D81B60]" strokeWidth={2} />
                  </div>
                  <div>
                    <span className="block text-xs font-medium text-slate-500">
                      Journey Date
                    </span>
                    <div className="flex items-center gap-2.5 mt-1">
                      <span className="text-3xl font-extrabold text-slate-900 leading-none tabular-nums group-hover:text-[#D81B60] transition-colors">
                        {dateParts.dayNum}
                      </span>
                      <div className="leading-tight">
                        <span className="block text-sm font-bold text-slate-800">
                          {dateParts.dayShort}, {dateParts.monthShort}
                        </span>
                        <span className="block text-xs text-slate-500 tabular-nums">
                          {dateParts.year}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown(openDropdown === 'calendar' ? null : 'calendar')
                  }
                  className="text-xs font-semibold text-[#D81B60] hover:text-[#B0124D] px-2.5 py-1.5 rounded-lg hover:bg-[#FDF2F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Change
                </button>
              </div>

              {/* Quick Select Buttons: Today & Tomorrow */}
              <div className="flex items-center gap-2 pt-2 border-t border-[#EAECEF]">
                <button
                  type="button"
                  onClick={() => {
                    onChangeDate(todayIso);
                    setOpenDropdown(null);
                  }}
                  className={`flex-1 min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    dateIso === todayIso
                      ? 'bg-[#D81B60] text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-[#EAECEF] hover:border-[#D81B60]/40 hover:text-[#D81B60]'
                  }`}
                >
                  Today · {todayParts.dayNum} {todayParts.monthShort}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeDate(tomorrowIso);
                    setOpenDropdown(null);
                  }}
                  className={`flex-1 min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    dateIso === tomorrowIso
                      ? 'bg-[#D81B60] text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-[#EAECEF] hover:border-[#D81B60]/40 hover:text-[#D81B60]'
                  }`}
                >
                  Tomorrow · {tomorrowParts.dayNum} {tomorrowParts.monthShort}
                </button>
              </div>

              {/* Interactive Calendar Popover */}
              {openDropdown === 'calendar' && (
                <div className="absolute right-0 left-0 sm:left-auto sm:w-[310px] top-[calc(100%+8px)] z-30 bg-white rounded-2xl border border-[#EAECEF] shadow-[0_16px_40px_rgba(15,23,42,0.16)] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <button
                      type="button"
                      disabled={isAtMinMonth}
                      onClick={() => shiftCalendarMonth(-1)}
                      aria-label="Previous month"
                      className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                        isAtMinMonth
                          ? 'text-slate-300 cursor-not-allowed'
                          : 'hover:bg-slate-100 text-slate-700 cursor-pointer'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-bold text-slate-900">{monthLabel}</span>
                    <button
                      type="button"
                      onClick={() => shiftCalendarMonth(1)}
                      aria-label="Next month"
                      className="w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                      <span key={d} className="text-[11px] font-semibold text-slate-400 py-1">
                        {d}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: startWeekday }).map((_, idx) => (
                      <div key={`empty-${idx}`} />
                    ))}
                    {Array.from({ length: daysInMonth }, (_, i) => {
                      const day = i + 1;
                      const iso = `${calendarMonth.year}-${String(
                        calendarMonth.month + 1
                      ).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const isSelected = iso === dateIso;
                      const isPast = iso < todayIso;
                      return (
                        <button
                          key={iso}
                          type="button"
                          disabled={isPast}
                          aria-disabled={isPast}
                          onClick={() => {
                            if (isPast) return;
                            onChangeDate(iso);
                            setOpenDropdown(null);
                          }}
                          className={`h-9 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                            isSelected
                              ? 'bg-[#D81B60] text-white shadow-sm cursor-pointer'
                              : isPast
                              ? 'text-slate-300 cursor-not-allowed'
                              : 'text-slate-700 hover:bg-[#FDF2F6] hover:text-[#D81B60] cursor-pointer'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bus Type Interactive Filter Bar */}
          <div className="mt-4 pt-4 border-t border-[#EAECEF] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <span className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
              Bus Class
            </span>
            <div
              role="group"
              aria-label="Filter by bus class"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            >
              {BUS_FILTERS.map((option) => {
                const active = busFilter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onChangeBusFilter(option)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FDF2F6] text-[#C2185B] border border-[#D81B60]/40 shadow-[0_2px_6px_rgba(216,27,96,0.1)]'
                        : 'bg-[#F5F7FA] text-slate-600 border border-transparent hover:bg-slate-200/70 hover:text-slate-900'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Validation Prompt when either city is unselected */}
          {validationError && (
            <div
              role="alert"
              className="mt-3.5 px-3.5 py-2.5 rounded-xl bg-[#FDF2F6] border border-[#D81B60]/35 text-[#B0124D] flex items-center gap-2.5 text-xs sm:text-sm font-semibold"
            >
              <AlertCircle className="w-4 h-4 text-[#D81B60] shrink-0" strokeWidth={2.2} />
              <span>{validationError.message}</span>
            </div>
          )}

          {/* Overlapping Primary Crimson-Magenta Search CTA */}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-7 z-20">
            <button
              type="button"
              onClick={handleSearchClick}
              className="group min-h-[56px] px-8 sm:px-10 rounded-full rsrtc-gradient text-white font-bold text-sm sm:text-base tracking-tight flex items-center gap-3 shadow-[0_12px_28px_rgba(216,27,96,0.4)] hover:shadow-[0_16px_34px_rgba(216,27,96,0.48)] hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B60]"
            >
              <span className="w-8 h-8 rounded-full bg-white/18 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Search className="w-4 h-4 text-white" strokeWidth={2.5} />
              </span>
              <span>Search Buses</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
