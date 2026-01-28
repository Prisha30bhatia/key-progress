import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { format, subDays, subMonths, subYears, startOfDay, startOfWeek, startOfMonth, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval } from "date-fns";

interface PracticeGraphProps {
  classIds?: string[];
  studentId?: string;
  title?: string;
}

type TimeRange = "weekly" | "monthly" | "yearly";

interface ChartData {
  label: string;
  minutes: number;
}

export const PracticeGraph = ({ classIds, studentId, title = "Practice Over Time" }: PracticeGraphProps) => {
  const [timeRange, setTimeRange] = useState<TimeRange>("weekly");
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPracticeData();
  }, [timeRange, classIds, studentId]);

  const loadPracticeData = async () => {
    setLoading(true);
    try {
      const now = new Date();
      let startDate: Date;
      let interval: Date[];
      let formatStr: string;

      switch (timeRange) {
        case "weekly":
          startDate = subDays(now, 7);
          interval = eachDayOfInterval({ start: startDate, end: now });
          formatStr = "EEE";
          break;
        case "monthly":
          startDate = subMonths(now, 1);
          interval = eachWeekOfInterval({ start: startDate, end: now });
          formatStr = "MMM d";
          break;
        case "yearly":
          startDate = subYears(now, 1);
          interval = eachMonthOfInterval({ start: startDate, end: now });
          formatStr = "MMM";
          break;
      }

      let query = supabase
        .from("practice_sessions")
        .select("duration, uploaded_at")
        .gte("uploaded_at", startDate.toISOString())
        .lte("uploaded_at", now.toISOString());

      if (studentId) {
        query = query.eq("student_id", studentId);
      }

      if (classIds && classIds.length > 0) {
        query = query.in("class_id", classIds);
      }

      const { data: sessions, error } = await query;

      if (error) throw error;

      // Group sessions by interval
      const groupedData = interval.map((date) => {
        const label = format(date, formatStr);
        let periodStart: Date;
        let periodEnd: Date;

        switch (timeRange) {
          case "weekly":
            periodStart = startOfDay(date);
            periodEnd = new Date(periodStart);
            periodEnd.setDate(periodEnd.getDate() + 1);
            break;
          case "monthly":
            periodStart = startOfWeek(date);
            periodEnd = new Date(periodStart);
            periodEnd.setDate(periodEnd.getDate() + 7);
            break;
          case "yearly":
            periodStart = startOfMonth(date);
            periodEnd = new Date(periodStart);
            periodEnd.setMonth(periodEnd.getMonth() + 1);
            break;
        }

        const periodSessions = sessions?.filter((s) => {
          const sessionDate = new Date(s.uploaded_at);
          return sessionDate >= periodStart && sessionDate < periodEnd;
        }) || [];

        const totalMinutes = periodSessions.reduce((sum, s) => {
          // Duration is stored in seconds, convert to minutes
          return sum + Math.round((s.duration || 0) / 60);
        }, 0);

        return { label, minutes: totalMinutes };
      });

      setChartData(groupedData);
    } catch (error) {
      console.error("Error loading practice data:", error);
      setChartData([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        <ToggleGroup
          type="single"
          value={timeRange}
          onValueChange={(value) => value && setTimeRange(value as TimeRange)}
          className="bg-muted rounded-lg p-1"
        >
          <ToggleGroupItem value="weekly" className="text-xs px-3 py-1 data-[state=on]:bg-background">
            Week
          </ToggleGroupItem>
          <ToggleGroupItem value="monthly" className="text-xs px-3 py-1 data-[state=on]:bg-background">
            Month
          </ToggleGroupItem>
          <ToggleGroupItem value="yearly" className="text-xs px-3 py-1 data-[state=on]:bg-background">
            Year
          </ToggleGroupItem>
        </ToggleGroup>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[250px] w-full" />
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="practiceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <YAxis
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
                tickFormatter={(value) => `${value}m`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
                labelStyle={{ color: "hsl(var(--foreground))" }}
                formatter={(value: number) => [`${value} minutes`, "Practice"]}
              />
              <Area
                type="monotone"
                dataKey="minutes"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#practiceGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
        {!loading && chartData.every((d) => d.minutes === 0) && (
          <p className="text-center text-muted-foreground text-sm mt-4">
            No practice data for this period
          </p>
        )}
      </CardContent>
    </Card>
  );
};
