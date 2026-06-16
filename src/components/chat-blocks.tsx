import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";

const PALETTE = [
  "#2563eb",
  "#f97316",
  "#10b981",
  "#ef4444",
  "#8b5cf6",
  "#eab308",
  "#ec4899",
  "#14b8a6",
  "#0ea5e9",
  "#a855f7",
];

const faNum = (n: unknown) => {
  const x = Number(n);
  if (!isFinite(x)) return String(n ?? "");
  return x.toLocaleString("fa-IR");
};

type ChartSpec = {
  type: "line" | "bar" | "pie" | "area";
  title?: string;
  xKey?: string;
  xLabel?: string;
  yLabel?: string;
  series?: { key: string; name?: string }[];
  data: Record<string, unknown>[];
};

export function ChartBlock({ spec }: { spec: ChartSpec }) {
  const xKey = spec.xKey ?? "label";
  const series = spec.series?.length
    ? spec.series
    : [{ key: "value", name: "مقدار" }];

  const common = (
    <>
      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
      <XAxis
        dataKey={xKey}
        tick={{ fontSize: 12 }}
        label={
          spec.xLabel
            ? { value: spec.xLabel, position: "insideBottom", offset: -4, fontSize: 12 }
            : undefined
        }
      />
      <YAxis
        tick={{ fontSize: 12 }}
        tickFormatter={(v) => faNum(v)}
        label={
          spec.yLabel
            ? { value: spec.yLabel, angle: -90, position: "insideLeft", fontSize: 12 }
            : undefined
        }
      />
      <Tooltip formatter={(v: unknown) => faNum(v)} />
      <Legend wrapperStyle={{ fontSize: 12 }} />
    </>
  );

  const labelStyle = { fontSize: 11, fill: "hsl(var(--foreground))" };
  const totalPie = spec.data.reduce(
    (acc, row) => acc + (Number(row[series[0].key]) || 0),
    0,
  );

  return (
    <figure className="my-3 rounded-lg border bg-card p-3">
      {spec.title && (
        <figcaption className="mb-2 text-sm font-medium text-card-foreground">
          {spec.title}
        </figcaption>
      )}
      <div className="h-80 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          {spec.type === "line" ? (
            <LineChart data={spec.data} margin={{ top: 16, right: 16, left: 8, bottom: 16 }}>
              {common}
              {series.map((s, i) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name ?? s.key}
                  stroke={PALETTE[i % PALETTE.length]}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: PALETTE[i % PALETTE.length] }}
                >
                  <LabelList
                    dataKey={s.key}
                    position="top"
                    formatter={(v: unknown) => faNum(v)}
                    style={labelStyle}
                  />
                </Line>
              ))}
            </LineChart>
          ) : spec.type === "area" ? (
            <AreaChart data={spec.data} margin={{ top: 16, right: 16, left: 8, bottom: 16 }}>
              {common}
              {series.map((s, i) => (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name ?? s.key}
                  stroke={PALETTE[i % PALETTE.length]}
                  fill={PALETTE[i % PALETTE.length]}
                  fillOpacity={0.3}
                  strokeWidth={2}
                >
                  <LabelList
                    dataKey={s.key}
                    position="top"
                    formatter={(v: unknown) => faNum(v)}
                    style={labelStyle}
                  />
                </Area>
              ))}
            </AreaChart>
          ) : spec.type === "bar" ? (
            <BarChart data={spec.data} margin={{ top: 16, right: 16, left: 8, bottom: 16 }}>
              {common}
              {series.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name ?? s.key}
                  fill={PALETTE[i % PALETTE.length]}
                  radius={[6, 6, 0, 0]}
                >
                  <LabelList
                    dataKey={s.key}
                    position="top"
                    formatter={(v: unknown) => faNum(v)}
                    style={labelStyle}
                  />
                  {series.length === 1 &&
                    spec.data.map((_, idx) => (
                      <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                    ))}
                </Bar>
              ))}
            </BarChart>
          ) : (
            <PieChart margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
              <Tooltip
                formatter={(v: unknown, name: unknown) => {
                  const num = Number(v) || 0;
                  const pct = totalPie ? ((num / totalPie) * 100).toFixed(1) : "0";
                  return [`${faNum(num)} (${faNum(pct)}٪)`, String(name)];
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Pie
                data={spec.data}
                dataKey={series[0].key}
                nameKey={xKey}
                outerRadius={100}
                labelLine={false}
                label={(e: { name?: string; percent?: number }) => {
                  const pct = ((e.percent ?? 0) * 100).toFixed(1);
                  return `${e.name}: ${faNum(pct)}٪`;
                }}
              >
                {spec.data.map((_, i) => (
                  <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                ))}
              </Pie>
            </PieChart>
          )}
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

type GridSpec = {
  title?: string;
  columns: { key: string; label: string; type?: "number" | "text" }[];
  rows: Record<string, unknown>[];
};

export function GridBlock({ spec }: { spec: GridSpec }) {
  return (
    <figure className="my-3 overflow-hidden rounded-lg border bg-card">
      {spec.title && (
        <figcaption className="border-b bg-muted/40 px-3 py-2 text-sm font-medium">
          {spec.title}
        </figcaption>
      )}
      <div className="max-h-96 overflow-auto">
        <table className="w-full text-right text-sm">
          <thead className="sticky top-0 bg-muted/60 text-xs uppercase">
            <tr>
              {spec.columns.map((c) => (
                <th key={c.key} className="border-b px-3 py-2 font-semibold">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((r, i) => (
              <tr
                key={i}
                className="border-b last:border-b-0 odd:bg-background even:bg-muted/20 hover:bg-accent/30"
              >
                {spec.columns.map((c) => {
                  const v = r[c.key];
                  return (
                    <td key={c.key} className="px-3 py-2">
                      {c.type === "number" ? faNum(v) : String(v ?? "")}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export function SuggestionsBlock({
  items,
  onPick,
}: {
  items: string[];
  onPick: (s: string) => void;
}) {
  if (!items?.length) return null;
  return (
    <div className="my-3">
      <div className="mb-1.5 text-xs text-muted-foreground">پیشنهاد ادامه:</div>
      <div className="flex flex-wrap gap-2">
        {items.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="rounded-full border bg-card px-3 py-1.5 text-xs text-card-foreground transition-colors hover:border-primary hover:bg-accent/40"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

// Parse assistant text into ordered segments (text + special blocks)
export type Segment =
  | { kind: "text"; text: string }
  | { kind: "chart"; spec: ChartSpec }
  | { kind: "grid"; spec: GridSpec }
  | { kind: "suggestions"; items: string[] };

export function parseAssistantText(text: string): Segment[] {
  const segs: Segment[] = [];
  const re = /```(chart|grid|suggestions)\s*\n([\s\S]*?)```/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      segs.push({ kind: "text", text: text.slice(last, m.index) });
    }
    const kind = m[1] as "chart" | "grid" | "suggestions";
    try {
      const json = JSON.parse(m[2].trim());
      if (kind === "chart") segs.push({ kind, spec: json });
      else if (kind === "grid") segs.push({ kind, spec: json });
      else segs.push({ kind: "suggestions", items: json.items ?? [] });
    } catch {
      segs.push({ kind: "text", text: m[0] });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) segs.push({ kind: "text", text: text.slice(last) });
  return segs;
}
