import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpDown, CalendarDays, Coins, Sparkles, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';

const GOAL = 66795;
const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

function formatMonthTitle(monthKey) {
  if (!/^\d{4}-\d{2}$/.test(monthKey || '')) return 'Month details';
  const d = new Date(`${monthKey}-15T00:00:00`);
  if (isNaN(d.getTime())) return 'Month details';
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export default function MonthDetails({ picks }) {
  const { monthKey } = useParams();
  const navigate = useNavigate();
  const [sortDesc, setSortDesc] = useState(true);

  const monthTitle = formatMonthTitle(monthKey);

  const { entries, total, avg, best, goalShare } = useMemo(() => {
    const matched = Object.entries(picks)
      .filter(([d]) => d.startsWith(`${monthKey}-`))
      .map(([dateStr, amount]) => {
        const d = new Date(`${dateStr}T00:00:00`);
        return {
          dateStr,
          amount,
          dayNum: String(d.getDate()).padStart(2, '0'),
          weekday: d.toLocaleDateString('en-IN', { weekday: 'short' }),
          label: d.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
        };
      })
      .sort((a, b) =>
        sortDesc ? b.dateStr.localeCompare(a.dateStr) : a.dateStr.localeCompare(b.dateStr)
      );

    const sum = matched.reduce((acc, item) => acc + item.amount, 0);
    const highest = matched.length ? Math.max(...matched.map((e) => e.amount)) : 0;

    return {
      entries: matched,
      total: sum,
      avg: matched.length ? sum / matched.length : 0,
      best: highest,
      goalShare: Math.min(100, (sum / GOAL) * 100),
    };
  }, [picks, monthKey, sortDesc]);

  return (
    <section className="animate-tab-in space-y-3.5">
      {/* Inline back action for quick thumb reach */}
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => navigate('/stats')}
          className="-ml-2 h-8 gap-1 rounded-xl px-2 text-xs font-bold text-muted-foreground hover:bg-secondary/70 hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Back to Stats
        </Button>
        {entries.length > 1 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSortDesc((prev) => !prev)}
            className="h-8 gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary/70 hover:text-primary"
          >
            <ArrowUpDown className="size-3.5" />
            {sortDesc ? 'Newest' : 'Oldest'}
          </Button>
        )}
      </div>

      {/* Month Summary Hero Card */}
      <Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-white via-white to-[#fdf4ef] py-5 shadow-sm">
        <CardContent className="space-y-4 px-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {monthTitle}
              </p>
              <div className="mt-1 text-[2.35rem] leading-none font-extrabold tracking-tight text-foreground tabular-nums">
                {money(total)}
              </div>
            </div>
            <Badge
              variant="secondary"
              className="rounded-full px-2.5 py-0.5 text-xs font-bold text-primary tabular-nums"
            >
              {goalShare.toFixed(1)}% of goal
            </Badge>
          </div>

          <Progress value={goalShare} className="w-full">
            <div className="sr-only">Monthly contribution towards goal</div>
          </Progress>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-muted/55 px-2.5 py-2 text-center">
              <div className="text-[11px] font-medium text-muted-foreground">Days</div>
              <div className="mt-0.5 text-sm font-extrabold text-foreground tabular-nums">
                {entries.length}
              </div>
            </div>
            <div className="rounded-xl bg-muted/55 px-2.5 py-2 text-center">
              <div className="text-[11px] font-medium text-muted-foreground">Average</div>
              <div className="mt-0.5 text-sm font-extrabold text-foreground tabular-nums">
                {money(avg)}
              </div>
            </div>
            <div className="rounded-xl bg-secondary/75 px-2.5 py-2 text-center">
              <div className="text-[11px] font-medium text-secondary-foreground/80">Best day</div>
              <div className="mt-0.5 text-sm font-extrabold text-primary tabular-nums">
                {money(best)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Date-wise breakdown list */}
      <div className="space-y-2 pt-0.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
            Daily savings
          </h2>
          <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        <Card className="border-border/70 py-1.5 shadow-sm">
          <CardContent className="px-4">
            {entries.length ? (
              entries.map((entry, idx) => (
                <div key={entry.dateStr}>
                  <div className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-secondary/85 text-primary">
                        <span className="text-sm leading-none font-extrabold tabular-nums">
                          {entry.dayNum}
                        </span>
                        <span className="mt-0.5 text-[9px] leading-none font-bold uppercase opacity-80">
                          {entry.weekday}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-foreground">{entry.label}</div>
                        <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                          <TrendingUp className="size-3 text-primary/70" />
                          <span>
                            {entry.amount === best && entries.length > 1
                              ? 'Highest saving this month'
                              : 'Saved to Tiny Savings'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-full bg-muted/65 px-3 py-1.5">
                      {entry.amount === best && entries.length > 1 ? (
                        <Sparkles className="size-3.5 text-primary" />
                      ) : (
                        <Coins className="size-3.5 text-muted-foreground" />
                      )}
                      <span className="text-sm font-extrabold text-foreground tabular-nums">
                        {money(entry.amount)}
                      </span>
                    </div>
                  </div>
                  {idx < entries.length - 1 && <Separator className="bg-border/60" />}
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center gap-2.5 py-8 text-center">
                <div className="flex size-11 items-center justify-center rounded-full bg-secondary text-primary">
                  <CalendarDays className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-foreground">No savings for this month</p>
                  <p className="text-xs text-muted-foreground">
                    Save an amount on Today to see daily entries here.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="mt-1 rounded-xl"
                  onClick={() => navigate('/')}
                >
                  Go to Today
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
