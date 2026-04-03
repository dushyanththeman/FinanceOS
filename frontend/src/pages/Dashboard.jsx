import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboard } from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import Topbar from '../components/Topbar';
import StatCard from '../components/StatCard';
import { formatCurrency, formatDate } from '../utils/format';
import styles from './Dashboard.module.css';

const tickStyle = { fill: '#52525b', fontSize: 10, fontFamily: '"Space Mono"' };

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-lg border px-3 py-2 text-xs"
      style={{
        background: '#18181b',
        border: '1px solid #27272a',
        borderRadius: 8,
        color: '#ffffff',
        fontFamily: '"Space Grotesk", sans-serif',
      }}
    >
      <p className="mb-1" style={{ color: '#a1a1aa', fontFamily: '"Space Grotesk", sans-serif' }}>
        {label}
      </p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
}

function AiSpinner() {
  return (
    <div className={styles.aiSpinnerWrap} role="status" aria-label="Loading AI summary">
      <div className={styles.aiSpinner} />
      <span className={styles.aiSpinnerText}>Generating summary…</span>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [ai, setAi] = useState(null);
  const [aiErrorDetails, setAiErrorDetails] = useState(null);
  const [loadingSum, setLoadingSum] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [loadingAi, setLoadingAi] = useState(true);
  const [aiLoadingAction, setAiLoadingAction] = useState(false);

  useEffect(() => {
    if (user?.role === 'VIEWER') {
      navigate('/records', {
        replace: true,
        state: { dashboardMessage: 'Dashboard access requires Analyst or Admin role.' },
      });
    }
  }, [user, navigate]);

  const loadSummary = useCallback(async () => {
    setLoadingSum(true);
    try {
      const { data } = await dashboard.summary();
      setSummary(data.data ?? data);
    } catch (e) {
      showToast(e.response?.data?.error || 'Failed to load summary', 'error');
    } finally {
      setLoadingSum(false);
    }
  }, [showToast]);

  const loadTrends = useCallback(async () => {
    setLoadingTrend(true);
    try {
      const { data } = await dashboard.trends({ period: 'monthly' });
      setTrends(data.data ?? data);
    } catch (e) {
      showToast(e.response?.data?.error || 'Failed to load trends', 'error');
    } finally {
      setLoadingTrend(false);
    }
  }, [showToast]);

  const loadAi = useCallback(async () => {
    setLoadingAi(true);
    setAiErrorDetails(null);
    try {
      const { data } = await dashboard.aiSummary();
      setAi(data.data ?? data);
    } catch (e) {
      const body = e.response?.data;
      const details =
        body?.details != null
          ? String(body.details)
          : body?.error || e.message || 'Unknown error';
      setAiErrorDetails(details);
      setAi(null);
      showToast(body?.error || 'AI summary unavailable', 'error');
    } finally {
      setLoadingAi(false);
      setAiLoadingAction(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'VIEWER') return;
    loadSummary();
    loadTrends();
    loadAi();
  }, [user, loadSummary, loadTrends, loadAi]);

  const handleRegenerate = () => {
    setAiLoadingAction(true);
    setAiErrorDetails(null);
    loadAi();
  };

  if (user?.role === 'VIEWER') {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--border2)] border-t-[var(--accent)]"
          aria-hidden
        />
      </div>
    );
  }

  const chartData =
    trends?.data?.map((d) => ({
      name: d.period,
      Income: d.income,
      Expense: d.expenses,
    })) ?? [];

  const byCategory = summary?.byCategory || [];
  const maxCat = Math.max(0, ...(byCategory.map((c) => c.total) || [0]));

  const aiBusy = loadingAi || aiLoadingAction;

  return (
    <div>
      <Topbar title="Dashboard" user={user} />

      <div className={styles.grid4}>
        {loadingSum ? (
          <>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={styles.skeleton} />
            ))}
          </>
        ) : summary ? (
          <>
            <StatCard label="Total Income" value={formatCurrency(summary.totalIncome)} valueClass="green" />
            <StatCard label="Total Expenses" value={formatCurrency(summary.totalExpenses)} valueClass="red" />
            <StatCard
              label="Net Balance"
              value={formatCurrency(summary.netBalance)}
              valueClass={summary.netBalance >= 0 ? 'green' : 'red'}
            />
            <StatCard label="Total Records" value={String(summary.totalRecords)} valueClass="neutral" />
          </>
        ) : null}
      </div>

      <div className={styles.aiCard}>
        <div className={styles.aiHead}>
          <h2 className={styles.sectionTitle}>AI Summary</h2>
          <button
            type="button"
            className={styles.regen}
            onClick={handleRegenerate}
            disabled={aiBusy}
          >
            {aiBusy ? 'Refreshing…' : 'Regenerate'}
          </button>
        </div>
        {aiBusy ? (
          <AiSpinner />
        ) : aiErrorDetails ? (
          <p className={styles.aiError}>
            <strong>Could not load summary.</strong>
            <br />
            <span className={styles.aiErrorDetails}>{aiErrorDetails}</span>
          </p>
        ) : (
          <p className={styles.aiText}>{ai?.summary || 'No summary available.'}</p>
        )}
        {ai?.generatedAt && !aiBusy && !aiErrorDetails && (
          <p className={styles.aiMeta}>Generated {formatDate(ai.generatedAt)}</p>
        )}
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Income vs expense (monthly)</h2>
        {loadingTrend ? (
          <div className={styles.chartSkeleton} />
        ) : (
          <div className={styles.chartWrap}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" tick={tickStyle} axisLine={{ stroke: '#27272a' }} />
                <YAxis tick={tickStyle} axisLine={{ stroke: '#27272a' }} />
                <Tooltip content={<ChartTooltip />} />
                <Legend
                  wrapperStyle={{
                    fontFamily: '"Space Mono", monospace',
                    fontSize: 11,
                    paddingTop: 8,
                    color: '#71717a',
                  }}
                  formatter={(value) => (
                    <span style={{ color: '#71717a' }}>{value}</span>
                  )}
                  iconType="circle"
                  iconSize={8}
                />
                <Bar dataKey="Income" fill="#00ff94" opacity={0.8} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expense" fill="#f87171" opacity={0.8} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>By category</h2>
        {loadingSum ? (
          <div className={styles.catSkeleton} />
        ) : (
          <div className={styles.catList}>
            {byCategory.map((c, idx) => (
              <div key={c.category} className={styles.catRow}>
                <span className={styles.catName}>{c.category}</span>
                <div className={styles.catBarTrack}>
                  <div
                    className={styles.catBar}
                    style={{
                      width: maxCat ? `${(c.total / maxCat) * 100}%` : '0%',
                      opacity:
                        byCategory.length > 1
                          ? 0.95 - (idx / (byCategory.length - 1)) * (0.95 - 0.35)
                          : 0.95,
                    }}
                  />
                </div>
                <span className={styles.catAmt}>{formatCurrency(c.total)}</span>
                <span className={styles.catCount}>{c.count} tx</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Recent records</h2>
        {loadingSum ? (
          <div className={styles.tableSkeleton} />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {(summary?.recentRecords || []).map((r) => (
                  <tr key={r.id}>
                    <td>{formatDate(r.date)}</td>
                    <td>{r.category}</td>
                    <td>
                      <span className={r.type === 'INCOME' ? styles.badgeIn : styles.badgeOut}>
                        {r.type}
                      </span>
                    </td>
                    <td className={r.type === 'INCOME' ? styles.amountIncome : styles.amountExpense}>
                      {r.type === 'INCOME' ? '+' : '-'}
                      {formatCurrency(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
