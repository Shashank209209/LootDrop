import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CurrencyRates, DisplayCurrency, PriceHistoryResponse } from '@lootdrop/contracts';
import { convertPrice, formatCurrency } from '../lib/currency.js';

const lineStyles = [
  { color: 'var(--chart-1)', dash: '' },
  { color: 'var(--chart-2)', dash: '7 3' },
  { color: 'var(--chart-3)', dash: '2 3' },
  { color: 'var(--chart-4)', dash: '9 3 2 3' },
  { color: 'var(--chart-5)', dash: '5 2' },
  { color: 'var(--chart-6)', dash: '1 3' },
];

type Props = {
  history: PriceHistoryResponse;
  displayCurrency?: DisplayCurrency;
  rates?: CurrencyRates | null;
};

export function PriceHistoryChart({ history, displayCurrency = 'USD', rates }: Props) {
  const listings = history.data.filter((entry) => entry.points.length > 0);
  if (listings.length === 0) {
    return <p className="history-empty">Price history builds up as we keep tracking this game.</p>;
  }

  const currencies = [...new Set(listings.map((entry) => entry.currency))].sort();
  return (
    <div className="history-charts">
      {currencies.map((currency) => {
        const currencyListings = listings.filter((entry) => entry.currency === currency);
        const approximate =
          currency !== displayCurrency &&
          convertPrice(1, currency, displayCurrency, rates) !== null;
        const chartCurrency = approximate ? displayCurrency : currency;
        const price = (original: number) =>
          approximate
            ? (convertPrice(original, currency, chartCurrency, rates) ?? original)
            : original;
        const formatPrice = (display: number) =>
          (approximate ? '≈' : '') + formatCurrency(display, chartCurrency);
        const times = [
          ...new Set(
            currencyListings.flatMap((entry) => entry.points.map((point) => point.capturedAt)),
          ),
        ].sort();
        const data = times.map((capturedAt) => {
          const row: Record<string, string | number> = { capturedAt };
          for (const entry of currencyListings) {
            const point = entry.points.find((candidate) => candidate.capturedAt === capturedAt);
            if (point) {
              row[entry.listingId] = price(point.price);
              row['original:' + entry.listingId] = point.price;
            }
          }
          return row;
        });
        const lowestPrice = Math.min(
          ...currencyListings.flatMap((entry) => entry.points.map((point) => point.price)),
        );
        const lowestPoint = currencyListings
          .flatMap((entry) => entry.points.map((point) => ({ point, store: entry.store.name })))
          .find(({ point }) => point.price === lowestPrice);
        const pointCount = currencyListings.reduce(
          (count, entry) => count + entry.points.length,
          0,
        );
        const chartSummary = `${pointCount} price observations in ${chartCurrency}${approximate ? ` (approximate, originally ${currency})` : ''} across ${currencyListings.length} store${currencyListings.length === 1 ? '' : 's'}. Lowest recorded price ${formatPrice(price(lowestPrice))}${lowestPoint ? ` at ${lowestPoint.store} on ${new Date(lowestPoint.point.capturedAt).toLocaleDateString()}` : ''}.`;

        return (
          <section className="history-chart-section" key={currency}>
            <h3>
              {chartCurrency}
              {approximate ? ` · approximate (originally ${currency})` : ''}
            </h3>
            <p className="visually-hidden">{chartSummary}</p>
            <div
              className="history-chart"
              role="img"
              aria-label={chartSummary}
              data-testid={`price-chart-${currency}`}
            >
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={data} margin={{ top: 12, right: 12, bottom: 8, left: 8 }}>
                  <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="capturedAt"
                    stroke="var(--muted)"
                    tickFormatter={(value: string) => new Date(value).toLocaleDateString()}
                    minTickGap={24}
                  />
                  <YAxis
                    stroke="var(--muted)"
                    width={chartCurrency === 'INR' ? 96 : 76}
                    tickFormatter={(value: number) => formatCurrency(value, chartCurrency)}
                  />
                  <Tooltip<number, string>
                    contentStyle={{
                      background: 'var(--surface)',
                      borderColor: 'var(--control-line)',
                      borderRadius: 8,
                    }}
                    cursor={{ stroke: 'var(--control-line)' }}
                    labelFormatter={(value) => new Date(String(value)).toLocaleString()}
                    formatter={(value, name, item) => {
                      const original: unknown = item.payload?.['original:' + String(item.dataKey)];
                      const label = formatPrice(Number(value));
                      return [
                        approximate && typeof original === 'number' ? (
                          <span title={formatCurrency(original, currency) + ' ' + currency}>
                            {label}
                          </span>
                        ) : (
                          label
                        ),
                        String(name),
                      ];
                    }}
                  />
                  <ReferenceLine
                    y={price(lowestPrice)}
                    stroke="var(--danger)"
                    strokeDasharray="6 4"
                    label={{
                      value: `Lowest ${formatPrice(price(lowestPrice))}`,
                      position: 'insideTopRight',
                      fill: 'var(--danger)',
                    }}
                  />
                  {currencyListings.map((entry, index) => {
                    const style = lineStyles[index % lineStyles.length]!;
                    return (
                      <Line
                        key={entry.listingId}
                        type="stepAfter"
                        dataKey={entry.listingId}
                        name={entry.store.name}
                        stroke={style.color}
                        strokeDasharray={style.dash}
                        strokeWidth={2}
                        dot={entry.points.length === 1 ? { r: 5, strokeWidth: 2 } : false}
                        activeDot={{ r: 5 }}
                        isAnimationActive={false}
                        connectNulls
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
        );
      })}
    </div>
  );
}
