import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  DatabaseBackup,
  Flame,
  Gauge,
  Grid3x3,
  Hash,
  Info,
  PiggyBank,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar as DateCalendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import MonthDetails from './MonthDetails.jsx';

const KEY = 'tinysavings';
const GOAL = 66795;
const TABS = [
  { id: 'today', path: '/', label: 'Today', title: 'Tiny Savings', icon: PiggyBank },
  { id: 'numbers', path: '/numbers', label: 'Numbers', title: 'Numbers', icon: Grid3x3 },
  { id: 'stats', path: '/stats', label: 'Stats', title: 'Stats', icon: BarChart3 },
  { id: 'backup', path: '/backup', label: 'Backup', title: 'Backup', icon: DatabaseBackup },
];

const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const iso = (d) =>
  d.getFullYear() +
  '-' +
  String(d.getMonth() + 1).padStart(2, '0') +
  '-' +
  String(d.getDate()).padStart(2, '0');
const dayNo = (s) => Date.parse(s + 'T00:00:00Z') / 864e5;
const warn = (ok) =>
  ok ? '' : ' This browser couldn’t store it, so copy a backup from the Backup tab.';

function triggerErrorFeedback() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([80, 40, 80]);
  }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(120, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  } catch {
    // Ignore audio errors if blocked by browser
  }
}

function isValidPicks(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  const vals = Object.values(p);
  return (
    Object.keys(p).every((k) => /^\d{4}-\d\d-\d\d$/.test(k) && !isNaN(dayNo(k))) &&
    vals.every((n) => Number.isInteger(n) && n >= 1 && n <= 365) &&
    new Set(vals).size === vals.length
  );
}

function loadInitial() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw).picks;
      if (!isValidPicks(p)) throw new Error('Invalid data');
      return { picks: p, canSave: true };
    }
    return { picks: {}, canSave: true };
  } catch {
    return { picks: {}, canSave: false };
  }
}

const NUMBERS = Array.from({ length: 365 }, (_, i) => i + 1);

function StatusBanner({ notice }) {
  if (!notice?.text) return null;

  const isError = notice.tone === 'error';
  const isSuccess = notice.tone === 'success';
  const Icon = isError ? AlertCircle : isSuccess ? CheckCircle2 : Info;

  return (
    <div
      role="status"
      className={cn(
        'animate-pop-in flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm leading-snug',
        isError && 'border-destructive/25 bg-destructive/8 text-destructive',
        isSuccess && 'border-emerald-200 bg-emerald-50 text-emerald-800',
        !isError && !isSuccess && 'border-primary/15 bg-secondary/80 text-secondary-foreground'
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{notice.text}</span>
    </div>
  );
}

export default function App() {
  const initial = useMemo(loadInitial, []);
  const location = useLocation();
  const routerNavigate = useNavigate();
  const startOfToday = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const today = iso(startOfToday);

  const [picks, setPicks] = useState(initial.picks);
  const [canSave, setCanSave] = useState(initial.canSave);
  const [amt, setAmt] = useState('');
  const [date, setDate] = useState(today);
  const [dateOpen, setDateOpen] = useState(false);
  const [notice, setNotice] = useState(
    initial.canSave
      ? null
      : {
          tone: 'error',
          text: 'Your stored progress couldn’t be read. Restore a copy from the Backup tab; new picks won’t be stored until then.',
        }
  );
  const [backupText, setBackupText] = useState('');
  const [backupNotice, setBackupNotice] = useState(null);
  const [pendingRestore, setPendingRestore] = useState('');
  const [copied, setCopied] = useState(false);
  const backupRef = useRef(null);

  const pathname = location.pathname;
  const tab = pathname.startsWith('/numbers')
    ? 'numbers'
    : pathname.startsWith('/stats')
      ? 'stats'
      : pathname.startsWith('/backup')
        ? 'backup'
        : 'today';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  const navigate = (nextTab) => {
    const target = TABS.find((t) => t.id === nextTab)?.path || '/';
    if (pathname === target) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    routerNavigate(target);
  };

  const store = (nextPicks, allowSave = canSave) => {
    if (!allowSave) return false;
    try {
      localStorage.setItem(KEY, JSON.stringify({ picks: nextPicks }));
      return true;
    } catch {
      return false;
    }
  };

  const dateOf = (n) => Object.keys(picks).find((d) => picks[d] === n);

  const stats = useMemo(() => {
    const dates = Object.keys(picks).sort();
    const vals = Object.values(picks);
    const total = vals.reduce((a, b) => a + b, 0);
    const count = vals.length;
    const left = 365 - count;

    let run = 0;
    let best = 0;
    let prev = null;
    dates.forEach((d) => {
      const current = dayNo(d);
      run = prev !== null && current - prev === 1 ? run + 1 : 1;
      prev = current;
      best = Math.max(best, run);
    });
    const streak = prev !== null && dayNo(iso(new Date())) - prev <= 1 ? run : 0;

    const monthMap = {};
    dates.forEach((d) => {
      const key = d.slice(0, 7);
      monthMap[key] = (monthMap[key] || 0) + picks[d];
    });
    const monthTop = Math.max(1, ...Object.values(monthMap));
    const months = Object.keys(monthMap)
      .sort()
      .map((k) => ({
        key: k,
        name: new Date(k + '-15').toLocaleDateString('en-IN', {
          month: 'short',
          year: 'numeric',
        }),
        value: monthMap[k],
        pct: (monthMap[k] / monthTop) * 100,
      }));

    return {
      total,
      pct: Math.min(100, (total / GOAL) * 100),
      count,
      left,
      best,
      streak,
      used: new Set(vals),
      biggest: count ? Math.max(...vals) : 0,
      months,
    };
  }, [picks]);

  const sel = Number(amt);
  const selectedDate = date ? new Date(`${date}T00:00:00`) : undefined;
  const formattedDate = selectedDate
    ? selectedDate.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Pick a date';
  const hasValidAmount = Number.isInteger(sel) && sel >= 1 && sel <= 365;
  const isOverMax = amt !== '' && Number(amt) > 365;
  const saveLabel = hasValidAmount ? `Save ₹${sel}` : 'Save amount';
  const activeTabMeta = TABS.find((t) => t.id === tab) || TABS[0];

  const handleSave = () => {
    const n = Number(amt);
    if (!date || date < iso(startOfToday)) {
      return setNotice({ tone: 'error', text: 'Choose today or a future date.' });
    }
    if (!Number.isInteger(n) || n < 1 || n > 365) {
      return setNotice({ tone: 'error', text: 'Enter a whole number from 1 to 365.' });
    }
    if (picks[date]) {
      return setNotice({
        tone: 'error',
        text: `This date already has ₹${picks[date]}. Remove it first to change it.`,
      });
    }
    if (dateOf(n)) {
      return setNotice({
        tone: 'error',
        text: `₹${n} is already used. Pick another number.`,
      });
    }
    const next = { ...picks, [date]: n };
    setPicks(next);
    const ok = store(next);
    setAmt('');
    setNotice({
      tone: ok ? 'success' : 'error',
      text: `Saved ₹${n} for ${date}.${warn(ok)}`,
    });
  };

  const handleUndo = () => {
    const n = picks[date];
    const next = { ...picks };
    delete next[date];
    setPicks(next);
    const ok = store(next);
    setAmt(String(n));
    setNotice({
      tone: ok ? 'info' : 'error',
      text: `Removed ₹${n} from ${date}. Tap Save to put it back.${warn(ok)}`,
    });
  };

  const handleRandom = () => {
    const free = NUMBERS.filter((n) => !stats.used.has(n));
    if (!free.length) {
      return setNotice({
        tone: 'success',
        text: 'All 365 numbers are done. You finished the challenge!',
      });
    }
    const pick = free[Math.floor(Math.random() * free.length)];
    setAmt(String(pick));
    setNotice({
      tone: 'info',
      text: `Picked ₹${pick}. Tap Save if it works, or roll again.`,
    });
  };

  const handlePickNumber = (n) => {
    const d = dateOf(n);
    let nextDate = date;
    if (d) {
      nextDate = d;
    } else if (picks[date]) {
      nextDate = iso(new Date());
    }
    setDate(nextDate);
    setAmt(String(n));
    setNotice({
      tone: d ? 'success' : picks[nextDate] ? 'error' : 'info',
      text: d
        ? `₹${n} was saved on ${d}.`
        : picks[nextDate]
          ? 'This date already has a pick. Choose another date.'
          : `₹${n} selected. Tap Save to confirm.`,
    });
    navigate('today');
  };

  const handleExport = async () => {
    const text = JSON.stringify({ picks });
    setBackupText(text);
    setPendingRestore('');
    setTimeout(() => backupRef.current?.select(), 0);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setBackupNotice({ tone: 'success', text: 'Backup copied to clipboard.' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setBackupNotice({ tone: 'info', text: 'Copy the selected text by hand.' });
    }
  };

  const handleImport = () => {
    const text = backupText.trim();
    let p;
    try {
      p = JSON.parse(text).picks;
    } catch {
      // handled below
    }
    if (!isValidPicks(p)) {
      setPendingRestore('');
      return setBackupNotice({
        tone: 'error',
        text: 'That isn’t a complete backup. Paste the whole text and try again.',
      });
    }
    if (pendingRestore !== text) {
      setPendingRestore(text);
      return setBackupNotice({
        tone: 'info',
        text: 'This replaces your current progress. Tap Restore backup again to confirm.',
      });
    }
    setPicks(p);
    setCanSave(true);
    const ok = store(p, true);
    setPendingRestore('');
    setBackupNotice({
      tone: ok ? 'success' : 'error',
      text: `Progress restored.${warn(ok)}`,
    });
  };

  const statRows = [
    { label: 'Left to save', value: money(GOAL - stats.total), icon: Wallet },
    { label: 'Numbers left', value: stats.left, icon: Hash },
    {
      label: 'Longest streak',
      value: `${stats.best}${stats.best === 1 ? ' day' : ' days'}`,
      icon: Trophy,
    },
    {
      label: 'Average so far',
      value: money(stats.count ? stats.total / stats.count : 0),
      icon: TrendingUp,
    },
    {
      label: 'Average needed',
      value: money(stats.left ? (GOAL - stats.total) / stats.left : 0),
      icon: Gauge,
    },
    { label: 'Biggest saving', value: money(stats.biggest), icon: Award },
  ];

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col bg-background sm:border-x sm:border-border/70 sm:shadow-[0_0_50px_rgba(28,29,57,0.08)]">
      {/* Sticky mobile app header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border/60 bg-background/85 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
            <PiggyBank className="size-5" />
          </div>
          <div>
            <h1 className="text-lg leading-tight font-extrabold tracking-tight">
              {activeTabMeta.title}
            </h1>
            <p className="text-[11px] font-medium text-muted-foreground">
              {stats.count} of 365 days completed
            </p>
          </div>
        </div>
        <Badge
          variant="secondary"
          className="h-7 gap-1 rounded-full px-2.5 text-xs font-bold text-primary tabular-nums"
        >
          <Flame className="size-3.5 fill-primary/20 text-primary" />
          {stats.streak}d
        </Badge>
      </header>

      {/* Scrollable view content */}
      <main className="flex-1 px-4 pt-4 pb-28">
        <Routes>
          <Route
            path="/"
            element={
              <section key="today" className="animate-tab-in space-y-3.5">
            {/* Hero Balance Card */}
            <Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-white via-white to-[#fdf4ef] py-5 shadow-sm">
              <CardContent className="space-y-3 px-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Total saved
                  </span>
                  <Badge
                    variant="secondary"
                    className="rounded-full px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums"
                  >
                    {stats.pct.toFixed(1)}%
                  </Badge>
                </div>

                <div className="text-[2.75rem] leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                  {money(stats.total)}
                </div>

                <div className="space-y-2 pt-1">
                  <Progress value={stats.pct} className="w-full">
                    <div className="sr-only">Savings goal progress</div>
                  </Progress>
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground tabular-nums">
                    <span>Goal {money(GOAL)}</span>
                    <span>{money(GOAL - stats.total)} left</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Entry Card */}
            <Card className="border-border/70 py-5 shadow-sm">
              <CardContent className="space-y-4 px-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="amt"
                    className="flex items-center justify-between text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    <span>Pick an amount</span>
                    <span className="font-medium normal-case">₹1 – ₹365</span>
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-2xl font-bold transition-colors',
                        isOverMax ? 'text-destructive' : 'text-muted-foreground/70'
                      )}
                    >
                      ₹
                    </span>
                    <Input
                      id="amt"
                      type="number"
                      min="1"
                      max="365"
                      inputMode="numeric"
                      placeholder="1–365"
                      aria-invalid={isOverMax}
                      value={amt}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        const wasOver = amt !== '' && Number(amt) > 365;
                        const nowOver = nextVal !== '' && Number(nextVal) > 365;
                        setAmt(nextVal);
                        if (nowOver) {
                          if (!wasOver) triggerErrorFeedback();
                          setNotice({ tone: 'error', text: 'Amount can’t be more than ₹365.' });
                        } else {
                          setNotice(null);
                        }
                      }}
                      className={cn(
                        'h-16 rounded-2xl pr-4 pl-10 text-center text-3xl font-extrabold tracking-tight tabular-nums transition-colors',
                        isOverMax
                          ? 'border-destructive bg-destructive/8 text-destructive ring-2 ring-destructive/20 focus-visible:border-destructive focus-visible:bg-destructive/5 focus-visible:ring-destructive/30'
                          : 'border-transparent bg-muted/65 focus-visible:bg-white focus-visible:ring-primary/30'
                      )}
                    />
                  </div>
                  {isOverMax && (
                    <p className="animate-pop-in text-center text-xs font-semibold text-destructive">
                      Maximum allowed is ₹365.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="date"
                    className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
                  >
                    <Calendar className="size-3.5" />
                    <span>Date</span>
                  </label>
                  <Popover open={dateOpen} onOpenChange={setDateOpen}>
                    <PopoverTrigger
                      render={
                        <Button
                          id="date"
                          type="button"
                          variant="outline"
                          className={cn(
                            'h-11 w-full justify-start gap-2 rounded-xl border-transparent bg-muted/65 px-3.5 text-left text-sm font-semibold transition-colors hover:bg-muted focus-visible:bg-white focus-visible:ring-primary/30',
                            !date && 'text-muted-foreground'
                          )}
                        />
                      }
                    >
                      <Calendar className="size-4 text-primary" />
                      <span>{formattedDate}</span>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto rounded-2xl p-1" align="start">
                      <DateCalendar
                        mode="single"
                        selected={selectedDate}
                        disabled={{ before: startOfToday }}
                        className="[--cell-size:--spacing(9)]"
                        onSelect={(d) => {
                          if (!d) return;
                          setDate(iso(d));
                          setNotice(null);
                          setDateOpen(false);
                        }}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2 pt-1">
                  <Button
                    size="lg"
                    onClick={handleSave}
                    className="h-12 w-full rounded-2xl text-[15px] font-bold shadow-sm shadow-primary/25 transition-all active:scale-[0.98]"
                  >
                    <Check className="size-4.5" />
                    {saveLabel}
                  </Button>

                  <Button
                    size="lg"
                    variant="secondary"
                    onClick={handleRandom}
                    className="h-11 w-full rounded-2xl text-sm font-bold transition-all active:scale-[0.98]"
                  >
                    <Shuffle className="size-4" />
                    Pick for me
                  </Button>

                  {/* {picks[date] && (
                    <Button
                      size="lg"
                      variant="destructive"
                      onClick={handleUndo}
                      className="animate-pop-in h-11 w-full rounded-2xl text-sm font-bold transition-all active:scale-[0.98]"
                    >
                      <Trash2 className="size-4" />
                      Remove ₹{picks[date]} from this date
                    </Button>
                  )} */}
                </div>

                <StatusBanner notice={notice} />
              </CardContent>
            </Card>
          </section>
            }
          />

          <Route
            path="/numbers"
            element={
              <section key="numbers" className="animate-tab-in space-y-3.5">
            <Card className="border-border/70 py-3.5 shadow-sm">
              <CardContent className="flex items-center justify-between gap-2 px-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Tap any number to select it.
                </p>
                <div className="flex shrink-0 items-center gap-2.5 text-[11px] font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="size-2.5 rounded-full bg-primary" />
                    Done
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="size-2.5 rounded-full bg-secondary ring-1 ring-primary" />
                    Picked
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-7">
              {NUMBERS.map((n) => {
                const done = stats.used.has(n);
                const selected = !done && sel === n;
                return (
                  <button
                    key={n}
                    type="button"
                    aria-label={`₹${n}${done ? ', saved' : ''}`}
                    onClick={() => handlePickNumber(n)}
                    className={cn(
                      'flex h-11 items-center justify-center rounded-xl text-[13px] font-semibold tabular-nums transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-90',
                      done &&
                        'bg-primary text-primary-foreground shadow-sm shadow-primary/20 hover:bg-primary/90',
                      selected &&
                        'bg-secondary text-primary ring-2 ring-primary ring-inset',
                      !done &&
                        !selected &&
                        'bg-card text-foreground ring-1 ring-border/70 hover:bg-secondary/60 hover:text-primary'
                    )}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </section>
            }
          />

          <Route
            path="/stats"
            element={
              <section key="stats" className="animate-tab-in space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <Card className="border-0 bg-gradient-to-br from-primary to-[#c45638] py-4 text-primary-foreground shadow-md shadow-primary/20">
                <CardContent className="space-y-1 px-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary-foreground/80">
                      Current streak
                    </span>
                    <Flame className="size-4 text-primary-foreground/90" />
                  </div>
                  <div className="text-3xl font-extrabold tracking-tight tabular-nums">
                    {stats.streak}
                  </div>
                  <p className="text-xs font-medium text-primary-foreground/75">
                    {stats.streak === 1 ? 'day in a row' : 'days in a row'}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border/70 py-4 shadow-sm">
                <CardContent className="space-y-1 px-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Completed
                    </span>
                    <Target className="size-4 text-primary" />
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tracking-tight tabular-nums">
                      {stats.count}
                    </span>
                    <span className="text-sm font-semibold text-muted-foreground">/365</span>
                  </div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {stats.pct.toFixed(1)}% of goal
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border/70 py-2 shadow-sm">
              <CardContent className="px-4">
                {statRows.map((row, idx) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.label}>
                      <div className="flex items-center justify-between py-3">
                        <div className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
                          <span className="flex size-7 items-center justify-center rounded-lg bg-muted/70 text-foreground/75">
                            <Icon className="size-3.5" />
                          </span>
                          <span>{row.label}</span>
                        </div>
                        <span className="text-sm font-bold text-foreground tabular-nums">
                          {row.value}
                        </span>
                      </div>
                      {idx < statRows.length - 1 && <Separator className="bg-border/60" />}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <div className="space-y-2 pt-1">
              <h2 className="px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">
                By month
              </h2>
              <Card className="border-border/70 py-2 shadow-sm">
                <CardContent className="space-y-1 px-2">
                  {stats.months.length ? (
                    stats.months.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => routerNavigate(`/stats/${m.key}`)}
                        className="group grid w-full grid-cols-[72px_1fr_68px_16px] items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left text-xs transition-all duration-150 outline-none hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.985]"
                      >
                        <span className="font-semibold text-muted-foreground transition-colors group-hover:text-foreground">
                          {m.name}
                        </span>
                        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
                            style={{ width: `${m.pct}%` }}
                          />
                        </div>
                        <span className="text-right font-bold text-foreground tabular-nums">
                          {money(m.value)}
                        </span>
                        <ChevronRight className="size-4 text-muted-foreground/70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary" />
                      </button>
                    ))
                  ) : (
                    <div className="flex flex-col items-center gap-2 py-6 text-center">
                      <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
                        <BarChart3 className="size-5" />
                      </div>
                      <p className="text-sm font-medium text-muted-foreground">
                        No savings yet. Save your first amount to see monthly progress.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </section>
            }
          />

          <Route path="/stats/:monthKey" element={<MonthDetails picks={picks} />} />

          <Route
            path="/backup"
            element={
              <section key="backup" className="animate-tab-in space-y-3.5">
            <Card className="border-border/70 py-5 shadow-sm">
              <CardContent className="space-y-4 px-5">
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                    <ShieldCheck className="size-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-bold text-foreground">Stored on this device</h2>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Your savings live only in this browser. Copy the backup text and keep it
                      somewhere safe.
                    </p>
                  </div>
                </div>

                <Textarea
                  ref={backupRef}
                  id="backup"
                  rows={6}
                  aria-label="Backup text"
                  placeholder="Paste a backup here to restore it"
                  value={backupText}
                  onChange={(e) => {
                    setBackupText(e.target.value);
                    setPendingRestore('');
                  }}
                  className="rounded-xl border-transparent bg-muted/65 font-mono text-xs leading-relaxed transition-colors focus-visible:bg-white focus-visible:ring-primary/30"
                />

                <div className="space-y-2">
                  <Button
                    size="lg"
                    onClick={handleExport}
                    className="h-12 w-full rounded-2xl text-[15px] font-bold shadow-sm shadow-primary/25 transition-all active:scale-[0.98]"
                  >
                    {copied ? <Check className="size-4.5" /> : <Copy className="size-4" />}
                    {copied ? 'Copied!' : 'Copy backup'}
                  </Button>

                  <Button
                    size="lg"
                    variant={pendingRestore ? 'destructive' : 'secondary'}
                    onClick={handleImport}
                    className="h-11 w-full rounded-2xl text-sm font-bold transition-all active:scale-[0.98]"
                  >
                    {pendingRestore ? (
                      <AlertTriangle className="size-4" />
                    ) : (
                      <RotateCcw className="size-4" />
                    )}
                    {pendingRestore ? 'Tap again to replace progress' : 'Restore backup'}
                  </Button>
                </div>

                <StatusBanner notice={backupNotice} />
              </CardContent>
            </Card>
          </section>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Fixed bottom tab navigation */}
      <nav
        aria-label="Sections"
        className="fixed right-0 bottom-0 left-0 z-30 mx-auto max-w-[440px] border-t border-border/80 bg-card/90 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] backdrop-blur-lg"
      >
        <div className="grid grid-cols-4 gap-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigate(id)}
                className={cn(
                  'flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95',
                  active
                    ? 'bg-secondary text-primary'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                )}
              >
                <Icon
                  className={cn(
                    'size-5 transition-transform duration-200',
                    active && 'scale-105'
                  )}
                  strokeWidth={active ? 2.4 : 2}
                />
                <span className="text-[11px] leading-none font-bold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
